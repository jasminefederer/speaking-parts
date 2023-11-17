// checks how the reader treats "they". run: node tests/they-check.cjs
//
// the rules being checked (see docs/decisions.md):
//   - "they" never makes a new person
//   - a title or a he/she wins over "they"
//   - a "they" straight after "said" on its own doesn't override a name that tells us (it's often a group)
//   - "they" about someone whose name doesn't tell (sam, alex, unknown names) leaves them ungendered
//   - words like "non-binary" next to a name leave them ungendered, whatever their name suggests
//   - a known public figure (data/people.js) is counted from the list when the article doesn't say,
//     even if the article calls them "they". the article's own words still win.

globalThis.nlp = require('../lib/compromise.js')
try { require('../data/names.js') } catch (e) { /* no name list built yet */ }
try { require('../data/names-gfdl.js') } catch (e) { /* optional */ }
require('../data/people.js')
for (const f of ['words', 'rules', 'author', 'verify', 'score']) require(`../reader/${f}.js`)
const SP = globalThis.SP

const read = (text) => SP.verify(SP.readWithRules(text, nlp), text, nlp)

const cases = [
  ['a man by name, then "said they" (could be a group): stays a man, guessed',
   'Tom Hughes, a former adviser, said they were worried about the cost of fuel.',
   (v) => v.people.length === 1 && v.people[0].gender === 'man' && v.people[0].how === 'name' && v.people[0].theyIgnored === 1],
  ['a man by name, then "They added..." in the next sentence: same man, no new person',
   'Tom Hughes, a former adviser, told reporters the figures were grim. They added that the government had run out of road.',
   (v) => v.people.length === 1 && v.people[0].gender === 'man'],
  ['a man by title and "he", then "said they": stays a man, from the text',
   'Mr Hughes, a former adviser, said they were worried about the cost of fuel. "We are not going back," he said.',
   (v) => v.people.length === 1 && v.people[0].gender === 'man' && v.people[0].how === 'text'],
  ['a woman by name, then "said they": stays a woman, guessed',
   'Helen Marsh, the chancellor, said they would publish the plan on Friday.',
   (v) => v.people.length === 1 && v.people[0].gender === 'woman' && v.people[0].how === 'name'],
  ['a name that is short for both (sam), then "said they": not gendered',
   'Sam Okafor, who runs a haulage firm in Leeds, said they were worried about the cost of fuel.',
   (v) => v.people.length === 1 && v.people[0].gender === 'unknown' && v.people[0].evidence.some((e) => e.kind === 'they')],
  ['a unisex name (taylor), then "said they": not gendered',
   'Taylor Brooks, who runs a bakery in Leeds, said they were worried about the cost of flour.',
   (v) => v.people.length === 1 && v.people[0].gender === 'unknown'],
  ['an unknown first name, then "said they": not gendered',
   'Oluwaseun Adeyemi, who runs a haulage firm in Leeds, said they were worried about the cost of fuel.',
   (v) => v.people.length === 1 && v.people[0].gender === 'unknown'],
  ['"non-binary" next to a man\'s name: not gendered, and the word is the evidence',
   'Tom Hughes, a non-binary adviser, said the figures were grim.',
   (v) => v.people.length === 1 && v.people[0].gender === 'unknown' && v.people[0].evidence.some((e) => /non-binary/i.test(e.word))],
  ['"non-binary" before a name: not gendered',
   'The non-binary actor Jamie Lowe said the part had changed everything.',
   (v) => v.people.length === 1 && v.people[0].gender === 'unknown'],
  ['the same words further away than the name: the name still decides',
   'Tom Hughes said the figures were grim. ' + 'The plan will now go to a public consultation. '.repeat(8) + 'A non-binary student also spoke at the meeting.',
   (v) => v.people[0].gender === 'man'],
  // known public figures (data/people.js). two made-up entries, added just for these checks.
  ['a known public figure called "they" by the article: still counted from the list',
   'Robin Vale, the pop star, said they would tour next year.',
   (v) => v.people.length === 1 && v.people[0].gender === 'woman' && v.people[0].how === 'known'],
  ['a known public figure the list says is non-binary: not gendered, even with a name that tells',
   'Tom Ashdown, the singer, said the album was finished.',
   (v) => v.people.length === 1 && v.people[0].gender === 'unknown' && v.people[0].how === 'known'],
  ['a known public figure the article calls "he": the article wins',
   'Robin Vale said the tour was off. He said he was tired.',
   (v) => v.people.length === 1 && v.people[0].gender === 'man' && v.people[0].how === 'text'],
]
globalThis.SP_PEOPLE['robin vale'] = { gender: 'woman', source: 'test' }
globalThis.SP_PEOPLE['tom ashdown'] = { gender: 'nonbinary', source: 'test' }

let failed = 0
for (const [label, text, ok] of cases) {
  const v = read(text)
  const pass = ok(v)
  if (!pass) failed++
  console.log((pass ? 'PASS  ' : 'FAIL  ') + label)
  if (!pass) for (const p of v.people) console.log('        got:', p.name, p.gender, `(${p.how})`, 'theyIgnored=' + p.theyIgnored)
}

// a surname looked up on its own (wikidata, made up here). it's a guess, so it comes after
// "they" and the name lists, and is drawn like a name guess (dotted).
SP.lookedUp = { pratin: { gender: 'man', source: 'wikidata', bySurname: true, label: 'Vlado Pratin', description: 'a made-up president' } }
const c = (label, gender, description, links) => ({ label, gender, description, links })
const KANES = [c('Carla Kain', 'woman', 'American actress (born 1952)', 43), c('Harrison Kain', 'man', 'English association football player (born 1993)', 120)]
const alone = (text, extra = []) => SP.verify({ people: [{ name: 'Pratin', first: null, last: 'Pratin', mentions: [{ start: 0, end: 6 }], evidence: extra, speech: [], through: [], looks: [] }] }, text, nlp).people[0]
const more = [
  ['a surname alone, looked up: a dotted guess that says who it was taken for',
   () => { const p = alone('Pratin met the envoys.'); return p.gender === 'man' && p.how === 'name' && p.lookedUpAs.label === 'Vlado Pratin' }],
  ['a surname alone, but the article says "she": the article wins',
   () => { const p = alone('Pratin said she was ready.', [{ start: 12, end: 15, word: 'she', gender: 'woman', kind: 'pronoun' }, { start: 12, end: 15, word: 'she', gender: 'woman', kind: 'pronoun' }]); return p.gender === 'woman' && p.how === 'text' }],
  ['a surname alone, but the article says "they": stays ungendered',
   () => { const p = alone('Pratin said they were ready.', [{ start: 12, end: 16, word: 'they', gender: 'neutral', kind: 'they' }]); return p.gender === 'unknown' }],
  // the name lists: 95% in the us records, or 90% when the world list agrees
  ['mikel (92% boys in the us, a man\'s name in the world list): guessed', () => SP.guessFromName('Mikel', nlp) === 'man' && SP.nameSource('Mikel').list === 'agreed'],
  ['jean (95% girls in the us, a man\'s name in france): not guessed', () => SP.guessFromName('Jean', nlp) === null],
  ['helen (at least 95% in the us): guessed, from the us list', () => SP.nameSource('Helen').list === 'us'],
  ['andrea (a woman in the us, a man in italy): not guessed', () => SP.guessFromName('Andrea', nlp) === null],
  // "described by looks": a looks word standing in for a name, not one describing a thing
  ['"the beautiful game" is not about the man named before it', () => read('Jose Mourinho was praised. It was more true to what the beautiful game should be.').people[0].looks.length === 0],
  ['"the blonde said" still is', () => read('Chloe Dunn was spotted at the launch. The blonde said she loved it.').people[0].looks.length === 1],
  ['"the blonde actress" still is', () => read('Chloe Dunn was spotted at the launch. The blonde actress wore a red dress.').people[0].looks.length === 1],
  // which person a surname on its own means (SP.pickSurname). made-up people, shaped like wikidata's answers
  ['a surname, one person far better known (317 against 13): them', () => { const p = SP.pickSurname([c('Vlado Pratin', 'man', 'a president', 317), c('Spiro Pratin', 'man', 'a chef', 13)], 'Pratin met the envoys.'); return p && p.label === 'Vlado Pratin' && p.why === 'fame' }],
  ['a surname, two well known, a match report: the footballer, from what the article is about', () => { const p = SP.pickSurname(KANES, 'Kain scored twice before half-time, and the striker now has 20 league goals.'); return p && p.label === 'Harrison Kain' && p.gender === 'man' && p.why === 'context' }],
  ['the same surname, an article about a film: the actress', () => { const p = SP.pickSurname(KANES, 'Kain starred in the film, her first role in a comedy series since 2010.'); return p && p.label === 'Carla Kain' && p.gender === 'woman' }],
  ['the same surname, an article about neither: nobody', () => SP.pickSurname(KANES, 'Kain was seen at the shops.') === null],
  ['a surname two politicians share, a politics article: nobody (could be either)', () => SP.pickSurname([c('Hilda Clintock', 'woman', 'American politician', 150), c('Bert Clintock', 'man', 'American politician and president', 170)], 'Clintock told the party conference the election would turn on government policy.') === null],
  ['a passing word from a field (one "goal") is not enough', () => SP.pickSurname(KANES, 'Kain said the goal was a fairer tax system.') === null],
]
for (const [label, ok] of more) {
  const pass = ok()
  if (!pass) failed++
  console.log((pass ? 'PASS  ' : 'FAIL  ') + label)
}
SP.lookedUp = {}
console.log(failed ? `\n${failed} failed` : '\nall passed')
process.exit(failed ? 1 : 0)
