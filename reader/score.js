// the speaking parts test. takes the verified people and puts the article on a rung.
// (it's after the bechdel test, but it isn't the bechdel test: it counts who
// gets quoted, not who talks to whom. so it has its own name.)
//
//   1  no women named
//   2  women named, but no speaking parts
//   3  a woman speaks, but through someone else (or her looks)
//   4  one woman with a speaking part
//   5  two women with speaking parts  <- pass
//
// if fewer than two people speak, it isn't tested: we still say which rung
// it reached, but it doesn't pass or fail. its speaking parts still go in the total.
//
// the author is counted separately (counts.authors) and never changes the rung.

globalThis.SP = globalThis.SP || {}

SP.RUNGS = {
  1: 'no women named',
  2: 'women named, but no speaking parts',
  3: 'a woman speaks, but through someone else',
  4: 'one woman with a speaking part',
  5: 'two women with speaking parts',
}

// the headline, shared by the popup and the corner box. the verb is in caps so
// "FAILS" reads as the article failing, not the extension.
// takes anything with .scored and .pass (a score, or a saved ledger entry).
SP.verdict = function (s) {
  if (!s.scored) return 'NOT TESTED: fewer than two people speak'
  return SP.verdictWord(s) + ' the speaking parts test'
}

// just the one word, for the small view: PASSES, FAILS or NOT TESTED
SP.verdictWord = function (s) {
  if (!s.scored) return 'NOT TESTED'
  return s.pass ? 'PASSES' : 'FAILS'
}

// "named isn't the same as heard": women are a clearly smaller share of the
// people quoted than of the people named: women are mentioned, then not asked.
// it sits alongside pass/fail, so an article can pass and still get it
// (say 6 women named, 2 quoted, while all 4 men named are quoted).
// only checked with 4+ people named and 2+ quoted: with fewer, one quote swings
// the percentages too much to mean anything. "clearly" = 15 points or more.
// takes counts (from a score, or a saved ledger entry). returns null if it doesn't apply.
SP.gap = function (counts) {
  const all = (c) => c.woman + c.man + c.unknown
  const named = all(counts.people), quoted = all(counts.speakers)
  if (named < 4 || quoted < 2 || !counts.people.woman) return null
  const namedPct = Math.round((100 * counts.people.woman) / named)
  const quotedPct = Math.round((100 * counts.speakers.woman) / quoted)
  if (namedPct - quotedPct < 15) return null
  return { namedPct, quotedPct }
}

SP.score = function (verified) {
  const people = verified.people
  const speakers = people.filter((p) => p.speaks)
  const women = people.filter((p) => p.gender === 'woman')
  const womenSpeaking = women.filter((p) => p.speaks)
  const asThemselves = womenSpeaking.filter((p) => !p.through.length && !p.looks.length)

  let rung = 1
  if (women.length) rung = 2
  if (womenSpeaking.length) rung = 3
  if (asThemselves.length) rung = 4
  if (asThemselves.length >= 2) rung = 5

  const scored = speakers.length >= 2
  const byGender = (list, value = () => 1) => {
    const out = { woman: 0, man: 0, unknown: 0 }
    for (const p of list) out[p.gender] += value(p)
    return out
  }

  return {
    rung,
    label: SP.RUNGS[rung],
    scored,
    pass: scored && rung === 5,
    counts: {
      people: byGender(people),
      speakers: byGender(speakers),
      words: byGender(people, (p) => p.words),
      through: byGender(people.filter((p) => p.through.length)),
      looks: byGender(people.filter((p) => p.looks.length)),
      // introduced through someone else OR by their looks, each person counted once
      framed: byGender(people.filter((p) => p.through.length || p.looks.length)),
      authors: byGender(verified.authors || []),
      // speakers who speak as themselves (not through someone else, not by their looks): what the test counts. used to run the same test for men
      standing: byGender(speakers.filter((p) => !p.through.length && !p.looks.length)),
      how: {
        text: people.filter((p) => p.how === 'text').length,
        name: people.filter((p) => p.how === 'name').length,
        known: people.filter((p) => p.how === 'known').length,
        none: people.filter((p) => p.how === 'none').length,
      },
    },
  }
}

// ---------------------------------------------------------------------------
// the findings: what your whole reading says, in three parts.
//   seen    women's share of everyone named
//   heard   of the women named, how many got to speak. same for men.
//   framed  of the women named, how many were introduced through someone else
//           or by their looks. same for men.
// "heard" and "framed" are out of the people who appeared, so a small number of
// women can't hide a high rate: if few women appear but most of those are
// framed, that's what it says.
// takes the saved ledger (one entry per article). returns null if it's empty.
// ---------------------------------------------------------------------------
SP.findings = function (ledger) {
  if (!ledger.length) return null
  const sum = (f) => ledger.reduce((a, e) => a + f(e.counts), 0)
  const g3 = (f) => ({ woman: sum((c) => f(c).woman), man: sum((c) => f(c).man), unknown: sum((c) => f(c).unknown) })
  const pct = (x, total) => (total ? Math.round((100 * x) / total) : 0)

  const named = g3((c) => c.people)
  const spoke = g3((c) => c.speakers)
  // older entries don't have "framed": add up through + looks instead, never more than the people named
  const framed = g3((c) => c.framed || {
    woman: Math.min(c.people.woman, c.through.woman + c.looks.woman),
    man: Math.min(c.people.man, c.through.man + c.looks.man),
    unknown: 0,
  })
  const how = { text: sum((c) => c.how.text), name: sum((c) => c.how.name), known: sum((c) => c.how.known || 0), none: sum((c) => c.how.none) }
  const namedAll = named.woman + named.man + named.unknown
  const spokeAll = spoke.woman + spoke.man + spoke.unknown
  const words = g3((c) => c.words)
  const wordsAll = words.woman + words.man + words.unknown
  const scored = ledger.filter((e) => e.scored)
  // who wrote the articles: one count per byline, so someone you read twice counts twice. never part of the test.
  // (older entries only saved the list of authors, not the count)
  const byline = (e) => (e.counts && e.counts.authors) || (e.authors || []).reduce((a, x) => { a[x.gender === 'woman' || x.gender === 'man' ? x.gender : 'unknown']++; return a }, { woman: 0, man: 0, unknown: 0 })
  const authors = ledger.reduce((a, e) => { const b = byline(e); return { woman: a.woman + b.woman, man: a.man + b.man, unknown: a.unknown + b.unknown } }, { woman: 0, man: 0, unknown: 0 })
  const authorsAll = authors.woman + authors.man + authors.unknown
  // the same test run for men, for comparison: two or more men speaking as themselves, out of the articles that were tested.
  // (older entries didn't save who spoke as themselves, so their men who spoke are used)
  const menPassed = scored.filter((e) => ((e.counts.standing || e.counts.speakers).man || 0) >= 2).length

  return {
    articles: ledger.length,
    tested: scored.length,
    passed: scored.filter((e) => e.pass).length,
    seen: { woman: pct(named.woman, namedAll), man: pct(named.man, namedAll), unknown: pct(named.unknown, namedAll) },
    heard: { woman: pct(spoke.woman, named.woman), man: pct(spoke.man, named.man) },
    quoted: { woman: pct(spoke.woman, spokeAll), man: pct(spoke.man, spokeAll) },   // share of the people quoted
    words: { woman: pct(words.woman, wordsAll), man: pct(words.man, wordsAll) },    // share of the quoted words
    framed: { woman: pct(framed.woman, named.woman), man: pct(framed.man, named.man) },
    named,
    menPassed,
    authors: { woman: pct(authors.woman, authorsAll), man: pct(authors.man, authorsAll), unknown: pct(authors.unknown, authorsAll), count: authorsAll, counts: authors },
    guessed: pct(how.name, how.text + how.name + how.known + how.none), // % of genders that came from first names
  }
}

if (typeof module !== 'undefined') module.exports = SP
