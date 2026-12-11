// finding the article on a real web page.
//
// news pages are mostly not the article: menus, ads, "most read", comments,
// newsletter boxes. this finds the block with the most paragraph text, then
// collects its paragraphs into one long string of text.
//
// it also keeps a map from every position in that string back to the actual
// text on the page, so when the reader says "characters 120 to 131 are a
// name", we can find those characters on screen and draw a box round them.

globalThis.SP = globalThis.SP || {}

// bits of a page that are never the article
SP.NOT_ARTICLE = 'nav, aside, footer, form, button, figure, script, style, noscript, [role="complementary"], [aria-hidden="true"], [hidden]'
SP.NOT_ARTICLE_NAMES = /(related|newsletter|promo|share|social|comment|byline|author|advert|ad-slot|caption|credit|subscribe|recommend|most-?read|most-?viewed|most-?popular|most-?shared|top-?stories|outbrain|taboola|sidebar|footer|signup|paywall|trending|popular|read-?next|up-?next|more-?stories|more-?from|also-?read|you-?may|you-?might|teaser|story-?list|right-?rail|side-?rail|visually-?hidden|sr-only|screen-?reader)/i

// image captions. the picture and its credit are never the article, but the caption says
// who's in the picture, and often gives a full name ("Kylian Mbappe celebrates") where
// the article only says "Mbappe". so captions are read: people in them count as named
// (they're who you see), but nobody is quoted in one (main.js drops any speech found there).
SP.CAPTION = 'figcaption, [class*="caption" i]'
// the label screen readers hear before a caption ("Image caption,"), when it isn't hidden by a class
var CAPTION_LABEL = /^\s*(image|photo|picture|video)\s+caption\s*,?\s*$/i
// where the credit starts: "Image source, Getty Images", "Photograph: Jane Doe/Reuters".
// a photographer isn't someone in the story, so the caption is read up to here.
var CAPTION_CREDIT = /^\s*((image|photo|picture|video)\s+(source|credit)\b|(photograph|photo|picture|credit|copyright)\s*[:,]|(getty images|pa media|reuters|afp|ap photo|shutterstock|alamy)\b)/i
var CREDIT_INSIDE = /\s(image source|image credit|photograph|photo|picture|credit|copyright)\s*[:,]/i

// everything on an element that names what it is: class, id, and the data attributes sites use for
// the same job (the guardian marks its "most viewed" box with data-component and data-link-name)
function labelOf(e) {
  const cls = typeof e.className === 'string' ? e.className : ''
  const get = (a) => (e.getAttribute ? e.getAttribute(a) || '' : '')
  return [cls, e.id, get('data-component'), get('data-link-name'), get('data-testid'), get('data-name'), get('aria-label')].join(' ')
}

// where the article's own text sits across the page: the left and right edges of its long
// paragraphs (not the ones that are mostly links). a "most viewed" box or other rail sits
// beside that column, not in it. null if there isn't enough text to tell.
function columnOf(root) {
  const rects = []
  for (const p of root.querySelectorAll('p')) {
    if (p.textContent.trim().length < 120 || !p.getClientRects().length || linkShare(p) > 0.3) continue
    const r = p.getBoundingClientRect()
    if (r.width > 0) rects.push(r)
  }
  if (rects.length < 2) return null
  return { left: Math.min(...rects.map((r) => r.left)), right: Math.max(...rects.map((r) => r.right)) }
}
// entirely to the right of the column: a side rail. (a byline can sit in the left margin, so only the right is checked)
function rightOf(col, el) {
  if (!col) return false
  const r = el.getBoundingClientRect()
  return r.width > 0 && (r.left + r.right) / 2 > col.right + 24
}

function paragraphText(el) {
  let n = 0
  for (const p of el.querySelectorAll('p')) n += p.textContent.length
  return n
}

// how much of a block's text is link text. a list of headlines pointing at other
// stories is nearly all links; a paragraph of an article almost never is.
function linkShare(el) {
  const all = el.textContent.trim().length
  if (!all) return 0
  let linked = 0
  for (const a of el.querySelectorAll('a')) linked += a.textContent.trim().length
  return linked / all
}

// the element that holds the article body.
// a page's <main> usually contains the <article>, so it always has at least as
// much text, and "most text wins" would pick <main> and read its "more stories"
// too. so: of the candidates holding nearly all the text (80%+ of the most),
// take the innermost one.
function pickRoot(doc) {
  const cands = [...doc.querySelectorAll('[itemprop="articleBody"], article, [role="main"], main')]
    .map((el) => ({ el, score: paragraphText(el) }))
    .filter((c) => c.score > 500)
  if (cands.length) {
    const top = Math.max(...cands.map((c) => c.score))
    const good = cands.filter((c) => c.score >= top * 0.8)
    return good.find((c) => !good.some((o) => o !== c && c.el.contains(o.el))).el
  }
  let best = null, bestScore = 500
  // no helpful tags: find the parent that holds the most paragraph text
  const parents = new Map()
  for (const p of doc.querySelectorAll('p')) {
    const parent = p.parentElement
    parents.set(parent, (parents.get(parent) || 0) + p.textContent.length)
  }
  for (const [el, score] of parents) if (score > bestScore) { best = el; bestScore = score }
  return best
}

// caption: this is an image caption, so the figure around it and the word "caption" are fine
function skip(el, root, caption) {
  for (let e = el; e && e !== root; e = e.parentElement) {
    if (e.matches(SP.NOT_ARTICLE) && !(caption && e.matches('figure'))) return true
    const names = labelOf(e)
    if (SP.NOT_ARTICLE_NAMES.test(caption ? names.replace(/caption/gi, '') : names)) return true
  }
  return false
}

// the bits of the page that belong to the author: a byline, a "written by" box,
// an author card. they're kept in the text (so a box can be drawn on them) but
// marked, so the reader never mistakes the author for a source.
SP.AUTHOR_SEL = '[rel~="author"], [itemprop="author"], [class*="byline" i], [class*="author" i], [id*="byline" i], [id*="author" i], [data-testid*="byline" i], [data-testid*="author" i]'
// ("authority" is here because it contains "author": wikipedia's "authority control" box of library links was being read as a byline)
SP.NOT_AUTHOR_NAMES = /(comment|related|recommend|most-?read|most-?viewed|most-?popular|most-?shared|top-?stories|trending|sidebar|newsletter|promo|share|social|outbrain|taboola|authorit)/i

// links to an author's page (/author/..., /profile/...) work the same on any site.
// a link inside a paragraph is more likely a source or a related story, so those are ignored.
var AUTHOR_LINK = 'a[href*="/author/"], a[href*="/authors/"], a[href*="/contributor/"], a[href*="/contributors/"], a[href*="/profile/"], a[href*="/by/"]'
function authorLinks(scope) {
  const out = []
  for (const a of scope.querySelectorAll(AUTHOR_LINK)) {
    if (out.length >= 3) break
    const t = a.textContent.trim()
    if (!t || t.length > 60 || a.closest('p, li, blockquote') || !a.getClientRects().length) continue
    let bad = false
    for (let e = a; e && e !== scope; e = e.parentElement) {
      if (SP.NOT_AUTHOR_NAMES.test(labelOf(e))) { bad = true; break }
    }
    if (!bad) out.push(a)
  }
  return out
}

// a page written by many people, like a wiki article: it has no single author, so none is looked for.
// (checked by the page's own generator tag, and by name for the wikimedia sites and fandom)
function isCollective(doc) {
  const gen = doc.querySelector('meta[name="generator" i]')
  if (gen && /^mediawiki/i.test(gen.content)) return true
  return /(^|\.)(wikipedia|wikimedia|wikibooks|wikiquote|wikisource|wikiversity|wikivoyage|wiktionary|wikinews|fandom)\.(org|com)$/i.test(location.hostname)
}

function authorElements(root) {
  // look in the article and the page section around it, not the whole page
  const scope = root.closest('main, [role="main"]') || root.parentElement || root
  const found = [...authorLinks(scope)] // a link to an author page is on screen, so it can be boxed
  for (const el of scope.querySelectorAll(SP.AUTHOR_SEL)) {
    const t = el.textContent.trim()
    if (!t || t.length > 600) continue // empty, or too big to be a byline or a blurb
    if (!el.getClientRects().length) continue // hidden
    let bad = false
    for (let e = el; e && e !== scope; e = e.parentElement) {
      if (SP.NOT_AUTHOR_NAMES.test(labelOf(e))) { bad = true; break }
    }
    if (!bad) found.push(el)
  }
  return found.filter((el) => !found.some((o) => o !== el && o.contains(el))) // outermost only
}

// author names the page states outright, each with where it came from:
//   jsonld  structured data the publisher writes for search engines (the most dependable)
//   meta    meta tags (sometimes a publisher name or a url, so checked)
//   rel     rel=author / itemprop=author markup
//   link    a link to an author page (/author/..., /profile/...), outside the article's paragraphs
function authorHints(doc, scope) {
  const out = []
  const seen = new Set()
  const push = (v, source) => {
    if (typeof v !== 'string') return
    const name = v.trim()
    if (!name || /^https?:/i.test(name) || seen.has(source + name.toLowerCase())) return
    seen.add(source + name.toLowerCase())
    out.push({ name, source })
  }
  for (const m of doc.querySelectorAll('meta[name="author" i], meta[property="article:author" i], meta[name="parsely-author" i], meta[name="dc.creator" i], meta[name="sailthru.author" i]')) push(m.content, 'meta')

  // json-ld: only people. "author": {"@type": "Organization", "name": "The Guardian"} is the publisher, not a person.
  const isPerson = (a) => { const t = [].concat(a['@type'] || 'Person').join(' '); return /Person/i.test(t) && !/Organi[sz]ation/i.test(t) }
  const walk = (node) => {
    if (!node || typeof node !== 'object') return
    if (Array.isArray(node)) return node.forEach(walk)
    for (const key of ['author', 'creator']) {
      if (!node[key]) continue
      for (const a of [].concat(node[key])) {
        if (typeof a === 'string') push(a, 'jsonld')
        else if (a && typeof a === 'object' && isPerson(a)) push(a.name, 'jsonld')
      }
    }
    if (node['@graph']) walk(node['@graph'])
  }
  for (const script of doc.querySelectorAll('script[type="application/ld+json"]')) {
    try { walk(JSON.parse(script.textContent)) } catch (e) { /* not valid json, ignore */ }
  }

  for (const el of doc.querySelectorAll('[rel~="author"], [itemprop="author"] [itemprop="name"]')) {
    const t = el.textContent.trim()
    if (t.length < 60) push(t, 'rel')
  }

  for (const a of authorLinks(scope || doc)) push(a.textContent.trim(), 'link')
  return out
}

SP.findArticle = function (doc) {
  const root = pickRoot(doc)
  if (!root) return null

  const collective = isCollective(doc)
  const col = columnOf(root)
  const authorEls = collective ? [] : authorElements(root).filter((a) => !rightOf(col, a)) // a byline in a rail on the right is some other story's

  // the paragraphs, headings and quotes inside it, skipping containers that hold other blocks
  const BLOCKS = 'h1, h2, h3, h4, p, blockquote, li, figcaption'
  const authorBlocks = new Set()
  const captionBlocks = new Set()
  const blocks = [...root.querySelectorAll(BLOCKS)].filter((b) => {
    if (b.querySelector(BLOCKS)) return false
    if (!b.getClientRects().length) return false // hidden
    const t = b.textContent.trim()
    if (!t) return false
    if (rightOf(col, b)) return false // a side rail ("most viewed"), not the article
    // a block that is (or sits in) a byline, or is a short "by ..." line, is the author's
    // (a block holding a byline is only the byline if there's little else in it: a sidebar story with a
    // byline under its headline is a headline, not the author)
    const inAuthor = authorEls.some((a) => a.contains(b) || (b.contains(a) && t.length <= 200 && t.length - a.textContent.trim().length <= 70))
    if (inAuthor || (!collective && /^by\s/i.test(t) && t.length < 80)) { authorBlocks.add(b); return true }
    // mostly link text: a headline pointing at another story, not this one
    if (linkShare(b) > 0.6) return false
    const caption = !!b.closest(SP.CAPTION)
    if (caption) captionBlocks.add(b)
    return !skip(b, root, caption)
  })

  // bylines that aren't inside a paragraph (a span or div) get added after the article
  const extras = authorEls.filter((a) => a.textContent.trim() && !blocks.some((b) => b.contains(a) || a.contains(b)))
  for (const a of extras) { blocks.push(a); authorBlocks.add(a) }
  // captions are read after the article, so they don't break its flow: in
  // 'Marsh said... [a caption naming another woman] "...," she told the BBC',
  // the "she" is still marsh's
  blocks.sort((a, b) => captionBlocks.has(a) - captionBlocks.has(b))

  let text = ''
  const map = [] // [{node, start}] where each page text node starts in `text`
  const authorRegions = []
  const captionRegions = []
  for (const block of blocks) {
    if (text) text += '\n\n'
    const isAuthor = authorBlocks.has(block)
    const isCaption = captionBlocks.has(block)
    const blockStart = text.length
    const walker = doc.createTreeWalker(block, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode
      if (!isAuthor && skip(node.parentElement, block, isCaption)) continue
      if (isCaption && CAPTION_LABEL.test(node.nodeValue)) continue
      if (isCaption && CAPTION_CREDIT.test(node.nodeValue)) break // the rest is the credit
      if (isAuthor && node.parentElement.closest('script, style, noscript')) continue
      // a credit can also follow the caption in the same run of text: "Rita Okafor at the
      // depot. Photograph: Jane Snapper/Reuters". then only the part before it is read
      const credit = isCaption ? node.nodeValue.search(CREDIT_INSIDE) : -1
      map.push({ node, start: text.length })
      // line breaks inside a paragraph are just html formatting: swap them
      // for spaces (same length, so the positions still line up)
      text += (credit >= 0 ? node.nodeValue.slice(0, credit) : node.nodeValue).replace(/[\n\r\t]/g, ' ')
      if (credit >= 0) break
    }
    if (isAuthor && text.length > blockStart) authorRegions.push({ start: blockStart, end: text.length, kinds: ['page'] })
    if (isCaption) captionRegions.push({ start: blockStart, end: text.length })
  }

  return {
    root,
    text,
    map,
    authorRegions, // spans of `text` that belong to the author
    captionRegions, // spans of `text` that are image captions
    authorHints: collective ? [] : authorHints(doc, root.closest('main, [role="main"]') || root.parentElement || root), // names the page's metadata gives, with their source
    collective, // written by many people: no single author
    url: location.href.split('#')[0],
    host: location.hostname.replace(/^www\./, ''),
    title: doc.title,
  }
}

// paywalls. a page behind one usually shows only the opening paragraphs, and reading
// those as if they were the whole article would put a wrong count in the total.
// a page counts as paywalled when both are true:
//   1. it says so. news sites tell google which articles aren't free to read, in the
//      hidden page info (schema.org's isAccessibleForFree: false). but that's about the
//      article, not you: a subscriber sees the same line with the whole article in front of them.
//   2. so the text has to look cut off too: much shorter than the word count the page
//      gives for the article, or, if it gives none, under 400 words.
SP.PAYWALL_SHORT = 400 // words

// what the hidden page info says. jsonTexts: the text of each <script type="application/ld+json">
SP.paywallInfo = function (jsonTexts) {
  let flagged = false, wordCount = 0
  const walk = (x) => {
    if (Array.isArray(x)) return x.forEach(walk)
    if (!x || typeof x !== 'object') return
    if (x.isAccessibleForFree === false || /^false$/i.test(String(x.isAccessibleForFree))) flagged = true
    const wc = parseInt(x.wordCount, 10)
    if (wc > wordCount) wordCount = wc
    for (const v of Object.values(x)) if (v && typeof v === 'object') walk(v)
  }
  for (const t of jsonTexts) { try { walk(JSON.parse(t)) } catch (e) { /* broken json on the page: ignore it */ } }
  return { flagged, wordCount }
}

// true when only the opening is readable. info: from SP.paywallInfo. text: the article text found
SP.cutOff = function (info, text) {
  if (!info.flagged) return false
  const words = (text.match(/\S+/g) || []).length
  if (info.wordCount) return words < info.wordCount * 0.6
  return words < SP.PAYWALL_SHORT
}

SP.paywalled = function (doc, text) {
  const json = [...doc.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent)
  const info = SP.paywallInfo(json)
  // a few sites say it in a meta tag instead
  if (doc.querySelector('meta[itemprop="isAccessibleForFree"][content="false" i], meta[property="article:content_tier"][content="locked" i]')) info.flagged = true
  return SP.cutOff(info, text)
}

// turn a stretch of the text back into a range on the page
SP.rangeFor = function (article, start, end) {
  const find = (pos, isEnd) => {
    const map = article.map
    let lo = 0, hi = map.length - 1
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (map[mid].start <= pos - (isEnd ? 1 : 0)) lo = mid; else hi = mid - 1
    }
    const entry = map[lo]
    if (!entry) return null
    return { node: entry.node, offset: Math.max(0, Math.min(entry.node.nodeValue.length, pos - entry.start)) }
  }
  const a = find(start, false), b = find(end, true)
  if (!a || !b || !a.node.isConnected || !b.node.isConnected) return null
  const range = document.createRange()
  try {
    range.setStart(a.node, a.offset)
    range.setEnd(b.node, b.offset)
  } catch (e) {
    return null
  }
  return range
}
