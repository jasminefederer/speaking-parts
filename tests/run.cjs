// runs the rules reader over every .txt file in tests/articles and prints
// what it found. this is how we tune the method without opening chrome.
//
//   node tests/run.cjs              all articles
//   node tests/run.cjs budget       only files with "budget" in the name
//
// to test a real article: copy its text into a new .txt file in tests/articles.

const fs = require('fs')
const path = require('path')

globalThis.nlp = require('../lib/compromise.js')
try { require('../data/names.js') } catch (e) { /* no name list built yet, that's fine */ }
try { require('../data/names-gfdl.js') } catch (e) { /* optional second list */ }
require('../data/people.js')
require('../reader/words.js')
require('../reader/rules.js')
require('../reader/author.js')
require('../reader/verify.js')
require('../reader/score.js')
const SP = globalThis.SP

const dir = path.join(__dirname, 'articles')
const filter = process.argv[2] || ''
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.txt') && f.includes(filter)).sort()

for (const file of files) {
  // in a test file, a paragraph starting "[author] " is a byline or author box
  // (the real extension finds those from the page's html), and a line starting
  // "[meta-author] " is a name from the page's metadata. the rest is the article.
  const raw = fs.readFileSync(path.join(dir, file), 'utf8').replace(/\r/g, '')
  const hints = [], regions = []
  let text = ''
  for (const para of raw.split(/\n\n+/)) {
    const meta = para.match(/^\[meta-author\]\s*(.+)$/m)
    if (meta) { hints.push(meta[1].trim()); continue }
    const isAuthor = para.startsWith('[author] ')
    const body = isAuthor ? para.slice(9) : para
    if (text) text += '\n\n'
    if (isAuthor) regions.push({ start: text.length, end: text.length + body.length })
    text += body
  }
  // same steps as page/main.js
  const known = SP.authorNames(text, regions, hints)
  const allRegions = SP.mergeRegions([...regions, ...SP.findBios(text, known)])
  const masked = SP.maskRegions(text, allRegions)
  const reading = SP.readWithRules(masked, globalThis.nlp)
  const verified = SP.verify(reading, masked, globalThis.nlp)
  verified.authors = SP.readAuthors(text, allRegions, hints, globalThis.nlp)
  const s = SP.score(verified)
  const q = (sp) => JSON.stringify(text.slice(sp.start, sp.end))

  console.log('\n== ' + file)
  console.log(`   rung ${s.rung}/5: ${s.label}${s.scored ? (s.pass ? '  PASS' : '  fail') : '  (solo source, not scored)'}`)
  for (const p of verified.people) {
    const style = { text: 'solid ', known: 'known ', name: 'dotted', none: 'dashed' }[p.how]
    console.log(`   ${style}  ${p.name.padEnd(18)} ${p.gender.padEnd(8)} ${p.speaks ? 'speaks' : 'silent'}  ${p.words ? p.words + ' quoted words' : ''}`)
    if (p.evidence.length) console.log('            evidence: ' + p.evidence.map(q).join(' '))
    if (p.speech.length) console.log('            speech:   ' + p.speech.map(q).join(' '))
    if (p.through.length) console.log('            through someone else: ' + p.through.map(q).join(' '))
    if (p.looks.length) console.log('            looks: ' + p.looks.map(q).join(' '))
  }
  for (const a of verified.authors) {
    const style = { text: 'solid ', known: 'known ', name: 'dotted', none: 'dashed' }[a.how]
    console.log(`   ${style}  ${a.name.padEnd(18)} ${a.gender.padEnd(8)} AUTHOR (${a.confidence}: ${a.signals.join('+') || 'none'})${a.evidence.length ? '  evidence: ' + a.evidence.map(q).join(' ') : ''}`)
  }
  if (verified.dropped.length) console.log('   dropped: ' + verified.dropped.map((d) => `${d.name}: ${d.why}`).join('; '))
}
