// the whole thing, start to finish, on one page:
//
//   1. find the article text on the page            (find.js)
//   2. read it: the plain rules, always,            (rules.js)
//      plus chrome's built-in ai if it can,         (ai.js)
//      which fills in what the rules missed         (SP.mergeReadings, verify.js)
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
  // 1a. behind a paywall, only the opening is readable (find.js). auto scan leaves it
  // alone. scan this page still reads it, but says so, and keeps it out of the total.
  article.paywalled = SP.paywalled(document, article.text)
  if (article.paywalled && mode === 'quiet') return { ok: false, paywalled: true }

  // 1b. the author isn't a source. set their byline and blurb aside so the
  // readers never see them, and read them separately.
  const known = SP.authorNames(article.text, article.authorRegions, article.authorHints)
  const regions = SP.mergeRegions([...article.authorRegions, ...SP.findBios(article.text, known)])
  const body = SP.maskRegions(article.text, regions) // same length, so positions line up
  const authors = SP.readAuthors(article.text, regions, article.authorHints, nlp)

  // 2
  // auto mode: no animation, but a small note in the corner if reading takes a moment
  const stopWorking = mode === 'quiet' && SP.working ? SP.working('speaking parts · auto scan on · reading') : () => {}
  const aiStatus = choice === 'rules' ? 'off' : await SP.ai.status()
  const useAi = aiStatus === 'available'
  if (mode === 'show') SP.startReading(article, 'scanning')

  // the rules always read the whole article. the ai, if it's there, adds what they missed.
  // (the ai on its own missed most of the people in a long politics article: see docs/decisions.md)
  const rules = () => SP.readWithRules(body, nlp)
  const rulesReading = rules()
  let reading = rulesReading
  if (useAi) {
    try {
      reading = SP.mergeReadings(rulesReading, await SP.ai.read(body))
    } catch (e) {
      console.warn('[speaking parts] the ai reader failed, using the rules on their own:', e)
    }
  }

  // people in image captions count as named (they're who you see), but a caption
  // isn't anyone being quoted, so any speech found in one is dropped
  const caps = article.captionRegions || []
  const inCaption = (s) => caps.some((r) => s.start >= r.start && s.start < r.end)
  for (const r of new Set([rulesReading, reading])) for (const p of r.people) p.speech = (p.speech || []).filter((s) => !inCaption(s))

  // 3
  SP.lookedUp = {}
  let verified = SP.verify(reading, body, nlp)

  // 3b. people the article doesn't gender (and the author), looked up on wikidata if you've
  // turned that on. only their names go out. then the same reading is checked again.
  if (settings.wikidata && chrome.runtime && chrome.runtime.sendMessage) {
    const open = (p) => (p.how === 'name' || p.how === 'none') && p.first && p.last && !SP.knownPerson(p)
    // and people the article only ever calls by their surname ("Putin"), when nothing else tells. at most 10 a page
    const alone = (p) => p.how === 'none' && !p.first && p.name && !/\s/.test(p.name) && !SP.knownPerson(p)
    const names = [...new Set([
      ...[...verified.people, ...authors].filter(open).map((p) => p.first + ' ' + p.last),
      ...verified.people.filter(alone).slice(0, 10).map((p) => p.name),
    ])]
    if (names.length) {
      try {
        const res = await chrome.runtime.sendMessage({ type: 'wikidata', names })
        if (res && res.people && Object.keys(res.people).length) {
          SP.lookedUp = res.people
          // a surname on its own comes back as a few well-known people: pick the one this
          // article means, here on this computer, or nobody
          for (const [k, e] of Object.entries(SP.lookedUp)) {
            if (!e.candidates) continue
            const pick = SP.pickSurname(e.candidates, body)
            if (pick) SP.lookedUp[k] = { ...pick, source: 'wikidata', bySurname: true }
            else delete SP.lookedUp[k]
          }
          verified = SP.verify(reading, body, nlp)
        }
      } catch (e) { /* no answer: carry on without it */ }
    }
  }
  // the author is read separately (author.js), so a public figure is applied to them here
  for (const a of authors) {
    if (a.how !== 'name' && a.how !== 'none') continue
    const k = SP.knownPerson(a)
    if (k && !k.bySurname) { a.gender = k.gender === 'nonbinary' ? 'unknown' : k.gender; a.how = 'known' }
  }

  // 4
  verified.authors = authors
  const score = SP.score(verified)

  // compare mode: run the other reader too, and print where they disagree
  if (choice === 'compare') {
    // the merged reading next to the rules on their own: shows what the ai added
    const other = reading !== rulesReading ? rulesReading : null
    SP.compare(body, verified, other ? SP.verify(other, body, nlp) : null, aiStatus)
  }

  // 5
  if (mode === 'show') SP.reveal(article, verified, score)
  else { stopWorking(); SP.chip(article, verified, score, true) }

  // 6. not a paywalled opening: that isn't the whole article
  if (!article.paywalled) await SP.remember(article, verified, score)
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
