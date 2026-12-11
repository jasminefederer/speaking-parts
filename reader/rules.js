// the rules reader.
// plain javascript, no ai. it reads the article text and returns, for each
// person: where they're mentioned, which words might gender them, where they
// speak, and whether they're introduced through someone else or by their looks.
//
// it doesn't decide anyone's gender here. it collects evidence and positions
// (character offsets in the text). verify.js makes the decisions, for both
// readers, so the ai and the rules are judged by exactly the same method.
//
// needs: words.js loaded first, and the compromise library (nlp) for spotting names.

globalThis.SP = globalThis.SP || {}

// ---------------------------------------------------------------------------
// small text tools
// ---------------------------------------------------------------------------

// split the text into words, keeping where each one starts and ends.
SP.tokenize = function (text) {
  const out = []
  const re = /[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'’\-]*/g
  let m
  while ((m = re.exec(text))) {
    const raw = m[0].replace(/[-’']+$/, '')
    out.push({ start: m.index, end: m.index + raw.length, raw, w: SP.bareWord(raw) })
  }
  return out
}

// abbreviations that end in a full stop but don't end a sentence.
var ABBR = new Set(['mr', 'mrs', 'ms', 'dr', 'prof', 'st', 'sr', 'jr', 'gen', 'col', 'lt', 'sgt', 'rev', 'hon', 'no', 'vs', 'etc', 'inc', 'ltd', 'co', 'corp', 'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec', 'u.s', 'u.k', 'e.g', 'i.e', 'mt', 'capt', 'gov', 'sen', 'rep', 'supt', 'insp', 'det', 'mme'])

// split the text into sentences: [{start, end}]
SP.sentences = function (text) {
  const out = []
  let start = 0
  const push = (a, b) => { if (text.slice(a, b).trim()) out.push({ start: a, end: b }) }
  const re = /([.!?]+)(["”’')\]]*)(\s+)|\n+/g
  let m
  while ((m = re.exec(text))) {
    if (m[0][0] === '\n') { push(start, m.index); start = m.index + m[0].length; continue }
    const before = text.slice(Math.max(0, m.index - 12), m.index).split(/\s/).pop().toLowerCase()
    if (m[1] === '.' && (ABBR.has(before) || /^[a-z]$/i.test(before))) continue // "Mr." or an initial like "J."
    const next = text[m.index + m[0].length]
    if (next && /[a-z]/.test(next)) continue // next word is lowercase, so not a new sentence
    push(start, m.index + m[1].length + m[2].length)
    start = m.index + m[0].length
  }
  push(start, text.length)
  return out
}

// find everything inside quotation marks: [{start, end}] (end is after the closing mark)
SP.quotes = function (text) {
  const out = []
  let m
  const curly = /“[^”]{1,2000}”/g
  while ((m = curly.exec(text))) out.push({ start: m.index, end: m.index + m[0].length })
  // straight quotes only pair up inside one paragraph
  const straight = /"[^"\n]{1,2000}"/g
  while ((m = straight.exec(text))) out.push({ start: m.index, end: m.index + m[0].length })
  return out.sort((a, b) => a.start - b.start)
}

// which sentence is this character in?
function sentenceIndex(sentences, pos) {
  let lo = 0, hi = sentences.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (pos < sentences[mid].start) hi = mid - 1
    else if (pos >= sentences[mid].end) lo = mid + 1
    else return mid
  }
  return Math.max(0, Math.min(sentences.length - 1, lo))
}

// index of the first token that starts at or after pos
function tokenAfter(tokens, pos) {
  let lo = 0, hi = tokens.length
  while (lo < hi) { const mid = (lo + hi) >> 1; if (tokens[mid].start < pos) lo = mid + 1; else hi = mid }
  return lo
}

// the honorific words from every list, plus neutral titles that sit in front of names
var ALL_HONORIFICS = new Set([...SP.words.honorifics.woman, ...SP.words.honorifics.man, 'dr', 'prof', 'professor', 'mx', 'rev', 'judge', 'justice', 'president', 'chancellor', 'minister', 'senator', 'sen', 'rep', 'gov', 'governor', 'mayor', 'officer', 'detective', 'det', 'inspector', 'sergeant', 'sgt', 'captain', 'capt', 'general', 'gen', 'colonel', 'col', 'coach', 'councillor', 'cllr'])
// little words that can sit between a name and its verb: "Eisenkot has said", "she had also told"
var AUX_GAP = '((has|have|had|also|later|then|previously|since|once|repeatedly|already|recently)\\s+){0,3}(\\w+ly\\s+)?'
// first names that are also everyday capitalised words; we don't trust them alone
var PARTICLES = new Set(['de', 'del', 'della', 'der', 'van', 'von', 'bin', 'bint', 'al', 'el', 'la', 'le', 'du', 'da', 'dos', 'di', 'ibn', 'ben', 'mac', 'st'])

// ---------------------------------------------------------------------------
// the reader
// ---------------------------------------------------------------------------

SP.readWithRules = function (text, nlp) {
  const tokens = SP.tokenize(text)
  const sentences = SP.sentences(text)
  const quotes = SP.quotes(text)
  const inQuote = (pos) => quotes.some((q) => pos > q.start && pos < q.end)

  // 1. find people ----------------------------------------------------------
  // compromise spots the names. we tidy them up and group repeat mentions.
  const people = []
  const found = nlp(text).people().json({ offset: true })

  // headlines Written In Title Case confuse name-spotting ("Sets Out Plan"),
  // so new names are only taken from normal sentences. anyone in a headline
  // is nearly always in the body too.
  function inTitleCaseLine(pos) {
    const a = text.lastIndexOf('\n', pos) + 1
    let b = text.indexOf('\n', pos); if (b < 0) b = text.length
    const ws = SP.tokenize(text.slice(a, b)).filter((t) => t.w.length > 3)
    return ws.length >= 3 && ws.filter((t) => /^[A-Z]/.test(t.raw)).length / ws.length > 0.7
  }

  for (const f of found) {
    const start = f.offset.start
    if (inTitleCaseLine(start)) continue
    const raw = text.slice(start, start + f.offset.length)
    const words = SP.tokenize(raw).map((t) => ({ ...t, start: t.start + start, end: t.end + start }))
    // drop titles from the front ("Dr", "Ms") and junk words
    while (words.length && (ALL_HONORIFICS.has(words[0].w.replace(/\.$/, '')) || SP.words.notNames.includes(words[0].w))) words.shift()
    if (!words.length) continue
    if (words.some((t) => SP.words.notNames.includes(t.w))) continue // "Downing Street", "Bank of England"
    if (!words.every((t) => /^[A-ZÀ-Ö]/.test(t.raw) || PARTICLES.has(t.w))) continue
    if (words.length > 4) continue
    addPerson(words)
  }

  // compromise misses some names (it reads "Marsh" as a place, and doesn't
  // know "Amira Haddad"). so we also look for two or three capitalised words
  // in a row that have a clue they're a person around them:
  //   a title in front        "Councillor Amira Haddad"
  //   a speech verb after     "Amira Haddad said", "Amira Haddad, who chairs..., said"
  //   an aside after a role   "The chancellor, Helen Marsh, said"
  //   a known first name      "Priya Shah"
  //   a speech verb before    "said Anshel Pfeffer"
  //   the surname speaks later "Tobi Ashworth won it late on." ... "Ashworth told BBC Sport"
  const CAP = /^[A-ZÀ-Ö][a-zà-öø-ÿ'’\-]+$/
  for (let k = 0; k < tokens.length - 1; k++) {
    // collect a run of capitalised words separated only by spaces
    const group = []
    let j = k
    while (j < tokens.length && group.length < 4 && (CAP.test(tokens[j].raw) || (group.length && PARTICLES.has(tokens[j].w))) && (j === k || /^\s+$/.test(text.slice(tokens[j - 1].end, tokens[j].start)))) {
      group.push(tokens[j++])
      // a possessive ends a name: in "Eduardo Camavinga's Madrid side" the club isn't part of the name
      if (/[’']s$/.test(group[group.length - 1].raw)) break
    }
    while (group.length && PARTICLES.has(group[group.length - 1].w)) group.pop()
    let before = k > 0 ? tokens[k - 1] : null
    k = Math.max(k, j - 1) // skip past the words we just looked at
    // a title at the front is a clue, not part of the name: "Councillor Amira Haddad"
    while (group.length && ALL_HONORIFICS.has(group[0].w)) before = group.shift()
    if (group.length < 2 || inTitleCaseLine(group[0].start)) continue
    if (group.some((t) => SP.words.notNames.includes(t.w) || ALL_HONORIFICS.has(t.w) || SP.genderOfWord(t.w, 'pronouns'))) continue
    // headlines in Title Case: "Chancellor Sets Out Plan" is not a person.
    // if any word is an everyday verb, adverb, adjective etc. in lowercase, skip it.
    if (group.some((t) => !PARTICLES.has(t.w) && nlp(t.w).has('#Verb|#Adverb|#Adjective|#Preposition|#Determiner|#Conjunction|#Pronoun'))) continue
    const end = group[group.length - 1].end
    const after = text.slice(end, end + 160)
    const titled = before && ALL_HONORIFICS.has(before.w) && /^\s*$/.test(text.slice(before.end, group[0].start))
    const speaks = new RegExp('^\\s*(,[^.;:!?“”"]{1,120},)?\\s*(\\w+ly\\s+)?(' + SP.words.reported.join('|') + ')\\b').test(after)
    const aside = before && /,\s*$/.test(text.slice(before.end, group[0].start)) && /^\s*,/.test(after) && /^[a-z]/.test(before.raw)
    const knownFirst = SP.guessFromName(group[0].raw, nlp) || nlp(group[0].raw).has('#FirstName')
    // a speech verb straight before: '"...," said Anshel Pfeffer'
    const saidBy = before && SP.words.reported.includes(before.w) && /^\s+$/.test(text.slice(before.end, group[0].start))
    // the surname on its own, somewhere else, straight before a speech verb
    const surname = group[group.length - 1].raw.replace(/[’']s$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const surnameSpeaks = new RegExp('\\b' + surname + '\\s+' + AUX_GAP + '(' + SP.words.reported.join('|') + ')\\b').test(text)
    if (titled || speaks || aside || knownFirst || saidBy || surnameSpeaks) addPerson(group)
  }

  // the hand-made list of known people (data/people.js) is also a list of names to look for. a one-word
  // stage name ("Skepta") has nothing else to mark it as a person, so it's only found because it's listed.
  // matched on the exact name, as a whole word, and only where it's capitalised.
  for (const key of Object.keys(globalThis.SP_PEOPLE || {})) {
    const re = new RegExp('(?<![\\p{L}\\p{N}])' + key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}])', 'giu')
    let m
    while ((m = re.exec(text))) {
      if (!/\p{Lu}/u.test(m[0][0]) || inTitleCaseLine(m.index)) continue
      addPerson(SP.tokenize(m[0]).map((t) => ({ ...t, start: t.start + m.index, end: t.end + m.index })))
    }
  }

  function addPerson(words) {
    const last = words[words.length - 1].raw.replace(/[’']s$/, '')
    const first = words.length > 1 ? words[0].raw : null
    let p = people.find((x) => x.last === last && (!first || !x.first || x.first === first))
    if (!p) {
      p = { name: words.map((t) => t.raw.replace(/[’']s$/, '')).join(' '), first, last, mentions: [], evidence: [], speech: [], through: [], looks: [] }
      people.push(p)
    }
    if (first && !p.first) { p.first = first; p.name = words.map((t) => t.raw.replace(/[’']s$/, '')).join(' ') }
  }

  // 2. find every mention of each person -------------------------------------
  // compromise can miss repeat mentions ("Reeves said..."), so search for the
  // surname (and first name) ourselves, and note any title in front of it.
  const lastCounts = {}
  for (const p of people) lastCounts[p.last] = (lastCounts[p.last] || 0) + 1
  const firstCounts = {}
  for (const p of people) if (p.first) firstCounts[p.first] = (firstCounts[p.first] || 0) + 1

  const allMentions = [] // {start, end, person, honorific}
  for (const p of people) {
    const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const patterns = [new RegExp('\\b' + esc(p.last) + '\\b', 'g')]
    if (p.first && firstCounts[p.first] === 1 && !SP.words.notNames.includes(p.first.toLowerCase())) patterns.push(new RegExp('\\b' + esc(p.first) + '\\b(?!\\s+[A-Z])', 'g'))
    for (const re of patterns) {
      let m
      while ((m = re.exec(text))) {
        let start = m.index
        const end = m.index + m[0].length
        // if this is the surname, pull the first name in too ("Rachel Reeves")
        if (p.first && re === patterns[0]) {
          const before = text.slice(Math.max(0, start - p.first.length - 1), start)
          if (before === p.first + ' ') start -= p.first.length + 1
        }
        // a title right in front? ("Ms Reeves", "Dr. Shah")
        const ti = tokenAfter(tokens, start) - 1
        let honorific = null
        if (ti >= 0 && tokens[ti].end >= start - 3 && ALL_HONORIFICS.has(tokens[ti].w)) honorific = { start: tokens[ti].start, end: tokens[ti].end, word: tokens[ti].raw }
        allMentions.push({ start, end, person: p, honorific })
      }
    }
  }
  // tidy: sort, and drop mentions inside other mentions
  allMentions.sort((a, b) => a.start - b.start || b.end - a.end)
  const mentions = []
  for (const m of allMentions) if (!mentions.some((x) => m.start >= x.start && m.end <= x.end)) mentions.push(m)
  // surnames shared by two people: give the mention to whoever was named last
  for (const m of mentions) {
    if (lastCounts[m.person.last] > 1 && !text.slice(m.start, m.end).includes(' ')) {
      const prev = mentions.filter((x) => x.start < m.start && x.person.last === m.person.last && text.slice(x.start, x.end).includes(' ')).pop()
      if (prev) m.person = prev.person
    }
  }
  for (const m of mentions) m.person.mentions.push({ start: m.start, end: m.end })
  for (let i = people.length - 1; i >= 0; i--) if (!people[i].mentions.length) people.splice(i, 1)

  // 3. words that gender someone, attached directly to their name ------------
  // titles: "Ms Reeves"
  for (const m of mentions) {
    if (!m.honorific) continue
    const g = SP.genderOfWord(m.honorific.word, 'honorifics')
    if (g) m.person.evidence.push({ ...m.honorific, gender: g, kind: 'honorific' })
  }
  // nouns: "actress Jane Doe", "her husband, Nicholas", "Jane Doe, a mother of two,"
  for (const m of mentions) {
    for (const t of nounsAttachedTo(m)) {
      const g = SP.genderOfWord(t.raw, 'nouns')
      if (g) m.person.evidence.push({ start: t.start, end: t.end, word: t.raw, gender: g, kind: 'noun' })
    }
  }

  // the word right before a name (a comma in between is fine),
  // plus the first few words of a ", a mother of two," style aside after it.
  function nounsAttachedTo(m) {
    const out = []
    const i = tokenAfter(tokens, m.start) - 1
    if (i >= 0) {
      const gap = text.slice(tokens[i].end, m.start)
      if (/^\s*,?\s*$/.test(gap) && !ALL_HONORIFICS.has(tokens[i].w)) out.push(tokens[i])
      // skip past a title: "actress Dame Judi Dench"
      if (i >= 1 && ALL_HONORIFICS.has(tokens[i].w) && /^\s*,?\s*$/.test(text.slice(tokens[i - 1].end, tokens[i].start))) out.push(tokens[i - 1])
    }
    out.push(...aside(m))
    return out
  }

  // the aside after a name: "Jane Doe, 34, a mother of two, said" -> [a, mother, of, two]
  // only the first few words count, and not if they belong to someone else
  // ("Jane, whose husband..." does not make jane a man).
  function aside(m) {
    const out = []
    let pos = m.end
    for (let chunk = 0; chunk < 2; chunk++) {
      const after = text.slice(pos, pos + 120)
      const c = after.match(/^\s*,\s*([^,.;:!?“”"]{1,80})/)
      if (!c) break
      const chunkStart = pos + c.index + c[0].length - c[1].length
      const words = SP.tokenize(c[1]).slice(0, 5).map((t) => ({ ...t, start: t.start + chunkStart, end: t.end + chunkStart }))
      for (const t of words) {
        if (['his', 'her', 'their', 'whose', 'its', 'my', 'our', 'your', 'who', 'which', 'that'].includes(t.w)) break
        if (/[’']s$/i.test(t.raw)) break
        out.push(t)
      }
      pos = pos + c[0].length
      if (!/^\d+$/.test(c[1].trim())) break // only look past an age ("34") to the next aside
    }
    return out
  }

  // 4. pronouns: she / he -----------------------------------------------------
  // a pronoun gets given to the most recently mentioned person in this sentence
  // or the two before it, as long as that doesn't clash with a title or noun
  // we already found. pronouns inside quotes are skipped: in "she told me",
  // said by someone else, "she" is usually not the speaker.
  const strong = (p) => {
    const g = p.evidence.filter((e) => e.kind !== 'pronoun').map((e) => e.gender)
    if (!g.length) return null
    return g.filter((x) => x === 'woman').length >= g.filter((x) => x === 'man').length ? 'woman' : 'man'
  }
  const hint = (p) => strong(p) || SP.guessFromName(p.first, nlp)

  function resolvePronoun(pos, gender) {
    const s = sentenceIndex(sentences, pos)
    const lo = sentences[Math.max(0, s - 2)].start
    // names inside someone's quote don't count: in '"...replace Benjamin Netanyahu," he
    // told me', "he" is the speaker, not the man he's talking about.
    const candidates = mentions.filter((m) => m.end <= pos && m.start >= lo && !inQuote(m.start)).reverse()
    for (const m of candidates) {
      const h = hint(m.person)
      if (h && h !== gender) continue
      return m.person
    }
    return null
  }
  function lastPersonBefore(pos) {
    const lo = sentences[Math.max(0, sentenceIndex(sentences, pos) - 2)].start
    const m = mentions.filter((x) => x.end <= pos && x.start >= lo).pop()
    return m ? m.person : null
  }

  for (const t of tokens) {
    const g = SP.genderOfWord(t.w, 'pronouns')
    if (!g || inQuote(t.start)) continue
    const p = resolvePronoun(t.start, g)
    if (p) p.evidence.push({ start: t.start, end: t.end, word: t.raw, gender: g, kind: 'pronoun' })
  }

  // 4b. stand-ins for a name: "The mum-of-two, who split from...", "the actress said"
  // tabloids do this constantly. "the" + up to two words, ending in a gendered
  // noun or a looks word, and not "the mother of ..." (that's someone else).
  const generic = new Set(['woman', 'women', 'man', 'men', 'girl', 'boy', 'lady', 'gentleman'])
  const heads = new Set([...SP.words.nouns.woman, ...SP.words.nouns.man, ...SP.words.looks].filter((w) => !generic.has(w)))
  const epithets = [] // {phrase tokens, person}
  // is the word after "the beautiful" a noun it describes? read in its phrase, since a word
  // on its own can mislead ("game" alone reads as a verb, "the beautiful game" doesn't)
  const describes = (the, next) => { const last = nlp(text.slice(the.start, next.end)).terms().last(); return last.has('#Noun') && !last.has('#Pronoun') }
  for (let k = 0; k < tokens.length; k++) {
    if (tokens[k].w !== 'the' || inQuote(tokens[k].start)) continue
    for (let j = k + 1; j <= Math.min(k + 3, tokens.length - 1); j++) {
      if (!/^\s+$/.test(text.slice(tokens[j - 1].end, tokens[j].start))) break
      if (!heads.has(tokens[j].w)) continue
      const next = tokens[j + 1]
      if (next && (next.w === 'of' || /^[A-Z]/.test(next.raw)) && /^\s+$/.test(text.slice(tokens[j].end, next.start))) break
      // a looks word describing the thing after it isn't a stand-in for a person: "the
      // beautiful game", "the blonde wig". carry on to that word: "the blonde actress" still counts
      if (!SP.genderOfWord(tokens[j].w, 'nouns') && next && /^\s+$/.test(text.slice(tokens[j].end, next.start)) && describes(tokens[k], next)) continue
      const phrase = tokens.slice(k + 1, j + 1)
      const g = SP.genderOfWord(tokens[j].w, 'nouns')
      // "the mum-of-two" is resolved like "she"; "the blonde" (no gender) goes to whoever was named last
      const p = g ? resolvePronoun(tokens[k].start, g) : lastPersonBefore(tokens[k].start)
      if (!p) break
      if (g) p.evidence.push({ start: tokens[j].start, end: tokens[j].end, word: tokens[j].raw, gender: g, kind: 'noun' })
      for (const t of phrase) {
        if (SP.genderOfWord(t.w, 'through')) p.through.push({ start: t.start, end: t.end, word: t.raw })
        if (SP.words.looks.includes(t.w)) p.looks.push({ start: t.start, end: t.end, word: t.raw })
      }
      break
    }
  }

  // 5. who speaks -------------------------------------------------------------
  const SPEECH = new Set(SP.words.speech)
  const REPORTED = new Set(SP.words.reported)
  const subjectPronoun = (t) => ['she', 'he'].includes(t.w)

  // who is the subject sitting right before/after this verb token?
  // little words that can sit between a name and its verb: "Eisenkot has said", "she had also told"
  const AUX = new Set(['has', 'have', 'had', 'also', 'later', 'then', 'previously', 'since', 'once', 'repeatedly', 'already', 'recently'])
  const NEXT_TO = new RegExp('^\\s*,?\\s*' + AUX_GAP + '$')                       // "Reeves said", "Reeves has said"
  const ASIDE = new RegExp('^\\s*,[^.;:!?“”"]{1,120},\\s*' + AUX_GAP + '$')         // "Dr Priya Shah, an economist at UCL, warned"

  // prefer: when this verb follows a quote and the subject is "she" or "he", the person
  // who spoke last usually said it, if the pronoun fits them.
  function personBefore(vi, prefer) {
    // "Reeves said", "Dr Priya Shah, an economist at UCL, warned", "she said", "she quickly said"
    let j = vi - 1
    if (j >= 0 && /ly$/.test(tokens[j].w)) j-- // "she quickly said"
    for (let n = 0; n < 3 && j >= 0 && AUX.has(tokens[j].w); n++) j-- // "she has said", "he had also told"
    if (j < 0) return null
    if (subjectPronoun(tokens[j]) && /^[\s\w]*$/.test(text.slice(tokens[j].end, tokens[vi].start))) {
      const g = SP.genderOfWord(tokens[j].w, 'pronouns')
      if (prefer) { const h = hint(prefer); if (!h || h === g) return { person: prefer, at: tokens[j] } }
      return { person: resolvePronoun(tokens[j].start, g), at: tokens[j] }
    }
    const verbStart = tokens[vi].start
    const near = mentions.filter((x) => x.end <= verbStart && x.end >= verbStart - 160).reverse()
    if (!near.length) return null
    // "Reeves said" / "Reeves has said" / "Dunn's agent, Mark Felton, said"
    if (NEXT_TO.test(text.slice(near[0].end, verbStart))) return { person: near[0].person, at: near[0] }
    // "Dr Priya Shah, an economist at UCL, warned". the aside can name someone else
    // ("Jenny Reich, who supports one of Netanyahu's allies, told me"), so look past
    // nearer names to the one the aside hangs off.
    for (const m of near) if (ASIDE.test(text.slice(m.end, verbStart))) return { person: m.person, at: m }
    // anything else in between ("Reeves's spokesman said") means it wasn't them
    return null
  }
  function personAfter(vi) {
    // "said Patel", "said Dr Shah", "told the BBC"? no: only names count after
    const v = tokens[vi]
    const m = mentions.find((x) => x.start >= v.end && x.start <= v.end + 30)
    if (!m) return null
    const gap = text.slice(v.end, m.start)
    if (/^\s*$/.test(gap) || /^\s*[A-Z][a-z]{0,9}\.?\s*$/.test(gap)) return { person: m.person, at: m }
    // "she told" handled by personBefore; "said she" also happens in older styles
    return null
  }
  const giveSpeech = (who, verb, kind) => {
    if (!who || !who.person) return null
    const at = who.at
    const start = Math.min(at.start, verb.start)
    const end = Math.max(at.end, verb.end)
    const span = { start, end, kind }
    who.person.speech.push(span)
    return who.person
  }

  // 5a. quotes. look right after the closing quote, then right before the opening one.
  let lastSpeaker = null, lastQuoteEnd = -1
  for (const q of quotes) {
    let speaker = null
    // after: ...," she told the BBC. / ..." said Patel. / ...," Reeves added.
    // the verb can come after a name and an aside, so look up to the end of the sentence:
    // ...," Jenny Reich, who supports one of Netanyahu's allies, told me.
    const ai = tokenAfter(tokens, q.end)
    // the last speaker counts for "he said" only if they spoke in this paragraph or the one before
    const recent = lastSpeaker && (text.slice(lastQuoteEnd, q.start).match(/\n\s*\n/g) || []).length <= 1 ? lastSpeaker : null
    for (let k = ai; k < Math.min(ai + 20, tokens.length); k++) {
      if (text.slice(q.end, tokens[k].start).includes('\n')) break // a new paragraph is someone else's
      if (/[.;!?“”"]/.test(text.slice(q.end, tokens[k].start).replace(/^[\s,.!?]*[”"]?/, ''))) break
      if (!SPEECH.has(tokens[k].w)) continue
      speaker = giveSpeech(personBefore(k, recent), tokens[k], 'quote') || giveSpeech(personAfter(k), tokens[k], 'quote')
      break
    }
    // before: Patel said: "..." / Jane Doe told reporters: "..."
    if (!speaker) {
      const bi = tokenAfter(tokens, q.start) - 1
      for (let k = bi; k >= Math.max(0, bi - 8); k--) {
        if (/[.;!?”"]/.test(text.slice(tokens[k].end, q.start).replace(/[:,]\s*[“"]?$/, ''))) break
        if (!SPEECH.has(tokens[k].w)) continue
        speaker = giveSpeech(personBefore(k), tokens[k], 'quote')
        break
      }
    }
    // no attribution at all? news style often runs a speaker's quotes on:
    //   "We are not going back," she told the BBC. "This is about trust."
    // so give it to the last speaker, if their quote was in this paragraph or
    // the one before, and nobody else has been named in between.
    if (!speaker && lastSpeaker) {
      const between = text.slice(lastQuoteEnd, q.start)
      const paragraphsApart = (between.match(/\n\s*\n/g) || []).length
      const someoneElse = mentions.some((m) => m.start >= lastQuoteEnd && m.start < q.start && m.person !== lastSpeaker)
      if (paragraphsApart <= 1 && !someoneElse) {
        speaker = lastSpeaker
        speaker.speech.push({ start: q.start, end: q.start + 1, kind: 'continued' })
      }
    }
    if (speaker) { lastSpeaker = speaker; lastQuoteEnd = q.end }
  }

  // 5b. reported speech, no quote marks: "Reeves said that...", "she warned",
  // "according to Tom Hughes". only the stronger verbs count here; "continued"
  // or "laughed" without a quote doesn't mean anyone was given words.
  for (let k = 0; k < tokens.length; k++) {
    const t = tokens[k]
    if (inQuote(t.start)) continue
    if (REPORTED.has(t.w)) {
      const who = personBefore(k)
      if (who && who.person) {
        giveSpeech(who, t, 'reported')
        // "Sam Okafor said they were worried": singular they. we don't then
        // guess sam's gender from the name; the text has told us not to.
        const nx = tokens[k + 1]
        if (nx && nx.w === 'they' && /^\s+$/.test(text.slice(t.end, nx.start))) who.person.evidence.push({ start: nx.start, end: nx.end, word: nx.raw, gender: 'neutral', kind: 'they' })
      }
      // ", said Patel" (only straight after a comma, so "Jane said Patel was wrong" doesn't count for Patel)
      else if (/,\s*$/.test(text.slice(Math.max(0, t.start - 3), t.start))) giveSpeech(personAfter(k), t, 'reported')
    }
    if (t.w === 'according' && tokens[k + 1] && tokens[k + 1].w === 'to') {
      const m = mentions.find((x) => x.start >= tokens[k + 1].end && x.start <= tokens[k + 1].end + 12)
      if (m) m.person.speech.push({ start: t.start, end: m.end, kind: 'reported' })
    }
  }

  // 6. how they're introduced -------------------------------------------------
  // only the first two mentions count as the introduction.
  for (const p of people) {
    const intro = mentions.filter((m) => m.person === p).slice(0, 2)
    for (const m of intro) {
      // through someone else: "his wife, Jane" / "Jane, the mother of..." / "mum-of-two Jane"
      for (const t of nounsAttachedTo(m)) {
        if (SP.genderOfWord(t.raw, 'through')) p.through.push({ start: t.start, end: t.end, word: t.raw })
      }
      // "Jane, wife of" / "the wife of" in the aside is covered above. also catch "X's wife, Jane"
      // by its looks: up to four words before the name in the same clause, or in the aside
      const i = tokenAfter(tokens, m.start) - 1
      for (let k = i; k >= Math.max(0, i - 3); k--) {
        if (/[,;:.!?“”"]/.test(text.slice(tokens[k].end, k === i ? m.start : tokens[k + 1].start))) break
        if (SP.words.looks.includes(tokens[k].w)) p.looks.push({ start: tokens[k].start, end: tokens[k].end, word: tokens[k].raw })
      }
      for (const t of aside(m)) if (SP.words.looks.includes(t.w)) p.looks.push({ start: t.start, end: t.end, word: t.raw })
    }
  }

  return {
    reader: 'rules',
    people: people.map((p) => ({ name: p.name, first: p.first, last: p.last, mentions: p.mentions, evidence: p.evidence, speech: p.speech, through: p.through, looks: p.looks })),
  }
}

// ---------------------------------------------------------------------------
// guessing from a first name. only ever used when the text doesn't say.
// the bigger lists (data/names.js and data/names-gfdl.js, built by
// tools/build_names.py) win; compromise's own small list is the backup.
// returns 'woman', 'man' or null
// ---------------------------------------------------------------------------
SP.guessFromName = function (first, nlp) {
  if (!first) return null
  const f = first.toLowerCase()
  if (SP.words.neutralNames.includes(f)) return null // sam, alex, max...: short for both a man's and a woman's name
  if ((SP.words.crossNames || []).includes(f)) return null // andrea, simone: a woman in the us, a man in italy
  // two lists: the us data (data/names.js) and nam_dict (data/names-gfdl.js).
  // names either list calls ambiguous are never guessed, and that check comes first.
  const source = SP.nameSource(f)
  if (source === 'ambiguous') return null // jordan, taylor, casey: we don't guess
  if (source) return source.gender
  if (!nlp) return null
  const d = nlp(first)
  const w = d.has('#FemaleName'), m = d.has('#MaleName')
  if (w && !m) return 'woman'
  if (m && !w) return 'man'
  return null
}

// which list knows this first name, and how sure it is. the hover note uses it.
// returns 'ambiguous', null (no list knows it), or { gender, list }, where list is
//   'us'      at least 95% one way in the us birth records
//   'agreed'  90-95% one way in the us records, and the world list agrees (mikel)
//   'world'   not in the us records; the world list (nam_dict) gives it one way
SP.nameSource = function (first) {
  if (!first) return null
  const f = first.toLowerCase()
  if (!SP._nameLists) {
    const us = globalThis.SP_NAMES || {}, world = globalThis.SP_NAMES_GFDL || {}
    const set = (list) => new Set(list || [])
    const agreed = world.agreed || {}
    SP._nameLists = {
      agreedWoman: set(agreed.woman), agreedMan: set(agreed.man),
      ambiguous: new Set([...(us.ambiguous || []), ...(world.ambiguous || [])]),
      usWoman: set(us.woman), usMan: set(us.man), worldWoman: set(world.woman), worldMan: set(world.man),
    }
  }
  const s = SP._nameLists
  // agreed first: these are on the us list's ambiguous list, and both lists together settle them
  if (s.agreedWoman.has(f)) return { gender: 'woman', list: 'agreed' }
  if (s.agreedMan.has(f)) return { gender: 'man', list: 'agreed' }
  if (s.ambiguous.has(f)) return 'ambiguous'
  if (s.usWoman.has(f)) return { gender: 'woman', list: 'us' }
  if (s.usMan.has(f)) return { gender: 'man', list: 'us' }
  if (s.worldWoman.has(f)) return { gender: 'woman', list: 'world' }
  if (s.worldMan.has(f)) return { gender: 'man', list: 'world' }
  return null
}

if (typeof module !== 'undefined') module.exports = SP
