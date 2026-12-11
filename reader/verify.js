// the verifier. this is where the method lives.
//
// both readers (the ai and the rules) hand over a list of people with
// positions in the text. this file checks every claim against the actual
// words on the page, throws away anything that doesn't hold up, and then
// decides each person's gender in the same order for everyone:
//
//   1. the text says so (a title or a noun attached to them, or pronouns)  -> solid box
//   2. the text doesn't say, but their first name suggests it              -> dotted box
//   3. no idea                                                             -> dashed box

globalThis.SP = globalThis.SP || {}

SP.verify = function (reading, text, nlp) {
  const len = text.length
  const slice = (s) => text.slice(s.start, s.end)
  const inBounds = (s) => s && Number.isInteger(s.start) && Number.isInteger(s.end) && s.start >= 0 && s.end <= len && s.start < s.end
  const same = (a, b) => a.toLowerCase().replace(/\s+/g, ' ').replace(/[’']s$/, '') === b.toLowerCase().replace(/\s+/g, ' ').replace(/[’']s$/, '')
  const dropped = [...(reading.unfound || [])] // kept so test mode can show what got thrown out and why

  const people = []
  for (const p of reading.people || []) {
    // a person has to actually be on the page
    const mentions = (p.mentions || []).filter((m) => inBounds(m) && p.last && slice(m).includes(p.last))
    if (!mentions.length) { dropped.push({ name: p.name, why: 'not found on the page' }); continue }

    // gender evidence: must be on the page, must be a word from our lists,
    // and the list must agree with the gender claimed for it
    const evidence = (p.evidence || []).filter((e) => {
      const ok = inBounds(e) && same(slice(e), e.word) && (e.kind === 'they' ? /^(they|them|their|themselves)$/i.test(e.word) : SP.genderOfEvidence(e.word) === e.gender)
      if (!ok) dropped.push({ name: p.name, why: `evidence "${e.word}" didn't check out` })
      return ok
    })

    // singular they, checked here so both readers follow the same rule:
    // "Sam Okafor ... said they were worried" -> the text has said "they".
    for (const s of p.speech || []) {
      if (!inBounds(s)) continue
      const m = text.slice(s.end, s.end + 12).match(/^(\s+(?:that\s+)?)(they)\b/i)
      if (m) evidence.push({ start: s.end + m[1].length, end: s.end + m[1].length + 4, word: m[2], gender: 'neutral', kind: 'they' })
    }

    // words next to the name that say they're not a woman or a man ("non-binary actor sam smith")
    const identity = []
    for (const m of mentions.slice(0, 3)) {
      const from = Math.max(0, m.start - 40), to = Math.min(len, m.end + 120)
      const re = new RegExp('(?<![\\w-])(' + SP.words.identity.map((w) => w.replace(/[-/]/g, '\\$&')).join('|') + ')(?![\\w-])', 'gi')
      let hit
      while ((hit = re.exec(text.slice(from, to)))) identity.push({ start: from + hit.index, end: from + hit.index + hit[0].length, word: hit[0], gender: 'neutral', kind: 'they' })
    }

    // decide gender. the name to guess from is the first name, or the only name an
    // article gives ("Gabriel"), unless that name is also a place or a club
    const guessName = SP.nameToGuess(p, nlp)
    let gender = 'unknown', how = 'none', kept = [], theyIgnored = 0
    const they = evidence.filter((e) => e.kind === 'they')
    const strong = evidence.filter((e) => e.kind === 'honorific' || e.kind === 'noun')
    const pronouns = evidence.filter((e) => e.kind === 'pronoun')
    const tally = (list) => ({ woman: list.filter((e) => e.gender === 'woman').length, man: list.filter((e) => e.gender === 'man').length })
    const s = tally(strong), pr = tally(pronouns)
    if (s.woman || s.man) {
      // a title or noun wins. if they disagree, the majority wins.
      gender = s.woman >= s.man ? 'woman' : 'man'
      how = 'text'
    } else if (pr.woman >= 2 * pr.man && pr.woman > 0) {
      // pronouns have to agree at least two to one, or we don't trust them
      gender = 'woman'; how = 'text'
    } else if (pr.man >= 2 * pr.woman && pr.man > 0) {
      gender = 'man'; how = 'text'
    }
    // a known public figure (data/people.js), when the article doesn't say. it comes after
    // words like "non-binary" in the article, and before "they" and a first-name guess:
    // an article calling taylor swift "they" still counts her as a woman, and someone the
    // list knows is non-binary stays ungendered.
    // a surname looked up on its own ("Putin") is only a guess about who the article means,
    // so it comes last, after "they" and the name lists, and is drawn like a name guess
    const known = how === 'text' || identity.length ? null : SP.knownPerson(p)
    const bySurname = known && known.bySurname ? known : null
    let lookedUpAs = null
    if (how === 'text') {
      kept = evidence.filter((e) => e.gender === gender)
    } else if (known && !bySurname) {
      if (known.gender !== 'nonbinary') gender = known.gender
      how = 'known'
    } else if (identity.length || (they.length && !SP.guessFromName(guessName, nlp))) {
      // the text says they're not a woman or a man ("non-binary"), or calls them "they" and
      // their name doesn't tell us either way: leave them ungendered, and box the words that show why
      kept = [...identity, ...they]
    } else {
      // a "they" straight after "said" is often a group ("Hughes said they would appeal"),
      // so on its own it doesn't override a name that tells us. the name decides, and we remember
      // the "they" so the hover note can say so.
      const guess = SP.guessFromName(guessName, nlp)
      if (guess) { gender = guess; how = 'name'; theyIgnored = new Set(they.map((e) => e.start)).size }
      else if (bySurname && bySurname.gender !== 'nonbinary') { gender = bySurname.gender; how = 'name'; lookedUpAs = { label: bySurname.label, description: bySurname.description, why: bySurname.why, field: bySurname.field } }
    }

    // speech: has to be on the page and contain a speech verb (or "according to",
    // or be a quote that runs on from the same speaker's last one)
    const verbs = new Set(SP.words.speech)
    const speech = (p.speech || []).filter((s) => {
      if (!inBounds(s)) return false
      if (s.kind === 'continued') return /[“"]/.test(slice(s))
      const words = SP.tokenize(slice(s)).map((t) => t.w)
      const ok = words.some((w) => verbs.has(w)) || /according to/i.test(slice(s))
      if (!ok) dropped.push({ name: p.name, why: `speech "${slice(s)}" has no speech verb` })
      return ok
    })

    // framing: has to be on the page and be a word from the lists.
    // "his wife" can't be the introduction of someone the text calls a man.
    const through = (p.through || []).filter((f) => {
      if (!inBounds(f) || !same(slice(f), f.word)) return false
      const g = SP.genderOfWord(f.word, 'through')
      return g && (gender === 'unknown' || g === gender || f.word.toLowerCase() === 'partner')
    })
    const looks = (p.looks || []).filter((f) => inBounds(f) && same(slice(f), f.word) && SP.words.looks.includes(f.word.toLowerCase()))

    // someone only the ai found has to be on the page as one name: "Eduardo" and "Madrid"
    // each being somewhere in the article doesn't make an "Eduardo Madrid". up to two middle names
    // are fine, but they have to be names too: not a possessive ("Eduardo Camavinga's Madrid side")
    // and not a lowercase word. a particle ("de", "van") can sit in a name.
    const MID = "(?:[\\p{Lu}][\\p{L}.\\-]*|de|del|della|der|van|von|bin|bint|al|el|la|le|du|da|dos|di|ibn|ben)"
    if (p.fromAi && p.first && !new RegExp('(^|[^\\p{L}])' + escRe(p.first) + '(?:[ \\t]+' + MID + '){0,2}?[ \\t]+' + escRe(p.last) + '($|[^\\p{L}])', 'u').test(text)) { dropped.push({ name: p.name, why: 'only the ai found them, and that name isn\'t on the page' }); continue }
    // a name that could be a team, a place or an organisation has to look like a person (see looksLikePerson below)
    if (!looksLikePerson(p, evidence, nlp)) { dropped.push({ name: p.name, why: p.fromAi ? 'only the ai found them, and nothing in the article shows they\'re a person' : 'one name that\'s also a place or a club, and nothing in the article shows they\'re a person' }); continue }

    people.push({ name: p.name, first: p.first, last: p.last, guessedFrom: how === 'name' && !lookedUpAs ? guessName : null, lookedUpAs, gender, how, mentions, evidence: dedupe(kept), speech: dedupe(speech), speaks: speech.length > 0, through: dedupe(through), looks: dedupe(looks), quotes: [], words: 0, theyIgnored })
  }

  // give each quote to whoever's speech sits right next to it, and count the
  // words. "who got the words" is a nice second measure next to "who spoke".
  for (const q of SP.quotes(text)) {
    let best = null, bestGap = Infinity
    for (const p of people) {
      for (const s of p.speech) {
        let gap = Infinity
        if (s.start >= q.end) gap = s.start - q.end          // "...," she said
        else if (s.end <= q.start) gap = q.start - s.end     // she said: "..."
        else if (s.start >= q.start && s.start <= q.start + 1) gap = 0 // run-on quote
        // the quote and the speech have to be in the same sentence and paragraph
        const between = s.start >= q.end ? text.slice(q.end, s.start) : s.end <= q.start ? text.slice(s.end, q.start) : ''
        if (/\n|[.!?]\s/.test(between)) continue
        if (gap < bestGap) { best = p; bestGap = gap }
      }
    }
    if (best && bestGap <= 120) {
      best.quotes.push({ start: q.start, end: q.end })
      best.words += SP.tokenize(text.slice(q.start, q.end)).length
    }
  }

  return { reader: reading.reader, people, dropped }
}

// teams, places and competitions can look like people: "Arsenal", "Real Madrid",
// "Premier League", "Chelsea". so some names only count when the article genders them
// somewhere ("she", "Mr", "his"). a speaking part isn't enough, because clubs and
// companies "say" things too.
//   - found by the rules: a one-word name that's also a place or a club ("Chelsea", "Madrid"),
//     or a name where every word is a place ("Aston Villa", "Manchester United")
//   - found only by the ai, which makes this mistake more: any one-word name, or one that
//     ends in a place or an organisation, or has a word like "league" or "cup" in it
// names that are also places are fine with a surname: "India Hicks", "Chelsea Clinton".
function looksLikePerson(p, evidence, nlp) {
  const name = String(p.name || p.last || '').trim()
  const words = name.split(/\s+/).filter(Boolean)
  // a company that starts with a first name ("Apple Music", "Meta Platforms") is never a person. "Apple Martin" is.
  if (words.length > 1 && SP.words.brands.includes(words[0].toLowerCase()) && words.slice(1).some((w) => SP.words.brandWords.includes(w.toLowerCase()) || isEverydayWord(w, nlp))) return false
  // a football club ("Real Madrid") is never a person, even if a "his" lands near it. it only
  // gets through if it starts with a first name and doesn't end in the club ("Jordan Everton").
  if (words.some((w) => SP.words.clubs.includes(w.toLowerCase())) && !(words.length > 1 && !SP.words.clubs.includes(words[words.length - 1].toLowerCase()) && !SP.words.clubs.includes(words[0].toLowerCase()) && !SP.words.alsoPlaces.includes(words[0].toLowerCase()) && SP.guessFromName(words[0], nlp))) return false
  if (evidence.some((e) => e.gender === 'woman' || e.gender === 'man')) return true
  const PLACE = '(#Place|#Organization)' // the language library's tags for places, and for teams and companies
  const terms = nlp ? nlp(name).terms() : null
  // the library tags names like "Helen Marsh" as places too, so a name that starts with a
  // first name is never taken for a place (unless that first name is "Chelsea", "India"...)
  const startsWithName = words.length > 1 && !SP.words.alsoPlaces.includes(words[0].toLowerCase()) && !!(SP.guessFromName(words[0], nlp) || (nlp && nlp(words[0]).has('#FirstName')))
  const placeLike = words.length === 1
    ? SP.words.alsoPlaces.includes(name.toLowerCase()) || !!(terms && terms.has(PLACE))
    : !startsWithName && !!(terms && terms.last().has(PLACE))
  // found by the rules: "Aston Villa said" reads like a person, so a name where every word is a place is out too
  if (!p.fromAi && placeLike && (words.length === 1 || terms.filter((t) => t.has(PLACE)).length === terms.length)) return false
  // and a name made of everyday english words, with no first name in front: "Middle East Eye noted",
  // "Human Rights Watch said". the rules take any capitalised words before "said" or "noted" for a
  // person, so newspapers, charities and the like got in. a real person with an unknown first name
  // ("Zorbek Tallis") has no dictionary words in their name, and anyone the article calls he or she
  // was already let through above.
  // a first name any list knows (unisex ones too: "Robin Vale") or someone on the known people list is fine
  const firstName = (w) => !!(SP.nameSource(w) || SP.words.neutralNames.includes(w.toLowerCase()) || (SP.words.crossNames || []).includes(w.toLowerCase()) || (nlp && nlp(w).has('#FirstName')))
  if (words.length > 1 && !firstName(words[0]) && !SP.knownPerson(p) && words.some((w) => isEverydayWord(w, nlp))) return false
  if (!p.fromAi) return true
  if (words.length < 2) return false
  if (words.some((w) => SP.words.notNames.includes(w.toLowerCase()))) return false
  return !placeLike
}

// an ordinary english word ("eye", "east", "watch"), going by the language library's own dictionary.
// words it only guesses at (most surnames: "tallis", "haddad") aren't in it, and nor are names.
function isEverydayWord(w, nlp) {
  const lex = nlp && nlp.world && nlp.world().model.one.lexicon
  if (!lex) return false
  const tag = lex[w.toLowerCase().replace(/[’']s$/, '')]
  if (!tag) return false
  const tags = [].concat(tag)
  return !tags.some((t) => /Name|Person|Place|Country|City|Region|Honorific/.test(t))
}

// a surname on its own ("Kane"), looked up on wikidata, comes back as the best-known people
// who have it, with what each one does. this picks which one the article means, or nobody:
//   1. what they do fits the article, and it doesn't fit anyone else on the list: "Kane" in
//      a match report is harry kane the footballer, not carol kane the actress. it needs 3 or
//      more different words from that field in the article (goal, striker, league...), and
//      three times as many as anyone else. only people on 30+ wikipedias are considered.
//   2. otherwise the best known, if they're far better known than the next: on at least 30
//      wikipedias, and on three times as many as the next person ("Putin": 317 against 13).
//   3. otherwise nobody. "Clinton" in a politics article could be bill or hillary.
// this picks a person, and their gender comes from their own record. the topic never decides
// a gender. returns { gender, label, description, why: 'context' | 'fame', field } or null.
SP.pickSurname = function (candidates, text) {
  const list = (candidates || []).filter(Boolean)
  if (!list.length) return null
  const lower = String(text || '').toLowerCase()
  const inArticle = (w) => new RegExp('(^|[^a-z])' + w.replace(/[-]/g, '\\-') + '([^a-z]|$)').test(lower)
  const fieldsOf = (desc) => SP.words.fields.filter((f) => f.in.some((k) => new RegExp('\\b' + k + '\\b', 'i').test(desc || '')))
  const scored = list.filter((c) => c.links >= 30).map((c) => {
    let n = 0, field = null
    for (const f of fieldsOf(c.description)) { const hits = f.words.filter(inArticle).length; if (hits > n) { n = hits; field = f.field } }
    return { c, n, field }
  }).sort((a, b) => b.n - a.n)
  const [a, b] = scored
  if (a && a.c.gender && a.n >= 3 && (!b || a.n >= 3 * b.n)) return { gender: a.c.gender, label: a.c.label, description: a.c.description, why: 'context', field: a.field }
  const [top, next] = list
  if (top.gender && top.links >= 30 && (!next || top.links >= 3 * next.links)) return { gender: top.gender, label: top.label, description: top.description, why: 'fame' }
  return null
}

// the name a gender can be guessed from: the first name, or, when the article only ever
// gives one name ("Gabriel", "Rodrygo"), that one. but a single name that's also a place
// or a club ("Chelsea", "India", "Madrid") isn't guessed from: on its own it's as likely
// to be the club or the country. returns the name, or null.
SP.nameToGuess = function (p, nlp) {
  if (p.first) return p.first
  const only = String(p.name || p.last || '').trim()
  if (!only || /\s/.test(only)) return null
  if (SP.words.alsoPlaces.includes(only.toLowerCase())) return null
  if (nlp && nlp(only).has('(#Place|#Organization)')) return null
  return only
}

function escRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }

function dedupe(spans) {
  const seen = new Set()
  return spans.filter((s) => { const k = s.start + ':' + s.end; if (seen.has(k)) return false; seen.add(k); return true })
}


// both readers together. the rules read the whole article every time; the ai, when this
// computer has it, fills in what the rules missed:
//   - people the rules didn't find at all come in whole, as the ai read them
//   - someone the rules found silent can be given speech the ai found
//   - someone the rules found no gender words for can be given the ai's
// everything still goes through SP.verify afterwards, so the ai only ever suggests.
SP.mergeReadings = function (rules, ai) {
  if (!ai || !(ai.people || []).length) return rules
  const key = (p) => (p.last || '').toLowerCase()
  const fits = (a, b) => key(a) === key(b) && (!a.first || !b.first || a.first.toLowerCase() === b.first.toLowerCase())
  const overlaps = (list, s) => list.some((x) => s.start < x.end && s.end > x.start)
  const people = rules.people.map((p) => ({ ...p, mentions: [...p.mentions], evidence: [...p.evidence], speech: [...p.speech] }))
  for (const a of ai.people) {
    const r = people.find((p) => fits(p, a))
    if (!r) { people.push({ ...a, fromAi: true }); continue } // checked harder in SP.verify
    for (const m of a.mentions || []) if (!overlaps(r.mentions, m)) r.mentions.push(m)
    if (!r.speech.length) r.speech.push(...(a.speech || []))
    if (!r.evidence.length) r.evidence.push(...(a.evidence || []))
  }
  return { reader: 'ai + rules', people, unfound: [...(rules.unfound || []), ...(ai.unfound || [])] }
}

// is this a known public figure? matched on the full name as the article gives it,
// or first + last name. returns { gender, source } or null.
// the hand-checked list (data/people.js) comes first, then this scan's wikidata answers
// (SP.lookedUp, filled in by page/main.js when the lookup is turned on).
SP.knownPerson = function (p) {
  if (!p) return null
  const keys = [p.name, p.first && p.last ? p.first + ' ' + p.last : null].filter(Boolean).map((k) => k.toLowerCase())
  for (const list of [globalThis.SP_PEOPLE, SP.lookedUp]) {
    if (!list) continue
    for (const k of keys) if (list[k]) return list[k]
  }
  return null
}

if (typeof module !== 'undefined') module.exports = SP
