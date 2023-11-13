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
SP.NOT_ARTICLE_NAMES = /(related|newsletter|promo|share|social|comment|byline|author|advert|ad-slot|caption|credit|subscribe|recommend|most-?read|outbrain|taboola|sidebar|footer|signup|paywall)/i

function paragraphText(el) {
  let n = 0
  for (const p of el.querySelectorAll('p')) n += p.textContent.length
  return n
}

// the element that holds the article body
function pickRoot(doc) {
  let best = null, bestScore = 500
  for (const el of doc.querySelectorAll('[itemprop="articleBody"], article, [role="main"], main')) {
    const score = paragraphText(el)
    if (score > bestScore) { best = el; bestScore = score }
  }
  if (best) return best
  // no helpful tags: find the parent that holds the most paragraph text
  const parents = new Map()
  for (const p of doc.querySelectorAll('p')) {
    const parent = p.parentElement
    parents.set(parent, (parents.get(parent) || 0) + p.textContent.length)
  }
  for (const [el, score] of parents) if (score > bestScore) { best = el; bestScore = score }
  return best
}

function skip(el, root) {
  for (let e = el; e && e !== root; e = e.parentElement) {
    if (e.matches(SP.NOT_ARTICLE)) return true
    if (SP.NOT_ARTICLE_NAMES.test((typeof e.className === 'string' ? e.className : '') + ' ' + e.id)) return true
  }
  return false
}

SP.findArticle = function (doc) {
  const root = pickRoot(doc)
  if (!root) return null

  // the paragraphs, headings and quotes inside it, skipping containers that hold other blocks
  const BLOCKS = 'h1, h2, h3, h4, p, blockquote, li'
  const blocks = [...root.querySelectorAll(BLOCKS)].filter((b) => {
    if (b.querySelector(BLOCKS)) return false
    if (skip(b, root)) return false
    if (!b.getClientRects().length) return false // hidden
    const t = b.textContent.trim()
    if (!t) return false
    if (/^by\s/i.test(t) && t.length < 80) return false // a byline
    return true
  })

  let text = ''
  const map = [] // [{node, start}] where each page text node starts in `text`
  for (const block of blocks) {
    if (text) text += '\n\n'
    const walker = doc.createTreeWalker(block, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode
      if (skip(node.parentElement, block)) continue
      map.push({ node, start: text.length })
      // line breaks inside a paragraph are just html formatting: swap them
      // for spaces (same length, so the positions still line up)
      text += node.nodeValue.replace(/[\n\r\t]/g, ' ')
    }
  }

  return {
    root,
    text,
    map,
    url: location.href.split('#')[0],
    host: location.hostname.replace(/^www\./, ''),
    title: doc.title,
  }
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
