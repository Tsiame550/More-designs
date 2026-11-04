/**
 * announcements.js — more Frontend
 * Banners + live toast push via WebSocket.
 */

const Announcements = (/** Initialize the announcements module in its private scope. */ () => {

  const POLL_INTERVAL_MS = 5 * 60 * 1000;
  const LOCAL_DISMISS_KEY = 'more_dismissed_announcements';
  const TOKEN_KEY = 'more_api_token';

  let _rendered = [];
  let _pollTimer = null;
  let _toastWs = null;

  /** Compute page context. */
  function _pageContext() {
    const path = (window.location.pathname || '').toLowerCase();
    if (path.includes('dashboard')) return 'dashboard';
    if (path.includes('app.html') || path === '/app') return 'app';
    return 'landing';
  }

  /** Read local dismissed. Returns an array. */
  function _getLocalDismissed() {
    try { return JSON.parse(localStorage.getItem(LOCAL_DISMISS_KEY) || '[]'); }
    catch { return []; }
  }

  /** Add local dismissed. Updates browser storage. */
  function _addLocalDismissed(id) {
    const existing = _getLocalDismissed();
    if (!existing.includes(id)) {
      existing.push(id);
      try { localStorage.setItem(LOCAL_DISMISS_KEY, JSON.stringify(existing)); } catch {}
    }
  }

  /** Fetch the supplied value. Returns an array. */
  async function _fetch() {
    try {
      const page = _pageContext();
      const data = await API.get(`/announcements?page=${page}`);
      return Array.isArray(data) ? data : (data.announcements || []);
    } catch {
      return [];
    }
  }

  /** Dismiss id and el. */
  async function _dismiss(id, el) {
    if (el) el.remove();
    _rendered = _rendered.filter(/** Exclude matching a.id and id. */ a => a.id !== id);
    try { await API.post(`/announcements/${id}/dismiss`); }
    catch { _addLocalDismissed(id); }
  }

  /** Show editor toast. */
  function _showEditorToast(announcement) {
    const text = announcement.body || announcement.message || announcement.title || 'Announcement';
    if (typeof UI !== 'undefined' && UI.showToast) {
      UI.showToast(text, announcement.emergency ? 8000 : 5000);
      return;
    }
    const el = document.createElement('div');
    el.className = 'announcement-toast-push';
    el.style.cssText = `
      position:fixed;bottom:24px;right:24px;z-index:10001;max-width:360px;
      padding:14px 18px;border-radius:10px;font:500 13px/1.45 system-ui,sans-serif;
      color:${announcement.text_color || '#fff'};
      background:${announcement.bg_color || '#1e1e2e'};
      box-shadow:0 8px 32px rgba(0,0,0,0.22);
    `;
    if (announcement.body_html) el.innerHTML = announcement.body_html;
    else el.textContent = text;
    document.body.appendChild(el);
    setTimeout(/** Defer setTimeout until this scheduled callback. */ () => { el.style.opacity = '0'; el.style.transition = 'opacity 300ms'; setTimeout(/** Defer el.remove until this scheduled callback. */ () => el.remove(), 320); }, 6000);
  }

  /** Build banner. Returns el. */
  function _buildBanner(announcement) {
    const {
      id, title, body, body_html, cta_label, cta_url,
      bg_color, text_color, dismissible, placement, emergency, style, type,
    } = announcement;

    const el = document.createElement('div');
    el.className = `announcement-banner announcement-banner--${placement || 'topbar'}`;
    if (emergency || style === 'emergency' || type === 'emergency') {
      el.classList.add('announcement-banner--emergency');
    }
    el.dataset.announcementId = id;
    if (bg_color) el.style.backgroundColor = bg_color;
    if (text_color) el.style.color = text_color;

    const content = document.createElement('div');
    content.className = 'announcement-banner__content';

    const titleEl = document.createElement('span');
    titleEl.className = 'announcement-banner__title';
    titleEl.textContent = title;
    content.appendChild(titleEl);

    if (body_html) {
      const htmlEl = document.createElement('span');
      htmlEl.className = 'announcement-banner__body announcement-banner__body--html';
      htmlEl.innerHTML = ' ' + body_html;
      content.appendChild(htmlEl);
    } else if (body) {
      const bodyEl = document.createElement('span');
      bodyEl.className = 'announcement-banner__body';
      bodyEl.textContent = ' ' + body;
      content.appendChild(bodyEl);
    }

    if (cta_label && cta_url) {
      const link = document.createElement('a');
      link.className = 'announcement-banner__cta';
      link.href = cta_url;
      link.textContent = cta_label;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      if (text_color) link.style.color = text_color;
      content.appendChild(link);
    }

    el.appendChild(content);

    const canDismiss = dismissible !== false && !emergency && style !== 'emergency' && type !== 'emergency';
    if (canDismiss) {
      const btn = document.createElement('button');
      btn.className = 'announcement-banner__close';
      btn.setAttribute('aria-label', 'Dismiss announcement');
      btn.innerHTML = '&times;';
      if (text_color) btn.style.color = text_color;
      btn.addEventListener('click', /** Handle click for btn; run _dismiss. */ () => _dismiss(id, el));
      el.appendChild(btn);
    }

    return el;
  }

  /** Mount banner. */
  function _mountBanner(announcement) {
    const { placement } = announcement;
    const el = _buildBanner(announcement);

    if (placement === 'modal') {
      const overlay = document.createElement('div');
      overlay.className = 'announcement-modal-overlay';
      overlay.appendChild(el);
      if (announcement.dismissible !== false && !announcement.emergency) {
        overlay.addEventListener('click', /** Handle click for overlay; run _dismiss. */ e => {
          if (e.target === overlay) _dismiss(announcement.id, overlay);
        });
      }
      document.body.appendChild(overlay);
      return;
    }

    const targets = {
      topbar:    /** Find the DOM element matching the supplied selector. Returns the result of document.getElementById. */ () => document.getElementById('topbar'),
      app:       /** Find the DOM element matching the supplied selector. Returns the result of document.getElementById. */ () => document.getElementById('topbar'),
      dashboard: /** Find the DOM element matching the supplied selector. */ () => document.getElementById('dashboard-content') || document.getElementById('dashboard'),
      panel:     /** Find the DOM element matching the supplied selector. Returns the result of document.querySelector. */ () => document.querySelector('.sidebar-panel'),
      landing:   /** Find the DOM element matching the supplied selector. Returns the result of document.getElementById. */ () => document.getElementById('topbar'),
    };
    const container = (targets[placement] || targets.app)() || document.body;
    const existing = container.querySelector(`[data-announcement-id="${announcement.id}"]`);
    if (existing) return;
    container.insertBefore(el, container.firstChild);
  }

  /** Clear banners. */
  function _clearBanners() {
    document.querySelectorAll('[data-announcement-id]').forEach(/** Apply el.remove to this entry. */ el => el.remove());
    document.querySelectorAll('.announcement-modal-overlay').forEach(/** Apply el.remove to this entry. */ el => el.remove());
    _rendered = [];
  }

  /** Render the supplied value. */
  async function _render() {
    const announcements = await _fetch();
    if (!announcements.length) { _clearBanners(); return; }

    const localDismissed = _getLocalDismissed();
    const toShow = announcements.filter(/** Exclude local dismissed.includes. */ a => !localDismissed.includes(a.id));

    _rendered.forEach(/** Apply toShow.find and document.querySelector to this entry. */ old => {
      if (!toShow.find(/** Match a.id to old.id. */ a => a.id === old.id)) {
        const el = document.querySelector(`[data-announcement-id="${old.id}"]`);
        if (el) el.remove();
      }
    });

    _rendered = toShow;
    toShow.sort(/** Complete toShow.sort. */ (a, b) => (b.priority || 0) - (a.priority || 0));
    toShow.forEach(_mountBanner);
  }

  /** Compute connect toast listener. */
  function _connectToastListener() {
    if (_toastWs && (_toastWs.readyState === WebSocket.OPEN || _toastWs.readyState === WebSocket.CONNECTING)) {
      return;
    }
    let url;
    if (typeof window !== 'undefined' && window._more_WS_URL) {
      url = String(window._more_WS_URL);
    } else {
      const meta = typeof document !== 'undefined' && document.querySelector('meta[name="more-ws"]');
      if (meta && meta.content) {
        url = meta.content.replace(/\/$/, '');
      } else {
        const base = (typeof window !== 'undefined' && window._more_API_BASE)
          ? window._more_API_BASE : 'http://localhost:3001';
        url = base.replace(/^http/i, 'ws').replace(/\/$/, '') + '/ws';
      }
    }
    try {
      _toastWs = new WebSocket(url);
      _toastWs.onmessage = /** Compute toast ws.onmessage. */ (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === 'announcement:toast' && msg.announcement) {
            _showEditorToast(msg.announcement);
          }
        } catch (_) {}
      };
      _toastWs.onclose = /** Compute toast ws.onclose. */ () => { _toastWs = null; };
    } catch (_) {}
  }

  /** Initialize the supplied value. */
  function init() {
    _render();
    _connectToastListener();
    if (_pollTimer) clearInterval(_pollTimer);
    _pollTimer = setInterval(_render, POLL_INTERVAL_MS);
  }

  return { init, refresh: _render };
})();
