// the background script. it has no window. it does three small jobs:
//   1. lights up the toolbar icon on pages that look like articles
//   2. loads the reader into a tab when you press "scan this page"
//   3. runs auto mode, if you've turned it on

// every file the reader needs, in the order they load
const READER_FILES = [
  'lib/compromise.js',
  'data/names.js',
  'data/names-gfdl.js',
  'data/people.js',
  'reader/words.js',
  'reader/rules.js',
  'reader/author.js',
  'reader/ai.js',
  'reader/verify.js',
  'reader/score.js',
  'page/find.js',
  'page/draw.js',
  'page/main.js',
]
const ALL_SITES = ['https://*/*', 'http://*/*']

// 1. the icon ------------------------------------------------------------------
// chrome can match pages against simple rules without the extension reading
// them, so this needs no permission. the icon is dim by default (set in
// manifest.json) and lit on pages with an <article> or og:type "article".
chrome.runtime.onInstalled.addListener(lightUpOnArticles)

async function lightUpOnArticles() {
  try {
    const lit = await iconData('lit')
    const dc = chrome.declarativeContent
    await new Promise((done) => dc.onPageChanged.removeRules(undefined, done))
    await new Promise((done) => dc.onPageChanged.addRules([{
      conditions: [
        new dc.PageStateMatcher({ css: ['meta[property="og:type"][content="article"]'] }),
        new dc.PageStateMatcher({ css: ['article'] }),
      ],
      actions: [new dc.SetIcon({ imageData: lit })],
    }], done))
  } catch (e) {
    console.warn('could not set up the lit icon', e)
  }
}

// SetIcon wants raw pixels, so load the png and read its pixels
async function iconData(name) {
  const out = {}
  for (const size of [16, 32]) {
    const blob = await (await fetch(chrome.runtime.getURL(`icons/${name}-${size}.png`))).blob()
    const bitmap = await createImageBitmap(blob)
    const ctx = new OffscreenCanvas(size, size).getContext('2d')
    ctx.drawImage(bitmap, 0, 0)
    out[size] = ctx.getImageData(0, 0, size, size)
  }
  return out
}

// 2. scanning --------------------------------------------------------------------
async function runIn(tabId, opts) {
  // always load the files, even if the page already has an older copy from before
  // an extension reload. otherwise the page keeps running the old code.
  await chrome.scripting.executeScript({ target: { tabId }, func: () => { if (globalThis.SP && SP.clear) SP.clear() } })
  await chrome.scripting.executeScript({ target: { tabId }, files: READER_FILES })
  // start it and don't wait: the page takes it from here and saves its own result
  await chrome.scripting.executeScript({ target: { tabId }, func: (o) => { globalThis.SP.run(o) }, args: [opts] })
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.type === 'scan') {
    runIn(msg.tabId, { mode: 'show' }).then(() => reply({ ok: true }), (e) => reply({ ok: false, why: e.message }))
    return true // tells chrome we'll reply later
  }
  if (msg.type === 'article-here' && sender.tab) {
    runIn(sender.tab.id, { mode: 'quiet' }).catch(() => {})
  }
})

// 3. auto mode -------------------------------------------------------------------
// turning it on in the popup asks chrome for access to all sites. once that's
// granted, a tiny script (page/detect.js) runs on every page and only calls
// for the full reader if the page looks like an article.
chrome.permissions.onAdded.addListener(syncAuto)
chrome.permissions.onRemoved.addListener(syncAuto)

async function syncAuto() {
  const on = await chrome.permissions.contains({ origins: ALL_SITES })
  const { settings = {} } = await chrome.storage.local.get('settings')
  await chrome.storage.local.set({ settings: { ...settings, auto: on } })
  const existing = await chrome.scripting.getRegisteredContentScripts({ ids: ['detect'] })
  if (on && !existing.length) {
    await chrome.scripting.registerContentScripts([{ id: 'detect', matches: ALL_SITES, js: ['page/detect.js'], runAt: 'document_idle' }])
  }
  if (!on && existing.length) {
    await chrome.scripting.unregisterContentScripts({ ids: ['detect'] })
  }
}
