// checks when a page counts as paywalled (SP.paywallInfo and SP.cutOff in page/find.js).
// the hidden page info is written by hand, the way news sites write it.
//   node tests/paywall-check.cjs

require('../page/find.js')
const SP = globalThis.SP

const words = (n) => Array(n).fill('word').join(' ')
const locked = (extra = {}) => JSON.stringify({ '@context': 'https://schema.org', '@type': 'NewsArticle', isAccessibleForFree: false, ...extra })

const cases = [
  // [what it checks, the json on the page, the article text found, paywalled?]
  ['free article, short', [JSON.stringify({ '@type': 'NewsArticle' })], words(150), false],
  ['says locked, only the opening showing', [locked()], words(180), true],
  ['says locked, but the whole article is there (a subscriber)', [locked()], words(900), false],
  ['says locked, gives a word count, opening only', [locked({ wordCount: 1200 })], words(450), true],
  ['says locked, gives a word count, all there', [locked({ wordCount: 1200 })], words(1150), false],
  ['"False" as a string', [JSON.stringify({ '@type': 'NewsArticle', isAccessibleForFree: 'False' })], words(100), true],
  ['inside an @graph, with the paywalled part', [JSON.stringify({ '@graph': [{ '@type': 'WebPage' }, { '@type': 'NewsArticle', isAccessibleForFree: 'false', hasPart: { '@type': 'WebPageElement', isAccessibleForFree: false, cssSelector: '.paywall' } }] })], words(120), true],
  ['a list of blocks, one of them the article', [JSON.stringify([{ '@type': 'Organization' }, { '@type': 'Article', isAccessibleForFree: false }])], words(90), true],
  ['broken json on the page', ['{ not json', locked()], words(90), true],
  ['nothing on the page at all', [], words(60), false],
]

let bad = 0
for (const [what, json, text, want] of cases) {
  const got = SP.cutOff(SP.paywallInfo(json), text)
  if (got !== want) bad++
  console.log(`${got === want ? 'PASS' : 'FAIL'}  ${what}: ${got ? 'paywalled' : 'read it'}`)
}
console.log(bad ? `${bad} wrong` : `PASS: all ${cases.length}`)
process.exit(bad ? 1 : 0)
