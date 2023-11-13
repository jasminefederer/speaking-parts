# speaking parts

a bechdel test for the news.

a chrome extension that reads the article you're on and asks: do two named women get to speak, as themselves, and not as someone's wife or by their looks? then it keeps a running total across everything you read.

one article doesn't tell you much. a few hundred do.

## what you see

press scan. a thin line sweeps down the page and boxes light up round every named person, and round the words that gave away their gender. yellow for women, violet for men, grey for people the text doesn't gender. solid if the article said so, dotted if it's a guess from the first name, dashed if nobody knows. orange when someone's introduced as somebody's wife or mother, or by how they look.

the popup keeps the total in plain sentences.

## install (for now)

1. go to `chrome://extensions`
2. turn on developer mode (top right)
3. load unpacked, pick this folder
4. pin it. read the news.

## how it works

the short version: find the article, read it, check every claim against the page, score it, draw it, remember it. the long version is in [docs/how-it-works.md](docs/how-it-works.md).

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

the name list is `data/names.js`. it's built from public data, once, on your own computer.

**where the data comes from**

us social security administration baby names: every first name given to 5+ babies a year since 1880, with how many were registered as girls and boys. public domain. it's american, but the us has a lot of names from a lot of places. (it knows priya, aoife, fatima, kwame, chidi, ngozi, zainab and about 28,000 more.)

1. go to https://www.ssa.gov/oact/babynames/limits.html
2. download "national data". you get `names.zip`.
3. unzip it into a folder called `names/` at the top of this project, so you end up with `names/yob1880.txt`, `names/yob1881.txt`... up to the latest year. (the zip itself works too.)
4. run

```
python3 tools/build_names.py names
```

**what the script does**

it adds up, for each name, how many babies were registered female and male since 1940 (so it matches people likely to be in the news). a name counts as "woman" if at least 95% were registered female, "man" if at least 95% male, and "ambiguous" otherwise (jordan, alex...). ambiguous names aren't guessed. names with under 200 babies are skipped because the numbers are too small to trust. it writes the result to `data/names.js`. the comments in `tools/build_names.py` go through it step by step.

**where things live**

```
names/             the raw ssa files. you add this. NOT in git (see .gitignore)
tools/names.zip    same, if you keep the zip. NOT in git
tools/build_names.py   the script
data/names.js      what it builds. this one IS in git, so the extension works straight after cloning
```

**the limits, said plainly**

- names are a guess about probability, not a fact about a person. registered sex at birth isn't gender, and gender isn't binary.
- the list is better at some names than others. it misses lots of chinese, yoruba and japanese given names (wei, xiaoming, olu, yuki), many of which are unisex anyway, so "unknown" is often the honest answer.
- a first name only counts when it's a first name. a surname alone is never guessed.

a woman gendered by her name counts the same as one gendered by the text when the article is scored. this is an experiment, and the guess is usually right. the popup says how much of your total was guessed, so you can decide how much weight to put on it.

## thanks

- bylines by melanie hoff and kira simon-kennedy (2017), who counted the gender of new york times authors. this counts who speaks inside the article instead.
- alison bechdel and liz wallace, for the rule.
- compromise by spencer kelly (mit licence), for spotting names.
