/* publication.js — Publication hub (edition archive) */
(/** Initialize the publication module in its private scope. */ function () {
  'use strict';

  const C = window.PressCore;

  /** Resolve slug. Returns the value selected by the condition. */
  function resolveSlug() {
    const fromMeta = C.metaContent('press-slug');
    if (fromMeta) return fromMeta;
    const m = location.pathname.match(/\/press\/p\/([^/]+)/);
    return m ? decodeURIComponent(m[1]) : '';
  }

  /** Compute boot. */
  async function boot() {
    const slug = resolveSlug();
    const titleEl = document.getElementById('pubTitle');
    const subEl = document.getElementById('pubSubtitle');
    const listEl = document.getElementById('editionList');
    const emptyEl = document.getElementById('editionEmpty');
    const errEl = document.getElementById('editionError');
    const feedEl = document.getElementById('pubFeedLink');

    if (!slug) {
      if (errEl) { errEl.style.display = 'flex'; }
      return;
    }

    const title = C.slugToTitle(slug);
    document.title = 'More Press ' + title;
    if (titleEl) titleEl.textContent = title;
    if (subEl) subEl.textContent = slug;

    try {
      const data = await C.fetchJson('/editions/' + encodeURIComponent(slug));
      const editions = data.editions || [];
      if (!editions.length) {
        if (listEl) listEl.style.display = 'none';
        if (emptyEl) emptyEl.style.display = 'flex';
        return;
      }

      if (feedEl && editions[0].feed_url) {
        feedEl.href = editions[0].feed_url;
        feedEl.style.display = 'inline-flex';
      }

      if (listEl) {
        listEl.innerHTML = editions.map(/** Complete editions.map; run C.editionReadUrl and C.slugToTitle. */ function (e) {
          const readUrl = C.editionReadUrl(e.publication_slug, e.edition_slug);
          const label = e.title || C.slugToTitle(e.edition_slug);
          const tier = e.access_tier && e.access_tier !== 'public' ? e.access_tier : 'free';
          return '<article class="press-edition-row">' +
            '<div><h3>' + C.esc(label) + '</h3>' +
            '<div class="meta">' + C.esc(C.formatDate(e.published_at)) +
            ' · ' + (e.view_count || 0) + ' reads · ' + C.esc(tier) + '</div></div>' +
            '<a class="press-btn press-btn-primary" href="' + C.esc(readUrl) + '">Read edition</a></article>';
        }).join('');
      }
    } catch (err) {
      if (listEl) listEl.style.display = 'none';
      if (errEl) {
        errEl.style.display = 'flex';
        errEl.querySelector('p').textContent = err.message || 'Publication not found.';
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
