// known people: public figures whose gender we know from somewhere other than the article.
// used only when the article itself doesn't say ("she", "Mr", "mother"...). it's checked
// before a first-name guess, because it's about this person, not about everyone with the name.
//
// each entry: full name (lowercase) -> gender ('woman', 'man' or 'nonbinary') and where
// that came from. 'nonbinary' leaves the person ungendered, the same as the article saying so.
//
// for now every entry is added and checked by hand. the plan is to fill this from wikidata
// (public, free to reuse), shipped inside the extension so no names are ever sent anywhere.
// see docs/decisions.md.

globalThis.SP_PEOPLE = {
  // from a bbc article on israel's new prime minister (2026-12-10). both are quoted, and
  // the article never says "he" about either of them in a way the reader can tie to them.
  'anshel pfeffer': { gender: 'man', source: 'checked by hand' },
  'nevo cohen': { gender: 'man', source: 'checked by hand' },
  // the author of a bbc football match report (2026-12-10). the name lists don't know
  // "umir", and he isn't on wikidata.
  'umir irfan': { gender: 'man', source: 'checked by hand' },
  // a footballer in the same match report (2026-12-11). the article never gendered him, and the
  // lookup is matched on the exact name, so both spellings are here (the article says "Guler").
  'arda guler': { gender: 'man', source: 'checked by hand' },
  'arda güler': { gender: 'man', source: 'checked by hand' },
  // two musicians in a guardian piece on spotify's "audio twin" (2026-12-11), each known by one name. the
  // reader can't tell a one-word stage name from a label or a brand, so it only finds these because they're here.
  'skepta': { gender: 'man', source: 'checked by hand' },
  'plaqueboymax': { gender: 'man', source: 'checked by hand' },
}

if (typeof module !== 'undefined') module.exports = globalThis.SP_PEOPLE
