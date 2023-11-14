// the author. not a source, so not a speaking part, but still counted:
// who writes is part of the pattern.
//
// what happens to an article's author:
//
//   1. find.js hands over the bits of the page that belong to the author
//      (the byline, a "written by" box) and any names in the page's metadata.
//   2. findBios (below) also spots an "about the author" blurb written as an
//      ordinary paragraph: "joshua carroll is a writer and journalist."
//   3. all of that is set aside (maskRegions) before the reader sees the article,
//      so the author can't turn into a "silent man" in the speaking parts.
//   4. readAuthors works out who the author is and their gender, in the same
//      order of trust as everyone else: the text, then the first name, then unknown.
//
// positions are always positions in the article text, so boxes can be drawn.
// this file is wrapped in a function so its little helpers don't clash with
// the other scripts that run in the same page.

;(function () {
  const SP = globalThis.SP = globalThis.SP || {}

  // a capitalised word, and a name made of two to four of them ("joshua carroll",
  // "ana maria de la cruz"). \p{Lu} / \p{L} mean "any capital / any letter, in any language".
  const WORD = String.raw`\p{Lu}[\p{L}'’.-]*`
  const PARTICLE = 'de|del|della|der|van|von|bin|bint|al|el|la|le|du|da|dos|di|ibn|ben'
  const NAME = WORD + String.raw`(?:\s+(?:(?:` + PARTICLE + String.raw`)\s+)?` + WORD + String.raw`){1,3}`

  // words that mean "this isn't a person": agencies, desks, labels
  const NOT_A_PERSON = new Set(['the', 'staff', 'agency', 'reporter', 'reporters', 'editor', 'editors', 'team', 'desk', 'newsroom', 'wire', 'service', 'services', 'press', 'associated', 'reuters', 'bloomberg', 'afp', 'news', 'times', 'post', 'guardian', 'magazine', 'media', 'online', 'opinion', 'analysis', 'correspondent', 'contributors', 'guest', 'editorial', 'admin', 'author', 'authors', 'digital', 'network'])

  // words that follow a name in a byline but aren't part of it:
  // "joshua carroll updated december 10"
  const TRAILING = new Set(['updated', 'published', 'posted', 'edited', 'senior', 'staff', 'writer', 'reporter', 'editor', 'correspondent', 'minutes', 'min', 'read', 'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december', 'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'])

  // words that can't start a person's name in a byline. months are left out
  // on purpose: may, june and april are real first names.
  const NOT_FIRST = new Set(['updated', 'published', 'posted', 'edited', 'senior', 'staff', 'minutes', 'min', 'read', 'by', 'written'])

  // job words that make a paragraph look like an author blurb
  const ROLE = /\b(writer|journalist|reporter|editor|correspondent|columnist|author|critic|contributor|broadcaster|commentator|photographer|historian|novelist|essayist|blogger)\b/i

  const BIO = new RegExp('^(?:[Aa]bout the authors?\\s*[:\\-–—]?\\s*)?(' + NAME + ')\\s+(?:is|was|has been|works|writes|covers|reports|joined|edits)\\b', 'u')

  // tidy a name from a byline or metadata, or return null if it isn't a person
  function cleanName(raw) {
    if (!raw) return null
    let words = String(raw).replace(/[.,;:\-–—|]+$/, '').trim().split(/\s+/)
    // cut off date words and job titles that trail after the name
    for (let i = 2; i < words.length; i++) {
      if (TRAILING.has(words[i].toLowerCase().replace(/[.,]$/, ''))) { words = words.slice(0, i); break }
    }
    if (words.length < 2 || words.length > 4) return null
    if (NOT_FIRST.has(words[0].toLowerCase())) return null // "By Joshua Carroll" is a byline, "Updated December" is a date label
    for (const w of words) {
      if (!/^[\p{L}][\p{L}'’.-]*$/u.test(w)) return null
      if (NOT_A_PERSON.has(w.toLowerCase())) return null
    }
    return words.join(' ')
  }

  // "by joshua carroll and jane doe" -> ["joshua carroll", "jane doe"]
  function namesAfterBy(s) {
    const m = /\bby\s+/i.exec(s)
    if (!m) return []
    const tail = s.slice(m.index + m[0].length, m.index + m[0].length + 160)
    const out = []
    const start = new RegExp('^(' + NAME + ')', 'u')
    for (const piece of tail.split(/\s*(?:,|&|\band\b|\||·|•)\s*/i)) {
      const mm = start.exec(piece.trim())
      if (!mm) break
      const name = cleanName(mm[1])
      if (name) out.push(name)
    }
    return out
  }

  // every author name we can find. regions are spans of the text known to be
  // author material; hints are names from the page's metadata.
  SP.authorNames = function (text, regions, hints) {
    const found = new Map()
    const add = (n) => {
      const name = cleanName(n)
      if (name && !found.has(name.toLowerCase())) found.set(name.toLowerCase(), name)
    }
    const whole = new RegExp('^(' + NAME + ')$', 'u')
    for (const r of regions || []) {
      const s = text.slice(r.start, r.end).trim()
      for (const n of namesAfterBy(s)) add(n)
      const bio = BIO.exec(s)
      if (bio) add(bio[1])
      const w = whole.exec(s.replace(/^(?:written\s+)?by\s+/i, '')) // a region that is only a name, with or without "by"
      if (w) add(w[1])
    }
    for (const h of hints || []) {
      for (const piece of String(typeof h === 'string' ? h : h.name).split(/\s*(?:,|&|\band\b|;|\|)\s*/i)) add(piece)
    }
    return [...found.values()]
  }

  // an "about the author" blurb written as an ordinary paragraph.
  // narrow on purpose: "x is a journalist" in the middle of an article is
  // usually a source being introduced, and must not be swallowed. so the line
  // has to start with a name + "is ...", have a job word in it, and also be one of:
  //   - right after an "about the author" heading, or start with those words
  //   - about someone we already know is an author (byline or metadata)
  //   - one of the last two lines of the article
  SP.findBios = function (text, knownNames) {
    const known = new Set((knownNames || []).map((n) => n.toLowerCase()))
    const lines = [...text.matchAll(/[^\n]+/g)].map((m) => ({ text: m[0], start: m.index, end: m.index + m[0].length }))
    const out = []
    lines.forEach((line, i) => {
      if (line.text.length > 700) return
      const m = BIO.exec(line.text.trim())
      if (!m || !ROLE.test(line.text)) return
      const name = cleanName(m[1])
      if (!name) return
      const prev = lines[i - 1]
      const afterHeading = prev && /^about the authors?\s*:?\s*$/i.test(prev.text.trim())
      const saysSo = /^about the authors?\b/i.test(line.text.trim())
      const lastLines = i >= lines.length - 2 && line.text.length <= 400
      if (afterHeading || saysSo || known.has(name.toLowerCase()) || lastLines) {
        if (afterHeading) out.push({ start: prev.start, end: prev.end, kinds: ['bio'] })
        out.push({ start: line.start, end: line.end, kinds: ['bio'] })
      }
    })
    return out
  }

  // overlapping spans become one
  SP.mergeRegions = function (regions) {
    // each span remembers where it came from: 'page' (the byline / author box in the html) or 'bio' (a blurb spotted in the text)
    const sorted = regions.filter((r) => r && r.end > r.start).map((r) => ({ start: r.start, end: r.end, kinds: r.kinds || ['page'] })).sort((a, b) => a.start - b.start)
    const out = []
    for (const r of sorted) {
      const last = out[out.length - 1]
      if (last && r.start <= last.end) { last.end = Math.max(last.end, r.end); last.kinds = [...new Set([...last.kinds, ...r.kinds])] }
      else out.push(r)
    }
    return out
  }

  // blank out the author's bits. same length, so every position still lines up.
  SP.maskRegions = function (text, regions) {
    let out = text
    for (const r of regions) out = out.slice(0, r.start) + out.slice(r.start, r.end).replace(/[^\n]/g, ' ') + out.slice(r.end)
    return out
  }

  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

  // work out who the authors are and their gender.
  // returns [{ name, first, last, gender, how, mentions, evidence, source }]
  // in the same shape as the people the verifier makes, so they can be drawn the same way.
  SP.readAuthors = function (text, regions, hints, nlp) {
    const names = SP.authorNames(text, regions, hints)
    const inRegion = (pos) => regions.find((r) => pos >= r.start && pos < r.end)

    const authors = names.map((name) => {
      const mentions = []
      const re = new RegExp(escapeRe(name).replace(/\s+/g, '\\s+'), 'giu')
      for (const m of text.matchAll(re)) {
        const r = inRegion(m.index)
        if (r && m.index + m[0].length <= r.end) mentions.push({ start: m.index, end: m.index + m[0].length })
      }
      const parts = name.split(/\s+/).filter((w) => !/^(jr|sr)\.?$/i.test(w))
      // where did we learn this person is an author?
      //   jsonld / meta / rel / link: the page's own tags (hints). page: a byline or author box. bio: a blurb found in the text.
      const signals = []
      const key = name.toLowerCase()
      for (const h of hints || []) {
        const hint = typeof h === 'string' ? { name: h, source: 'meta' } : h
        if (String(hint.name).toLowerCase().split(/\s*(?:,|&|\band\b|;|\|)\s*/i).includes(key) && !signals.includes(hint.source)) signals.push(hint.source)
      }
      for (const m of mentions) for (const kind of inRegion(m.start).kinds || ['page']) if (!signals.includes(kind)) signals.push(kind)
      // high: the page's tags AND the words on screen agree. medium: one of them, from the page's own markup. low: only a blurb in the text.
      const tagged = signals.some((s) => ['jsonld', 'meta', 'rel', 'link'].includes(s))
      const onScreen = signals.includes('page')
      const confidence = tagged && mentions.length ? 'high' : tagged || onScreen ? 'medium' : 'low'
      return { name, first: parts[0], last: parts[parts.length - 1], gender: 'unknown', how: 'none', mentions, evidence: [], source: mentions.length ? 'page' : 'metadata', signals, confidence }
    })

    for (const a of authors) {
      const strong = [], pronouns = [], they = []
      const seen = new Set()
      for (const m of a.mentions) {
        const r = inRegion(m.start)
        if (seen.has(r)) continue
        seen.add(r)

        // a title right before the name: "ms jane doe"
        const before = text.slice(r.start, m.start).match(/(\p{L}+)\.?\s*$/u)
        if (before) {
          const g = SP.genderOfWord(before[1], 'honorifics')
          if (g) {
            const start = r.start + before.index
            strong.push({ start, end: start + before[1].length, word: before[1], gender: g, kind: 'honorific' })
          }
        }

        // pronouns after the name, in the same blurb. if the blurb names two
        // authors, "she" could be either, so we don't use it.
        const others = authors.filter((o) => o !== a && o.mentions.some((x) => inRegion(x.start) === r))
        if (others.length) continue
        const tail = text.slice(m.end, r.end)
        for (const w of tail.matchAll(/\p{L}+(?:['’]\p{L}+)?/gu)) {
          const span = { start: m.end + w.index, end: m.end + w.index + w[0].length, word: w[0] }
          const g = SP.genderOfWord(w[0], 'pronouns')
          if (g) pronouns.push({ ...span, gender: g, kind: 'pronoun' })
          else if (/^(they|them|their|theirs|themself|themselves)$/i.test(w[0])) they.push({ ...span, gender: 'neutral', kind: 'they' })
        }
      }

      // same rules as the verifier: a title wins, pronouns have to agree two to one
      const tally = (list) => ({ woman: list.filter((e) => e.gender === 'woman').length, man: list.filter((e) => e.gender === 'man').length })
      const s = tally(strong), p = tally(pronouns)
      if (s.woman || s.man) { a.gender = s.woman >= s.man ? 'woman' : 'man'; a.how = 'text' }
      else if (p.woman > 0 && p.woman >= 2 * p.man) { a.gender = 'woman'; a.how = 'text' }
      else if (p.man > 0 && p.man >= 2 * p.woman) { a.gender = 'man'; a.how = 'text' }

      if (a.how === 'text') a.evidence = [...strong, ...pronouns].filter((e) => e.gender === a.gender)
      else if (they.length) a.evidence = they // the blurb says "they": leave ungendered and box the "they"
      else {
        const guess = SP.guessFromName(a.first, nlp)
        if (guess) { a.gender = guess; a.how = 'name' }
      }
    }
    return authors
  }

  if (typeof module !== 'undefined') module.exports = SP
})()
