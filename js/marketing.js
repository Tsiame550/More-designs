/**
 * marketing.js — Public marketing pages: SEO helpers, UTM capture, analytics, pixels.
 */
(/** Initialize the marketing module in its private scope. */ function () {
  'use strict';

  const CONSENT_KEY = 'more_cookie_consent';
  const UTM_KEY = 'more_utm';

  /** Compute cfg. */
  function cfg() {
    return window._more_MARKETING || {};
  }

  /** Compute page id. Returns the value selected by the condition. */
  function pageId() {
    const meta = document.querySelector('meta[name="more-marketing-page"]');
    return meta ? meta.content : (document.body.dataset.marketingPage || 'unknown');
  }

  /** Check whether marketing consent. */
  function hasMarketingConsent() {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === 'all';
  }

  /** Resolve the API base URL used by this module’s requests. Returns origin from window.location. */
  function apiBase() {
    const c = cfg();
    if (c.origin) return c.origin.replace(/\/$/, '');
    const m = document.querySelector('meta[name="more-api"]');
    if (m && m.content) return m.content.replace(/\/$/, '');
    const h = window.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return 'http://localhost:3001';
    return window.location.origin;
  }

  /** Track event and payload. Performs a network request. */
  function track(event, payload) {
    const analyticsEvents = ['page_view', 'marketing_cta_click', 'waitlist_submit'];
    if (analyticsEvents.includes(event) && !hasMarketingConsent()) return;
    if (window.moreAnalytics && typeof moreAnalytics.track === 'function') {
      moreAnalytics.track(event, payload);
      return;
    }
    const headers = { 'Content-Type': 'application/json' };
    const token = localStorage.getItem('more_api_token');
    if (token) headers.Authorization = 'Bearer ' + token;
    fetch(apiBase() + '/analytics/track', {
      method: 'POST',
      headers,
      body: JSON.stringify({ event, payload: payload || {} }),
      keepalive: true,
    }).catch(/** Ignore this rejected optional operation. */ function () {});
  }

  /** Capture utm. Updates browser storage. */
  function captureUtm() {
    const params = new URLSearchParams(window.location.search);
    const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref', 'gclid', 'fbclid'];
    const utm = {};
    let found = false;
    keys.forEach(/** Update utm.k, found from keys. */ function (k) {
      const v = params.get(k);
      if (v) { utm[k] = v; found = true; }
    });
    if (!found) return;
    utm.landing_page = window.location.pathname;
    utm.captured_at = new Date().toISOString();
    try { sessionStorage.setItem(UTM_KEY, JSON.stringify(utm)); } catch (_) {}
  }

  /** Read stored utm. */
  function getStoredUtm() {
    try {
      const raw = sessionStorage.getItem(UTM_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  /** Append utm to links. */
  function appendUtmToLinks() {
    const utm = getStoredUtm();
    if (!utm) return;
    const q = new URLSearchParams();
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref'].forEach(/** Collect this entry in q. */ function (k) {
      if (utm[k]) q.set(k, utm[k]);
    });
    const suffix = q.toString();
    if (!suffix) return;
    document.querySelectorAll('a[href*="login.html"], a[href*="signup"], a[href*="pricing"]').forEach(/** Apply a.getAttribute and href.startsWith to this entry. */ function (a) {
      const href = a.getAttribute('href');
      if (!href || href.startsWith('#') || href.indexOf('javascript:') === 0) return;
      try {
        const url = new URL(href, window.location.origin);
        q.forEach(/** Collect this entry in url.searchParams. */ function (v, k) { if (!url.searchParams.has(k)) url.searchParams.set(k, v); });
        a.setAttribute('href', url.pathname + url.search + url.hash);
      } catch (_) {}
    });
  }

  /** Load script. Returns a new Promise value. */
  function loadScript(src, attrs) {
    return new Promise(/** Connect completion and rejection for the load script promise. */ function (resolve, reject) {
      const s = document.createElement('script');
      s.async = true;
      s.src = src;
      if (attrs) Object.keys(attrs).forEach(/** Apply s.setAttribute to this entry. */ function (k) { s.setAttribute(k, attrs[k]); });
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  /** Load gtag. */
  function loadGtag(gaId) {
    if (!gaId || window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = /** Compute window.gtag. */ function () { window.dataLayer.push(arguments); };
    loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(gaId)).then(/** Continue the load gtag workflow after completion. */ function () {
      window.gtag('js', new Date());
      window.gtag('config', gaId, { anonymize_ip: true, send_page_view: false });
      window.gtag('event', 'page_view', {
        page_title: document.title,
        page_location: window.location.href,
        page_path: window.location.pathname,
        marketing_page: pageId(),
      });
    }).catch(/** Ignore this rejected optional operation. */ function () {});
  }

  /** Load gtm. */
  function loadGtm(gtmId) {
    if (!gtmId || document.getElementById('more-gtm')) return;
    const s = document.createElement('script');
    s.id = 'more-gtm';
    s.textContent = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`;
    document.head.appendChild(s);
  }

  /** Load meta pixel. */
  function loadMetaPixel(pixelId) {
    if (!pixelId || window.fbq) return;
    loadScript('https://connect.facebook.net/en_US/fbevents.js').then(/** Continue the load meta pixel workflow after completion. */ function () {
      window.fbq('init', pixelId);
      window.fbq('track', 'PageView');
    }).catch(/** Ignore this rejected optional operation. */ function () {});
  }

  /** Load plausible. */
  function loadPlausible(domain) {
    if (!domain || document.getElementById('more-plausible')) return;
    const s = document.createElement('script');
    s.id = 'more-plausible';
    s.defer = true;
    s.dataset.domain = domain;
    s.src = 'https://plausible.io/js/script.js';
    document.head.appendChild(s);
  }

  /** Load third party. */
  function loadThirdParty() {
    if (!hasMarketingConsent()) return;
    const c = cfg();
    if (c.gtmId) loadGtm(c.gtmId);
    if (c.gaId) loadGtag(c.gaId);
    if (c.metaPixelId) loadMetaPixel(c.metaPixelId);
    if (c.plausibleDomain) loadPlausible(c.plausibleDomain);
  }

  /** Connect ctas. */
  function wireCtas() {
    document.addEventListener('click', /** Handle click for document; run e.target.closest and el.getAttribute. */ function (e) {
      const el = e.target.closest('[data-marketing-cta], .btn-primary, .btn-hero, .pricing-btn, .nav-btn-primary');
      if (!el) return;
      const label = el.getAttribute('data-marketing-cta')
        || el.textContent.trim().slice(0, 80)
        || 'cta';
      track('marketing_cta_click', {
        page: pageId(),
        label,
        href: el.getAttribute('href') || null,
      });
      if (hasMarketingConsent() && window.gtag) {
        window.gtag('event', 'select_content', {
          content_type: 'cta',
          item_id: label,
        });
      }
    }, true);
  }

  /** Track page view. */
  function trackPageView() {
    const utm = getStoredUtm();
    track('page_view', {
      page: pageId(),
      path: window.location.pathname,
      referrer: document.referrer || null,
      utm: utm || undefined,
    });
  }

  /** Initialize the supplied value. */
  function init() {
    captureUtm();
    appendUtmToLinks();
    trackPageView();
    wireCtas();
    loadThirdParty();
    window.addEventListener('more:cookie-consent', /** Handle more:cookie-consent for window; run loadThirdParty. */ function (e) {
      if (e.detail && e.detail.level === 'all') loadThirdParty();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.moreMarketing = {
    track,
    pageId,
    getStoredUtm,
    hasMarketingConsent,
    loadThirdParty,
  };
})();
