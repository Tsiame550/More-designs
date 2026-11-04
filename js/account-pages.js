/**
 * account-pages.js — Shared auth + API helpers for account shell pages
 */
const AccountPages = (/** Initialize the account pages module in its private scope. */ () => {
  const TOKEN_KEY = 'more_api_token';

  /** Resolve the API base URL used by this module’s requests. Returns origin from window.location. */
  function apiBase() {
    if (window._more_API_BASE) return window._more_API_BASE;
    const h = window.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return 'http://localhost:3001';
    return window.location.origin;
  }

  /** Compute token. Returns the result of localStorage.getItem. */
  function token() {
    return localStorage.getItem(TOKEN_KEY);
  }

  /** Compute bypass on. */
  function bypassOn() {
    if (window.moreAuthBypass && typeof window.moreAuthBypass.active === 'function') {
      return window.moreAuthBypass.active();
    }
    try {
      if (localStorage.getItem('more_auth_signed_out') === '1') return false;
    } catch (_) {}
    return !!(window.__more_AUTH_DISABLED ||
      localStorage.getItem('more_auth_bypass') === '1' ||
      /(?:^|; )more_auth_bypass=1(?:;|$)/.test(document.cookie || ''));
  }

  /** Require auth. Updates browser storage and may navigate the current page. */
  function requireAuth() {
    const bypass = bypassOn();
    if (bypass) {
      if (!token()) {
        try { localStorage.setItem(TOKEN_KEY, 'dev-bypass-pending'); } catch (_) {}
      }
      if (window.moreAuthBypass && typeof window.moreAuthBypass.ensure === 'function') {
        window.moreAuthBypass.ensure().catch(/** Ignore this rejected optional operation. */ async function () {});
      }
      return true;
    }
    if (!token()) {
      window.location.href = 'login.html?mode=signin&redirect=' +
        encodeURIComponent(window.location.pathname + window.location.search + window.location.hash);
      return false;
    }
    return true;
  }

  /** Compute api. Returns data. Performs a network request and updates browser storage and writes the HTTP response. */
  async function api(path, method = 'GET', body) {
    const opts = {
      method,
      headers: { Accept: 'application/json' },
    };
    const tok = token();
    if (tok) opts.headers.Authorization = 'Bearer ' + tok;
    if (body !== undefined && method !== 'GET' && method !== 'DELETE') {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    const res = await fetch(apiBase() + path, opts);
    const data = await res.json().catch(/** Handle a rejected api operation. */ () => ({}));
    if (res.status === 401) {
      const bypass = bypassOn();
      if (!bypass) {
        localStorage.removeItem(TOKEN_KEY);
        const back = encodeURIComponent(window.location.pathname + window.location.search + window.location.hash);
        window.location.href = 'login.html?mode=signin&redirect=' + back;
      }
      throw new Error(data.error || 'Unauthorized');
    }
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /** Compute toast. */
  function toast(msg) {
    let el = document.getElementById('acct-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'acct-toast';
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(/** Defer el.classList.remove until this scheduled callback. */ () => el.classList.remove('show'), 2800);
  }

  /** Format date. Returns the result of d.toLocaleDateString. */
  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(String(iso).replace(' ', 'T'));
    if (isNaN(d)) return iso;
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  /** Sign out. Performs a network request and updates browser storage and may navigate the current page. */
  async function signOut() {
    const tok = token();
    if (tok && tok !== 'dev-bypass-pending') {
      try {
        await fetch(apiBase() + '/auth/logout', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + tok, Accept: 'application/json' },
        });
      } catch (_) {}
    }
    if (window.moreAuthBypass && typeof window.moreAuthBypass.signOut === 'function') {
      window.moreAuthBypass.signOut();
    } else {
      try { localStorage.setItem('more_auth_signed_out', '1'); } catch (_) {}
      try { localStorage.removeItem('more_auth_bypass'); } catch (_) {}
      try { localStorage.removeItem(TOKEN_KEY); } catch (_) {}
    }
    try {
      localStorage.removeItem('more_current_file');
      localStorage.removeItem('more_cloud_file_id');
      Object.keys(localStorage).forEach(/** Apply k.indexOf and localStorage.removeItem to this entry. Updates browser storage. */ function (k) {
        if (k.indexOf('more_cloud_file_id:') === 0) localStorage.removeItem(k);
      });
    } catch (_) {}
    try { sessionStorage.clear(); } catch (_) {}
    window.location.href = 'login.html';
  }

  const NAV = [
    { section: 'Workspace' },
    { id: 'dashboard', label: 'Dashboard', href: 'dashboard.html', icon: 'layout' },
    { id: 'community', label: 'Library', href: 'community.html', icon: 'spark' },
    { id: 'templates', label: 'Templates', href: 'templates.html', icon: 'grid' },
    { id: 'components', label: 'Components', href: 'library.html', icon: 'box' },
    { id: 'trash', label: 'Trash', href: 'trash.html', icon: 'trash' },
    { section: 'Account' },
    { id: 'team', label: 'Team', href: 'team.html', icon: 'team' },
    { id: 'notifications', label: 'Notifications', href: 'notifications.html', icon: 'bell' },
    { id: 'billing', label: 'Billing', href: 'billing.html', icon: 'card' },
    { id: 'profile', label: 'Profile', href: 'profile.html', icon: 'user' },
    { id: 'settings', label: 'Settings', href: 'settings.html', icon: 'settings' },
    { section: 'Help' },
    { id: 'docs', label: 'Documentation', href: 'docs.html', icon: 'book' },
    { id: 'support', label: 'Support', href: 'support.html', icon: 'book' },
  ];

  const ICONS = {
    layout: '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1" y="1" width="5" height="12" rx="1"/><rect x="8" y="1" width="5" height="5" rx="1"/><rect x="8" y="8" width="5" height="5" rx="1"/></svg>',
    grid: '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1" y="1" width="12" height="12" rx="2"/><path d="M1 5h12M5 5v8"/></svg>',
    box: '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M7 1.5L12 4v6L7 12.5 2 10V4L7 1.5z"/><path d="M2 4l5 2.5L12 4M7 6.5V12.5"/></svg>',
    spark: '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M7 1.5v2M7 10.5v2M1.5 7h2M10.5 7h2M3.2 3.2l1.4 1.4M9.4 9.4l1.4 1.4M3.2 10.8l1.4-1.4M9.4 4.6l1.4-1.4"/><circle cx="7" cy="7" r="2"/></svg>',
    trash: '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2 4h10M5 4V2.5h4V4M5.5 6v4M8.5 6v4M3 4l.5 8h7L11 4"/></svg>',
    card: '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1" y="3" width="12" height="9" rx="1.5"/><path d="M1 6h12"/></svg>',
    user: '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="7" cy="5" r="2.5"/><path d="M2 13c0-2.8 2.2-5 5-5s5 2.2 5 5"/></svg>',
    team: '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="5" cy="4" r="2"/><circle cx="10" cy="5" r="1.6"/><path d="M1 12c0-2 1.6-3.5 4-3.5s4 1.5 4 3.5"/><path d="M9 8.2c1.2.2 2.5 1 2.5 2.8"/></svg>',
    bell: '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M7 1.5a3.5 3.5 0 00-3.5 3.5V7L2.5 9h9L10.5 7V5A3.5 3.5 0 007 1.5z"/><path d="M5.8 11a1.2 1.2 0 002.4 0"/></svg>',
    logout: '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 2H3a1 1 0 00-1 1v8a1 1 0 001 1h2M9 10l3-3-3-3M12 7H5"/></svg>',
    settings: '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="7" cy="7" r="2"/><path d="M7 1v1.5M7 11.5V13M1 7h1.5M11.5 7H13"/></svg>',
    book: '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 2h4a2 2 0 012 2v8a2 2 0 00-2-2H2V2zM8 2h4v8H10a2 2 0 00-2 2V4a2 2 0 012-2z"/></svg>',
  };

  /** Render sidebar. */
  function renderSidebar(activeNav) {
    const el = document.getElementById('account-sidebar');
    if (!el) return;
    let html = '';
    for (const item of NAV) {
      if (item.section) {
        html += '<div class="sb-section">' + item.section + '</div>';
        continue;
      }
      const active = item.id === activeNav ? ' active' : '';
      html += '<a class="sb-item' + active + '" data-nav="' + item.id + '" href="' + item.href + '">' + (ICONS[item.icon] || '') + item.label + '</a>';
    }
    html += '<div class="sb-spacer"></div>';
    html += '<button type="button" class="sb-item" id="account-sign-out">' + (ICONS.logout || '') + 'Sign out</button>';
    html += '<a class="sb-item" href="index.html">← Marketing site</a>';
    el.innerHTML = html;
    if (!el.dataset.signoutBound) {
      el.dataset.signoutBound = '1';
      el.addEventListener('click', /** Handle click for el; run ev.target.closest and ev.preventDefault. */ async function (ev) {
        if (!ev.target.closest('#account-sign-out')) return;
        ev.preventDefault();
        if (!await MoreDialog.confirm('Sign out?')) return;
        signOut();
      });
    }
    ensureMobileNav();
  }

  /** Ensure mobile nav. */
  function ensureMobileNav() {
    const topbar = document.querySelector('.topbar');
    const sidebar = document.getElementById('account-sidebar');
    if (!topbar || !sidebar) return;

    let btn = document.getElementById('account-nav-toggle');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'account-nav-toggle';
      btn.className = 'account-nav-toggle';
      btn.setAttribute('aria-label', 'Open navigation');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', 'account-sidebar');
      btn.innerHTML = '<span></span><span></span><span></span>';

      const brand = topbar.querySelector('.topbar-brand');
      if (brand && brand.nextSibling) topbar.insertBefore(btn, brand.nextSibling);
      else topbar.appendChild(btn);

      let backdrop = document.getElementById('account-nav-backdrop');
      if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.id = 'account-nav-backdrop';
        backdrop.className = 'account-nav-backdrop';
        document.body.appendChild(backdrop);
      }

      /** Close the supplied value. */
      function close() {
        document.body.classList.remove('account-nav-open');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-label', 'Open navigation');
      }
      /** Open the supplied value. */
      function open() {
        document.body.classList.add('account-nav-open');
        btn.setAttribute('aria-expanded', 'true');
        btn.setAttribute('aria-label', 'Close navigation');
      }
      btn.addEventListener('click', /** Handle click for btn; run document.body.classList.contains and close. */ function () {
        if (document.body.classList.contains('account-nav-open')) close();
        else open();
      });
      backdrop.addEventListener('click', close);
      document.addEventListener('keydown', /** Handle keydown for document; run close. */ function (ev) {
        if (ev.key === 'Escape') close();
      });
      // Close when any nav link is chosen (delegation survives sidebar re-renders)
      sidebar.addEventListener('click', /** Handle click for sidebar; run ev.target.closest and close. */ function (ev) {
        if (ev.target.closest('a')) close();
      });
    }
  }

  return {
    apiBase, token, requireAuth, api, esc, toast, formatDate, renderSidebar, signOut,
    loading: typeof LoadingUI !== 'undefined' ? LoadingUI : null,
  };
})();

globalThis.AccountPages = AccountPages;
