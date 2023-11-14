// full results: what your whole reading says, in three findings.
//
//   seen    who appears at all
//   heard   of those who appear, who gets to speak
//   framed  of those who appear, who is introduced through someone else or by their looks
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
  head.append(`${s(f.articles, 'article')} read. `)
  if (f.tested) head.append(el('b', '', `${f.passed} of ${f.tested} passed the speaking parts test.`))
  out.append(head)

  // seen: one split bar
  const seen = section('seen', `women are ${f.seen.woman}% of the people named in what you've read.`)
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

  // heard
  const heard = section('heard', `of the women named, ${f.heard.woman}% got to speak. of the men, ${f.heard.man}%.`)
  heard.append(row('women', f.heard.woman, 'woman'), row('men', f.heard.man, 'man'))

  // framed
  const framed = section('framed', `${f.framed.woman}% of the women who appeared were introduced through someone else or by their looks. for men, ${f.framed.man}%.`)
  framed.append(row('women', f.framed.woman, 'woman'), row('men', f.framed.man, 'man'))

  out.append(seen, heard, framed)

  // the small print
  out.append(el('p', 'foot', `based on ${s(f.articles, 'article')}. ${f.guessed}% of genders were guessed from first names. the more you read, the clearer the pattern.`))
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
