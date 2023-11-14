// the whole thing, start to finish, on one page:
//
//   1. find the article text on the page            (find.js)
//   2. read it: chrome's built-in ai if it can,     (ai.js)
//      the plain rules if it can't                  (rules.js)
//      (the author's byline and blurb are set aside first and read     (author.js)
//      on their own: the author isn't a source, but they are counted)
//   3. check every claim against the page           (verify.js)
//   4. put the article on the ladder                (score.js)
//   5. draw it                                      (draw.js)
//   6. add it to your running total                 (chrome.storage, on this computer only)
//
// SP.run is called by the popup ("scan this page") or, in auto mode, by the
// background script when you land on an article.

globalThis.SP = globalThis.SP || {}

SP.run = async function (opts = {}) {
  const mode = opts.mode || 'show' // 'show' draws it now, 'quiet' only leaves the corner mark
  const { settings = {} } = await chrome.storage.local.get('settings')
  const choice = settings.reader || 'auto' // 'auto', 'rules' or 'compare'

  // 1
  const article = SP.findArticle(document)
  if (!article || article.text.length < 400) {
    if (mode === 'show') SP.note("this doesn't look like an article.")
    return { ok: false }
  }

  // 1b. the author isn't a source. set their byline and blurb aside so the
  // readers never see them, and read them separately.
  const known = SP.authorNames(article.text, article.authorRegions, article.authorHints)
  const regions = SP.mergeRegions([...article.authorRegions, ...SP.findBios(article.text, known)])
  const body = SP.maskRegions(article.text, regions) // same length, so positions line up
  const authors = SP.readAuthors(article.text, regions, article.authorHints, nlp)

  // 2
  const aiStatus = choice === 'rules' ? 'off' : await SP.ai.status()
  const useAi = aiStatus === 'available'
  if (mode === 'show') SP.startReading(article, useAi ? 'reading · ai' : 'reading · rules')

  const rules = () => SP.readWithRules(body, nlp)
  let reading
  if (useAi) {
    try {
      reading = await SP.ai.read(body)
    } catch (e) {
      console.warn('[speaking parts] the ai reader failed, using the rules instead:', e)
      reading = rules()
    }
  } else {
    reading = rules()
  }

  // 3 + 4
  const verified = SP.verify(reading, body, nlp)
  verified.authors = authors
  const score = SP.score(verified)

  // compare mode: run the other reader too, and print where they disagree
  if (choice === 'compare') {
    const other = reading.reader === 'ai' ? rules() : null
    SP.compare(body, verified, other ? SP.verify(other, body, nlp) : null, aiStatus)
  }

  // 5
  if (mode === 'show') SP.reveal(article, verified, score)
  else SP.chip(article, verified, score, true)

  // 6
  await SP.remember(article, verified, score)
  return { ok: true, rung: score.rung, label: score.label, scored: score.scored, pass: score.pass, reader: verified.reader, ai: aiStatus }
}

// add this article to the running total. one entry per address, so reading
// the same article twice doesn't count twice.
SP.remember = async function (article, verified, score) {
  const { ledger = [] } = await chrome.storage.local.get('ledger')
  const entry = {
    url: article.url,
    host: article.host,
    title: article.title,
    at: new Date().toISOString(),
    reader: verified.reader,
    authors: (verified.authors || []).map((a) => ({ name: a.name, gender: a.gender, how: a.how, confidence: a.confidence, signals: a.signals })),
    rung: score.rung,
    scored: score.scored,
    pass: score.pass,
    counts: score.counts,
  }
  const i = ledger.findIndex((e) => e.url === entry.url)
  if (i >= 0) ledger[i] = entry
  else ledger.push(entry)
  await chrome.storage.local.set({ ledger })
}

// test mode: print what each reader found, side by side, in the page's console
// (right-click the page > inspect > console)
SP.compare = function (text, a, b, aiStatus) {
  const row = (p) => (p ? `${p.gender} (${p.how})${p.speaks ? ', speaks' : ''}${p.through.length ? ', through' : ''}${p.looks.length ? ', looks' : ''}` : '-')
  console.group('[speaking parts] compare readers')
  console.log('ai on this computer:', aiStatus)
  if (!b) {
    console.log('only one reader ran:', a.reader, '(the ai needs to be "available" to compare)')
    console.table(a.people.map((p) => ({ name: p.name, [a.reader]: row(p) })))
  } else {
    const names = [...new Set([...a.people, ...b.people].map((p) => p.last))]
    console.table(names.map((last) => {
      const pa = a.people.find((p) => p.last === last), pb = b.people.find((p) => p.last === last)
      const r = { name: (pa || pb).name, [a.reader]: row(pa), [b.reader]: row(pb) }
      r.agree = row(pa) === row(pb) ? 'yes' : 'NO'
      return r
    }))
  }
  if (a.dropped.length) console.log('thrown out by the verifier (' + a.reader + '):', a.dropped)
  if (b && b.dropped.length) console.log('thrown out by the verifier (' + b.reader + '):', b.dropped)
  console.groupEnd()
}
