# the method

the method is the point. do not weaken it to make the code easier or the results look nicer. if a rule changes, write down why in [decisions.md](decisions.md).

the rules below are a starting point. they will get tuned once we see real results (if everything passes, or everything fails, the test isn't telling us anything). tuning is fine. quietly dropping a rule is not.

## 1. only the page counts as evidence

every claim the machine makes has to point at real words on the page. a name, a "she", a quote, a "wife of". if it can't point at the words, it doesn't get counted.

this is also the visual idea: the boxes are the evidence.

## 2. how someone gets a gender

in order of trust:

1. **the text says so.** pronouns that refer back to them (she, her, he, him), honorifics (ms, mrs, miss, mr, sir, dame, lady, lord), gendered nouns attached to them (mother, wife, actress, chairman, grandmother...). the words that did it get boxed too. drawn as a solid box.
2. **a known public figure.** if the text doesn't say, but the person is on the hand-checked list (`data/people.js`) or, when the lookup is turned on in preferences, is the only person by that exact name on wikidata. drawn as a solid box, because it's about this person, not everyone with their first name. a public figure listed as non-binary stays ungendered. this comes after words like "non-binary" in the article, but before "they", so an article calling a known woman "they" still counts her as a woman.
3. **the name suggests it.** if the text never says, we fall back to the first name, using a free name list that ships inside the extension. drawn as a dotted box, and counted separately so the totals can say how much was guessed. the lists have to be sure: 95% one way in the us records, or 90% when the world list agrees. someone the article only ever calls by one name ("gabriel") is guessed from that name, unless it's also a place or a club ("chelsea", "india"), which on its own is as likely to be the club or the country.
   last of all, a surname the article never gives a first name for ("putin") can be looked up on wikidata, when that's turned on. it's a guess about who the article means, so it's dotted too. it picks between the well-known people with that surname by what they do ("kane" in a match report is the footballer), or else by fame when one is far ahead (30+ wikipedias, three times the next), or else nobody. the topic picks a person, never a gender: a football report can be about women.
4. **unknown.** unfamiliar name, or initials only, or the text uses they/them. drawn as a dashed box. not forced into either column.

name guesses count the same as text-gendered people for the ladder (see decisions.md), but they're drawn differently and the popup always says how many people were gendered by the text, by name, or not at all. gender isn't binary and the machine's confidence isn't either. say so, lightly.

why not just guess from names like bylines did: because then the tool measures a name database, not the article. the article's own choices (does it call her "mrs", does it introduce her as someone's mother) are exactly what we're critiquing.

## 3. who speaks

someone has a speaking part if the article gives them words:

- direct quotes attributed to them ("...," she said / said patel / patel told the bbc)
- reported speech with a speech verb (patel said that..., according to patel, patel argued, warned, added, explained...)

being named is not speaking. being pictured is not speaking. image captions are read, so the people in them count as named (they're who you see), but nothing in a caption counts as speech. captions are read after the article, so they don't interrupt it: a caption naming a woman between "marsh said" and "she told the bbc" doesn't take marsh's "she".

## 4. how she's introduced

for each woman who speaks, check whether she speaks as herself:

- **through someone else**: introduced as someone's wife, mother, daughter, widow, girlfriend, partner ("his wife, jane", "jane, the mother of...", "mum-of-two jane")
- **by how she looks**: appearance words near her name on introduction (blonde, glamorous, stunning, petite, leggy, age-defying...)

if either is true, she's flagged. she still counts as speaking, but not as herself.

## 5. the ladder

each article lands on one rung:

1. no women named
2. women named, but no speaking parts
3. a woman speaks, but through someone else (or her looks)
4. one woman with a speaking part (as herself)
5. **two women with speaking parts (as themselves). passes.**

this is called the speaking parts test, not the bechdel test. it's after bechdel, but it counts who gets quoted, not who talks to whom.

### named isn't the same as heard

a second line, separate from the ladder. it shows when women's share of the people quoted is 15 or more points below their share of the people named. only checked with 4+ people named and 2+ quoted, because with fewer, one quote swings the numbers too much. an article can pass and still get it.

## 5b. the author (saved, but not part of the ladder or the tally)

the person who wrote the article is not a source. they never get a speaking part and never move the ladder.

they are counted anyway, because who writes is part of the pattern. found from the page only: the byline, an "about the author" blurb, or the page's own metadata (author tags). gendered in the same order of trust as everyone else: a he/she or title in the blurb (solid box), else the first name (dotted, with a "?"), else unknown (dashed). drawn with an "author" label so it can't be mistaken for a speaking part.

authors are saved with each article, but they aren't in the popup's tally for now: the three findings don't use them. see future.md.

limits: bylines come in a hundred layouts and some are missed. a metadata-only author has no box because there's nothing on screen to point at. a news agency or desk ("staff", "the associated press") is skipped on purpose. several authors are each counted.

## 6. solo sources aren't scored

if fewer than two people speak in the article, it's marked "solo source, not scored". no pass, no fail. a short piece quoting one person isn't a crime.

but every speaking part still goes into the running total. one man quoted in one article is fine. one man quoted in forty articles is the pattern, and the total is where it shows.

## 7. the running total

stored locally in the browser, never sent anywhere. kept per article (url, site, date, ladder rung, counts) so it can be added up:

- articles read / scored / passed
- speaking parts: women, men, unknown
- women named vs women who speak
- women introduced through someone else
- how many genders came from the text vs from names

## 8. the ai suggests, the text decides

two readers produce the same output:

- **chrome's built-in ai** (gemini nano, on-device, free) when the machine can run it
- **plain javascript rules** when it can't, or when it fails

both go through the same verifier: every name, pronoun, quote and framing phrase they return must be found in the page text, or it's thrown away. so the ai can't invent a quote and get a box for it.

the ai also lists teams, places and competitions as people now and then ("arsenal", "real madrid", "premier league"). so someone only the ai found, whose name is one word, ends in a place or an organisation, or has a word like "league" or "cup" in it, only counts if the article genders them ("she", "mr", "his"). the rules reader gets the same check for one-word names that are places or clubs ("chelsea", "madrid") and names where every word is a place ("aston villa"). a name that starts with a first name ("helen marsh", "india hicks") is never taken for a place.

in test mode both can run on the same page and the disagreements get logged. that's how we tune.

## known limits (say these out loud, don't hide them)

- pronoun resolution is heuristic. "she" usually means the last named woman, not always.
- name lists are western-skewed. that's why name guesses are drawn differently and counted separately.
- quote detection misses unusual phrasing.
- the machine will be wrong sometimes. when it is, the boxes show you where. that's part of the piece.
