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
console.log(failed ? `\n${failed} failed` : '\nall passed')
process.exit(failed ? 1 : 0)
