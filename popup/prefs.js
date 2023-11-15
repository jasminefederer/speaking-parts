// the look preferences, for the popup and the full results page:
//   theme  night (default) or day. with no saved choice it follows the computer's
//          light/dark setting (the css does that by itself).
//   size   normal, or large (text about 20% bigger, and the boxes grow with it).
// a saved choice goes on the page as data-theme="day|night" and data-size="large".
// (the corner box on the page does the same thing in page/draw.js.)

var SP_PREFS = {
  isDay(saved) {
    return saved ? saved === 'day' : matchMedia('(prefers-color-scheme: light)').matches
  },
  apply(settings = {}) {
    const root = document.documentElement
    if (settings.theme) root.dataset.theme = settings.theme
    else delete root.dataset.theme
    if (settings.textSize === 'large') root.dataset.size = 'large'
    else delete root.dataset.size
  },
}

if (typeof chrome !== 'undefined' && chrome.storage) {
  chrome.storage.local.get('settings').then(({ settings }) => SP_PREFS.apply(settings))
  if (chrome.storage.onChanged) chrome.storage.onChanged.addListener((c) => { if (c.settings) SP_PREFS.apply(c.settings.newValue) })
}
