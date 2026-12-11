// the word lists the whole method rests on.
// if a word isn't in here, the machine can't use it as evidence.
// that goes for the ai reader too: it can point at words, but only words
// from these lists count as proof of gender.
//
// everything is lowercase. matching is done on lowercased text.

globalThis.SP = globalThis.SP || {}

SP.words = {
  // first names we never guess from, even though the us name data says they go one way.
  // these are short forms of both a man's and a woman's name (sam: samuel / samantha,
  // alex: alexander / alexandra, max: maxwell / maxine...), or used for people of any gender.
  // anyone can be called these, so a name alone says nothing.
  // hand-picked, so it's an opinion: edit freely, and log changes in docs/decisions.md.
  // (names the data already calls unisex, like taylor, jordan and casey, aren't needed here.)
  neutralNames: ['sam', 'alex', 'max', 'jo', 'jess', 'nic', 'nat', 'sasha'],

  // first names that go one way in one country and the other way in another. the us
  // records call these women's names, but in italy they're men's (andrea pirlo, simone
  // inzaghi, michele ferrero), and the news reports on both. never guessed either.
  // hand-picked, so edit freely. (jean, nicola and daniele are already left unguessed by the lists.)
  crossNames: ['andrea', 'simone', 'michele'],

  // what someone does, and the words an article about it tends to use. only used to tell
  // apart two well-known people who share a surname and nothing else tells: "Kane" in a
  // match report is harry kane the footballer, not carol kane the actress. it picks a
  // person, and their gender comes from their own record. it never guesses a gender from
  // the topic: a football report can be about women. `in` is matched against the
  // person's wikidata description, `words` against the article.
  fields: [
    { field: 'football', in: ['football', 'footballer', 'soccer'], words: ['football', 'footballer', 'soccer', 'goal', 'goals', 'striker', 'midfielder', 'defender', 'goalkeeper', 'penalty', 'league', 'match', 'scored', 'transfer', 'half-time', 'stadium', 'equaliser', 'winger'] },
    { field: 'rugby', in: ['rugby'], words: ['rugby', 'try', 'tries', 'scrum', 'fly-half', 'lineout', 'conversion'] },
    { field: 'cricket', in: ['cricket', 'cricketer'], words: ['cricket', 'wicket', 'wickets', 'innings', 'bowler', 'batter', 'ashes', 'over', 'overs'] },
    { field: 'tennis', in: ['tennis'], words: ['tennis', 'wimbledon', 'set', 'sets', 'serve', 'slam', 'atp', 'wta', 'tie-break'] },
    { field: 'motor racing', in: ['racing driver', 'formula one', 'racing'], words: ['race', 'prix', 'formula', 'f1', 'lap', 'laps', 'pole', 'podium', 'circuit'] },
    { field: 'basketball', in: ['basketball'], words: ['basketball', 'nba', 'wnba', 'points', 'rebounds', 'court'] },
    { field: 'golf', in: ['golf', 'golfer'], words: ['golf', 'hole', 'birdie', 'par', 'putt', 'masters'] },
    { field: 'boxing', in: ['boxer', 'boxing'], words: ['boxing', 'fight', 'bout', 'round', 'knockout', 'title', 'ring'] },
    { field: 'film and tv', in: ['actor', 'actress', 'film', 'filmmaker', 'director', 'presenter', 'comedian', 'television'], words: ['film', 'films', 'movie', 'actor', 'actress', 'starred', 'role', 'cast', 'series', 'episode', 'oscar', 'hollywood', 'tv', 'television', 'comedy', 'drama', 'screen'] },
    { field: 'music', in: ['singer', 'musician', 'rapper', 'songwriter', 'composer', 'band', 'guitarist', 'drummer', 'dj'], words: ['album', 'song', 'songs', 'single', 'tour', 'music', 'band', 'concert', 'chart', 'singer', 'gig', 'grammy', 'record', 'lyrics'] },
    { field: 'politics', in: ['politician', 'president', 'minister', 'senator', 'governor', 'diplomat', 'mayor', 'member of parliament', 'prime minister', 'chancellor', 'monarch', 'king', 'queen'], words: ['minister', 'government', 'election', 'party', 'parliament', 'vote', 'voters', 'president', 'senator', 'campaign', 'policy', 'cabinet', 'congress', 'senate', 'mp', 'mps', 'opposition', 'sanctions', 'treaty'] },
    { field: 'writing', in: ['writer', 'novelist', 'author', 'poet', 'journalist', 'playwright'], words: ['novel', 'book', 'books', 'writer', 'author', 'poem', 'poetry', 'published', 'memoir'] },
    { field: 'business', in: ['businessman', 'businesswoman', 'entrepreneur', 'executive', 'investor', 'billionaire'], words: ['company', 'firm', 'shares', 'ceo', 'investors', 'profit', 'profits', 'market', 'business', 'billion', 'deal'] },
    { field: 'science', in: ['scientist', 'physicist', 'chemist', 'biologist', 'researcher', 'economist', 'mathematician'], words: ['research', 'study', 'university', 'scientists', 'professor', 'findings', 'data', 'researchers'] },
    { field: 'fashion and beauty', in: ['model', 'fashion', 'designer', 'make-up', 'makeup'], words: ['fashion', 'model', 'beauty', 'makeup', 'make-up', 'collection', 'runway', 'catwalk', 'designer', 'skincare'] },
  ],

  // first names that are also places, clubs or companies. "Chelsea Clinton" is a woman, but
  // "Chelsea" on its own is as likely to be the football club, and "India" the country. so
  // when an article gives someone only one name and it's one of these, it isn't guessed from.
  // with a surname ("India Hicks") the first name is guessed from as usual.
  // hand-picked, so edit freely. the language library already knows most cities and
  // countries; this list is for the ones it takes for first names.
  alsoPlaces: ['chelsea', 'india', 'georgia', 'florence', 'paris', 'sydney', 'phoenix', 'austin', 'madison', 'brooklyn', 'dallas', 'chester', 'lincoln', 'preston', 'charlton', 'victoria', 'virginia', 'carolina', 'adelaide', 'regina', 'savannah', 'denver', 'devon', 'kent', 'albany', 'israel', 'jordan', 'chad', 'kenya', 'asia', 'africa', 'america', 'china', 'ireland', 'holland', 'lourdes', 'valencia', 'aston', 'everton', 'millwall', 'fulham', 'bournemouth', 'brentford', 'burnley', 'reading', 'derby', 'stoke', 'mercedes', 'ferrari', 'tiffany', 'harrods', 'mclaren', 'williams', 'apple', 'meta', 'tesla', 'dove', 'lexus', 'jaguar', 'shell', 'nokia', 'sony'],

  // companies and products whose first word is also a first name: "Apple Music", "Meta Platforms", "Tesla Motors".
  // "Apple" is a woman's name in the lists, so these were gendered as women. with another everyday word after
  // them they're a company; with a surname ("Apple Martin") they're a person. (the one-word ones are in alsoPlaces.)
  brands: ['apple', 'meta', 'tesla', 'dove', 'lexus', 'jaguar', 'shell', 'nokia', 'sony', 'ford', 'mercedes', 'tiffany', 'amazon', 'virgin', 'orange', 'windows', 'uber', 'visa'],
  brandWords: ['music', 'motors', 'platforms', 'inc', 'store', 'pay', 'tv', 'news', 'maps', 'cash', 'card', 'bank', 'airlines', 'group', 'labs'],

  // football clubs, for names like "Real Madrid" or "Against Real Madrid". the language library
  // tags "Madrid" as a place but not "Real", so a name only counts as a place when every word is
  // one, and these slipped through as people. a name with one of these in it is a club unless it
  // starts with a first name ("Jordan Everton"). kept to words that aren't also common names or
  // surnames (no "milan", "forest", "villa"), so edit freely.
  clubs: ['real', 'atletico', 'athletic', 'madrid', 'barcelona', 'arsenal', 'liverpool', 'tottenham', 'spurs', 'newcastle', 'brighton', 'sunderland', 'wolves', 'juventus', 'napoli', 'bayern', 'dortmund', 'leverkusen', 'ajax', 'benfica', 'celtic', 'sevilla', 'villarreal', 'valencia', 'galatasaray', 'fenerbahce'],

  // words in an article that say someone isn't a woman or a man. "non-binary actor sam smith".
  // when one of these sits next to a name, the text has told us, and nothing else is guessed.
  identity: ['non-binary', 'nonbinary', 'enby', 'genderqueer', 'gender-queer', 'genderfluid', 'gender-fluid', 'agender', 'they/them'],

  // words that say "this person is a woman" or "this person is a man"
  // when they refer to that person.
  pronouns: {
    woman: ['she', 'her', 'hers', 'herself'],
    man: ['he', 'him', 'his', 'himself'],
  },

  // titles that sit in front of a name: "ms reeves", "sir keir".
  // mx is left out on purpose: it's a title that doesn't gender anyone.
  // dr, prof and the rest are deliberately missing: they don't gender anyone.
  honorifics: {
    woman: ['ms', 'mrs', 'miss', 'lady', 'dame', 'madam', 'madame', 'mme', 'baroness', 'duchess', 'countess', 'queen', 'princess', 'sister', 'mother', 'aunt'],
    man: ['mr', 'sir', 'lord', 'baron', 'duke', 'earl', 'king', 'prince', 'father', 'brother', 'uncle', 'monsieur'],
  },

  // nouns that gender the person they're attached to:
  // "actress jane doe", "jane doe, a mother of two".
  nouns: {
    woman: ['woman', 'women', 'girl', 'lady', 'mother', 'mum', 'mom', 'wife', 'widow', 'daughter', 'sister', 'aunt', 'niece', 'grandmother', 'grandma', 'granddaughter', 'girlfriend', 'fiancee', 'fiancée', 'bride', 'actress', 'waitress', 'chairwoman', 'businesswoman', 'spokeswoman', 'congresswoman', 'policewoman', 'sportswoman', 'councilwoman', 'heiress', 'hostess', 'duchess', 'princess', 'queen', 'empress', 'matriarch', 'stepmother', 'stepdaughter', 'mother-in-law', 'daughter-in-law', 'sister-in-law', 'housewife', 'schoolgirl', 'ballerina', 'nun', 'mum-of-one', 'mum-of-two', 'mum-of-three', 'mum-of-four', 'mother-of-one', 'mother-of-two', 'mother-of-three', 'mother-of-four', 'mother-of-five'],
    man: ['man', 'men', 'boy', 'gentleman', 'father', 'dad', 'husband', 'widower', 'son', 'brother', 'uncle', 'nephew', 'grandfather', 'grandad', 'granddad', 'grandson', 'boyfriend', 'fiance', 'fiancé', 'groom', 'actor_never', 'waiter', 'chairman', 'businessman', 'spokesman', 'congressman', 'policeman', 'sportsman', 'councilman', 'heir_never', 'host_never', 'duke', 'prince', 'king', 'emperor', 'patriarch', 'stepfather', 'stepson', 'father-in-law', 'son-in-law', 'brother-in-law', 'schoolboy', 'monk', 'dad-of-one', 'dad-of-two', 'dad-of-three', 'dad-of-four', 'father-of-one', 'father-of-two', 'father-of-three', 'father-of-four', 'father-of-five'],
  },
  // (the _never entries are there on purpose so nobody "fixes" the list:
  //  actor, heir and host are used for everyone now, so they don't gender anyone.)

  // being introduced through someone else.
  // "his wife, jane" / "jane, the mother of..." / "mum-of-two jane"
  through: {
    woman: ['wife', 'widow', 'mother', 'mum', 'mom', 'daughter', 'girlfriend', 'fiancee', 'fiancée', 'sister', 'partner', 'bride', 'stepmother', 'stepdaughter', 'mother-in-law', 'daughter-in-law', 'sister-in-law', 'housewife', 'mum-of-one', 'mum-of-two', 'mum-of-three', 'mum-of-four', 'mother-of-one', 'mother-of-two', 'mother-of-three', 'mother-of-four', 'mother-of-five', 'grandmother', 'grandma', 'granddaughter', 'niece', 'aunt'],
    man: ['husband', 'widower', 'father', 'dad', 'son', 'boyfriend', 'fiance', 'fiancé', 'brother', 'partner', 'groom', 'stepfather', 'stepson', 'father-in-law', 'son-in-law', 'brother-in-law', 'dad-of-one', 'dad-of-two', 'dad-of-three', 'dad-of-four', 'father-of-one', 'father-of-two', 'father-of-three', 'father-of-four', 'father-of-five', 'grandfather', 'grandad', 'grandson', 'nephew', 'uncle'],
  },

  // being introduced by how you look.
  looks: ['blonde', 'blond', 'brunette', 'redhead', 'raven-haired', 'flame-haired', 'glamorous', 'stunning', 'gorgeous', 'pretty', 'beautiful', 'bombshell', 'petite', 'leggy', 'curvy', 'busty', 'slim', 'slender', 'svelte', 'toned', 'trim', 'age-defying', 'ageless', 'youthful', 'bikini-clad', 'scantily-clad', 'figure-hugging', 'make-up-free', 'fresh-faced', 'doe-eyed', 'sultry', 'sexy', 'stylish', 'chic', 'elegant', 'radiant', 'glowing', 'yummy', 'hot', 'busty', 'babe', 'stunner', 'beauty'],

  // verbs that mean someone was given words, with no quote marks needed:
  // "reeves said that...", "she warned", "patel told the bbc".
  // "thinks" and "believes" are left out on purpose: having a view isn't the
  // same as being given words.
  reported: ['said', 'says', 'told', 'tells', 'added', 'adds', 'argued', 'argues', 'warned', 'warns', 'explained', 'explains', 'claimed', 'claims', 'insisted', 'insists', 'noted', 'notes', 'stated', 'states', 'wrote', 'writes', 'tweeted', 'posted', 'admitted', 'admits', 'suggested', 'suggests', 'asked', 'asks', 'replied', 'replies', 'responded', 'responds', 'confirmed', 'confirms', 'announced', 'announces', 'declared', 'acknowledged', 'acknowledges', 'conceded', 'concedes', 'stressed', 'stresses', 'emphasised', 'emphasized', 'urged', 'urges', 'predicted', 'predicts', 'cautioned', 'commented', 'observed', 'countered', 'counters', 'maintained', 'maintains', 'contended', 'contends', 'revealed', 'reveals', 'recalled', 'recalls', 'agreed', 'agrees', 'disagreed', 'disagrees'],

  // extra verbs that only count when they sit next to a quote:
  // '"no," she laughed' is speech. 'she laughed' on its own isn't.
  quoteOnly: ['say', 'continued', 'continues', 'joked', 'jokes', 'laughed', 'shouted', 'whispered', 'sighed', 'remarked', 'answered', 'described', 'describes', 'telling', 'saying', 'adding', 'explaining', 'warning', 'arguing', 'insisting', 'calling'],

  // little words that can't be someone's first name in a sentence.
  // used to stop "The Minister" or "Downing Street" being read as people.
  notNames: ['the', 'a', 'an', 'and', 'but', 'or', 'in', 'on', 'at', 'of', 'for', 'to', 'by', 'with', 'from', 'as', 'if', 'it', 'its', 'this', 'that', 'these', 'those', 'there', 'here', 'when', 'while', 'after', 'before', 'during', 'since', 'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'street', 'road', 'house', 'bank', 'council', 'ministry', 'department', 'university', 'college', 'school', 'party', 'court', 'office', 'news', 'times', 'post', 'club', 'united', 'city', 'county', 'government', 'parliament', 'congress', 'senate', 'commission', 'agency', 'company', 'group', 'trust', 'foundation', 'institute', 'hospital', 'church', 'police', 'army', 'force', 'airport', 'station', 'square', 'avenue', 'park', 'hall', 'centre', 'center', 'museum', 'gallery', 'theatre', 'theater', 'festival', 'awards', 'cup', 'league', 'fc', 'against', 'who', 'whom', 'whose', 'which', 'what', 'where', 'why', 'how', 'then', 'into', 'over', 'under', 'between', 'about', 'through', 'without', 'within', 'inc', 'ltd', 'plc', 'llc', 'corp'],
}

// a word with its ending trimmed off, so it can be looked up in the lists:
// "reeves's" -> "reeves", "she'd" -> "she", "he'll" -> "he".
// without this, "she'd" and "she'll" were never counted as a she.
SP.bareWord = function (word) {
  return word.toLowerCase().replace(/[’'](s|d|ll|ve|re|m)$/, '')
}

// small helpers so other files can ask simple questions.
// returns 'woman', 'man' or null.
SP.genderOfWord = function (word, list) {
  const w = SP.bareWord(word)
  if (SP.words[list].woman.includes(w)) return 'woman'
  if (SP.words[list].man.includes(w)) return 'man'
  return null
}

// any gendered word at all, from any list. used by the verifier.
SP.genderOfEvidence = function (word) {
  return SP.genderOfWord(word, 'pronouns') || SP.genderOfWord(word, 'honorifics') || SP.genderOfWord(word, 'nouns')
}

// every verb that can attribute a quote
SP.words.speech = [...SP.words.reported, ...SP.words.quoteOnly]

if (typeof module !== 'undefined') module.exports = SP
