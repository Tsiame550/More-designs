/* home.js — more Press network landing */
(/** Initialize the home module in its private scope. */ function () {
  'use strict';

  const C = window.PressCore;

  /** Compute boot. */
  async function boot() {
    const grid = document.getElementById('pubGrid');
    const empty = document.getElementById('pubEmpty');
    const errEl = document.getElementById('pubError');
    if (!grid) return;

    try {
      const data = await C.fetchJson('/editions/catalog');
      const pubs = data.publications || [];
      if (!pubs.length) {
        grid.style.display = 'none';
        if (empty) empty.style.display = 'flex';
        return;
      }
      grid.innerHTML = pubs.map(/** Complete pubs.map; run C.slugToTitle and C.publicationHubUrl. */ function (p) {
        const title = p.title || C.slugToTitle(p.publication_slug);
        const hub = p.hub_url || C.publicationHubUrl(p.publication_slug);
        return '<a class="press-card" href="' + C.esc(hub) + '">' +
          '<span class="press-pill">' + (p.edition_count || 0) + ' edition' + ((p.edition_count || 0) === 1 ? '' : 's') + '</span>' +
          '<h3>' + C.esc(title) + '</h3>' +
          '<p>Latest ' + C.esc(C.formatDate(p.latest_published_at)) + '</p>' +
          '<div class="press-card-meta"><span>' + C.esc(p.publication_slug) + '</span>' +
          '<span>' + (p.total_views || 0) + ' reads</span></div></a>';
      }).join('');
    } catch (err) {
      grid.style.display = 'none';
      if (errEl) {
        errEl.style.display = 'flex';
        errEl.querySelector('p').textContent = err.message || 'Could not load publications.';
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
