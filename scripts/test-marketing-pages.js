/**
 * test-marketing-pages.js — SEO injection + sitemap smoke tests
 */
'use strict';

const assert = require('assert');
const {
  MARKETING_PAGES,
  injectMarketingHtml,
  buildRobotsTxt,
  buildSitemapXml,
} = require('../src/lib/marketingPages');

const sample = '<!DOCTYPE html><html><head><title>T</title></head><body><p>Hi</p></body></html>';

const landing = injectMarketingHtml(sample, 'landing');
assert(landing.includes('name="description"'), 'description meta');
assert(landing.includes('property="og:title"'), 'og:title');
assert(landing.includes('more-marketing-page" content="landing"'), 'page id');
assert(landing.includes('marketing.js'), 'marketing script');
assert(landing.includes('cookie-consent.js'), 'cookie consent');

const privacy = '<!DOCTYPE html><html><head><meta name="description" content="Existing"></head><body></body></html>';
const privacyOut = injectMarketingHtml(privacy, 'privacy');
assert(privacyOut.includes('property="og:title"'), 'og on page with existing description');
assert((privacyOut.match(/name="description"/g) || []).length === 1, 'single description meta');
assert(privacyOut.includes(MARKETING_PAGES.privacy.description.slice(0, 20)), 'registry owns description');

const robots = buildRobotsTxt();
assert(robots.includes('Sitemap:'), 'robots sitemap line');
assert(robots.includes('Disallow: /admin'), 'robots admin disallow');

const sitemap = buildSitemapXml();
assert(sitemap.includes('<urlset'), 'sitemap xml');
assert(!sitemap.includes('/docs</loc>'), 'retired Docs URL excluded from sitemap');
assert(sitemap.includes(MARKETING_PAGES.landing.path), 'landing in sitemap');
assert(!sitemap.includes(MARKETING_PAGES.login.path), 'login excluded from sitemap');

const { getProductionTemplates } = require('../src/data/production-template-kit');
const { canvasFromTemplateCode } = require('../src/lib/htmlToCanvas');
const saas = getProductionTemplates().find(/** Check t.category against SaaS and check membership in t.name. */ t => t.category === 'SaaS' && t.name.includes('Northline'));
assert(saas, 'northline saas template');
const bundle = JSON.parse(saas.code);
assert(bundle.moreTemplate === 2, 'saas bundle version');
assert(bundle.pages.length === 5, 'saas page count');
assert(saas.preview_url.includes('northline-saas'), 'saas preview');

const htmlTpl = canvasFromTemplateCode('<!DOCTYPE html><html><body><h1>Hi</h1></body></html>');
assert(htmlTpl.morePendingTemplateHtml, 'html template deferred to client');

const jsonBundle = canvasFromTemplateCode(saas.code);
assert(jsonBundle.moreTemplate === 2, 'json bundle passthrough');

const dupOg = '<!DOCTYPE html><html><head><title>T</title><meta name="description" content="Old"><meta property="og:title" content="Old OG"><meta name="twitter:title" content="Old TW"></head><body></body></html>';
const dupOut = injectMarketingHtml(dupOg, 'landing');
assert((dupOut.match(/name="description"/g) || []).length === 1, 'strip duplicate description');
assert((dupOut.match(/property="og:title"/g) || []).length === 1, 'strip duplicate og:title');
assert(dupOut.includes(MARKETING_PAGES.landing.title), 'registry title in og');

assert(MARKETING_PAGES.verify, 'verify page registered');
assert(MARKETING_PAGES.billing && MARKETING_PAGES.billing.noindex, 'billing noindex');
assert(MARKETING_PAGES['checkout-success'], 'checkout-success registered');
assert(MARKETING_PAGES.team && MARKETING_PAGES.team.noindex, 'team registered noindex');
assert(MARKETING_PAGES.settings && MARKETING_PAGES.settings.noindex, 'settings registered noindex');
console.log('test-marketing-pages: ok');
