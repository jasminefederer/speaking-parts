// the background script. it has no window. it does four small jobs:
//   1. lights up the toolbar icon on pages that look like articles
//   2. loads the reader into a tab when you press "scan this page"
//   3. runs auto mode, if you've turned it on
//   4. looks up public figures on wikidata, if you've turned it on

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
  if (msg.type === 'wikidata') {
    lookupPeople(msg.names || []).then((people) => reply({ people }), () => reply({ people: {} }))
    return true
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

// 4. wikidata --------------------------------------------------------------------
// when an article doesn't say whether someone is a woman or a man, and you've turned
// this on in preferences, their name is looked up on wikidata (public, free to reuse).
// only names are sent, never the article or its address. a name counts only if exactly
// one person on wikidata has that exact name, so a common name never picks the wrong
// person. answers are kept for 30 days, so each name is looked up once.
const WIKIDATA = 'https://www.wikidata.org/*'
const API = 'https://www.wikidata.org/w/api.php?format=json&'
// wikidata's "sex or gender": female and trans woman -> woman, male and trans man -> man.
// anything else (non-binary, genderqueer, genderfluid...) leaves them ungendered.
const WD_GENDER = { Q6581072: 'woman', Q1052281: 'woman', Q6581097: 'man', Q2449503: 'man' }
const KEEP_FOR = 30 * 24 * 60 * 60 * 1000

// turning it on in the popup can close the popup while chrome asks, so finish the job here
chrome.permissions.onAdded.addListener(async (p) => {
  if (!(p.origins || []).includes(WIKIDATA)) return
  const { settings = {} } = await chrome.storage.local.get('settings')
  await chrome.storage.local.set({ settings: { ...settings, wikidata: true } })
})

async function lookupPeople(names) {
  const { settings = {}, wikidata = {} } = await chrome.storage.local.get(['settings', 'wikidata'])
  if (!settings.wikidata || !(await chrome.permissions.contains({ origins: [WIKIDATA] }))) return {}
  const now = Date.now()
  const todo = names.map((n) => n.trim()).filter((n) => n && !(wikidata[n.toLowerCase()] && now - wikidata[n.toLowerCase()].at < KEEP_FOR))
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), 6000) // never hold up the scan for long
  await Promise.all(todo.map(async (name) => {
    try { wikidata[name.toLowerCase()] = { ...(await lookupOne(name, stop.signal)), at: now } } catch (e) { /* try again next time */ }
  }))
  clearTimeout(timer)
  await chrome.storage.local.set({ wikidata })
  const out = {}
  for (const n of names) {
    const hit = wikidata[n.trim().toLowerCase()]
    if (hit && hit.gender) out[n.trim().toLowerCase()] = { gender: hit.gender, source: 'wikidata', id: hit.id, description: hit.description || '' }
  }
  return out
}

async function lookupOne(name, signal) {
  const get = async (q) => (await fetch(API + q, { signal })).json()
  const found = await get('action=wbsearchentities&type=item&language=en&uselang=en&limit=10&search=' + encodeURIComponent(name))
  // only exact matches on the name or one of its other names ("aliases"). accents don't
  // count: news sites often drop them, so "Arda Guler" has to match "Arda Güler"
  const plain = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/ı/g, 'i').replace(/[øœ]/g, 'o').replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/æ/g, 'ae').replace(/ß/g, 'ss') // letters with no accent to take off
  const ids = [...new Set((found.search || []).filter((r) => r.match && r.match.text && plain(r.match.text) === plain(name)).map((r) => r.id))]
  if (!ids.length) return { gender: null }
  const data = await get('action=wbgetentities&props=claims|descriptions&languages=en&ids=' + ids.join('|'))
  const value = (e, prop) => ((e.claims || {})[prop] || []).map((c) => c.mainsnak && c.mainsnak.datavalue && c.mainsnak.datavalue.value && c.mainsnak.datavalue.value.id)
  const humans = Object.values(data.entities || {}).filter((e) => value(e, 'P31').includes('Q5'))
  if (humans.length !== 1) return { gender: null } // nobody, or more than one person by that name
  const h = humans[0]
  const g = value(h, 'P21')[0]
  const description = ((h.descriptions || {}).en || {}).value || ''
  return { gender: g ? WD_GENDER[g] || 'nonbinary' : null, id: h.id, description }
}
