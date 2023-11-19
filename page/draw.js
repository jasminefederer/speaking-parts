// the one visual idea: a thin line sweeps down the article, and neon boxes
// appear round names and round the words that justified a gender.
//
//   colour = gender      acid yellow: woman, violet: man, grey: not gendered
//                        (in day mode: deeper aquamarine for women, on a light box)
//   line   = how sure    solid: the text says so, dotted: guessed from the name,
//                        dashed: no idea
//   red                  introduced through someone else, or by their looks
//   underline            where they're given words
//   inverted label       "author": the person who wrote it. not a source.
//
// nothing on the page itself is changed. everything is drawn in a separate
// see-through layer on top (a "shadow dom", so the site's styles can't leak in).

globalThis.SP = globalThis.SP || {}

var CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.layer { --woman: #e4ff3a; --man: #a58cff; --unknown: #b4b3ab; --flag: #ff3b30;
  --bg: #0c0c0b;      /* the corner box and the hover notes */
  --on: #0c0c0b;      /* letters on a coloured label */
  --fg: #ecebe4; --dim: #8b8a83; --edge: #34342f; --edge2: #6b6b62; --shade: rgba(0,0,0,.55);
  --mono: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace; }
/* day: light box, dark letters, aquamarine instead of yellow (yellow vanishes on white) */
.layer.day { --woman: #008a6e; --man: #6e4fe0; --unknown: #6b6a63; --flag: #d92b20;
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
/* pointing at a label turns it into a faint outline, so you can read what it was covering */
.box .tag.why:hover { background: transparent; color: transparent; outline: 1px dotted var(--c); }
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
  transition: opacity .4s, font-size .3s ease, padding .3s ease, max-width .3s ease, width .3s ease, height .3s ease; }
.chip:active { cursor: grabbing; }
/* the full box: its text can be selected. you drag it by the verdict line instead. */
.chip.full { user-select: text; -webkit-user-select: text; cursor: default; }
/* long sentences wrap inside the box. they don't set its width, or the shorter lines would leave an empty column under the buttons */
.chip.full .wrap { width: 0; min-width: 100%; }
.chip.full b { cursor: grab; white-space: nowrap; }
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
.chip a { color: var(--dim); cursor: pointer; text-decoration: none; }
.chip a:hover { color: var(--fg); }
.chip .ctl { float: right; display: inline; margin-left: 10px; }
.chip .ctl a { margin-left: 8px; }
.chip .foot { margin-top: 6px; }
.chip .foot a { text-decoration: underline dotted; text-underline-offset: 2px; }

/* small view: one line. FAILS ■ 0 ■ 6 */
.chip.small { display: flex; align-items: center; gap: 10px; white-space: nowrap; padding: 5px 8px; }
.chip.small b { display: inline; }
.chip.small .ctl { margin-left: 0; }
.chip.small .ctl a:first-child { margin-left: 0; }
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

// × in the corner box hides the box and the highlights but keeps the result in memory, so the popup
// can bring them back (SP.show) without reading the article again. anything that clears the page
// (a new scan) forgets it.
var userHid = false
SP.hide = function () {
  if (!host && !boxHost) return
  hideGloss()
  if (host) host.style.display = 'none'
  if (boxHost) boxHost.style.display = 'none'
  userHid = true
}
SP.canShow = () => userHid && !!state && !!state.verified && !!host && host.isConnected
SP.show = function () {
  if (!SP.canShow()) return false
  host.style.display = ''
  if (boxHost) boxHost.style.display = ''
  userHid = false
  return true
}

// auto mode reads quietly, so while it works there's a small note in the corner box's place:
// "speaking parts · auto scan on · reading...". it only shows if reading takes more than half a second
// (so fast pages don't flash it), and the real corner box replaces it. returns a function that
// takes it away early. it also takes itself away after 20 seconds, in case the scan never finishes.
var workingCancel = null
SP.working = function (text) {
  if (workingCancel) workingCancel()
  let chip = null, dots = null, gone = false
  const t0 = performance.now()
  const cancel = () => {
    gone = true
    clearTimeout(show); clearTimeout(giveUp); clearInterval(dots)
    if (chip && chip.isConnected) chip.remove()
    if (workingCancel === cancel) workingCancel = null
  }
  const show = setTimeout(() => {
    if (gone) return
    ensureBox()
    chip = make('div', 'chip small', '')
    const line = () => { const n = 1 + (Math.floor((performance.now() - t0) / 450) % 3); chip.textContent = text + '.'.repeat(n) + '\u00a0'.repeat(3 - n) }
    line(); dots = setInterval(line, 450)
    box.replaceChildren(chip)
    if (boxAt) placeBox(boxAt.left, boxAt.top)
  }, 500)
  const giveUp = setTimeout(cancel, 20000)
  workingCancel = cancel
  return cancel
}

SP.clear = function () {
  if (workingCancel) workingCancel()
  userHid = false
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

// slow at the ends, quicker in the middle, so the line glides instead of ticking
var ease = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2)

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
  const fx = SP.fx ? SP.fx(layer, article, scan) : null // scan-animation branch: the extra effects (fx.js)
  const speed = SP.fxSpeed ? SP.fxSpeed() : 1 // scan-animation branch: 1 is normal, 0.5 half as fast
  let running = true
  const t0 = performance.now()
  // the line moves at a steady pace, the same on a short article and a very long one (about 230px a second
  // at normal speed), and stays in the part of the article you can see, going down and back up like a
  // scanner bed. before, it crossed the whole article in the same few seconds, so on a long page it flew.
  const PACE = 230
  let y = null, way = 1, last = t0
  const loop = (t) => {
    if (!running) return
    const b = bounds(article.root)
    let top = Math.max(b.top, scrollY), bottom = Math.min(b.top + b.height, scrollY + innerHeight)
    if (bottom - top < 40) { top = b.top; bottom = b.top + b.height } // none of it on screen: the whole article
    if (y === null) y = top
    // slower at the ends, so it turns round gently
    const at = Math.min(1, Math.max(0, (y - top) / Math.max(1, bottom - top)))
    y += way * PACE * speed * (0.6 + 0.4 * Math.sin(Math.PI * at)) * Math.min(100, t - last) / 1000
    last = t
    if (y >= bottom) { y = bottom; way = -1 } else if (y <= top) { y = top; way = 1 }
    scan.style.left = b.left + 'px'
    scan.style.width = b.width + 'px'
    scan.style.top = y + 'px'
    scan.firstChild.textContent = label + '.'.repeat(1 + (Math.floor((t - t0) / 450) % 3))
    if (fx) fx.frame(y, t)
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
  state = { scan, reading: true, since: t0, stop: () => { running = false; scan.remove(); if (fx) fx.stop() } }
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
  const pn = g === 'woman' ? { is: "She's", obj: 'her', poss: 'her' }
    : g === 'man' ? { is: "He's", obj: 'him', poss: 'his' }
    : { is: "They're", obj: 'them', poss: 'their' }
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
    if (p.lookedUpAs) {
      // a surname on its own, looked up on wikidata: say who it took them for, so a wrong match shows
      const k = p.lookedUpAs
      const who = `${k.label}${k.description ? ` (${k.description})` : ''}`
      lines.push(k.why === 'context'
        ? `The article only ever says "${p.name}", so this is a guess. Of the well-known people called ${p.name} on Wikidata, ${who} is the one whose work fits this article, and is listed as a ${g}.`
        : `The article only ever says "${p.name}", so this is a guess. The best-known person called ${p.name} on Wikidata is ${who}, who is listed as a ${g}.`)
    } else {
      const n = p.guessedFrom || p.first
      const src = SP.nameSource(n) || {}
      const many = g === 'woman' ? 'women' : 'men', ones = g === 'woman' ? "woman's" : "man's"
      const share = src.list === 'us' ? `In US birth records, at least 95% of the people called ${n} are ${many}.`
        : src.list === 'agreed' ? `In US birth records, at least 90% of the people called ${n} are ${many}, and a list of names from around 50 countries agrees.`
        : src.list === 'world' ? `A list of names from around 50 countries gives ${n} as a ${ones} name.`
        : `It's known as a ${ones} name.`
      lines.push(p.first
        ? `The article doesn't say, so this is a guess from the first name. ${share}`
        : `The article doesn't say, and only ever calls ${pn.obj} ${n}, so this is a guess from that name. ${share}`)
    }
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
    // the label already says "speaks" or "silent", so this only adds how many words
    if (p.speaks && p.words) lines.push(`${pn.is} quoted for ${p.words} words.`)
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

// opts.keep: the thing the note is about (a name's box), which the note must not cover.
// without it the note goes below what you point at, as before.
function gloss(target, text, color, opts) {
  target.addEventListener('pointerenter', () => showGloss(target, text, color, opts))
  target.addEventListener('pointerleave', hideGloss)
}

function showGloss(target, text, color, opts = {}) {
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
  // a name's label sits just above the name, so its note goes above the label too (over the
  // line the label already hides, never over the name). only if there's no room up there does
  // it go below the name itself. anything else (the corner box) goes below, if there's room.
  const k = opts.keep ? opts.keep.getBoundingClientRect() : null
  const roomBelow = (k || t).bottom + 10 + r.height < innerHeight
  const roomAbove = t.top - 10 - r.height >= 0
  const below = k ? !roomAbove && roomBelow : roomBelow
  const left = Math.max(6, Math.min(innerWidth - r.width - 6, t.left))
  g.classList.toggle('up', !below)
  g.style.left = left + 'px'
  g.style.top = (below ? (k || t).bottom + 10 : t.top - 10 - r.height) + 'px'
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
        if (m.note) { tag.classList.add('why'); gloss(tag, m.note, m.c, { keep: el }) }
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

// a label sits on the line above its name, so it can land on other labels, or on other names.
// each label first slides right to clear any name box (but never past the end of its own name,
// or it would stop looking like it belongs to it; if it can't clear them it stays put, and
// pointing at it makes it see-through). then it slides right to clear the labels already placed.
// this works in page coordinates from the boxes' own numbers, not getBoundingClientRect, because
// a box that's still animating in is drawn scaled and would measure wrong.
function nudgeTags() {
  const boxes = [...layer.querySelectorAll('.box')].map((el) => ({ el, left: parseFloat(el.style.left), top: parseFloat(el.style.top), w: parseFloat(el.style.width), h: parseFloat(el.style.height) }))
  const spot = (tag, owner) => {
    const left = owner.left + (parseFloat(tag.style.left) || -1.5), w = tag.offsetWidth, h = tag.offsetHeight
    const bottom = owner.top - 1.5 // the label's margin leaves it just above the box
    return { left, right: left + w, top: bottom - h, bottom }
  }
  const placed = []
  for (const tag of layer.querySelectorAll('.tag')) {
    const owner = boxes.find((b) => b.el === tag.parentElement)
    if (!owner) continue
    const home = parseFloat(tag.style.left) || -1.5
    for (let tries = 0; tries < 12; tries++) {
      const r = spot(tag, owner)
      const hit = boxes.find((b) => b !== owner && r.left < b.left + b.w && r.right > b.left && r.top < b.top + b.h && r.bottom > b.top)
      if (!hit) break
      const next = (parseFloat(tag.style.left) || -1.5) + (hit.left + hit.w - r.left) + 3
      if (next > owner.w - 6) { tag.style.left = home + 'px'; break } // can't clear it without leaving its own name
      tag.style.left = next + 'px'
    }
    for (let tries = 0; tries < 12; tries++) {
      const r = spot(tag, owner)
      const hit = placed.find((p) => r.left < p.right && r.right > p.left && r.top < p.bottom && r.bottom > p.top)
      if (!hit) break
      tag.style.left = (parseFloat(tag.style.left) || -1.5) + (hit.right - r.left) + 3 + 'px'
    }
    placed.push(spot(tag, owner))
  }
}

// ---------------------------------------------------------------------------
// the reveal: one sweep down the article, boxes light up as the line passes
// ---------------------------------------------------------------------------
// view: 'small' or 'full' for the corner box afterwards. left out = your setting.
SP.reveal = function (article, verified, score, view) {
  // scan-animation branch (fx.js): "when ready" has no sweep of its own. the animation that has been
  // playing while the page was read carries on, and the boxes come in once it's played for as long
  // as the sweep used to take. so the scan is never longer than it was.
  if (SP.fxHighlight && SP.fxHighlight() === 'ready' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return revealWhenReady(article, verified, score, view)
  }
  if (state && state.stop) state.stop()
  ensureLayer()
  layer.classList.remove('hidden')
  for (const el of [...layer.querySelectorAll('.box, .under, .chip')]) el.remove()

  const marks = marksFor(verified)
  const els = build(article, marks, false)
  const b = bounds(article.root)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  // one slow pass, about 600px a second, never quicker than 3.5s or slower than 8s
  const duration = reduced ? 0 : Math.max(3500, Math.min(8000, b.height * 1.6)) / (SP.fxSpeed ? SP.fxSpeed() : 1) // (fx.js can slow it down)

  const scan = document.createElement('div')
  scan.className = 'scan'
  scan.innerHTML = '<span></span>'
  layer.appendChild(scan)
  const fx = SP.fx ? SP.fx(layer, article, scan) : null // scan-animation branch: the extra effects (fx.js)
  lastShown = { article, verified, score }
  if (SP.fxPanel) SP.fxPanel()
  const people = verified.people.length
  // scan-animation branch (fx.js): when the boxes light up. 'with' the line, 'lag' behind it
  // by a second or so each, or 'after' the sweep, top to bottom. no motion = straight away.
  const when = duration && SP.fxHighlight ? SP.fxHighlight() : 'with'
  els.sort((a, c) => a.y - c.y).forEach((e, i) => { e.rank = i })
  const jitter = (i) => { const h = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return h - Math.floor(h) } // the same for the same box
  let running = true, swept = false
  const t0 = performance.now()
  const frame = (t) => {
    if (!running) return
    const k = duration ? ease(Math.min(1, (t - t0) / duration)) : 1
    const y = b.top + k * b.height
    if (k < 1) {
      scan.style.left = b.left + 'px'
      scan.style.width = b.width + 'px'
      scan.style.top = y + 'px'
      if (fx) fx.frame(y, t)
    } else if (!swept) { swept = true; setTimeout(() => scan.remove(), 300); if (fx) fx.stop() }
    let seen = 0, waiting = false
    for (const e of els) {
      if (e.lit) { seen++; continue }
      // the moment the line reaches it (or, for 'after', the moment the sweep ends)
      if (e.due === undefined && (when === 'after' ? k >= 1 : e.y <= y)) {
        e.due = t + (when === 'lag' ? 600 + jitter(e.rank) * 1600 : when === 'after' ? Math.min(2500, els.length * 90) * (e.rank / els.length) : 0)
      }
      if (e.due !== undefined && t >= e.due) { e.el.classList.add('on'); e.lit = true; seen++ } else waiting = true
    }
    const found = Math.round((seen / Math.max(1, els.length)) * people)
    scan.firstChild.textContent = `scanning · ${found} ${found === 1 ? 'person' : 'people'} found`
    if (k < 1 || waiting) requestAnimationFrame(frame)
    else SP.chip(article, verified, score, false, view)
  }
  requestAnimationFrame(frame)
  state = { article, verified, score, stop: () => { running = false; scan.remove(); if (fx) fx.stop() } }
  window.addEventListener('resize', onResize)
}

function revealWhenReady(article, verified, score, view) {
  // nothing playing yet (a replay from the panel): start the animation first. this clears the layer, so it comes first
  if (!(state && state.reading)) SP.startReading(article, 'scanning')
  const reading = state
  ensureLayer()
  layer.classList.remove('hidden')
  for (const el of [...layer.querySelectorAll('.box, .under, .chip')]) el.remove()
  const els = build(article, marksFor(verified), false).sort((a, c) => a.y - c.y)
  lastShown = { article, verified, score }
  if (SP.fxPanel) SP.fxPanel()

  const b = bounds(article.root)
  // the corner box shows up this long after reading began (the old sweep took 3.5 to 8 seconds) and no later, whatever the animation is doing: the boxes start coming in early enough
  // to be done by then, and the animation fades out as they arrive. (if reading itself took longer,
  // they come in the moment it's ready, which is still sooner than the old sweep would have finished.)
  const least = 3000 // fixed, however long the article is: the animation is about what's on screen, so a long page needn't wait longer
  const span = Math.min(1200, els.length * 60) // the boxes arrive top to bottom over this long
  const elapsed = performance.now() - reading.since
  const timers = []
  let animating = true
  const endAnimation = () => { if (animating) { animating = false; reading.stop() } } // its canvas fades and falling letters land
  const me = {
    article, verified, score, pending: true,
    stop: () => { timers.forEach(clearTimeout); endAnimation(); me.pending = false },
  }
  state = me
  timers.push(setTimeout(endAnimation, Math.max(0, least - 600 - elapsed)))
  timers.push(setTimeout(() => {
    me.pending = false
    els.forEach((e, i) => timers.push(setTimeout(() => e.el.classList.add('on'), span * (i / Math.max(1, els.length)))))
    timers.push(setTimeout(() => SP.chip(article, verified, score, false, view), span + 500))
  }, Math.max(0, least - span - 500 - elapsed)))
  window.addEventListener('resize', onResize)
}

// scan-animation branch only: play the scan again with the last result, for the panel in fx.js.
// "with reading" does the back-and-forth sweep for a few seconds first, like a real scan.
var lastShown = null, replayTimer = null
SP.replay = function (withReading) {
  clearTimeout(replayTimer)
  if (!lastShown || !lastShown.article.root.isConnected) return
  const { article, verified, score } = lastShown
  if (!withReading) return SP.reveal(article, verified, score)
  SP.startReading(article, 'scanning')
  replayTimer = setTimeout(() => SP.reveal(article, verified, score), 4500)
}

// if the window changes size, the text moves: redraw the boxes where they now are
var resizeTimer = null
function onResize() {
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    if (!state || !state.verified || !layer || state.pending) return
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
// "written by Kate Example (a woman, guessed from her name)" / "written by Umir Irfan (gender not known)"
// the name is always given, so you can see who it read as the author. a wiki has no single author.
function authorLine(authors, collective) {
  if (collective) return 'no single author: written by many people'
  if (!authors.length) return 'no author found'
  // always the name, so you can see who it read as the author: "Kate Example (a woman, guessed from her name)"
  const one = (a) => {
    if (a.gender === 'unknown') return `${a.name} (gender not known)`
    const guess = a.how === 'name' ? `, guessed from ${a.gender === 'woman' ? 'her' : 'his'} name` : ''
    return `${a.name} (a ${a.gender}${guess})`
  }
  const all = authors.map(one)
  return 'written by ' + (all.length > 1 ? all.slice(0, -1).join(', ') + ' and ' + all[all.length - 1] : all[0])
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
  if (name === 'close') SP.hide()
  // auto mode: the highlights aren't drawn yet, so draw them now
  if (name === 'toggle' && quiet) SP.reveal(article, verified, score, 'full')
}

// the hover note on the count line: how the genders in this article were decided
function sureNote(how) {
  const n = (x) => (x === 1 ? '1 person' : `${x} people`)
  const parts = []
  if (how.text) parts.push(`known from the article's own words for ${n(how.text)}`)
  if (how.known) parts.push(`looked up as a public figure for ${n(how.known)}`)
  if (how.name) parts.push(`guessed from a name for ${n(how.name)}`)
  if (how.none) parts.push(`unknown for ${n(how.none)}`)
  if (!parts.length) return ''
  const list = parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0]
  return `Gender is ${list}.`
}

// "voice: women 12%, men 81%"
function wordsText(w) {
  const all = w.woman + w.man + w.unknown
  if (!all) return ''
  const pct = (x) => Math.round((100 * x) / all) + '%'
  return `voice: women ${pct(w.woman)}, men ${pct(w.man)}`
}

// "3 women, 6 men, 1 not gendered"
function countedText(c) {
  if (!(c.woman + c.man + c.unknown)) return 'nobody'
  return `${c.woman} wom${c.woman === 1 ? 'a' : 'e'}n, ${c.man} m${c.man === 1 ? 'a' : 'e'}n${c.unknown ? `, ${c.unknown} not gendered` : ''}`
}

// behind a paywall only the opening could be read (find.js), so the count is for that part
function paywallLine(text) {
  const el = make('i', 'hint', text)
  gloss(el, "This page is behind a paywall, so only its opening could be read. The count is for that part, and it isn't added to your total.", 'var(--unknown)')
  return el
}

// small <-> full (and the "reading" note -> the result): the box grows or shrinks to its new
// size instead of snapping. while it moves, the content sits in a wrapper already as wide as it
// will end up, so the text doesn't re-wrap on the way, and it fades in.
function morph(chip, from) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const to = { w: chip.offsetWidth, h: chip.offsetHeight }
  if (Math.abs(to.w - from.w) < 2 && Math.abs(to.h - from.h) < 2) return
  const cs = getComputedStyle(chip)
  const inner = make('div')
  inner.style.width = chip.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 'px'
  if (cs.display === 'flex') inner.style.cssText += `;display:flex;align-items:center;gap:${cs.columnGap};white-space:nowrap`
  inner.append(...chip.childNodes)
  chip.append(inner)
  chip.style.overflow = 'hidden'
  chip.style.minWidth = '0'
  chip.style.width = from.w + 'px'
  chip.style.height = from.h + 'px'
  chip.offsetWidth // let it settle at the old size, then move
  chip.style.width = to.w + 'px'
  chip.style.height = to.h + 'px'
  inner.animate({ opacity: [0, 1] }, { duration: 300, easing: 'ease' })
  setTimeout(() => {
    if (inner.parentNode !== chip) return // the box was rebuilt meanwhile
    chip.append(...inner.childNodes)
    inner.remove()
    chip.style.overflow = chip.style.minWidth = chip.style.width = chip.style.height = ''
  }, 320)
}

function renderBox() {
  if (!boxArgs) return
  ensureBox()
  hideGloss()
  clearTimeout(fadeTimer)
  const { article, verified, score, quiet } = boxArgs
  const c = score.counts.speakers
  const old = box.querySelector('.chip') // its size, so the new one can grow or shrink from it
  const from = old && { w: old.offsetWidth, h: old.offsetHeight }
  box.replaceChildren()

  // a link that runs an action. no href, so nothing navigates
  const btn = (name, text, title) => {
    const a = make('a', '', text)
    a.dataset.act = name
    gloss(a, title, 'var(--unknown)') // the same instant readout as everywhere else, not the browser's tooltip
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
    ctl.append(btn('expand', '+', 'expand'), ' ', btn('close', '×', 'hide it and the boxes. the extension popup can bring them back'))
    chip.append(make('b', '', SP.verdictWord(score)),
      count(c.woman, 'woman', 'women'), count(c.man, 'man', 'men'), count(c.unknown, 'unknown', 'not gendered'))
    if (article.paywalled) chip.append(paywallLine('opening only'))
    chip.append(ctl)
  } else {
    // the full box, top to bottom: verdict, rung (if it didn't pass), who was named, who was quoted, their share of the words, the gap line if there is one, the author
    chip = make('div', 'chip full')
    const ctl = make('span', 'ctl')
    ctl.append(btn('shrink', '–', 'minimise'), ' ', btn('close', '×', 'hide it and the boxes. the extension popup can bring them back'))
    // the verdict, then (only when it doesn't pass) the rung that says why. on a pass the
    // rung just repeats the rule. then who was quoted, and their share of the words: a pass
    // is a low bar (2 women and 7 men passes), so these say how balanced it really was.
    chip.append(ctl, make('b', '', SP.verdict(score)))
    if (!score.pass) chip.append(make('span', '', score.label))
    if (article.paywalled) chip.append(paywallLine('opening only: behind a paywall'))
    // everyone named (all the boxes on the page), then who of them was quoted
    const named = make('span', 'hint gap-above', 'named: ' + countedText(score.counts.people))
    const sure = sureNote(score.counts.how)
    if (sure) gloss(named, sure, 'var(--unknown)')
    chip.append(named, make('span', '', 'heard: ' + countedText(c)))
    const words = wordsText(score.counts.words)
    if (words) chip.append(make('span', '', words))
    const gap = SP.gap(score.counts)
    if (gap) chip.append(make('span', 'heard wrap', `named isn't the same as heard: women are ${gap.namedPct}% of the people named, ${gap.quotedPct}% of those heard`))
    chip.append(make('i', 'gap-above wrap', authorLine(verified.authors || [], article.collective)))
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
  if (from) morph(chip, from)
  if (boxView === 'small') fadeTimer = setTimeout(() => chip.classList.add('faint'), 5000)
}

// the corner box for an article. view: 'small' (the default) or 'full'
SP.chip = async function (article, verified, score, quiet, view = 'small') {
  const { settings = {} } = await chrome.storage.local.get('settings')
  if (boxAt === undefined) boxAt = settings.boxAt || null
  boxArgs = { article, verified, score, quiet }
  boxView = view
  renderBox()
}
