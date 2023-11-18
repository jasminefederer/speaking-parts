// the ai reader. uses chrome's built-in model (gemini nano), which runs on
// your own computer: free, private, no api key.
//
// the model is good at the fiddly reading the rules struggle with: which
// "she" belongs to whom, who a quote three lines down belongs to. but it
// can also make things up. so it never gets the last word:
//   - it has to copy exact words from the article
//   - we find those words on the page ourselves (if we can't, they're dropped)
//   - then verify.js judges them with the same lists and rules as everything else
//
// output is the same shape as the rules reader, so the rest of the
// extension doesn't care which reader ran.

globalThis.SP = globalThis.SP || {}

SP.ai = {}

// the model sometimes adds things to a name: "Eduardo Camavinga (Real Madrid)",
// "Eduardo Camavinga, Real Madrid", "Real Madrid's Eduardo Camavinga". taking the last
// capitalised word as the surname then makes "Madrid" a person, boxed everywhere the club
// is. so only the name itself is kept: the run of capitalised words before any bracket,
// comma or "of", after any "'s". a lowercase "de", "van" or "bin" can sit inside a name.
SP.ai.cleanName = function (raw) {
  let name = String(raw || '').trim()
  name = name.split(/\s*[,(\[;:|/–—]\s*|\s+-\s+/)[0]            // "X (Real Madrid)", "X, Real Madrid"
  name = name.replace(/^.*[’']s\s+(?=[A-ZÀ-Ö])/, '')                // "Real Madrid's X"
  const keep = []
  for (const w of name.split(/\s+/)) {
    if (/^[A-ZÀ-Ö][\p{L}’'.\-]*$/u.test(w)) keep.push(w)
    else if (keep.length && /^(de|del|della|der|van|von|bin|bint|al|el|la|le|du|da|dos|di|ibn|ben)$/.test(w)) keep.push(w)
    else break                                                      // "X of Real Madrid", "X from Madrid"
  }
  while (keep.length && /^[a-z]/.test(keep[keep.length - 1])) keep.pop()
  return keep.slice(0, 4).join(' ').replace(/[’']s$/, '')
}

var AI_OPTIONS = {
  expectedInputs: [{ type: 'text', languages: ['en'] }],
  expectedOutputs: [{ type: 'text', languages: ['en'] }],
}

var AI_SYSTEM = `You read news articles and list the named people in them. Report only what the text says, copying words exactly.

For each named person give:
- name: their name as first written in the text.
- gender_words: words in the text that gender this person: pronouns that refer to them (she, her, he, him, his, they, them), titles in front of their name (Ms, Mrs, Mr, Sir, Dame, Lord), or nouns describing them (mother, wife, actress, husband, father). Copy the words exactly. Leave empty if the text does not gender them. Never guess from the name.
- speech: short exact phrases from the text where this person is given words, such as "she said", "said Patel", "Reeves told the BBC", "according to Tom Hughes". Leave empty if they never speak.
- through: exact words that introduce them through someone else, such as "his wife", "mother of two", "mum-of-two", "widow of".
- looks: exact words describing their appearance, such as "blonde", "glamorous", "petite".

Only include real people who are named. Leave out organisations, places, and the article's author.`

var AI_SCHEMA = {
  type: 'object',
  properties: {
    people: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          gender_words: { type: 'array', items: { type: 'string' } },
          speech: { type: 'array', items: { type: 'string' } },
          through: { type: 'array', items: { type: 'string' } },
          looks: { type: 'array', items: { type: 'string' } },
        },
        required: ['name', 'gender_words', 'speech', 'through', 'looks'],
      },
    },
  },
  required: ['people'],
}

// can this computer run it? 'available', 'downloadable', 'downloading' or 'unavailable'
SP.ai.status = async function () {
  if (typeof LanguageModel === 'undefined') return 'unavailable'
  try { return await LanguageModel.availability(AI_OPTIONS) } catch (e) { return 'unavailable' }
}

// read the article. throws if anything goes wrong, so the caller can fall back to the rules.
SP.ai.read = async function (text) {
  const base = await LanguageModel.create({ ...AI_OPTIONS, initialPrompts: [{ role: 'system', content: AI_SYSTEM }], temperature: 0.1, topK: 1 })
  const raw = [] // {person, chunkStart, chunkEnd}
  try {
    // the model can only hold so much at once, so feed it a few paragraphs at a time
    for (const chunk of chunks(text, 2800)) {
      const session = await base.clone()
      try {
        const out = await session.prompt('Article excerpt:\n\n' + text.slice(chunk.start, chunk.end), { responseConstraint: AI_SCHEMA })
        const parsed = JSON.parse(out)
        for (const person of parsed.people || []) raw.push({ person, chunk })
      } finally {
        session.destroy()
      }
    }
  } finally {
    base.destroy()
  }
  return SP.ai.toReading(text, raw)
}

// split on paragraph breaks into pieces of at most `size` characters
function chunks(text, size) {
  const out = []
  let start = 0
  while (start < text.length) {
    let end = Math.min(text.length, start + size)
    if (end < text.length) {
      const br = text.lastIndexOf('\n', end)
      if (br > start + size / 3) end = br
    }
    out.push({ start, end })
    start = end
  }
  return out
}

// turn the model's copied words into positions on the page.
// exported so tests can feed it made-up model output.
SP.ai.toReading = function (text, raw) {
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  // every place a phrase appears, ignoring case and spacing
  const findAll = (phrase, from = 0, to = text.length) => {
    const words = String(phrase).trim().split(/\s+/).filter(Boolean)
    if (!words.length) return []
    const re = new RegExp('(?<![A-Za-z])' + words.map(esc).join('\\s+') + '(?![A-Za-z])', 'gi')
    const out = []
    let m
    re.lastIndex = from
    while ((m = re.exec(text)) && m.index < to) out.push({ start: m.index, end: m.index + m[0].length })
    return out
  }
  const nearest = (spans, mentions, maxGap, afterOnly) => {
    let best = null, bestGap = Infinity
    for (const s of spans) {
      for (const m of mentions) {
        const overlap = s.start < m.end && s.end > m.start // "Helen Marsh, said" contains the name
        const gap = overlap ? 0 : s.start >= m.end ? s.start - m.end : afterOnly ? Infinity : m.start - s.end
        if (gap < bestGap) { best = s; bestGap = gap }
      }
    }
    return bestGap <= maxGap ? best : null
  }
  const unfound = [] // anything the model said that we couldn't find on the page

  const people = {}
  for (const { person, chunk } of raw) {
    const name = SP.ai.cleanName(person.name)
    const parts = name.split(/\s+/).filter((w) => /^[A-ZÀ-Ö]/.test(w))
    if (!parts.length) continue
    const last = parts[parts.length - 1]
    const first = parts.length > 1 ? parts[0] : null
    // helen marsh and graham marsh are two people. a bare "Marsh" joins
    // whichever marsh already exists, if there's only one.
    let key = first ? first + ' ' + last : last
    if (!first) {
      const same = Object.keys(people).filter((k) => people[k].last === last)
      if (same.length === 1) key = same[0]
    } else if (people[last]) {
      people[key] = people[last]; delete people[last]
    }
    const p = people[key] || (people[key] = { name, first, last, mentions: [], evidence: [], speech: [], through: [], looks: [] })
    if (first && !p.first) { p.first = first; p.name = name }

    // where is this person mentioned? the surname anywhere, unless it's
    // straight after somebody else's first name ("Graham Marsh" isn't helen)
    if (!p.mentions.length) {
      const re = new RegExp('\\b' + (p.first ? '(?:' + esc(p.first) + '\\s+)?' : '') + esc(last) + '\\b', 'g')
      let m
      while ((m = re.exec(text))) {
        const before = text.slice(Math.max(0, m.index - 20), m.index).match(/([A-Z][a-zà-ÿ'’\-]+)\s+$/)
        if (before && !(p.first && m[0].startsWith(p.first)) && !SP.genderOfWord(before[1], 'honorifics') && !/^(Dr|Prof|Professor|Mx|Councillor|Judge|Senator|President|Minister)$/.test(before[1])) continue
        p.mentions.push({ start: m.index, end: m.index + m[0].length })
      }
    }
    const here = p.mentions.filter((m) => m.start >= chunk.start && m.end <= chunk.end)
    const near = here.length ? here : p.mentions

    for (const w of person.gender_words || []) {
      const word = String(w).trim()
      const isThey = /^(they|them|their|themselves)$/i.test(word)
      const gender = isThey ? 'neutral' : SP.genderOfEvidence(word) || 'none'
      const kind = isThey ? 'they' : SP.genderOfWord(word, 'pronouns') ? 'pronoun' : SP.genderOfWord(word, 'honorifics') && !SP.genderOfWord(word, 'nouns') ? 'honorific' : 'noun'
      // titles sit right before the name, nouns close by, pronouns come after it
      const spot = nearest(findAll(word, chunk.start, chunk.end), near, kind === 'honorific' ? 3 : kind === 'noun' ? 80 : 500, kind === 'pronoun' || kind === 'they')
      if (spot) p.evidence.push({ ...spot, word: text.slice(spot.start, spot.end), gender, kind })
      else unfound.push({ name: p.name, why: `ai said "${word}" genders them, but it isn't near them on the page` })
    }
    for (const s of person.speech || []) {
      const spot = nearest(findAll(s, chunk.start, chunk.end), near, 400)
      if (spot) p.speech.push({ ...spot, kind: 'reported' })
      else unfound.push({ name: p.name, why: `ai said they spoke ("${s}"), but those words aren't on the page near them` })
    }
    // for framing we box the one word from our lists inside the phrase ("his wife" -> "wife")
    for (const [field, test] of [['through', (t) => SP.genderOfWord(t, 'through')], ['looks', (t) => SP.words.looks.includes(t.toLowerCase())]]) {
      for (const phrase of person[field] || []) {
        const spot = nearest(findAll(phrase, chunk.start, chunk.end), near, 120)
        if (!spot) continue
        for (const t of SP.tokenize(text.slice(spot.start, spot.end))) {
          if (test(t.raw)) p[field].push({ start: spot.start + t.start, end: spot.start + t.end, word: t.raw })
        }
      }
    }
  }
  return { reader: 'ai', people: Object.values(people), unfound }
}

if (typeof module !== 'undefined') module.exports = SP
