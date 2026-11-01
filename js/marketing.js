/**
 * marketing.js — Public marketing pages: SEO helpers, UTM capture, analytics, pixels.
 */
(function () {
  'use strict';

  const CONSENT_KEY = 'more_cookie_consent';
  const UTM_KEY = 'more_utm';

  function cfg() {
    return window._more_MARKETING || {};
  }

  function pageId() {
    const meta = document.querySelector('meta[name="more-marketing-page"]');
    return meta ? meta.content : (document.body.dataset.marketingPage || 'unknown');
  }

  function hasMarketingConsent() {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === 'all';
  }

  function apiBase() {
    const c = cfg();
    if (c.origin) return c.origin.replace(/\/$/, '');
    const m = document.querySelector('meta[name="more-api"]');
    if (m && m.content) return m.content.replace(/\/$/, '');
    const h = window.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return 'http://localhost:3001';
    return window.location.origin;
  }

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
    }).catch(function () {});
  }

  function captureUtm() {
    const params = new URLSearchParams(window.location.search);
    const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref', 'gclid', 'fbclid'];
    const utm = {};
    let found = false;
    keys.forEach(function (k) {
      const v = params.get(k);
      if (v) { utm[k] = v; found = true; }
    });
    if (!found) return;
    utm.landing_page = window.location.pathname;
    utm.captured_at = new Date().toISOString();
    try { sessionStorage.setItem(UTM_KEY, JSON.stringify(utm)); } catch (_) {}
  }

  function getStoredUtm() {
    try {
      const raw = sessionStorage.getItem(UTM_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function appendUtmToLinks() {
    const utm = getStoredUtm();
    if (!utm) return;
    const q = new URLSearchParams();
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref'].forEach(function (k) {
      if (utm[k]) q.set(k, utm[k]);
    });
    const suffix = q.toString();
    if (!suffix) return;
    document.querySelectorAll('a[href*="login.html"], a[href*="signup"], a[href*="pricing"]').forEach(function (a) {
      const href = a.getAttribute('href');
      if (!href || href.startsWith('#') || href.indexOf('javascript:') === 0) return;
      try {
        const url = new URL(href, window.location.origin);
        q.forEach(function (v, k) { if (!url.searchParams.has(k)) url.searchParams.set(k, v); });
        a.setAttribute('href', url.pathname + url.search + url.hash);
      } catch (_) {}
    });
  }

  function loadScript(src, attrs) {
    return new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.async = true;
      s.src = src;
      if (attrs) Object.keys(attrs).forEach(function (k) { s.setAttribute(k, attrs[k]); });
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function loadGtag(gaId) {
    if (!gaId || window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(gaId)).then(function () {
      window.gtag('js', new Date());
      window.gtag('config', gaId, { anonymize_ip: true, send_page_view: false });
      window.gtag('event', 'page_view', {
        page_title: document.title,
        page_location: window.location.href,
        page_path: window.location.pathname,
        marketing_page: pageId(),
      });
    }).catch(function () {});
  }

  function loadGtm(gtmId) {
    if (!gtmId || document.getElementById('more-gtm')) return;
    const s = document.createElement('script');
    s.id = 'more-gtm';
    s.textContent = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`;
    document.head.appendChild(s);
  }

  function loadMetaPixel(pixelId) {
    if (!pixelId || window.fbq) return;
    loadScript('https://connect.facebook.net/en_US/fbevents.js').then(function () {
      window.fbq('init', pixelId);
      window.fbq('track', 'PageView');
    }).catch(function () {});
  }

  function loadPlausible(domain) {
    if (!domain || document.getElementById('more-plausible')) return;
    const s = document.createElement('script');
    s.id = 'more-plausible';
    s.defer = true;
    s.dataset.domain = domain;
    s.src = 'https://plausible.io/js/script.js';
    document.head.appendChild(s);
  }

  function loadThirdParty() {
    if (!hasMarketingConsent()) return;
    const c = cfg();
    if (c.gtmId) loadGtm(c.gtmId);
    if (c.gaId) loadGtag(c.gaId);
    if (c.metaPixelId) loadMetaPixel(c.metaPixelId);
    if (c.plausibleDomain) loadPlausible(c.plausibleDomain);
  }

  function wireCtas() {
    document.addEventListener('click', function (e) {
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

  function trackPageView() {
    const utm = getStoredUtm();
    track('page_view', {
      page: pageId(),
      path: window.location.pathname,
      referrer: document.referrer || null,
      utm: utm || undefined,
    });
  }

  function init() {
    captureUtm();
    appendUtmToLinks();
    trackPageView();
    wireCtas();
    loadThirdParty();
    window.addEventListener('more:cookie-consent', function (e) {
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
