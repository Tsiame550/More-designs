/**
 * html-sections.js — Insert Hero / Features / Pricing blocks into rawPageHtml.
 * Class-based markup inherits the template’s existing CSS (no theme hardcoding).
 */
'use strict';

const HtmlSections = (/** Initialize the html sections module in its private scope. */ function () {

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function _esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /** Compute primary slug. */
  function _primarySlug() {
    const pages = (typeof State !== 'undefined' && State.get) ? (State.get('pages') || []) : [];
    const prefer = ['signup', 'contact', 'pricing', 'home'];
    for (let i = 0; i < prefer.length; i++) {
      if (pages.some(/** Reuse p and match p.slug to prefer.i. */ function (p) { return p && p.slug === prefer[i]; })) return prefer[i];
    }
    return (pages[0] && pages[0].slug) || 'home';
  }

  /** Compute secondary slug. */
  function _secondarySlug() {
    const pages = (typeof State !== 'undefined' && State.get) ? (State.get('pages') || []) : [];
    const primary = _primarySlug();
    const prefer = ['pricing', 'features', 'product', 'about', 'contact'];
    for (let i = 0; i < prefer.length; i++) {
      if (prefer[i] !== primary && pages.some(/** Reuse p and match p.slug to prefer.i. */ function (p) { return p && p.slug === prefer[i]; })) {
        return prefer[i];
      }
    }
    const other = pages.find(/** Reuse p and select p.slug and exclude matching p.slug and primary. */ function (p) { return p && p.slug && p.slug !== primary; });
    return (other && other.slug) || primary;
  }

  const SNIPPETS = {
    hero: /** Compute hero. Returns the result of join. */ function () {
      const cta = _primarySlug();
      const secondary = _secondarySlug();
      return [
        '<section data-more-section="hero" class="sv-inserted-section">',
        '<div class="wrap hero">',
        '<div class="badge a-scale"><span class="badge-dot"></span> New</div>',
        '<h1 class="serif a-rise d1">Ship your next site faster</h1>',
        '<p class="a-rise d2">A clear headline, one supporting line, and two actions — ready to edit.</p>',
        '<div class="hero-actions a-scale d3">',
        '<a href="#" role="button" class="btn btn-primary" data-more-nav="' + _esc(cta) + '">Get started</a>',
        '<a href="#" role="button" class="btn btn-secondary" data-more-nav="' + _esc(secondary) + '">See pricing</a>',
        '</div></div></section>',
      ].join('');
    },
    features: /** Compute features. Returns the result of join. */ function () {
      return [
        '<section data-more-section="features" class="sv-inserted-section" style="padding:80px 0">',
        '<div class="wrap">',
        '<div class="section-head a-rise"><h2>Built for how teams ship</h2>',
        '<p>Three strengths — edit the copy to match your product.</p></div>',
        '<div class="feat-grid">',
        '<article class="feat-card a-scale d1"><div class="feat-icon">01</div>',
        '<h3>Design once</h3><p>Compose the page visually, keep real HTML under the hood.</p></article>',
        '<article class="feat-card a-scale d2"><div class="feat-icon">02</div>',
        '<h3>Own the code</h3><p>Export semantic markup your developers can merge.</p></article>',
        '<article class="feat-card a-scale d3"><div class="feat-icon">03</div>',
        '<h3>Deploy anywhere</h3><p>Preview, open in browser, then publish to your infra.</p></article>',
        '</div></div></section>',
      ].join('');
    },
    pricing: /** Compute pricing. Returns the result of join. */ function () {
      const cta = _primarySlug();
      return [
        '<section data-more-section="pricing" class="sv-inserted-section" style="padding:64px 0 0">',
        '<div class="wrap" style="text-align:center">',
        '<h2 style="font-size:40px;letter-spacing:-0.02em;margin-bottom:10px">Pricing</h2>',
        '<p style="margin-bottom:8px">Transparent plans for teams of every size.</p></div>',
        '<div class="wrap pricing-grid">',
        '<article class="price-card a-scale d1"><h3>Starter</h3><div class="amt">$29</div>',
        '<ul><li>1 site</li><li>Core templates</li><li>Code export</li></ul>',
        '<div style="margin-top:20px"><a href="#" role="button" data-more-nav="' + _esc(cta) + '" class="btn btn-secondary" style="width:100%">Start free</a></div>',
        '</article>',
        '<article class="price-card a-scale d2 featured"><h3>Growth</h3><div class="amt">$79</div>',
        '<ul><li>5 sites</li><li>Team seats</li><li>Priority support</li></ul>',
        '<div style="margin-top:20px"><a href="#" role="button" data-more-nav="' + _esc(cta) + '" class="btn btn-primary" style="width:100%">Get Growth</a></div>',
        '</article>',
        '<article class="price-card a-scale d3"><h3>Scale</h3><div class="amt">Custom</div>',
        '<ul><li>Unlimited sites</li><li>SSO</li><li>Dedicated success</li></ul>',
        '<div style="margin-top:20px"><a href="#" role="button" data-more-nav="contact" class="btn btn-secondary" style="width:100%">Talk to us</a></div>',
        '</article>',
        '</div></section>',
      ].join('');
    },
    cta: /** Compute cta. Returns the result of join. */ function () {
      const cta = _primarySlug();
      return [
        '<section data-more-section="cta" class="sv-inserted-section cta-band">',
        '<div class="wrap" style="text-align:center;padding:64px 0">',
        '<h2 class="a-rise">Ready when you are</h2>',
        '<p class="a-rise d1">One short line that leads to the next step.</p>',
        '<div class="hero-actions a-scale d2" style="justify-content:center">',
        '<a href="#" role="button" class="btn btn-primary" data-more-nav="' + _esc(cta) + '">Get started</a>',
        '</div></div></section>',
      ].join('');
    },
  };

  /** Compute list kinds. Returns an array. */
  function listKinds() {
    return [
      { id: 'hero', label: 'Hero' },
      { id: 'features', label: 'Features' },
      { id: 'pricing', label: 'Pricing' },
      { id: 'cta', label: 'CTA band' },
    ];
  }

  /** Build snippet. Returns the value selected by the condition. */
  function buildSnippet(kind) {
    const fn = SNIPPETS[kind];
    return fn ? fn() : '';
  }

  /** Parse html. Returns the result of parser.parseFromString. */
  function _parse(html) {
    if (typeof HtmlWebEdit !== 'undefined' && HtmlWebEdit._parseHtml) {
      // private — fall through
    }
    const parser = new DOMParser();
    if (/<html[\s>]/i.test(html)) return parser.parseFromString(html, 'text/html');
    return parser.parseFromString(
      '<!DOCTYPE html><html><head></head><body>' + html + '</body></html>',
      'text/html'
    );
  }

  /** Serialize doc. Returns the value selected by the condition. */
  function _serialize(doc) {
    if (!doc || !doc.documentElement) return '';
    const html = doc.documentElement.outerHTML;
    return html.indexOf('<!DOCTYPE') === 0 ? html : '<!DOCTYPE html>' + html;
  }

  /**
   * Insert a section before footer / cta-band when possible, else end of body.
   */
  function insert(kind) {
    if (typeof State === 'undefined') return false;
    if (!State.get('rawPageHtml')) {
      if (typeof UI !== 'undefined' && UI.showToast) {
        UI.showToast('Add sections on a live HTML page (open a template first)');
      }
      return false;
    }
    const snippet = buildSnippet(kind);
    if (!snippet) return false;

    let html = State.get('rawPageHtml');
    const doc = _parse(html);
    if (!doc || !doc.body) return false;

    const wrap = doc.createElement('div');
    wrap.innerHTML = snippet;
    const section = wrap.firstElementChild;
    if (!section) return false;

    const anchor =
      doc.body.querySelector('footer') ||
      doc.body.querySelector('[data-more-section="cta"], .cta-band, .site-footer');
    if (anchor && anchor.parentNode) {
      anchor.parentNode.insertBefore(section, anchor);
    } else {
      doc.body.appendChild(section);
    }

    let next = _serialize(doc);
    if (typeof HtmlWebEdit !== 'undefined' && HtmlWebEdit.prepareTemplateHtml) {
      next = HtmlWebEdit.prepareTemplateHtml(next);
    }
    if (typeof HtmlWebEdit !== 'undefined' && HtmlWebEdit.commitHtml) {
      if (!HtmlWebEdit.commitHtml(next)) return false;
    } else {
      return false;
    }
    if (typeof UI !== 'undefined' && UI.showToast) {
      const label = (listKinds().find(/** Match k.id to kind. */ function (k) { return k.id === kind; }) || {}).label || kind;
      UI.showToast(label + ' section added');
    }
    return true;
  }

  return { listKinds, buildSnippet, insert };
})();

window.HtmlSections = HtmlSections;
