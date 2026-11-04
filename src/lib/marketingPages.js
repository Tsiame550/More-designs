/**
 * marketingPages.js — SEO + marketing config for public pages.
 */
'use strict';

const MARKETING_PAGES = {
  landing: {
    file: 'index.html',
    path: '/',
    title: 'More Create websites and standout designs',
    description: 'Create websites, marketing graphics, and photo edits in one creative workspace. Explore Webworks, Studio, PhotoLab, and More Library. Start with a free account.',
    ogType: 'website',
    index: true,
    priority: 1.0,
  },
  pricing: {
    file: 'pricing.html',
    path: '/pricing',
    title: 'More Pricing & Plans',
    description: 'Free, Pro, and Team plans for designers and agencies. Start free, upgrade when you ship.',
    ogType: 'website',
    index: true,
    priority: 0.9,
  },
  docs: {
    file: 'docs.html',
    path: '/docs',
    title: 'More Documentation',
    description: 'Learn more: canvas tools, components, responsive design, export, deploy, and collaboration.',
    ogType: 'article',
    index: true,
    priority: 0.8,
  },
  templates: {
    file: 'templates.html',
    path: '/templates.html',
    title: 'More Templates',
    description: 'Browse landing pages, SaaS, and web app templates. Open in the editor and customize.',
    ogType: 'website',
    index: true,
    priority: 0.85,
  },
  'release-notes': {
    file: 'release-notes.html',
    path: '/release-notes',
    title: 'More Release Notes',
    description: 'What is new in more — features, fixes, and improvements.',
    ogType: 'article',
    index: true,
    priority: 0.6,
  },
  security: {
    file: 'security.html',
    path: '/security',
    title: 'More Security',
    description: 'How more protects your data, authentication, and hosted sites.',
    ogType: 'website',
    index: true,
    priority: 0.7,
  },
  support: {
    file: 'support.html',
    path: '/support',
    title: 'More Support',
    description: 'Contact the more team for help with billing, bugs, and product questions.',
    ogType: 'website',
    index: true,
    priority: 0.5,
  },
  login: {
    file: 'login.html',
    path: '/login',
    title: 'More Sign in',
    description: 'Sign in or create your more account.',
    ogType: 'website',
    noindex: true,
    index: false,
    priority: 0.3,
  },
  privacy: {
    file: 'privacy.html',
    path: '/privacy',
    title: 'More Privacy Policy',
    description: 'more privacy policy — what we collect and how we use it.',
    ogType: 'website',
    index: true,
    priority: 0.4,
  },
  terms: {
    file: 'terms.html',
    path: '/terms',
    title: 'More Terms of Service',
    description: 'more terms of service.',
    ogType: 'website',
    index: true,
    priority: 0.4,
  },
  cookies: {
    file: 'cookies.html',
    path: '/cookies',
    title: 'More Cookie Policy',
    description: 'How more uses cookies and similar technologies.',
    ogType: 'website',
    index: true,
    priority: 0.3,
  },
  status: {
    file: 'status.html',
    path: '/status',
    title: 'More Status',
    description: 'more platform status and uptime.',
    ogType: 'website',
    index: true,
    priority: 0.3,
  },
  onboarding: {
    file: 'onboarding.html',
    path: '/onboarding',
    title: 'More Workspace setup',
    description: 'Set up your more profile and workspace after signing up.',
    ogType: 'website',
    noindex: true,
    index: false,
    priority: 0.2,
  },
  verify: {
    file: 'verify.html',
    path: '/verify',
    title: 'More Signing you in',
    description: 'Complete sign-in to your more account.',
    ogType: 'website',
    noindex: true,
    index: false,
    priority: 0.1,
  },
  'forgot-password': {
    file: 'forgot-password.html',
    path: '/forgot-password',
    title: 'More Reset your password',
    description: 'Request a password reset link for your more account.',
    ogType: 'website',
    noindex: true,
    index: false,
    priority: 0.1,
  },
  'reset-password': {
    file: 'reset-password.html',
    path: '/reset-password',
    title: 'More Choose a new password',
    description: 'Set a new password for your more account.',
    ogType: 'website',
    noindex: true,
    index: false,
    priority: 0.1,
  },
  billing: {
    file: 'billing.html',
    path: '/billing',
    title: 'More Billing',
    description: 'Manage your more subscription, invoices, and payment method.',
    ogType: 'website',
    noindex: true,
    index: false,
    priority: 0.2,
  },
  dashboard: {
    file: 'dashboard.html',
    path: '/dashboard',
    title: 'More Dashboard',
    description: 'Your more projects and workspace.',
    ogType: 'website',
    noindex: true,
    index: false,
    priority: 0.2,
  },
  invite: {
    file: 'invite.html',
    path: '/invite',
    title: 'More Team invite',
    description: 'Accept an invitation to join a more team workspace.',
    ogType: 'website',
    noindex: true,
    index: false,
    priority: 0.1,
  },
  checkout: {
    file: 'checkout.html',
    path: '/checkout',
    title: 'More Checkout',
    description: 'Complete your more Pro or Team subscription.',
    ogType: 'website',
    noindex: true,
    index: false,
    priority: 0.1,
  },
  'checkout-success': {
    file: 'checkout-success.html',
    path: '/checkout/success',
    title: 'More Subscription active',
    description: 'Your more subscription is active. Return to the editor to start designing.',
    ogType: 'website',
    noindex: true,
    index: false,
    priority: 0.1,
  },
  'checkout-cancel': {
    file: 'checkout-cancel.html',
    path: '/checkout/cancel',
    title: 'More Checkout cancelled',
    description: 'Your checkout was cancelled. You can upgrade anytime from billing.',
    ogType: 'website',
    noindex: true,
    index: false,
    priority: 0.1,
  },
  team: {
    file: 'team.html',
    path: '/team',
    title: 'More Team',
    description: 'Manage your more team workspace, members, and shared projects.',
    ogType: 'website',
    noindex: true,
    index: false,
    priority: 0.2,
  },
  profile: {
    file: 'profile.html',
    path: '/profile',
    title: 'More Profile & Settings',
    description: 'Update your more profile, avatar, and account preferences.',
    ogType: 'website',
    noindex: true,
    index: false,
    priority: 0.2,
  },
  library: {
    file: 'library.html',
    path: '/library.html',
    title: 'More Components',
    description: 'Private reusable components for your more workspace.',
    ogType: 'website',
    noindex: true,
    index: false,
    priority: 0.3,
  },
  community: {
    file: 'community.html',
    path: '/community.html',
    title: 'More Library',
    description: 'Discover and share creative work made in more.',
    ogType: 'website',
    noindex: true,
    index: false,
    priority: 0.4,
  },
  trash: {
    file: 'trash.html',
    path: '/trash',
    title: 'More Trash',
    description: 'Restore or permanently delete deleted more projects.',
    ogType: 'website',
    noindex: true,
    index: false,
    priority: 0.1,
  },
  settings: {
    file: 'settings.html',
    path: '/settings',
    title: 'More Settings',
    description: 'more account settings, appearance, deploy integrations, and billing.',
    ogType: 'website',
    noindex: true,
    index: false,
    priority: 0.2,
  },
  notifications: {
    file: 'notifications.html',
    path: '/notifications.html',
    title: 'More Notifications',
    description: 'Comments, invites, and activity notifications for your more account.',
    ogType: 'website',
    noindex: true,
    index: false,
    priority: 0.1,
  },
};

/** Read marketing origin. Returns the transformed text. */
function getMarketingOrigin() {
  const raw = process.env.MARKETING_ORIGIN || process.env.APP_ORIGIN || 'http://localhost:3001';
  return String(raw).replace(/\/$/, '');
}

/** Compute esc attr. Returns the transformed text. */
function escAttr(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}

/** Build client config. Returns an object containing origin, gaId, gtmId, metaPixelId, plausibleDomain. */
function buildClientConfig() {
  return {
    origin: getMarketingOrigin(),
    gaId: process.env.GA_MEASUREMENT_ID || '',
    gtmId: process.env.GTM_CONTAINER_ID || '',
    metaPixelId: process.env.META_PIXEL_ID || '',
    plausibleDomain: process.env.PLAUSIBLE_DOMAIN || '',
  };
}

/** Build meta block. Returns the result of lines.join. */
function buildMetaBlock(pageId) {
  const page = MARKETING_PAGES[pageId];
  if (!page) return '';
  const origin = getMarketingOrigin();
  const canonical = origin + page.path;
  const ogImage = origin + '/marketing-og.svg';
  const lines = [
    `<meta name="description" content="${escAttr(page.description)}">`,
    page.noindex
      ? '<meta name="robots" content="noindex,nofollow">'
      : '<meta name="robots" content="index,follow">',
    `<link rel="canonical" href="${escAttr(canonical)}">`,
    `<meta property="og:site_name" content="more">`,
    `<meta property="og:title" content="${escAttr(page.title)}">`,
    `<meta property="og:description" content="${escAttr(page.description)}">`,
    `<meta property="og:url" content="${escAttr(canonical)}">`,
    `<meta property="og:type" content="${page.ogType || 'website'}">`,
    `<meta property="og:image" content="${escAttr(ogImage)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escAttr(page.title)}">`,
    `<meta name="twitter:description" content="${escAttr(page.description)}">`,
    `<meta name="twitter:image" content="${escAttr(ogImage)}">`,
    `<meta name="more-marketing-page" content="${escAttr(pageId)}">`,
    `<meta name="more-api" content="${escAttr(origin)}">`,
    `<link rel="stylesheet" href="/css/marketing.css">`,
    `<script>window._more_MARKETING=${JSON.stringify(buildClientConfig())};</script>`,
  ];
  return lines.join('\n');
}

/** Build og block. Returns the result of filter.join. */
function buildOgBlock(pageId) {
  const page = MARKETING_PAGES[pageId];
  if (!page) return '';
  const origin = getMarketingOrigin();
  const canonical = origin + page.path;
  const ogImage = origin + '/marketing-og.svg';
  return [
    page.noindex ? '<meta name="robots" content="noindex,nofollow">' : '',
    `<link rel="canonical" href="${escAttr(canonical)}">`,
    `<meta property="og:site_name" content="more">`,
    `<meta property="og:title" content="${escAttr(page.title)}">`,
    `<meta property="og:description" content="${escAttr(page.description)}">`,
    `<meta property="og:url" content="${escAttr(canonical)}">`,
    `<meta property="og:type" content="${page.ogType || 'website'}">`,
    `<meta property="og:image" content="${escAttr(ogImage)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escAttr(page.title)}">`,
    `<meta name="twitter:description" content="${escAttr(page.description)}">`,
    `<meta name="twitter:image" content="${escAttr(ogImage)}">`,
  ].filter(Boolean).join('\n');
}

/** Compute strip injected seo duplicates. Returns the transformed text. */
function stripInjectedSeoDuplicates(html) {
  return html
    .replace(/<meta name="description"[^>]*>\s*/gi, '')
    .replace(/<meta name="robots"[^>]*>\s*/gi, '')
    .replace(/<link rel="canonical"[^>]*>\s*/gi, '')
    .replace(/<meta property="og:[^"]+"[^>]*>\s*/gi, '')
    .replace(/<meta name="twitter:[^"]+"[^>]*>\s*/gi, '')
    .replace(/<meta name="more-marketing-page"[^>]*>\s*/gi, '');
}

/** Compute inject marketing html. Returns html. */
function injectMarketingHtml(html, pageId) {
  const page = MARKETING_PAGES[pageId];
  if (!page) return html;

  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escAttr(page.title)}</title>`);
  html = stripInjectedSeoDuplicates(html);
  html = html.replace('</head>', buildMetaBlock(pageId) + '\n</head>');

  const bodyScripts = [];
  if (!html.includes('marketing.js')) {
    bodyScripts.push('<script src="/js/marketing.js" defer></script>');
  }
  if (!html.includes('cookie-consent.js')) {
    bodyScripts.push('<script src="/js/cookie-consent.js" defer></script>');
  }
  if (bodyScripts.length) {
    html = html.replace('</body>', bodyScripts.join('\n') + '\n</body>');
  }
  return html;
}

/** Build robots txt. Returns the result of join. */
function buildRobotsTxt() {
  const origin = getMarketingOrigin();
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin-console',
    'Disallow: /app',
    'Disallow: /api/',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');
}

/** Build sitemap xml. Returns the result of join. */
function buildSitemapXml() {
  const origin = getMarketingOrigin();
  const today = new Date().toISOString().slice(0, 10);
  const urls = Object.entries(MARKETING_PAGES)
    .filter(/** Exclude p.index against false. */ ([, p]) => p.index !== false)
    .sort(/** Complete Object.entries.filter.sort. */ (a, b) => (b[1].priority || 0) - (a[1].priority || 0))
    .map(/** Compute join. */ ([, p]) => {
      return [
        '  <url>',
        `    <loc>${origin}${p.path}</loc>`,
        `    <lastmod>${today}</lastmod>`,
        `    <changefreq>${p.path === '/' ? 'weekly' : 'monthly'}</changefreq>`,
        `    <priority>${(p.priority || 0.5).toFixed(1)}</priority>`,
        '  </url>',
      ].join('\n');
    });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

module.exports = {
  MARKETING_PAGES,
  getMarketingOrigin,
  buildClientConfig,
  injectMarketingHtml,
  buildRobotsTxt,
  buildSitemapXml,
};
