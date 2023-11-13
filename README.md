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

## better first-name guesses

download "national data" from https://www.ssa.gov/oact/babynames/limits.html, then

```
python3 tools/build_names.py path/to/names.zip
```

## thanks

- bylines by melanie hoff and kira simon-kennedy (2017), who counted the gender of new york times authors. this counts who speaks inside the article instead.
- alison bechdel and liz wallace, for the rule.
- compromise by spencer kelly (mit licence), for spotting names.
