# decisions

newest at the bottom. one line of why for each.

**2026-12-10. gender comes from the text first, names second, unknown third.**
names alone measure a name database, not the article. but text-only left too many people unknown to be useful, so name guesses are allowed, drawn dotted and counted separately.

**2026-12-10. box style = how sure, colour = gender.**
solid: the text says so. dotted: guessed from name. dashed: unknown. women and men get different neons. no pink/blue.

**2026-12-10. solo sources aren't scored.**
an article where fewer than two people speak gets no pass or fail. its speaking parts still count in the total. the pattern lives in the total, not in single articles.

**2026-12-10. a ladder, not just pass/fail.**
no women / named but silent / speaks through someone else / speaks as herself / two women speak as themselves (pass). gives the total something to say even if almost everything fails.

**2026-12-10. chrome built-in ai first, javascript rules as fallback, one verifier for both.**
free and on-device either way. the ai only suggests; anything it claims has to be found in the page text or it's dropped.

**2026-12-10. no author gender.**
that's bylines' territory, and articles rarely gender their own author. (superseded, see the author entry at the bottom.)

**2026-12-10. click to scan by default, auto-scan is opt-in.**
the toolbar icon lights up on article pages (no permissions needed). the popup offers "scan this page", with a small toggle underneath for "scan every article automatically". turning that on asks chrome for site access at that moment. in auto mode pages are scanned quietly and only a tiny corner mark appears; clicking it plays the scan.

**2026-12-10. nothing leaves the browser.**
no servers, no api keys, no analytics. the reading history is stored locally.

**2026-12-10. no code from bylines.**
it has no licence, it's manifest v2 (chrome no longer runs those) and it wouldn't parse as written. credited as inspiration.

**2026-12-10. no code from the first draft either.**
the earlier version used the paid claude api with a key, which breaks "free". kept: the acid yellow, the little `woman` label and its glow-in animation, jetbrains mono. old files are in `old-draft/` until you delete them.

**2026-12-10. the ai runs straight in the page (content script). no offscreen document.**
chrome's docs don't say which extension contexts can use the prompt api; it's on the open web from chrome 148, so the content script should see it. if it doesn't, the rules run. simpler to explain than an offscreen relay. revisit if testing shows it's never available there.

**2026-12-10. the model download only happens when you ask.**
it's a few gigabytes. there's a "download it" link in the popup; scanning never triggers it.

**2026-12-10. singular they is a verifier rule, not a reader rule.**
"sam okafor ... said they were worried" leaves sam ungendered (dashed, with "they" boxed), whichever reader ran. the name doesn't overrule the text.

**2026-12-10. headlines in title case are skipped when looking for new names.**
"Chancellor Sets Out Plan" kept turning into a person. people in headlines are nearly always in the body too.

**2026-12-10. first-name list: us social security data, 95% one way, at least 200 births since 1940.**
names below 95% (jordan, casey) stay unknown. (this entry used to say there was a hand-made ambiguous list keeping sam and alex unknown too. there never was one. see the entry on the 95% rule further down.) us data is a known skew; that's why guesses are dotted and counted separately. you download the zip by hand (their site blocks scripts).

**2026-12-10. boxes are drawn in a separate layer, the page is never edited.**
editing the page (wrapping names in tags) can break news sites built with react and friends. a see-through layer on top can't.

**2026-12-10. name and evidence boxes get a faint neon fill.**
acid yellow outlines disappear on white pages. the fill makes them read like highlighter.

**2026-12-10. overlapping labels slide right.**
dense text made labels pile up. sliding them along looks like a row of readouts, which suits the machine.

**2026-12-10. quoted words are counted too.**
"who spoke" and "who got the words" can tell different stories. the popup shows both.

**2026-12-10. a name-guessed woman counts towards a pass.**
priya, amira etc are gendered by their first name (dotted box) and count exactly like a text-gendered woman for the ladder. it's an experiment and the guess is usually right. not hidden: the popup shows how much of the total was guessed, and the readme and the popup's "about" say so. if results look inflated, tighten this first (only pass when both women are gendered by the text).

**2026-12-10. us ssa names stay the base list. a wider list is a maybe.**
tried wikidata (cc0): it has the right names (priya, aoife, kwame, chidi...) but the public query server times out on a bulk download, so it'd need a slow, polite paged fetch. ssa already gets 21 of 30 test names incl. south asian, arabic, irish, igbo and ghanaian ones; the misses (wei, olu, yuki) are mostly unisex or not first-name-like. gender-guesser's nam_dict is gfdl (copyleft), so not bundled. revisit if real articles show too many grey boxes.

**2026-12-10. the raw name data is gitignored, the built list is not.**
names/ is 9mb of someone else's data you can re-download. data/names.js is small and the extension needs it.

**2026-12-10. popup has a small "about".**
a quiet link in the footer. click or hover: what it is, that names are a guess, link to the repo (hidden until REPO_URL is set in popup.js).

**2026-12-10. nam_dict (gender-guesser's data) is used, in its own file.**
the first-name list was missing too many names (european, middle-eastern, indian, east asian). nam_dict is gfdl, which means anything derived from it must be shared under gfdl with credit, so it lives in data/names-gfdl.js with data/LICENSE-GFDL.txt beside it, and the us-data file stays clean. non-commercial use doesn't change that; the share-alike condition is what matters. merge rules: both sure and agree = nothing to add; both sure and disagree = ambiguous; us says ambiguous = stays; us has never seen the name = nam_dict fills in (and a mixed nam_dict entry never overrides a sure us verdict). coverage on a 38-name test went from 21 to 28.

**2026-12-10. one sources list, in the readme.**
used / inspired by / looked at and not used, with what was taken from each. docs/references.md only keeps notes that don't belong there.

**2026-12-10. bechdel dates and credits follow the wikipedia article, and a context doc was added.**
strip 1985, book 1986, blog post 2005, liz wallace, woolf's a room of one's own (1929). docs/context.md holds the woolf link, the criticisms and some numbers on representation, all marked as "per the article". the gender gap tracker is deliberately not cited (it wasn't a source).

**2026-12-10. the old first-draft folder is `old-draft/`, not `_old/`.**
chrome refuses to load an extension whose folder contains any name starting with an underscore.

**2026-12-10. old first-draft files deleted.**
the first draft (old-draft/) was removed after the new build was working. they were never part of the new build. if you need them back, they're your original files from the first session, which you'd have to recover from your own backup.

**2026-12-10. the author is counted, as a separate tally.**
authorship is a real signal for this experiment, so the "no author gender" call is reversed. the author is found from the page (byline, "about the author" blurb, page metadata), gendered in the same order of trust as everyone else (text first: a he/she in the blurb, solid; first name second, dotted; else unknown) and drawn with an "author" label that looks different from a speaking part. the author is not a source: they're taken out of the text before the reader sees it, never count as a speaking part, and never touch the ladder or pass/fail. they get their own line in the total, and the popup compares how many women are quoted in articles written by women vs men. names still never leave the computer, so no lookup services.

**2026-12-10. the author blurb was being read as a silent man.**
"about the author: joshua carroll is a writer and journalist" sits inside the article text, so the reader found a named man who never speaks and boxed him as "man? · silent". bylines and bios are now set aside before reading. the bio rule is deliberately narrow (a line that starts with a name, then "is/was ...", with a job word like writer or editor, and either a known author's name, an "about the author" heading, or one of the last two lines) so a source introduced as "x is a journalist" mid-article isn't swallowed.

**2026-12-10. the 95% rule is the only rule for name guesses. no hand-picked unisex list. disclosed instead.**
sam and alex are over 95% boys in the us data, so they get guessed as men. a hand-picked list of "unisex" names would just be our opinion (why sam and not charlie?), and the 95% rule fits in one sentence. so instead of patching it, it's disclosed: hovering a "woman?" or "man?" label explains the guess, and the popup's about section is now "about & limits", a short list of what the machine can get wrong (name guesses, us/european skew, they and non-binary, pronouns, missed quotes, authors, the ai reader). it stays folded away so the rest of the ui stays quiet. only the label can be hovered, never the box, so the page underneath still works.

**2026-12-10. authors are found by ranking signals, not by taking any name near the word "author".**
the page's own tags are the most dependable and work the same on any site: structured data (json-ld, people only, so a publisher listed as the author is ignored), meta tags, rel=author, and a link to an author page (/author/, /contributors/, /profile/...) that sits outside the article's paragraphs. byline class names and "by x" text are weaker because every site names things differently, and an "about the author" blurb is the weakest. each author keeps which signals found them and a confidence: high (the page's tags and the words on screen agree), medium (one of them), low (only a blurb in the text). checked on a real new yorker article, where all four signals agreed, and on bechdel's own blog, which publishes no author at all, only commenters' names, which are ignored.

**2026-12-10. "no author found" is counted, not hidden.**
a blog post with no byline used to just show nothing, which would quietly skew the author percentages. the corner chip now says "written by: no author found" and the popup counts those articles separately. it's not the same as "not gendered", which means we found the author but couldn't tell.

**2026-12-10. name threshold stays at 95%.**
checked against the us data: 90% would guess 886 more names (+2.8 points of people covered), mostly ones where about 1 in 10 went the other way (logan, cameron, courtney, jean...). a wrong guess about someone's gender is worse here than a grey box. revisit once we've counted how many real authors come out grey. paid name services (gender-api) are out: they cost money and send names off the computer.

**2026-12-10. it's called the speaking parts test, and a fail says what failed.**
"fail." on its own in the popup read like the extension had broken. and it isn't really the bechdel test (that asks if two women talk to each other about something other than a man; this counts who gets quoted). so the verdict is now "PASSES / FAILS the speaking parts test", verb in caps, and the bechdel test is credited as the starting idea in the about panel and readme. the ladder was reworded to match: "women named, but no speaking parts", "one woman with a speaking part", "two women with speaking parts". "solo source, not scored" became "NOT TESTED: fewer than two people speak". the rules behind each rung didn't change.

**2026-12-10. "named isn't the same as heard".**
a second line next to the verdict, for when women get named and then not asked. it shows when women's share of the people quoted is 15+ points below their share of the people named, with at least 4 people named and 2 quoted (with fewer, one quote swings it). it's separate from pass/fail, so an article can pass and still get it. 15 points is a judgement call, not from a study. revisit once there's a real reading history to check it against.

**2026-12-10. the popup was cut down.**
the corner box gets a heading: "this article's speaking parts, counted:". in the popup, settings (reader choice, the chrome ai status and download, forget my reading, version) fold away behind a "settings" link. auto-scan stays on the main view. about is a panel over the popup, cut to a few lines plus a link to the repo, and the full "what it can get wrong" list moved to the readme. it adds one line: gender is one gap among many, and race, class, sexuality and disability aren't counted. "compare both (test mode)" is gone from the menu: it only printed to the console. tests/demo.html still uses it.

**2026-12-10. the corner box is about this article only, and starts small.**
the running total lives in the popup only, so the same numbers aren't said twice. the box opens on click to a full view, and – shrinks it back. × hides the box and the boxes on the page. the popup's "this page" line then offers "show on page", which scans again (a few seconds) to bring it back. the box sits in the browser's top layer (a popover), so cookie bars and other pop-ups can't cover it. drag it anywhere; the position is kept in settings.

**2026-12-10. hover notes are drawn like the interface, not the browser's grey tooltip.**
a black readout joined to the thing by a dotted line in its colour, and on the page the text types itself in (instant with reduced motion). the "woman?" / "man?" note dropped its "more under about & limits" line, which no longer exists. the popup's "how sure is this?" uses the same style, without the typing.

**2026-12-10. the popup shows the headline numbers, and the rest opens on "more numbers".**
the main view is: articles read and passed, the women/men split of speakers, and the words share. the rest (named, through someone else, looks, who wrote it, the woman-author comparison) is behind "more numbers". the genders breakdown is a hover note.

not built yet: a setting for where the box starts (small, full or hidden), and a "reset its position" control.

**2026-12-10. no "more numbers" fold, and authors get their own section.**
the popup's total is one list again: articles passed, the women/men split of speakers, the quoted-words share, named vs got to speak, and through-someone-else / looks when there are any. the percentage line for authors ("written by: women 67%...") is gone: an article has an author, or a few, not a percentage of one. authors are now a quiet section at the bottom of the tally, counted one by one ("authors you've read: 3 women, 0 men"), with the woman-author vs man-author comparison under it once there's enough to compare. the version line was dropped from settings, and the about link now reads "see more on github" with the logo.

**2026-12-10. settings is a panel like about, and the reader menu is gone.**
the reader is always chrome's built-in ai if the computer can run it, the rules if not. no menu to choose from. settings now holds one plain line about it ("for more accurate results, download chrome's built-in ai to this computer. it's free, a few gb, and only once.", or a note that this computer can't run it) and "forget my reading". settings and about both open as panels over the popup, so the main view is the scan, this page, the tally, auto-scan and two links. an old saved reader choice is cleared when the popup opens so it can't stick with no way to change it. `tests/demo.html` still sets 'rules' and 'compare' directly for testing.

**2026-12-10. authors are behind an "authors" link, the "not tested" count is gone from the tally, selected text is hot pink.**
"authors" sits next to "how sure is this?" and opens the author lines in place, closed by default. "N not tested (fewer than two people speak)" was dropped from the popup's total: "1 of 2 passed" already says it counts tested articles, and the corner box still says NOT TESTED on a page where it applies. selected text in the popup is hot pink (#ff2e93) with white letters. the page's own text selection is not touched: nothing on the page is changed.
README: the bylines credit was wrong. its repo describes a mock paywall after 10 articles in a row by men, not a running count of authors' gender. fixed.

**2026-12-10. the popup shows the tally, the page shows the article.**
the popup no longer repeats this page's verdict ("show on page" is gone too: pressing scan draws it again). this article's numbers live in the corner box, the running tally lives in the popup. authors are off by default and turned on with a checkbox in settings ("show who wrote what i've read in my tally"). the title is bigger and brighter, and settings and about open below it, with one × at the top, so the name never disappears.

**2026-12-10. "forget my reading" is "reset my tally", and it asks first.**
the link sits under a plain line saying what it does ("clears the running count of every article you've read so far."). clicking it shows "this sets your tally back to zero and can't be undone." with "yes, reset" / "cancel" in the panel, instead of the browser's confirm box.

**2026-12-10. selected text is hot pink in the corner box too.**
the full corner box's text can be selected (pink with white letters, same as the popup). to keep that possible, only the verdict line drags the full box. the small one-line box still drags from anywhere, since there's nothing in it to select.

**2026-12-10. back to "forget my reading", with a short warning.**
the link says "forget my reading" again. the plain explanation sits behind the click, not under the link, so the panel stays quiet: "this clears the running count of every article you've read, and can't be undone." with "yes, forget it" / "cancel".

**2026-12-10. three layers, three jobs.**
the corner box is this article (small by default, click for detail, "–" to shrink, × when you're done). the toolbar popup is your tally (chrome closes it by itself when you go back to the page, so it can't get in the way). full results is a tab, opened from "full results →" under the tally. the corner box's full view now has one line linking the article to the pile: "across your reading: women 18% of speaking parts." (every other article you've read, so this one doesn't count twice.)

**2026-12-10. highlights stay on after a scan.**
the "boxes on/off" link is gone. × clears the page. auto mode is the exception: it still only shows the small box, and the full box has "show the highlights", because drawing on every article you open would be too much.

**2026-12-10. full results is three findings, not a dashboard.**
seen (women's share of the people named), heard (of the women named, how many got to speak, vs men), framed (of the women named, how many were introduced through someone else or by their looks, vs men). "heard" and "framed" are out of the people who appeared, because the point is that when women do appear, they're more often framed. each has a sentence and thin yellow / violet bars. the small print says how many articles it's based on and how much was guessed from names: "the more you read, the clearer the pattern." the "no charts" rule was relaxed for this page only: thin bars, no pie charts or tiles. other ideas (best / worst article links, by outlet, over time, export) are in docs/future.md with why they were left out.
each scan now saves "framed" as one count per gender (through someone else or by looks, each person once). older entries add through + looks instead, capped at the number of women named.

**2026-12-10. a shorter about.**
why it matters (with the gmmp figure), the other gaps it doesn't count, that genders are predicted and can be wrong (especially gender-neutral names), and that the tally stays in this browser. the bechdel history lives in the readme.

**2026-12-10. about, final wording.**
the gap line is a short "things like" list (race, class, sexuality and disability, often at once) so it doesn't pretend to be complete. a line on gender not being binary: "they" and unknown people are counted as people, not sorted into women or men. privacy says what actually happens: the tally stays in this browser and isn't linked to any account. the github line doesn't invite forks yet, because no licence has been chosen. the settings and about panels now grow with their text instead of scrolling inside the popup.

**2026-12-10. names from "more stories" rails were being read.**
two causes. the article finder picked whichever container had the most paragraph text, and a page's <main> contains the <article>, so <main> won and everything in it was read, rails included. it now takes the innermost container holding 80%+ of the most text. and lists of headlines (list items, headings, "read more" lines) slipped through: any block that's more than 60% link text is now skipped, since a headline pointing at another story is nearly all link and an article paragraph almost never is. more rail names were added to the skip list (trending, popular, read next, up next, more stories, teaser...). tests/sidebar.html is a page with an unmarked rail: the old code read all five rail names, the new code reads none, and the demo page still reads correctly.

**2026-12-10. every name label can be hovered.**
the note says what decided the gender (the words, quoted: 'the article says so: "she", "mrs"'; or the name guess; or "they"; or nothing to go on), then whether they got to speak (with the number of quoted words, or "named, but never quoted"), then how they were introduced, if it counts as framed. the about line is now "hover a highlighted name to see why". the gap line in about ends "and these intersect".

**2026-12-10. about: the gap line, again.**
"gender is one gap among many. who gets heard is also shaped by factors like race, class, sexuality and disability, and they rarely act alone."

**2026-12-10. "they" no longer overrides a name that tells us, and short names like sam are never guessed.**
supersedes "singular they is a verifier rule" and the "no hand-picked unisex list" entry above. two changes, both about not getting people wrong in either direction.
1. a "they" straight after "said" is often a group ("hughes said they would appeal"), so on its own it no longer overrides a name the lists are sure about. "tom hughes said they were worried" stays "man?" (dotted), and the hover note says "also followed by 'they'. that could mean a group, so the name decided." a repeated "they" does not change this: groups are referred to that way repeatedly too. "they" never makes a new person: it's only ever attached to someone already named, and a "they" in a later sentence is ignored.
2. "they" does leave someone ungendered when the name doesn't tell us (an unisex name, an unfamiliar one, initials), or when the article says so in words: non-binary, genderqueer, genderfluid, agender, enby, they/them, within 40 characters before or 120 after the name. those words are boxed as the evidence and beat the name (but not a "he", "she" or "mr" about the same person).
and a short hand-picked list (`neutralNames` in reader/words.js: sam, alex, max, jo, jess, nic, nat, sasha) is never guessed from. these are short forms of both a man's and a woman's name, so the us data's 95% rule called them one gender when anyone can be called them. this reverses "no hand-picked list" on purpose: a few names where the data is clearly misleading are worth an opinion, kept small and easy to edit. unisex names the data already catches (taylor, jordan, casey, charlie, chris, robin...) don't need listing. famous people (taylor swift) aren't handled specially: the reader only trusts the article's own words, never what a model "knows" about a name, so an article about her gets "she" from the text like anyone's.
tests/they-check.cjs checks all of this (node tests/they-check.cjs). the test articles read exactly as before.

**2026-12-10. nothing to say once chrome's ai is installed.**
settings only mentions the built-in ai when there's something to do or know (not downloaded, downloading, or this computer can't run it). once it's ready, that line is empty and hidden.

**2026-12-10. famous people aren't gendered from what the ai knows.**
asked whether an article calling taylor swift "they" should read her as a woman because the ai knows who she is. no, for now: the method only counts what's on the page, a small model's memory of a person's gender is uncertain (so it should count as not gendered), and some famous people use "they" (sam smith, demi lovato), which the rule would override. an article about her says "she" somewhere almost always, and that already decides it from the text ("woman (text)"). noted in docs/future.md.

**2026-12-10. "how sure is this?" moved from the popup to the corner box.**
it described the whole tally, but the popup is already just the headline numbers, and full results ends with how much was guessed from names. the useful version is per article: hover the count line in the corner box's full view ("2 women, 1 man, 2 not gendered", dotted underline) for "how sure: 4 gendered by the article's own words, 1 guessed from first names, 2 not gendered. gender isn't binary and neither is this machine's confidence." hover notes now have a lighter border and a soft shadow so they read as a separate layer over the page.

**2026-12-10. authors are out of the popup and settings, but still saved.**
the "show who wrote what in my tally" checkbox is gone, along with the author lines in the tally. the findings and the vision don't use authors, and the setting was confusing. every scan still reads and saves the author (name, gender, how sure), the corner box still has its per-article "written by" line, and the author is still highlighted on the page. an old saved "authors" setting is cleared when the popup opens. the idea of one sentence on full results is in docs/future.md.

**2026-12-10. about is two parts, and privacy moved to settings.**
about: why it matters, what it counts, the other gaps; then a "how it works" sub-heading over the two lines on predictions and on gender not being binary (reworded to match the "they" rules: non-binary in the article, or a name that doesn't tell). the github link just says "see more on github →". the privacy line ("your tally stays in this browser...") is in settings, above "forget my reading", since it's about the data it would delete.

**2026-12-10. readme follows the about panel, with the gmmp citation.**
the readme now opens with the same three ideas as the about panel (why it matters, what it counts, one gap among many), and the "a quarter of the people seen or heard" line is cited as (gmmp, 2025), linked to whomakesthenews.org. to stop the two repeating: the intersectionality "big one" bullet is gone (it's in the opening), "what it can get wrong" is now "how accurate it is" and starts with the about panel's two lines on predictions and non-binary people, then only the extra detail the panel leaves out (neutral names, "they", authors, page layout). privacy moved to its own short "your data" section. "what you see" now mentions the corner box, hover notes, the popup tally and the full results page. the gmmp entry under sources says it's the source of the opening figure, and that it counts the whole news ecosystem while this counts one reader's diet, so the numbers aren't comparable. the section "the bechdel test" is now "the test", since the extension doesn't claim to be it.

**2026-12-10. the about panel uses normal casing.**
the body text of the popup's about panel is now sentence case (capitals at the start of sentences, "GMMP", "GitHub", "Speaking Parts"), since it's the one place that reads as prose. the small labels (about, how it works) and the rest of the popup stay lowercase, and the docs keep their lowercase voice.

**2026-12-10. preferences, with night / day, privacy and reset.**
"settings" is now "preferences": with the ai note gone once it's installed, what's left is a few personal choices, not configuration. it has three small headings: appearance (night · day), privacy (the "your tally stays in this browser" note) and reset (forget my reading, which keeps its wording and its yes/cancel check). the "about" and "preferences" headings are the same bright as "how it works".
night is still the default. day is the same interface with the dark and light swapped, and aquamarine in place of acid yellow (yellow vanishes on white). aquamarine, not cobalt: cobalt sits too close to violet, so women and men would start to look alike. men's violet is deepened for white (`#6e4fe0`), and grey gets darker. with no saved choice it follows the computer's light/dark setting; picking night or day saves `settings.theme`. it covers the popup, the full results page, the corner box and hover notes, and the on-page boxes (so they read better on white article pages). the colour-blind note: yellow/violet is an unusually safe pair, aquamarine/violet is a bit weaker, so the labels and solid/dotted/dashed outlines stay the main cue. `popup/theme.js` is shared by the popup and results page; draw.js does the same for the page.

**2026-12-10. moon / sun, larger text, and buttons in preferences.**
night / day are now a moon and a sun instead of words, as a small two-way switch (the one in use is filled and bright). next to it is a second switch for text size: a small "A" and a big "A". larger text is about 20% bigger and saves `settings.textSize`. in the popup and the full results page the whole page scales together (css `zoom`, with the popup a little wider so it doesn't get too tall), and it eases between sizes over about .3s instead of jumping (no animation if the computer asks for reduced motion). on the page, the corner box, the hover notes and the name labels grow, and the box eases to its new size. theme.js became prefs.js, since it now handles both preferences.
"forget my reading" is an outlined button. clicking it swaps in the warning with two buttons, "yes, forget it" (orange, fills on hover) and "cancel". the wording is the same as before, and nothing is deleted until the second button.

**2026-12-10. scripts can be loaded into a page twice.**
chrome's extensions page showed errors at `reader/rules.js:1`. every scan loads the reader and drawing files into the page again (on purpose: so a page left open across an extension reload doesn't keep running the old code), but top-level `const` and `let` can't be declared twice in one page. the second load threw "Identifier 'ABBR' has already been declared" (and the same for `AI_OPTIONS`, `AUTHOR_LINK`, `CSS`), and the old copy stayed, so the re-load didn't actually replace anything. top-level declarations in rules.js, ai.js, find.js and draw.js are now `var`, which can be redeclared. `tests/reinject-check.cjs` fails if a const, let or class sneaks back in at the top level of any injected file.

**2026-12-10. hover notes rewritten in plain full sentences.**
the old notes read like generated copy: clipped fragments ("a guess, not a fact."), "x, but never x" ("named, but never quoted."), "goes to boys at least 95% of the time", and a closing aphorism on the count line. they're now what you'd say out loud, and say what they mean: "the article doesn't say, so her gender is guessed from the first name. in the name lists, at least 95% of the people called priya are women." / "counted as a man because the article uses "mr"." / "quoted for 5 words." / "this person isn't quoted anywhere in the article." / "introduced through someone else, as "husband"." the count-line note is one sentence ("gender is known from the article's own words for 4 people, guessed from a first name for 1 and unknown for 2."), and the little speaker counts read "2 women speak", not "women speaking: 2". the aphorism is gone from the box; the point lives in the about panel.

**2026-12-10. the popup tally compares women and men on every line, and the hover notes are proper sentences.**
the popup only gave women's side on most lines ("5 women named. 0 got to speak."), so there was nothing to read it against. now: speaking parts (already paired), "women got 0% of the quoted words, men 91%.", "5 women named, 0 got to speak. 23 men named, 20 got to speak.", "3 women introduced through someone else, men 0." and the same for looks. all of it was already saved, so nothing new is stored. the full results page still carries the percentages ("of the women named, X% got to speak. of the men, Y%.").
the hover notes are now written as sentences with capitals ("She's quoted for 3 words." "The article introduces her through someone else, as "wife"."), using she / he / they to match the person. the rule for copy: either proper sentences with capitals, or short lowercase fragments, never lowercase full sentences. the corner box and popup are still lowercase, in the quiet interface voice.

**2026-12-10. the author's hover note is only about their gender, and the notes are wider.**
over an author's name the note ended with "wrote this article. authors aren't counted as speakers." the first half had no subject and the second half was about the tally, not about the name being hovered. the "author" label on the box already says who they are, so the author's note is now just how their gender was decided. the name-guess sentence is shorter too: "The article doesn't say, so this is a guess from the first name. In the name lists, at least 95% of the people called Lucy are women." hover notes can be up to 300px wide (was 240px), so they break into fewer, longer lines.

**2026-12-10. more of the ways news gives people a voice count as speaking.**
tested on a bbc politics article (israel's new prime minister) full of people asked to comment. the rules reader missed most of them. what changed in reader/rules.js:
- after a closing quote, the verb can be up to the end of the sentence, past a name and an aside: `..." Jenny Reich, who supports one of Netanyahu's allies, told me.` it stops at a new paragraph, so the next paragraph's "said" isn't taken for this quote.
- an aside can name someone else. the reader now looks past nearer names to the one the aside belongs to, instead of giving up because "Netanyahu's" was closest to "told".
- little words between a name and its verb are fine: "Eisenkot has said", "he had also told".
- '"...," he told me' goes to the person who spoke last, if "he" fits them and they spoke in this paragraph or the one before. before, it went to whoever was named last, which was usually someone named inside the quote.
- names inside someone's quote never catch a "she" or "he" from outside it.
- "said Anshel Pfeffer" is enough to know Anshel Pfeffer is a person, even when the first name isn't on any list.
- "calling" counts next to a quote: 'Netanyahu, in his outgoing address, calling the coalition "a government of fraud and lies"'.
on the pasted text it went from "one woman with a speaking part" (jenny reich silent, eisenkot silent, pfeffer missing, shapira's words given to netanyahu) to "two women with speaking parts": jenny reich and suzie navot, against four men, with nevo cohen and anshel pfeffer found but not gendered (neither first name is on the lists). the article isn't on file (it's the bbc's), so `tests/articles/09-commentators.txt` is a made-up article with the same patterns; it went from "women named, but no speaking parts" to passing. the other test articles read exactly as before.

**2026-12-10. a list of known public figures, checked before a first-name guess.**
`data/people.js` maps a full name to a gender ('woman', 'man' or 'nonbinary') and where that came from. it's used only when the article doesn't say. it comes after words like "non-binary" in the article, and before "they" and the first-name guess, because it's about this person, not everyone with the name. so an article that calls taylor swift "they" still counts her as a woman, and a public figure the list knows is non-binary stays ungendered even if their first name suggests otherwise. a person found this way gets a solid box (it's as sure as the article saying it), counts as "known" in the per-article tally, and their hover note says so: "The article doesn't say, but he's listed as a man in a list of public figures that was checked by hand."
for now it has two hand-checked entries, anshel pfeffer and nevo cohen, from the bbc article above; the user looked both up. the plan is to fill the same list from wikidata, shipped inside the extension (no names sent anywhere). `tests/they-check.cjs` has three new cases for it, using made-up names.

**2026-12-10. both readers run, and the share of people quoted sits under every result.**
on the bbc article the sweep line said "reading · ai" and finished fast: when chrome's ai was there, only the ai read the article, and the small on-device model missed most of the people. now the rules always read the whole article, and the ai, if it's there, fills in what they missed (SP.mergeReadings in verify.js): people the rules didn't find, speech for someone the rules found silent, gender words for someone the rules found none for. everything still goes through the verifier. the sweep says "reading · ai + rules". `tests/merge-check.cjs` checks the merge with a made-up ai reading.
the test was also passing an article quoting 2 women and 7 men, which reads as "this is fine". the bechdel test was always a low bar, and this one is a count, so it rewards long articles (1 woman and 1 man fails). talked through whether the article should fail because the women talk about a man (the prime minister): no. the clause is translated as "in their own right" (woolf's point), and the topic isn't judged, or women experts get marked down for commenting on power. so the test stays as the hook and gets reworded as a translation in the readme and about panel, and the full corner box always gives the share under the result: "women: 2 of the 9 people quoted, and 14% of the quoted words". "who the story is about" went into future.md.

**2026-12-10. public figures can be looked up on wikidata (opt-in).**
the "nothing you read is sent anywhere" line was our own rule, so it could change. preferences has a "public figures" switch, off by default: "look up names on wikidata". turning it on asks chrome for access to wikidata.org, the same way auto-scan asks for its access. when it's on, after a first reading, the people the article doesn't gender (and the author) are looked up by full name, from the background script, and the article is checked again. only names are sent. a name counts only if exactly one human on wikidata has that exact name or alias, so a common name can't pick the wrong person. wikidata's "female" and "trans woman" count as women, "male" and "trans man" as men, and anything else (non-binary, genderqueer...) leaves them ungendered. answers, misses included, are kept for 30 days so each name is looked up once; "forget my reading" clears them too. the hand-checked list in data/people.js still comes first. the hover note says where it came from: "The article doesn't say, but he's listed as a man on Wikidata (Israeli journalist)." showing the description lets you see which person it matched. the privacy line now says the articles you read are never sent anywhere, and the switch's own line says it sends names, nothing else. `tests/wikidata-check.cjs` checks it against a faked wikidata.

**2026-12-10. the extension description says "bechdel-inspired".**
the description in `manifest.json` (what chrome shows on chrome://extensions and any store listing) and the readme's opening line said "a bechdel test for the news", which suggests it is the bechdel test. it now says "a bechdel-inspired test for the news", which matches the readme's own account of the test as a translation.

**2026-12-10. the description uses a colon and "gets quoted".**
the description is one thought with a list after it, so the full stop became a colon. "who speaks" could read as "who talks to each other", which is the film test, so it's now "who gets quoted", which is what the test counts. the readme's opening line matches.

**2026-12-10. version back to 0.1.0.**
the manifest said 0.2.0 since the version was shown in the popup footer (since removed). the first commit had 0.1.0, which is the version the extension was first tested under in chrome, so it's back to 0.1.0 until there's a release to version against.

**2026-12-10. a pass over the whole interface before sharing it.**
asked for an honest, critical review of the copy and layout, then made all of it except the licence.
- **corner box (full view):** was seven lines saying who was quoted three times ("two women with speaking parts", "women: 2 of the 8 people quoted", "2 women, 6 men"). now: the verdict; the rung only when it doesn't pass (on a pass it just repeats the rule); "quoted: 2 women, 6 men" (hover for how sure); "quoted words: women 12%, men 81%"; the "named isn't the same as heard" line when it applies; "written by a woman (guessed from her name)". the "across your reading" line went: it counted your other articles, so it could say 0% while the popup said 12%, and the popup owns the running total anyway. lines are fragments with no full stops, by the copy rule. the full box has a minimum width so the verdict stays on one line.
- **popup:** a tagline under the name, "who gets quoted in the news you read", so a first-time user knows what it's for. the sentences became a small table, women and men side by side: quoted, quoted words, got to speak (2 of 5 named, 14 of 33), framed (introduced through someone else or by their looks, each person once). the row labels have hover notes. the first line says how many were tested, so "1 of 3" next to "4 articles" makes sense. "not gendered" moved out of the headline numbers; it's still on full results.
- **one vocabulary:** quoted, quoted words, got to speak and framed mean the same thing in the box, the popup and full results. full results keeps seen / heard / framed as section headings, with bars labelled the same way as the popup's rows, and its sentences are fragments too.
- **preferences:** the chrome ai note and the wikidata switch are both about accuracy, so they sit together under "accuracy". the wikidata line is shorter.
- **about and readme:** the first sentence was "who gets quoted decides whose knowledge counts", which the user found hard to read. now: "when the news chooses who to quote, it decides whose knowledge counts." the second paragraph is a little shorter.

**2026-12-10. asking "forget my reading" doesn't resize the popup, and the confirm isn't orange.**
the warning and its two buttons are taller than the "forget my reading" button, so swapping them in made the popup grow. the button and the warning now sit in the same spot (stacked in one grid cell, one hidden at a time), so the space is always held for the taller one. measured: the panel is the same height before and after clicking. "yes, forget it" was orange, which isn't in the colour scheme. it's now yellow in night mode (aquamarine in day), with the same outline-then-fill hover as the other buttons, and "cancel" stays plain white (dark in day). orange stays only for what it means on the page: introduced through someone else, or by their looks.

**2026-12-10. every hover note in the popup and the corner box uses the instant readout.**
the labels in the popup's tally (quoted, quoted words, got to speak, framed) had hover notes written as the browser's own `title` tooltip: slow to appear and grey, unlike the black readout on the page. the popup now has the same readout (a black box joined to the label by a dotted line, text typing in, all at once under reduced motion), and anything with a `data-gloss` gets one: the tally labels, the moon / sun and the A / A switches, and the popup's ×. the corner box's +, – and × and "show the highlights" link also used native titles, so they use the page readout too. it's placed from the body's own offsets, not screen rectangles, so it lands in the right spot when the popup is zoomed for larger text. the tally notes are proper sentences with capitals ("Of the women named, how many were quoted. Same for the men."), the short icon labels are lowercase fragments.

**2026-12-10. preferences and about have a way back.**
the only way out was a small dim × in the corner, which didn't read as "go back". it's gone. each panel's heading is now the way back: "← preferences" and "← about", a link in the same place as the title of the panel, with a "back to the tally" hover note. Escape does the same.

**2026-12-10. the popup is always as tall as what's showing.**
the main view had a fixed minimum height (380px), so it had empty space under the tally, and preferences and about were laid over it, so about (619px) went past chrome's 600px popup limit and scrolled. now preferences and about replace the main view instead of covering it (the name stays at the top, and the "← preferences" / "← about" link sits where the tagline was), with no minimum height, so chrome sizes the popup to exactly what's there. the popup is 20px wider (320px) and the larger-text layout wider again (400px), which brings about under the limit with room to spare. measured: main 349px, preferences 459px, about 571px; with larger text 419, 514 and 560px.

**2026-12-10. the scan line is slower and says "scanning".**
the line that runs down the article while it's read went by in about a second and said "reading · ai" or "reading · rules", which was too quick to follow and named the machinery instead of what's happening. it now says "scanning…" while the article is read, and moves slowly up and down the article (3.6 seconds each way, easing in and out) until the reading is done. then it makes one last pass from top to bottom, taking between 3.5 and 8 seconds depending on how long the article is, and each person is highlighted as the line reaches them, with the label counting them ("scanning · 3 people found"). a soft trail follows behind the line, in yellow at night and aquamarine in day mode. with reduced motion there's no line and everything appears at once, as before.

**2026-12-10. a football report: teams counted as people, players left ungendered.**
a bbc match report (all men, so a test of the machinery more than of the ladder) came back "quoted: 0 women, 3 men", with arsenal, madrid and the premier league counted as people without a gender, and gabriel, camavinga, arda guler and mbappe left ungendered. six things changed:
- the corner box now says who was **named** as well as who was quoted ("named: 0 women, 14 men", then "quoted: 0 women, 3 men"). the boxes on the page are everyone named, but the box only gave the quoted count, so the comparison that was missing was the one the highlights were showing. the hover note on "named" says how sure the genders are.
- **image captions are read.** they were skipped along with the pictures, but a caption says who's in the picture ("Kylian Mbappe celebrates…"), and often gives the full name the article shortens to "Mbappe". people in captions count as named (they're who you see) and are never quoted: main.js drops any speech found in a caption. credits ("Image source, Getty Images", "Photograph: Jane Doe/Reuters") and the hidden "Image caption," label screen readers hear are left out, and so is any text a site hides with a "visually hidden" class. captions are read after the article, not where they sit on the page, so they don't break it up: a caption naming a woman between "Marsh said" and "she told the BBC" was taking marsh's "she".
- **one name, guessed from.** an article that only ever says "Gabriel" never gave a first name, so nothing was guessed. now a single name is guessed from if the name lists know it as a first name. dotted, as any name guess, and the hover note says it's the only name the article uses. surnames on their own ("Mbappe") mostly aren't in the lists, so they mostly stay ungendered.
- **teams and places aren't people.** "Arsenal" and "Real Madrid" came from the ai (the rules don't find them, and the ai is told to leave out organisations and places, but the small model doesn't always). so someone only the ai found, whose name is one word, ends in a place or an organisation, or has a word like "league" or "cup" in it, now only counts if the article genders them. a speaking part isn't enough, because clubs "say" things. the rules reader gets the same check for one-word names that are places or clubs, and for names where every word is a place ("Aston Villa"). names that are also places, like chelsea and india, were the worry: "Chelsea" alone isn't guessed as a woman (a new hand-picked list, `alsoPlaces` in words.js, of first names that are also places, clubs and companies), and "Chelsea" called "she" still counts. with a surname they're first names as usual: "India Hicks", "Chelsea Clinton". the language library tags "Helen Marsh" as a place too, so a name that starts with a first name is never taken for one.
- **wikidata ignores accents.** the lookup was on, and wikidata does find "Arda Güler, Turkish association football player" for "Arda Guler", but the exact-name check threw it away because ü isn't u. accents are now taken off both before comparing (and ı, ø, ł, đ, æ, ß, which have no accent to take off, are swapped for plain letters).
- **the author line names an author it can't gender.** "written by someone not gendered" read oddly and hid who it had taken for the author. now, for an author the lists don't know: "written by Umir Irfan (gender not known)" (since added to the hand-checked list).

also, a capitalised pair with no other clue is now taken as a person when its surname speaks on its own somewhere else in the article ("Tobi Ashworth won it late on" … "Ashworth told BBC Sport"). before, ashworth wasn't found, and his quote went to the manager quoted before him. a made-up match report (tests/articles/10-match-report.txt) and new checks in tests/merge-check.cjs and tests/wikidata-check.cjs cover all of this. the other test articles read exactly as before.

**2026-12-10. mikel, surnames on wikidata, and one more hand-checked name.**
- **90% when both name lists agree.** mikel was never guessed: 92% of the us babies called mikel since 1940 were boys (about 1,000 were girls), under the 95% line. lowering the line to 90% everywhere would have made 862 more names guessable, including jean as a woman (a man's name in france), and cameron, blake and jude as men. so the line is 90% only when nam_dict, the world list, says the same with nothing mixed: 174 names, mikel among them (62 women's, 112 men's), and jean, francis and cameron stay unguessed. the us list file is unchanged; the names both lists agree on are in names-gfdl.js ("agreed"), since they're made partly from nam_dict. the hover note now says which list a guess came from: "In US birth records, at least 90% of the people called Mikel are men, and a list of names from around 50 countries agrees." (it used to say "at least 95%" even for names only the world list knows, which has no percentages.)
- **surnames on wikidata.** "Putin" and "Camavinga" were never looked up, because only full names were sent. an exact search on a surname isn't safe: the only person wikidata calls just "Meloni" is a florentine painter. so a surname is searched against everyone whose name ends in it, and the best-known one is taken (by how many wikipedias have a page on them), only when they're far ahead: at least 30 wikipedias, and three times the next person. checked on the real wikidata: putin, camavinga, saka, mbappe (without the accent) and meloni come back right; kane, swift, harris, johnson and trump give no answer, because more than one famous person has them, and no answer is better than the wrong one. it's still a guess about who the article means, so it's drawn dotted like a name guess, counted as guessed, comes after "they" and the name lists, and the hover note names who it was taken for ("The best-known person called Putin on Wikidata is Vladimir Putin (President of the Russian Federation)"), so a wrong match is visible. at most 10 surnames a page. requests now carry an `Api-User-Agent` header saying what the extension is, as wikimedia asks; nothing about the reader is in it.
- **umir irfan** added to the hand-checked list as a man: the author of the bbc match report. the name lists don't know "umir", and he isn't on wikidata.

**2026-12-10. which person a surname means, and andrea and simone.**
- **context picks a person, never a gender.** the question was whether the article's topic could help: more sure "Gabriel" is a man in a men's football report, less sure in a beauty piece. guessing a gender from the topic would build in the very assumption this is meant to question: a women's football report would come out wrong, and so would a man quoted in a beauty piece. so the topic is never used for that. it's used for something narrower: when a surname on its own belongs to more than one well-known person, which one the article means. wikidata now sends back the five best-known people with that surname, with what each one does, and the page picks (SP.pickSurname, verify.js), so the article never leaves the computer. first by field: a hand-picked list (`fields` in words.js) of what people do and the words articles about it use (footballer: goal, striker, league...). the person whose field has 3+ different words in the article, and three times as many as anyone else's, is picked. then by fame, as before. then nobody. on the real wikidata, "kane" in a match report now finds harry kane (it found nobody before, because carol kane, kane the wrestler and bob kane are all well known too); in a sentence about a film it still finds nobody, because kane the wrestler is also an actor, and two people fit equally. "clinton" in a politics article finds nobody: two politicians. gabriel isn't affected: a single first name is guessed from the name lists, and the lists already say gabriel. the hover note says which way it picked: "Of the well-known people called Kane on Wikidata, Harry Kane (English association football player) is the one whose work fits this article."
- **andrea, simone and michele are never guessed.** the us records call them women's names, but in italy they're men's (andrea pirlo, simone inzaghi, michele ferrero), and the news covers both. the lists only catch that when the world list disagrees outright, and for these it's mixed. a small hand-picked list, `crossNames` in words.js, like `neutralNames`. jean, nicola and daniele were already left unguessed by the lists.

**2026-12-10. no trail behind the scan line.**
the soft band of colour that followed the line looked muddy, so it's gone. the line is a single glowing line again, still slow and eased, still saying "scanning…" and then counting the people it finds.

**2026-12-10. "the beautiful game" isn't about anyone's looks.**
a football piece had jose mourinho marked "described by looks". the rule for tabloid stand-ins ("the blonde said…", "the stunning brunette, 34,…") took "the beautiful" in "what the beautiful game should be" as one, and gave it to the last person named. now a looks word that describes the noun straight after it ("the beautiful game", "the blonde wig") isn't a stand-in for a person, while "the blonde said" and "the blonde actress" still are. the word after it is read in its phrase, because the language library takes "game" on its own for a verb.

**2026-12-11. "Madrid" boxed as a man called eduardo.**
the same football piece had every "Madrid" boxed as a man, with a hover note about the first name eduardo. the ai had most likely given a name with the club attached ("Eduardo Camavinga (Real Madrid)" or similar), and the ai reader took the last capitalised word as the surname, so "Madrid" became eduardo's surname and every mention of the club became him. two fixes: the ai's names are cleaned first (only the run of capitalised words before any bracket, comma, dash or "of", and after any "'s": "Real Madrid's Eduardo Camavinga" is "Eduardo Camavinga"), and someone only the ai found has to be on the page as one name, first name then surname, with at most two words between ("Eduardo" and "Madrid" each being somewhere in the article isn't enough).

**2026-12-11. a tag pointing new people to the accuracy settings.**
chrome's built-in ai and the wikidata lookup both make the reading more accurate, and both are off until you choose them, tucked away in preferences, so someone who just installed it would scan with the simpler rules and never know. now a small neon tag sits after "preferences" on the main view ("2 to set up", or "1 to set up"), with a hover note saying what the two things are. the ai only counts while chrome says it can be downloaded: if it's installed, downloading, or the computer can't run it, there's nothing to do. the tag stops showing once preferences has been opened twice, whether or not you turned anything on, so it doesn't nag. inside preferences the "accuracy" heading gets a matching tag, "works best with both on" ("works best with wikidata on" on a computer that can't run the ai), which stays while one of them is still off.

**2026-12-11. home and preferences are the same height.**
sizing the popup to exactly what's showing (2026-12-10) meant it jumped every time you went between the main view and preferences, which felt worse than a bit of empty space. so this goes partway back: the main view and preferences now share one height, the taller of the two, and the popup only changes size for about, which still needs the room. it isn't a fixed number like the old 380px. popup.js shows each view for an instant, reads its height, and keeps the larger one as the body's min-height, and it measures again whenever something changes either view's height (the tally, the ai line, the text size, the font loading). the cost is empty space under the main view, most of all before anything's been read. measured: home and preferences 460px, about 571px.

**2026-12-11. the hover note doesn't repeat "silent".**
the note on a name's label ended with "He isn't quoted anywhere in the article." or "She's quoted in the article.", which the label above it already says ("man · silent", "woman · speaks"). those lines are gone. "She's quoted for 34 words." stays, because the label doesn't give the number.

**2026-12-11. labels and notes that cover the article.**
on a page with tight lines (a bbc match report), nearly every name label sat on the words above its name, sometimes on another name, so you couldn't check it, and the hover note then covered the names below. three changes:
- **pointing at a label makes it see-through.** it becomes a faint dotted outline while the pointer is on it, so the words under it can be read. this is the fix for everything the next change can't avoid, like plain words the reader didn't box.
- **labels slide off other names.** a label already slid right to clear other labels. now it also slides to clear any name box, but never past the end of its own name (a label that drifts away from its name stops looking like it belongs to it). if it can't clear the boxes within that, it stays where it was and the hover does the work. boxes are measured from their own numbers, not from where they're drawn, because a box still animating in is drawn bigger.
- **the note goes in the margin.** the note for a name's label now sits to the right of the paragraph the name is in, level with the label, narrowed to fit, with a short dotted stub pointing back at it (a line all the way across the text would cover more than it helps). if the right margin is under 170px it tries the left. if neither has room (a narrow window, or text running edge to edge) it sits above the label, over the line the label already hides, instead of below it, where it used to cover the name and the lines after it. the corner box's notes are unchanged. the margin is judged from the paragraph's edge rather than the article's, since the article's box often includes empty space beside the text and sidebars.
- **arda guler** added to the hand-checked list as a man, under both spellings ("guler" and "güler"), because the list is matched on the exact name and the match report doesn't gender him.

**2026-12-11. the footer sits at the bottom of the popup.**
now that the main view and preferences share a height, the empty space under the tally looked like leftover room. the footer (the auto-scan checkbox, preferences and about) is pinned to the bottom edge instead, so the space reads as a gap between the tally and the controls. the checkbox moved with the links, since they share a footer and a rule above them. measured: the popup is still 460px for the main view and preferences, and 571px for about.

**2026-12-11. the way back is a small arrow in the footer.**
the "← preferences" and "← about" links at the top of each panel were doing two jobs: naming the panel and going back. the heading is now plain text ("preferences", "about"), and the way back is a small ← on the bottom line, under the same rule as the main view's footer: alone in preferences, and to the left of the github link in about. hovering it says "back to the tally", and escape still goes back. the footer costs about 40px, so measured heights are now 502px for the main view and preferences (they share one height, see above) and 578px for about, still under chrome's 600px limit (larger text: 471px, 473px for about, shown at 1.2x zoom).

**2026-12-11. "back to the tally" wrapped its last word out of the box.**
the popup's hover notes are measured in whole pixels (offsetWidth rounds down), then fixed at that size so the text can type itself in. a short note like "back to the tally" is a fraction of a pixel wider than that once the letter-spacing is added up, so "tally" dropped to a second line and hung out of the bottom of the box. the measured size now has one pixel of slack, which fixes it for every popup note, not just this one.

**2026-12-11. no rule above the footer.**
the line above the footer (the auto-scan checkbox, preferences and about, and the back arrow in the panels) is gone. the footer sits at the bottom edge without it, so the line was only repeating what the position already says. the line between the scan button and the tally stays.

**2026-12-11. hover notes go back to below the label (the margin idea is out).**
the notes had moved into the margin beside the paragraph. it kept them off the article, but it put them far from the label they belong to, so they're back where they were: just below the label, or above it if there's no room below. the see-through label on hover and the labels sliding off other names stay, since those are how you read what a note or a label is covering. the code for the margin, the short dotted stub and the paragraph lookup is gone.

**2026-12-11. "Madrid" boxed as a man called eduardo, for real this time.**
the 2026-12-11 fix cleaned names the ai gave back, but the rules reader was making the same mistake. in "Eduardo Camavinga's Madrid side pressed high", the pass that looks for runs of capitalised words (the one that finds names the language library misses) took "Camavinga's" as an ordinary capitalised word and carried on into "Madrid", making a three-word name, "Eduardo Camavinga Madrid", with first name eduardo and surname Madrid. every "Madrid" in the article was then a man called Eduardo, guessed from the first name, and the hover note said so. a possessive now ends a name: the run of capitals stops after any word ending in 's. so "Eduardo Camavinga's" is the name and "Madrid" is left alone, and "Real Madrid's Eduardo Camavinga" now finds eduardo camavinga as its own name rather than throwing the whole run away because of "Real". a new check in tests/merge-check.cjs runs the real rules reader on that sentence. the ten sample articles read exactly as before.

**2026-12-11. preferences spread evenly down the popup.**
the four groups (appearance, accuracy, privacy, reset) and the footer arrow are spread evenly between the top and bottom of the popup, with a gap never smaller than 14px. the empty space that used to sit under "forget my reading" (held back for the warning that replaces the button) is gone: the popup is now always tall enough for preferences with the warning open, measured with the warning showing, and in the usual state that extra room is shared out between the groups. the button and the warning now take turns (one is hidden outright) instead of being stacked in the same spot. measured: main view and preferences 515px, about 577px (larger text, shown at 1.2x zoom: 484px for all three, about 580px on screen).

**2026-12-11. the corner box says "expand" and "minimise".**
the hover notes on the corner box's + and – buttons said "open it up" and "make it smaller". they now say "expand" and "minimise".

**2026-12-11. the scan has an animation, and the flag colour is red.**
on the `scan-animation` branch the scan plays effects over the article while it's read: crawler boxes round words, letters that lift and scramble, words flicking inverted, a few letters falling, a few words hopping. the line itself is invisible and moves at half speed, and the effects are turned down (about 40% as common and as big as the full-strength versions). there's no separate sweep any more: the animation plays while the page is read, for at least as long as the old sweep took (3.5 to 8 seconds from when reading began), then the boxes come in together, top to bottom, and the corner box follows. so a scan is never longer than it was. preferences has "play the scanning animation": off gives the old plain line, with boxes lighting as it passes. people who've asked for less motion still get no animation. the demo page (`tests/demo.html`) has a panel to try every look and combine them: it isn't in the real extension.
the orange for "introduced through someone else / described by looks" is now red (`#ff3b30`, day `#d92b20`). orange sat too close to the acid yellow of women's boxes, and the labels often sit side by side. coral looked pink, and green and cyan were too near yellow and blue.

**2026-12-11. wikipedia has no author, and "authority" isn't "author".**
the philosophy article on wikipedia said "written by Czech Republic (gender not known), İslâm Ansiklopedisi (gender not known) and a man (guessed from his name)". none of those are people. the page-finder looks for anything with "author" in its class, and wikipedia's "authority control" box (the strip of library catalogue links at the bottom: GND, BnF data, Japan, Czech Republic, Yale LUX...) is called `authority-control`. it read the link labels as bylines, and "Yale" as a man's first name. two changes: "authority" is skipped, and pages written by many people (anything built on mediawiki: wikipedia and its sister sites, fandom) get no author at all, since there isn't one. the corner box says "no single author: written by many people" for those, and "no author found" anywhere else that has no clearly named author.
the corner box also now always names the author when it does find one: "Kate Example (a woman, guessed from her name)". before, it only gave the name when the gender wasn't known, so "a man (guessed from his name)" left you guessing who it meant.

**2026-12-11. × hides the result, and the popup can bring it back.**
closing the corner box by accident threw the whole result away, so the only way back was to read the article again. now × only hides the box and the highlights, and the result stays in memory for as long as you stay on that page. open the extension popup and it says "you hid this page's result. show it again", which puts everything back straight away, with no new read. scanning again, or leaving the page, forgets it as before. (also fixed in the same go: opening the full corner box threw an error, because it looked up the article to check for a wiki page without having it to hand.)

**2026-12-11. auto scan says it's working, and never plays the animation.**
auto scan already read pages quietly: no moving line, no effects, no highlights, just the corner box once it's done (with "show the highlights" if you want them). that stays, since it keeps everyday browsing calm and leaves the page alone. what was missing was any sign it was doing something. now, if reading takes more than half a second, the corner shows a small "reading…" note, which the real corner box replaces. fast pages never show it. it takes itself away after 20 seconds if a scan never finishes. the popup's "play the scanning animation" now says it's for when you press scan this page, and that auto scan never plays it.

**2026-12-11. auto scan switches itself back on when the extension restarts.**
auto scan had stopped working even with its box ticked. turning it on does two things: chrome grants access to all sites, and the background script registers page/detect.js to run on every page. reloading or updating the extension keeps the access but forgets the registered script, and nothing registered it again, because that only happened when the access changed. so the box stayed ticked with nothing behind it. now the background script checks every time the extension is installed, reloaded, updated or chrome starts, and registers the script again if the access is there.

**2026-12-11. paywalled articles stay out of the total.**
behind a paywall a page usually shows its first few paragraphs, which is often enough to get past the reader's "long enough to be an article" check. so auto scan was reading openings and adding them to the total as whole articles. the opening is where the officials and experts tend to be quoted, so the error wouldn't even be random. a page now counts as paywalled when two things are true. one: it says so. most news sites tell google which articles aren't free to read, in the page's hidden info (schema.org's isAccessibleForFree: false). that's about the article, not you, so on its own it would also catch subscribers reading the whole thing. two: the text looks cut off: under 60% of the word count the page gives, or under 400 words if it gives none. looking for paywall boxes by their class names was left out: every site does it differently and it breaks easily. auto scan does nothing on a paywalled page. scan this page still reads it, because you asked, but the corner box says "opening only" (with a hover note) and it isn't added to the total. sites that blur the text but leave all of it on the page get read in full, which is fine: it is the real article. tests/paywall-check.cjs checks the rule against hand-written page info.

**2026-12-11. the corner box hugs its text, and grows and shrinks smoothly.**
three things. the small box had a wide gap before its + and ×: the gap between items, a margin on the buttons and another on the first button were all stacking up. now it's just the gap. the full box had an empty column under – and ×: it was always as wide as its longest sentence ("named isn't the same as heard..."), while every other line was shorter. now the long sentences (that one, and the author line) wrap inside the box instead of setting its width, which comes from the shorter lines and the verdict row, and the 270px minimum is gone. the verdict stays on one line. last, small to full (and back, and from the "reading" note to the result) used to snap, because the box was rebuilt from scratch. now it grows or shrinks from its old size to its new one over .3s while the text fades in. while it moves the text sits in a wrapper already as wide as the final box, so it doesn't re-wrap on the way. no motion if reduced motion is on. the "reading" note also showed its dots twice ("reading…" plus the dots it adds itself) and shifted as they changed: it's now "reading" plus one to three dots, in a fixed width.
