# speaking parts

a bechdel test for the news.

a chrome extension that reads the article you're on and asks: do two named women get to speak, as themselves, and not as someone's wife or by their looks? then it keeps a running total across everything you read.

one article doesn't tell you much. a few hundred do.

## the bechdel test

the test first appeared in 1985 in alison bechdel's comic strip "the rule", part of dykes to watch out for. one woman says she only goes to a film if it has at least two women in it, who talk to each other, about something other than a man. the other says that's fairly strict, but good. they can't think of a film that qualifies, and go home together. the strip was collected in a book in 1986 and posted on bechdel's blog in 2005.

bechdel credits the idea to her friend liz wallace, a karate training partner whose name is on the cinema marquee in the strip, and has said she's pretty sure wallace was inspired by virginia woolf's a room of one's own (1929). bechdel has said she prefers "the bechdel-wallace test".

it works because it's tiny and dumb and applied over and over. one film failing it means little. the pile of films failing it means a lot. speaking parts borrows that logic for news. (it's also a blunt tool, with plenty of criticism. that's in [docs/context.md](docs/context.md), along with the woolf link and some numbers.)

all of the above is from https://en.wikipedia.org/wiki/Bechdel_test, which cites the original sources.

## what you see

press scan. a thin line sweeps down the page and boxes light up round every named person, and round the words that gave away their gender. yellow for women, violet for men, grey for people the text doesn't gender. solid if the article said so, dotted if it's a guess from the first name, dashed if nobody knows. orange when someone's introduced as somebody's wife or mother, or by how they look.

the popup keeps the total in plain sentences.

## install (for now)

1. go to `chrome://extensions`
2. turn on developer mode (top right)
3. load unpacked, pick this folder
4. pin it. read the news.

## how it works

the short version: find the article, read it, check every claim against the page, score it, draw it, remember it. the long version is in [docs/how-it-works.md](docs/how-it-works.md), and the story of how each step was built, in plain language, is in [docs/methodology.md](docs/methodology.md).

it's free and it all happens on your computer. if your machine can run chrome's built-in ai, it uses that. if not, plain rules. either way the ai only suggests. if it can't point at the words on the page, it doesn't count.

## the method

[docs/method.md](docs/method.md). it's the point of the whole thing.

## try it without installing

```
node tests/run.cjs        # the reader, on some test articles
open tests/demo.html      # a fake news page, press scan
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

for the us data it adds up, for each name, how many babies were registered female and male since 1940 (so it matches people likely to be in the news). 95% or more one way is "woman" or "man". anything in between (jordan, alex...) is "ambiguous" and never guessed. names with under 200 babies are skipped, the numbers are too small to trust.

for nam_dict it reads each line, keeps single first names, and calls a name "woman" or "man" only if all its entries agree. then the two lists are combined: if they contradict each other the name becomes ambiguous, if the us list says ambiguous it stays ambiguous, and if the us list has never heard of a name nam_dict fills the gap. the comments in `tools/build_names.py` and [docs/methodology.md](docs/methodology.md) go through it step by step.

**where things live**

```
names/                       the raw data you download. NOT in git (see .gitignore)
tools/build_names.py         the script
data/names.js                built from the us data. in git
data/names-gfdl.js           built from nam_dict. in git. gfdl licensed
data/LICENSE-GFDL.txt        the licence for the file above
```

**the limits, said plainly**

- names are a guess about probability, not a fact about a person. registered sex at birth isn't gender, and gender isn't binary.
- the lists are mostly american, european and asian. there's very little from africa, and many chinese, yoruba and japanese given names are missing (wei, xiaoming, olu, yuki). some of those are unisex anyway, so "unknown" is often the honest answer.
- a first name only counts when it's a first name. a surname alone is never guessed.

a woman gendered by her name counts the same as one gendered by the text when the article is scored. this is an experiment, and the guess is usually right. the popup says how much of your total was guessed, so you can decide how much weight to put on it.

## sources

what this uses, what it was inspired by, and what was looked at and left alone. full story of how the pieces fit is in [docs/methodology.md](docs/methodology.md).

**used**

- us social security administration, baby names. public domain. https://www.ssa.gov/oact/babynames/limits.html. took: the counts behind the main first-name list (`data/names.js`).
- nam_dict.txt by jörg michael, from gender-guesser. gnu free documentation licence. https://github.com/lead-ratings/gender-guesser. took: first names from about 50 countries to widen the list (`data/names-gfdl.js`). the package's code isn't used, only its data.
- compromise (npm). mit licence, copyright spencer kelly. https://www.npmjs.com/package/compromise. took: the whole library, in `lib/`, to spot names in text.
- chrome's built-in ai, the prompt api (gemini nano). https://developer.chrome.com/docs/ai/prompt-api. took: the on-device model for the second reader.

**inspired by**

- alison bechdel, "the rule", dykes to watch out for (1985; book 1986; blog 2005), idea credited to liz wallace, with a link back to virginia woolf. https://en.wikipedia.org/wiki/Bechdel_test. took: the shape of the whole project, a tiny test applied over and over. dates and credits follow the wikipedia article, which cites neda ulaby (npr, 2008), tad friend (the new yorker, 2011) and bechdel's own blog.
- bylines by melanie hoff and kira simon-kennedy (2017). https://github.com/melaniehoff/bylines. a chrome extension that counted the gender of new york times authors. took: the idea of a browser extension keeping a personal running count of gender in your reading. no code used (it has no licence and is manifest v2). this project looks at who speaks inside the article instead of who wrote it.
- blevins and mullen, "jane, john ... leslie? a historical method for algorithmic gender prediction", digital humanities quarterly (2015), and their r package. https://github.com/lmullen/gender. took: the approach of guessing gender from historical baby-name counts, and their warning that it measures sex assigned at birth and is only really useful for groups of people in the aggregate. the code here is my own, simpler version.
- global media monitoring project (gmmp), run by wacc. https://whomakesthenews.org/. its 2025 report says just a quarter of the people seen or heard in the news are women. took: a sanity check. if this tool's totals come out wildly different, look at the method before celebrating.
- visual: @rybinfx's work on machine systems meeting the text on a page, boxes drawn round words. (also an artist who makes poems from words on webpages. name to add.)

**looked at, not used**

- wikidata given names (cc0). it has the right names (priya, aoife, kwame, chidi...) but the public server timed out on a bulk download. might come back.
- genderize.io and gender-api.com. name lookup web services. they send names off your computer and cost money past a free tier, so no. (bylines used gender-api.)
- uci "gender by name" dataset (cc by 4.0). https://archive.ics.uci.edu/dataset/591/gender+by+name. built from us, uk, canadian and australian records, so nothing beyond the us list.

## licence

not chosen yet. the one thing that's already fixed: `data/names-gfdl.js` is under the gnu free documentation licence (see above), and `lib/compromise.js` stays under its own mit licence (`lib/compromise-LICENSE.txt`).
