// auto mode only. this tiny script runs on every page once you've turned on
// "scan every article automatically". it does one thing: if the page looks
// like an article, it tells the background script, which then loads the
// full reader. everything else is left alone, so most pages cost nothing.

(() => {
  if (window.top !== window) return // not inside iframes
  const meta = document.querySelector('meta[property="og:type"][content="article"]')
  const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].some((s) => /"@type"\s*:\s*"(News|Reportage|Analysis|Opinion|Review|Report|Blog)?(Article|Posting)"/.test(s.textContent))
  const a = document.querySelector('article')
  const long = a && [...a.querySelectorAll('p')].reduce((n, p) => n + p.textContent.length, 0) > 1500
  if (meta || ld || long) chrome.runtime.sendMessage({ type: 'article-here' })
})()
