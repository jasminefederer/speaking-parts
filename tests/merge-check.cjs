// checks how the two readers are combined (SP.mergeReadings in reader/verify.js).
// the ai reading here is made up by hand, the way the ai reader would hand it over.
//   node tests/merge-check.cjs

globalThis.nlp = require('../lib/compromise.js')
try { require('../data/names.js') } catch (e) {}
try { require('../data/names-gfdl.js') } catch (e) {}
require('../data/people.js')
for (const f of ['words', 'rules', 'author', 'verify', 'score']) require(`../reader/${f}.js`)
const SP = globalThis.SP

const text = 'Helen Marsh said the plan would work. The idea came from Zorbek Tallis, who pressed for it in a letter: "It has to happen now."'
const at = (s, from = 0) => { const i = text.indexOf(s, from); return { start: i, end: i + s.length } }
const rules = SP.readWithRules(text, nlp)
const ai = { reader: 'ai', unfound: [], people: [
  // someone the rules missed, with his own speech
  { name: 'Zorbek Tallis', first: 'Zorbek', last: 'Tallis', mentions: [at('Zorbek Tallis')], evidence: [], speech: [{ ...at('"It has to happen now."'), kind: 'quote' }], through: [], looks: [] },
  // someone the rules found: the ai's mention of her overlaps, so it must not be added twice
  { name: 'Helen Marsh', first: 'Helen', last: 'Marsh', mentions: [at('Marsh')], evidence: [], speech: [], through: [], looks: [] },
] }
const merged = SP.mergeReadings(rules, ai)
const v = SP.verify(merged, text, nlp)
const get = (n) => v.people.find((p) => p.name === n)

const checks = [
  ['the reader is called "ai + rules"', merged.reader === 'ai + rules'],
  ['someone only the ai found is kept', !!get('Zorbek Tallis')],
  ['someone both found is one person, not two', v.people.filter((p) => p.last === 'Marsh').length === 1],
  ['an overlapping ai mention isn\'t added twice', get('Helen Marsh').mentions.length === 1],
  ['what the rules found still counts (helen speaks)', get('Helen Marsh').speaks],
  ['no ai reading: the rules on their own', SP.mergeReadings(rules, null) === rules],
]
let failed = 0
for (const [label, ok] of checks) { if (!ok) failed++; console.log((ok ? 'PASS  ' : 'FAIL  ') + label) }
console.log(failed ? `\n${failed} failed` : '\nall passed')
process.exit(failed ? 1 : 0)
