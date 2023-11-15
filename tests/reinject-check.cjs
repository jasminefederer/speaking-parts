// the extension loads its scripts into the page again on every scan (so a page left open
// across an extension reload doesn't keep running the old code). a top-level `const` or
// `let` can't be declared twice in the same page, so the second load would fail with
// "Identifier 'X' has already been declared" and the old copy would stay. top-level
// declarations in these files have to be `var`.
//   node tests/reinject-check.cjs
const fs = require('fs'), path = require('path')
const root = path.join(__dirname, '..')
const bg = fs.readFileSync(path.join(root, 'background.js'), 'utf8')
const files = [...bg.match(/READER_FILES = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1])
let bad = 0
for (const f of files) {
  if (f.startsWith('lib/')) continue // third-party, wraps itself
  fs.readFileSync(path.join(root, f), 'utf8').split('\n').forEach((line, i) => {
    if (/^(const|let|class)\s/.test(line)) { console.log(`FAIL ${f}:${i + 1}  ${line.slice(0, 60)}`); bad++ }
  })
}
console.log(bad ? `${bad} top-level const/let/class: use var` : `PASS: ${files.length} files can be loaded twice`)
process.exit(bad ? 1 : 0)
