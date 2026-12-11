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

  // a result on this page that was hidden with the × in its corner box: show it again without reading the article again
  if (/^https?:/.test(url)) {
    try {
      const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => !!(globalThis.SP && SP.canShow && SP.canShow()) })
      if (result) {
        const p = document.createElement('p')
        p.className = 'dim'
        const again = document.createElement('a')
        again.href = '#'
        again.textContent = 'show it again'
        again.onclick = async (e) => {
          e.preventDefault()
          await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => { globalThis.SP.show() } })
          window.close()
        }
        p.append("you hid this page's result. ", again)
        $('here').replaceChildren(p)
      }
    } catch (e) { /* a page chrome won't let us look at: nothing to bring back */ }
  }

  // running tally
  tallyView = settings.tallyView === 'number' ? 'number' : 'percent'
  renderTotal(ledger)

  // home and preferences are the same height, so the popup doesn't jump between them.
  // measured again once the font has loaded, and after the text size changes (the popup
  // grows into the new size over .3s, so after that's finished)
  document.fonts.ready.then(evenHeights)
  document.body.addEventListener('transitionend', (e) => { if (e.target === document.body) evenHeights() })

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
  const close = () => { $('settings').hidden = true; $('about').hidden = true; $('home').hidden = false; hideGloss() }
  const open = (name) => (e) => {
    e.preventDefault(); hideGloss(); $('home').hidden = true; $(name).hidden = false
    if (name === 'settings') countPrefsOpen()
  }
  $('settings-link').onclick = open('settings')
  $('about-link').onclick = open('about')
  // the ← arrow in the footer of each panel goes back to the tally. so does Escape.
  for (const a of document.querySelectorAll('.back')) a.onclick = (e) => { e.preventDefault(); close() }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && (!$('settings').hidden || !$('about').hidden)) { e.preventDefault(); close() } })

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
    evenHeights()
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
  showSetupTag()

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
    showSetupTag()
  }

  // the scanning animation. on unless you turn it off. the page reads this when it scans.
  $('animation').checked = settings.animation !== false
  $('animation').onchange = async (e) => {
    const cur = (await chrome.storage.local.get('settings')).settings || {}
    await chrome.storage.local.set({ settings: { ...cur, animation: e.target.checked } })
  }

  // forget my reading: a button that asks first, in the panel, with yes / cancel
  const ask = (open) => { $('forget-ask').classList.toggle('off', !open); $('forget-btn').classList.toggle('off', open) }
  $('forget').onclick = () => ask(true)
  $('forget-no').onclick = () => ask(false)
  $('forget-yes').onclick = async () => {
    await chrome.storage.local.remove(['ledger', 'wikidata']) // the tally, and the names looked up on wikidata
    renderTotal([])
    ask(false)
    close()
  }
}

// ---------------------------------------------------------------------------
// the setup tag. two things make the reading more accurate, and both are off until you
// choose them: chrome's built-in ai (a download) and the wikidata lookup. so while either
// could still be turned on, a small tag sits after "preferences" saying how many are left,
// and the "accuracy" heading inside says it works best with them on. the tag on the main
// view stops showing once preferences has been opened twice, so it doesn't nag. the one
// inside preferences stays while there's something left, since it's just a quiet note.
// ---------------------------------------------------------------------------
const SETUP_OPENS = 2

async function showSetupTag() {
  const { settings = {} } = await chrome.storage.local.get('settings')
  const ai = await aiStatus()
  const aiLeft = ai === 'downloadable' // installed, downloading or impossible all count as done
  const wikiLeft = !settings.wikidata
  const left = aiLeft + wikiLeft

  const inside = $('accuracy-tag')
  inside.hidden = !left
  inside.textContent = ai === 'unavailable' ? 'works best with wikidata on' : 'works best with both on'

  const tag = $('setup-tag')
  tag.hidden = !left || (settings.prefsOpened || 0) >= SETUP_OPENS
  tag.textContent = `${left} to set up`
  tag.dataset.gloss =
    left === 2 ? "Two things in preferences make the reading more accurate: Chrome's built-in AI, and looking up public figures on Wikidata."
    : aiLeft ? "Downloading Chrome's built-in AI, in preferences, makes the reading more accurate."
    : 'Turning on the Wikidata lookup, in preferences, makes the reading more accurate.'
  evenHeights()
}

async function countPrefsOpen() {
  const cur = (await chrome.storage.local.get('settings')).settings || {}
  const n = (cur.prefsOpened || 0) + 1
  if (n > SETUP_OPENS) return // already done counting
  await chrome.storage.local.set({ settings: { ...cur, prefsOpened: n } })
  showSetupTag()
}

// ---------------------------------------------------------------------------
// one height for home and preferences. a popup is as tall as what's in it, so switching
// between the two used to make the window jump. now the body is never shorter than the
// taller of them (preferences counted with its warning open): each is shown in turn (in the same moment, so you never see it), its
// height read, and the larger one kept as the body's min-height. about isn't measured,
// so it can still grow the popup when it needs the room.
// ---------------------------------------------------------------------------
function evenHeights() {
  const body = document.body
  const views = ['home', 'settings', 'about'].map((id) => [$(id), $(id).hidden])
  body.style.minHeight = ''
  let tallest = 0
  for (const id of ['home', 'settings']) {
    for (const [el] of views) el.hidden = el.id !== id
    tallest = Math.max(tallest, body.offsetHeight)
  }
  // preferences with the "forget my reading" warning open is its tallest, so the popup is always
  // tall enough for it. the rest of the time that room is shared out between the groups
  const btn = $('forget-btn'), ask = $('forget-ask')
  const wasAsking = btn.classList.contains('off')
  btn.classList.add('off'); ask.classList.remove('off')
  for (const [el] of views) el.hidden = el.id !== 'settings'
  tallest = Math.max(tallest, body.offsetHeight)
  btn.classList.toggle('off', wasAsking); ask.classList.toggle('off', !wasAsking)
  for (const [el, hidden] of views) el.hidden = hidden
  body.style.minHeight = tallest + 'px'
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

// the running tally: one line for how many articles, then a small table with women and
// men side by side, so every number has something to be read against.
let tallyView = 'percent' // 'percent' or 'number': every row in the table follows it (saved in settings)
let tallyLedger = []

function renderTotal(ledger) {
  tallyLedger = ledger
  const t = totals(ledger, tallyView)
  const box = $('total')
  box.replaceChildren()
  const add = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e }
  if (!t) { box.append(add('p', 'dim', 'nothing read yet. go on, read something.')); evenHeights(); return }
  const head = add('p', 'head', t.head)
  head.dataset.gloss = "Passes if two or more women are quoted. If fewer than two people are quoted it isn't tested. Like the Bechdel test, but for the news."
  box.append(head)
  if (t.rows.length) {
    const table = add('div', 'tally')
    // a little two-way switch in the corner of the table: percentages or numbers, for every row at once
    const seg = add('div', 'seg')
    seg.setAttribute('role', 'group')
    seg.setAttribute('aria-label', 'show percentages or numbers')
    for (const [view, text, hint] of [['percent', '%', 'percentages'], ['number', '#', 'numbers']]) {
      const b = add('button', view === tallyView ? 'on' : '', text)
      b.type = 'button'
      b.dataset.gloss = hint
      b.setAttribute('aria-label', hint)
      b.setAttribute('aria-pressed', view === tallyView)
      b.onclick = async () => {
        if (view === tallyView) return
        tallyView = view
        hideGloss()
        renderTotal(tallyLedger)
        const cur = (await chrome.storage.local.get('settings')).settings || {}
        await chrome.storage.local.set({ settings: { ...cur, tallyView: view } })
      }
      seg.append(b)
    }
    table.append(seg, add('span', 'w', 'women'), add('span', 'm', 'men'))
    for (const [label, w, m, title] of t.rows) {
      const l = add('span', 'label', label)
      if (title) l.dataset.gloss = title
      table.append(l, add('span', 'n', w), add('span', 'n', m))
    }
    box.append(table)
  }
  const links = add('p', 'links')
  const a = add('a', '', 'full results →')
  a.href = '#'
  // full results opens in its own tab
  a.onclick = (e) => { e.preventDefault(); chrome.tabs.create({ url: chrome.runtime.getURL('results/results.html') }) }
  links.append(a)
  box.append(links)
  evenHeights()
}

// the running total. returns { head, rows: [label, women, men, hover] } or null if nothing's been read.
// authors aren't in the tally: they're still saved with each article, see docs/future.md.
function totals(ledger, view = 'percent') {
  const n = ledger.length
  if (!n) return null

  const sum = (f) => ledger.reduce((a, e) => a + f(e.counts), 0)
  const pct = (x, total) => (total ? Math.round((100 * x) / total) + '%' : '-')
  const num = view === 'number'
  // one format for every row: a share of the whole, or the plain numbers behind it
  const share = (x, total) => (num ? x.toLocaleString() : pct(x, total))

  const scored = ledger.filter((e) => e.scored)
  const passed = scored.filter((e) => e.pass)
  const sp = { woman: sum((c) => c.speakers.woman), man: sum((c) => c.speakers.man), unknown: sum((c) => c.speakers.unknown) }
  const spAll = sp.woman + sp.man + sp.unknown
  const w = { woman: sum((c) => c.words.woman), man: sum((c) => c.words.man), unknown: sum((c) => c.words.unknown) }
  const wAll = w.woman + w.man + w.unknown
  const named = { woman: sum((c) => c.people.woman), man: sum((c) => c.people.man), unknown: sum((c) => c.people.unknown || 0) }
  const namedAll = named.woman + named.man + named.unknown
  // introduced through someone else or by their looks, each person once (older entries: through + looks)
  const framed = (g) => sum((c) => (c.framed ? c.framed[g] : Math.min(c.people[g], c.through[g] + c.looks[g])))

  const head = `${n} article${n === 1 ? '' : 's'} read, ` + (scored.length ? `${passed.length} of ${scored.length} tested passed` : 'none tested yet')
  const rows = []
  const rest = num ? '' : ' The rest have no gender here.'
  if (namedAll) rows.push(['named', share(named.woman, namedAll), share(named.man, namedAll), `Women and men ${num ? 'named' : 'as a share of everyone named'}.${rest}`])
  if (spAll) rows.push(['heard', share(sp.woman, spAll), share(sp.man, spAll), `Women and men ${num ? 'quoted or reported speaking' : 'as a share of everyone quoted or reported speaking'}.${rest}`])
  if (wAll) rows.push(['voice', share(w.woman, wAll), share(w.man, wAll), num ? 'The words women and men were quoted saying.' : 'Women and men as a share of all the words in quotes.'])
  // these two are out of the women (or men) named, so numbers read "3 of 12"
  const outOf = (x, total) => (num ? `${x} of ${total}` : pct(x, total))
  if (named.woman || named.man) rows.push(['named who spoke', outOf(sp.woman, named.woman), outOf(sp.man, named.man), 'Of the women named, how many were heard. Same for the men.'])
  if (framed('woman') || framed('man')) rows.push(['framed', outOf(framed('woman'), named.woman), outOf(framed('man'), named.man), 'Women and men who were introduced through someone else (as a wife or mother, say) or by their looks, out of those named.'])
  return { head, rows }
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
  evenHeights()
}

// downloading the model needs a click (chrome's rule), and we only do it when
// you ask: it's a few gigabytes, so never a surprise.
async function startAiDownloadIfNeeded() {
  if ((await aiStatus()) !== 'downloadable') return
  try {
    const session = await LanguageModel.create({
      ...AI_OPTIONS,
      monitor(m) {
        m.addEventListener('downloadprogress', (e) => { $('reader').textContent = `chrome's built-in ai: downloading ${Math.round(e.loaded * 100)}%. keep this open or come back later.`; evenHeights() })
      },
    })
    session.destroy()
    showAiStatus()
    showSetupTag()
  } catch (e) {
    $('reader').textContent = "the download didn't start. reading with the rules."
    evenHeights()
  }
}

// ---------------------------------------------------------------------------
// hover notes. the same instant black readout as on the page (not the browser's slow
// grey tooltip): anything with a data-gloss gets one. it's joined to what you point at
// by a dotted line, and its text types itself in (all at once if you've asked for less motion).
// ---------------------------------------------------------------------------
let glossEl = null, glossFor = null, glossTimer = null

function hideGloss() {
  clearInterval(glossTimer)
  if (glossEl) glossEl.remove()
  glossEl = glossFor = null
}

// where an element is inside the body, in the body's own units (so it still works when the popup is zoomed for larger text)
function placeIn(el, root) {
  let x = 0, y = 0
  for (let e = el; e && e !== root; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop }
  return { x, y }
}

function showGloss(target) {
  hideGloss()
  const text = target.dataset.gloss
  if (!text) return
  glossFor = target
  const g = document.createElement('div')
  g.className = 'gloss'
  g.textContent = text // all of it first, to measure it
  document.body.appendChild(g)
  const t = placeIn(target, document.body), tw = target.offsetWidth, th = target.offsetHeight
  // offsetWidth / offsetHeight are whole pixels and round down, but the text can be a fraction wider (letter-spacing adds up),
  // so a short note like "back to the tally" would wrap its last word. one pixel of slack stops that.
  const gw = g.offsetWidth + 1, gh = g.offsetHeight + 1, bw = document.body.offsetWidth, bh = Math.max(document.body.offsetHeight, document.body.scrollHeight)
  // below the thing if there's room in the popup, above if not
  const below = t.y + th + 10 + gh < bh
  const left = Math.max(6, Math.min(bw - gw - 6, t.x))
  g.classList.toggle('up', !below)
  g.style.left = left + 'px'
  g.style.top = (below ? t.y + th + 10 : t.y - 10 - gh) + 'px'
  g.style.setProperty('--x', Math.max(4, Math.min(gw - 8, t.x + Math.min(tw, 24) / 2 - left)) + 'px')
  glossEl = g
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  g.style.width = gw + 'px'
  g.style.height = gh + 'px'
  let i = 0
  g.textContent = ''
  glossTimer = setInterval(() => {
    i += 4
    g.textContent = text.slice(0, i)
    if (i >= text.length) clearInterval(glossTimer)
  }, 16)
}

document.addEventListener('pointerover', (e) => {
  const t = e.target.closest && e.target.closest('[data-gloss]')
  if (t && t !== glossFor) showGloss(t)
})
document.addEventListener('pointerout', (e) => {
  if (glossFor && !(e.relatedTarget && glossFor.contains(e.relatedTarget))) hideGloss()
})
document.addEventListener('pointerdown', hideGloss)
