# how it works

## the short version (for interviews)

you press scan. a thin line sweeps down the article. behind it, boxes appear round every named person, and round the exact words that told the machine their gender: a "she", a "mrs", a "husband". a little label says who they are and whether they got to speak. a mark in the corner says where the article landed on the ladder, and the popup keeps a running total of everything you've read.

it runs a bechdel-style test: do two named women speak, as themselves, not as someone's wife or by their looks. one article failing means nothing. the total is the point.

it's free and nothing leaves your computer. if your machine can run chrome's built-in ai it uses that, otherwise plain rules. either way, every claim has to point at real words on the page or it gets thrown out. the boxes are the evidence.

## the pipeline

```
page ──> find the article ──> read it ──> verify ──> score ──> draw ──> remember
         page/find.js         ai.js or     verify.js  score.js  draw.js   chrome.storage
                              rules.js
```

1. **find the article** (`page/find.js`). news pages are mostly menus, ads and "most read" boxes. it picks the part of the page with the most paragraph text, collects the paragraphs into one long string, and keeps a map from every character back to the page, so it can draw there later.

   it also notices the author: a byline, an "author" box, page metadata. those bits stay in the text so a box can be drawn on them, but they're marked.

   **set the author aside** (`reader/author.js`). before reading, the author's byline and any "about the author" blurb are blanked out (same length, so positions still line up), so the author can't be mistaken for a source. they're read separately, gendered in the same order of trust as everyone else (text, then first name, then unknown), and saved with the article (they aren't shown in the popup's tally for now).

2. **read it**. two readers, same output:
   - `reader/ai.js` asks chrome's built-in model (gemini nano, on your machine) to list the people, copying exact words for their gender, their speech, and how they're introduced.
   - `reader/rules.js` does it with plain javascript. it uses a small free library called compromise to spot names, then simple rules: a title in front of a name, a gendered noun next to it, the nearest "she" or "he", a speech verb next to a name or a quote.

3. **verify** (`reader/verify.js`). the important bit. it checks every claim against the page, using the word lists in `reader/words.js`. a gender word has to be on our lists and actually on the page. speech has to contain a speech verb. then it decides gender the same way for everyone: the text first (solid box), the first name second (dotted), otherwise unknown (dashed).

4. **score** (`reader/score.js`). puts the article on the ladder of the speaking parts test:
   1. no women named
   2. women named, but no speaking parts
   3. a woman speaks, but through someone else
   4. one woman with a speaking part
   5. two women with speaking parts (passes)

   fewer than two people speaking = not tested. `SP.verdict` writes the headline ("FAILS the speaking parts test"), and `SP.gap` checks for "named isn't the same as heard".

5. **draw** (`page/draw.js`). the scan line and the boxes, in a see-through layer over the page. the page itself is never edited. the author gets a box with an inverted "author" label so it can't be read as a speaking part.

6. **remember** (`page/main.js`). one line per article goes into chrome's local storage: the rung and the counts. the popup adds them up into sentences.

## the other files

- `background.js`: lights up the toolbar icon on article pages, loads the reader into a tab when you press scan, and runs auto mode.
- `page/detect.js`: auto mode only. a tiny script on every page that only calls for the reader if the page looks like an article.
- `popup/`: the popup.
- `data/names.js` and `data/names-gfdl.js`: the first-name lists (us data, and nam_dict). built by `tools/build_names.py`. the second one is gfdl licensed, see `data/LICENSE-GFDL.txt`.
- how each step was built and why: [methodology.md](methodology.md).
- `tools/make_icons.py`: draws the toolbar icons.
- `tests/`: `node tests/run.cjs` runs the rules reader on the test articles. `node tests/ai-check.cjs` feeds the verifier fake ai answers, lies included. `tests/demo.html` is a fake news page that runs the real thing without installing it. `tests/sidebar.html` checks that names in a "more stories" rail next to the article aren't read (open it in chrome: it says pass or fail).

## words you might get asked about

- **manifest v3**: the current format for chrome extensions. `manifest.json` says what the extension is and what it's allowed to do.
- **content script**: javascript an extension puts into a web page. ours goes in only when you press scan (or in auto mode, on articles).
- **service worker**: the extension's background script. no window, wakes up when needed.
- **activeTab**: a permission that lets the extension read the current tab only after you click it. that's why there's no scary warning at install.
- **shadow dom**: a sealed-off bit of page. our boxes live in one so the news site's styles can't mess them up.
- **on-device model**: the ai runs on your computer, not a server. free, private, a bit slower.

## the python bits

the extension is javascript because that's what chrome runs. python is used for the jobs you do once, on your own computer:

- `tools/build_names.py` turns public baby-name data into the first-name list.
- `tools/make_icons.py` draws the icons pixel by pixel.

both only use python's standard library, so there's nothing to install.
