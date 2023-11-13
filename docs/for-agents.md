# if you're an agent working on this

read [vision.md](vision.md), [method.md](method.md), [look-and-feel.md](look-and-feel.md) and [decisions.md](decisions.md) before changing anything.

## don't

- weaken the method to make code simpler. if a rule has to change, log it in decisions.md with a reason.
- gender anyone without pointing at words on the page, or without marking it as a name guess.
- add servers, paid apis, analytics or anything that sends reading history off the device.
- add dashboards, charts, score cards, film-cast metaphors, "broadsheet" layouts or summary boards. it should feel like a machine reading the page.
- write docs or readmes in the usual ai voice. no emoji, no badges, no "✨ features", no bold-everything. lowercase, plain, short. like someone's notes.
- ask for broad host permissions at install. auto-scan is opt-in and asks at the moment it's turned on.

## do

- keep it small. plain javascript, no build step, so the owner can read every file.
- comment the code in plain language. the owner is learning and will explain this in interviews.
- keep the ai reader and the rules reader producing the same shape of output, and run both through the verifier.
- when unsure, choose the more honest option and say so in the ui.

## where things are

see [how-it-works.md](how-it-works.md) for the pipeline and the file map. the method lives in `reader/words.js` (the word lists) and `reader/verify.js` (the decisions). change those carefully and run `node tests/run.cjs` and `node tests/ai-check.cjs` after.
