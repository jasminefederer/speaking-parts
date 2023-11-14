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
      authors: byGender(verified.authors || []),
      how: {
        text: people.filter((p) => p.how === 'text').length,
        name: people.filter((p) => p.how === 'name').length,
        none: people.filter((p) => p.how === 'none').length,
      },
    },
  }
}

if (typeof module !== 'undefined') module.exports = SP
