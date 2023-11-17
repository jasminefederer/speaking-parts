// the popup: a button and your running tally, in plain sentences. this article's own
// numbers live on the page, in the corner box (which also says how sure it is, on hover).
// preferences and about are panels that open below the title.

const $ = (id) => document.getElementById(id)
const ALL_SITES = ['https://*/*', 'http://*/*']

main()

async function main() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  const { ledger = [], settings = {} } = await chrome.storage.local.get(['ledger', 'settings'])
  const url = (tab && tab.url) || ''

  // scan
  $('scan').onclick = async () => {
    if (!/^https?:/.test(url) || /chromewebstore\.google\.com|chrome\.google\.com\/webstore/.test(url)) {
      say("chrome doesn't let extensions read this page.")
      return
    }
    const res = await chrome.runtime.sendMessage({ type: 'scan', tabId: tab.id })
    if (res && !res.ok) { say("couldn't read this page. " + (res.why || '')); return }
    window.close() // get out of the way so you can watch the scan
  }

  // running tally
  renderTotal(ledger)

  // auto mode. asking for permission can close the popup, so the background
  // script watches for the permission and does the rest.
  $('auto').checked = !!settings.auto
  $('auto').onchange = async (e) => {
    if (e.target.checked) {
      const ok = await chrome.permissions.request({ origins: ALL_SITES })
      if (!ok) e.target.checked = false
    } else {
      await chrome.permissions.remove({ origins: ALL_SITES })
    }
  }

  // preferences and about are panels over the popup, opened from the links under the total
  const close = () => { $('settings').hidden = true; $('about').hidden = true; $('panel-close').hidden = true }
  const open = (name) => (e) => { e.preventDefault(); $(name).hidden = false; $('panel-close').hidden = false }
  $('settings-link').onclick = open('settings')
  $('about-link').onclick = open('about')
  $('panel-close').onclick = (e) => { e.preventDefault(); close() }

  // there's no reader menu any more: it's always chrome's built-in ai if the computer
  // can run it, the rules if not. (tests/demo.html still sets 'rules' and 'compare'
  // for testing.) if an older version saved a choice, drop it so it can't stick.
  if (settings.reader || 'authors' in settings) {
    delete settings.reader
    delete settings.authors // the authors checkbox is retired too
    await chrome.storage.local.set({ settings })
  }

  // night / day, and normal / larger text. with no saved theme it follows the computer.
  const mark = (id, on) => { $(id).classList.toggle('on', on); $(id).setAttribute('aria-pressed', on) }
  const paintPrefs = () => {
    const day = SP_PREFS.isDay(settings.theme)
    mark('theme-day', day); mark('theme-night', !day)
    const large = settings.textSize === 'large'
    mark('size-large', large); mark('size-normal', !large)
  }
  const pick = (key, value) => async () => {
    settings[key] = value
    SP_PREFS.apply(settings)
    paintPrefs()
    const cur = (await chrome.storage.local.get('settings')).settings || {}
    await chrome.storage.local.set({ settings: { ...cur, [key]: value } })
  }
  $('theme-night').onclick = pick('theme', 'night')
  $('theme-day').onclick = pick('theme', 'day')
  $('size-normal').onclick = pick('textSize', 'normal')
  $('size-large').onclick = pick('textSize', 'large')
  paintPrefs()

  // which reader this computer can run
  showAiStatus()

  // public figures: look up names the article doesn't gender on wikidata. off until you
  // turn it on. chrome asks for access to wikidata.org first (the background script
  // finishes the job if chrome's question closes the popup).
  const WIKIDATA = ['https://www.wikidata.org/*']
  $('wikidata').checked = !!settings.wikidata
  $('wikidata').onchange = async (e) => {
    const on = e.target.checked && (await chrome.permissions.request({ origins: WIKIDATA }))
    e.target.checked = on
    const cur = (await chrome.storage.local.get('settings')).settings || {}
    await chrome.storage.local.set({ settings: { ...cur, wikidata: on } })
  }

  // forget my reading: a button that asks first, in the panel, with yes / cancel
  const ask = (open) => { $('forget-ask').hidden = !open; $('forget').hidden = open }
  $('forget').onclick = () => ask(true)
  $('forget-no').onclick = () => ask(false)
  $('forget-yes').onclick = async () => {
    await chrome.storage.local.remove(['ledger', 'wikidata']) // the tally, and the names looked up on wikidata
    renderTotal([])
    ask(false)
    close()
  }
}

// a single plain line where this page's result goes
function say(text) {
  $('here').replaceChildren()
  if (!text) return
  const p = document.createElement('p')
  p.className = 'dim'
  p.textContent = text
  $('here').appendChild(p)
}

// the running tally.
function renderTotal(ledger) {
  const lines = totals(ledger)
  if (!lines) { $('total').innerHTML = '<p class="dim">nothing read yet. go on, read something.</p>'; return }
  $('total').innerHTML =
    lines.map((l) => `<p>${l}</p>`).join('') +
    `<p class="links"><a href="#" id="results-link">full results →</a></p>`
  // full results opens in its own tab
  $('results-link').onclick = (e) => { e.preventDefault(); chrome.tabs.create({ url: chrome.runtime.getURL('results/results.html') }) }
}

// the running total, as plain sentences. no charts.
// returns the lines of html (a list), or null if nothing's been read.
// authors aren't in the tally: they're still saved with each article, see docs/future.md.
function totals(ledger) {
  const n = ledger.length
  if (!n) return null

  const sum = (f) => ledger.reduce((a, e) => a + f(e.counts), 0)
  const pct = (x, total) => (total ? Math.round((100 * x) / total) + '%' : '-')
  const s = (x, word, plural = word + 's') => x + ' ' + (x === 1 ? word : plural)

  const scored = ledger.filter((e) => e.scored)
  const passed = scored.filter((e) => e.pass)
  const sp = { woman: sum((c) => c.speakers.woman), man: sum((c) => c.speakers.man), unknown: sum((c) => c.speakers.unknown) }
  const spAll = sp.woman + sp.man + sp.unknown
  const w = { woman: sum((c) => c.words.woman), man: sum((c) => c.words.man), unknown: sum((c) => c.words.unknown) }
  const wAll = w.woman + w.man + w.unknown
  const named = sum((c) => c.people.woman)
  const namedMen = sum((c) => c.people.man)
  const through = { woman: sum((c) => c.through.woman), man: sum((c) => c.through.man) }
  const looks = { woman: sum((c) => c.looks.woman), man: sum((c) => c.looks.man) }

  // the main view
  const main = []
  main.push(`${s(n, 'article')} read.${scored.length ? ` <b>${passed.length} of ${scored.length} passed the speaking parts test</b>.` : ''}`)
  if (spAll) main.push(`speaking parts: <b>women ${pct(sp.woman, spAll)}</b>, <span class="m">men ${pct(sp.man, spAll)}</span>, not gendered ${pct(sp.unknown, spAll)}.`)
  if (wAll) main.push(`women got ${pct(w.woman, wAll)} of the quoted words, <span class="m">men ${pct(w.man, wAll)}</span>.`)
  if (named || namedMen) main.push(`${s(named, 'woman', 'women')} named, ${sp.woman} got to speak. <span class="m">${s(namedMen, 'man', 'men')}</span> named, ${sp.man} got to speak.`)
  if (through.woman || through.man) main.push(`${s(through.woman, 'woman', 'women')} introduced through someone else, <span class="m">men ${through.man}</span>.`)
  if (looks.woman || looks.man) main.push(`${s(looks.woman, 'woman', 'women')} described by their looks, <span class="m">men ${looks.man}</span>.`)

  return main
}

// ---------------------------------------------------------------------------
// chrome's built-in ai
// ---------------------------------------------------------------------------
const AI_OPTIONS = { expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] }

async function aiStatus() {
  if (typeof LanguageModel === 'undefined') return 'unavailable'
  try { return await LanguageModel.availability(AI_OPTIONS) } catch (e) { return 'unavailable' }
}

async function showAiStatus() {
  const status = await aiStatus()
  const el = $('reader')
  if (status === 'available') el.textContent = '' // already installed: nothing to say
  else if (status === 'downloading') el.textContent = "chrome's built-in ai is downloading to this computer. in the meantime it's using simpler rules."
  else if (status === 'unavailable') el.textContent = "this computer can't run chrome's built-in ai, so it's using simpler rules."
  else {
    el.innerHTML = 'for more accurate results, <a href="#" id="get">download chrome\'s built-in ai</a> to this computer. it\'s free, a few gb, and only once.'
    $('get').onclick = async (e) => {
      e.preventDefault()
      await startAiDownloadIfNeeded()
    }
  }
}

// downloading the model needs a click (chrome's rule), and we only do it when
// you ask: it's a few gigabytes, so never a surprise.
async function startAiDownloadIfNeeded() {
  if ((await aiStatus()) !== 'downloadable') return
  try {
    const session = await LanguageModel.create({
      ...AI_OPTIONS,
      monitor(m) {
        m.addEventListener('downloadprogress', (e) => { $('reader').textContent = `chrome's built-in ai: downloading ${Math.round(e.loaded * 100)}%. keep this open or come back later.` })
      },
    })
    session.destroy()
    showAiStatus()
  } catch (e) {
    $('reader').textContent = "the download didn't start. reading with the rules."
  }
}
