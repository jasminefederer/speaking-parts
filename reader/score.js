// the test itself. takes the verified people and puts the article on a rung.
//
//   1  no women named
//   2  women named, none speak
//   3  a woman speaks, but through someone else (or her looks)
//   4  one woman speaks as herself
//   5  two women speak as themselves  <- pass
//
// if fewer than two people speak, it's a solo source: we still say which rung
// it reached, but it isn't scored. its speaking parts still go in the total.
//
// the author is counted separately (counts.authors) and never changes the rung.

globalThis.SP = globalThis.SP || {}

SP.RUNGS = {
  1: 'no women named',
  2: 'women named, none speak',
  3: 'a woman speaks, but through someone else',
  4: 'one woman speaks as herself',
  5: 'two women speak as themselves',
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
