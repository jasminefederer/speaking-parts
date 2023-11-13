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

    // decide gender
    let gender = 'unknown', how = 'none', kept = []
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
    if (how === 'text') {
      kept = evidence.filter((e) => e.gender === gender)
    } else if (they.length) {
      // the text calls them "they": leave them ungendered, and box the "they" to show why
      kept = they
    } else {
      const guess = SP.guessFromName(p.first, nlp)
      if (guess) { gender = guess; how = 'name' }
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

    people.push({ name: p.name, first: p.first, last: p.last, gender, how, mentions, evidence: dedupe(kept), speech: dedupe(speech), speaks: speech.length > 0, through: dedupe(through), looks: dedupe(looks), quotes: [], words: 0 })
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

function dedupe(spans) {
  const seen = new Set()
  return spans.filter((s) => { const k = s.start + ':' + s.end; if (seen.has(k)) return false; seen.add(k); return true })
}

if (typeof module !== 'undefined') module.exports = SP
