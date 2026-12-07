/**
 * server.js — more Backend
 * Express entry point. Loads env, inits DB, mounts routes.
 */

require('dotenv').config();
require('./src/lib/javaInstructorBundle').configure();
// Validate JWT_SECRET at startup — fail fast before accepting any connections
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32) {
  console.error('\n[FATAL] JWT_SECRET is not set or too short (min 32 chars).');
  console.error('Generate one with: node -e "console.log(require(\'crypto\').randomBytes(64).toString(\'hex\'))"');
  process.exit(1);
}

const express       = require('express');
const cors          = require('cors');
const cookieParser  = require('cookie-parser');
const path          = require('path');

const db         = require('./src/lib/db');
const {SITES_DIR}=require('./src/lib/moreHost');
const { verifyTransport } = require('./src/lib/mailer');
const aiRoutes = require('./src/routes/ai');
const authRoutes  = require('./src/routes/auth');
const filesRoutes  = require('./src/routes/files');
const assetsRoutes  = require('./src/routes/assets');
const mediaLibraryRoutes = require('./src/routes/mediaLibrary');
const sharesRoutes  = require('./src/routes/shares');
const sharedRoutes    = require('./src/routes/shared');
const editionsRoutes  = require('./src/routes/editions');
const { hostedRouter: editionsHostedRouter } = require('./src/routes/editions-public');
const editionsPublicRoutes = require('./src/routes/editions-public');
const versionsRoutes  = require('./src/routes/versions');
const commentsRoutes       = require('./src/routes/comments');
const teamsRoutes          = require('./src/routes/teams');
const notificationsRoutes  = require('./src/routes/notifications');
const { publicRouter: announcementsPublicRouter, adminRouter: announcementsAdminRouter } = require('./src/routes/announcements');
const { publicRouter: advertisementsPublicRouter, adminRouter: advertisementsAdminRouter } = require('./src/routes/advertisements');
const { publicRouter: templatesPublicRouter, adminRouter: templatesAdminRouter } = require('./src/routes/templates');
const { publicRouter: studioTemplatesPublicRouter, adminRouter: studioTemplatesAdminRouter } = require('./src/routes/studio-templates');
const { publicRouter: billingPublicRouter, authedRouter: billingAuthedRouter, handleStripeWebhook } = require('./src/routes/billing');
const deployRoutes = require('./src/routes/deploy');
const jobsRoutes = require('./src/routes/jobs');
const flowRoutes = require('./src/routes/flow');
const flowSlackRoutes = require('./src/routes/flowSlack');
const flowAirtableRoutes = require('./src/routes/flowAirtable');
const flowAirtableOAuth = require('./src/lib/flowAirtableOAuth');
const flowAirtableTriggers = require('./src/lib/flowAirtableTriggers');
const flowSlack = require('./src/lib/flowSlack');
const flowApiCredentials = require('./src/lib/flowApiCredentials');
const flowAutomations = require('./src/lib/flowAutomations');
const flowAlertNotifications = require('./src/lib/flowAlertNotifications');
const { trackRouter } = require('./src/routes/analytics');
const { getAdminAnalytics } = require('./src/lib/analytics');
const adminUsersRoutes = require('./src/routes/adminUsers');
const adminPlatformRoutes = require('./src/routes/adminPlatform');
const adminTeamsRoutes = require('./src/routes/adminTeams');
const adminContentRoutes = require('./src/routes/adminContent');
const adminDeployRoutes = require('./src/routes/adminDeploy');
const adminSecurityRoutes = require('./src/routes/adminSecurity');
const { router: adminCoursePreview, readPreview: readCoursePreview } = require('./src/routes/adminCoursePreview');
const researchRoutes = require('./src/routes/research');
  const formsRoutes = require('./src/routes/forms');
const supportRoutes = require('./src/routes/support');
const readlyReaderRoutes = require('./src/routes/readly-reader');
  const libraryRoutes = require('./src/routes/library');
  const communityRoutes = require('./src/routes/community');
  const spineRoutes = require('./src/routes/spine');
  const studioExportRoutes = require('./src/routes/studio-export');
  const { propose: proposeStudioLayouts } = require('./src/private/studio-arrange');
const {
  MARKETING_PAGES,
  injectMarketingHtml,
  buildRobotsTxt,
  buildSitemapXml,
} = require('./src/lib/marketingPages');
const { startTrashPurgeScheduler } = require('./src/jobs/trashPurge');
const { adminSecurityChain } = require('./src/middleware/adminSecurity');
const WsRelay         = require('./src/lib/wsRelay');
const http = require('http');

const PORT       = parseInt(process.env.PORT || '3001', 10);

const CORS_ORIGINS = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:5174,http://localhost:3000,http://localhost:3001')
  .split(',').map(/** Trim the supplied value. */ s => s.trim()).filter(Boolean);

/** Start the supplied value. Accesses database state and accesses filesystem data. */
async function start() {
  // ── Database ──────────────────────────────────────────────────────────────
  await db.init();
  await flowAutomations.init();
  await flowAlertNotifications.init();
  await flowSlack.init();
  await flowApiCredentials.init();
  await flowAirtableOAuth.init();
  await flowAirtableTriggers.init();
  await require('./src/lib/flowWorkerHealth').init();
  require('fs').mkdirSync(SITES_DIR, { recursive: true });
  try {
    require('./src/lib/communityStorage').ensureDirs();
  } catch (_) { /* optional */ }

  // ── Mailer ───────────────────────────────────────────────────────────────────
  await verifyTransport();

  // ── App ───────────────────────────────────────────────────────────────────
  const app = express();
  app.use(/** Complete app.use; send status. */ (req, res, next) => {
    if (require('./src/lib/legacyStudioMigration').isRetiredPath(req.path)) return res.sendStatus(404);
    next();
  });

  // Behind LB / reverse proxy: trust X-Forwarded-* so req.ip and rate limits work
  const trustProxy = process.env.TRUST_PROXY;
  if (trustProxy === '1' || trustProxy === 'true') {
    app.set('trust proxy', 1);
  } else if (trustProxy && trustProxy !== '0' && trustProxy !== 'false') {
    // e.g. TRUST_PROXY=2 or subnet list
    const asNum = Number(trustProxy);
    app.set('trust proxy', Number.isFinite(asNum) ? asNum : trustProxy);
  }

  app.use(require('./src/lib/siteHosting').visitorOriginOnly);
  if(process.env.HOSTING_ORIGIN)app.use('/forms',cors({origin:process.env.HOSTING_ORIGIN,credentials:false,methods:['POST','OPTIONS']}));

  // Canonical URLs for known top-level UI pages only. Do not rewrite API,
  // uploaded files, course assets, or user-hosted websites.
  const cleanPagePaths = new Map(Object.entries({
    "/index.html": "/",
    "/dashboard.html": "/dashboard",
    "/login.html": "/login",
    "/profile.html": "/profile",
    "/settings.html": "/settings",
    "/courses.html": "/courses",
    "/pricing.html": "/pricing",
    "/privacy.html": "/privacy",
    "/terms.html": "/terms",
    "/support.html": "/support",
    "/cookies.html": "/cookies",
    "/security.html": "/security",
    "/status.html": "/status-page",
    "/release-notes.html": "/release-notes",
    "/onboarding.html": "/onboarding",
    "/verify.html": "/verify",
    "/forgot-password.html": "/forgot-password",
    "/reset-password.html": "/reset-password",
    "/billing.html": "/billing",
    "/invite.html": "/invite",
    "/team.html": "/team",
    "/library.html": "/library",
    "/community.html": "/community",
    "/docs.html": "/community",
    "/templates.html": "/templates",
    "/trash.html": "/trash",
    "/notifications.html": "/notifications-page",
    "/app.html": "/app",
    "/admin.html": "/admin-console",
    "/error.html": "/error",
    "/shared.html": "/shared",
    "/present.html": "/present",
    "/studio.html": "/studio",
    "/megstudio.html": "/studio",
    "/photolab.html": "/photolab",
    "/writer.html": "/writer",
    "/codebridge.html": "/codebridge",
    "/formbuilder.html": "/formbuilder"
  }));
  function isPageNavigation(req) {
    const dest = req.get('sec-fetch-dest');
    if (dest) return dest === 'document';
    const accept = req.get('accept') || '';
    return accept.includes('text/html') && !accept.includes('application/json');
  }
  app.use((req, res, next) => {
    if (process.env.NODE_ENV !== 'production' || !['GET', 'HEAD'].includes(req.method)) return next();
    const target = cleanPagePaths.get(req.path);
    if (!target) return next();
    res.vary('Accept');
    res.vary('Sec-Fetch-Dest');
    if (!isPageNavigation(req)) return next();
    const queryStart = req.originalUrl.indexOf('?');
    const query = queryStart < 0 ? '' : req.originalUrl.slice(queryStart);
    // Temporary redirect during beta; preserve existing query parameters.
    // Browser navigation inherits the original fragment (e.g. #file=...).
    res.set('Cache-Control', 'no-store');
    return res.redirect(302, target + query);
  });

  // Public beta: block browser checkout pages as well as payment API calls.
  const { isPublicBeta, isPaymentsDisabled } = require('./src/lib/billingBypass');
  app.get(['/checkout', '/checkout.html', '/checkout/success', '/checkout-success.html', '/checkout/cancel', '/checkout-cancel.html'], (_req, res, next) => {
    if (!isPublicBeta()) return next();
    res.redirect(302, '/dashboard');
  });

  // Stripe webhook needs raw body (before express.json)
  app.post('/billing/webhook', express.raw({ type: 'application/json' }), handleStripeWebhook);

  app.use(cors({
    origin:      /** Compute origin. Returns the result of cb. */ (origin, cb) => {
      // Allow requests with no origin (curl, Postman, same-origin)
      if (!origin || CORS_ORIGINS.includes(origin)) return cb(null, true);
      cb(null, false);
    },
    credentials: true,
    methods:     ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
    allowedHeaders: ['Content-Type','Authorization','X-Share-Token','X-Admin-Token','X-Admin-Api-Key','X-Reader-Grant','X-Access-Grant','X-Access-Code'],
  }));

  app.use(require('./src/private/web-development/attach-preview').localWeekPreview);
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Temporary auth bypass cookie (more_AUTH_DISABLED) — reversible, does not remove auth
  const { isAuthDisabled: authBypassOn } = require('./src/lib/authBypass');
  app.use(/** Complete app.use; run authBypassOn and res.cookie. */ (req, res, next) => {
    if (authBypassOn()) {
      res.cookie('more_auth_bypass', '1', {
        path: '/',
        sameSite: 'lax',
        maxAge: 365 * 24 * 60 * 60 * 1000,
      });
    } else if (req.cookies && req.cookies.more_auth_bypass) {
      res.clearCookie('more_auth_bypass', { path: '/' });
    }
    next();
  });

  const FRONTEND_DIR = process.env.FRONTEND_DIR || path.resolve(__dirname);

  function withVideoAdvertisement(html) {
    if (html.includes('/js/site-video-ad.js')) return html;
    return html.replace('</head>', '<script defer src="/js/site-video-ad.js"></script>\n</head>');
  }

  function serveFrontendPage(fileName) {
    return (req, res, next) => {
      require('fs').readFile(path.join(FRONTEND_DIR, fileName || path.basename(req.path)), 'utf8', (error, html) => {
        if (error) return error.code === 'ENOENT' ? next() : next(error);
        res.type('html').send(withVideoAdvertisement(html));
      });
    };
  }

  // Admin console — serve the same sign-in shell on both URLs
  /** Compute serve admin. Returns the result of res.status.send. Accesses filesystem data and writes the HTTP response. */
  function serveAdmin(_req, res) {
    const fs = require('fs');
    const adminPath = path.join(FRONTEND_DIR, 'admin.html');
    let html;
    try { html = fs.readFileSync(adminPath, 'utf8'); }
    catch { return res.status(500).send('Admin page not found'); }

    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Cache-Control', 'no-store');
    res.send(html);
  }
  app.get('/admin-console', serveAdmin);
  app.get('/admin.html',    serveAdmin);

  /** Compute serve marketing page. */
  function serveMarketingPage(pageId) {
    const page = MARKETING_PAGES[pageId];
    if (!page) {
      return /** Send the supplied value. Writes the HTTP response. */ (_req, res) => res.status(404).send('Not found');
    }
    return /** Update html within serve marketing page. Writes the HTTP response. */ (_req, res) => {
      try {
        const fp = path.join(FRONTEND_DIR, page.file);
        let html = require('fs').readFileSync(fp, 'utf8');
        html = injectMarketingHtml(html, pageId);
        res.setHeader('Content-Type', 'text/html');
        const appShell = pageId === 'dashboard' || pageId === 'team' || pageId === 'settings';
        res.setHeader('Cache-Control', appShell ? 'no-store' : (pageId === 'landing' ? 'public, max-age=300' : 'public, max-age=600'));
        res.send(withVideoAdvertisement(html));
      } catch {
        res.status(404).send('Page not found');
      }
    };
  }

  app.get('/robots.txt', /** Handle GET /robots.txt requests. Writes the HTTP response. */ (_req, res) => {
    res.type('text/plain').send(buildRobotsTxt());
  });
  app.get('/sitemap.xml', /** Handle GET /sitemap.xml requests. Writes the HTTP response. */ (_req, res) => {
    res.type('application/xml').send(buildSitemapXml());
  });

  // Marketing pages — before express.static so HTML injection runs
  app.get('/', serveMarketingPage('landing'));
  app.get('/index.html', serveMarketingPage('landing'));
  app.get('/pricing', serveMarketingPage('pricing'));
  app.get('/pricing.html', serveMarketingPage('pricing'));
  app.get('/release-notes', serveMarketingPage('release-notes'));
  app.get('/release-notes.html', serveMarketingPage('release-notes'));
  app.get('/megstudio.html', (_req, res) => res.redirect(302, '/studio.html'));
  app.get(['/docs', '/docs.html'], (_req, res) => res.redirect(301, '/community.html'));
  app.get('/templates.html', serveMarketingPage('templates'));
  app.get('/login', serveMarketingPage('login'));
  app.get('/login.html', serveMarketingPage('login'));
  app.get('/privacy', serveMarketingPage('privacy'));
  app.get('/privacy.html', serveMarketingPage('privacy'));
  app.get('/terms', serveMarketingPage('terms'));
  app.get('/terms.html', serveMarketingPage('terms'));
  app.get('/support', serveMarketingPage('support'));
  app.get('/support.html', serveMarketingPage('support'));
  app.get('/cookies', serveMarketingPage('cookies'));
  app.get('/cookies.html', serveMarketingPage('cookies'));
  app.get('/status-page', serveMarketingPage('status'));
  app.get('/status.html', serveMarketingPage('status'));
  app.get('/security', serveMarketingPage('security'));
  app.get('/security.html', serveMarketingPage('security'));
  app.get('/onboarding', serveMarketingPage('onboarding'));
  app.get('/onboarding.html', serveMarketingPage('onboarding'));
  app.get('/verify', serveMarketingPage('verify'));
  app.get('/verify.html', serveMarketingPage('verify'));
  app.get('/forgot-password', serveMarketingPage('forgot-password'));
  app.get('/forgot-password.html', serveMarketingPage('forgot-password'));
  app.get('/reset-password', serveMarketingPage('reset-password'));
  app.get('/reset-password.html', serveMarketingPage('reset-password'));
  app.get('/billing', serveMarketingPage('billing'));
  app.get('/billing.html', serveMarketingPage('billing'));
  app.get('/invite', serveMarketingPage('invite'));
  app.get('/invite.html', serveMarketingPage('invite'));
  app.get('/checkout', serveMarketingPage('checkout'));
  app.get('/checkout.html', serveMarketingPage('checkout'));
  app.get('/checkout/success', serveMarketingPage('checkout-success'));
  app.get('/checkout-success.html', serveMarketingPage('checkout-success'));
  app.get('/checkout/cancel', serveMarketingPage('checkout-cancel'));
  app.get('/checkout-cancel.html', serveMarketingPage('checkout-cancel'));
  app.get('/dashboard', serveMarketingPage('dashboard'));
  app.get('/dashboard.html', serveMarketingPage('dashboard'));
  app.use('/api/course-student', require('./src/routes/courseStudent'));
  app.use('/api/course-progress', require('./src/routes/courseProgress'));
  app.use('/api/course-java', require('./src/routes/courseJava'));
  app.use('/api/java21-completion', require('./src/routes/javaCourseCompletion'));
  app.use('/api/course-assessments', require('./src/routes/courseAssessments'));
  app.get('/api/course-preview', readCoursePreview);
  app.get('/courses', (req, res) => res.sendFile(path.join(FRONTEND_DIR, 'courses.html')));
  app.get('/team', serveMarketingPage('team'));
  app.get('/team.html', serveMarketingPage('team'));
  app.get('/profile', serveMarketingPage('profile'));
  app.get('/profile.html', serveMarketingPage('profile'));
  app.get('/library.html', serveMarketingPage('library'));
  app.get('/community.html', serveMarketingPage('community'));
  app.get('/trash', serveMarketingPage('trash'));
  app.get('/trash.html', serveMarketingPage('trash'));
  app.get('/settings', serveMarketingPage('settings'));
  app.get('/settings.html', serveMarketingPage('settings'));
  app.get('/notifications-page', serveMarketingPage('notifications'));
  app.get('/notifications.html', serveMarketingPage('notifications'));

  // Design tool — inject the editor boot list before static can serve the raw file.
  /** Compute serve app. Writes the HTTP response. */
  function serveApp(_req, res) {
    const fp = path.join(FRONTEND_DIR, 'app.html');
    let html = require('fs').readFileSync(fp, 'utf8');
    const editorScripts = require('./scripts/editor-scripts');
    const editorTags = editorScripts.map(/** Build the formatted text. */ (src) => `<script src="${src}"></script>`).join('\n');
    if (!html.includes('<!-- MORE_EDITOR_SCRIPTS -->')) {
      console.error('[more] app.html is missing <!-- MORE_EDITOR_SCRIPTS -->');
    }
    html = html.replace('<!-- MORE_EDITOR_SCRIPTS -->', editorTags);
    const turnUrls = process.env.TURN_URLS || '';
    const injection = [
      '<script>',
      `window._more_API_BASE=${JSON.stringify(process.env.APP_ORIGIN || '')};`,
      turnUrls ? `window._more_TURN=${JSON.stringify(turnUrls.split(',').map(/** Trim the supplied value. */ s => s.trim()).filter(Boolean))};` : '',
      '</script>',
    ].filter(Boolean).join('\n');
    html = html.replace('</head>', injection + '\n</head>');
    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Cache-Control', 'no-store');
    res.send(withVideoAdvertisement(html));
  }
  app.get('/app', serveApp);
  app.get('/app.html', serveApp);

  // ── Static frontend ───────────────────────────────────────────────────────
  // Public font files also load in exported documents with an opaque origin.
  app.use(require('./src/lib/siteHosting').staticGuard(FRONTEND_DIR));
  app.use('/uploads', require('express').static(require('path').resolve(process.env.UPLOADS_DIR || './uploads'), { /** Set headers. */ setHeaders(res, assetPath) { if (/\.(woff2?|ttf|otf)$/i.test(assetPath)) res.setHeader('Access-Control-Allow-Origin', '*'); } }));
  app.use('/vendor/studio-onnx/1.22.0', express.static(require('path').resolve(__dirname, 'node_modules/onnxruntime-web/dist'), { maxAge: '1y', immutable: true }));
  app.get(['/error', '/error.html'], serveFrontendPage('error.html'));
  app.get(['/shared', '/shared.html'], serveFrontendPage('shared.html'));
  app.get(['/present', '/present.html'], serveFrontendPage('present.html'));
  // Explicit editor routes; retain original HTML handlers for compatibility.
  for (const page of ['studio', 'photolab', 'writer', 'codebridge', 'formbuilder']) {
    app.get('/' + page, (req, res, next) => {
      res.vary('Accept');
      res.vary('Sec-Fetch-Dest');
      if (!isPageNavigation(req)) return next();
      return serveFrontendPage(page + '.html')(req, res, next);
    });
  }
  app.get(/^\/[a-z][a-z0-9-]*\.html$/, serveFrontendPage());
  app.use((req, res, next) => {
    let asset;
    try {
      asset = path.resolve(FRONTEND_DIR, '.' + decodeURIComponent(req.path)).toLowerCase();
    } catch (_) {
      return res.sendStatus(400);
    }
    const privateSource = path.join(path.resolve(FRONTEND_DIR), 'src', 'private').toLowerCase();
    if (asset === privateSource || asset.startsWith(privateSource + path.sep)) return res.sendStatus(404);
    next();
  });
  app.use(express.static(FRONTEND_DIR, { index: false, /** Set headers. */ setHeaders(res, assetPath) { if (/\.(woff2?|ttf|otf)$/i.test(assetPath)) res.setHeader('Access-Control-Allow-Origin', '*'); } }));

  // JSON APIs that share URL prefixes with marketing pages (register before page GET routes)
  app.get('/templates', /** Handle GET /templates requests. Writes the HTTP response. */ (req, res, next) => {
    res.vary('Accept');
    res.vary('Sec-Fetch-Dest');
    if (isPageNavigation(req)) return serveMarketingPage('templates')(req, res);
    return next();
  });
  app.use('/templates', templatesPublicRouter);
  app.use('/studio/templates', studioTemplatesPublicRouter);
  app.use('/support', supportRoutes);
  app.use('/reader', readlyReaderRoutes);
  app.get('/library', /** Handle GET /library requests. Writes the HTTP response. */ (req, res, next) => {
    res.vary('Accept');
    res.vary('Sec-Fetch-Dest');
    if (isPageNavigation(req)) return serveMarketingPage('library')(req, res);
    return next();
  });
  app.use('/library', libraryRoutes);
  // JSON APIs under /community (HTML Accept → community page)
  app.get('/community', /** Handle GET /community requests. Writes the HTTP response. */ (req, res, next) => {
    res.vary('Accept');
    res.vary('Sec-Fetch-Dest');
    if (isPageNavigation(req)) return serveMarketingPage('community')(req, res);
    return next();
  });
  app.use('/community', communityRoutes);
  app.use('/spine', spineRoutes);

  // ── Readly (reader SaaS) ─────────────────────────────────────────────────────
  const READLY_DIR = path.join(FRONTEND_DIR, 'readly');
  const fs = require('fs');

  /** Compute serve readly page. */
  function serveReadlyPage(fileName, extraMeta) {
    return /** Update html within serve readly page. Accesses filesystem data and writes the HTTP response. */ (_req, res) => {
      try {
        let html = fs.readFileSync(path.join(READLY_DIR, fileName), 'utf8');
        const apiBase = (process.env.READLY_ORIGIN || process.env.APP_ORIGIN || '').replace(/"/g, '&quot;');
        const meta = [
          `<meta name="readly-api" content="${apiBase}">`,
          extraMeta || '',
        ].filter(Boolean).join('\n');
        html = html.replace('</head>', meta + '\n</head>');
        res.setHeader('Content-Type', 'text/html');
        res.setHeader('Cache-Control', 'public, max-age=60');
        res.send(html);
      } catch (err) {
        res.status(404).send('Readly page not found');
      }
    };
  }

  app.get('/readly', serveReadlyPage('index.html'));
  app.get('/readly/p/:slug', /** Handle GET /readly/p/:slug requests. */ (req, res) => {
    const slug = String(req.params.slug || '').replace(/[<>"']/g, '');
    serveReadlyPage('publication.html', `<meta name="readly-slug" content="${slug}">`)(req, res);
  });
  app.get('/readly/read/:pub/:edition', /** Handle GET /readly/read/:pub/:edition requests. */ (req, res) => {
    const pub = String(req.params.pub || '').replace(/[<>"']/g, '');
    const edition = String(req.params.edition || '').replace(/[<>"']/g, '');
    serveReadlyPage('read.html', [
      `<meta name="readly-pub" content="${pub}">`,
      `<meta name="readly-edition" content="${edition}">`,
    ].join('\n'))(req, res);
  });
  app.get('/readly/read', serveReadlyPage('read.html'));
  app.use('/readly', express.static(READLY_DIR, { index: false }));

  app.get('/press', /** Handle GET /press requests. Writes the HTTP response. */ (_req, res) => res.redirect(301, '/readly'));
  app.get('/press/p/:slug', /** Handle GET /press/p/:slug requests. Writes the HTTP response. */ (req, res) => res.redirect(301, '/readly/p/' + encodeURIComponent(req.params.slug)));
  app.get('/press/read/:pub/:edition', /** Handle GET /press/read/:pub/:edition requests. Writes the HTTP response. */ (req, res) => {
    res.redirect(301, '/readly/read/' + encodeURIComponent(req.params.pub) + '/' + encodeURIComponent(req.params.edition));
  });
  app.get('/press/read', /** Handle GET /press/read requests. Writes the HTTP response. */ (_req, res) => res.redirect(301, '/readly/read'));

  // ── Hosted sites (more Deploy) ───────────────────────────────────────────
  const {serveHosted}=require('./src/lib/siteHosting');
  app.get('/h/:slug', serveHosted);
  app.get('/h/:slug/*path', serveHosted);

  // ── Health ────────────────────────────────────────────────────────────────
  app.get('/health', /** Handle GET /health requests. Writes the HTTP response. */ (_req, res) => res.json({ ok: true, ts: new Date().toISOString() }));
  app.get('/ready', /** Handle GET /ready requests. Accesses database state and writes the HTTP response. */ async (_req, res) => {
    try {
      await db.get('SELECT 1 AS ok');
      const jobSummary = await require('./src/lib/jobs').summary().catch(/** Handle a rejected start operation. */ () => null);
      res.json({
        ok: true,
        ready: true,
        database: 'connected',
        storage: require('./src/lib/objectStorage').getDriver(),
        rate_limit_store: require('./src/lib/rateLimitStore').storeMode(),
        jobs: jobSummary,
        ws: global.wsRelay ? global.wsRelay.getStats() : null,
        saves: require('./src/lib/saveMetrics').summary(),
        cost_caps: require('./src/lib/costCaps').snapshot(),
        ts: new Date().toISOString(),
      });
    } catch (err) {
      res.status(503).json({ ok: false, ready: false, database: 'error', error: err.message });
    }
  });
  app.get('/health/ws', /** Handle GET /health/ws requests. Writes the HTTP response. */ (_req, res) => {
    const relay = global.wsRelay;
    if (!relay) {
      return res.status(503).json({ ok: false, error: 'WS relay not initialized' });
    }
    res.json({ ok: true, role: 'api', ...relay.getStats(), ts: new Date().toISOString() });
  });
  app.get('/health/saves', /** Handle GET /health/saves requests. Writes the HTTP response. */ (_req, res) => {
    const saveMetrics = require('./src/lib/saveMetrics');
    const objectStorage = require('./src/lib/objectStorage');
    res.json({
      ok: true,
      storage: objectStorage.getDriver(),
      saves: saveMetrics.summary(),
      recent: saveMetrics.recent(10),
      ts: new Date().toISOString(),
    });
  });

  app.get('/status', /** Handle GET /status requests. Accesses database state and writes the HTTP response. */ async (_req, res) => {
    try {
      await db.get('SELECT 1 AS ok');
      res.json({
        ok: true,
        status: 'operational',
        database: 'connected',
        payments: !!process.env.STRIPE_SECRET_KEY && !isPaymentsDisabled(),
        public_beta: isPublicBeta(),
        ai: !!(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN),
        ts: new Date().toISOString(),
      });
    } catch (err) {
      res.status(503).json({ ok: false, status: 'degraded', database: 'error', error: err.message });
    }
  });

  // ── Auth routes ───────────────────────────────────────────────────────────
  app.post('/studio/arrange', require('./src/middleware/auth').requireAuth, (req, res) => {
    try {
      res.json({ options: proposeStudioLayouts(req.body) });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });
  app.use('/ai', aiRoutes);
  app.use('/auth', authRoutes);
  app.use('/files', filesRoutes);
  app.use('/files/:id/export', studioExportRoutes);
  app.use('/assets', assetsRoutes);
  app.use('/media', mediaLibraryRoutes);
  app.use('/files/:id/shares', sharesRoutes);
  app.use('/files/:id/editions', editionsRoutes);
  app.use('/shared', sharedRoutes);
  app.use('/editions', editionsPublicRoutes);
  app.use('/e', editionsHostedRouter);
  app.use('/files/:id/versions', versionsRoutes);
  app.use('/files/:id/comments', commentsRoutes);
  app.use('/teams', teamsRoutes);
  app.use('/invites', teamsRoutes.invitePublicRouter);
  app.use('/notifications', notificationsRoutes);
  app.use('/announcements', announcementsPublicRouter);
  app.use('/advertisements', advertisementsPublicRouter);

  app.get('/stats/public', /** Handle GET /stats/public requests. Accesses database state and writes the HTTP response. */ async (_req, res) => {
    try {
      const users = (await db.get('SELECT COUNT(*)::int AS n FROM users'))?.n || 0;
      const files = (await db.get('SELECT COUNT(*)::int AS n FROM files'))?.n || 0;
      const countries = (await db.get(
        `SELECT COUNT(DISTINCT location)::int AS n FROM users
         WHERE location IS NOT NULL AND btrim(location) <> ''`
      ))?.n || 0;
      res.json({ users, files, countries });
    } catch (err) {
      console.error('[stats/public]', err.message);
      res.status(500).json({ error: 'Failed to load stats' });
    }
  });

  // ── Admin API — 7-layer security chain on all /admin/* routes ───────────
  app.use('/admin', ...adminSecurityChain);

  app.use('/admin/announcements', announcementsAdminRouter);
  app.use('/admin/advertisements', advertisementsAdminRouter);
  app.use('/admin/templates', templatesAdminRouter);
  app.use('/admin/studio-templates', studioTemplatesAdminRouter);
  app.use('/admin/security', adminSecurityRoutes);
  app.use('/admin/course-preview', adminCoursePreview);
  app.use('/admin/course-reviews', require('./src/routes/adminCourseReviews'));
  app.use(billingPublicRouter);
  app.use('/billing', billingAuthedRouter);
  app.use('/deploy', deployRoutes);
  app.use('/jobs', jobsRoutes);
  // OAuth callbacks cannot require MORE bearer authorization. Mount first.
  app.use('/flow/slack', flowSlackRoutes);
  app.use('/flow/airtable', flowAirtableRoutes);
  app.use('/flow/gmail',require('./src/routes/flowGmail'));
  app.use('/flow/ready/email-task',require('./src/routes/flowEmailTasks'));
  app.use('/flow', flowRoutes);
  app.use('/research', researchRoutes);
  app.use('/webworks/assistant', (_req, res) => {
    res.status(503).json({ connected: false, error: 'Webworks AI is coming soon.' });
  });
  app.use('/forms', formsRoutes.publicRouter);
  app.use('/files/:id/form-responses', formsRoutes.fileRouter);
  app.use('/analytics', trackRouter);

  // ── Admin analytics (explicit route — matches /admin/stats pattern) ───────
  app.get('/admin/analytics', /** Handle GET /admin/analytics requests. Writes the HTTP response. */ async (req, res) => {
    try {
      const data = await getAdminAnalytics({
        from: req.query.from,
        to: req.query.to,
      });
      res.json(data);
    } catch (err) {
      console.error('[admin/analytics]', err.message);
      res.status(400).json({ error: err.message || 'Analytics failed' });
    }
  });

  app.use('/admin/users', adminUsersRoutes);
  app.use('/admin/platform', adminPlatformRoutes);
  app.use('/admin/teams', adminTeamsRoutes);
  app.use('/admin/content', adminContentRoutes);
  app.use('/admin/deploy', adminDeployRoutes);

  // ── Legacy admin routes ───────────────────────────────────────────────────
  app.get('/admin/stats', /** Handle GET /admin/stats requests. Accesses database state and writes the HTTP response. */ async (_req, res) => {
    try {
      const users         = (await db.get('SELECT COUNT(*) as n FROM users'))?.n || 0;
      const files         = (await db.get('SELECT COUNT(*) as n FROM files'))?.n || 0;
      const announcements = (await db.get('SELECT COUNT(*) as n FROM announcements'))?.n || 0;
      const advertisements = (await db.get('SELECT COUNT(*)::int AS n FROM advertisements'))?.n || 0;
      res.json({ users, files, announcements, advertisements });
    } catch { res.json({ users:0, files:0, announcements:0, advertisements:0 }); }
  });


  // ── Plugin registry ───────────────────────────────────────────────────────
  // GET /plugins/registry.json  — returns the list of installable plugins.
  // GET /plugins/:id.js         — serves the plugin source file.
  //
  // Plugin .js files live in <FRONTEND_DIR>/plugins/ and are served as plain
  // static JS so the sandbox Worker can fetch them on install.
  // The registry is also stored there as plugins/registry.json.
  // Both routes set permissive CORS so the sandbox blob-URL Worker can fetch.
  {
    const PLUGINS_DIR = path.join(FRONTEND_DIR, 'plugins');
    const fs = require('fs');

    // Ensure the plugins directory exists so the server starts cleanly even
    // before any plugins have been authored.
    if (!fs.existsSync(PLUGINS_DIR)) fs.mkdirSync(PLUGINS_DIR, { recursive: true });

    // Registry index — create a default empty one if absent
    const REGISTRY_FILE = path.join(PLUGINS_DIR, 'registry.json');
    if (!fs.existsSync(REGISTRY_FILE)) {
      fs.writeFileSync(REGISTRY_FILE, JSON.stringify([], null, 2));
    }

    const pluginCors = /** Compute plugin cors. */ (_req, res, next) => {
      res.set('Access-Control-Allow-Origin', '*');
      next();
    };

    app.get('/plugins/registry.json', pluginCors, /** Handle GET /plugins/registry.json requests. Accesses filesystem data and writes the HTTP response. */ (_req, res) => {
      try {
        const raw = fs.readFileSync(REGISTRY_FILE, 'utf8');
        res.type('application/json').send(raw);
      } catch(e) {
        res.status(500).json({ error: 'Could not read registry' });
      }
    });

    // Serve individual plugin .js files
    app.get('/plugins/:id.js', pluginCors, /** Handle GET /plugins/:id.js requests. Accesses filesystem data and writes the HTTP response. */ (req, res) => {
      const id = req.params.id;
      if (!/^[a-zA-Z0-9_-]+$/.test(id)) return res.status(400).json({ error: 'Invalid plugin id' });
      const file = path.join(PLUGINS_DIR, id + '.js');
      // Prevent path traversal — file must be inside PLUGINS_DIR
      if (!file.startsWith(PLUGINS_DIR + path.sep)) {
        return res.status(400).json({ error: 'Invalid plugin id' });
      }
      if (!fs.existsSync(file)) return res.status(404).json({ error: 'Plugin not found' });
      res.type('application/javascript').sendFile(file);
    });
  }

  // ── 404 ───────────────────────────────────────────────────────────────────
  // ── 404 ──────────────────────────────────────────────────────────────────────
  app.use(/** Complete app.use; decode the response JSON. Writes the HTTP response. */ (req, res) => {
    const wantsJson = req.xhr
      || (req.headers.accept || '').includes('application/json')
      || req.path.startsWith('/auth')
      || req.path.startsWith('/files')
      || req.path.startsWith('/shares')
      || req.path.startsWith('/shared')
      || req.path.startsWith('/notifications')
      || req.path.startsWith('/teams')
      || req.path.startsWith('/users')
      || req.path.startsWith('/admin')
      || req.path.startsWith('/deploy')
      || req.path.startsWith('/billing')
      || req.path.startsWith('/support')
      || req.path.startsWith('/library')
      || req.path.startsWith('/templates')
      || req.path.startsWith('/research')
      || req.path.startsWith('/webworks/assistant')
      || req.path.startsWith('/assets')
      || req.path.startsWith('/media')
      || req.path.startsWith('/comments')
      || req.path.startsWith('/versions')
      || req.path === '/notify-interest'
      || req.path.startsWith('/editions')
      || req.path.startsWith('/e/')
      || req.path.startsWith('/analytics');
    if (wantsJson) return res.status(404).json({ error: 'Not found' });
    res.redirect('/error.html?code=404');
  });

  // ── Error handler ─────────────────────────────────────────────────────────
  app.use(/** Complete app.use; decode the response JSON. Writes the HTTP response. */ (err, req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    console.error('[Server]', err.message);
    const wantsJson = req.xhr
      || (req.headers.accept || '').includes('application/json')
      || req.path.startsWith('/auth')
      || req.path.startsWith('/files')
      || req.path.startsWith('/shares')
      || req.path.startsWith('/shared')
      || req.path.startsWith('/notifications')
      || req.path.startsWith('/teams')
      || req.path.startsWith('/users')
      || req.path.startsWith('/admin')
      || req.path.startsWith('/deploy')
      || req.path.startsWith('/billing')
      || req.path.startsWith('/support')
      || req.path.startsWith('/library')
      || req.path.startsWith('/templates')
      || req.path.startsWith('/research')
      || req.path.startsWith('/webworks/assistant')
      || req.path.startsWith('/assets')
      || req.path.startsWith('/media')
      || req.path.startsWith('/comments')
      || req.path.startsWith('/versions')
      || req.path === '/notify-interest'
      || req.path === '/product-waitlist'
      || req.path.startsWith('/editions')
      || req.path.startsWith('/e/')
      || req.path.startsWith('/analytics');
    if (wantsJson) return res.status(status).json({ error: err.message || 'Internal server error' });
    const code = [400,401,403,404,408,409,410,429,500,503].includes(status) ? status : 500;
    res.redirect('/error.html?code=' + code);
  });

  const server = http.createServer(app);
  const wsRelay = new WsRelay();
  await wsRelay.initBus();
  const attachWs = process.env.WS_ATTACH !== '0' && process.env.WS_ATTACH !== 'false';
  if (attachWs) {
    wsRelay.attach(server);
  } else {
    console.log('[WS] Sockets not attached on API (WS_ATTACH=0) — use npm run ws + WS_REDIS_URL');
    if (!process.env.WS_REDIS_URL) {
      console.warn('[WS] WARNING: WS_ATTACH=0 without WS_REDIS_URL — HTTP→WS pushes are local no-ops');
    }
  }
  global.wsRelay = wsRelay;

  /** Compute fatal port in use. */
  function fatalPortInUse() {
    console.error(`\n[FATAL] Port ${PORT} is already in use.`);
    console.error(`  netstat -ano | findstr :${PORT}`);
    console.error(`  taskkill /PID <pid> /F`);
    console.error(`(Use the number in the rightmost column — not the literal word "pid")\n`);
    process.exit(1);
  }

  server.on('error', /** Handle error for server; run fatalPortInUse. */ (err) => {
    if (err.code === 'EADDRINUSE') return fatalPortInUse();
    throw err;
  });
  if (wsRelay.wss) {
    wsRelay.wss.on('error', /** Handle error for wsRelay.wss; run fatalPortInUse. */ (err) => {
      if (err.code === 'EADDRINUSE') return fatalPortInUse();
    });
  }

  server.listen(PORT, /** Complete server.listen; run startTrashPurgeScheduler and require. */ () => {
    require('./src/private/web-development/attach-preview').attachPreview(server);
    startTrashPurgeScheduler();
    // The API checks alert state even when the background worker is offline.
    // A second process may also run this check safely: active alert records
    // and email claims are coordinated in PostgreSQL.
    let flowAlertBusy = false;
    const checkFlowAlerts = async () => {
      if (flowAlertBusy) return;
      flowAlertBusy = true;
      try { await flowAlertNotifications.checkAndDeliver(); }
      catch (error) { console.error('[flow alerts]',error.message); }
      finally { flowAlertBusy = false; }
    };
    setInterval(checkFlowAlerts, 60 * 1000).unref();
    checkFlowAlerts();
    let operationsBusy=false;
    const checkOperations=async()=>{if(operationsBusy)return;operationsBusy=true;try{await require('./src/lib/flowOperations').checkAll();}catch{console.error('[flow operations] Scan could not finish; existing incidents retained');}finally{operationsBusy=false;}};
    setInterval(checkOperations,60000).unref();checkOperations();
    if (process.env.SEED_TEMPLATES === '1') {
      console.warn('[templates] Automatic seeding is retired. Publish the collection from Admin → Templates.');
    }
    console.log(`\n🚀 more running on http://localhost:${PORT}`);
    console.log(`   Landing page: http://localhost:${PORT}/`);
    console.log(`   Design tool:  http://localhost:${PORT}/app.html`);
    try {
      const os = require('os');
      const nets = os.networkInterfaces() || {};
      const scored = [];
      Object.keys(nets).forEach(/** Apply forEach to this entry. */ (name) => {
        (nets[name] || []).forEach(/** Update score from the current entry. */ (n) => {
          if (!n || n.internal) return;
          const family = n.family === 'IPv4' || n.family === 4;
          if (!family) return;
          const addr = n.address;
          const lname = String(name || '').toLowerCase();
          // Prefer real Wi‑Fi; deprioritize VirtualBox/Hyper-V/APIPA
          let score = 0;
          if (/wi-?fi|wlan|wireless/i.test(lname)) score += 50;
          if (/^10\./.test(addr)) score += 30;
          if (/^192\.168\./.test(addr)) score += 20;
          if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(addr)) score += 15;
          if (/virtual|vbox|hyper-v|vethernet|docker|wsl|bluetooth|loopback/i.test(lname)) score -= 40;
          if (/^169\.254\./.test(addr)) score -= 50;
          if (/^192\.168\.56\./.test(addr)) score -= 30; // common VirtualBox host-only
          scored.push({ addr, name, score });
        });
      });
      scored.sort(/** Compare b.score with a.score. */ (a, b) => b.score - a.score);
      if (scored.length && scored[0].score > 0) {
        console.log(`   Phone (same Wi‑Fi): http://${scored[0].addr}:${PORT}/dashboard.html`);
        console.log(`   Phone login:        http://${scored[0].addr}:${PORT}/login.html`);
      } else if (scored.length) {
        console.log(`   LAN addresses: ${scored.map(/** Select s.addr. */ (s) => s.addr).join(', ')}`);
      }
    } catch (_) { /* ignore */ }
    const dbDisplay = process.env.DATABASE_URL ? process.env.DATABASE_URL.replace(/:[/][/].*@/, '://***@') : 'not configured';
    console.log(`   DB: ${dbDisplay}`);
    console.log(`   CORS origins: ${CORS_ORIGINS.join(', ')}`);
    console.log(`   WS: ${attachWs ? 'attached /ws' : 'detached (tier)'} bus=${wsRelay.getStats().bus}`);
    console.log(`   SMTP: ${process.env.SMTP_HOST || '(not configured — magic links print to console)'}`);
    if (require('./src/lib/billingBypass').isBillingDisabled()) {
      console.log('   Billing: DISABLED (more_BILLING_DISABLED — plan gates unlocked)\n');
    } else {
      console.log('');
    }
  });
}

start().catch(/** Handle a rejected server operation; run process.exit. */ err => {
  console.error('[Server] Failed to start:', err);
  process.exit(1);
});
