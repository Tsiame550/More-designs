/**
 * production-template-kit.js — Real website templates for more (no emojis).
 */
'use strict';

const { createBuilder, makeTemplateRecord, makeBundleRecord, STOCK_PHOTOS } = require('../lib/siteTemplateBuilder');

/** Compute northline analytics. Returns the result of makeBundleRecord. */
function northlineAnalytics() {
  const b = createBuilder({
    brand: 'Northline',
    theme: { accent: '#1B4FD8', accent2: '#0EA5E9', bg: '#F7F6F2' },
  });
  const navLinks = [
    { label: 'Product', slug: 'product' },
    { label: 'Pricing', slug: 'pricing' },
    { label: 'Customers', slug: 'product' },
  ];
  const cta = 'Start free trial';
  const pages = [
    {
      name: 'Home', slug: 'home',
      html: b.shell('Home', [
        b.nav(navLinks, cta, 'signup'),
        b.heroSplit({
          badge: 'Product analytics for SaaS',
          headline: 'See where users convert — and where they leave',
          sub: 'Northline connects funnels, cohorts, and experiments in one workspace for teams that ship weekly.',
          actions: [{ label: 'Start free trial', primary: true }, { label: 'View product tour' }],
          image: STOCK_PHOTOS.analytics,
          imageSlot: 'hero',
        }),
        b.logoStrip(),
        b.statsBar([
          { value: '2,400+', label: 'Teams onboarded' },
          { value: '22%', label: 'Avg. drop-off reduction' },
          { value: '4.2M', label: 'Events processed daily' },
          { value: '99.95%', label: 'Uptime SLA' },
        ]),
        b.features('Built for product-led growth', 'Replace disconnected dashboards with one source of truth.', [
          { icon: 'FN', title: 'Funnel diagnostics', body: 'Drop-off by step, segment, and release without SQL.' },
          { icon: 'EX', title: 'Experiment ledger', body: 'Log hypotheses, variants, and outcomes in one place.' },
          { icon: 'AL', title: 'Activation alerts', body: 'Get notified when onboarding completion dips after a deploy.' },
        ]),
        b.testimonials([
          { quote: 'We cut onboarding drop-off 22% in the first month.', name: 'Maya Chen', role: 'Head of Product, Helix', avatar: STOCK_PHOTOS.portrait, avatarSlot: 'avatar-1' },
          { quote: 'Finally one place for funnels, cohorts, and experiments.', name: 'Devon Park', role: 'Founder, Parcel', avatar: STOCK_PHOTOS.team, avatarSlot: 'avatar-2' },
        ]),
        b.ctaBand('Start measuring what matters', '14-day trial · No credit card required', 'Start free trial'),
        b.footer({
          tagline: 'Product analytics built for teams that ship weekly.',
          columns: [
            { title: 'Product', links: [{ label: 'Product', slug: 'product' }, { label: 'Pricing', slug: 'pricing' }, { label: 'Dashboard', slug: 'dashboard' }] },
            { title: 'Company', links: [{ label: 'Customers', slug: 'product' }, { label: 'Start free trial', slug: 'signup' }] },
            { title: 'Get started', links: [{ label: 'Sign up', slug: 'signup' }, { label: 'View pricing', slug: 'pricing' }] },
          ],
        }),
      ].join('\n')),
    },
    {
      name: 'Product', slug: 'product',
      html: b.shell('Product', [
        b.nav(navLinks, cta, 'signup'),
        b.features('Product intelligence', 'Explore funnels and retention without waiting on a data team.', [
          { icon: 'JM', title: 'Journey maps', body: 'Visualize paths from signup to paid with automatic stage detection.' },
          { icon: 'CO', title: 'Cohort compare', body: 'Slice by plan, channel, or feature flag side by side.' },
          { icon: 'WS', title: 'Live workspaces', body: 'Share dashboards with stakeholders and comment on charts.' },
        ]),
        b.productMockup(),
        b.ctaBand('Ready to explore?', 'See pricing for your team size', 'View pricing'),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Pricing', slug: 'pricing',
      html: b.shell('Pricing', [
        b.nav(navLinks, cta, 'signup'),
        b.pricing([
          { name: 'Starter', price: '$0', items: ['1 workspace', '10k events / mo', '7-day retention'], cta: 'Get started' },
          { name: 'Growth', price: '$49', featured: true, items: ['Unlimited dashboards', '250k events / mo', 'Experiments + alerts'], cta: 'Start free trial' },
          { name: 'Scale', price: '$149', items: ['SSO + audit logs', '2M events / mo', 'Dedicated support'], cta: 'Talk to sales' },
        ]),
        b.faq([
          { q: 'Can I switch plans later?', a: 'Yes — upgrade or downgrade anytime from your workspace settings. Changes are prorated automatically.' },
          { q: 'What happens if I exceed my event limit?', a: 'We notify you at 80% usage. Overages are billed at a flat per-event rate rather than cutting off tracking.' },
          { q: 'Do you offer annual billing?', a: 'Yes, annual plans save 20% versus monthly and are available on Growth and Scale.' },
          { q: 'Is there a free trial for paid plans?', a: 'Growth includes a 14-day trial with no credit card required. Scale trials are arranged with our sales team.' },
        ]),
        b.footer({
          tagline: 'Product analytics built for teams that ship weekly.',
          columns: [
            { title: 'Product', links: [{ label: 'Product', slug: 'product' }, { label: 'Pricing', slug: 'pricing' }, { label: 'Dashboard', slug: 'dashboard' }] },
            { title: 'Company', links: [{ label: 'Customers', slug: 'product' }, { label: 'Start free trial', slug: 'signup' }] },
            { title: 'Get started', links: [{ label: 'Sign up', slug: 'signup' }, { label: 'View pricing', slug: 'pricing' }] },
          ],
        }),
      ].join('\n')),
    },
    {
      name: 'Sign up', slug: 'signup',
      html: b.shell('Sign up', [
        b.nav([{ label: 'Product', slug: 'product' }, { label: 'Pricing', slug: 'pricing' }], 'Log in', 'signup'),
        b.signupForm('Create your workspace', 'Start your 14-day Growth trial. No credit card required.', 'Create workspace', 'dashboard'),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Dashboard', slug: 'dashboard',
      html: b.shell('Dashboard', [
        b.nav([{ label: 'Overview', slug: 'dashboard' }, { label: 'Reports', slug: 'dashboard' }, { label: 'Settings', slug: 'dashboard' }], 'Upgrade', 'pricing'),
        b.dashboardGreeting('Alex', 'Your activation rate is up 4.2% this week.', {
          table: {
            title: 'Recent workspaces',
            columns: ['Workspace', 'Plan', 'Status', 'MRR'],
            rows: [
              ['Helix Health', 'Growth', '<span class="pill" style="background:#DCFCE7;color:#166534">Active</span>', '$249'],
              ['Parcel DevTools', 'Growth', '<span class="pill" style="background:#DCFCE7;color:#166534">Active</span>', '$49'],
              ['Northwind Retail', 'Scale', '<span class="pill" style="background:#DBEAFE;color:#1D4ED8">Trial</span>', '$0'],
              ['Monocle Labs', 'Starter', '<span class="pill" style="background:#FEF3C7;color:#92400E">Past due</span>', '$0'],
            ],
          },
          activity: {
            title: 'Live activity',
            items: [
              'Trial started — <strong>Driftwood Analytics</strong> (Growth)',
              'Upgraded to Scale — <strong>Helix Health</strong>',
              'Onboarding completed — <strong>Parcel DevTools</strong> · 92% checklist',
              'Experiment published — <strong>Northwind Retail</strong> · checkout v2',
            ],
          },
        }),
        b.footer(),
      ].join('\n')),
    },
  ];
  return makeBundleRecord({
    name: 'Northline — SaaS Analytics',
    category: 'SaaS',
    description: 'Five-page B2B analytics site: home, product, pricing, signup, and dashboard with wired navigation.',
    preview_url: '/template-previews/northline-saas.png',
    featured: true,
  }, pages, [
    { from: 'home', match: 'Product', to: 'product' },
    { from: 'home', match: 'Pricing', to: 'pricing' },
    { from: 'home', match: 'Customers', to: 'product' },
    { from: 'home', match: 'Start free trial', to: 'signup' },
    { from: 'home', match: 'View product tour', to: 'product' },
    { from: 'product', match: 'Product', to: 'product' },
    { from: 'product', match: 'Pricing', to: 'pricing' },
    { from: 'product', match: 'View pricing', to: 'pricing' },
    { from: 'product', match: 'Start free trial', to: 'signup' },
    { from: 'pricing', match: 'Pricing', to: 'pricing' },
    { from: 'pricing', match: 'Product', to: 'product' },
    { from: 'pricing', match: 'Start free trial', to: 'signup' },
    { from: 'pricing', match: 'Get started', to: 'signup' },
    { from: 'signup', match: 'Create workspace', to: 'dashboard' },
    { from: 'dashboard', match: 'Product', to: 'product' },
    { from: 'dashboard', match: 'Pricing', to: 'pricing' },
  ]);
}

/** Compute relay api. Returns the result of makeBundleRecord. */
function relayApi() {
  const b = createBuilder({
    brand: 'Relay',
    theme: { accent: '#0F766E', accent2: '#14B8A6', bg: '#F4F7F6', text: '#0F172A', muted: '#475569' },
  });
  const navLinks = [
    { label: 'Docs', slug: 'docs' },
    { label: 'Pricing', slug: 'pricing' },
    { label: 'Status', slug: 'docs' },
  ];
  const pages = [
    {
      name: 'Home', slug: 'home',
      html: b.shell('Home', [
        b.nav(navLinks, 'Get API key', 'login'),
        b.heroSplit({
          badge: 'Developer-first infrastructure',
          headline: 'Webhooks and events you can trust in production',
          sub: 'Relay delivers signed payloads, replay tools, and observability for API teams.',
          actions: [{ label: 'Read the docs', primary: true, navTo: 'docs' }, { label: 'View pricing', navTo: 'pricing' }],
          image: STOCK_PHOTOS.developer,
          imageSlot: 'hero',
        }),
        b.logoStrip(['Stripe', 'Vercel', 'Linear', 'Notion', 'Figma']),
        b.features('Ship integrations faster', 'Everything you need to build reliable event-driven products.', [
          { icon: 'WH', title: 'Signed webhooks', body: 'Verify payloads with rotating keys and idempotency built in.' },
          { icon: 'RP', title: 'Replay queue', body: 'Re-deliver failed events without writing custom retry logic.' },
          { icon: 'LG', title: 'Live logs', body: 'Inspect request bodies and response codes in real time.' },
        ]),
        b.testimonials([
          { quote: 'Relay cut our webhook debugging time from hours to minutes.', name: 'Sam Okonkwo', role: 'Staff Engineer, Parcel', avatar: STOCK_PHOTOS.team, avatarSlot: 'avatar-1' },
        ]),
        b.footer('© 2026 Relay · Docs · Status'),
      ].join('\n')),
    },
    {
      name: 'Docs', slug: 'docs',
      html: b.shell('Documentation', [
        b.nav(navLinks, 'Get API key', 'login'),
        b.features('Quickstart guides', 'Integrate in minutes with SDKs for popular stacks.', [
          { icon: 'JS', title: 'Node SDK', body: 'Install with npm and verify signatures in ten lines.' },
          { icon: 'PY', title: 'Python SDK', body: 'Django and FastAPI examples included.' },
          { icon: 'GO', title: 'Go client', body: 'Lightweight module for high-throughput services.' },
        ]),
        b.codeBlock([
          'import { Relay } from "@relay/sdk";',
          '',
          'const relay = new Relay({ apiKey: process.env.RELAY_KEY });',
          '',
          'relay.on("invoice.paid", async (event) => {',
          '  await fulfillOrder(event.data.orderId);',
          '});',
          '',
          '// Verify signature on incoming webhooks',
          'relay.verify(req.headers["relay-signature"], req.body);',
        ]),
        b.ctaBand('Need an API key?', 'Free tier includes 10k deliveries per month', 'Get API key'),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Pricing', slug: 'pricing',
      html: b.shell('Pricing', [
        b.nav(navLinks, 'Get API key', 'login'),
        b.pricing([
          { name: 'Developer', price: '$0', items: ['10k deliveries', '7-day log retention', 'Community support'], cta: 'Get API key' },
          { name: 'Pro', price: '$29', featured: true, items: ['500k deliveries', '30-day retention', 'Replay + alerts'], cta: 'Start trial' },
          { name: 'Business', price: '$99', items: ['5M deliveries', 'SSO', 'Dedicated support'], cta: 'Contact sales' },
        ]),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Login', slug: 'login',
      html: b.shell('Login', [
        b.nav([{ label: 'Docs', slug: 'docs' }, { label: 'Pricing', slug: 'pricing' }], 'Sign up', 'login'),
        b.auth('Sign in to Relay', 'Access your dashboard and API keys.', 'Sign in', 'login'),
        b.footer(),
      ].join('\n')),
    },
  ];
  return makeBundleRecord({
    name: 'Relay — Developer API Platform',
    category: 'SaaS',
    description: 'Four-page developer platform: home, docs, pricing, and login.',
    preview_url: '/template-previews/relay-api.png',
    featured: true,
  }, pages, [
    { from: 'home', match: 'Docs', to: 'docs' },
    { from: 'home', match: 'Pricing', to: 'pricing' },
    { from: 'home', match: 'Read the docs', to: 'docs' },
    { from: 'home', match: 'View pricing', to: 'pricing' },
    { from: 'home', match: 'Get API key', to: 'login' },
    { from: 'docs', match: 'Docs', to: 'docs' },
    { from: 'docs', match: 'Pricing', to: 'pricing' },
    { from: 'docs', match: 'Get API key', to: 'login' },
    { from: 'pricing', match: 'Pricing', to: 'pricing' },
    { from: 'pricing', match: 'Docs', to: 'docs' },
    { from: 'pricing', match: 'Get API key', to: 'login' },
    { from: 'pricing', match: 'Start trial', to: 'login' },
    { from: 'login', match: 'Docs', to: 'docs' },
    { from: 'login', match: 'Pricing', to: 'pricing' },
  ]);
}

/** Compute meridian studio. Returns the result of makeBundleRecord. */
function meridianStudio() {
  const b = createBuilder({
    brand: 'Meridian',
    theme: { accent: '#7C3AED', accent2: '#A78BFA', bg: '#FAFAF9' },
  });
  const navLinks = [
    { label: 'Work', slug: 'work' },
    { label: 'About', slug: 'about' },
    { label: 'Contact', slug: 'contact' },
  ];
  const pages = [
    {
      name: 'Home', slug: 'home',
      html: b.shell('Home', [
        b.nav(navLinks, 'Start a project', 'contact'),
        b.heroSplit({
          headline: 'Design partnerships for ambitious product teams',
          sub: 'Meridian is a studio focused on brand systems, product UI, and launch-ready marketing sites.',
          actions: [{ label: 'View our work', primary: true }, { label: 'Contact us' }],
          image: STOCK_PHOTOS.studio,
          imageSlot: 'hero',
        }),
        b.photoGallery([
          { slot: 'work-1', src: STOCK_PHOTOS.gallery1, alt: 'Brand system' },
          { slot: 'work-2', src: STOCK_PHOTOS.gallery2, alt: 'Product UI' },
          { slot: 'work-3', src: STOCK_PHOTOS.gallery3, alt: 'Marketing site' },
        ]),
        b.features('What we do', 'Strategy, visual design, and front-end delivery under one roof.', [
          { icon: 'BR', title: 'Brand systems', body: 'Identity, typography, and component libraries that scale.' },
          { icon: 'UI', title: 'Product UI', body: 'Dashboards, onboarding, and design systems for SaaS.' },
          { icon: 'WB', title: 'Marketing sites', body: 'Launch pages that convert and ship to production.' },
        ]),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Work', slug: 'work',
      html: b.shell('Work', [
        b.nav(navLinks, 'Start a project', 'contact'),
        b.features('Selected clients', 'Recent engagements across fintech, health, and developer tools.', [
          { icon: 'FN', title: 'Helix Health', body: 'Patient portal redesign — 22% faster task completion.' },
          { icon: 'DV', title: 'Parcel DevTools', body: 'Developer marketing site and docs portal.' },
          { icon: 'RT', title: 'Northwind Retail', body: 'Ecommerce refresh with unified checkout.' },
        ]),
        b.ctaBand('Have a project in mind?', 'Tell us about your timeline and goals', 'Contact us'),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'About', slug: 'about',
      html: b.shell('About', [
        b.nav(navLinks, 'Start a project', 'contact'),
        b.articlePage('A studio built for shipping', 'Meridian · Est. 2019', [
          'We are a team of twelve designers and front-end engineers working remotely across four time zones.',
          'Our process pairs discovery workshops with high-fidelity prototypes you can test before build.',
        ]),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Contact', slug: 'contact',
      html: b.shell('Contact', [
        b.nav(navLinks, 'Start a project', 'contact'),
        b.contactForm(),
        b.footer(),
      ].join('\n')),
    },
  ];
  return makeBundleRecord({
    name: 'Meridian — Creative Agency',
    category: 'Agency',
    description: 'Four-page agency site: home, work, about, and contact.',
    preview_url: '/template-previews/meridian-agency.png',
  }, pages, [
    { from: 'home', match: 'Work', to: 'work' },
    { from: 'home', match: 'About', to: 'about' },
    { from: 'home', match: 'Contact', to: 'contact' },
    { from: 'home', match: 'View our work', to: 'work' },
    { from: 'home', match: 'Contact us', to: 'contact' },
    { from: 'home', match: 'Start a project', to: 'contact' },
    { from: 'work', match: 'Work', to: 'work' },
    { from: 'work', match: 'About', to: 'about' },
    { from: 'work', match: 'Contact', to: 'contact' },
    { from: 'work', match: 'Contact us', to: 'contact' },
    { from: 'about', match: 'Work', to: 'work' },
    { from: 'about', match: 'Contact', to: 'contact' },
    { from: 'contact', match: 'Work', to: 'work' },
    { from: 'contact', match: 'About', to: 'about' },
  ]);
}

/** Compute vantage portfolio. Returns the result of makeBundleRecord. */
function vantagePortfolio() {
  const b = createBuilder({
    brand: 'Elena Vance',
    theme: { accent: '#18181B', accent2: '#52525B', bg: '#FFFFFF' },
  });
  const navLinks = [
    { label: 'Projects', slug: 'projects' },
    { label: 'Contact', slug: 'contact' },
  ];
  const pages = [
    {
      name: 'Home', slug: 'home',
      html: b.shell('Home', [
        b.nav(navLinks, 'Download resume', 'projects'),
        b.heroSplit({
          headline: 'Product designer crafting calm, precise interfaces',
          sub: 'I help SaaS and fintech teams turn complex workflows into clear, shippable product UI.',
          actions: [{ label: 'View projects', primary: true }, { label: 'Get in touch' }],
          image: STOCK_PHOTOS.portrait,
          imageSlot: 'hero',
        }),
        b.features('Focus areas', 'End-to-end design from research to production-ready specs.', [
          { icon: 'DS', title: 'Design systems', body: 'Tokens, components, and documentation for eng handoff.' },
          { icon: 'ON', title: 'Onboarding', body: 'Activation flows that reduce time-to-value.' },
          { icon: 'DT', title: 'Data tools', body: 'Dashboards and reporting for technical users.' },
        ]),
        b.footer('© 2026 Elena Vance'),
      ].join('\n')),
    },
    {
      name: 'Projects', slug: 'projects',
      html: b.shell('Projects', [
        b.nav(navLinks, 'Download resume', 'projects'),
        b.features('Case studies', 'Selected work from the last three years.', [
          { icon: '01', title: 'Ledger Banking', body: 'Mobile banking app — unified card and transfer flows.' },
          { icon: '02', title: 'Atlas CRM', body: 'Sales workspace with pipeline analytics.' },
          { icon: '03', title: 'Signal HR', body: 'Employee onboarding portal for distributed teams.' },
        ]),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Contact', slug: 'contact',
      html: b.shell('Contact', [
        b.nav(navLinks, 'Download resume', 'projects'),
        b.contactForm(),
        b.footer(),
      ].join('\n')),
    },
  ];
  return makeBundleRecord({
    name: 'Vantage — Designer Portfolio',
    category: 'Portfolio',
    description: 'Three-page portfolio: home, projects, and contact.',
    preview_url: '/template-previews/vantage-portfolio.png',
    featured: true,
  }, pages, [
    { from: 'home', match: 'Projects', to: 'projects' },
    { from: 'home', match: 'Contact', to: 'contact' },
    { from: 'home', match: 'View projects', to: 'projects' },
    { from: 'home', match: 'Get in touch', to: 'contact' },
    { from: 'projects', match: 'Projects', to: 'projects' },
    { from: 'projects', match: 'Contact', to: 'contact' },
    { from: 'contact', match: 'Projects', to: 'projects' },
  ]);
}

/** Compute clay supply co. Returns the result of makeBundleRecord. */
function claySupplyCo() {
  const b = createBuilder({
    brand: 'Clay Supply Co.',
    theme: { accent: '#B45309', accent2: '#D97706', bg: '#FAF8F5' },
  });
  const navLinks = [
    { label: 'Shop', slug: 'shop' },
    { label: 'About', slug: 'about' },
  ];
  const pages = [
    {
      name: 'Home', slug: 'home',
      html: b.shell('Home', [
        b.nav(navLinks, 'View cart', 'cart'),
        b.hero({
          headline: 'Handmade ceramics for everyday rituals',
          sub: 'Small-batch stoneware, glazed in our Portland studio and shipped carbon-neutral.',
          actions: [{ label: 'Shop collection', primary: true }, { label: 'Our story' }],
        }),
        b.products([
          { name: 'Morning mug set', desc: 'Set of two, matte sand glaze', price: '$48', image: STOCK_PHOTOS.ceramic1, imageSlot: 'product-0' },
          { name: 'Serving bowl', desc: 'Wide rim, forest green', price: '$62', image: STOCK_PHOTOS.ceramic2, imageSlot: 'product-1' },
        ]),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Shop', slug: 'shop',
      html: b.shell('Shop', [
        b.nav(navLinks, 'View cart', 'cart'),
        b.products([
          { name: 'Espresso cup', desc: 'Stackable, iron oxide', price: '$28', image: STOCK_PHOTOS.ceramic3, imageSlot: 'product-0' },
          { name: 'Pitcher', desc: '1L, speckled white', price: '$54', image: STOCK_PHOTOS.ceramic4, imageSlot: 'product-1' },
          { name: 'Dinner plate', desc: '10 inch, slate blue', price: '$38', image: STOCK_PHOTOS.ceramic1, imageSlot: 'product-2' },
          { name: 'Vase', desc: 'Tall neck, raw edge', price: '$72', image: STOCK_PHOTOS.ceramic2, imageSlot: 'product-3' },
        ]),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Cart', slug: 'cart',
      html: b.shell('Cart', [
        b.nav(navLinks, 'Checkout', 'checkout'),
        b.cartReview([
          { name: 'Morning mug set', desc: 'Matte sand glaze · Set of two', price: '$48', qty: 1, image: STOCK_PHOTOS.ceramic1, imageSlot: 'cart-0' },
          { name: 'Serving bowl', desc: 'Wide rim · Forest green', price: '$62', qty: 1, image: STOCK_PHOTOS.ceramic2, imageSlot: 'cart-1' },
        ], { subtotal: '$110', cta: 'Proceed to checkout', navTo: 'checkout' }),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'About', slug: 'about',
      html: b.shell('About', [
        b.nav(navLinks, 'View cart', 'cart'),
        b.articlePage('Our studio', 'Clay Supply Co. · Portland', [
          'We make small-batch stoneware in a converted warehouse studio overlooking the Willamette River.',
          'Every piece is thrown, glazed, and fired by hand using locally sourced clay.',
        ], { image: STOCK_PHOTOS.ceramic2, imageSlot: 'about-hero' }),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Checkout', slug: 'checkout',
      html: b.shell('Checkout', [
        b.nav([{ label: 'Shop', slug: 'shop' }], 'Back to cart', 'cart'),
        b.auth('Checkout', 'Enter shipping and payment details.', 'Place order', 'checkout', [
          { label: 'Email', type: 'email', name: 'email', placeholder: 'you@email.com', autocomplete: 'email' },
          { label: 'Full name', type: 'text', name: 'name', placeholder: 'Alex Morgan', autocomplete: 'shipping name' },
          { label: 'Address', type: 'text', name: 'address', placeholder: '142 Market Street', autocomplete: 'street-address' },
          { label: 'City', type: 'text', name: 'city', placeholder: 'Portland', autocomplete: 'address-level2' },
          { label: 'Card number', type: 'text', name: 'card', placeholder: '4242 4242 4242 4242', autocomplete: 'cc-number' },
        ]),
        b.footer(),
      ].join('\n')),
    },
  ];
  return makeBundleRecord({
    name: 'Clay Supply Co. — Ecommerce',
    category: 'Ecommerce',
    description: 'Four-page shop: home, catalog, cart, and checkout.',
    preview_url: '/template-previews/clay-ecommerce.png',
  }, pages, [
    { from: 'home', match: 'Shop', to: 'shop' },
    { from: 'home', match: 'About', to: 'about' },
    { from: 'home', match: 'Shop collection', to: 'shop' },
    { from: 'home', match: 'Our story', to: 'about' },
    { from: 'home', match: 'View cart', to: 'cart' },
    { from: 'shop', match: 'Shop', to: 'shop' },
    { from: 'shop', match: 'About', to: 'about' },
    { from: 'shop', match: 'View cart', to: 'cart' },
    { from: 'about', match: 'Shop', to: 'shop' },
    { from: 'about', match: 'View cart', to: 'cart' },
    { from: 'cart', match: 'Proceed to checkout', to: 'checkout' },
    { from: 'cart', match: 'Checkout', to: 'checkout' },
  ]);
}

/** Compute harbor kitchen. Returns the result of makeBundleRecord. */
function harborKitchen() {
  const b = createBuilder({
    brand: 'Harbor Kitchen',
    theme: { accent: '#991B1B', accent2: '#DC2626', bg: '#FFFBF7' },
  });
  const navLinks = [
    { label: 'Menu', slug: 'menu' },
    { label: 'Reserve', slug: 'reserve' },
  ];
  const pages = [
    {
      name: 'Home', slug: 'home',
      html: b.shell('Home', [
        b.nav(navLinks, 'Book a table', 'reserve'),
        b.heroSplit({
          headline: 'Seasonal dining on the waterfront',
          sub: 'Pacific Northwest ingredients, open-fire cooking, and a wine list curated weekly.',
          actions: [{ label: 'View menu', primary: true }, { label: 'Reserve a table' }],
          image: STOCK_PHOTOS.restaurant,
          imageSlot: 'hero',
        }),
        b.photoWide('dining', STOCK_PHOTOS.food, 'Seasonal plate'),
        b.ctaBand('Open Tuesday through Sunday', 'Dinner service from 5pm', 'Book a table'),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Menu', slug: 'menu',
      html: b.shell('Menu', [
        b.nav(navLinks, 'Book a table', 'reserve'),
        b.menu([
          { name: 'Roasted beet salad', desc: 'Goat cheese, hazelnuts, citrus vinaigrette', price: '$16' },
          { name: 'Grilled steelhead', desc: 'Fennel, charred lemon, herb butter', price: '$34' },
          { name: 'Braised short rib', desc: 'Parsnip puree, red wine jus', price: '$38' },
          { name: 'Dark chocolate tart', desc: 'Salted caramel, crème fraîche', price: '$14' },
        ]),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Reserve', slug: 'reserve',
      html: b.shell('Reserve', [
        b.nav(navLinks, 'Book a table', 'reserve'),
        b.reservationForm('Reserve a table', 'Parties of 1–8. For larger groups, call (415) 555-0192.', 'Confirm reservation', 'reserve'),
        b.footer(),
      ].join('\n')),
    },
  ];
  return makeBundleRecord({
    name: 'Harbor Kitchen — Restaurant',
    category: 'Restaurant',
    description: 'Three-page restaurant site: home, menu, and reservations.',
    preview_url: '/template-previews/harbor-restaurant.png',
  }, pages, [
    { from: 'home', match: 'Menu', to: 'menu' },
    { from: 'home', match: 'Reserve', to: 'reserve' },
    { from: 'home', match: 'View menu', to: 'menu' },
    { from: 'home', match: 'Reserve a table', to: 'reserve' },
    { from: 'home', match: 'Book a table', to: 'reserve' },
    { from: 'menu', match: 'Menu', to: 'menu' },
    { from: 'menu', match: 'Reserve', to: 'reserve' },
    { from: 'menu', match: 'Book a table', to: 'reserve' },
    { from: 'reserve', match: 'Menu', to: 'menu' },
  ]);
}

/** Compute field notes blog. Returns the result of makeBundleRecord. */
function fieldNotesBlog() {
  const b = createBuilder({
    brand: 'Field Notes',
    theme: { accent: '#1D4ED8', accent2: '#3B82F6', bg: '#F8FAFC' },
  });
  const navLinks = [
    { label: 'Articles', slug: 'article' },
    { label: 'Subscribe', slug: 'subscribe' },
  ];
  const pages = [
    {
      name: 'Home', slug: 'home',
      html: b.shell('Home', [
        b.nav(navLinks, 'Read latest', 'article'),
        b.hero({
          headline: 'Essays on product craft and shipping',
          sub: 'Long-form writing for designers and engineers building software people rely on.',
          actions: [{ label: 'Read latest', primary: true }, { label: 'Subscribe' }],
        }),
        b.features('Recent topics', 'Design systems, research, and go-to-market for technical products.', [
          { icon: 'DS', title: 'Design systems', body: 'When to tokenize and when to keep it simple.' },
          { icon: 'RS', title: 'Research', body: 'Lightweight studies that inform roadmap bets.' },
          { icon: 'SH', title: 'Shipping', body: 'Checklists for launch-ready marketing pages.' },
        ]),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Article', slug: 'article',
      html: b.shell('Article', [
        b.nav(navLinks, 'Subscribe', 'subscribe'),
        b.articlePage('Design tokens that survive handoff', 'Field Notes · 8 min read · March 2026', [
          'Tokens only work when design and engineering agree on naming, scope, and update cadence.',
          'Start with color, spacing, and typography — the three categories that cause the most drift between Figma and code.',
          'Document decisions in plain language so new teammates can extend the system without breaking production.',
        ], { image: STOCK_PHOTOS.writing, imageSlot: 'article-hero' }),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Subscribe', slug: 'subscribe',
      html: b.shell('Subscribe', [
        b.nav(navLinks, 'Subscribe', 'subscribe'),
        b.subscribeForm('Subscribe to Field Notes', 'One email per week. Unsubscribe anytime.'),
        b.footer(),
      ].join('\n')),
    },
  ];
  return makeBundleRecord({
    name: 'Field Notes — Publication',
    category: 'Blog',
    description: 'Three-page blog: home, article, and subscribe.',
    preview_url: '/template-previews/field-notes.png',
  }, pages, [
    { from: 'home', match: 'Articles', to: 'article' },
    { from: 'home', match: 'Subscribe', to: 'subscribe' },
    { from: 'home', match: 'Read latest', to: 'article' },
    { from: 'article', match: 'Articles', to: 'article' },
    { from: 'article', match: 'Subscribe', to: 'subscribe' },
    { from: 'subscribe', match: 'Articles', to: 'article' },
  ]);
}

/** Compute arc learn. Returns the result of makeBundleRecord. */
function arcLearn() {
  const b = createBuilder({
    brand: 'ArcLearn',
    theme: { accent: '#059669', accent2: '#10B981', bg: '#F0FDF4' },
  });
  const navLinks = [
    { label: 'Courses', slug: 'courses' },
    { label: 'Pricing', slug: 'pricing' },
  ];
  const pages = [
    {
      name: 'Home', slug: 'home',
      html: b.shell('Home', [
        b.nav(navLinks, 'Start learning', 'profile'),
        b.heroSplit({
          headline: 'Learn design engineering with real projects',
          sub: 'Self-paced courses with labs, peer review, and certificates you can share.',
          actions: [{ label: 'Browse courses', primary: true, navTo: 'courses' }, { label: 'View pricing', navTo: 'pricing' }],
          image: STOCK_PHOTOS.classroom,
          imageSlot: 'hero',
        }),
        b.features('Why ArcLearn', 'Built for practitioners who ship, not just watch videos.', [
          { icon: 'LB', title: 'Hands-on labs', body: 'Build components and pages in guided exercises.' },
          { icon: 'PR', title: 'Peer review', body: 'Get feedback from instructors and classmates.' },
          { icon: 'CF', title: 'Certificates', body: 'Share proof of completion on your profile.' },
        ]),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Courses', slug: 'courses',
      html: b.shell('Courses', [
        b.nav(navLinks, 'Start learning', 'profile'),
        b.features('Catalog', 'New cohorts open monthly.', [
          { icon: 'UI', title: 'UI Foundations', body: '6 weeks · Layout, type, and color for web.' },
          { icon: 'MO', title: 'Motion for Product', body: '4 weeks · CSS and Lottie in interfaces.' },
          { icon: 'FE', title: 'Front-end Handoff', body: '5 weeks · Specs engineers actually use.' },
        ]),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Pricing', slug: 'pricing',
      html: b.shell('Pricing', [
        b.nav(navLinks, 'Start learning', 'profile'),
        b.pricing([
          { name: 'Single course', price: '$79', items: ['Lifetime access', 'Lab files', 'Certificate'], cta: 'Enroll now' },
          { name: 'All access', price: '$199', featured: true, items: ['Every course', 'Office hours', 'Community'], cta: 'Start learning' },
          { name: 'Teams', price: '$499', items: ['5 seats', 'Admin dashboard', 'Invoicing'], cta: 'Contact us' },
        ]),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Profile', slug: 'profile',
      html: b.shell('Profile', [
        b.nav([{ label: 'Courses', slug: 'courses' }, { label: 'Profile', slug: 'profile' }], 'Sign out', 'home'),
        b.dashboardGreeting('Jordan', 'You completed 2 of 3 modules in UI Foundations.', {
          table: {
            title: 'Your courses',
            columns: ['Course', 'Progress', 'Next lesson', 'Certificate'],
            rows: [
              ['UI Foundations', '<span class="pill" style="background:#DCFCE7;color:#166534">67%</span>', 'Spacing systems', '—'],
              ['Motion for Product', '<span class="pill" style="background:#DBEAFE;color:#1D4ED8">Enrolled</span>', 'Easing curves', '—'],
              ['Front-end Handoff', '<span class="pill" style="background:#FEF3C7;color:#92400E">Complete</span>', '—', '<span class="pill" style="background:#DCFCE7;color:#166534">Issued</span>'],
            ],
          },
          activity: {
            title: 'Recent activity',
            items: [
              'Submitted lab — <strong>UI Foundations</strong> · button component',
              'Peer review received — <strong>Motion for Product</strong> · loading states',
              'Certificate earned — <strong>Front-end Handoff</strong>',
            ],
          },
        }),
        b.footer(),
      ].join('\n')),
    },
  ];
  return makeBundleRecord({
    name: 'ArcLearn — Online Courses',
    category: 'Education',
    description: 'Four-page education site: home, courses, pricing, and student profile.',
    preview_url: '/template-previews/arclearn.png',
  }, pages, [
    { from: 'home', match: 'Courses', to: 'courses' },
    { from: 'home', match: 'Pricing', to: 'pricing' },
    { from: 'home', match: 'Browse courses', to: 'courses' },
    { from: 'home', match: 'View pricing', to: 'pricing' },
    { from: 'home', match: 'Start learning', to: 'profile' },
    { from: 'courses', match: 'Courses', to: 'courses' },
    { from: 'courses', match: 'Pricing', to: 'pricing' },
    { from: 'pricing', match: 'Pricing', to: 'pricing' },
    { from: 'pricing', match: 'Courses', to: 'courses' },
    { from: 'pricing', match: 'Start learning', to: 'profile' },
    { from: 'pricing', match: 'Enroll now', to: 'profile' },
    { from: 'profile', match: 'Courses', to: 'courses' },
  ]);
}

/** Compute summit advisory. Returns the result of makeBundleRecord. */
function summitAdvisory() {
  const b = createBuilder({
    brand: 'Summit Advisory',
    theme: { accent: '#1E3A5F', accent2: '#2563EB', bg: '#F1F5F9' },
  });
  const navLinks = [
    { label: 'Services', slug: 'services' },
    { label: 'Contact', slug: 'contact' },
  ];
  const pages = [
    {
      name: 'Home', slug: 'home',
      html: b.shell('Home', [
        b.nav(navLinks, 'Schedule call', 'contact'),
        b.heroSplit({
          headline: 'Operational clarity for growing businesses',
          sub: 'Summit helps founders streamline finance, people ops, and vendor management.',
          actions: [{ label: 'Our services', primary: true }, { label: 'Schedule a call' }],
          image: STOCK_PHOTOS.legal,
          imageSlot: 'hero',
        }),
        b.features('Practice areas', 'Advisory for teams between 20 and 200 people.', [
          { icon: 'FN', title: 'Finance ops', body: 'Close processes, reporting, and vendor consolidation.' },
          { icon: 'HR', title: 'People systems', body: 'Onboarding, comp bands, and policy templates.' },
          { icon: 'IT', title: 'Tooling audit', body: 'Reduce SaaS sprawl and improve security posture.' },
        ]),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Services', slug: 'services',
      html: b.shell('Services', [
        b.nav(navLinks, 'Schedule call', 'contact'),
        b.pricing([
          { name: 'Diagnostic', price: '$2,500', items: ['2-week assessment', 'Written report', 'Leadership readout'], cta: 'Book diagnostic' },
          { name: 'Retainer', price: '$4,800/mo', featured: true, items: ['Embedded advisor', 'Weekly sync', 'Playbook library'], cta: 'Schedule call' },
          { name: 'Project', price: 'Custom', items: ['Scoped engagement', 'Fixed timeline', 'Milestone billing'], cta: 'Request proposal' },
        ]),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Contact', slug: 'contact',
      html: b.shell('Contact', [
        b.nav(navLinks, 'Schedule call', 'contact'),
        b.contactForm(),
        b.footer(),
      ].join('\n')),
    },
  ];
  return makeBundleRecord({
    name: 'Summit Advisory — Business Consulting',
    category: 'Business',
    description: 'Three-page consulting site: home, services, and contact.',
    preview_url: '/template-previews/summit-business.png',
  }, pages, [
    { from: 'home', match: 'Services', to: 'services' },
    { from: 'home', match: 'Contact', to: 'contact' },
    { from: 'home', match: 'Our services', to: 'services' },
    { from: 'home', match: 'Schedule a call', to: 'contact' },
    { from: 'home', match: 'Schedule call', to: 'contact' },
    { from: 'services', match: 'Services', to: 'services' },
    { from: 'services', match: 'Contact', to: 'contact' },
    { from: 'services', match: 'Schedule call', to: 'contact' },
    { from: 'services', match: 'Book diagnostic', to: 'contact' },
    { from: 'contact', match: 'Services', to: 'services' },
  ]);
}

/** Compute launchpad landing. Returns the result of makeBundleRecord. */
function launchpadLanding() {
  const b = createBuilder({
    brand: 'Launchpad',
    theme: { accent: '#4F46E5', accent2: '#6366F1', bg: '#FAFAFA' },
  });
  const navLinks = [
    { label: 'Features', slug: 'features' },
    { label: 'Pricing', slug: 'pricing' },
  ];
  const pages = [
    {
      name: 'Home', slug: 'home',
      html: b.shell('Home', [
        b.nav(navLinks, 'Join waitlist', 'waitlist'),
        b.heroSplit({
          badge: 'Now accepting early teams',
          headline: 'Ship your next product page in hours, not weeks',
          sub: 'Launchpad gives startups a production-ready site, analytics, and deploy pipeline from one workspace.',
          actions: [{ label: 'Join the waitlist', primary: true, navTo: 'waitlist' }, { label: 'See features', navTo: 'features' }],
          image: STOCK_PHOTOS.launch,
          imageSlot: 'hero',
        }),
        b.statsBar([
          { value: '2,400+', label: 'Teams waiting' },
          { value: '4.9', label: 'Avg. rating' },
          { value: '< 1hr', label: 'Median time to launch' },
        ]),
        b.logoStrip(['Northwind', 'Helix', 'Parcel', 'Monocle', 'Driftwood']),
        b.features('Everything to launch', 'No plugins, no patchwork of tools.', [
          { icon: 'ED', title: 'Visual editor', body: 'Design in the browser with real HTML output.' },
          { icon: 'PV', title: 'Live preview', body: 'Test responsive layouts before you publish.' },
          { icon: 'DP', title: 'One-click deploy', body: 'Go live on a global CDN in seconds.' },
        ]),
        b.ctaBand('Join 2,400 teams on the waitlist', 'We onboard new workspaces every Monday', 'Join the waitlist'),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Features', slug: 'features',
      html: b.shell('Features', [
        b.nav(navLinks, 'Join waitlist', 'waitlist'),
        b.features('Built for fast launches', 'Editor, preview, and deploy in one flow.', [
          { icon: 'ED', title: 'Visual editor', body: 'Drag sections, swap photos, and ship real HTML.' },
          { icon: 'AN', title: 'Motion presets', body: 'Entrance and hover animations without code.' },
          { icon: 'PG', title: 'Multi-page flows', body: 'Wire signup, pricing, and dashboard pages.' },
        ]),
        b.photoWide('features-shot', STOCK_PHOTOS.workspace, 'Launchpad editor'),
        b.ctaBand('Ready to try Launchpad?', 'Join the waitlist for early access', 'Join the waitlist'),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Pricing', slug: 'pricing',
      html: b.shell('Pricing', [
        b.nav(navLinks, 'Join waitlist', 'waitlist'),
        b.pricing([
          { name: 'Starter', price: '$0', items: ['1 project', 'more hosting', 'Community support'], cta: 'Join waitlist', navTo: 'waitlist' },
          { name: 'Pro', price: '$19', featured: true, items: ['Unlimited projects', 'Custom domain', 'Priority support'], cta: 'Join waitlist', navTo: 'waitlist' },
          { name: 'Team', price: '$49', items: ['5 seats', 'Shared library', 'SSO'], cta: 'Join waitlist', navTo: 'waitlist' },
        ]),
        b.footer(),
      ].join('\n')),
    },
    {
      name: 'Waitlist', slug: 'waitlist',
      html: b.shell('Waitlist', [
        b.nav(navLinks, 'Join waitlist', 'waitlist'),
        b.auth('Join the Launchpad waitlist', 'We onboard new teams every Monday.', 'Join the waitlist', 'waitlist', [
          { label: 'Work email', type: 'email', name: 'email', placeholder: 'you@startup.com', autocomplete: 'email' },
          { label: 'Company', type: 'text', name: 'company', placeholder: 'Acme Inc.' },
          { label: 'Role', type: 'select', name: 'role', options: ['Founder / CEO', 'Product', 'Design', 'Engineering', 'Marketing'] },
        ]),
        b.footer(),
      ].join('\n')),
    },
  ];
  return makeBundleRecord({
    name: 'Launchpad — Product Waitlist',
    category: 'Landing Page',
    description: 'Four-page launch site: home, features, pricing, and waitlist signup.',
    preview_url: '/template-previews/launchpad.png',
    featured: false,
  }, pages, [
    { from: 'home', match: 'Features', to: 'features' },
    { from: 'home', match: 'Pricing', to: 'pricing' },
    { from: 'home', match: 'Join the waitlist', to: 'waitlist' },
    { from: 'home', match: 'Join waitlist', to: 'waitlist' },
    { from: 'home', match: 'See features', to: 'features' },
    { from: 'features', match: 'Features', to: 'features' },
    { from: 'features', match: 'Pricing', to: 'pricing' },
    { from: 'pricing', match: 'Pricing', to: 'pricing' },
    { from: 'pricing', match: 'Features', to: 'features' },
    { from: 'waitlist', match: 'Features', to: 'features' },
    { from: 'waitlist', match: 'Pricing', to: 'pricing' },
  ]);
}

/** Read production templates. Returns an array. */
function getProductionTemplates() {
  return [
    northlineAnalytics(),
    relayApi(),
    meridianStudio(),
    vantagePortfolio(),
    claySupplyCo(),
    harborKitchen(),
    fieldNotesBlog(),
    arcLearn(),
    summitAdvisory(),
    launchpadLanding(),
  ];
}

module.exports = { getProductionTemplates };