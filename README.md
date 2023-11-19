# speaking parts

a bechdel-inspired test for the news: who gets quoted, who is only spoken about, and how they're introduced.

when the news chooses who to quote, it decides whose knowledge counts. women are about a quarter of the people seen or heard in the news ([gmmp, 2025](https://whomakesthenews.org/)), and when they do appear, they're often introduced as someone's wife or mother, or by how they look. nobody counts this in their own reading, so speaking parts does.

it's a chrome extension that reads the article you're on and asks: do two named women get to speak, as themselves, and not as someone's wife or by their looks? then it keeps a running total across everything you read. one article doesn't tell you much. a few hundred do.

gender is one gap among many. who gets heard is also shaped by factors like race, class, sexuality and disability, and they rarely act alone. this counts one of them. it doesn't try to guess anything else about anyone, like their race or sexuality, because it couldn't do that honestly.

## the test

a 1985 comic strip rule by alison bechdel: a film passes if it has at least two women in it, who talk to each other, about something other than a man. tiny, blunt, and telling when you apply it to hundreds of films. speaking parts does the same thing to news. more in [docs/context.md](docs/context.md), or https://en.wikipedia.org/wiki/Bechdel_test.

it isn't the bechdel test, though. it's the idea behind it, translated for the news, so the extension calls its version **the speaking parts test**:

- "two women" stays.
- "who talk to each other" becomes "who are quoted". news articles are built from quotes, not conversations.
- "about something other than a man" becomes "in their own right": not introduced as someone's wife or mother, or by how they look. that's virginia woolf's complaint that inspired the test, women "seen only in relation to the other sex". the topic itself isn't judged. a story about a male prime minister will have everyone talking about him, and marking down the woman professor explaining his government would count against exactly the expertise this is about.

so an article lands on one of five rungs:

1. no women named
2. women named, but no speaking parts
3. a woman speaks, but through someone else
4. one woman with a speaking part
5. two women with speaking parts (passes)

fewer than two people quoted and it isn't tested.

passing is a low bar, like it was for films. an article quoting 2 women and 7 men passes, and a short one quoting 1 woman and 1 man fails. so under every result the corner box also gives the balance: "heard: 2 women, 7 men" and "voice: women 14%, men 86%"

separately, when women are a clearly smaller share of the people quoted than of the people named, it says so: "named isn't the same as heard."

across everything you've read, the full results page reduces it to three findings: how many women appear (**seen**), how many of those get to speak (**heard**), and how many are introduced through someone else or by their looks (**framed**), each next to the same number for men.

## what you see

press scan. a thin line sweeps down the page and boxes light up round every named person, and round the words that gave away their gender. yellow for women, violet for men, grey for people the text doesn't gender (in day mode, yellow becomes a deeper aquamarine, since yellow vanishes on white). solid if the article said so, dotted if it's a guess from the first name, dashed if nobody knows. red when someone's introduced as somebody's wife or mother, or by how they look.

a small box in the corner gives this article's result, and opens up for the detail. hover any highlighted name to see what decided it. the toolbar popup keeps your running tally as a small table, women and men side by side (who's named, who's heard, their share of the voice, how many of those named got to speak, how many were framed), with a little % / # switch in its corner that changes every row between percentages and plain numbers (it remembers which you picked), and a link to the full results. preferences has a night / day switch (a moon and a sun), which follows your computer until you pick one, and a larger text option that grows every box with it.

## your data

it's free, and the reading happens on your computer. your tally stays in this browser and isn't linked to you or to any account. the articles you read are never sent anywhere. the one exception is opt-in: if you turn on "look up names on wikidata" in preferences, the names of people an article doesn't gender are sent to wikidata to see if they're a public figure. nothing else goes with them. "forget my reading" clears the tally and those looked-up names.

## install (for now)

1. go to `chrome://extensions`
2. turn on developer mode (top right)
3. load unpacked, pick this folder
4. pin it. read the news.

## how it works

the short version: find the article, read it, check every claim against the page, score it, draw it, remember it. the long version is in [docs/how-it-works.md](docs/how-it-works.md), and the story of how each step was built, in plain language, is in [docs/methodology.md](docs/methodology.md).

plain rules always read the whole article. if your machine can run chrome's built-in ai, that reads it too and fills in what the rules missed. either way the ai only suggests. if it can't point at the words on the page, it doesn't count.

## the method

[docs/method.md](docs/method.md). it's the point of the whole thing. [docs/decisions.md](docs/decisions.md) says why each rule is the way it is, and [docs/future.md](docs/future.md) lists ideas that were left out on purpose, and why.

## how accurate it is

genders are predicted: from the article's own words where it says, from a first name where it doesn't. so it can be wrong, especially with gender-neutral names. gender isn't binary, though most news is written as if it is. if an article calls someone non-binary, or their name doesn't tell, they're counted as a person but not sorted into women or men.

- it's an experiment. it finds people by pattern-matching, so it misses some and invents a few. the boxes show you where.
- gender comes from the article first: a "she", a "ms", a "mother". that's a solid box.
- if the article doesn't say, it guesses from the first name: a dotted box with a "?". it only guesses when the name lists say a name goes one way at least 95% of the time, or at least 90% when both lists agree (mikel). jordan, taylor and casey don't get guessed at all, and neither do short forms that stand for both a man's and a woman's name, like sam and alex, or names that are a woman's in one country and a man's in another, like andrea and simone (women in the us, men in italy). more in [first names](#first-names).
- a "they" straight after "said" is often a group, so on its own it doesn't override a name the lists are sure about. "they" leaves someone ungendered when their name doesn't tell us, or when the article says so in words (non-binary, genderqueer...). a title or a "he" or "she" always wins over "they", and a "they" never makes a new person.
- it doesn't use what an ai model might remember about a famous name: a small model can't be checked. public figures come from a short hand-checked list, or from wikidata if you turn that on, and only count when exactly one person on wikidata has that exact name (accents aside: "arda guler" matches "arda güler"). someone the article only ever calls by their surname ("putin", "camavinga") is looked up too, but that's a guess about who's meant, so it's drawn dotted and the hover note says who it was taken for. wikidata sends back the best-known people with that surname, and the extension picks one on your computer, so the article never leaves it. first by what they do: "kane" in a match report is harry kane, because the article is full of football words and he's the footballer. otherwise by fame, but only when one is far better known than the rest (on at least 30 wikipedias, and three times as many as the next): "putin", "meloni". otherwise nobody: "clinton" in a politics article could be bill or hillary. the topic only ever picks a person, whose gender comes from their own record. it never guesses a gender from the topic: a football report can be about women. the article's own words still come first.
- a "she" or "he" is matched to the nearest likely person. usually right, not always.
- teams, places and competitions can look like names (arsenal, real madrid, the premier league). a one-word name that's also a place or a club, and anything only the ai found that looks like one, only counts as a person if the article calls them "she", "he", "mr" and so on. a club "saying" something isn't enough.
- image captions are read too, because they say who's in the picture and often give a full name the article shortens. people in a caption count as named, never as quoted, and photo credits are left out.
- quotes with unusual wording get missed.
- the article is found by looking for the biggest block of paragraph text, skipping menus, sidebars and blocks that are mostly links. an unusual page layout can still fool it.
- behind a paywall only the opening can be read. a page counts as paywalled when it says so in its hidden page info (most news sites tell google which articles aren't free) and the text looks cut off: much shorter than the word count the page gives, or under 400 words if it gives none. auto scan leaves those pages alone. scan this page still reads them, but the corner box says "opening only" and they aren't added to your total. a site that doesn't say it's paywalled gets read as if the opening were the whole article.
- authors are found from the byline, the page's author tags or an "about the author" line. some layouts get missed, and an author's gender is often a name guess too.
- the ai reader, when your chrome has one, can be wrong as well. anything it claims has to be found on the page or it's thrown out.

## try it without installing

```
node tests/run.cjs        # the reader, on some test articles
node tests/they-check.cjs # how "they", gender-neutral names and public figures are handled
node tests/merge-check.cjs    # how the ai and the rules are combined
node tests/wikidata-check.cjs # the wikidata lookup, with wikidata faked
node tests/paywall-check.cjs  # when a page counts as paywalled
node tests/reinject-check.cjs # the scripts can be loaded into a page twice
open tests/demo.html      # a fake news page, press scan
open tests/sidebar.html   # checks names in a "more stories" rail aren't read
```

## first names

when an article never says whether someone is a woman or a man ("she", "mrs", "husband"...), the extension falls back to their first name. this is the weakest kind of evidence, so it's drawn as a dotted box with a "?" and counted separately in the totals. the text always comes first.

two public lists feed it. both are built once, on your own computer, by `tools/build_names.py`, and the results are committed in `data/` so the extension works straight after cloning.

**the us list.** us social security administration baby names: every first name given to 5+ babies a year since 1880, with how many were registered as girls and boys. public domain. it knows priya, aoife, fatima, kwame, chidi, ngozi, zainab and about 28,000 more.

**the nam_dict list.** a hand-built list by jörg michael (2007-2008) of first names from about 50 countries, from the python package gender-guesser. it fills in names the us list has never seen. it's under the gnu free documentation licence, which says anything made from it has to be shared under the same licence, with credit. so names made from it live in their own file, `data/names-gfdl.js`, with the licence in `data/LICENSE-GFDL.txt`. the rest of the project isn't affected.

**getting the data**

1. us data: download "national data" from https://www.ssa.gov/oact/babynames/limits.html and unzip it into a folder called `names/` at the top of this project, so you have `names/yob1880.txt`, `names/yob1881.txt`... (the zip works too.)
2. nam_dict (optional): download https://github.com/lead-ratings/gender-guesser/blob/master/gender_guesser/data/nam_dict.txt and put it at `names/nam_dict/nam_dict.txt`.
3. run

```
python3 tools/build_names.py names
```

**what the script does**

for the us data it adds up, for each name, how many babies were registered female and male since 1940 (so it matches people likely to be in the news). 95% or more one way is "woman" or "man". anything in between (jordan, casey...) is "ambiguous" and never guessed, unless it's 90% or more one way and nam_dict says the same (mikel: 92% boys in the us, a man's name in nam_dict). jean is 95% girls in the us but a man's name in france, so nam_dict doesn't agree and it isn't guessed. one short hand-picked list sits on top (`neutralNames` in `reader/words.js`): short forms of both a man's and a woman's name, like sam (samuel / samantha) and alex (alexander / alexandra), which the us data calls boys' names but anyone can have. it's an opinion, so it's small and easy to edit. names with under 200 babies are skipped, the numbers are too small to trust.

for nam_dict it reads each line, keeps single first names, and calls a name "woman" or "man" only if all its entries agree. then the two lists are combined: if they contradict each other the name becomes ambiguous, if the us list says ambiguous it stays ambiguous, and if the us list has never heard of a name nam_dict fills the gap. the comments in `tools/build_names.py` and [docs/methodology.md](docs/methodology.md) go through it step by step.

**where things live**

```
names/                       the raw data you download. NOT in git (see .gitignore)
tools/build_names.py         the script
data/names.js                built from the us data. in git
data/names-gfdl.js           built from nam_dict. in git. gfdl licensed
data/LICENSE-GFDL.txt        the licence for the file above
```

**the limits of names, said plainly**

- names are a guess about probability, not a fact about a person. registered sex at birth isn't gender, and gender isn't binary.
- the lists are mostly american, european and asian. there's very little from africa, and many chinese, yoruba and japanese given names are missing (wei, xiaoming, olu, yuki). some of those are unisex anyway, so "unknown" is often the honest answer.
- a first name only counts when it's a first name. when an article only ever gives someone one name ("gabriel"), that name is guessed from if the lists know it as a first name, so a surname on its own ("mbappe") usually isn't. a single name that's also a place or a club (chelsea, india, madrid) is never guessed from: on its own it's as likely to be the club or the country. with a surname ("chelsea clinton") it's a first name as usual.

a woman gendered by her name counts the same as one gendered by the text when the article is scored. this is an experiment, and the guess is usually right. the popup says how much of your total was guessed, so you can decide how much weight to put on it.

## sources

what this uses, what it was inspired by, and what was looked at and left alone. full story of how the pieces fit is in [docs/methodology.md](docs/methodology.md).

**used**

- us social security administration, baby names. public domain. https://www.ssa.gov/oact/babynames/limits.html. took: the counts behind the main first-name list (`data/names.js`).
- nam_dict.txt by jörg michael, from gender-guesser. gnu free documentation licence. https://github.com/lead-ratings/gender-guesser. took: first names from about 50 countries to widen the list (`data/names-gfdl.js`). the package's code isn't used, only its data.
- compromise (npm). mit licence, copyright spencer kelly. https://www.npmjs.com/package/compromise. took: the whole library, in `lib/`, to spot names in text.
- chrome's built-in ai, the prompt api (gemini nano). https://developer.chrome.com/docs/ai/prompt-api. took: the on-device model for the second reader.

**inspired by**

- alison bechdel, "the rule", dykes to watch out for (1985), idea credited to liz wallace. https://en.wikipedia.org/wiki/Bechdel_test. took: the shape of the whole project, a tiny test applied over and over. dates and credits are in [docs/context.md](docs/context.md).
- bylines by melanie hoff and kira simon-kennedy (2017). https://github.com/melaniehoff/bylines. a chrome extension that pulls up a mock paywall after you've read 10 articles in a row written by men, to draw attention to the under-representation of women writers in major publications. took: the idea of a browser extension that makes your own reading pattern by author gender visible. no code used (it has no licence and is manifest v2). this project counts who wrote the article too, but its main question is who speaks inside it.
- blevins and mullen, "jane, john ... leslie? a historical method for algorithmic gender prediction", digital humanities quarterly (2015), and their r package. https://github.com/lmullen/gender. took: the approach of guessing gender from historical baby-name counts, and their warning that it measures sex assigned at birth and is only really useful for groups of people in the aggregate. the code here is my own, simpler version.
- global media monitoring project (gmmp, 2025), run by wacc. https://whomakesthenews.org/. its 2025 report says just a quarter of the people seen or heard in the news are women. this is the figure in the opening of this readme and in the extension's about panel. also used as a sanity check: if this tool's totals come out wildly different, look at the method before celebrating. gmmp counts the whole news ecosystem, and this counts one reader's diet, so the two shouldn't be compared directly.
- visual: @rybinfx's work on machine systems meeting the text on a page, boxes drawn round words. (also an artist who makes poems from words on webpages. name to add.)

**looked at, not used**

- wikidata given names (cc0). it has the right names (priya, aoife, kwame, chidi...) but the public server timed out on a bulk download. might come back.
- genderize.io and gender-api.com. name lookup web services. they send names off your computer and cost money past a free tier, so no. (bylines used gender-api.)
- uci "gender by name" dataset (cc by 4.0). https://archive.ics.uci.edu/dataset/591/gender+by+name. built from us, uk, canadian and australian records, so nothing beyond the us list.

## licence

not chosen yet. the one thing that's already fixed: `data/names-gfdl.js` is under the gnu free documentation licence (see above), and `lib/compromise.js` stays under its own mit licence (`lib/compromise-LICENSE.txt`).
