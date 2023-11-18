# methodology

how speaking parts was built, step by step, in plain language. the "why" is in [vision.md](vision.md), the rules themselves are in [method.md](method.md). this is the story of how those rules became code, so you can tell it in an interview.

where an idea or a dataset came from someone else, it says so here, and the full list with links is in the sources part of the [readme](../README.md).

## step 1. the question

can a tiny, dumb test, run over and over, make a pattern visible that you can't see in one article?

that's the bechdel test's trick. so the first decision was to copy the shape of it: a few simple yes/no questions, asked of every article, with the answers added up.

## step 2. what to count

a bechdel test for film asks: two women, who talk to each other, about something other than a man.

news isn't a conversation, so we changed the questions. the closest thing to "talking" in an article is **being quoted**. so:

1. are two women named?
2. do they speak (are they quoted, or is something they said reported)?
3. do they speak as themselves, not introduced as someone's wife or mother, and not by how they look?

the ladder (no women / named but silent / speaks through someone else / speaks as herself / two women speak as themselves) is just those three questions with more rungs, so a failing article still tells you how far it got.

an article where fewer than two people speak at all isn't scored. one source isn't a crime. but the speaking parts still go into the running total, because the pattern is in the total.

## step 3. the rule that stops it being a guess

the machine never decides someone is a woman without pointing at words on the page. a "she". a "mrs". a "husband". a "mum-of-two". those words get boxed on screen, so you can see the evidence.

this rule is why the boxes exist. they aren't decoration, they're the machine showing its working.

## step 4. finding the article on the page

web pages are mostly not the article. menus, adverts, "most read", comments.

`page/find.js` looks for the part of the page with the most paragraph text and pulls the paragraphs out into one long string. it also keeps a map from every character back to the exact bit of the page it came from, so later, when the reader says "characters 120 to 131 are a name", we can find those characters on screen and draw a box round them.

## step 5. finding people

this is the part of the work that would normally need machine learning.

the plain version (`reader/rules.js`) uses a small free library called **compromise** to spot names. it's rule-based: it knows what names look like and that capitalised words after "said" are usually people. we added our own checks on top, because it misses some names and invents others:

- headlines in Title Case ("Chancellor Sets Out Plan") are skipped, they look like names but aren't
- a title in front ("Dr", "Councillor"), a speech verb after, or a role ("the chancellor, Helen Marsh,") are clues that two capitalised words are a person
- places and organisations ("Downing Street", "Bank of England") are screened out with a list

## step 6. working out gender, in order of trust

1. **the text says so.** a title in front (ms, mr, sir, dame), a gendered noun next to the name (actress, husband, mother), or a she/he that refers back to them. solid box.
2. **the first name suggests it.** only when the text says nothing. dotted box with a "?". see step 7.
3. **nobody knows.** dashed box. this includes anyone the text calls non-binary ("non-binary", "genderqueer"...), and anyone called "they" whose first name doesn't tell us either way.

pronouns are the fiddly bit. to decide who a "she" means, the rules look back up to two sentences for the last named person who doesn't clash (not a "mr", not already known as a man). it's a guess, and we say so. pronouns inside quotation marks are skipped, because a "she" said by someone else isn't about the speaker.

## step 7. the first-name lists

when the text doesn't gender someone, the first name is the backup. this is the weakest evidence, so it's drawn differently and counted separately.

two public lists, both built by `tools/build_names.py` and shipped as files in `data/`:

- **us social security baby names** (public domain). for each name we add up how many babies since 1940 were registered girls and boys. 95% or more one way = woman or man. anything in between (jordan, casey) is "ambiguous" and never guessed, unless it's 90% or more one way and nam_dict says the same (mikel). on top of that there's one short hand-picked list (`neutralNames` in `reader/words.js`) of short forms that stand for both a man's and a woman's name (sam, alex, max, jo, jess, nic, nat, sasha), because the us data calls them boys' or girls' names but anyone can have them. they're never guessed. names with fewer than 200 babies are skipped, the numbers are too small.
- **nam_dict by jörg michael**, from the python package gender-guesser. a hand-built list of first names from about 50 countries, which fills in names the us list has never seen (lots of european, middle-eastern, indian and east-asian names). it's under the gnu free documentation licence, so the names made from it live in their own file, `data/names-gfdl.js`, with the licence beside it.

how the two are combined:
- us list is sure and nam_dict agrees: nothing to do
- us list is sure but nam_dict says the opposite: the name becomes ambiguous
- us list says ambiguous: stays ambiguous
- us list has never heard of it: nam_dict fills the gap

the honest limits: it's mostly american, european and asian data, with very little from africa. registered sex isn't gender. a name is a probability, not a fact. that's why guesses are dotted, and why the popup says how much of your total was guessed.

one decision to know about: a woman gendered by her name counts the same as one gendered by the text when an article is scored. it's an experiment and the guess is usually right. if the results ever look inflated, that's the first thing to tighten.

## step 8. who speaks

someone has a speaking part if the article gives them words.

- **quotes.** find everything inside quotation marks, then look just after the closing mark for a speech verb and a name: `"...," she told the BBC`, `"...," said Patel`. or just before the opening mark: `Patel said: "..."`. if a quote has no attribution at all it's given to the last speaker, if they spoke in the same or the previous paragraph and nobody else has been named since. (news writing does this a lot.)
- **reported speech.** `Reeves said that...`, `according to Tom Hughes`. only a list of strong verbs count here. "laughed" next to a quote counts, "laughed" on its own doesn't.

being named isn't speaking. being pictured isn't speaking.

we also count the words inside each person's quotes. "who spoke" and "who got the words" can tell different stories.

## step 9. how she's introduced

for each person, in the first two mentions only:

- **through someone else:** a word from the "through" list (wife, widow, mother, mum-of-two, daughter, girlfriend...) attached to their name, or the tabloid way of leaving the name out: "the mum-of-two said".
- **by their looks:** a word from the looks list (blonde, glamorous, petite...) just before the name, or in the little aside after it.

these get orange boxes with a label: "introduced as husband", "described by looks".

## step 10. the second reader, and the checker

the plain rules are predictable but limited. chrome has a small ai model built in (gemini nano) that runs on your own computer, free and private. it's better at "which she is this" and "who does this quote belong to".

but ai can make things up. so we built the checker first (`reader/verify.js`) and made it the only way anything gets onto the page:

- the ai has to **copy exact words** from the article
- we then look for those words on the page ourselves. not there, or nowhere near the person? thrown out.
- gender words have to be on our own word lists. the ai saying "he" about Sam doesn't matter if the article never says it.
- then the same decisions are made, in the same order, for both readers.

so the ai suggests, the text decides. we tested this by feeding the checker fake ai answers with deliberate lies in them (an invented quote, a pronoun that isn't there, a person who doesn't exist). all three were thrown out.

if the ai isn't available on your computer, or it fails, the plain rules take over, and the popup says which is happening.

## step 11. scoring

`reader/score.js` takes the checked people and puts the article on the ladder. a pass needs two women who speak, with no "through someone else" and no looks flag. solo sources aren't scored. the counts (who spoke, who got words, who was flagged, how many genders came from text or names) go into the total.

## step 12. drawing it

`page/draw.js`. one idea: a thin line sweeps down the article, and boxes light up behind it.

- colour is gender (yellow women, violet men, grey not gendered, orange flags)
- line is how sure (solid, dotted, dashed)
- nothing on the page is edited. the boxes live in a see-through layer on top, inside a "shadow dom" so the news site's styles can't leak in. (editing a news page's text can break sites built with react and similar.)
- labels that would overlap slide along to the right.
- if you've asked your computer for less motion, the boxes just appear.

## step 13. remembering

one line per article goes into chrome's local storage: the address, the rung, and the counts. never the article text, never sent anywhere. reading the same article twice replaces its line instead of counting twice. the popup adds the lines up into sentences.

## step 14. testing it

- `node tests/run.cjs` runs the plain reader over short test articles written to hit specific cases (tabloid, science, solo source, title-case headline) and prints what it found.
- `node tests/ai-check.cjs` pretends to be the ai, lies included, to prove the checker catches them.
- `tests/demo.html` is a fake news page running the real code, for looking at the visuals.
- screenshots of the demo page found real layout problems (labels piling up, outlines vanishing on white pages), which got fixed.

what hasn't been tested yet: lots of real articles from real sites, and the built-in ai with the real model. that's the next stage, and the point of it is to find the method's weak spots and tune it, and to write down what changed in [decisions.md](decisions.md).

## what isn't solved

- pronouns are guessed. "she" usually means the last named woman, not always.
- quotes with unusual phrasing get missed.
- names: see step 7.
- it only reads english.
- a page written by many people (a wiki article) has no single author, so none is looked for.
- finding the author depends on the page marking them up (a byline, an author box, metadata). some layouts will be missed, and an author found only in metadata has no box. it also can't tell whether a quote is real, only that it is a quote.
- gender isn't binary. the tool has three outcomes for gender (woman, man, not gendered). it doesn't try to hide that.

## words you might get asked about

- **rule-based vs machine learning:** the plain reader is rules a person wrote. the ai reader is a model that learned from lots of text. we use both, and compare them.
- **on-device model:** runs on your computer, not a server. free, private, slower.
- **verifier / grounding:** checking a model's answer against the source text, so it can't invent things.
- **content script:** javascript an extension puts into a web page.
- **manifest v3:** chrome's current extension format.
