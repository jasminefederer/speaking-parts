// the one visual idea: a thin line sweeps down the article, and neon boxes
// appear round names and round the words that justified a gender.
//
//   colour = gender      acid yellow: woman, violet: man, grey: not gendered
//   line   = how sure    solid: the text says so, dotted: guessed from the name,
//                        dashed: no idea
//   orange               introduced through someone else, or by their looks
//   underline            where they're given words
//   inverted label       "author": the person who wrote it. not a source.
//
// nothing on the page itself is changed. everything is drawn in a separate
// see-through layer on top (a "shadow dom", so the site's styles can't leak in).

globalThis.SP = globalThis.SP || {}

const CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.layer { --woman: #e4ff3a; --man: #a58cff; --unknown: #b4b3ab; --flag: #ff6a3d; --ink: #0c0c0b;
  --mono: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace; }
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
  background: var(--c); color: var(--ink); }
.box.dashed .tag { background: var(--ink); color: var(--c); outline: 1px dashed var(--c); }
.box.author .tag { background: var(--ink); color: var(--c); outline: 1px solid var(--c); }
.box.on .tag { animation: tag-in .5s .25s ease-out both; }
/* the "woman?" / "man?" labels can be hovered for a note on how the guess was made.
   only the little label, never the box, so you can still click the page underneath. */
.tag.guess { pointer-events: auto; cursor: help; }
@keyframes tag-in { from { opacity: 0; transform: translateY(4px) scaleX(.4); transform-origin: left; } to { opacity: 1; transform: none; } }

.under { position: absolute; pointer-events: none; height: 0; border-bottom: 1.5px solid var(--c); opacity: 0; transition: opacity .6s; }
.under.on { opacity: .9; }
.under.quote { border-bottom-width: 1px; }
.under.quote.on { opacity: .4; }

.scan { position: absolute; height: 1.5px; pointer-events: none; background: var(--woman);
  box-shadow: 0 0 12px var(--woman), 0 0 2px var(--woman); }
.scan span { position: absolute; right: 0; top: 4px; font: 9px/1 var(--mono); letter-spacing: .04em;
  padding: 2px 4px; background: var(--woman); color: var(--ink); white-space: nowrap; }

.chip { position: fixed; right: 14px; bottom: 14px; max-width: 280px; pointer-events: auto; cursor: pointer;
  font: 10px/1.5 var(--mono); letter-spacing: .02em; color: #ecebe4; background: var(--ink);
  border: 1px solid #34342f; padding: 7px 9px; opacity: .94; transition: opacity .4s; }
.chip.faint { opacity: .45; }
.chip:hover { opacity: 1; }
.chip b, .chip span, .chip i { display: block; }
.chip b { font-weight: 400; color: var(--woman); letter-spacing: .04em; }
.chip i { font-style: normal; color: #8b8a83; }
.chip .gap-above { margin-top: 6px; }
.chip .heard { margin-top: 4px; }
.chip .x { display: inline; float: right; margin-left: 10px; color: #8b8a83; }
.chip .x:hover { color: #ecebe4; }

@media (prefers-reduced-motion: reduce) {
  .box.on, .box.on .tag { animation: none; }
  .scan { display: none; }
}
`

let host = null, layer = null, state = null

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
}

SP.clear = function () {
  if (state && state.stop) state.stop()
  state = null
  if (host) host.remove()
  host = layer = null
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
  const style = { text: 'solid', name: 'dotted', none: 'dashed' }
  const word = { woman: 'woman', man: 'man', unknown: 'not gendered' }
  for (const p of verified.people) {
    const c = `var(--${p.gender})`
    const s = style[p.how]
    const label = word[p.gender] + (p.how === 'name' ? '?' : '') + (p.speaks ? ' · speaks' : ' · silent')
    const guess = p.how === 'name' ? p.gender : null
    p.mentions.forEach((m, i) => marks.push({ ...m, type: 'box', cls: s + (i ? ' thin' : ''), c, tag: i ? null : label, guess }))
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
    const guess = a.how === 'name' ? a.gender : null
    a.mentions.forEach((m, i) => marks.push({ ...m, type: 'box', cls: style[a.how] + ' author' + (i ? ' thin' : ''), c, tag: i ? null : label, guess }))
    for (const e of a.evidence) marks.push({ ...e, type: 'box', cls: (e.kind === 'they' ? 'dashed' : 'solid') + ' thin', c })
  }
  return marks
}

// what you see when you hover a "?" label.
// the browser's own little tooltip: no new ui, and it only shows if you go looking.
function guessNote(gender) {
  const girls = gender === 'woman' ? 'girls' : 'boys'
  return `guessed from the first name. the article never says.\n` +
    `the name lists say this name goes to ${girls} at least 95% of the time, so unisex names like sam can still get guessed.\n` +
    `a guess, not a fact. more under "about & limits" in the popup.`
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
        if (m.guess) { tag.classList.add('guess'); tag.title = guessNote(m.guess) }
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
SP.reveal = function (article, verified, score) {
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
    else { setTimeout(() => scan.remove(), 300); SP.chip(article, verified, score, false) }
  }
  requestAnimationFrame(frame)
  state = { article, verified, score, stop: () => { running = false; scan.remove() } }
  window.addEventListener('resize', onResize)
}

// if the window changes size, the text moves: redraw the boxes where they now are
let resizeTimer = null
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
  ensureLayer()
  const chip = document.createElement('div')
  chip.className = 'chip'
  chip.textContent = 'speaking parts: ' + message
  chip.addEventListener('click', SP.clear)
  layer.appendChild(chip)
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

SP.chip = function (article, verified, score, quiet) {
  ensureLayer()
  for (const el of [...layer.querySelectorAll('.chip')]) el.remove()
  const c = score.counts.speakers
  const speakers = c.woman + c.man + c.unknown
  const chip = document.createElement('div')
  chip.className = 'chip'
  // the box, top to bottom:
  //   FAILS the speaking parts test          <- the verdict
  //   women named, but no speaking parts     <- the rung
  //   this article's speaking parts, counted:
  //   0 women, 4 men, 1 not gendered
  //   named isn't the same as heard. ...     <- only when there's a clear gap
  //   written by: a woman
  const counted = speakers
    ? `${c.woman} wom${c.woman === 1 ? 'a' : 'e'}n, ${c.man} m${c.man === 1 ? 'a' : 'e'}n${c.unknown ? `, ${c.unknown} not gendered` : ''}`
    : 'nobody is quoted'
  const gap = SP.gap(score.counts)
  const lines = [
    ['b', SP.verdict(score)],
    ['span', score.label],
    ['i', "this article's speaking parts, counted:", 'gap-above'],
    ['span', counted],
  ]
  if (gap) lines.push(['span', `named isn't the same as heard. women are ${gap.namedPct}% of the people named, ${gap.quotedPct}% of the people quoted.`, 'heard'])
  lines.push(['i', authorLine(verified.authors || [])])
  if (quiet) lines.push(['i', 'click to see'])

  // built with textContent, never innerHTML, so nothing from the article can sneak in as code
  const x = document.createElement('span')
  x.className = 'x'; x.title = 'clear'; x.textContent = '×'
  chip.appendChild(x)
  for (const [tag, text, cls] of lines) {
    const el = document.createElement(tag)
    el.textContent = text
    if (cls) el.className = cls
    chip.appendChild(el)
  }
  chip.title = quiet ? 'speaking parts: click to see the reading' : 'speaking parts: click to hide or show the boxes'
  chip.addEventListener('click', (e) => {
    if (e.target.classList.contains('x')) return SP.clear()
    if (quiet) return SP.reveal(article, verified, score)
    layer.classList.toggle('hidden')
  })
  layer.appendChild(chip)
  setTimeout(() => chip.classList.add('faint'), 5000)
}
