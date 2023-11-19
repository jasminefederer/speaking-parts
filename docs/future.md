# ideas for later

things that came up and were left out on purpose, with why. not a to-do list.

## left out because they cut against the point

- **links to the "best" and "worst" articles.** the vision says it's not a scorecard for journalists, and single articles are allowed to be what they are. a "worst article" link is naming and shaming, and the reader is pattern-matching, so a wrong reading would look like a verdict. and it isn't clear what "good" would even mean: more women quoted isn't automatically a better article.
- **results by outlet.** same problem: it turns into a scorecard for publications.
- **a list of every article read, with its verdict.** same again.

## left out because they don't serve the finding yet

- **results over time** (is my reading changing?). maybe once people have months of reading saved.
- **export my data** (a csv file). useful for research or teaching, not for the everyday tool.
- **word shares, averages, the ladder spread** in full results. true, but they don't add to the three findings (seen, heard, framed).

## method ideas that need more care first

- **framed by character, not just looks.** words that diminish someone's personality or competence ("feisty", "bubbly", "shrill", "hysterical", "bossy", "ditzy"). it fits the point (things that make women smaller), but the list is much more a matter of opinion than looks words, and many of the words are used neutrally too ("emotional speech", "a determined campaign"). only worth doing with a published word list to cite, and checked against real articles for false alarms. it would go in method.md and decisions.md.
- **spoken on behalf of.** someone else speaking for her ("her husband said she was devastated", "friends say she", "a spokesperson for her family said"). it fits the point, but it's hard to catch reliably: it needs to know who "she" is, and spokespeople speak for powerful men all the time without it diminishing anyone. high risk of counting the wrong thing. would need its own test articles first.

- **using what the ai knows about famous people.** an article that calls taylor swift "they" and never says "she" currently leaves her not gendered, because the name taylor is unisex. the idea: let the ai say "that's a famous woman". left out on purpose, for three reasons. it breaks the method's one rule (only the page counts as evidence: the ai suggests, the text decides). a small on-device model's memory of who someone is, and how they identify, is exactly the kind of uncertain claim that should count as not gendered. and the people most likely to be called "they" in print include famous people who use it (sam smith, demi lovato), so the rule would override the way they describe themselves. also rarely needed: an article about swift almost always says "she" somewhere, and that decides it from the text. if this is ever revisited it needs a source that isn't a model's memory, and no lookup that sends names off the computer.

- **authors in the tally.** the popup used to have an "authors" setting: how many authors you've read by gender, and women's share of speaking parts when a woman wrote the article vs a man. retired because the three findings (seen, heard, framed) and the vision don't use it, and it was a setting most people wouldn't find or understand. authors are still read and saved with every article (name, gender, how sure), so nothing is lost. full results now ends with a small "authors" section (women and men as a share of the bylines you read, never part of the test). still to do: the good version is one optional sentence at the end of full results once there are a few articles of each kind ("when a woman wrote the article, women were 31% of speaking parts. when a man did, 22%.").

## interface ideas

- **a setting for how the corner box starts** (small, full or hidden), and a "put it back in the corner" button.
- **the side panel** instead of a tab for full results. sleeker, but it squeezes the article narrower.

- **who the journalist went to.** "told the bbc" or "told me" means the reporter chose that person and asked them. a quoted post or a line from a speech was just found. counting the two apart would show whose knowledge journalists actively seek out, which is close to the heart of the vision. left for later: first the reader has to catch every voice reliably, and the split needs its own careful word list ("told me", "told the bbc", "in an interview with", "speaking to").

- **who the story is about.** in a story about a male prime minister, every source, women included, talks about him. the bechdel test's "about something other than a man" doesn't translate to news as a per-article check (it would mark down women experts for commenting on power), but there's a real pattern behind it: who the news is about, as opposed to who gets to talk. it could be counted separately one day, from who's named most and who the headline is about.
