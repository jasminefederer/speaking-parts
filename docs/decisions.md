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
that's bylines' territory, and articles rarely gender their own author.

**2026-12-10. click to scan by default, auto-scan is opt-in.**
the toolbar icon lights up on article pages (no permissions needed). the popup offers "scan this page", with a small toggle underneath for "scan every article automatically". turning that on asks chrome for site access at that moment. in auto mode pages are scanned quietly and only a tiny corner mark appears; clicking it plays the scan.

**2026-12-10. nothing leaves the browser.**
no servers, no api keys, no analytics. the reading history is stored locally.

**2026-12-10. no code from bylines.**
it has no licence, it's manifest v2 (chrome no longer runs those) and it wouldn't parse as written. credited as inspiration.

**2026-12-10. no code from the first draft either.**
the earlier version used the paid claude api with a key, which breaks "free". kept: the acid yellow, the little `woman` label and its glow-in animation, jetbrains mono. old files are in `_old/` until you delete them.

**2026-12-10. the ai runs straight in the page (content script). no offscreen document.**
chrome's docs don't say which extension contexts can use the prompt api; it's on the open web from chrome 148, so the content script should see it. if it doesn't, the rules run. simpler to explain than an offscreen relay. revisit if testing shows it's never available there.

**2026-12-10. the model download only happens when you ask.**
it's a few gigabytes. there's a "download it" link in the popup; scanning never triggers it.

**2026-12-10. singular they is a verifier rule, not a reader rule.**
"sam okafor ... said they were worried" leaves sam ungendered (dashed, with "they" boxed), whichever reader ran. the name doesn't overrule the text.

**2026-12-10. headlines in title case are skipped when looking for new names.**
"Chancellor Sets Out Plan" kept turning into a person. people in headlines are nearly always in the body too.

**2026-12-10. first-name list: us social security data, 95% one way, at least 200 births since 1940, plus an explicit ambiguous list.**
sam, jordan, alex stay unknown. us data is a known skew; that's why guesses are dotted and counted separately. you download the zip by hand (their site blocks scripts).

**2026-12-10. boxes are drawn in a separate layer, the page is never edited.**
editing the page (wrapping names in tags) can break news sites built with react and friends. a see-through layer on top can't.

**2026-12-10. name and evidence boxes get a faint neon fill.**
acid yellow outlines disappear on white pages. the fill makes them read like highlighter.

**2026-12-10. overlapping labels slide right.**
dense text made labels pile up. sliding them along looks like a row of readouts, which suits the machine.

**2026-12-10. quoted words are counted too.**
"who spoke" and "who got the words" can tell different stories. the popup shows both.
