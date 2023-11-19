// scan-animation branch: the scanning animation. draw.js calls SP.fx while the line moves.
// the real extension plays one fixed set (LIVE, below). the demo page (tests/demo.html) has a
// little panel in the bottom left corner to try every look, switch them on and off together,
// and replay the scan.
//
//   line            what's on main: just the line
//   trail           the line leaves a fading band of scanlines behind it
//   crawler         thin boxes flicker round every word as the line passes, then let go
//   letters         the letters under the line lift off, scramble and settle back, in rainbow
//
//   select          each line of text gets selected, left to right, like someone dragging
//                   over it, then let go
//   invert          words flick to inverted blocks (dark block, light letters) and back
//   falling         letters drop out of the text as the line passes, and grow back after
//   boxes           a box round every single letter, flickering, some filled in
//
//   pop             some words jump out of the text, expand, hold, then settle back
//   spin            some words rotate a full turn as the line passes
//   jump            some words hop and bounce on the spot
//   tumble          pop and spin together
//
//   rainbow sweep   a rainbow wash travels with the line, colouring the text as it goes
//   rainbow smear   the letters get dragged after the line in rainbow streaks
//   mix             all of the above at once, a different one for each line of text
//
// the sweep styles and the box outlines are toggles: switch any on and off, and whatever is
// on plays together (in the order they're listed here). with none on you get the plain line
// and the normal boxes. line speed and when the boxes arrive are pick-one.
//
// like everything else, it's drawn in our see-through layer. the page itself isn't touched:
// moving letters are copies painted on top. where a letter seems to leave a hole, the hole
// is painted over in the page's background colour.

globalThis.SP = globalThis.SP || {}

var FX_GROUPS = [
  ['line', 'trail', 'crawler', 'letters'],
  ['select', 'invert', 'falling', 'boxes'],
  ['pop', 'spin', 'jump', 'tumble'],
  ['rainbow-sweep', 'rainbow-smear', 'mix'],
]
var FX_STYLES = FX_GROUPS.flat()
// ---------------------------------------------------------------------------
// what plays
// ---------------------------------------------------------------------------
// the real extension plays one fixed set (LIVE) with no panel. the demo page
// (tests/demo.html sets SP.fxDev) shows the panel, starts from the same set, and lets you
// change everything. in preferences, "play the scanning animation" off gives the plain
// line, as on main.
var fxDev = !!SP.fxDev
var LIVE = {
  styles: ['crawler', 'letters', 'invert', 'falling', 'jump', 'tumble'],
  amount: 0.4,       // how common and how big the effects are. 1 is everything at full strength
  lineHidden: true,  // the line (and its readout) is invisible
  speed: 0.5,        // half speed. only how the animation looks: it never makes the scan longer
  when: 'ready',     // the boxes come in when the scan is ready
  boxes: ['outline'],
  labels: false,
  flag: 'red',       // the colour in draw.js, so no override
}
var fxStyles = [...LIVE.styles] // the ones switched on. none: the plain line
var fxAmount = LIVE.amount
// everything the effects do (flicker, moves, falling, settling) runs this many times slower than it was first written
var SLOW = 1.4
var fxLineHidden = LIVE.lineHidden
var FX_SPEEDS = [1, 0.5, 0.25]
var fxSpeed = LIVE.speed
// when the name boxes light up: 'with' the line, 'lag' a second or so behind it, 'after' the sweep, or
// 'ready': no sweep at all. the animation plays while the page is read, for at least as long as the sweep
// used to take (so a scan is never longer), then the boxes come in together
var FX_WHEN = [['with', 'with line'], ['lag', 'lagging'], ['after', 'at the end'], ['ready', 'when ready']]
var fxWhen = LIVE.when
// the colour of "introduced through someone else / described by looks", to compare in the demo.
// [night, day]. red isn't an override: it's the one in draw.js now.
var FX_FLAGS = { orange: ['#ff6a3d', '#d9480f'], red: null, coral: ['#ff7566', '#d94f3f'], green: ['#35e07a', '#0b8a4a'], cyan: ['#3ddcff', '#0a86a8'] }
var fxFlag = LIVE.flag

// preferences: "play the scanning animation". off: no effects, plain line, boxes with the line
var fxEnabled = true
function fxLoadSettings(settings) { fxEnabled = fxDev || !settings || settings.animation !== false }
chrome.storage.local.get('settings').then(({ settings }) => fxLoadSettings(settings))
if (chrome.storage.onChanged) chrome.storage.onChanged.addListener((c) => { if (c.settings) fxLoadSettings(c.settings.newValue) })

// how fast the line travels: 1 is the normal pace, 0.5 half as fast, and so on. draw.js asks for these.
SP.fxSpeed = () => (fxEnabled ? fxSpeed : 1)
SP.fxHighlight = () => (fxEnabled ? fxWhen : 'with')

var FX_KEYS = ['scanStyle', 'scanStyles', 'scanSpeed', 'scanWhen', 'scanBoxes', 'scanBoxesOn', 'scanLineHidden', 'scanLabels', 'scanAmount', 'scanFlag']
if (!fxDev) {
  // choices saved from when the panel was in the real extension would override the fixed set: clear them
  if (chrome.storage.local.remove) chrome.storage.local.remove(FX_KEYS)
} else {
  chrome.storage.local.get(FX_KEYS).then(({ scanStyle, scanStyles, scanSpeed, scanWhen, scanBoxes, scanBoxesOn, scanLineHidden, scanLabels, scanAmount, scanFlag }) => {
    // (older saved choices were a single word: scanStyle, scanBoxes)
    if (Array.isArray(scanStyles)) fxStyles = scanStyles.filter((x) => FX_STYLES.includes(x))
    else if (scanStyle) fxStyles = FX_STYLES.includes(scanStyle) && scanStyle !== 'line' ? [scanStyle] : scanStyle === 'both' ? ['trail', 'crawler'] : []
    if (FX_SPEEDS.includes(scanSpeed)) fxSpeed = scanSpeed
    if (FX_WHEN.some(([w]) => w === scanWhen)) fxWhen = scanWhen
    if (typeof scanLineHidden === 'boolean') fxLineHidden = scanLineHidden
    if (typeof scanLabels === 'boolean') fxLabels = scanLabels
    if (typeof scanAmount === 'number') fxAmount = scanAmount
    if (scanFlag in FX_FLAGS) fxFlag = scanFlag
    if (Array.isArray(scanBoxesOn)) fxBoxes = scanBoxesOn.filter((x) => FX_BOXES.includes(x))
    else if (FX_BOXES.includes(scanBoxes) && scanBoxes !== 'normal') fxBoxes = [scanBoxes]
    fxPaint()
  })
}


// ---------------------------------------------------------------------------
// box outlines: how the real highlight boxes (names, pronouns, the words that decided a
// gender) are drawn, on top of whichever sweep style is picked. it's a setting on the layer
// (data-fx-boxes), so draw.js doesn't need to know. pick "line" for the sweep and one of
// these, and the only thing with an effect on it is the boxes the scan chose.
//   normal    as it is on main (none of the others on)
//   outline   no fill, just the outline
//   rainbow   outline only, with a flowing rainbow ring (and rainbow underlines)
//   wipe      the rainbow ring draws itself on, left to right, as each box arrives
//   pulse     outline only, with a neon glow breathing in the box's own colour
// the ring is a see-through box with only its edge showing. boxes drawn dotted or dashed
// (guessed, or unknown) keep their own edge and get the ring just outside it, because
// the line style says how sure the scan was.
// ---------------------------------------------------------------------------
var fxLabels = LIVE.labels // labels match the outlines (a separate toggle, so it works with any outline setting)
var FX_BOXES = ['normal', 'outline', 'rainbow', 'wipe', 'pulse']
var fxBoxes = [...LIVE.boxes] // the ones switched on. none: normal. (rainbow, wipe and pulse are outline-only too)
var FX_BOXES_CSS = `
.layer[data-fx-boxes] .box { --fill: transparent; background: transparent; }
.layer[data-fx-boxes] .box.on { animation: fx-in .9s cubic-bezier(.2,.8,.2,1) both; }
@keyframes fx-in { 0% { opacity: 0; transform: scale(1.4); } 35% { opacity: 1; transform: scale(1); } 100% { opacity: 1; transform: scale(1); } }
@keyframes fx-flow { from { background-position: 0 0; } to { background-position: 300% 0; } }
@keyframes fx-wipe { from { clip-path: inset(-8px 100% -8px -8px); } to { clip-path: inset(-8px -8px -8px -8px); } }
@keyframes fx-hue { to { filter: hue-rotate(360deg); } }
@keyframes fx-pulse {
  0%, 100% { box-shadow: 0 0 3px color-mix(in srgb, var(--c) 40%, transparent); }
  50% { box-shadow: 0 0 18px 2px var(--c), 0 0 4px var(--c); }
}
.layer[data-fx-boxes~="rainbow"] .box.on::before, .layer[data-fx-boxes~="wipe"] .box.on::before {
  content: ""; position: absolute; inset: -2px; padding: 2px; box-sizing: border-box; pointer-events: none;
  background: linear-gradient(90deg, #ff3b3b, #ffb300, #e4ff3a, #2bff88, #2bd9ff, #7a5cff, #ff3bd4, #ff3b3b);
  background-size: 300% 100%; animation: fx-flow 2.4s linear infinite;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude; }
.layer[data-fx-boxes~="wipe"] .box.on::before { animation: fx-wipe .8s ease-out both, fx-flow 2.4s linear infinite; }
.layer[data-fx-boxes] .box.dotted::before, .layer[data-fx-boxes] .box.dashed::before { inset: -6px; padding: 1.5px; }
.layer[data-fx-boxes~="rainbow"] .box.on { box-shadow: none; }
.layer[data-fx-boxes~="rainbow"] .under.on, .layer[data-fx-boxes~="wipe"] .under.on {
  border-image: linear-gradient(90deg, #ff3b3b, #ffb300, #e4ff3a, #2bff88, #2bd9ff, #7a5cff, #ff3bd4) 1; animation: fx-hue 3s linear infinite; }
.layer[data-fx-boxes~="pulse"] .box.on { animation: fx-in .9s cubic-bezier(.2,.8,.2,1) both, fx-pulse 1.8s ease-in-out .9s infinite; }
/* labels match: the little tags above each name follow the outline. with no rainbow they become
   a dark chip with the box's own colour for its edge and letters (dotted or dashed like the box,
   so the line style still says how sure the scan was). with rainbow or wipe they flow in rainbow. */
.layer[data-fx-labels] .box .tag { background: var(--bg); color: var(--c); outline: 1px solid var(--c); }
.layer[data-fx-labels] .box.dashed .tag { outline-style: dashed; }
.layer[data-fx-labels] .box.dotted .tag { outline-style: dotted; }
.layer[data-fx-labels][data-fx-boxes~="rainbow"] .box .tag, .layer[data-fx-labels][data-fx-boxes~="wipe"] .box .tag {
  background: linear-gradient(90deg, #ff3b3b, #ffb300, #e4ff3a, #2bff88, #2bd9ff, #7a5cff, #ff3bd4, #ff3b3b) 0 0 / 300% 100%;
  color: #0c0c0b; outline: none; }
.layer[data-fx-labels][data-fx-boxes~="rainbow"] .box.on .tag, .layer[data-fx-labels][data-fx-boxes~="wipe"] .box.on .tag {
  animation: tag-in .5s .25s ease-out both, fx-flow 2.4s linear infinite; }
.layer[data-fx-labels][data-fx-boxes~="pulse"] .box.on .tag { animation: tag-in .5s .25s ease-out both, fx-pulse 1.8s ease-in-out .9s infinite; }
.layer[data-fx-labels] .box .tag.why:hover { background: transparent; color: transparent; outline: 1px dotted var(--c); animation: none; }
@media (prefers-reduced-motion: reduce) {
  .layer[data-fx-labels] .box.on .tag { animation: none; }
  .layer[data-fx-boxes] .box.on, .layer[data-fx-boxes] .box.on::before, .layer[data-fx-boxes] .under.on { animation: none; }
}
`
// puts the chosen setting on the layer (and our styles in its shadow root, once)
function fxApplyBoxes(layer) {
  const root = layer.getRootNode()
  if (root.querySelector && !root.querySelector('#sp-fx-css')) {
    const style = document.createElement('style')
    style.id = 'sp-fx-css'
    style.textContent = FX_BOXES_CSS
    root.appendChild(style)
  }
  if (fxEnabled && fxLabels) layer.dataset.fxLabels = ''
  else delete layer.dataset.fxLabels
  const flag = fxEnabled && FX_FLAGS[fxFlag]
  if (flag) layer.style.setProperty('--flag', layer.classList.contains('day') ? flag[1] : flag[0])
  else layer.style.removeProperty('--flag')
  const on = fxEnabled ? fxBoxes.filter((o) => o !== 'normal') : []
  if (!on.length) delete layer.dataset.fxBoxes
  else layer.dataset.fxBoxes = on.join(' ')
}

var SELECT = '#ff2e93' // the same hot pink as selected text in the popup
var RAINBOW = 'linear-gradient(90deg, #ff3b3b, #ffb300, #e4ff3a, #2bff88, #2bd9ff, #7a5cff, #ff3bd4)'

// the same "random" number for the same inputs, so a word flickers the same way
// for a few frames instead of fizzing
function fxRand(a, b) {
  let h = (a * 374761393 + b * 668265263) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

// the words a tumble can land on. a tumble means something: the words that mark someone speaking
// ("said", "warned", "insisted"), and now and then another strong verb. speech verbs are a list; the
// others are found by looking at the few words around a chosen one (never the whole article).
var SPEECH = new Set(`said says say saying told tells telling asked asks added adds adding argued argues arguing claimed claims claiming
  warned warns warning insisted insists insisting admitted admits admitting denied denies denying announced announces declared declares
  explained explains explaining stated states stating replied replies responded responds suggested suggests suggesting
  noted notes noting stressed stresses revealed reveals confirmed confirms complained complains demanded demands
  promised promises predicted predicts accused accuses acknowledged acknowledges described describes called calls
  recalled recalls remarked remarks wrote writes urged urges vowed vows pledged pledges conceded concedes
  maintained maintains continued continues shouted shouts whispered whispers laughed joked joking`.split(/\s+/))
var fxBare = (t) => t.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, '')
// is this word an interesting verb that isn't a speech verb? only asked of the few words a tumble might pick
function fxStrongVerb(words, i) {
  const bare = fxBare(words[i].text)
  if (bare.length < 6 || !/(ed|ing)$/.test(bare) || SPEECH.has(bare) || typeof nlp !== 'function') return false
  try {
    const near = words.slice(Math.max(0, i - 6), i + 4).map((w) => w.text).join(' ')
    return nlp(near).match('#Verb').out('array').some((v) => fxBare(v).split(/\s+/).includes(bare)) &&
      !nlp(near).match('#Auxiliary').out('array').some((v) => fxBare(v) === bare)
  } catch (e) { return false }
}

// dark letters get light ones when inverted, and the other way round
function fxContrast(color) {
  const [r, g, b] = (color.match(/[\d.]+/g) || [0, 0, 0]).map(Number)
  return 0.299 * r + 0.587 * g + 0.114 * b > 140 ? '#0c0c0b' : '#ffffff'
}

// the colour behind the article, for painting over a letter that's "gone"
function fxPageBg(el) {
  for (let e = el; e; e = e.parentElement) {
    const c = getComputedStyle(e).backgroundColor
    if (c && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c)) return c
  }
  return '#ffffff'
}

// every word in the article and where it sits on the page (page coordinates, not screen)
function fxWords(root) {
  const words = []
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (/\S/.test(n.data) && n.parentElement && !n.parentElement.closest('script, style, noscript')
      ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  })
  const range = document.createRange()
  const looks = new Map() // one look-up per element, not per word
  for (let n = walk.nextNode(); n && words.length < 6000; n = walk.nextNode()) {
    const el = n.parentElement
    if (!looks.has(el)) {
      const s = getComputedStyle(el)
      looks.set(el, s.visibility === 'hidden' ? null : { font: `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`, color: s.color })
    }
    const look = looks.get(el)
    if (!look) continue
    for (const m of n.data.matchAll(/\S+/g)) {
      range.setStart(n, m.index)
      range.setEnd(n, m.index + m[0].length)
      const r = range.getBoundingClientRect()
      if (!r.width || !r.height) continue // hidden
      const y = r.top + scrollY
      // rk: which line of text it's on, so a whole line can do something together
      words.push({ x: r.left + scrollX, y, w: r.width, h: r.height, text: m[0], font: look.font, color: look.color, i: words.length, rk: Math.round((y + r.height / 2) / 6) })
    }
  }
  // how far each line of text reaches, left and right
  const rows = new Map()
  for (const w of words) {
    const row = rows.get(w.rk) || { x0: Infinity, x1: -Infinity }
    row.x0 = Math.min(row.x0, w.x)
    row.x1 = Math.max(row.x1, w.x + w.w)
    rows.set(w.rk, row)
  }
  return { words, rows }
}

// called by draw.js when a line starts moving. gives back frame(y, t) and stop(),
// or nothing at all for the plain line (and for people who've asked for less motion)
SP.fx = function (layer, article, line) {
  fxApplyBoxes(layer) // before anything can stop early: the box outlines are separate from the sweep
  line.style.visibility = fxEnabled && fxLineHidden ? 'hidden' : '' // likewise the line being invisible
  if (!fxEnabled || !fxStyles.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return null

  // what each style is made of: a band behind the line, a different line, and painters
  const STYLES = {
    trail: { band: 'scan' },
    crawler: { paint: [paintCrawler] },
    letters: { line: 'rainbow', paint: [paintLetters] },
    select: { paint: [paintSelect] },
    invert: { paint: [paintInvert] },
    falling: { paint: [paintFalling] },
    boxes: { paint: [paintBoxes] },
    pop: { paint: [paintPop] },
    spin: { paint: [paintSpin] },
    jump: { paint: [paintJump] },
    tumble: { paint: [paintTumble] },
    'rainbow-sweep': { line: 'rainbow', paint: [paintSweep] },
    'rainbow-smear': { line: 'rainbow', band: 'rainbow', paint: [paintSmear] },
    mix: { band: 'scan', paint: [paintMix] },
  }
  // everything that's switched on, together: all their painters, and a band and line if any want one
  const style = { paint: [] }
  for (const name of FX_STYLES.filter((n) => fxStyles.includes(n))) {
    const one = STYLES[name]
    if (!one) continue
    style.paint.push(...(one.paint || []))
    if (one.band && style.band !== 'rainbow') style.band = one.band
    if (one.line) style.line = one.line
  }
  if (!style.paint.length) style.paint = null
  const css = getComputedStyle(layer)
  const C = { hot: css.getPropertyValue('--woman').trim(), cool: css.getPropertyValue('--unknown').trim(), on: css.getPropertyValue('--on').trim() }
  const bg = fxPageBg(article.root)
  const AMT = fxAmount // 1: full strength. less: rarer and smaller

  // the band behind the line: faint scanlines, or a rainbow, fading out the further back it goes
  const BAND = 170
  let band = null
  if (style.band) {
    band = document.createElement('div')
    band.style.cssText = 'position:absolute;pointer-events:none;transition:opacity .6s;'
    layer.insertBefore(band, line)
  }
  if (style.band === 'scan') {
    line.style.height = '2px'
    line.style.boxShadow = '0 0 26px 3px var(--woman), 0 0 6px var(--woman)'
  }
  if (style.line === 'rainbow') line.style.background = RAINBOW

  // everything else is painted on a canvas the size of the window. only what's on
  // screen is painted, so a very long article costs the same as a short one
  let canvas = null, ctx = null, words = null, rows = null, sized = ''
  if (style.paint) {
    canvas = document.createElement('canvas')
    canvas.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;transition:opacity .6s;'
    layer.insertBefore(canvas, line)
    ctx = canvas.getContext('2d')
  }

  let T0 = null // the effects' own clock starts when the first frame draws, and runs SLOW times slower than real time
  const clock = (t) => { if (T0 === null) T0 = t; return T0 + (t - T0) / SLOW }
  let vis = [] // the words on screen right now. each frame works on these only, so a long article costs no more than a short one
  let lastY = null, dir = 1 // 1: going down, -1: going back up (while reading)
  let art = null // the article's edges on screen, this frame

  function frame(y, t) {
    if (lastY !== null && Math.abs(y - lastY) > 0.3) dir = y > lastY ? 1 : -1
    lastY = y
    art = article.root.getBoundingClientRect()
    const top = art.top + scrollY, bottom = top + art.height

    if (band) {
      // behind the line, whichever way it's going, and never past the article's edges
      const from = dir > 0 ? Math.max(top, y - BAND) : y
      const to = dir > 0 ? y : Math.min(bottom, y + BAND)
      const way = dir > 0 ? 'to bottom' : 'to top'
      band.style.left = art.left + scrollX + 'px'
      band.style.width = art.width + 'px'
      band.style.top = from + 'px'
      band.style.height = Math.max(0, to - from) + 'px'
      band.style.background = style.band === 'rainbow'
        ? `repeating-linear-gradient(${way}, rgba(255,255,255,.25) 0 1px, transparent 1px 3px), ${RAINBOW}`
        : `repeating-linear-gradient(${way}, color-mix(in srgb, var(--woman) 40%, transparent) 0 1px, transparent 1px 4px),`
          + ` linear-gradient(${way}, transparent, color-mix(in srgb, var(--woman) 16%, transparent))`
      band.style.opacity = style.band === 'rainbow' ? '.35' : '1'
      band.style.webkitMaskImage = band.style.maskImage = `linear-gradient(${way}, transparent, #000)`
    }
    if (style.line === 'rainbow') line.style.filter = `hue-rotate(${(clock(t) * 0.15) % 360}deg)`

    if (!ctx) return
    const dpr = devicePixelRatio || 1
    const size = innerWidth + 'x' + innerHeight + 'x' + dpr
    if (size !== sized) {
      sized = size
      canvas.width = innerWidth * dpr
      canvas.height = innerHeight * dpr
      canvas.style.width = innerWidth + 'px'
      canvas.style.height = innerHeight + 'px'
      words = null // the window changed, so the text may have moved
    }
    if (!words) ({ words, rows } = fxWords(article.root))
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    vis = []
    for (const w of words) { const vy = w.y - scrollY; if (vy < innerHeight + 60 && vy + w.h > -60) vis.push(w) }
    const ts = clock(t)
    for (const p of style.paint) p(y, ts, null)
    ctx.globalAlpha = 1
  }

  // ---- helpers for the painters ----

  // calls fn for every word on screen near the line. d: how far the line has gone past
  // the word (negative: the line hasn't got there yet). x, vy: where it is on screen
  function near(y, behind, ahead, pick, fn) {
    for (const w of vis) {
      const vy = w.y - scrollY
      if (vy > innerHeight + 40 || vy + w.h < -40) continue
      const d = (y - (w.y + w.h / 2)) * dir
      if (d < -ahead || d > behind) continue
      if (pick && !pick(w)) continue
      fn(w, d, w.x - scrollX, vy)
    }
  }

  // where each letter of a word sits, from the left of the word
  function letters(w) {
    if (w.chars) return w.chars
    ctx.font = w.font
    const widths = [...w.text].map((ch) => ctx.measureText(ch).width)
    const scale = w.w / (widths.reduce((a, b) => a + b, 0) || 1) // fit the real width exactly
    let x = 0
    w.chars = [...w.text].map((ch, j) => { const c = { ch, x, w: widths[j] * scale }; x += c.w; return c })
    return w.chars
  }

  // a copy of a word, sat exactly where the real one is (plus dx, dy)
  // (the top of a word's box to the line its letters sit on)
  const ascents = new Map()
  function ascent(w) {
    if (!ascents.has(w.font)) { ctx.font = w.font; ascents.set(w.font, ctx.measureText('Hg').fontBoundingBoxAscent) }
    return ascents.get(w.font)
  }
  function word(w, x, vy, color, dx = 0, dy = 0) {
    ctx.font = w.font
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = color
    ctx.fillText(w.text, x + dx, vy + ascent(w) + dy)
  }

  // ---- the painters ----

  // boxes round every word, flickering where the line is, fading behind it.
  // a few words get a tiny number, and a few are joined by a thin line hopping across the text
  function paintCrawler(y, t, pick) {
    const BEHIND = 130, AHEAD = 18, HOT = 30
    ctx.lineWidth = 1
    let prev = null
    near(y, BEHIND * 1.4, AHEAD, pick, (w, d, x, vy) => {
      const reach = BEHIND * (0.6 + 0.8 * fxRand(w.i, 83)) // each box lets go at its own distance
      if (d > reach) return
      const a = d < 0 ? (1 + d / AHEAD) * 0.5 : 1 - d / reach
      const flick = fxRand(w.i, Math.floor(t / 60))
      const hot = d >= 0 && d < HOT
      if (hot && flick < 0.3) return // near the line, boxes blink
      ctx.globalAlpha = a
      ctx.strokeStyle = hot ? C.hot : C.cool
      ctx.strokeRect(Math.round(x - 2) + 0.5, Math.round(vy - 1) + 0.5, Math.round(w.w + 4), Math.round(w.h + 2))
      if (hot && flick > 0.82) {
        ctx.globalAlpha = a * 0.3
        ctx.fillStyle = C.hot
        ctx.fillRect(x - 2, vy - 1, w.w + 4, w.h + 2)
      }
      if (d < 0) return
      if (fxRand(w.i, 7) < 0.06) {
        ctx.globalAlpha = a
        ctx.fillStyle = hot ? C.hot : C.cool
        ctx.font = '8px ui-monospace, "SF Mono", Menlo, monospace'
        ctx.textBaseline = 'alphabetic'
        ctx.fillText(String(w.i).padStart(4, '0'), x - 2, vy - 4)
      }
      if (fxRand(w.i, 3) < 0.14) {
        if (prev) {
          ctx.globalAlpha = a * 0.6
          ctx.strokeStyle = C.cool
          ctx.beginPath()
          ctx.moveTo(prev.x, prev.y)
          ctx.lineTo(x - 2, vy + w.h / 2)
          ctx.stroke()
        }
        prev = { x: x + w.w + 2, y: vy + w.h / 2 }
      }
    })
  }

  // copies of the letters near the line lift off in a wave, scramble into other
  // characters, then settle back onto the real ones and fade as the line moves on
  const GLYPHS = '#%&*+=-:;/\\|<>[]{}01?!@$~^'
  function paintLetters(y, t, pick) {
    const BEHIND = 110
    ctx.textBaseline = 'middle'
    near(y, BEHIND * 1.5, 10, pick, (w, d, x0, vy) => {
      if (fxRand(w.i, 41) >= AMT) return // only some of the words
      const reach = BEHIND * (0.6 + 0.9 * fxRand(w.i, 81)) // some words settle sooner, some later
      if (d > reach) return
      const k = Math.max(0, d) / reach // 0 at the line, 1 settled
      const lift = 1 - k
      ctx.font = w.font
      ctx.globalAlpha = 0.95 * (1 - k * k)
      for (const [j, c] of letters(w).entries()) {
        const x = x0 + c.x
        const seed = w.i * 31 + j
        const wave = Math.sin(x * 0.045 + t * 0.006 + w.i * 0.7) * 16 * (0.5 + 0.5 * AMT) * lift
        const jitter = (fxRand(seed, Math.floor(t / 50)) - 0.5) * 6 * lift
        const scrambled = fxRand(seed, Math.floor(t / 90)) > k * 1.3
        const shown = scrambled ? GLYPHS[Math.floor(fxRand(seed, Math.floor(t / 70)) * GLYPHS.length)] : c.ch
        ctx.fillStyle = `hsl(${(x * 0.5 + vy * 0.25 + t * 0.12) % 360} 100% 55%)`
        ctx.textBaseline = 'middle'
        ctx.fillText(shown, x + jitter, vy + w.h / 2 - wave * dir)
      }
    })
  }

  // each line of text is selected from the left as the line reaches it, held, then let go
  function paintSelect(y, t, pick) {
    const BEHIND = 130, HOLD = 75
    near(y, BEHIND, 0, pick, (w, d, x, vy) => {
      const row = rows.get(w.rk)
      const reach = row.x0 + Math.min(1, d / 40) * (row.x1 - row.x0)
      if (w.x > reach) return
      ctx.globalAlpha = d < HOLD ? 1 : 1 - (d - HOLD) / (BEHIND - HOLD)
      ctx.fillStyle = SELECT
      // stretch over the space after the word too, so a selected line reads as one block
      const end = w.x + w.w >= row.x1 - 1 ? w.w : w.w + w.h * 0.3
      ctx.fillRect(x, vy, Math.min(end, reach - w.x + 1), w.h)
      word(w, x, vy, '#ffffff')
    })
  }

  // words flick to an inverted block and back, more often right at the line.
  // now and then a whole line of text goes at once
  function paintInvert(y, t, pick) {
    const BEHIND = 120, AHEAD = 20
    const tick = Math.floor(t / 85)
    near(y, BEHIND * 1.5, AHEAD, pick, (w, d, x, vy) => {
      const reach = BEHIND * (0.6 + 0.9 * fxRand(w.i, 85))
      if (d > reach) return
      const heat = d < 0 ? 1 + d / AHEAD : 1 - d / reach // 1 at the line, 0 at the edges
      const whole = fxRand(w.rk, tick) < 0.07 * heat * AMT
      if (!whole && fxRand(w.i, tick) > 0.55 * heat * heat * AMT) return
      ctx.globalAlpha = 1
      ctx.fillStyle = w.color
      ctx.fillRect(x - 1, vy, w.w + 2, w.h)
      word(w, x, vy, fxContrast(w.color))
    })
  }

  // pop, spin, jump, tumble: some words (about one in four, the longer ones) are picked as
  // the line reaches them, and each plays a short move: grow out of the text, turn a full
  // turn, hop, or a mix. the real word is hidden while its copy moves, so it seems to leave
  // the line, and it lands back exactly where it was. a word that's already moving keeps
  // going even if the line has moved on.
  // no two words take the same time: each move is 75% to 165% of its usual length, and a tumble
  // takes about twice as long as the rest, holds its pose longer and settles back later, so
  // things don't all return to normal together.
  const busy = new Set() // words some move is playing on right now, so two moves never land on one word
  const moving = {} // per style: { cfg, go: Map(word number -> {w, born, dur}), seen: Set(word numbers) }
  const ease2 = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2)
  function paintMove(name, cfg, y, t, pick) {
    const m = moving[name] || (moving[name] = { cfg, go: new Map(), seen: new Set() })
    // pick the words the line has just reached
    near(y, 60, 40, pick, (w, d) => {
      if (d < 0) { m.seen.delete(w.i); return } // line hasn't got here (or has gone back up): can go again
      if (m.seen.has(w.i) || m.go.size > 120 || busy.has(w.i)) return
      m.seen.add(w.i)
      // each move has its own seed, so with several switched on they pick different words.
      // a rare one (the tumble) gets rarer still as the amount comes down
      const chance = 0.25 * AMT * (cfg.rare ? AMT : 1)
      const roll = fxRand(w.i, 11 + name.length * 7 + name.charCodeAt(0))
      if (cfg.meaning) return pickTumble(m, w, t, name, cfg, roll)
      if (w.text.length > 3 && roll < chance) {
        m.go.set(w.i, { w, born: t, name, dur: cfg.dur * (0.75 + 0.9 * fxRand(w.i, 71)) })
        busy.add(w.i)
      }
    })
    playMoves(t, m)
  }
  // the tumble: only on a speech verb (most of the time) or another strong verb (now and then), never
  // two close together, and each turns the other way and takes a different time to the one before
  const tumbles = { last: null, way: 0, speed: -1 }
  const SPEEDS = [0.8, 1.5, 1.1] // quick, slow, medium
  function pickTumble(m, w, t, name, cfg, roll) {
    const bare = fxBare(w.text)
    const speech = SPEECH.has(bare)
    const chance = speech ? Math.min(1, 1.5 * AMT) : 0.2 * AMT
    if (roll >= chance) return
    if (!speech && !fxStrongVerb(words, w.i)) return
    const L = tumbles.last // not within a few lines, or a second and a half, of the last one
    if (L && (Math.abs(w.y - L.y) < 60 || t - L.t < 1500)) return
    const way = tumbles.way ? -tumbles.way : fxRand(w.i, 5) < 0.5 ? 1 : -1
    const others = SPEEDS.map((_, n) => n).filter((n) => n !== tumbles.speed) // any speed but the last one's
    const speed = others[Math.floor(fxRand(w.i, 6) * others.length) % others.length]
    tumbles.way = way; tumbles.speed = speed; tumbles.last = { y: w.y, t }
    m.go.set(w.i, { w, born: t, name, way, dur: cfg.dur * SPEEDS[speed] * (0.9 + 0.2 * fxRand(w.i, 71)) })
    busy.add(w.i)
  }
  // play every move that's in progress (all styles, or just one). also used to let them finish after the sweep ends
  function playMoves(t, only) {
    for (const m of only ? [only] : Object.values(moving)) {
      const cfg = m.cfg
      for (const [i, g] of m.go) {
        const w = g.w, k = (t - g.born) / g.dur
        if (k >= 1) { m.go.delete(i); busy.delete(i); continue }
        const vy = w.y - scrollY, x = w.x - scrollX
        if (vy > innerHeight + 60 || vy + w.h < -60) continue
        // 0 -> 1 quickly, hold, then back to 0
        const a = k < cfg.up ? 1 - Math.pow(1 - k / cfg.up, 3) : k < cfg.hold ? 1 : 1 - ease2((k - cfg.hold) / (1 - cfg.hold))
        const scale = 1 + (cfg.scale - 1) * (0.5 + 0.5 * AMT) * a
        const turn = cfg.spin ? ease2(Math.min(1, k / (cfg.spinEnd || 1))) * Math.PI * 2 * (g.way || 1) : 0
        const hop = cfg.hop ? -cfg.hop * (0.5 + 0.5 * AMT) * Math.abs(Math.sin(k * Math.PI * 2)) * (1 - k) : 0
        ctx.globalAlpha = 1
        ctx.fillStyle = bg // the real word is hidden for now
        ctx.fillRect(x - 1, vy, w.w + 2, w.h)
        ctx.save()
        ctx.translate(x + w.w / 2, vy + w.h / 2 + hop)
        ctx.rotate(turn)
        ctx.scale(scale, scale)
        if (cfg.pad) { // a block behind it, in the scan colour, growing with it
          ctx.globalAlpha = Math.min(1, a * 1.5)
          ctx.fillStyle = cfg.padColor || C.hot
          ctx.fillRect(-w.w / 2 - 3, -w.h / 2 - 1, w.w + 6, w.h + 2)
        }
        ctx.globalAlpha = 1
        ctx.font = w.font
        ctx.textBaseline = 'alphabetic'
        ctx.fillStyle = cfg.pad && a > 0.2 ? (cfg.padColor ? '#ffffff' : C.on) : cfg.spin && !cfg.pad ? C.hot : w.color
        ctx.fillText(w.text, -w.w / 2, -w.h / 2 + ascent(w))
        ctx.restore()
      }
    }
  }
  function paintPop(y, t, pick) { paintMove('pop', { scale: 2.1, pad: true, dur: 1000, up: 0.25, hold: 0.6 }, y, t, pick) }
  function paintSpin(y, t, pick) { paintMove('spin', { scale: 1.35, spin: true, dur: 1100, up: 0.25, hold: 0.6 }, y, t, pick) }
  function paintJump(y, t, pick) { paintMove('jump', { scale: 1.15, hop: 16, dur: 800, up: 0.25, hold: 0.6 }, y, t, pick) }
  // the tumble turns over by 65% of its time, then stays big until half way and shrinks back slowly
  function paintTumble(y, t, pick) { paintMove('tumble', { scale: 2.4, spin: true, pad: true, padColor: SELECT, meaning: true, rare: true, dur: 1600, up: 0.18, hold: 0.5, spinEnd: 0.65 }, y, t, pick) }

  // as the line passes, some letters drop out and fall, spinning. the gap they leave
  // fills back in a second later
  const parts = [], fallen = new Set()
  let lastT = null
  function paintFalling(y, t, pick) {
    near(y, 60, 0, pick, (w, d) => {
      if (d < 0 || fallen.has(w.i)) return
      fallen.add(w.i)
      if (parts.length > 1500) return
      for (const [j, c] of letters(w).entries()) {
        const seed = w.i * 31 + j
        if (fxRand(seed, 5) > 0.45 * AMT || !/\S/.test(c.ch)) continue
        parts.push({
          ch: c.ch, font: w.font, ox: w.x + c.x, oy: w.y, ow: c.w, oh: w.h,
          x: w.x + c.x, y: w.y + ascent(w),
          vx: (fxRand(seed, 6) - 0.5) * 1.6, vy: -fxRand(seed, 7) * 3, r: 0, vr: (fxRand(seed, 8) - 0.5) * 0.25,
          born: t, color: fxRand(seed, 9) < 0.25 ? C.hot : w.color,
          // each letter falls and lets go at its own pace: lighter ones drift, some gaps stay empty longer
          g: 0.28 + fxRand(seed, 12) * 0.24, life: 1800 + fxRand(seed, 13) * 1500,
          hold: 350 + fxRand(seed, 14) * 700, fill: 400 + fxRand(seed, 15) * 900,
        })
      }
    })
    stepFalling(t)
  }
  function stepFalling(t) {
    const dt = lastT === null ? 1 : Math.min(3, (t - lastT) / 16.7)
    lastT = t
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]
      const age = t - p.born
      if (age > p.life) { parts.splice(i, 1); continue }
      p.vy += p.g * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.r += p.vr * dt
      // the hole where it was, filling back in after a moment
      const hole = age < p.hold ? 1 : Math.max(0, 1 - (age - p.hold) / p.fill)
      if (hole > 0) { ctx.globalAlpha = hole; ctx.fillStyle = bg; ctx.fillRect(p.ox - scrollX, p.oy - scrollY, p.ow + 0.5, p.oh) }
    }
    for (const p of parts) {
      const age = t - p.born
      ctx.globalAlpha = Math.max(0, 1 - age / p.life)
      ctx.save()
      ctx.translate(p.x - scrollX, p.y - scrollY)
      ctx.rotate(p.r)
      ctx.font = p.font
      ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = p.color
      ctx.fillText(p.ch, 0, 0)
      ctx.restore()
    }
  }

  // a box round every letter. most just outlined, some filled, some inverted
  function paintBoxes(y, t, pick) {
    const BEHIND = 140, AHEAD = 24
    const tick = Math.floor(t / 90)
    ctx.lineWidth = 1
    near(y, BEHIND, AHEAD, pick, (w, d, x, vy) => {
      const a = d < 0 ? (1 + d / AHEAD) * 0.6 : 1 - d / BEHIND
      ctx.font = w.font
      for (const [j, c] of letters(w).entries()) {
        const r = fxRand(w.i * 31 + j, tick)
        if (r < 0.35) continue
        const cx = Math.round(x + c.x), cy = Math.round(vy), cw = Math.max(2, Math.round(c.w)), ch = Math.round(w.h)
        ctx.globalAlpha = a
        if (d >= 0 && r > 0.94) { // filled in the scan colour
          ctx.fillStyle = C.hot; ctx.fillRect(cx, cy, cw, ch)
        } else if (d >= 0 && r > 0.89) { // inverted
          ctx.fillStyle = w.color; ctx.fillRect(cx, cy, cw, ch)
          ctx.fillStyle = fxContrast(w.color)
          ctx.textBaseline = 'alphabetic'
          ctx.fillText(c.ch, x + c.x, vy + ascent(w))
        } else {
          ctx.strokeStyle = d >= 0 && d < 30 ? C.hot : C.cool
          ctx.strokeRect(cx + 0.5, cy + 0.5, cw, ch)
        }
      }
    })
  }

  // rainbow 1: a wash of colour that travels with the line. the text it passes
  // is highlighted and coloured in rainbow, then goes back to normal
  function paintSweep(y, t, pick) {
    const BEHIND = 170, AHEAD = 30
    near(y, BEHIND, AHEAD, pick, (w, d, x, vy) => {
      const a = d < 0 ? 1 + d / AHEAD : 1 - d / BEHIND
      const hue = (x * 0.35 + w.y * 0.2 - t * 0.2) % 360
      ctx.globalAlpha = a * 0.4
      ctx.fillStyle = `hsl(${hue} 100% 60%)`
      ctx.fillRect(x - 1, vy, w.w + w.h * 0.3, w.h)
      ctx.globalAlpha = a
      word(w, x, vy, `hsl(${(hue + 40) % 360} 90% 42%)`)
    })
  }

  // rainbow 2: the letters are dragged after the line in streaks of colour, like
  // wet paint pulled by a squeegee
  function paintSmear(y, t, pick) {
    const BEHIND = 110, COPIES = 9
    near(y, BEHIND, 0, pick, (w, d, x, vy) => {
      const a = 1 - d / BEHIND
      const reach = Math.min(d, 60) * 0.9 // how far the streak is pulled towards the line
      for (let k = COPIES; k >= 1; k--) {
        const f = k / COPIES
        ctx.globalAlpha = a * 0.28 * (1 - f * 0.6)
        word(w, x, vy, `hsl(${(x * 0.3 + k * 28 + t * 0.15) % 360} 100% 55%)`, 0, dir * f * reach)
      }
    })
  }

  // a bit of everything: each line of text picks one of the looks, and picks again now and then
  const MIX = [paintSelect, paintInvert, paintBoxes, paintLetters, paintCrawler, paintFalling, paintPop, paintSpin, paintJump, paintTumble]
  function paintMix(y, t) {
    const pickOf = (w) => Math.floor(fxRand(w.rk, Math.floor(t / 900) + 31) * MIX.length)
    MIX.forEach((paint, n) => { if (paint !== paintFalling) paint(y, t, (w) => pickOf(w) === n) })
    // falling letters keep falling whatever the line underneath is doing now
    paintFalling(y, t, (w) => pickOf(w) === MIX.indexOf(paintFalling))
  }

  function stop() {
    const fade = () => {
      for (const el of [band, canvas]) {
        if (!el) continue
        el.style.opacity = '0'
        setTimeout(() => el.remove(), 600)
      }
    }
    const active = () => parts.length || Object.values(moving).some((m) => m.go.size)
    if (!active() || !ctx) return fade()
    // let anything still falling or mid-move finish first (the slow ones, like tumbles, recover last)
    const end = performance.now() + 4000
    const tail = (t) => {
      if (!canvas.isConnected) return
      ctx.setTransform(devicePixelRatio || 1, 0, 0, devicePixelRatio || 1, 0, 0)
      ctx.clearRect(0, 0, innerWidth, innerHeight)
      stepFalling(clock(t))
      playMoves(clock(t))
      if (t < end && active()) requestAnimationFrame(tail)
      else fade()
    }
    requestAnimationFrame(tail)
  }
  return { frame, stop }
}

// ---------------------------------------------------------------------------
// the panel: pick a style, and it replays straight away
// ---------------------------------------------------------------------------
var fxHost = null
function fxPaint() {
  if (!fxHost) return
  for (const b of fxHost.shadowRoot.querySelectorAll('[data-s]')) b.classList.toggle('on', b.dataset.s === 'line' ? !fxStyles.length : fxStyles.includes(b.dataset.s))
  for (const b of fxHost.shadowRoot.querySelectorAll('[data-a]')) b.classList.toggle('on', Number(b.dataset.a) === fxAmount)
  for (const b of fxHost.shadowRoot.querySelectorAll('[data-f]')) b.classList.toggle('on', b.dataset.f === fxFlag)
  for (const b of fxHost.shadowRoot.querySelectorAll('[data-lb]')) b.classList.toggle('on', fxLabels)
  for (const b of fxHost.shadowRoot.querySelectorAll('[data-l]')) b.classList.toggle('on', fxLineHidden)
  for (const b of fxHost.shadowRoot.querySelectorAll('[data-o]')) b.classList.toggle('on', b.dataset.o === 'normal' ? !fxBoxes.length : fxBoxes.includes(b.dataset.o))
  for (const b of fxHost.shadowRoot.querySelectorAll('[data-w]')) b.classList.toggle('on', b.dataset.w === fxWhen)
  for (const b of fxHost.shadowRoot.querySelectorAll('[data-v]')) b.classList.toggle('on', Number(b.dataset.v) === fxSpeed)
}

SP.fxPanel = function () {
  if (!fxDev) return // the real extension has no panel
  const old = document.getElementById('sp-fx-panel')
  if (old) old.remove() // left over from before the scripts were loaded again
  fxHost = document.createElement('div')
  fxHost.id = 'sp-fx-panel'
  fxHost.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:2147483647;'
  const root = fxHost.attachShadow({ mode: 'open' })
  // only our own fixed words go in here, never anything from the page
  root.innerHTML = `<style>
    :host { all: initial; }
    .p { font: 10px/1.4 ui-monospace, "SF Mono", Menlo, monospace; color: #ecebe4; background: #0c0c0b;
      border: 1px solid #34342f; padding: 7px 9px; display: grid; gap: 6px; opacity: .94; }
    i { font-style: normal; color: #8b8a83; }
    .row { display: flex; gap: 4px; flex-wrap: wrap; }
    button { font: inherit; color: inherit; background: none; border: 1px solid #34342f; padding: 2px 6px; cursor: pointer; }
    button:hover { border-color: #6b6b62; }
    button.on { background: #e4ff3a; color: #0c0c0b; border-color: #e4ff3a; }
    .x { margin-left: auto; border: none; color: #8b8a83; }
  </style>
  <div class="p">
    <div class="row"><i>scan style (demo): switch any on or off</i><button class="x" title="hide">×</button></div>
    ${FX_GROUPS.map((g) => `<div class="row">${g.map((s) => `<button data-s="${s}">${s.replace('-', ' ')}</button>`).join('')}</div>`).join('')}
    <div class="row"><i>amount</i><button data-a="1">full</button><button data-a="0.4">subtle</button></div>
    <div class="row"><i>flag colour</i>${Object.keys(FX_FLAGS).map((f) => `<button data-f="${f}">${f}</button>`).join('')}</div>
    <div class="row"><i>the line</i><button data-l="hide">invisible</button></div>
    <div class="row"><i>line speed</i>${FX_SPEEDS.map((v) => `<button data-v="${v}">${v === 1 ? '1×' : v === 0.5 ? '½×' : '¼×'}</button>`).join('')}</div>
    <div class="row"><i>highlights</i>${FX_WHEN.map(([w, label]) => `<button data-w="${w}">${label}</button>`).join('')}</div>
    <div class="row"><i>box outlines</i>${FX_BOXES.map((o) => `<button data-o="${o}">${o}</button>`).join('')}<button data-lb="1">labels match</button></div>
    <div class="row"><button data-r="sweep">replay sweep</button><button data-r="reading">replay with reading</button></div>
  </div>`
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b) return
    if (b.classList.contains('x')) return fxHost.remove()
    if (b.dataset.s) {
      // a toggle. "line" switches everything off (the plain line)
      const s = b.dataset.s
      fxStyles = s === 'line' ? [] : fxStyles.includes(s) ? fxStyles.filter((x) => x !== s) : [...fxStyles, s]
      chrome.storage.local.set({ scanStyles: fxStyles })
      fxPaint()
      SP.replay(false)
    }
    if (b.dataset.a) {
      fxAmount = Number(b.dataset.a)
      chrome.storage.local.set({ scanAmount: fxAmount })
      fxPaint()
      SP.replay(false)
    }
    if (b.dataset.f) {
      fxFlag = b.dataset.f
      chrome.storage.local.set({ scanFlag: fxFlag })
      fxPaint()
      SP.replay(false)
    }
    if (b.dataset.lb) {
      fxLabels = !fxLabels
      chrome.storage.local.set({ scanLabels: fxLabels })
      fxPaint()
      SP.replay(false)
    }
    if (b.dataset.l) {
      fxLineHidden = !fxLineHidden
      chrome.storage.local.set({ scanLineHidden: fxLineHidden })
      fxPaint()
      SP.replay(false)
    }
    if (b.dataset.o) {
      const o = b.dataset.o
      fxBoxes = o === 'normal' ? [] : fxBoxes.includes(o) ? fxBoxes.filter((x) => x !== o) : [...fxBoxes, o]
      chrome.storage.local.set({ scanBoxesOn: fxBoxes })
      fxPaint()
      SP.replay(false)
    }
    if (b.dataset.w) {
      fxWhen = b.dataset.w
      chrome.storage.local.set({ scanWhen: fxWhen })
      fxPaint()
      SP.replay(false)
    }
    if (b.dataset.v) {
      fxSpeed = Number(b.dataset.v)
      chrome.storage.local.set({ scanSpeed: fxSpeed })
      fxPaint()
      SP.replay(false)
    }
    if (b.dataset.r) SP.replay(b.dataset.r === 'reading')
  })
  document.documentElement.appendChild(fxHost)
  fxPaint()
}
