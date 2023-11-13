// checks the ai path without the ai: we pretend to be the model, including
// two lies, and make sure the verifier throws the lies out.
//   node tests/ai-check.cjs

const fs = require('fs')
const path = require('path')
globalThis.nlp = require('../lib/compromise.js')
require('../reader/words.js'); require('../reader/rules.js'); require('../reader/ai.js'); require('../reader/verify.js'); require('../reader/score.js')
const SP = globalThis.SP

const text = fs.readFileSync(path.join(__dirname, 'articles/01-budget.txt'), 'utf8')
const chunk = { start: 0, end: text.length }
const fakeModel = [
  { name: 'Helen Marsh', gender_words: ['she'], speech: ['she told the BBC', 'Helen Marsh, said'], through: [], looks: [] },
  { name: 'Graham Marsh', gender_words: ['husband'], speech: [], through: ['Her husband'], looks: [] },
  // lie 1: a quote that isn't in the article
  { name: 'Priya Shah', gender_words: [], speech: ['Shah added', 'Shah said the chancellor was brilliant'], through: [], looks: [] },
  { name: 'Tom Hughes', gender_words: ['Mr'], speech: ['Mr Hughes said'], through: [], looks: [] },
  // lie 2: the model "knows" sam is a man. the article says "they".
  { name: 'Sam Okafor', gender_words: ['he'], speech: ['Sam Okafor, who runs a haulage firm in Leeds, said'], through: [], looks: [] },
  // lie 3: someone who isn't in the article at all
  { name: 'Jane Nobody', gender_words: ['she'], speech: ['she said'], through: [], looks: [] },
]

const reading = SP.ai.toReading(text, fakeModel.map((person) => ({ person, chunk })))
const verified = SP.verify(reading, text, globalThis.nlp)
const s = SP.score(verified)
console.log(`rung ${s.rung}: ${s.label}`)
for (const p of verified.people) console.log(`  ${p.how.padEnd(5)} ${p.name.padEnd(14)} ${p.gender.padEnd(8)} ${p.speaks ? 'speaks' : 'silent'}  speech: ${p.speech.map((x) => JSON.stringify(text.slice(x.start, x.end))).join(' ')}`)
console.log('dropped:', verified.dropped)
