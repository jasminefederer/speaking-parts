// the one visual idea: a thin line sweeps down the article, and neon boxes
// appear round names and round the words that justified a gender.
//
//   colour = gender      acid yellow: woman, violet: man, grey: not gendered
//                        (in day mode: deeper aquamarine for women, on a light box)
//   line   = how sure    solid: the text says so, dotted: guessed from the name,
//                        dashed: no idea
//   orange               introduced through someone else, or by their looks
//   underline            where they're given words
//   inverted label       "author": the person who wrote it. not a source.
//
// nothing on the page itself is changed. everything is drawn in a separate
// see-through layer on top (a "shadow dom", so the site's styles can't leak in).

globalThis.SP = globalThis.SP || {}

var CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.layer { --woman: #e4ff3a; --man: #a58cff; --unknown: #b4b3ab; --flag: #ff6a3d;
  --bg: #0c0c0b;      /* the corner box and the hover notes */
  --on: #0c0c0b;      /* letters on a coloured label */
  --fg: #ecebe4; --dim: #8b8a83; --edge: #34342f; --edge2: #6b6b62; --shade: rgba(0,0,0,.55);
  --mono: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace; }
/* day: light box, dark letters, aquamarine instead of yellow (yellow vanishes on white) */
.layer.day { --woman: #008a6e; --man: #6e4fe0; --unknown: #6b6a63; --flag: #d9480f;
  --bg: #fafaf7; --on: #fff; --fg: #0c0c0b; --dim: #6b6a63; --edge: #dcdbd3; --edge2: #b9b8ae; --shade: rgba(0,0,0,.18); }
.layer.hidden .box, .layer.hidden .under { visibility: hidden; }

/* a faint neon fill (like a highlighter) so it reads on white pages and dark ones */
.box { position: absolute; pointer-events: none; opacity: 0; border: 1.5px solid var(--c); border-radius: 1px;
  --fill: color-mix(in srgb, var(--c) 24%, transparent); background: var(--fill);
  box-shadow: 0 0 0 .5px rgba(0,0,0,.3), 0 0 10px color-mix(in srgb, var(--c) 45%, transparent); }
.box.dotted { border-style: dotted; border-width: 2px; }
.box.dashed { border-style: dashed; --fill: transparent; }
.box.thin { border-width: 1px; --fill: transparent; box-shadow: 0 0 0 .5px rgba(0,0,0,.2), 0 0 6px color-mix(in srgb, var(--c) 35%, transparent); }
.box.on { opacity: 1; animation: box-in .9s cubic-bezier(.2,.8,.2,1) both; }
@keyframes box-in {
  0%   { opacity: 0; transform: scale(1.4); background: color-mix(in srgb, var(--c) 60%, transparent); box-shadow: 0 0 26px var(--c); }
  35%  { opacity: 1; transform: scale(1);   background: color-mix(in srgb, var(--c) 40%, transparent); }
  100% { opacity: 1; transform: scale(1);   background: var(--fill); }
}

.tag { position: absolute; left: -1.5px; bottom: 100%; margin-bottom: 3px; white-space: nowrap;
  font: 600 9px/1 var(--mono); letter-spacing: .04em; padding: 2px 4px;
  background: var(--c); color: var(--on); }
.box.dashed .tag { background: var(--bg); color: var(--c); outline: 1px dashed var(--c); }
.box.author .tag { background: var(--bg); color: var(--c); outline: 1px solid var(--c); }
.box.on .tag { animation: tag-in .5s .25s ease-out both; }
/* every name label can be hovered for a note on what decided it.
   only the little label, never the box, so you can still click the page underneath. */
.tag.why { pointer-events: auto; cursor: help; }
@keyframes tag-in { from { opacity: 0; transform: translateY(4px) scaleX(.4); transform-origin: left; } to { opacity: 1; transform: none; } }

.under { position: absolute; pointer-events: none; height: 0; border-bottom: 1.5px solid var(--c); opacity: 0; transition: opacity .6s; }
.under.on { opacity: .9; }
.under.quote { border-bottom-width: 1px; }
.under.quote.on { opacity: .4; }

.scan { position: absolute; height: 1.5px; pointer-events: none; background: var(--woman);
  box-shadow: 0 0 12px var(--woman), 0 0 2px var(--woman); }
.scan span { position: absolute; right: 0; top: 4px; font: 9px/1 var(--mono); letter-spacing: .04em;
  padding: 2px 4px; background: var(--woman); color: var(--on); white-space: nowrap; }

/* the corner box. its position lives on the element that holds it (see ensureBox) */
.chip { position: relative; max-width: 280px; pointer-events: auto; cursor: grab; user-select: none; -webkit-user-select: none;
  font: 10px/1.5 var(--mono); letter-spacing: .02em; color: var(--fg); background: var(--bg);
  border: 1px solid var(--edge); padding: 7px 9px; opacity: .94;
  transition: opacity .4s, font-size .3s ease, padding .3s ease, max-width .3s ease; }
.chip:active { cursor: grabbing; }
/* the full box: its text can be selected. you drag it by the verdict line instead. */
.chip.full { user-select: text; -webkit-user-select: text; cursor: default; }
.chip.full b { cursor: grab; }
/* selected text: hot pink, white letters (same as the popup) */
.layer ::selection { background: #ff2e93; color: #fff; }
.chip.faint { opacity: .5; }
.chip:hover { opacity: 1; }
.chip b, .chip span, .chip i { display: block; }
.chip b { font-weight: 400; color: var(--woman); letter-spacing: .04em; }
.chip i { font-style: normal; color: var(--dim); }
.chip .gap-above { margin-top: 6px; }
/* a line that can be hovered for a note: dotted underline */
.chip .hint { cursor: help; text-decoration: underline dotted var(--dim); text-underline-offset: 3px; width: fit-content; }
.chip .heard { margin-top: 4px; }
.chip .share { margin-top: 2px; }
.chip a { color: var(--dim); cursor: pointer; text-decoration: none; }
.chip a:hover { color: var(--fg); }
.chip .ctl { float: right; display: inline; margin-left: 10px; }
.chip .ctl a { margin-left: 8px; }
.chip .foot { margin-top: 6px; }
.chip .foot a { text-decoration: underline dotted; text-underline-offset: 2px; }

/* small view: one line. FAILS ■ 0 ■ 6 */
.chip.small { display: flex; align-items: center; gap: 10px; white-space: nowrap; padding: 5px 8px; }
.chip.small b { display: inline; }
.chip .count { display: inline-flex; align-items: center; gap: 4px; }
.chip .sq { display: inline-block; width: 8px; height: 8px; background: var(--c); transition: width .3s, height .3s; }

/* hover notes, drawn like the rest of it: a black readout joined to the thing
   you're pointing at by a dotted line in that thing's colour */
.gloss { position: fixed; z-index: 2; pointer-events: none; width: max-content; max-width: 300px; white-space: pre-line; text-align: left;
  font: 10px/1.5 var(--mono); letter-spacing: .02em; color: var(--fg); background: var(--bg);
  border: 1px solid var(--edge2); box-shadow: 0 6px 18px var(--shade); padding: 6px 8px; }
.gloss::before { content: ""; position: absolute; left: var(--x, 8px); top: -11px; height: 10px; border-left: 1px dotted var(--c); }
.gloss.up::before { top: auto; bottom: -11px; }

/* larger text (preferences): the box, the hover notes and the name labels all grow. the box eases to its new size. */
.layer.large .chip { font-size: 12px; padding: 8px 11px; max-width: 336px; }
.layer.large .chip.small { padding: 6px 10px; gap: 12px; }
.layer.large .chip .sq { width: 10px; height: 10px; }
.layer.large .gloss { font-size: 12px; padding: 7px 10px; max-width: 360px; }
.layer.large .tag { font-size: 11px; padding: 2px 5px; }
.layer.large .scan span { font-size: 11px; }

@media (prefers-reduced-motion: reduce) {
  .chip, .chip .sq { transition: none; }
  .box.on, .box.on .tag { animation: none; }
  .scan { display: none; }
}
`

var host = null, layer = null, state = null

// look preferences: night or day (with no saved choice it follows the browser's light/dark
// setting), and normal or larger text.
var theme = null, large = false
var isDay = () => (theme ? theme === 'day' : matchMedia('(prefers-color-scheme: light)').matches)
function paintTheme() {
  for (const el of [layer, box]) {
    if (!el) continue
    el.classList.toggle('day', isDay())
    el.classList.toggle('large', large)
  }
}
function loadPrefs(settings = {}) { theme = settings.theme || null; large = settings.textSize === 'large'; paintTheme() }
chrome.storage.local.get('settings').then(({ settings }) => loadPrefs(settings))
if (chrome.storage.onChanged) chrome.storage.onChanged.addListener((c) => { if (c.settings) loadPrefs(c.settings.newValue) })

function ensureLayer() {
  if (host && host.isConnected) return
  host = document.createElement('div')
  host.id = 'speaking-parts'
  host.style.cssText = 'position:absolute;top:0;left:0;width:0;height:0;z-index:2147483647;pointer-events:none;'
  const shadow = host.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent = CSS
  layer = document.createElement('div')
  layer.className = 'layer'
  shadow.append(style, layer)
  document.documentElement.appendChild(host)
  paintTheme()
}

SP.clear = function () {
  if (state && state.stop) state.stop()
  state = null
  hideGloss()
  if (host) host.remove()
  if (boxHost) boxHost.remove()
  host = layer = boxHost = box = null
  window.removeEventListener('resize', onResize)
}

// where on the page is the article? (page coordinates, not screen)
function bounds(root) {
  const r = root.getBoundingClientRect()
  return { top: r.top + scrollY, left: r.left + scrollX, width: r.width, height: r.height }
}

// ---------------------------------------------------------------------------
// while a reader is thinking, the line keeps sweeping
// ---------------------------------------------------------------------------
SP.startReading = function (article, label) {
  SP.clear()
  ensureLayer()
  const scan = document.createElement('div')
  scan.className = 'scan'
  scan.innerHTML = '<span></span>'
  scan.firstChild.textContent = label
  layer.appendChild(scan)
  let running = true
  const t0 = performance.now()
  const loop = (t) => {
    if (!running) return
    const b = bounds(article.root)
    const k = ((t - t0) % 2600) / 2600
    scan.style.left = b.left + 'px'
    scan.style.width = b.width + 'px'
    scan.style.top = b.top + k * b.height + 'px'
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
  state = { scan, stop: () => { running = false; scan.remove() } }
}

// ---------------------------------------------------------------------------
// what to draw for each person
// ---------------------------------------------------------------------------
function marksFor(verified) {
  const marks = []
  // a known public figure is as sure as the article saying it, so it's solid too
  const style = { text: 'solid', known: 'solid', name: 'dotted', none: 'dashed' }
  const word = { woman: 'woman', man: 'man', unknown: 'not gendered' }
  for (const p of verified.people) {
    const c = `var(--${p.gender})`
    const s = style[p.how]
    const label = word[p.gender] + (p.how === 'name' ? '?' : '') + (p.speaks ? ' · speaks' : ' · silent')
    const note = whyNote(p, false)
    p.mentions.forEach((m, i) => marks.push({ ...m, type: 'box', cls: s + (i ? ' thin' : ''), c, tag: i ? null : label, note }))
    for (const e of p.evidence) marks.push({ ...e, type: 'box', cls: (e.kind === 'they' ? 'dashed' : 'solid') + ' thin', c })
    for (const sp of p.speech) if (sp.kind !== 'continued') marks.push({ ...sp, type: 'under', cls: '', c })
    for (const q of p.quotes) marks.push({ ...q, type: 'under', cls: 'quote', c })
    for (const f of p.through) marks.push({ ...f, type: 'box', cls: 'solid flag', c: 'var(--flag)', tag: 'introduced as ' + f.word.toLowerCase() })
    for (const f of p.looks) marks.push({ ...f, type: 'box', cls: 'solid flag', c: 'var(--flag)', tag: 'described by looks' })
  }
  // the author: same colours and line styles, but an "author" label that looks
  // different from a speaking part, because they aren't one
  for (const a of verified.authors || []) {
    const c = `var(--${a.gender})`
    const label = 'author · ' + word[a.gender] + (a.how === 'name' ? '?' : '')
    const note = whyNote(a, true)
    a.mentions.forEach((m, i) => marks.push({ ...m, type: 'box', cls: style[a.how] + ' author' + (i ? ' thin' : ''), c, tag: i ? null : label, note }))
    for (const e of a.evidence) marks.push({ ...e, type: 'box', cls: (e.kind === 'they' ? 'dashed' : 'solid') + ' thin', c })
  }
  return marks
}

// what you see when you hover a name's label: how their gender was decided,
// then whether they were quoted, then how they were introduced.
// proper sentences, with capitals, the way you'd say it out loud.
function whyNote(p, isAuthor) {
  const lines = []
  const they = (p.evidence || []).some((e) => e.kind === 'they')
  const g = p.gender // 'woman', 'man' or 'unknown'
  const pn = g === 'woman' ? { is: "She's", isnt: "She isn't", obj: 'her', poss: 'her' }
    : g === 'man' ? { is: "He's", isnt: "He isn't", obj: 'him', poss: 'his' }
    : { is: "They're", isnt: "They aren't", obj: 'them', poss: 'their' }
  if (p.how === 'text') {
    const words = [...new Set((p.evidence || []).map((e) => e.word.toLowerCase()))].slice(0, 3).map((w) => `"${w}"`)
    const joined = words.length > 1 ? words.slice(0, -1).join(', ') + ' and ' + words[words.length - 1] : words[0]
    lines.push(words.length ? `${pn.is} counted as a ${g} because the article uses ${joined}.` : `${pn.is} counted as a ${g} because of how the article describes ${pn.obj}.`)
  } else if (p.how === 'known') {
    const k = SP.knownPerson(p) || {}
    const where = k.source === 'wikidata' ? `on Wikidata${k.description ? ` (${k.description})` : ''}` : 'in a list of public figures that was checked by hand'
    lines.push(k.gender === 'nonbinary'
      ? `The article doesn't say, but this person is listed as non-binary ${where}, so they're counted as a person without a gender.`
      : `The article doesn't say, but ${pn.is.toLowerCase()} listed as a ${g} ${where}.`)
  } else if (p.how === 'name') {
    lines.push(`The article doesn't say, so this is a guess from the first name. In the name lists, at least 95% of the people called ${p.first} are ${g === 'woman' ? 'women' : 'men'}.`)
    if (p.theyIgnored) lines.push(`The article also uses "they" after this name, which could mean a group of people, so the first name decided.`)
  } else if (they) {
    const said = (p.evidence || []).map((e) => e.word.toLowerCase()).find((w) => !/^(they|them|their|themselves|themself)$/.test(w))
    lines.push(said ? `The article says "${said}", so they're counted as a person without a gender.` : `The article uses "they" for this person and the name doesn't say, so they're counted as a person without a gender.`)
  } else {
    lines.push(`We can't tell this person's gender. The article doesn't say and the first name doesn't help.`)
  }
  // the author's note is just how their gender was decided. the "author" label on the
  // box already says who they are, and authors aren't counted as speakers.
  if (!isAuthor) {
    lines.push(p.speaks ? (p.words ? `${pn.is} quoted for ${p.words} words.` : `${pn.is} quoted in the article.`) : `${pn.isnt} quoted anywhere in the article.`)
    for (const f of p.through || []) lines.push(`The article introduces ${pn.obj} through someone else, as "${f.word.toLowerCase()}".`)
    if ((p.looks || []).length) lines.push(`The article mentions ${pn.poss} looks: ${[...new Set(p.looks.map((f) => `"${f.word.toLowerCase()}"`))].join(', ')}.`)
  }
  return lines.join('\n')
}

// ---------------------------------------------------------------------------
// hover notes ("glosses"). instead of the browser's own grey tooltip, a small
// black readout appears straight away, joined to what you're pointing at by a
// dotted line, and its text types itself in, like the machine explaining itself.
// works in any of our see-through layers (the page one and the corner box).
// ---------------------------------------------------------------------------
var glossEl = null, glossTimer = null

function gloss(target, text, color) {
  target.addEventListener('pointerenter', () => showGloss(target, text, color))
  target.addEventListener('pointerleave', hideGloss)
}

function showGloss(target, text, color) {
  hideGloss()
  const container = target.getRootNode().querySelector('.layer')
  if (!container) return
  const g = document.createElement('div')
  g.className = 'gloss'
  g.style.setProperty('--c', color || 'var(--unknown)')
  g.textContent = text // full text first, to measure it
  g.style.left = '0px'; g.style.top = '0px' // measure from the corner, so the text wraps the way it will when it's placed
  container.appendChild(g)
  const t = target.getBoundingClientRect(), r = g.getBoundingClientRect()
  // below the thing if there's room, above if not
  const below = t.bottom + 10 + r.height < innerHeight
  const left = Math.max(6, Math.min(innerWidth - r.width - 6, t.left))
  g.classList.toggle('up', !below)
  g.style.left = left + 'px'
  g.style.top = (below ? t.bottom + 10 : t.top - 10 - r.height) + 'px'
  g.style.setProperty('--x', Math.max(4, Math.min(r.width - 8, t.left + 6 - left)) + 'px')
  glossEl = g
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  // fix its size, then type the text in (about 4 letters a frame)
  g.style.width = r.width + 'px'
  g.style.height = r.height + 'px'
  let i = 0
  g.textContent = ''
  glossTimer = setInterval(() => {
    i += 4
    g.textContent = text.slice(0, i)
    if (i >= text.length) clearInterval(glossTimer)
  }, 16)
}

function hideGloss() {
  clearInterval(glossTimer)
  if (glossEl) glossEl.remove()
  glossEl = null
}

// make the boxes for every mark (hidden until the line reaches them)
function build(article, marks, on) {
  const els = []
  for (const m of marks) {
    const range = SP.rangeFor(article, m.start, m.end)
    if (!range) continue
    let first = true
    for (const r of range.getClientRects()) {
      if (r.width < 1) continue
      const el = document.createElement('div')
      el.className = m.type + (m.cls ? ' ' + m.cls : '') + (on ? ' on' : '')
      el.style.setProperty('--c', m.c)
      const pad = m.type === 'box' ? 2 : 0
      el.style.left = r.left + scrollX - pad + 'px'
      el.style.top = r.top + scrollY - pad + (m.type === 'under' ? r.height + 1 : 0) + 'px'
      el.style.width = r.width + pad * 2 + 'px'
      if (m.type === 'box') el.style.height = r.height + pad * 2 + 'px'
      if (m.tag && first) {
        const tag = document.createElement('span')
        tag.className = 'tag'
        tag.textContent = m.tag
        if (m.note) { tag.classList.add('why'); gloss(tag, m.note, m.c) }
        el.appendChild(tag)
      }
      first = false
      layer.appendChild(el)
      els.push({ el, y: r.top + scrollY })
    }
  }
  nudgeTags()
  return els
}

// labels that land on top of each other slide along to the right
function nudgeTags() {
  const placed = []
  for (const tag of layer.querySelectorAll('.tag')) {
    for (let tries = 0; tries < 12; tries++) {
      const r = tag.getBoundingClientRect()
      const hit = placed.find((p) => r.left < p.right && r.right > p.left && r.top < p.bottom && r.bottom > p.top)
      if (!hit) break
      tag.style.left = (parseFloat(tag.style.left) || -1.5) + (hit.right - r.left) + 3 + 'px'
    }
    placed.push(tag.getBoundingClientRect())
  }
}

// ---------------------------------------------------------------------------
// the reveal: one sweep down the article, boxes light up as the line passes
// ---------------------------------------------------------------------------
// view: 'small' or 'full' for the corner box afterwards. left out = your setting.
SP.reveal = function (article, verified, score, view) {
  if (state && state.stop) state.stop()
  ensureLayer()
  layer.classList.remove('hidden')
  for (const el of [...layer.querySelectorAll('.box, .under, .chip')]) el.remove()

  const marks = marksFor(verified)
  const els = build(article, marks, false)
  const b = bounds(article.root)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const duration = reduced ? 0 : Math.max(1600, Math.min(4200, 1200 + b.height / 3))

  const scan = document.createElement('div')
  scan.className = 'scan'
  scan.innerHTML = '<span></span>'
  layer.appendChild(scan)
  const people = verified.people.length
  let running = true
  const t0 = performance.now()
  const frame = (t) => {
    if (!running) return
    const k = duration ? Math.min(1, (t - t0) / duration) : 1
    const y = b.top + k * b.height
    scan.style.left = b.left + 'px'
    scan.style.width = b.width + 'px'
    scan.style.top = y + 'px'
    let seen = 0
    for (const e of els) if (e.y <= y) { e.el.classList.add('on'); seen++ }
    scan.firstChild.textContent = `reading · ${verified.reader} · ${Math.round((seen / Math.max(1, els.length)) * people)} people`
    if (k < 1) requestAnimationFrame(frame)
    else { setTimeout(() => scan.remove(), 300); SP.chip(article, verified, score, false, view) }
  }
  requestAnimationFrame(frame)
  state = { article, verified, score, stop: () => { running = false; scan.remove() } }
  window.addEventListener('resize', onResize)
}

// if the window changes size, the text moves: redraw the boxes where they now are
var resizeTimer = null
function onResize() {
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    if (!state || !state.verified || !layer) return
    for (const el of [...layer.querySelectorAll('.box, .under')]) el.remove()
    build(state.article, marksFor(state.verified), true)
  }, 150)
}

// a one-line note in the corner, for when there's nothing to draw
SP.note = function (message) {
  SP.clear()
  ensureBox()
  const chip = make('div', 'chip', 'speaking parts: ' + message)
  chip.addEventListener('click', SP.clear)
  box.appendChild(chip)
  setTimeout(SP.clear, 4000)
}

// ---------------------------------------------------------------------------
// the small mark in the corner
// ---------------------------------------------------------------------------
// "written by: a woman" / "written by: a man?, not gendered"
function authorLine(authors) {
  if (!authors.length) return 'written by: no author found'
  const word = { woman: 'a woman', man: 'a man', unknown: 'not gendered' }
  return 'written by: ' + authors.map((a) => word[a.gender] + (a.how === 'name' ? '?' : '')).join(', ')
}

// ---------------------------------------------------------------------------
// the corner box: this article only. the running total lives in the popup.
// it sits in the browser's top layer (a popover), so a cookie bar or another
// pop-up can't cover it. it starts small: click to open it, drag it anywhere
// (it remembers where), and × hides it along with the boxes on the page.
// ---------------------------------------------------------------------------
var boxHost = null, box = null
var boxArgs = null      // what the box is showing, so it can redraw itself
var boxView = 'small'   // 'small' (one line) or 'full'
var boxAt = undefined   // where the user dragged it: { left, top }. undefined = not loaded yet
var boxDragged = false  // a drag ends with a click; this stops that click opening the box
var fadeTimer = null

// make an element with its text set safely (textContent, never innerHTML)
function make(tag, cls, text) {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (text !== undefined) e.textContent = text
  return e
}

function ensureBox() {
  if (boxHost && boxHost.isConnected) return
  boxHost = document.createElement('div')
  boxHost.id = 'speaking-parts-box'
  // popover = top layer: above anything the page does with z-index, cookie bars included
  boxHost.setAttribute('popover', 'manual')
  boxHost.style.cssText = 'position:fixed;inset:auto;right:14px;bottom:14px;margin:0;padding:0;border:0;background:none;overflow:visible;z-index:2147483647;'
  const shadow = boxHost.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent = CSS
  box = document.createElement('div')
  box.className = 'layer'
  shadow.append(style, box)
  document.documentElement.appendChild(boxHost)
  paintTheme()
  try { boxHost.showPopover() } catch (e) { /* older chrome: the z-index above still applies */ }
}

// move the box to a spot on screen, kept inside the window
function placeBox(left, top) {
  const r = boxHost.getBoundingClientRect()
  const x = Math.max(0, Math.min(innerWidth - r.width, left))
  const y = Math.max(0, Math.min(innerHeight - r.height, top))
  boxHost.style.right = 'auto'
  boxHost.style.bottom = 'auto'
  boxHost.style.left = x + 'px'
  boxHost.style.top = y + 'px'
  return { left: x, top: y }
}

// press anywhere on the box (not on its links) and move it. a small wobble is a click, not a drag.
function startDrag(e) {
  if (e.button !== 0 || e.target.closest('a')) return
  if (boxView === 'full' && !e.target.closest('b')) return // in the full box only the verdict line drags, so the rest can be selected
  boxDragged = false
  const r = boxHost.getBoundingClientRect()
  const sx = e.clientX, sy = e.clientY
  let moved = false
  const move = (ev) => {
    if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return
    moved = true
    placeBox(r.left + ev.clientX - sx, r.top + ev.clientY - sy)
  }
  const up = () => {
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    if (!moved) return
    boxDragged = true
    boxAt = { left: parseFloat(boxHost.style.left), top: parseFloat(boxHost.style.top) }
    chrome.storage.local.get('settings').then(({ settings = {} }) =>
      chrome.storage.local.set({ settings: { ...settings, boxAt } }))
  }
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
}

// the buttons in the box
function act(name) {
  if (!boxArgs) return
  const { article, verified, score, quiet } = boxArgs
  if (name === 'expand') { boxView = 'full'; renderBox() }
  if (name === 'shrink') { boxView = 'small'; renderBox() }
  if (name === 'close') SP.clear()
  // auto mode: the highlights aren't drawn yet, so draw them now
  if (name === 'toggle' && quiet) SP.reveal(article, verified, score, 'full')
}

// the hover note on the count line: how the genders in this article were decided
function sureNote(how) {
  const n = (x) => (x === 1 ? '1 person' : `${x} people`)
  const parts = []
  if (how.text) parts.push(`known from the article's own words for ${n(how.text)}`)
  if (how.known) parts.push(`looked up as a public figure for ${n(how.known)}`)
  if (how.name) parts.push(`guessed from a first name for ${n(how.name)}`)
  if (how.none) parts.push(`unknown for ${n(how.none)}`)
  if (!parts.length) return ''
  const list = parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0]
  return `Gender is ${list}.`
}

// "women: 2 of the 9 people quoted, and 14% of the quoted words"
function shareText(counts) {
  const s = counts.speakers, w = counts.words
  const total = s.woman + s.man + s.unknown
  if (total < 2) return ''
  const words = w.woman + w.man + w.unknown
  return `women: ${s.woman} of the ${total} people quoted` + (words ? `, and ${Math.round((100 * w.woman) / words)}% of the quoted words` : '')
}

// "3 women, 6 men, 1 not gendered"
function countedText(c) {
  if (!(c.woman + c.man + c.unknown)) return 'nobody is quoted'
  return `${c.woman} wom${c.woman === 1 ? 'a' : 'e'}n, ${c.man} m${c.man === 1 ? 'a' : 'e'}n${c.unknown ? `, ${c.unknown} not gendered` : ''}`
}

function renderBox() {
  if (!boxArgs) return
  ensureBox()
  hideGloss()
  clearTimeout(fadeTimer)
  const { verified, score, quiet } = boxArgs
  const c = score.counts.speakers
  box.replaceChildren()

  // a link that runs an action. no href, so nothing navigates
  const btn = (name, text, title) => {
    const a = make('a', '', text)
    a.dataset.act = name
    a.title = title
    return a
  }
  // "2 women speak", "1 man speaks", "3 people with no gender speak"
  const speakNote = (n, cls) => {
    const verb = n === 1 ? 'speaks' : 'speak'
    if (cls === 'woman') return `${n} ${n === 1 ? 'woman' : 'women'} ${verb}.`
    if (cls === 'man') return `${n} ${n === 1 ? 'man' : 'men'} ${verb}.`
    return `${n} ${n === 1 ? 'person' : 'people'} with no gender ${verb}.`
  }
  // a coloured square and a number, with a note on hover
  const count = (n, cls, label) => {
    const s = make('span', 'count')
    const k = make('span', 'sq')
    k.style.setProperty('--c', `var(--${cls})`)
    s.append(k, String(n))
    gloss(s, speakNote(n, cls), `var(--${cls})`)
    return s
  }

  let chip
  if (boxView === 'small') {
    // one line: the verdict, then a square for each kind of speaker
    chip = make('div', 'chip small')
    const ctl = make('span', 'ctl')
    ctl.append(btn('expand', '+', 'open it up'), ' ', btn('close', '×', 'hide it and the boxes on the page'))
    chip.append(make('b', '', SP.verdictWord(score)),
      count(c.woman, 'woman', 'women'), count(c.man, 'man', 'men'), count(c.unknown, 'unknown', 'not gendered'), ctl)
  } else {
    // the full box, top to bottom: verdict, rung, counts, across your reading, the gap line if there is one, authors
    chip = make('div', 'chip full')
    const ctl = make('span', 'ctl')
    ctl.append(btn('shrink', '–', 'make it smaller'), ' ', btn('close', '×', 'hide it and the boxes on the page'))
    chip.append(ctl, make('b', '', SP.verdict(score)), make('span', '', score.label))
    // the share, always: a pass is a low bar (2 women and 7 men passes), and a short,
    // balanced article can fail (1 woman, 1 man). this line says how balanced it really was.
    const share = shareText(score.counts)
    if (share) chip.append(make('span', 'share', share))
    const counted = make('span', 'hint', countedText(c))
    const sure = sureNote(score.counts.how)
    if (sure) gloss(counted, sure, 'var(--unknown)')
    chip.append(make('i', 'gap-above', "this article's speaking parts, counted:"), counted)
    // this article next to everything you've read (once there's more than this one)
    if (boxArgs.across !== null) chip.append(make('i', '', `across your reading: women ${boxArgs.across}% of speaking parts.`))
    const gap = SP.gap(score.counts)
    if (gap) chip.append(make('span', 'heard', `named isn't the same as heard. women are ${gap.namedPct}% of the people named, ${gap.quotedPct}% of the people quoted.`))
    chip.append(make('i', '', authorLine(verified.authors || [])))
    // the highlights always stay on after a scan. only in auto mode, where they
    // haven't been drawn yet, is there a link to draw them
    if (quiet) {
      const foot = make('span', 'foot')
      foot.append(btn('toggle', 'show the highlights', 'draw the highlights on the page'))
      chip.append(foot)
    }
  }

  chip.addEventListener('pointerdown', startDrag)
  chip.addEventListener('click', (e) => {
    if (boxDragged) { boxDragged = false; return }
    const a = e.target.closest('a[data-act]')
    if (a) return act(a.dataset.act)
    if (boxView === 'small') { boxView = 'full'; renderBox() }
  })
  box.appendChild(chip)
  if (boxAt) placeBox(boxAt.left, boxAt.top)
  if (boxView === 'small') fadeTimer = setTimeout(() => chip.classList.add('faint'), 5000)
}

// the corner box for an article. view: 'small' (the default) or 'full'
SP.chip = async function (article, verified, score, quiet, view = 'small') {
  const { settings = {}, ledger = [] } = await chrome.storage.local.get(['settings', 'ledger'])
  if (boxAt === undefined) boxAt = settings.boxAt || null
  // women's share of speaking parts across every other article you've read.
  // null until there's at least one other article to compare with.
  const others = ledger.filter((e) => e.url !== article.url)
  const sp = others.reduce((a, e) => ({ w: a.w + e.counts.speakers.woman, all: a.all + e.counts.speakers.woman + e.counts.speakers.man + e.counts.speakers.unknown }), { w: 0, all: 0 })
  const across = sp.all ? Math.round((100 * sp.w) / sp.all) : null
  boxArgs = { article, verified, score, quiet, across }
  boxView = view
  renderBox()
}
