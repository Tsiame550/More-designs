/* Shared public-page navigation. A stored token alone is not a signed-in session. */
(() => {
  'use strict';
  const links = [...document.querySelectorAll('[data-public-account]')].map(link => ({
    link, mode: link.dataset.publicAccount, href: link.getAttribute('href'),
    label: link.textContent, display: link.style.display,
  }));
  if (!links.length) return;
  let revision = 0;
  let activeToken;
  let pending = false;
  const readToken = () => {
    try { return localStorage.getItem('more_api_token'); } catch { return null; }
  };
  function render(authenticated) {
    for (const { link, mode, href, label, display } of links) {
      if (mode === 'guest') {
        link.style.display = authenticated ? 'none' : display;
      } else if (mode === 'primary' || mode === 'mobile') {
        link.setAttribute('href', authenticated ? '/dashboard.html' : href);
        const text = authenticated ? (mode === 'mobile' ? 'Your workspace' : 'Open MORE') : label;
        // Keep decorative SVGs and original layout; replace only the link label.
        const textNode = [...link.childNodes].find(node => node.nodeType === 3 && node.textContent.trim());
        if (textNode) textNode.textContent = text + (link.querySelector('svg') ? ' ' : '');
        else link.textContent = text;
      }
    }
  }
  async function refresh(force = false) {
    const token = readToken();
    if (!force && token === activeToken && pending) return;
    const id = ++revision;
    if (token !== activeToken) render(false);
    activeToken = token;
    pending = false;
    if (!token) { render(false); return; }
    pending = true;
    const base = ['localhost', '127.0.0.1'].includes(location.hostname)
      ? 'http://localhost:3001' : location.origin;
    try {
      const response = await fetch(base + '/auth/me', {
        headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
        cache: 'no-store', signal: AbortSignal.timeout(12000),
      });
      const data = response.ok ? await response.json() : null;
      if (id !== revision || token !== readToken()) return;
      if (response.ok && data?.user?.id != null) render(true);
      else if (response.status === 401 || response.status === 403 || response.ok) render(false);
      // A transient outage must not erase an otherwise valid token.
    } catch { /* Leave the last verified UI intact during temporary network failures. */ }
    finally { if (id === revision) pending = false; }
  }
  window.addEventListener('storage', event => {
    if (event.key === 'more_api_token' || event.key === null) refresh(true);
  });
  window.addEventListener('pageshow', () => refresh());
  window.addEventListener('focus', () => refresh());
  refresh();
})();
