// full results: what your whole reading says, in three findings, then the authors.
//
//   seen    who appears at all
//   heard   of those who appear, who gets to speak
//   framed  of those who appear, who is introduced through someone else or by their looks
//
//   authors who wrote what you read (last, and not part of the test)
//
// the same numbers as the popup, worked out by SP.findings (reader/score.js).
// opened in its own tab from the popup. everything is read from this browser's
// storage; nothing is sent anywhere.

const out = document.getElementById('out')

main()

async function main() {
  const { ledger = [] } = await chrome.storage.local.get('ledger')
  const f = SP.findings(ledger)
  if (!f) {
    out.append(el('p', 'dim', 'nothing read yet. scan an article and it starts here.'))
    return
  }

  const s = (x, word, plural = word + 's') => `${x} ${x === 1 ? word : plural}`

  // the headline
  const head = el('p', 'headline')
  head.append(`${s(f.articles, 'article')} read, `)
  head.append(f.tested ? el('b', '', `${f.passed} of ${f.tested} tested passed the speaking parts test`) : 'none tested yet')
  out.append(head)

  // the same words as the popup: named, heard, voice, named who spoke. framed is only here: it's too rare to show in the popup.
  // seen: one split bar of everyone named
  const seen = section('seen', `women: ${f.seen.woman}% of the people named`)
  const split = el('div', 'split')
  for (const g of ['woman', 'man', 'unknown']) {
    const part = el('span')
    part.style.width = f.seen[g] + '%'
    part.style.setProperty('--c', `var(--${g})`)
    split.append(part)
  }
  const key = el('div', 'key')
  for (const [g, word] of [['woman', 'women'], ['man', 'men'], ['unknown', 'not gendered']]) {
    const k = el('span')
    const sq = el('i')
    sq.style.setProperty('--c', `var(--${g})`)
    k.append(sq, `${word} ${f.seen[g]}%`)
    key.append(k)
  }
  seen.append(split, key)

  // heard: who's quoted, whose words, and of the people named, who spoke
  const heard = section('heard', `women: ${f.quoted.woman}% of the people quoted, ${f.words.woman}% of the quoted words`)
  heard.append(...pair('heard', f.quoted), ...pair('voice', f.words), ...pair('named who spoke', f.heard, 'of the people named'))

  // framed
  const framed = section('framed', 'introduced through someone else or by their looks')
  framed.append(...pair('framed', f.framed, 'of the people named'))
  framed.append(el('p', 'dim', 'only counts people introduced as someone\'s wife, mother and so on, or by their looks, from fixed word lists. it can miss some, so a low number here isn\'t proof it doesn\'t happen.'))

  out.append(seen, heard, framed)

  // the same test run for men, for comparison. only once something has been tested
  if (f.tested) {
    const cmp = section('for comparison', `run the same test for men and ${f.menPassed} of ${f.tested} tested articles pass, against ${f.passed} of ${f.tested} for women.`)
    out.append(cmp)
  }

  // authors, last of the findings: who wrote what you read. it isn't part of the test, so it sits down here
  if (f.authors.count) {
    const by = section('authors', `women: ${f.authors.woman}% of the ${s(f.authors.count, 'author')} you read`)
    by.append(...pair('written by', f.authors))
    if (f.authors.unknown) by.append(el('p', 'dim', `${f.authors.unknown}% not gendered, or no author found`))
    out.append(by)
  }

  // the small print
  out.append(el('p', 'foot', `based on ${s(f.articles, 'article')}. ${f.guessed}% of genders guessed from first names. the more you read, the clearer the pattern.`))
}

// a labelled pair of bars, women then men: "quoted" / women ▬▬── 12% / men ▬▬▬▬▬▬ 82%
function pair(label, v, note) {
  return [el('p', 'pair', note ? `${label} (${note})` : label), row('women', v.woman, 'woman'), row('men', v.man, 'man')]
}

// a finding: a small label and a sentence
function section(label, sentence) {
  const sec = el('section')
  sec.append(el('p', 'label', label), el('p', '', sentence))
  return sec
}

// one bar: "women ▬▬▬▬▬▬──── 34%"
function row(word, pct, g) {
  const r = el('div', 'row')
  const track = el('div', 'track')
  const fill = el('div', 'fill')
  fill.style.width = pct + '%'
  fill.style.setProperty('--c', `var(--${g})`)
  track.append(fill)
  r.append(el('span', '', word), track, el('span', 'n', pct + '%'))
  return r
}

// make an element with its text set safely
function el(tag, cls, text) {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (text !== undefined) e.textContent = text
  return e
}
