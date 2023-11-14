// the popup: a button and your running tally, in plain sentences. this article's own
// numbers live on the page, in the corner box. "how sure is this?" is a hover note.
// settings and about are panels that open below the title.

const $ = (id) => document.getElementById(id)
const ALL_SITES = ['https://*/*', 'http://*/*']
let showAuthors = false // a setting, off by default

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
  showAuthors = !!settings.authors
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

  // settings and about are panels over the popup, opened from the links under the total
  const close = () => { $('settings').hidden = true; $('about').hidden = true; $('panel-close').hidden = true }
  const open = (name) => (e) => { e.preventDefault(); $(name).hidden = false; $('panel-close').hidden = false }
  $('settings-link').onclick = open('settings')
  $('about-link').onclick = open('about')
  $('panel-close').onclick = (e) => { e.preventDefault(); close() }

  // there's no reader menu any more: it's always chrome's built-in ai if the computer
  // can run it, the rules if not. (tests/demo.html still sets 'rules' and 'compare'
  // for testing.) if an older version saved a choice, drop it so it can't stick.
  if (settings.reader) {
    delete settings.reader
    await chrome.storage.local.set({ settings })
  }

  // which reader this computer can run
  showAiStatus()

  // authors in the tally: off unless you turn it on here
  $('authors').checked = showAuthors
  $('authors').onchange = async (e) => {
    showAuthors = e.target.checked
    const { settings = {}, ledger = [] } = await chrome.storage.local.get(['settings', 'ledger'])
    await chrome.storage.local.set({ settings: { ...settings, authors: showAuthors } })
    renderTotal(ledger)
  }

  // forget my reading: asks first, in the panel, with yes / cancel
  const ask = (open) => { $('forget-ask').hidden = !open; $('forget').hidden = open }
  $('forget').onclick = (e) => { e.preventDefault(); ask(true) }
  $('forget-no').onclick = (e) => { e.preventDefault(); ask(false) }
  $('forget-yes').onclick = async (e) => {
    e.preventDefault()
    await chrome.storage.local.remove('ledger')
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

// the running tally. authors only show if you've turned them on in settings.
function renderTotal(ledger) {
  const t = totals(ledger)
  if (!t) { $('total').innerHTML = '<p class="dim">nothing read yet. go on, read something.</p>'; return }
  $('total').innerHTML =
    t.main.map((l) => `<p>${l}</p>`).join('') +
    (showAuthors && t.authors.length ? `<div class="authors">${t.authors.map((l) => `<p>${l}</p>`).join('')}</div>` : '') +
    `<p class="links"><span class="sure">how sure is this?<span class="gloss">${t.sure}</span></span> · <a href="#" id="results-link">full results →</a></p>`
  // full results opens in its own tab
  $('results-link').onclick = (e) => { e.preventDefault(); chrome.tabs.create({ url: chrome.runtime.getURL('results/results.html') }) }
}

// the running total, as plain sentences. no charts.
// returns { main, authors, sure } (lists of html lines), or null if nothing's been read.
// authors are listed separately: who wrote what you read isn't part of the test.
function totals(ledger) {
  const n = ledger.length
  if (!n) return null

  const sum = (f) => ledger.reduce((a, e) => a + f(e.counts), 0)
  const pct = (x, total) => (total ? Math.round((100 * x) / total) + '%' : '-')
  const s = (x, word, plural = word + 's') => x + ' ' + (x === 1 ? word : plural)

  const scored = ledger.filter((e) => e.scored)
  const passed = scored.filter((e) => e.pass)
  const solo = n - scored.length
  const sp = { woman: sum((c) => c.speakers.woman), man: sum((c) => c.speakers.man), unknown: sum((c) => c.speakers.unknown) }
  const spAll = sp.woman + sp.man + sp.unknown
  const w = { woman: sum((c) => c.words.woman), man: sum((c) => c.words.man), unknown: sum((c) => c.words.unknown) }
  const wAll = w.woman + w.man + w.unknown
  const named = sum((c) => c.people.woman)
  const through = { woman: sum((c) => c.through.woman), man: sum((c) => c.through.man) }
  const looks = { woman: sum((c) => c.looks.woman), man: sum((c) => c.looks.man) }
  const how = { text: sum((c) => c.how.text), name: sum((c) => c.how.name), none: sum((c) => c.how.none) }
  const howAll = how.text + how.name + how.none

  // who wrote what you read. older entries (from before authors were counted) have no author counts.
  const au = { woman: sum((c) => (c.authors ? c.authors.woman : 0)), man: sum((c) => (c.authors ? c.authors.man : 0)), unknown: sum((c) => (c.authors ? c.authors.unknown : 0)) }
  const auAll = au.woman + au.man + au.unknown
  // articles with no author found are counted on their own, so they can't quietly skew the percentages
  const withAuthorInfo = ledger.filter((e) => Array.isArray(e.authors)) // older entries predate author counting
  const noAuthor = withAuthorInfo.filter((e) => !e.authors.length).length
  // do women get quoted more when a woman wrote it? only articles whose authors are all women, or all men
  const by = (g) => {
    const mine = ledger.filter((e) => e.counts.authors && e.counts.authors[g] > 0 && e.counts.authors[g] === e.counts.authors.woman + e.counts.authors.man + e.counts.authors.unknown)
    const spoke = mine.reduce((a, e) => a + e.counts.speakers.woman + e.counts.speakers.man + e.counts.speakers.unknown, 0)
    const women = mine.reduce((a, e) => a + e.counts.speakers.woman, 0)
    return { n: mine.length, spoke, women }
  }
  const byW = by('woman'), byM = by('man')

  // the main view
  const main = []
  main.push(`${s(n, 'article')} read.${scored.length ? ` <b>${passed.length} of ${scored.length} passed the speaking parts test</b>.` : ''}`)
  if (spAll) main.push(`speaking parts: <b>women ${pct(sp.woman, spAll)}</b>, <span class="m">men ${pct(sp.man, spAll)}</span>, not gendered ${pct(sp.unknown, spAll)}.`)
  if (wAll) main.push(`women got ${pct(w.woman, wAll)} of the quoted words.`)
  if (named) main.push(`${s(named, 'woman', 'women')} named. ${sp.woman} got to speak.`)
  if (through.woman || through.man) main.push(`${through.woman} introduced through someone else. men: ${through.man}.`)
  if (looks.woman || looks.man) main.push(`${looks.woman} described by their looks. men: ${looks.man}.`)

  // authors, on their own at the bottom. counted one by one (an article has an author, or a few),
  // so no percentages of "an article's author".
  const authors = []
  if (auAll) {
    const bits = [s(au.woman, 'woman', 'women'), s(au.man, 'man', 'men')]
    if (au.unknown) bits.push(`${au.unknown} not gendered`)
    authors.push(`authors you've read: ${bits.join(', ')}.${noAuthor ? ` none found on ${noAuthor} of ${withAuthorInfo.length} articles.` : ''}`)
  } else if (noAuthor) authors.push(`authors you've read: none found on ${noAuthor} of ${withAuthorInfo.length} articles.`)
  if (byW.spoke && byM.spoke) authors.push(`women are ${pct(byW.women, byW.spoke)} of speaking parts when a woman wrote it (${s(byW.n, 'article')}), ${pct(byM.women, byM.spoke)} when a man did (${s(byM.n, 'article')}).`)

  // the hover note on "how sure is this?"
  const sure = howAll
    ? `genders: ${pct(how.text, howAll)} from the text, ${pct(how.name, howAll)} guessed from first names, ${pct(how.none, howAll)} unknown. gender isn't binary and neither is this machine's confidence.`
    : 'no genders counted yet.'

  return { main, authors, sure }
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
  if (status === 'available') el.textContent = "using chrome's built-in ai for the most accurate reading."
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
