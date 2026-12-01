/**
 * siteTemplateBuilder.js — Hand-crafted HTML pages for more templates.
 * No emojis; CSS-only icons; self-contained documents for iframe import.
 */
'use strict';

const DEFAULT_FONTS =
  "https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700&family=Instrument+Serif:ital@0;1&display=swap";

/** Curated photos — Picsum seeds (reliable); onerror falls back in photo() */
const STOCK_PHOTOS = {
  analytics: 'https://picsum.photos/seed/sv-analytics/1200/800',
  office: 'https://picsum.photos/seed/sv-office/1200/800',
  team: 'https://picsum.photos/seed/sv-team/900/700',
  developer: 'https://picsum.photos/seed/sv-developer/1200/800',
  studio: 'https://picsum.photos/seed/sv-studio/1200/800',
  portrait: 'https://picsum.photos/seed/sv-portrait/800/800',
  ceramic1: 'https://picsum.photos/seed/sv-ceramic1/800/800',
  ceramic2: 'https://picsum.photos/seed/sv-ceramic2/800/800',
  ceramic3: 'https://picsum.photos/seed/sv-ceramic3/800/800',
  ceramic4: 'https://picsum.photos/seed/sv-ceramic4/800/800',
  restaurant: 'https://picsum.photos/seed/sv-restaurant/1200/800',
  food: 'https://picsum.photos/seed/sv-food/800/800',
  writing: 'https://picsum.photos/seed/sv-writing/1200/800',
  classroom: 'https://picsum.photos/seed/sv-classroom/1200/800',
  legal: 'https://picsum.photos/seed/sv-legal/1200/800',
  launch: 'https://picsum.photos/seed/sv-launch/1200/800',
  workspace: 'https://picsum.photos/seed/sv-workspace/1200/800',
  gallery1: 'https://picsum.photos/seed/sv-gallery1/800/800',
  gallery2: 'https://picsum.photos/seed/sv-gallery2/800/800',
  gallery3: 'https://picsum.photos/seed/sv-gallery3/800/800',
};

/**
 * Portable template rules (passthrough / canvas iframe):
 * OK: semantic HTML, CSS, real <input>/<textarea>/<select>, <table>, <img> with picsum,
 *     Google Fonts, flex/grid, data-more-nav on <a> and type="button" controls.
 * Avoid: inline <script>, nested <iframe>/<video>, form action to real URLs,
 *        JS widgets (charts, carousels), :hover-only critical content.
 * Forms do not submit (editor blocks navigation); inputs are typeable in iframe preview.
 * Editing individual fields on canvas requires breaking passthrough (first canvas edit).
 */

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Compute slugify. Returns the transformed text. */
function slugify(label) {
  const key = String(label || '').toLowerCase().trim();
  const aliases = {
    'sign up': 'signup', 'log in': 'login', 'sign in': 'login',
    'get started': 'signup', 'create workspace': 'dashboard',
    'contact us': 'contact', 'get in touch': 'contact',
    'view our work': 'work', 'read the docs': 'docs', 'view pricing': 'pricing',
    'join the waitlist': 'waitlist', 'book a table': 'reserve', 'view menu': 'menu',
    'schedule a call': 'contact', 'schedule call': 'contact', 'our services': 'services',
    'browse courses': 'courses', 'view projects': 'projects', 'view cart': 'cart',
    'shop collection': 'shop', 'read latest': 'article', 'subscribe': 'subscribe',
    'start free trial': 'signup', 'view product tour': 'product', 'get api key': 'login',
    'start learning': 'profile', 'enroll now': 'profile', 'proceed to checkout': 'checkout',
    'see features': 'features', 'features': 'features', 'pricing': 'pricing',
    'customers': 'product', 'docs': 'docs', 'status': 'docs', 'work': 'work',
    'about': 'about', 'contact': 'contact', 'menu': 'menu', 'reserve': 'reserve',
    'courses': 'courses', 'services': 'services', 'articles': 'article',
  };
  if (aliases[key]) return aliases[key];
  return key.replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}

/** Create builder. Returns an object containing brand, theme, stock, shell, nav, footer. */
function createBuilder(config) {
  const brand = config.brand || 'Brand';
  const t = {
    bg: '#F7F6F2',
    surface: '#FFFFFF',
    surface2: '#F0EEE9',
    accent: '#1B4FD8',
    accent2: '#0EA5E9',
    text: '#141410',
    muted: '#56544C',
    border: 'rgba(0,0,0,0.08)',
    ...config.theme,
  };
  const fonts = config.fonts || DEFAULT_FONTS;

  const baseCss = `
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html{font-size:16px}
body{font-family:'DM Sans',system-ui,sans-serif;background:${t.bg};color:${t.text};line-height:1.5;-webkit-font-smoothing:antialiased}
.serif{font-family:'Instrument Serif',Georgia,serif;font-weight:400}
.wrap{width:100%;max-width:1440px;margin:0 auto;padding:0 64px}
section{display:block;width:100%}
.nav-bar{display:flex;align-items:center;justify-content:space-between;padding:22px 0;border-bottom:1px solid ${t.border}}
.logo{font-weight:700;font-size:18px;letter-spacing:-0.02em;display:flex;align-items:center;gap:10px}
.logo-mark{width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,${t.accent},${t.accent2})}
.nav-links{display:flex;align-items:center;gap:28px;font-size:14px;flex-wrap:wrap}
.nav-links a{color:${t.muted};text-decoration:none;font-weight:500}
.btn{display:inline-flex;align-items:center;justify-content:center;padding:11px 20px;border-radius:8px;font-size:14px;font-weight:600;text-decoration:none;border:none;cursor:pointer;font-family:inherit}
.btn-primary{background:${t.accent};color:#fff;box-shadow:0 1px 2px rgba(0,0,0,.08),0 4px 14px rgba(0,0,0,.1)}
.btn-secondary{background:${t.surface};color:${t.text};border:1px solid ${t.border}}
.badge{display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;background:${t.surface};border:1px solid ${t.border};font-size:12px;font-weight:600;color:${t.muted}}
.badge-dot{width:6px;height:6px;border-radius:50%;background:#22c55e}
.hero{padding:72px 0 56px;text-align:center}
.hero h1{font-size:clamp(40px,5vw,64px);line-height:1.05;letter-spacing:-0.03em;max-width:820px;margin:0 auto 18px}
.hero p{font-size:18px;color:${t.muted};max-width:560px;margin:0 auto 28px;line-height:1.65}
.hero-actions{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-bottom:48px}
.section-head{text-align:center;max-width:640px;margin:0 auto 48px}
.section-head h2{font-size:36px;letter-spacing:-0.02em;margin-bottom:12px}
.section-head p{color:${t.muted};font-size:16px;line-height:1.6}
.feat-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
.feat-card{background:${t.surface};border:1px solid ${t.border};border-radius:14px;padding:28px}
.feat-icon{width:44px;height:44px;border-radius:10px;background:${t.surface2};display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;color:${t.accent};letter-spacing:-0.02em;margin-bottom:16px;border:1px solid ${t.border}}
.feat-card h3{font-size:17px;font-weight:700;margin-bottom:8px}
.feat-card p{font-size:14px;color:${t.muted};line-height:1.55}
.footer{padding:40px 0 56px;border-top:1px solid ${t.border}}
.footer-row{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:16px;font-size:13px;color:${t.muted}}
.pricing-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;padding:48px 0 64px}
.price-card{background:${t.surface};border:1px solid ${t.border};border-radius:16px;padding:28px}
.price-card.featured{border-color:${t.accent};box-shadow:0 12px 40px rgba(0,0,0,.08)}
.price-card h3{font-size:16px;font-weight:700;margin-bottom:6px}
.price-card .amt{font-size:40px;font-weight:700;letter-spacing:-0.03em;margin:12px 0}
.price-card ul{list-style:none;font-size:14px;color:${t.muted};line-height:2}
.auth-wrap{padding:64px 0 80px;display:flex;justify-content:center}
.auth-card{width:min(100%,420px);background:${t.surface};border:1px solid ${t.border};border-radius:16px;padding:36px;box-shadow:0 8px 32px rgba(20,20,16,.06)}
.auth-card h1{font-size:26px;margin-bottom:8px;text-align:center}
.auth-card p{font-size:14px;color:${t.muted};text-align:center;margin-bottom:24px}
.auth-form{text-align:left}
.auth-hint{font-size:12px;color:${t.muted};text-align:center;margin-top:16px;line-height:1.5}
.form-group{margin-bottom:14px}
.form-group label{display:block;font-size:13px;font-weight:600;margin-bottom:6px;color:${t.text}}
.input,input.input,textarea.input,select.input{width:100%;min-height:44px;padding:0 14px;border-radius:8px;border:1px solid ${t.border};background:${t.surface};font-family:inherit;font-size:14px;color:${t.text}}
textarea.input{min-height:108px;padding:12px 14px;resize:vertical;line-height:1.5}
select.input{cursor:pointer}
.input::placeholder{color:#9A9890}
.input:focus{outline:2px solid ${t.accent};outline-offset:0;border-color:${t.accent}}
.form-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.field{height:44px;border-radius:8px;border:1px solid ${t.border};background:${t.surface2};margin-bottom:12px}
.dash-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:16px;padding:32px 0 64px}
.dash-card{background:${t.surface};border:1px solid ${t.border};border-radius:12px;padding:22px}
.data-table-wrap{overflow:auto;border:1px solid ${t.border};border-radius:12px;background:${t.surface}}
.data-table{width:100%;border-collapse:collapse;font-size:13px}
.data-table th,.data-table td{padding:12px 14px;text-align:left;border-bottom:1px solid ${t.border}}
.data-table th{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:${t.muted};background:${t.surface2}}
.data-table tr:last-child td{border-bottom:none}
.cart-thumb{width:64px;height:64px;border-radius:8px;object-fit:cover;border:1px solid ${t.border}}
.data-table .pill{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;background:${t.surface2}}
.activity-list{list-style:none}
.activity-item{display:flex;gap:12px;padding:14px 0;border-bottom:1px solid ${t.border};font-size:14px}
.activity-item:last-child{border-bottom:none}
.activity-dot{width:8px;height:8px;border-radius:50%;background:${t.accent};margin-top:7px;flex-shrink:0}
.activity-meta{font-size:12px;color:${t.muted};margin-top:2px}
.code-block{background:#0F172A;color:#E2E8F0;border-radius:12px;padding:18px 20px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13px;line-height:1.6;overflow:auto}
.code-block .kw{color:#7DD3FC}.code-block .str{color:#86EFAC}.code-block .cm{color:#64748B}
.logo-client{display:inline-flex;align-items:center;gap:10px;font-size:15px;font-weight:600;color:#6B6960}
.logo-client-mark{width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,${t.surface2},${t.bg});border:1px solid ${t.border};display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:${t.accent}}
.grid-2{display:grid;grid-template-columns:repeat(2,1fr);gap:20px;padding:32px 0 64px}
.product-card{background:${t.surface};border:1px solid ${t.border};border-radius:12px;overflow:hidden}
.product-img{height:200px;background:linear-gradient(145deg,${t.surface2},${t.bg});overflow:hidden}
.product-img img{width:100%;height:100%;object-fit:cover;display:block}
.product-body{padding:20px}
.product-body h3{font-size:16px;margin-bottom:6px}
.product-body p{font-size:14px;color:${t.muted};margin-bottom:12px}
.product-body strong{font-size:18px}
.menu-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:16px;padding:32px 0 64px}
.menu-item{background:${t.surface};border:1px solid ${t.border};border-radius:12px;padding:22px;display:flex;justify-content:space-between;align-items:flex-start;gap:16px}
.menu-item h3{font-size:16px;margin-bottom:4px}
.menu-item p{font-size:13px;color:${t.muted};max-width:360px}
.menu-item span{font-weight:700;white-space:nowrap}
.article{padding:48px 0 64px}
.article h1{font-size:42px;letter-spacing:-0.02em;margin-bottom:12px;max-width:720px}
.article .meta{font-size:13px;color:${t.muted};margin-bottom:28px}
.article p{font-size:17px;line-height:1.75;color:${t.text};max-width:680px;margin-bottom:18px}
.contact-grid{display:grid;grid-template-columns:1fr 1fr;gap:32px;padding:48px 0 64px}
.contact-card{background:${t.surface};border:1px solid ${t.border};border-radius:14px;padding:28px}
.mockup{margin:0 auto 72px;max-width:1080px;background:${t.surface};border:1px solid ${t.border};border-radius:16px;box-shadow:0 24px 64px rgba(20,20,16,.08);overflow:hidden}
.mockup-bar{display:flex;align-items:center;gap:8px;padding:12px 16px;border-bottom:1px solid ${t.border};background:${t.surface2}}
.mockup-dot{width:10px;height:10px;border-radius:50%;background:#E8E5DE}
.mockup-body{padding:28px;min-height:280px}
.stat-row{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:20px}
.stat-card{background:${t.surface2};border-radius:10px;padding:14px 16px;border:1px solid ${t.border}}
.stat-card strong{display:block;font-size:22px;margin-bottom:2px}
.stat-card span{font-size:12px;color:${t.muted}}
.chart{display:flex;align-items:flex-end;gap:8px;height:120px;padding:16px;background:${t.surface2};border-radius:10px;border:1px solid ${t.border}}
.chart span{flex:1;border-radius:6px 6px 2px 2px;background:linear-gradient(180deg,${t.accent2},${t.accent})}
.logos{padding:40px 0;border-top:1px solid ${t.border};border-bottom:1px solid ${t.border};background:${t.surface}}
.logos p{text-align:center;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:${t.muted};margin-bottom:20px}
.logos-row{display:flex;flex-wrap:wrap;justify-content:center;gap:28px 36px}
.cta-band{padding:72px 0;text-align:center}
.cta-band h2{font-size:32px;margin-bottom:12px}
.cta-band p{color:${t.muted};margin-bottom:24px}
.hero-split{display:grid;grid-template-columns:1fr 1fr;gap:48px;align-items:center;padding:64px 0 48px}
.hero-split .hero-copy{text-align:left}
.hero-split .hero-copy h1{margin:0 0 16px;max-width:none}
.hero-split .hero-copy p{margin:0 0 24px;max-width:none}
.hero-split .hero-actions{justify-content:flex-start;margin-bottom:0}
.hero-visual{border-radius:20px;overflow:hidden;box-shadow:0 32px 64px rgba(20,20,16,.12);border:1px solid ${t.border}}
.hero-visual img{width:100%;height:100%;object-fit:cover;display:block;min-height:380px}
.photo-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;padding:32px 0 64px}
.photo-grid img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:14px;border:1px solid ${t.border}}
.photo-wide{width:100%;max-height:520px;object-fit:cover;border-radius:18px;border:1px solid ${t.border}}
.testimonial-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:20px;padding:48px 0 64px}
.testimonial-card{background:${t.surface};border:1px solid ${t.border};border-radius:16px;padding:28px}
.testimonial-card p{font-size:16px;line-height:1.65;color:${t.text};margin-bottom:20px}
.testimonial-author{display:flex;align-items:center;gap:12px}
.testimonial-author img{width:44px;height:44px;border-radius:50%;object-fit:cover}
.testimonial-author strong{display:block;font-size:14px}
.testimonial-author span{font-size:12px;color:${t.muted}}

/* ---- Refined visual polish ---- */
::selection{background:${t.accent};color:#fff}
a{outline-color:${t.accent}}
.btn:focus-visible,a:focus-visible,button:focus-visible{outline:2px solid ${t.accent};outline-offset:2px}
.feat-card,.price-card,.product-card,.testimonial-card,.dash-card,.contact-card,.mockup{box-shadow:0 1px 2px rgba(20,20,16,.03)}
.price-card.featured{position:relative}
.price-card.featured::before{content:'Most popular';position:absolute;top:-12px;left:50%;transform:translateX(-50%);background:${t.accent};color:#fff;font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;padding:4px 12px;border-radius:999px;white-space:nowrap}
.footer{padding:56px 0 28px}
.footer-top{display:grid;grid-template-columns:1.4fr repeat(3,1fr);gap:32px;padding-bottom:36px;margin-bottom:24px;border-bottom:1px solid ${t.border}}
.footer-brand p{font-size:13px;color:${t.muted};line-height:1.6;margin-top:10px;max-width:260px}
.footer-col h4{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:${t.muted};margin-bottom:14px}
.footer-col a{display:block;font-size:14px;color:${t.text};text-decoration:none;margin-bottom:10px;opacity:.82}
.footer-col a:hover{opacity:1;color:${t.accent}}
.footer-bottom{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;font-size:13px;color:${t.muted}}
.stats-bar{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;padding:0 0 72px}
.stats-bar .stat{text-align:center;padding:24px 12px;border-right:1px solid ${t.border}}
.stats-bar .stat:last-child{border-right:none}
.stats-bar .stat strong{display:block;font-size:34px;letter-spacing:-0.02em;margin-bottom:6px}
.stats-bar .stat span{font-size:13px;color:${t.muted}}
.faq-list{max-width:760px;margin:0 auto;padding:0 0 72px}
.faq-item{border-bottom:1px solid ${t.border};padding:22px 0}
.faq-item h3{font-size:16px;font-weight:600;margin-bottom:8px}
.faq-item p{font-size:14px;color:${t.muted};line-height:1.65}

/* ---- Responsive breakpoints ---- */
@media (max-width: 1080px){
  .wrap{padding:0 40px}
  .feat-grid,.pricing-grid,.testimonial-grid,.footer-top{grid-template-columns:repeat(2,1fr)}
  .stats-bar{grid-template-columns:repeat(2,1fr)}
  .stats-bar .stat:nth-child(2){border-right:none}
}
@media (max-width: 860px){
  .hero-split{grid-template-columns:1fr;gap:32px}
  .hero-split .hero-copy{text-align:center}
  .hero-split .hero-copy .hero-actions{justify-content:center}
  .hero-visual img{min-height:260px}
  .dash-grid,.grid-2,.contact-grid,.menu-grid,.photo-grid{grid-template-columns:1fr}
}
@media (max-width: 640px){
  .wrap{padding:0 20px}
  .nav-bar{padding:16px 0;flex-wrap:wrap;gap:12px}
  .nav-links{gap:16px;width:100%;justify-content:flex-start;order:3}
  .hero{padding:48px 0 32px}
  .hero h1,.section-head h2{font-size:clamp(28px,7vw,36px)}
  .hero p{font-size:16px}
  .feat-grid,.pricing-grid,.testimonial-grid,.footer-top,.stats-bar{grid-template-columns:1fr}
  .footer-top{gap:28px}
  .stats-bar .stat{border-right:none;border-bottom:1px solid ${t.border};padding-bottom:20px}
  .stats-bar .stat:last-child{border-bottom:none}
  .cta-band h2{font-size:26px}
  .article h1{font-size:30px}
  .mockup-body{padding:18px}
  .stat-row{grid-template-columns:1fr}
  .footer-bottom{flex-direction:column;align-items:flex-start}
}
`;

  const animCss = `
@keyframes sv-rise{from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:none}}
@keyframes sv-scale-in{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:scale(1)}}
@keyframes sv-slide-in{from{opacity:0;transform:translateX(-32px)}to{opacity:1;transform:none}}
@keyframes sv-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes sv-shimmer{0%{background-position:0% 50%}100%{background-position:200% 50%}}
@keyframes sv-bar-grow{from{transform:scaleY(0)}to{transform:scaleY(1)}}
.a-rise{animation:sv-rise .75s cubic-bezier(.22,1,.36,1) both}
.a-scale{animation:sv-scale-in .7s cubic-bezier(.34,1.2,.64,1) both}
.a-slide{animation:sv-slide-in .7s cubic-bezier(.22,1,.36,1) both}
.a-float{animation:sv-float 4s ease-in-out infinite}
.d1{animation-delay:.08s}.d2{animation-delay:.18s}.d3{animation-delay:.28s}.d4{animation-delay:.4s}
.feat-card,.price-card,.product-card,.menu-item{transition:transform .25s ease,box-shadow .25s ease}
.feat-card:hover,.price-card:hover,.product-card:hover{transform:translateY(-5px);box-shadow:0 20px 40px rgba(20,20,16,.1)}
.btn{transition:transform .18s ease,box-shadow .18s ease,filter .18s ease}
.btn:hover{transform:translateY(-2px);filter:brightness(1.04)}
.chart span{transform-origin:bottom;animation:sv-bar-grow 1s cubic-bezier(.22,1,.36,1) both}
.chart span:nth-child(1){animation-delay:.1s}.chart span:nth-child(2){animation-delay:.18s}
.chart span:nth-child(3){animation-delay:.26s}.chart span:nth-child(4){animation-delay:.34s}
.chart span:nth-child(5){animation-delay:.42s}.chart span:nth-child(6){animation-delay:.5s}
.chart span:nth-child(7){animation-delay:.58s}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
`;

  /** Compute shell. */
  function shell(title, sections) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(title)} — ${esc(brand)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link href="${fonts}" rel="stylesheet"/>
<style>${baseCss}${animCss}</style>
</head>
<body>
${sections}
</body>
</html>`;
  }

  /** Compute photo. */
  function photo(slot, src, alt, className) {
    const cls = className ? ` class="${className}"` : '';
    const fallback = 'https://picsum.photos/seed/' + encodeURIComponent(slot || 'photo') + '/1200/800';
    return `<img data-more-image="${esc(slot)}" src="${esc(src)}" alt="${esc(alt || slot)}"` +
      ` referrerpolicy="no-referrer" crossorigin="anonymous" loading="lazy"` +
      ` onerror="this.onerror=null;this.src='${fallback}'"${cls}/>`;
  }

  /** Compute form field. */
  function formField(label, opts) {
    opts = opts || {};
    const type = opts.type || 'text';
    const name = opts.name || type;
    const id = 'sv-' + String(name).replace(/[^a-z0-9]/gi, '-');
    const ph = opts.placeholder ? ` placeholder="${esc(opts.placeholder)}"` : '';
    const ac = opts.autocomplete ? ` autocomplete="${esc(opts.autocomplete)}"` : '';
    const val = opts.value ? ` value="${esc(opts.value)}"` : '';
    if (type === 'textarea') {
      return `<div class="form-group"><label for="${id}">${esc(label)}</label><textarea id="${id}" name="${esc(name)}" class="input"${ph}${ac} rows="${opts.rows || 4}"></textarea></div>`;
    }
    if (type === 'select') {
      const optsHtml = (opts.options || []).map(/** Build the formatted text. */ function (o) {
        if (typeof o === 'string') return `<option>${esc(o)}</option>`;
        return `<option value="${esc(o.value || o.label)}">${esc(o.label)}</option>`;
      }).join('');
      return `<div class="form-group"><label for="${id}">${esc(label)}</label><select id="${id}" name="${esc(name)}" class="input">${optsHtml}</select></div>`;
    }
    return `<div class="form-group"><label for="${id}">${esc(label)}</label><input id="${id}" type="${esc(type)}" name="${esc(name)}" class="input"${ph}${ac}${val}/></div>`;
  }

  /** Compute form actions. Returns html. */
  function formActions(cta, ctaSlug, secondary, opts) {
    opts = opts || {};
    const nav = ctaSlug || slugify(cta);
    const width = opts.inline ? '' : 'width:100%;';
    let html = `<button type="button" data-more-nav="${esc(nav)}" class="btn btn-primary" style="${width}margin-top:4px">${esc(cta)}</button>`;
    if (secondary) {
      html += `<p style="text-align:center;margin-top:14px;font-size:13px;color:${t.muted}">${secondary}</p>`;
    }
    return html;
  }

  /** Compute auth card. */
  function authCard(title, sub, bodyHtml, hint) {
    return `<section class="auth-wrap"><div class="auth-card a-scale">
  <h1>${esc(title)}</h1>
  <p>${esc(sub)}</p>
  ${bodyHtml}
  <p class="auth-hint">${esc(hint || 'Demo form — nothing is sent to a server.')}</p>
</div></section>`;
  }

  /** Render btn. */
  function renderBtn(a) {
    const slug = a.navTo || slugify(a.label);
    return `<a href="#" role="button" data-more-nav="${esc(slug)}" class="btn ${a.primary ? 'btn-primary' : 'btn-secondary'}">${esc(a.label)}</a>`;
  }

  /** Compute nav. */
  function nav(links, ctaLabel, ctaSlug) {
    const linkHtml = (links || []).map(/** Build the formatted text. */ function (l) {
      if (typeof l === 'string') {
        const s = slugify(l);
        return `<a href="#" data-more-nav="${esc(s)}">${esc(l)}</a>`;
      }
      return `<a href="#" data-more-nav="${esc(l.slug)}">${esc(l.label)}</a>`;
    }).join('');
    const ctaNav = ctaSlug || slugify(ctaLabel || 'signup');
    return `<section style="background:${t.surface}">
<div class="wrap">
<nav class="nav-bar a-rise">
  <div class="logo"><span class="logo-mark"></span>${esc(brand)}</div>
  <div class="nav-links">${linkHtml}<a href="#" role="button" data-more-nav="${esc(ctaNav)}" class="btn btn-primary" style="padding:8px 16px">${esc(ctaLabel || 'Get started')}</a></div>
</nav>
</div>
</section>`;
  }

  /** Compute footer. */
  function footer(opts) {
    const isPlain = typeof opts === 'string' || !opts;
    const tagline = isPlain ? 'Built by a small team that cares about the details.' : (opts.tagline || 'Built by a small team that cares about the details.');
    const columns = isPlain ? [] : (opts.columns || []);
    const copyright = isPlain ? opts : opts.copyright;

    const colsHtml = columns.map(/** Build the formatted text. */ col => {
      const links = (col.links || []).map(/** Build the formatted text. */ l => {
        const label = typeof l === 'string' ? l : l.label;
        const slug = typeof l === 'string' ? slugify(l) : (l.slug || slugify(l.label));
        return `<a href="#" data-more-nav="${esc(slug)}">${esc(label)}</a>`;
      }).join('');
      return `<div class="footer-col"><h4>${esc(col.title)}</h4>${links}</div>`;
    }).join('');

    const topHtml = columns.length ? `<div class="footer-top">
  <div class="footer-brand"><div class="logo"><span class="logo-mark"></span>${esc(brand)}</div><p>${esc(tagline)}</p></div>
  ${colsHtml}
</div>` : '';

    return `<section class="footer">
<div class="wrap">
  ${topHtml}
  <div class="footer-bottom">
    ${columns.length ? '' : `<div class="logo"><span class="logo-mark"></span>${esc(brand)}</div>`}
    <span>${esc(copyright || `© 2026 ${brand} · Privacy · Terms`)}</span>
  </div>
</div>
</section>`;
  }

  /** Compute stats bar. */
  function statsBar(items) {
    const html = (items || []).map(/** Build the formatted text. */ (s, i) =>
      `<div class="stat a-scale d${Math.min(i + 1, 4)}"><strong>${esc(s.value)}</strong><span>${esc(s.label)}</span></div>`
    ).join('');
    return `<section style="padding:8px 0 0"><div class="wrap stats-bar">${html}</div></section>`;
  }

  /** Compute faq. */
  function faq(items) {
    const html = (items || []).map(/** Build the formatted text. */ (f, i) =>
      `<div class="faq-item a-rise d${Math.min(i + 1, 4)}"><h3>${esc(f.q)}</h3><p>${esc(f.a)}</p></div>`
    ).join('');
    return `<section style="padding:16px 0 0"><div class="wrap"><div class="section-head a-rise"><h2>Frequently asked questions</h2></div></div><div class="wrap faq-list">${html}</div></section>`;
  }

  /** Compute hero. */
  function hero(opts) {
    return `<section style="background:${t.bg}">
<div class="wrap hero">
  ${opts.badge ? `<div class="badge a-scale"><span class="badge-dot"></span> ${esc(opts.badge)}</div>` : ''}
  <h1 class="serif a-rise d1">${opts.headline}</h1>
  <p class="a-rise d2">${esc(opts.sub)}</p>
  <div class="hero-actions a-scale d3">
    ${(opts.actions || []).map(renderBtn).join('')}
  </div>
</div>
</section>`;
  }

  /** Compute hero split. */
  function heroSplit(opts) {
    const imgSrc = opts.image || STOCK_PHOTOS.office;
    const slot = opts.imageSlot || 'hero';
    return `<section style="background:${t.bg}">
<div class="wrap hero-split">
  <div class="hero-copy">
    ${opts.badge ? `<div class="badge a-scale" style="margin-bottom:16px"><span class="badge-dot"></span> ${esc(opts.badge)}</div>` : ''}
    <h1 class="serif a-rise d1">${opts.headline}</h1>
    <p class="a-rise d2">${esc(opts.sub)}</p>
    <div class="hero-actions a-scale d3">
      ${(opts.actions || []).map(renderBtn).join('')}
    </div>
  </div>
  <div class="hero-visual a-float d2">${photo(slot, imgSrc, opts.imageAlt || 'Hero')}</div>
</div>
</section>`;
  }

  /** Compute features. */
  function features(title, sub, cards) {
    const cardsHtml = cards.map(/** Build the formatted text. */ (c, i) =>
      `<article class="feat-card a-scale d${Math.min(i + 1, 4)}"><div class="feat-icon">${esc(c.icon)}</div><h3>${esc(c.title)}</h3><p>${esc(c.body)}</p></article>`
    ).join('');
    return `<section style="padding:80px 0">
<div class="wrap">
  <div class="section-head a-rise"><h2>${esc(title)}</h2><p>${esc(sub)}</p></div>
  <div class="feat-grid">${cardsHtml}</div>
</div>
</section>`;
  }

  /** Compute photo gallery. */
  function photoGallery(slots) {
    const html = (slots || []).map(/** Compute photo. */ (s, i) =>
      photo(s.slot, s.src || STOCK_PHOTOS.gallery1, s.alt || s.slot, `a-scale d${Math.min(i + 1, 4)}`)
    ).join('');
    return `<section><div class="wrap photo-grid">${html}</div></section>`;
  }

  /** Compute photo wide. */
  function photoWide(slot, src, alt) {
    return `<section style="padding:32px 0"><div class="wrap">${photo(slot, src || STOCK_PHOTOS.office, alt || slot, 'photo-wide a-rise')}</div></section>`;
  }

  /** Compute testimonials. */
  function testimonials(items) {
    const html = (items || []).map(/** Build the formatted text. */ (item, i) =>
      `<article class="testimonial-card a-scale d${Math.min(i + 1, 4)}">
        <p>"${esc(item.quote)}"</p>
        <div class="testimonial-author">
          ${photo(item.avatarSlot || `avatar-${i}`, item.avatar || STOCK_PHOTOS.portrait, item.name)}
          <div><strong>${esc(item.name)}</strong><span>${esc(item.role)}</span></div>
        </div>
      </article>`
    ).join('');
    return `<section style="background:${t.surface2}"><div class="wrap"><div class="section-head a-rise" style="padding-top:48px"><h2>What teams say</h2></div><div class="testimonial-grid">${html}</div></div></section>`;
  }

  /** Compute pricing. */
  function pricing(plans) {
    const html = plans.map(/** Build the formatted text. */ (p, i) =>
      `<article class="price-card a-scale d${Math.min(i + 1, 4)}${p.featured ? ' featured' : ''}">
        <h3>${esc(p.name)}</h3>
        <div class="amt">${esc(p.price)}</div>
        <ul>${(p.items || []).map(/** Build the formatted text. */ i => `<li>${esc(i)}</li>`).join('')}</ul>
        <div style="margin-top:20px"><a href="#" role="button" data-more-nav="${esc(p.navTo || slugify(p.cta))}" class="btn ${p.featured ? 'btn-primary' : 'btn-secondary'}" style="width:100%">${esc(p.cta)}</a></div>
      </article>`
    ).join('');
    return `<section style="padding:64px 0 0;background:${t.bg}">
<div class="wrap" style="text-align:center">
  <h2 style="font-size:40px;letter-spacing:-0.02em;margin-bottom:10px">Pricing</h2>
  <p style="color:${t.muted};margin-bottom:8px">Transparent plans for teams of every size.</p>
</div>
<div class="wrap pricing-grid">${html}</div>
</section>`;
  }

  /** Compute auth. Returns the result of authCard. */
  function auth(title, sub, cta, ctaSlug, fields, opts) {
    opts = opts || {};
    const nav = ctaSlug || slugify(cta);
    const fieldList = fields || [
      { label: 'Work email', type: 'email', name: 'email', placeholder: 'you@company.com', autocomplete: 'email' },
      { label: 'Password', type: 'password', name: 'password', placeholder: '••••••••', autocomplete: 'current-password' },
    ];
    const body = `<form class="auth-form" action="#" method="post" novalidate>
      ${fieldList.map(/** Compute form field. */ function (f) { return formField(f.label, f); }).join('')}
      ${formActions(cta, nav, opts.secondary)}
    </form>`;
    return authCard(title, sub, body, opts.hint);
  }

  /** Compute signup form. Returns the result of auth. */
  function signupForm(title, sub, cta, ctaSlug) {
    return auth(title, sub, cta, ctaSlug, [
      { label: 'Full name', type: 'text', name: 'name', placeholder: 'Alex Morgan', autocomplete: 'name' },
      { label: 'Work email', type: 'email', name: 'email', placeholder: 'you@company.com', autocomplete: 'email' },
      { label: 'Company', type: 'text', name: 'company', placeholder: 'Acme Inc.' },
      { label: 'Password', type: 'password', name: 'password', placeholder: 'Min. 8 characters', autocomplete: 'new-password' },
    ], { secondary: 'Already have an account? <a href="#" data-more-nav="login">Sign in</a>' });
  }

  /** Compute reservation form. Returns the result of authCard. */
  function reservationForm(title, sub, cta, ctaSlug) {
    const nav = ctaSlug || slugify(cta || 'reserve');
    const body = `<form class="auth-form" action="#" method="post" novalidate>
      <div class="form-row">
        ${formField('Date', { type: 'date', name: 'date', value: '2026-03-15' })}
        ${formField('Time', { type: 'select', name: 'time', options: ['5:00 PM', '5:30 PM', '6:00 PM', '7:00 PM', '8:00 PM'] })}
      </div>
      <div class="form-row">
        ${formField('Guests', { type: 'select', name: 'guests', options: ['2 guests', '3 guests', '4 guests', '5 guests', '6 guests'] })}
        ${formField('Phone', { type: 'tel', name: 'phone', placeholder: '(555) 123-4567', autocomplete: 'tel' })}
      </div>
      ${formField('Name on reservation', { type: 'text', name: 'name', placeholder: 'Jordan Lee', autocomplete: 'name' })}
      ${formField('Special requests', { type: 'textarea', name: 'notes', placeholder: 'Allergies, celebrations, seating preference…', rows: 3 })}
      ${formActions(cta || 'Confirm reservation', nav)}
    </form>`;
    return authCard(title, sub, body);
  }

  /** Subscribe to form. Returns the result of authCard. */
  function subscribeForm(title, sub) {
    const body = `<form class="auth-form" action="#" method="post" novalidate>
      ${formField('Email', { type: 'email', name: 'email', placeholder: 'you@newsletter.com', autocomplete: 'email' })}
      ${formField('Topics', { type: 'select', name: 'topic', options: ['Product & design', 'Engineering', 'All posts'] })}
      ${formActions('Subscribe', 'subscribe')}
    </form>`;
    return authCard(title, sub, body);
  }

  /** Compute dashboard greeting. */
  function dashboardGreeting(name, stat, extras) {
    extras = extras || {};
    const tableBlock = extras.table ? dataTable(extras.table.title, extras.table.columns, extras.table.rows) : '';
    const activityBlock = extras.activity ? activityFeed(extras.activity.title, extras.activity.items) : '';
    return `<section style="padding:40px 0 0;background:${t.bg}">
<div class="wrap">
  <h2 style="font-size:28px;margin-bottom:6px">Good morning, ${esc(name)}</h2>
  <p style="color:${t.muted};margin-bottom:8px">${esc(stat)}</p>
</div>
<div class="wrap dash-grid">
  <article class="dash-card"><h3 style="margin-bottom:8px">Weekly active users</h3><strong style="font-size:32px">12,481</strong><p style="color:${t.muted};font-size:13px;margin-top:6px">Up 12% vs last week</p></article>
  <article class="dash-card"><h3 style="margin-bottom:8px">Trial conversion</h3><strong style="font-size:32px">18.6%</strong><p style="color:${t.muted};font-size:13px;margin-top:6px">Above benchmark</p></article>
  <article class="dash-card" style="grid-column:1/-1"><h3 style="margin-bottom:12px">Signup trend</h3><div class="chart" style="height:100px"><span style="height:100%"></span><span style="height:78%"></span><span style="height:62%"></span><span style="height:48%"></span><span style="height:36%"></span></div></article>
</div>
${tableBlock}${activityBlock}
</section>`;
  }

  /** Compute data table. */
  function dataTable(title, columns, rows) {
    const head = (columns || []).map(/** Build the formatted text. */ function (c) { return `<th>${esc(c)}</th>`; }).join('');
    const body = (rows || []).map(/** Build the formatted text. */ function (row) {
      const cells = row.map(/** Build the formatted text. */ function (cell) { return `<td>${cell}</td>`; }).join('');
      return `<tr>${cells}</tr>`;
    }).join('');
    return `<section style="padding:0 0 48px"><div class="wrap">
      <h3 style="font-size:18px;margin-bottom:14px">${esc(title)}</h3>
      <div class="data-table-wrap"><table class="data-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>
    </div></section>`;
  }

  /** Compute activity feed. */
  function activityFeed(title, items) {
    const html = (items || []).map(/** Build the formatted text. */ function (item) {
      return `<li class="activity-item"><span class="activity-dot"></span><div><div>${item}</div><div class="activity-meta">Just now · automated</div></div></li>`;
    }).join('');
    return `<section style="padding:0 0 64px"><div class="wrap"><article class="dash-card">
      <h3 style="margin-bottom:12px">${esc(title)}</h3>
      <ul class="activity-list">${html}</ul>
    </article></div></section>`;
  }

  /** Compute code block. */
  function codeBlock(lines) {
    const html = (lines || []).map(/** Compute esc. */ function (line) { return esc(line); }).join('\n');
    return `<section style="padding:32px 0"><div class="wrap"><pre class="code-block a-rise">${html}</pre></div></section>`;
  }

  /** Compute product mockup. */
  function productMockup() {
    return `<section style="padding:0 0 72px"><div class="wrap"><div class="mockup a-scale d2">
<div class="mockup-bar"><span class="mockup-dot"></span><span class="mockup-dot"></span><span class="mockup-dot"></span></div>
<div class="mockup-body">
${photo('dashboard', STOCK_PHOTOS.analytics, 'Dashboard preview', 'photo-wide')}
<div class="stat-row" style="margin-top:20px">
<div class="stat-card"><strong>12.4k</strong><span>Active users</span></div>
<div class="stat-card"><strong>68%</strong><span>Completion</span></div>
<div class="stat-card"><strong>$84k</strong><span>Revenue</span></div>
</div>
<div class="chart"><span style="height:45%"></span><span style="height:72%"></span><span style="height:58%"></span><span style="height:88%"></span><span style="height:64%"></span><span style="height:92%"></span><span style="height:70%"></span></div>
</div></div></div></section>`;
  }

  /** Compute logo strip. */
  function logoStrip(names) {
    const list = names || ['Northwind', 'Parcel', 'Helix', 'Monocle', 'Driftwood'];
    const html = list.map(/** Build the formatted text. */ function (n, i) {
      const initials = String(n).split(/\s+/).map(/** Select w. */ function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase();
      return `<div class="logo-client a-scale d${Math.min(i + 1, 4)}"><span class="logo-client-mark">${esc(initials)}</span>${esc(n)}</div>`;
    }).join('');
    return `<section class="logos"><div class="wrap"><p>Trusted by teams at</p>
<div class="logos-row">${html}</div></div></section>`;
  }

  /** Compute cta band. */
  function ctaBand(title, sub, label) {
    return `<section class="cta-band a-rise"><div class="wrap"><h2>${esc(title)}</h2><p>${esc(sub)}</p><a href="#" role="button" data-more-nav="${esc(slugify(label))}" class="btn btn-primary">${esc(label)}</a></div></section>`;
  }

  /** Compute cart review. */
  function cartReview(items, opts) {
    opts = opts || {};
    const rows = (items || []).map(/** Build the formatted text. */ function (item, i) {
      const thumb = item.image
        ? photo(item.imageSlot || 'cart-' + i, item.image, item.name, 'cart-thumb')
        : '';
      return `<tr>
        <td><div style="display:flex;align-items:center;gap:14px">${thumb}<div><strong>${esc(item.name)}</strong><br/><span style="color:${t.muted};font-size:13px">${esc(item.desc || '')}</span></div></div></td>
        <td><input type="number" name="qty-${i}" class="input" value="${item.qty || 1}" min="1" style="width:72px"/></td>
        <td><strong>${esc(item.price)}</strong></td>
      </tr>`;
    }).join('');
    return `<section style="padding:32px 0 48px"><div class="wrap">
      <h2 style="font-size:28px;margin-bottom:20px">${esc(opts.title || 'Your cart')}</h2>
      <div class="data-table-wrap"><table class="data-table"><thead><tr><th>Item</th><th>Qty</th><th>Price</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div style="display:flex;justify-content:flex-end;margin-top:28px;align-items:center;gap:24px;flex-wrap:wrap">
        ${opts.subtotal ? `<p style="font-size:18px">Subtotal <strong>${esc(opts.subtotal)}</strong></p>` : ''}
        ${formActions(opts.cta || 'Proceed to checkout', opts.navTo || 'checkout', null, { inline: true })}
      </div>
    </div></section>`;
  }

  /** Compute products. */
  function products(items) {
    const html = items.map(/** Build the formatted text. */ (p, i) =>
      `<article class="product-card a-scale d${Math.min(i + 1, 4)}"><div class="product-img">${p.image ? photo(p.imageSlot || `product-${i}`, p.image, p.name) : ''}</div><div class="product-body"><h3>${esc(p.name)}</h3><p>${esc(p.desc)}</p><strong>${esc(p.price)}</strong></div></article>`
    ).join('');
    return `<section><div class="wrap grid-2">${html}</div></section>`;
  }

  /** Compute menu. */
  function menu(items) {
    const html = items.map(/** Build the formatted text. */ (m, i) =>
      `<article class="menu-item a-scale d${Math.min(i + 1, 4)}"><div><h3>${esc(m.name)}</h3><p>${esc(m.desc)}</p></div><span>${esc(m.price)}</span></article>`
    ).join('');
    return `<section><div class="wrap menu-grid">${html}</div></section>`;
  }

  /** Compute article page. */
  function articlePage(title, meta, paragraphs, opts) {
    const body = paragraphs.map(/** Build the formatted text. */ p => `<p>${esc(p)}</p>`).join('');
    const heroImg = opts && opts.image
      ? `<div style="margin-bottom:28px">${photo(opts.imageSlot || 'article-hero', opts.image, title, 'photo-wide a-rise')}</div>`
      : '';
    return `<section class="article"><div class="wrap">${heroImg}<h1 class="serif a-rise">${esc(title)}</h1><div class="meta a-rise d1">${esc(meta)}</div>${body}</div></section>`;
  }

  /** Compute contact form. */
  function contactForm(opts) {
    opts = opts || {};
    const body = `<form class="auth-form" action="#" method="post" novalidate>
      <div class="form-row">
        ${formField('First name', { type: 'text', name: 'firstName', placeholder: 'Alex', autocomplete: 'given-name' })}
        ${formField('Last name', { type: 'text', name: 'lastName', placeholder: 'Morgan', autocomplete: 'family-name' })}
      </div>
      ${formField('Work email', { type: 'email', name: 'email', placeholder: 'you@company.com', autocomplete: 'email' })}
      ${formField('Company', { type: 'text', name: 'company', placeholder: 'Acme Inc.' })}
      ${formField('How can we help?', { type: 'textarea', name: 'message', placeholder: 'Tell us about your timeline, team size, and goals…', rows: 5 })}
      ${formActions(opts.cta || 'Send message', opts.navTo || 'contact')}
    </form>`;
    return `<section><div class="wrap contact-grid">
<article class="contact-card">
  <h3 style="margin-bottom:8px">${esc(opts.officeTitle || 'Studio')}</h3>
  <p style="color:${t.muted};font-size:14px;line-height:1.6">${opts.address || '142 Market Street<br/>San Francisco, CA 94105<br/><br/>hello@example.com<br/>(415) 555-0142'}</p>
  <p style="color:${t.muted};font-size:13px;margin-top:16px">Mon–Fri · 9am–6pm PT</p>
</article>
<article class="contact-card"><h3 style="margin-bottom:12px">${esc(opts.formTitle || 'Send a message')}</h3>${body}</article>
</div></section>`;
  }

  /** Compute bundle meta. Returns serialized JSON. */
  function bundleMeta(pages, navigation) {
    return JSON.stringify({ moreTemplate: 2, pages, navigation: navigation || [] });
  }

  return {
    brand, theme: t, stock: STOCK_PHOTOS, shell, nav, footer, hero, heroSplit, photo, photoGallery, photoWide,
    features, testimonials, pricing, auth, signupForm, reservationForm, subscribeForm, formField,
    dashboardGreeting, productMockup, logoStrip, ctaBand, cartReview, products, menu,
    articlePage, contactForm, bundleMeta, statsBar, faq, dataTable, activityFeed, codeBlock,
  };
}

/** Create template record. Returns an object containing name, category, description, preview_url, featured, published. */
function makeTemplateRecord(meta) {
  return {
    name: meta.name,
    category: meta.category,
    description: meta.description,
    preview_url: meta.preview_url || '',
    featured: !!meta.featured,
    published: true,
    code: meta.html ? meta.html : meta.code,
  };
}

/** Create bundle record. Returns the result of makeTemplateRecord. */
function makeBundleRecord(meta, pages, navigation) {
  return makeTemplateRecord({
    ...meta,
    code: JSON.stringify({
      moreTemplate: 2,
      pages: pages.map(/** Build a result with name, slug, html. */ p => ({ name: p.name, slug: p.slug, html: p.html })),
      navigation: navigation || [],
    }),
  });
}

module.exports = { createBuilder, makeTemplateRecord, makeBundleRecord, esc, STOCK_PHOTOS };