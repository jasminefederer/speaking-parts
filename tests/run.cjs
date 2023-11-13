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
require('../reader/words.js')
require('../reader/rules.js')
require('../reader/verify.js')
require('../reader/score.js')
const SP = globalThis.SP

const dir = path.join(__dirname, 'articles')
const filter = process.argv[2] || ''
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.txt') && f.includes(filter)).sort()

for (const file of files) {
  const text = fs.readFileSync(path.join(dir, file), 'utf8').replace(/\r/g, '')
  const reading = SP.readWithRules(text, globalThis.nlp)
  const verified = SP.verify(reading, text, globalThis.nlp)
  const s = SP.score(verified)
  const q = (sp) => JSON.stringify(text.slice(sp.start, sp.end))

  console.log('\n== ' + file)
  console.log(`   rung ${s.rung}/5: ${s.label}${s.scored ? (s.pass ? '  PASS' : '  fail') : '  (solo source, not scored)'}`)
  for (const p of verified.people) {
    const style = { text: 'solid ', name: 'dotted', none: 'dashed' }[p.how]
    console.log(`   ${style}  ${p.name.padEnd(18)} ${p.gender.padEnd(8)} ${p.speaks ? 'speaks' : 'silent'}  ${p.words ? p.words + ' quoted words' : ''}`)
    if (p.evidence.length) console.log('            evidence: ' + p.evidence.map(q).join(' '))
    if (p.speech.length) console.log('            speech:   ' + p.speech.map(q).join(' '))
    if (p.through.length) console.log('            through someone else: ' + p.through.map(q).join(' '))
    if (p.looks.length) console.log('            looks: ' + p.looks.map(q).join(' '))
  }
  if (verified.dropped.length) console.log('   dropped: ' + verified.dropped.map((d) => `${d.name}: ${d.why}`).join('; '))
}
