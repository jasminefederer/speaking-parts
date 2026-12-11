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

// teams, places and competitions the ai sometimes lists as people
const t2 = 'Harbour Rovers beat Real Madrid in the Premier League. Arsenal said they were pleased. India Hicks watched from the stand, and Chelsea said she had never seen a better game. Valverdi limped off.'
const at2 = (s) => { const i = t2.indexOf(s); return { start: i, end: i + s.length } }
const person = (name, extra = {}) => { const w = name.split(' '); return { name, first: w.length > 1 ? w[0] : null, last: w[w.length - 1], mentions: [at2(name)], evidence: [], speech: [], through: [], looks: [], ...extra } }
const ai2 = { reader: 'ai', unfound: [], people: [
  person('Real Madrid'), person('Premier League'),
  person('Arsenal', { speech: [{ ...at2('Arsenal said'), kind: 'reported' }] }), // clubs "say" things too
  person('India Hicks'), person('Valverdi'),
  person('Chelsea', { evidence: [{ ...at2('she'), word: 'she', gender: 'woman', kind: 'pronoun' }], speech: [{ ...at2('Chelsea said'), kind: 'reported' }] }),
] }
const v2 = SP.verify(SP.mergeReadings({ reader: 'rules', people: [] }, ai2), t2, nlp)
const get2 = (n) => v2.people.find((p) => p.name === n)
checks.push(
  ['ai only: "Real Madrid" (every word a place) is dropped', !get2('Real Madrid')],
  ['ai only: "Premier League" is dropped', !get2('Premier League')],
  ['ai only: "Arsenal", one word, saying something but never gendered, is dropped', !get2('Arsenal')],
  ['ai only: one word, never gendered ("Valverdi") is dropped', !get2('Valverdi')],
  ['ai only: "India Hicks" (a place, then a surname) is kept', !!get2('India Hicks')],
  ['ai only: "Chelsea" called "she" is kept, as a woman', get2('Chelsea') && get2('Chelsea').gender === 'woman'],
)

// a name the ai stitched together from words that are on the page, but never as one name
const t4 = 'Eduardo Camavinga limped off. Madrid had led early on, and Madrid fans were quiet.'
const at4 = (s, from = 0) => { const i = t4.indexOf(s, from); return { start: i, end: i + s.length } }
const v4 = SP.verify(SP.mergeReadings({ reader: 'rules', people: [] }, { reader: 'ai', unfound: [], people: [
  { name: 'Eduardo Madrid', first: 'Eduardo', last: 'Madrid', mentions: [at4('Madrid'), at4('Madrid', 40)], evidence: [], speech: [], through: [], looks: [] },
  { name: 'Eduardo Camavinga', first: 'Eduardo', last: 'Camavinga', mentions: [at4('Eduardo Camavinga')], evidence: [], speech: [], through: [], looks: [] },
] }), t4, nlp)
checks.push(
  ['ai only: "Eduardo Madrid", never on the page as one name, is dropped', !v4.people.find((p) => p.last === 'Madrid')],
  ['ai only: "Eduardo Camavinga", on the page, is kept', !!v4.people.find((p) => p.last === 'Camavinga')],
  ['the ai\'s "Eduardo Camavinga (Real Madrid)" is read as "Eduardo Camavinga"', (require('../reader/ai.js'), SP.ai.cleanName('Eduardo Camavinga (Real Madrid)') === 'Eduardo Camavinga')],
)

// the rules reader, with a possessive in front of a club: "Eduardo Camavinga's Madrid side" is not
// a person called Eduardo Madrid, so no "Madrid" gets boxed as a man called eduardo
const t5 = "Eduardo Camavinga's Madrid side pressed high. Madrid scored late, and Madrid held on. Eduardo Camavinga said they were tired."
const v5 = SP.verify(SP.readWithRules(t5, nlp), t5, nlp)
checks.push(
  ['rules: "Eduardo Camavinga\'s Madrid side" doesn\'t make a person called Madrid', !v5.people.find((p) => p.last === 'Madrid' || p.name.includes('Madrid'))],
  ['rules: "Eduardo Camavinga" is still found, once', v5.people.filter((p) => p.last === 'Camavinga').length === 1],
)

// a club with a word in front of it ("Against Real Madrid, Arsenal conceded...") is not a person either
const t6 = 'Against Real Madrid, Arsenal conceded four goals. Real Madrid scored early. Jose Mourinho said he was pleased. Who Mourinho picked was a surprise.'
const v6 = SP.verify(SP.readWithRules(t6, nlp), t6, nlp)
checks.push(
  ['rules: "Against Real Madrid" and "Real Madrid" are not people', !v6.people.find((p) => /madrid|against/i.test(p.name))],
  ['rules: "Who Mourinho" is just Mourinho', !v6.people.find((p) => /^who /i.test(p.name)) && v6.people.some((p) => p.last === 'Mourinho')],
)

// the ai hands over "Eduardo Madrid" for "Eduardo Camavinga's Madrid side": the two words are both on the
// page, with a possessive between them, but that isn't one name. same for a caption running on into a club.
const t7 = "Eduardo Camavinga's Madrid side pressed high. Madrid scored late, and Madrid held on. Eduardo Camavinga said they were tired. Pass into Eduardo Camavinga Real Madrid players."
const at7 = (s) => { const i = t7.indexOf(s); return { start: i, end: i + s.length } }
const ai7 = { reader: 'ai', unfound: [], people: [
  { name: 'Eduardo Madrid', first: 'Eduardo', last: 'Madrid', mentions: [at7('Madrid')], evidence: [], speech: [], through: [], looks: [] },
  { name: 'Eduardo Camavinga Madrid', first: 'Eduardo', last: 'Madrid', mentions: [at7('Camavinga Real Madrid')], evidence: [], speech: [], through: [], looks: [] },
] }
const v7 = SP.verify(SP.mergeReadings(SP.readWithRules(t7, nlp), ai7), t7, nlp)
checks.push(
  ['ai: "Eduardo Madrid" (a possessive between) is not a person', !v7.people.find((p) => /Madrid/.test(p.name))],
  ['ai: "Eduardo Camavinga" is still there', v7.people.some((p) => p.name === 'Eduardo Camavinga')],
)

// newspapers and charities "say" and "note" things too: capitalised everyday words aren't a person
const t8 = 'But a report by Middle East Eye noted there was no record of it. Human Rights Watch said the camps were full. Zorbek Tallis said it was over. Robin Vale said the tour was off.'
const v8 = SP.verify(SP.readWithRules(t8, nlp), t8, nlp)
checks.push(
  ['rules: "Middle East Eye" and "Human Rights Watch" are not people', !v8.people.find((p) => /Eye|Watch/.test(p.name))],
  ['rules: an unknown first name ("Zorbek Tallis") and a unisex one ("Robin Vale") still are', ['Zorbek Tallis', 'Robin Vale'].every((n) => v8.people.some((p) => p.name === n))],
)

// companies that start with a first name: "Apple" is a woman's name in the lists, "Apple Music" is not a woman
const t9 = 'Apple Music said the update was live. Meta Platforms said it would appeal. Apple Martin said she was pleased.'
const v9 = SP.verify(SP.readWithRules(t9, nlp), t9, nlp)
checks.push(
  ['rules: "Apple Music" and "Meta Platforms" are not people', !v9.people.find((p) => /Music|Platforms/.test(p.name))],
  ['rules: "Apple Martin" still is, and a woman', v9.people.some((p) => p.name === 'Apple Martin' && p.gender === 'woman')],
)

// the hand-made list of known people is also a list of names to look for: a one-word stage name has nothing else to mark it as a person
const t10 = 'She listened to Victory Lap by Fred Again, PlaqueBoyMax and Skepta. A skepta-style beat played.'
const v10 = SP.verify(SP.readWithRules(t10, nlp), t10, nlp)
const g10 = (n) => v10.people.find((p) => p.name === n)
checks.push(
  ['rules: "Skepta" and "PlaqueBoyMax" are found because they are on the known list', !!g10('Skepta') && !!g10('PlaqueBoyMax')],
  ['rules: they get their gender from the list', g10('Skepta') && g10('Skepta').gender === 'man' && g10('Skepta').how === 'known'],
  ['rules: a lowercase "skepta-style" is not a mention', g10('Skepta') && g10('Skepta').mentions.length === 1],
)

// one-word names, from the rules
const v3 = SP.verify({ reader: 'rules', people: [
  { name: 'Gabriel', first: null, last: 'Gabriel', mentions: [{ start: 0, end: 7 }], evidence: [], speech: [], through: [], looks: [] },
  { name: 'Chelsea', first: null, last: 'Chelsea', mentions: [{ start: 22, end: 29 }], evidence: [], speech: [], through: [], looks: [] },
] }, 'Gabriel headed it in. Chelsea lost.', nlp)
const get3 = (n) => v3.people.find((p) => p.name === n)
checks.push(
  ['one name that is a first name ("Gabriel") is guessed from', get3('Gabriel') && get3('Gabriel').gender === 'man' && get3('Gabriel').how === 'name'],
  ['one name that is also a club ("Chelsea"), never gendered, is dropped', !get3('Chelsea')],
)

let failed = 0
for (const [label, ok] of checks) { if (!ok) failed++; console.log((ok ? 'PASS  ' : 'FAIL  ') + label) }
console.log(failed ? `\n${failed} failed` : '\nall passed')
process.exit(failed ? 1 : 0)
