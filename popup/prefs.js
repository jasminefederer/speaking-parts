// night or day, for the popup and the full results page. night is the default;
// with no saved choice it follows the computer's light/dark setting (the css does that
// by itself). a saved choice is put on the page as data-theme="day" or "night".
// (the corner box on the page does the same thing in page/draw.js.)

var SP_THEME = {
  isDay(saved) {
    return saved ? saved === 'day' : matchMedia('(prefers-color-scheme: light)').matches
  },
  apply(saved) {
    if (saved) document.documentElement.dataset.theme = saved
    else delete document.documentElement.dataset.theme
  },
}

if (typeof chrome !== 'undefined' && chrome.storage) {
  chrome.storage.local.get('settings').then(({ settings = {} }) => SP_THEME.apply(settings.theme))
  chrome.storage.onChanged.addListener((c) => {
    if (c.settings) SP_THEME.apply((c.settings.newValue || {}).theme)
  })
}
