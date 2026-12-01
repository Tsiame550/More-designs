const fs = require('fs');
const path = require('path');
const p = path.join(__dirname, '..', 'index.html');
let s = fs.readFileSync(p, 'utf8');
const start = s.indexOf('<body>');
const end = s.indexOf('<!-- ── AUTH MODAL');
if (start < 0 || end < 0) {
  console.error('markers not found', start, end);
  process.exit(1);
}
const body = `<body>
<div class="page-wrap">

<nav id="nav">
  <div class="nav-logo">
    <span class="sv-logo" aria-label="more"><span class="sv-logo-word">more</span><svg class="sv-logo-line" viewBox="0 0 120 10" aria-hidden="true"><path d="M4 5.5C32 9 88 9 116 3.5"/></svg></span>
  </div>
  <div class="nav-center">
    <span class="nav-link" onclick="scrollTo('features')">Product</span>
    <span class="nav-link" onclick="scrollTo('pricing')">Pricing</span>
    <a class="nav-link" href="login.html?mode=signin&redirect=community.html">Library</a>
  </div>
  <div class="nav-actions" id="nav-actions">
    <a href="login.html?mode=signin" class="btn-ghost">Sign in</a>
    <a href="login.html?mode=signup" class="btn-primary">Get started</a>
  </div>
</nav>

<div id="ann-bar">
  <span id="ann-text"></span>
  <a id="ann-cta" href="#" style="display:none" class="ann-cta"></a>
  <button class="ann-dismiss" id="ann-dismiss" title="Dismiss">&#x2715;</button>
</div>

<div id="ad-slot-top-banner" style="display:none;padding-top:calc(58px + var(--ann-offset,0px))"></div>

<section id="hero-section">
  <div class="hero-grid">
    <div class="hero-copy">
      <div class="hero-eyebrow">
        <span class="hero-dot"></span>
        <span id="hero-eyebrow-text">Design-to-ship platform</span>
      </div>
      <h1 id="hero-title">Design it.<br><em>Ship it. Own it.</em></h1>
      <p id="hero-subtitle" class="hero-sub">
        Design in the canvas, export code you can merge, and deploy to a live URL — without locking your site to our hosting.
      </p>
      <div class="hero-actions">
        <a href="login.html?mode=signup" class="btn-hero">Start free</a>
        <a href="login.html?mode=signin" class="btn-outline">Sign in</a>
      </div>
      <div class="hero-trust">
        <span><svg viewBox="0 0 16 16"><path d="M3 8l3 3 7-7"/></svg> Ownable HTML, CSS &amp; React</span>
        <span><svg viewBox="0 0 16 16"><path d="M3 8l3 3 7-7"/></svg> Deploy in one session</span>
        <span><svg viewBox="0 0 16 16"><path d="M3 8l3 3 7-7"/></svg> Editorial &amp; print via MegStudio</span>
      </div>
    </div>
    <div class="hero-visual">
      <div class="hero-media-glow" aria-hidden="true"></div>
      <div class="hero-media-frame">
        <div class="hero-media-chrome">
          <i></i><i></i><i></i>
          <span>more</span>
        </div>
        <div class="hero-media-body" id="hero-media-body">
          <div id="ad-slot-hero-media"></div>
          <div class="hero-preview-fallback" id="hero-preview-fallback">
            <div class="hero-preview-bar w60"></div>
            <div class="hero-preview-bar w40"></div>
            <div class="hero-preview-canvas">
              <svg viewBox="0 0 48 48"><rect x="6" y="8" width="36" height="28" rx="3"/><path d="M14 20h20M14 26h14M14 32h8"/></svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<div id="ad-slot-post-hero" style="display:none"></div>

<div class="stat-strip">
  <div class="stat-item">
    <div class="stat-num" id="stat-users">—</div>
    <div class="stat-desc">Registered users</div>
  </div>
  <div class="stat-item">
    <div class="stat-num" id="stat-files">—</div>
    <div class="stat-desc">Files created</div>
  </div>
  <div class="stat-item">
    <div class="stat-num" id="stat-countries">40+</div>
    <div class="stat-desc">Countries</div>
  </div>
</div>

<div id="ad-slot-mid" style="display:none"></div>

<section class="band" id="features">
  <div class="pillars">
    <article class="pillar">
      <h3>Code you own</h3>
      <p>Export semantic HTML, CSS tokens, and React that developers can merge — not a locked mockup.</p>
    </article>
    <article class="pillar">
      <h3>Deploy built in</h3>
      <p>Save to the cloud, ship to Netlify, Vercel, or FTP, and get a live URL in the same session.</p>
    </article>
    <article class="pillar">
      <h3>Beyond the screen</h3>
      <p>MegStudio covers editorial, print, and editions — the last mile Figma and Canva leave unfinished.</p>
    </article>
  </div>
</section>

<div id="ad-slot-between" style="display:none"></div>
<div id="ad-slot-pre-pricing" style="display:none"></div>
<div id="public-templates-grid" class="templates-grid" hidden></div>
<div id="testimonials" hidden></div>

<section class="band" id="pricing">
  <div class="pricing-grid">
    <div class="pricing-card">
      <div class="pricing-tier">Free</div>
      <div class="pricing-price"><sup>$</sup>0</div>
      <div class="pricing-cadence">forever</div>
      <div class="pricing-desc">For prototyping and side projects. No credit card.</div>
      <a href="login.html?mode=signup" class="pricing-btn" style="display:inline-flex;align-items:center;justify-content:center;text-decoration:none">Get started</a>
      <div class="pricing-features">
        <div class="pricing-feature"><span class="pricing-check">&#x2713;</span> 3 design projects</div>
        <div class="pricing-feature"><span class="pricing-check">&#x2713;</span> HTML and CSS export</div>
        <div class="pricing-feature"><span class="pricing-check">&#x2713;</span> Cloud autosave</div>
      </div>
    </div>
    <div class="pricing-card featured">
      <div class="pricing-tier">Pro</div>
      <div class="pricing-price"><sup>$</sup>12</div>
      <div class="pricing-cadence">per month, billed annually</div>
      <div class="pricing-desc">For professionals who design and ship every day.</div>
      <a href="login.html?mode=signup" class="pricing-btn primary" style="display:inline-flex;align-items:center;justify-content:center;text-decoration:none">Start 14-day trial</a>
      <div class="pricing-features">
        <div class="pricing-feature"><span class="pricing-check">&#x2713;</span> Unlimited projects</div>
        <div class="pricing-feature"><span class="pricing-check">&#x2713;</span> HTML, CSS, and React export</div>
        <div class="pricing-feature"><span class="pricing-check">&#x2713;</span> Deploy to your own infra</div>
        <div class="pricing-feature"><span class="pricing-check">&#x2713;</span> Version history</div>
      </div>
    </div>
    <div class="pricing-card">
      <div class="pricing-tier">Team</div>
      <div class="pricing-price"><sup>$</sup>29</div>
      <div class="pricing-cadence">per month, billed annually</div>
      <div class="pricing-desc">For agencies and small teams that ship together.</div>
      <button class="pricing-btn" onclick="window.location.href='mailto:hello@more.app?subject=Team%20Plan%20Enquiry'">Contact sales</button>
      <div class="pricing-features">
        <div class="pricing-feature"><span class="pricing-check">&#x2713;</span> Everything in Pro</div>
        <div class="pricing-feature"><span class="pricing-check">&#x2713;</span> Up to 10 members</div>
        <div class="pricing-feature"><span class="pricing-check">&#x2713;</span> Shared libraries</div>
      </div>
    </div>
  </div>
</section>

<footer>
  <div>
    <div class="footer-logo">
      <span class="sv-logo sv-logo--sm" aria-label="more"><span class="sv-logo-word">more</span><svg class="sv-logo-line" viewBox="0 0 120 10" aria-hidden="true"><path d="M4 5.5C32 9 88 9 116 3.5"/></svg></span>
    </div>
    <div class="footer-copy">&#169; 2026 more. All rights reserved.</div>
  </div>
  <div class="footer-links">
    <a class="footer-link" href="privacy.html">Privacy</a>
    <a class="footer-link" href="terms.html">Terms</a>
    <a class="footer-link" href="community.html">Library</a>
    <a class="footer-link" href="pricing.html">Pricing</a>
    <a class="footer-link" href="admin.html">Admin</a>
  </div>
</footer>

</div>

`;
s = s.slice(0, start) + body + s.slice(end);
fs.writeFileSync(p, s);
console.log('body replaced');
