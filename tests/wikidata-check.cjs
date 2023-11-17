// checks the wikidata lookup in background.js without going online: wikidata's two
// api answers are faked here in the shape wikidata really sends them.
//   node tests/wikidata-check.cjs
const fs = require('fs'), path = require('path'), vm = require('vm')

// a pretend wikidata. each name -> the people that search finds for it
const human = (id, gender, description, label) => ({ id, label, description, gender })
const WORLD = {
  'anshel pfeffer': [human('Q1', 'Q6581097', 'Israeli journalist', 'Anshel Pfeffer')],
  'suzie navot': [human('Q2', 'Q6581072', 'Israeli legal scholar', 'Suzie Navot')],
  'sam smith': [human('Q3', 'Q48270', 'English singer', 'Sam Smith')],
  'john smith': [human('Q4', 'Q6581097', 'a footballer', 'John Smith'), human('Q5x', 'Q6581097', 'a politician', 'John Smith')],
  'helen marsh': [{ id: 'Q6', label: 'Helen Marsh', description: 'a ship', ship: true }],
  'jenny reich': [human('Q7', 'Q6581072', 'a painter', 'Jenny Reichmann')], // not an exact match
  'zoe yildiz': [human('Q8', 'Q6581072', 'a made-up footballer', 'Zoë Yıldız')], // the article drops the accents
}
const byId = {}
for (const list of Object.values(WORLD)) for (const p of list) byId[p.id] = p
async function fakeFetch(url) {
  const q = new URL(url).searchParams
  if (q.get('action') === 'wbsearchentities') {
    const hits = WORLD[q.get('search').toLowerCase()] || []
    return { json: async () => ({ search: hits.map((p) => ({ id: p.id, label: p.label, match: { type: 'label', language: 'en', text: p.label } })) }) }
  }
  const entities = {}
  for (const id of q.get('ids').split('|')) {
    const p = byId[id]
    const claim = (v) => [{ mainsnak: { datavalue: { value: { id: v } } } }]
    entities[id] = { id, descriptions: { en: { value: p.description } }, claims: { P31: claim(p.ship ? 'Q11446' : 'Q5'), ...(p.gender ? { P21: claim(p.gender) } : {}) } }
  }
  return { json: async () => ({ entities }) }
}

// a chrome that does nothing, apart from storage and permissions
const store = { settings: { wikidata: true } }
const nothing = new Proxy(function () {}, { get: () => nothing, apply: () => nothing })
const chrome = new Proxy({}, { get: (t, k) => {
  if (k === 'storage') return { local: { get: async (keys) => Object.fromEntries([].concat(keys).map((x) => [x, store[x]])), set: async (o) => Object.assign(store, o) }, onChanged: nothing }
  if (k === 'permissions') return { contains: async () => true, onAdded: nothing, onRemoved: nothing, request: nothing }
  return nothing
} })
const ctx = vm.createContext({ chrome, fetch: fakeFetch, URL, AbortController, setTimeout, clearTimeout, console, Date, Promise, encodeURIComponent, OffscreenCanvas: function () {}, createImageBitmap: nothing })
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'background.js'), 'utf8'), ctx)

;(async () => {
  const got = await vm.runInContext('lookupPeople', ctx)(['Anshel Pfeffer', 'Suzie Navot', 'Sam Smith', 'John Smith', 'Helen Marsh', 'Jenny Reich', 'Zoe Yildiz', 'Nobody Atall'])
  const checks = [
    ['one person by that name, a man: found', got['anshel pfeffer'] && got['anshel pfeffer'].gender === 'man'],
    ['one person by that name, a woman: found, with a description', got['suzie navot'] && got['suzie navot'].gender === 'woman' && got['suzie navot'].description === 'Israeli legal scholar'],
    ['listed as non-binary: comes back as non-binary', got['sam smith'] && got['sam smith'].gender === 'nonbinary'],
    ['two people by that name: nothing (could be the wrong one)', !got['john smith']],
    ['an exact name that isn\'t a person (a ship): nothing', !got['helen marsh']],
    ['a near miss on the name: nothing', !got['jenny reich']],
    ['the article drops the accents (Zoe Yildiz, Zoë Yıldız): found', got['zoe yildiz'] && got['zoe yildiz'].gender === 'woman'],
    ['nobody by that name: nothing', !got['nobody atall']],
    ['answers are kept, misses too', store.wikidata && 'john smith' in store.wikidata && 'anshel pfeffer' in store.wikidata],
  ]
  store.settings.wikidata = false
  const off = await vm.runInContext('lookupPeople', ctx)(['Anshel Pfeffer'])
  checks.push(['turned off in preferences: nothing is looked up', Object.keys(off).length === 0])
  let failed = 0
  for (const [label, ok] of checks) { if (!ok) failed++; console.log((ok ? 'PASS  ' : 'FAIL  ') + label) }
  console.log(failed ? `\n${failed} failed` : '\nall passed')
  process.exit(failed ? 1 : 0)
})()
