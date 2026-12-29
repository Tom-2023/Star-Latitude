// Both documents are complete static pages. The shared landing URL can
// follow the browser, while a direct link to en.html always stays English.
(() => {
  'use strict';
  const key = 'star-latitude.showcase.language';
  const current = document.documentElement.lang === 'en' ? 'en' : 'zh';
  const valid = value => value === 'zh' || value === 'en';
  const remember = value => {
    try { localStorage.setItem(key, value); } catch { /* Storage is optional. */ }
  };
  const explicit = new URLSearchParams(location.search).get('lang');
  let stored;
  try { stored = localStorage.getItem(key); } catch { /* Private browsing. */ }
  const browser = navigator.languages?.[0] || navigator.language || 'zh';
  const language = valid(explicit) ? explicit
    : current === 'en' ? 'en'
    : valid(stored) ? stored
    : /^zh(?:[-_]|$)/i.test(browser) ? 'zh' : 'en';
  if (valid(explicit)) remember(explicit);
  if (language !== current) {
    const target = new URL(language === 'en' ? 'en.html' : 'index.html', location.href);
    target.search = location.search;
    target.hash = location.hash;
    location.replace(target.href);
    return;
  }
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[data-language]');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey ||
        event.altKey || event.button !== 0) return;
    const value = link.dataset.language;
    if (!valid(value)) return;
    remember(value);
    if (value === current) event.preventDefault();
  });
})();
