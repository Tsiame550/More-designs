#!/usr/bin/env node
'use strict';

/**
 * Smoke tests for Megstudio document model and server export helpers.
 * Run: node scripts/test-megstudio.js
 */

const path = require('path');
const fs = require('fs');

const dataPath = path.join(__dirname, '../js/megstudio-data.js');
const magazinePath = path.join(__dirname, '../js/megstudio-magazine.js');
const printPath = path.join(__dirname, '../js/megstudio-print.js');
const printshopPath = path.join(__dirname, '../js/megstudio-printshop.js');
const publishPath = path.join(__dirname, '../js/megstudio-publish.js');
const brandPath = path.join(__dirname, '../js/megstudio-brand.js');
const newspaperPath = path.join(__dirname, '../js/megstudio-newspaper.js');
const draftPath = path.join(__dirname, '../js/megstudio-draft.js');
const distributePath = path.join(__dirname, '../js/megstudio-distribute.js');
const productionPath = path.join(__dirname, '../js/megstudio-production.js');
const opsPath = path.join(__dirname, '../js/megstudio-ops.js');
const ecosystemPath = path.join(__dirname, '../js/megstudio-ecosystem.js');
const datavizPath = path.join(__dirname, '../js/megstudio-dataviz.js');
const editorialPath = path.join(__dirname, '../js/megstudio-editorial.js');
const workflowPath = path.join(__dirname, '../js/megstudio-workflow.js');
const exportPath = path.join(__dirname, '../src/lib/megstudioExport.js');

function loadScript(filePath, globalName) {
  const src = fs.readFileSync(filePath, 'utf8');
  const wrapped = src.replace(/}\)\(typeof window[^)]+\);?\s*$/, '})(globalThis);');
  globalThis[globalName] = undefined;
  eval(wrapped);
  return globalThis[globalName];
}

let passed = 0;
let failed = 0;

function ok(label, cond) {
  if (cond) { passed++; console.log('  OK  ' + label); }
  else { failed++; console.error(' FAIL ' + label); }
}

console.log('Megstudio smoke tests\n');

const MegstudioData = loadScript(dataPath, 'MegstudioData');
ok('MegstudioData loads', !!MegstudioData);
ok('TEMPLATES exist', MegstudioData.TEMPLATES.length >= 5);
const auraDoc = MegstudioData.createDocument('aura-cover');
const auraPage = auraDoc.pages[0];
const auraMast = auraPage.blocks.find(function (b) { return b.templateSlot === 'cover-masthead'; });
const auraPortrait = auraPage.blocks.find(function (b) { return b.templateSlot === 'cover-subject'; });
const auraQuote = auraPage.blocks.find(function (b) { return b.templateSlot === 'cover-quote'; });
ok('aura cover is a crimson field', auraPage.background === '#B11226' && auraPage.coverRecipe === 'cutout');
ok('aura masthead sits behind the portrait', auraMast && auraPortrait && auraMast.text === 'AURA' && auraMast.zIndex < auraPortrait.zIndex);
ok('aura quote stays in front of the portrait', auraQuote && auraQuote.zIndex > auraPortrait.zIndex);
const wordDoc = MegstudioData.createDocument('wordmark-cover');
const wordPage = wordDoc.pages[0];
const wordMast = wordPage.blocks.find(function (b) { return b.templateSlot === 'cover-masthead'; });
const wordPortrait = wordPage.blocks.find(function (b) { return b.templateSlot === 'cover-subject'; });
ok('wordmark cover is a rust field', wordPage.background === '#8B3A32' && wordMast && wordMast.text === 'UNCLE WAFFLES');
ok('wordmark sits behind the close-up', wordMast && wordPortrait && wordMast.zIndex < wordPortrait.zIndex && wordPortrait.fill === 'transparent');

const doc = MegstudioData.createDocument('daily');
ok('createDocument daily', doc.product === 'megstudio' && doc.format === 'news');

const fromTpl = MegstudioData.createDocumentFromTemplate({
  pages: [{ name: 'Cover', preset: 'cover' }],
  images: { 'cover-hero': { src: 'https://example.com/hero.jpg', credit: 'Jane Doe' } },
  text: { 'cover-title': { text: 'Custom cover' } },
});
const coverImg = fromTpl.pages[0].blocks.find(function (b) { return b.templateSlot === 'cover-hero'; });
const coverTitle = fromTpl.pages[0].blocks.find(function (b) { return b.templateSlot === 'cover-title'; });
ok('createDocumentFromTemplate image slot', coverImg && coverImg.src === 'https://example.com/hero.jpg');
ok('createDocumentFromTemplate text slot', coverTitle && coverTitle.text === 'Custom cover');
const slots = MegstudioData.enumerateTemplateSlots([{ name: 'Cover', preset: 'cover' }]);
ok('enumerateTemplateSlots images', slots.images.some(function (s) { return s.slot === 'cover-hero'; }));
ok('masters initialized', doc.masters && doc.masters.length >= 1);
ok('textStyles initialized', doc.textStyles && doc.textStyles.length >= 5);
ok('spread roles assigned', doc.pages[0].spreadRole === 'single' && doc.pages[1].spreadRole === 'left');
ok('spreadRoleLabel left', MegstudioData.spreadRoleLabel('left') === 'Left');
const folioUsers = MegstudioData.pagesUsingMaster(doc, doc.masters[0].id);
ok('pagesUsingMaster returns array', Array.isArray(folioUsers));
doc.pages[1].masterId = doc.masters[0].id;
ok('pagesUsingMaster counts applied', MegstudioData.pagesUsingMaster(doc, doc.masters[0].id).length >= 1);
const spreadNav = MegstudioData.formatSpreadNavLabel(doc, doc.pages[1].id, true);
ok('formatSpreadNavLabel facing', /Spread/.test(spreadNav) || /single|Page/.test(spreadNav));
const singleNav = MegstudioData.formatSpreadNavLabel(doc, doc.pages[0].id, true);
ok('formatSpreadNavLabel cover single', /single|Page 1/.test(singleNav));
const pair = MegstudioData.getSpreadPair(doc, doc.pages[1].id);
ok('getSpreadPair left includes right', pair.length === 2 && pair[0].id === doc.pages[1].id);

const blank = MegstudioData.createDocument('blank');
ok('needsOnboarding blank doc', MegstudioData.needsOnboarding(blank));
blank.onboardingComplete = true;
ok('needsOnboarding complete doc', !MegstudioData.needsOnboarding(blank));

const feature = MegstudioData.createDocument('feature');
MegstudioData.applyTemplateToDocument(feature, 'feature');
loadScript(magazinePath, 'MegstudioMagazine');
MegstudioData.finalizeNewDocument(feature, {
  publication: 'THE TEST MAG',
  coverLine: 'Test Cover',
  generateCover: true,
  generateToc: true,
  folios: true,
});
ok('finalizeNewDocument marks complete', feature.onboardingComplete === true);
ok('finalizeNewDocument sets publication', feature.mastheadText === 'THE TEST MAG');
const hasFolio = feature.pages.some(function (p) {
  return (p.blocks || []).some(function (b) { return b.type === 'folio'; });
});
ok('finalizeNewDocument adds folios', hasFolio);

MegstudioData.applyTocToDocument(doc);
const tocDoc = MegstudioData.createDocument('newsletter');
MegstudioData.applyTocToDocument(tocDoc);
const tocBlock = tocDoc.pages.find(function (p) {
  return (p.blocks || []).some(function (b) { return MegstudioData.isTocBlock(b); });
});
ok('TOC generation', !!tocBlock);

const story = MegstudioData.parseStoryPaste('Big Headline\nA deck line here.\nBy Jane Doe\n\nBody paragraph one.\n\nBody two.');
ok('story import parts', story.length >= 3 && story[0].type === 'headline');

const { buildDocumentHtml, buildPrintDocumentHtml, buildEpubChapterHtml, buildReaderDocumentHtml, buildImposedPrintDocumentHtml, buildPrintMetadataHead, twoUpPairs, bookletPairs, imposedSheetSize, collectUsedFontFamilies, issueArchiveKey, buildRssFeed, checkReaderAccess, buildStaticSiteFiles } = require(exportPath);
const html = buildDocumentHtml(doc, 'Test Issue');
ok('buildDocumentHtml', html.indexOf('meg-page') >= 0);
ok('buildEpubChapterHtml', buildEpubChapterHtml(doc.pages[0], doc, 0).indexOf('<h1') >= 0);

const tableDoc = MegstudioData.createDocument('blank');
const tbl = MegstudioData.createBlock('table', { x: 40, y: 40, width: 280, height: 96 });
tableDoc.pages[0].blocks.push(tbl);
MegstudioData.normalizeDocument(tableDoc);
ok('table block normalizes', Array.isArray(tableDoc.pages[0].blocks[0].tableData));

loadScript(printPath, 'MegstudioPrint');
loadScript(printshopPath, 'MegstudioPrintshop');
const tableHtml = MegstudioPrint.renderTableHtml(tbl);
ok('renderTableHtml', tableHtml.indexOf('<table') >= 0 && tableHtml.indexOf('Header A') >= 0);

loadScript(datavizPath, 'MegstudioDataviz');
ok('parseCsv rows', MegstudioDataviz.parseCsv('A,B\n1,2').length === 2);
ok('parseCsv cells', MegstudioDataviz.parseCsv('North,42,8%')[0].length === 3);

const chart = MegstudioData.createBlock('chart', { chartType: 'bar', chartLabels: ['A', 'B'], chartValues: [10, 20] });
const chartHtml = MegstudioDataviz.renderChartHtml(chart);
ok('renderChartHtml', chartHtml.indexOf('<svg') >= 0 && chartHtml.indexOf('<rect') >= 0);

const chartDoc = MegstudioData.createDocument('blank');
chartDoc.pages[0].blocks.push(chart);
const chartExportHtml = buildDocumentHtml(chartDoc, 'Chart');
ok('export chart block', chartExportHtml.indexOf('<svg') >= 0);

const epubTable = buildEpubChapterHtml(tableDoc.pages[0], tableDoc, 0);
ok('epub table block', epubTable.indexOf('<table') >= 0 && epubTable.indexOf('Header A') >= 0);
const epubChart = buildEpubChapterHtml(chartDoc.pages[0], chartDoc, 0);
ok('epub chart block', epubChart.indexOf('chart-figure') >= 0 || epubChart.indexOf('<table') >= 0);

ok('dataviz tools', MegstudioDataviz.datavizTools().length >= 4);

loadScript(editorialPath, 'MegstudioEditorial');
const statsPage = MegstudioData.createPage('Article', null, 'letter');
statsPage.blocks.push(
  MegstudioData.createBlock('body', { text: 'One two three four five six seven eight nine ten.' }),
  MegstudioData.createBlock('credit', { articleStats: true, text: 'placeholder' })
);
const ps = MegstudioData.pageStats(statsPage);
ok('pageStats words', ps.words === 10);
ok('parseHeadlineDeck', MegstudioEditorial.parseHeadlineDeck('Big Story\nA compelling deck line.').headline === 'Big Story');
MegstudioEditorial.syncArticleStatsBadges({ pages: [statsPage] });
ok('stats badge sync', statsPage.blocks[1].text.indexOf('10 words') >= 0);
const statsExport = buildDocumentHtml({ pages: [statsPage] }, 'Stats');
ok('export article stats', statsExport.indexOf('10 words') >= 0);
const statsEpub = buildEpubChapterHtml(statsPage, { pages: [statsPage] }, 0);
ok('epub article stats', statsEpub.indexOf('read-stats') >= 0 || statsEpub.indexOf('10 words') >= 0);
ok('editorial tools', MegstudioEditorial.editorialTools().length >= 5);

loadScript(workflowPath, 'MegstudioWorkflow');
const wfDoc = MegstudioData.createDocument('blank');
MegstudioWorkflow.normalizeWorkflowDoc(wfDoc);
ok('page approval default', wfDoc.pages[0].approvalStatus === 'draft');
const cmt = MegstudioWorkflow.addComment(wfDoc, wfDoc.pages[0].id, 40, 40, 'Fix headline');
MegstudioWorkflow.addReply(wfDoc, cmt.id, 'On it');
ok('comment thread', wfDoc.comments.length === 2);
ok('cycle approval', MegstudioWorkflow.cycleApproval(wfDoc.pages[0]) === 'proof');
const snapA = { id: 'a', label: 'A', at: '', data: wfDoc };
const snapB = { id: 'b', label: 'B', at: '', data: JSON.parse(JSON.stringify(wfDoc)) };
snapB.data.pages[0].blocks.push(MegstudioData.createBlock('body', { text: 'More words here.' }));
const cmp = MegstudioWorkflow.compareSnapshots(snapA, snapB);
ok('compare snapshots word delta', cmp.wordDelta > 0);
ok('shouldDeferRemote dirty', MegstudioWorkflow.shouldDeferRemote(wfDoc, snapB.data, true));
ok('workflow tools', MegstudioWorkflow.workflowTools().length >= 5);

const printHtml = buildPrintDocumentHtml(doc, 'Print Test');
ok('buildPrintDocumentHtml', printHtml.indexOf('meg-print-sheet') >= 0 && (printHtml.indexOf('stroke') >= 0 || printHtml.indexOf('meg-crop') >= 0));

const snapDoc = MegstudioData.createDocument('feature');
snapDoc.mastheadText = 'Original';
MegstudioPrint.saveSnapshot(snapDoc, 'Before edit');
ok('saveSnapshot', snapDoc.snapshots && snapDoc.snapshots.length === 1);
snapDoc.mastheadText = 'Changed';
MegstudioPrint.restoreSnapshot(snapDoc, snapDoc.snapshots[0].id);
ok('restoreSnapshot', snapDoc.mastheadText === 'Original');

const printPf = MegstudioPrint.runPrintPreflight(MegstudioData.createDocument('blank'));
ok('runPrintPreflight', printPf.issues && typeof printPf.ink.darkPct === 'number');

ok('printshop tools', MegstudioPrintshop.printshopTools().length >= 5);
ok('twoUpPairs', twoUpPairs(5).length === 3);
ok('bookletPairs', bookletPairs(8).length === 4);
const imposedHtml = buildImposedPrintDocumentHtml(doc, 'Imposed', '', { impose: '2up', bleed: 9 });
ok('buildImposedPrintDocumentHtml', imposedHtml.indexOf('meg-imposed-sheet') >= 0);
ok('pdfx metadata', buildPrintMetadataHead('pdfx1a', 'Issue').indexOf('PDF/X') >= 0);
const imposedSize = imposedSheetSize(doc, '2up', 9);
ok('imposedSheetSize width', imposedSize.width > (doc.pages[0].width || 816));

const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
const dpiDoc = MegstudioData.createDocument('blank');
dpiDoc.pages[0].blocks.push(MegstudioData.createBlock('image', { src: tinyPng, width: 400, height: 300, x: 40, y: 40 }));
const dpiIssues = MegstudioPrintshop.checkImageResolution(dpiDoc);
ok('dpi warns upscaled image', dpiIssues.some(function (i) { return i.level === 'warn' || i.level === 'error'; }));

const subsetDoc = MegstudioData.createDocument('blank');
subsetDoc.customFonts = [
  { label: 'CustomA', dataUrl: 'data:font/woff2;base64,AA==' },
  { label: 'UnusedB', dataUrl: 'data:font/woff2;base64,BB==' },
];
subsetDoc.pages[0].blocks.push(MegstudioData.createBlock('body', { fontFamily: 'CustomA, sans-serif', text: 'Hi' }));
const subsetCss = MegstudioPrintshop.subsetFontFaceCss(subsetDoc, true);
ok('font subsetting', subsetCss.indexOf('CustomA') >= 0 && subsetCss.indexOf('UnusedB') < 0);
ok('collectUsedFontFamilies', collectUsedFontFamilies(subsetDoc).CustomA === true);

const spotDoc = MegstudioData.createDocument('blank');
spotDoc.pages[0].blocks.push(MegstudioData.createBlock('headline', { spotColor: 'p185', text: 'Spot headline' }));
MegstudioPrintshop.assignSpotColorToSelection(spotDoc, spotDoc.pages[0].blocks[0].id, 'p286');
ok('spot color assign', spotDoc.pages[0].blocks[0].spotColor === 'p286');
const spotExport = buildDocumentHtml(spotDoc, 'Spot');
ok('export spot metadata', spotExport.indexOf('data-spot-color') >= 0);

loadScript(publishPath, 'MegstudioPublish');
loadScript(brandPath, 'MegstudioBrand');
loadScript(newspaperPath, 'MegstudioNewspaper');

const readerHtml = buildReaderDocumentHtml(doc, 'Reader Test', '');
ok('buildReaderDocumentHtml', readerHtml.indexOf('meg-reader-header') >= 0 && readerHtml.indexOf('meg-reader-toc') >= 0);
const siteFiles = buildStaticSiteFiles(doc, 'Site Test', 'http://localhost:3001');
ok('buildStaticSiteFiles index', siteFiles['index.html'] && siteFiles['index.html'].indexOf('meg-reader-header') >= 0);
ok('buildStaticSiteFiles feed', siteFiles['feed.xml'] && siteFiles['feed.xml'].indexOf('<rss') >= 0);
const siteZipMod = require(path.join(__dirname, '../src/routes/megstudio-export.js'));
const siteZip = siteZipMod.buildStaticSiteZip(doc, 'Site Test', 'http://localhost:3001');
ok('buildStaticSiteZip buffer', siteZip && siteZip.buffer && siteZip.buffer.length > 100 && /\.zip$/i.test(siteZip.filename));
ok('issueArchiveKey', issueArchiveKey(doc).indexOf('Uncategorized') < 0 || doc.mastheadText);

doc.issue = { volume: '2', number: '4', date: 'June 2026', publication: 'THE TEST MAG' };
doc.mastheadText = 'THE TEST MAG';
ok('issueArchiveKey labeled', issueArchiveKey(doc).indexOf('Vol') >= 0);
ok('publish tools', MegstudioPublish.publishTools().length >= 4);
ok('publish checklist', Array.isArray(MegstudioPublish.publishChecklist(doc)));
ok('reader url transform', MegstudioPublish.readerUrlFromShare('http://localhost:3001/shared.html?token=abc').indexOf('readly/read') >= 0);

loadScript(distributePath, 'MegstudioDistribute');
MegstudioDistribute.normalizeDistributionDoc(doc);
doc.distribution.access = 'subscribers';
doc.distribution.accessCode = 'TEST99';
ok('distribution normalize', doc.distribution.access === 'subscribers');
const rss = buildRssFeed(doc, { readerUrl: 'http://localhost/reader.html?token=x' });
ok('buildRssFeed', rss.indexOf('<rss') >= 0 && rss.indexOf('<item>') >= 0);
ok('reader access check', checkReaderAccess(doc, { query: { code: 'TEST99' } }) === true);
ok('reader access deny', checkReaderAccess(doc, { query: {} }) === false);
ok('newsletter html', MegstudioDistribute.buildNewsletterHtml(doc, 'http://r').indexOf('Read the full edition') >= 0);
ok('distribute tools', MegstudioDistribute.distributeTools().length >= 5);

loadScript(productionPath, 'MegstudioProduction');
const fixDoc = MegstudioData.createDocument('feature');
const fixes = MegstudioProduction.autoFixPreflight(fixDoc);
ok('production autofix', fixes.length >= 1);
ok('icc profiles', MegstudioProduction.ICC_PROFILES.length >= 4);
ok('production tools', MegstudioProduction.productionTools().length >= 3);

loadScript(opsPath, 'MegstudioOps');
const rssItems = MegstudioOps.parseRssItems('<rss><channel><item><title>Wire A</title></item></channel></rss>');
ok('parse wire rss', rssItems.length === 1 && rssItems[0].title === 'Wire A');
const opsDoc = MegstudioData.createDocument('daily');
if (global.MegstudioNewspaper) MegstudioNewspaper.createAdBookingGrid(opsDoc.pages[0], 1, 2);
MegstudioOps.syncAdBookings(opsDoc);
ok('ad booking sync', opsDoc.ops.adBookings.length >= 2);
MegstudioOps.setEditionSlot(opsDoc, 'morning');
ok('edition slot', opsDoc.ops.edition.slot === 'morning');
ok('ops tools', MegstudioOps.opsTools().length >= 4);

loadScript(ecosystemPath, 'MegstudioEcosystem');
ok('marketplace templates', MegstudioEcosystem.MARKETPLACE_TEMPLATES.length >= 5);
const ecoDoc = MegstudioData.createDocument('blank');
MegstudioEcosystem.applyMarketplaceTemplate(ecoDoc, 'newsletter');
ok('apply marketplace', ecoDoc.ecosystem.marketplaceId === 'newsletter');
ok('ecosystem tools', MegstudioEcosystem.ecosystemTools().length >= 5);

ok('brand kits', MegstudioBrand.allBrandKits().length >= 3);
const brandDoc = MegstudioData.createDocument('feature');
MegstudioBrand.applyBrandKit(brandDoc, MegstudioBrand.DEFAULT_KITS[0]);
ok('apply brand kit', brandDoc.mastheadText === 'THE DAILY HERALD');
ok('apply stamps brandKitId', brandDoc.brandKitId === 'classic-herald');
const palette = MegstudioBrand.paletteFromDoc(brandDoc);
ok('paletteFromDoc kit source', palette.source === 'kit' && palette.colors.accent);
ok('paletteFromDoc kit fonts', palette.fonts.headline && palette.fonts.body);
const themePalette = MegstudioBrand.paletteFromDoc(MegstudioData.createDocument('blank'));
ok('paletteFromDoc theme fallback', themePalette.source === 'theme' && themePalette.colors.pageBg);
const savedKit = MegstudioBrand.kitFromDoc(brandDoc, 'Test save kit');
ok('kitFromDoc pulls theme colors', savedKit.colors && savedKit.colors.accent);
ok('brand tools', MegstudioBrand.brandTools().length >= 3);
ok('hydrateOnOpen exported', typeof MegstudioBrand.hydrateOnOpen === 'function');
ok('applyWorkspaceDefaultIfNeeded exported', typeof MegstudioBrand.applyWorkspaceDefaultIfNeeded === 'function');

const hydrateDoc = MegstudioData.createDocument('blank');
hydrateDoc.brandKitId = 'classic-herald';
MegstudioBrand.normalizeBrandDoc(hydrateDoc);
ok('normalizeBrandDoc syncs brandKit.id', hydrateDoc.brandKit.id === 'classic-herald');

const newsDoc = MegstudioData.createDocument('daily');
MegstudioNewspaper.addClassifiedsPage(newsDoc);
ok('classifieds page', newsDoc.pages.some(function (p) { return (p.name || '').toLowerCase().indexOf('classified') >= 0; }));
const newsPage = newsDoc.pages[0];
MegstudioNewspaper.insertObituary(newsPage, { name: 'Test Name' });
ok('obituary blocks', newsPage.blocks.some(function (b) { return b.obituary; }));
MegstudioNewspaper.createAdBookingGrid(newsPage, 1, 2);
ok('ad grid slots', newsPage.blocks.filter(function (b) { return b.adSlot; }).length >= 2);
ok('newspaper tools', MegstudioNewspaper.newspaperTools().length >= 5);

globalThis.localStorage = {
  _data: {},
  setItem: function (k, v) { this._data[k] = v; },
  getItem: function (k) { return this._data[k] || null; },
  removeItem: function (k) { delete this._data[k]; },
};
loadScript(draftPath, 'MegstudioDraft');
MegstudioDraft.cacheDraft('test-file', doc, 'Draft Test');
ok('draft cache', !!MegstudioDraft.loadCachedDraft('test-file'));
MegstudioDraft.clearCachedDraft('test-file');
ok('draft clear', !MegstudioDraft.loadCachedDraft('test-file'));

const editionsLib = require('../src/lib/editions');

if (globalThis.MegstudioMagazine) {
  const merged = MegstudioMagazine.runPreflight(MegstudioData.createDocument('feature'));
  ok('magazine preflight merges print', Array.isArray(merged));
}

const jumpDoc = MegstudioData.createDocument('blank');
jumpDoc.pages[0].blocks.push(MegstudioData.createBlock('credit', {
  x: 56, y: 40, width: 200, height: 20, text: 'Continued on page 2', jumpMarker: 'jump-test',
}));
const jumpHtml = buildDocumentHtml(jumpDoc, 'Jump');
ok('export jump marker styling', jumpHtml.indexOf('font-style:italic') >= 0);

const megExport = require('../src/routes/megstudio-export');
const { buffer, filename } = megExport.buildEpubZip(doc, 'Test', 'http://localhost:3001');
ok('buildEpubZip', buffer && buffer.length > 500 && filename.endsWith('.epub'));

if (globalThis.MegstudioMagazine) {
  const pfDoc = MegstudioData.createDocument('feature');
  const issues = MegstudioMagazine.runPreflight(pfDoc);
  ok('preflight runs', Array.isArray(issues));
}

const tableExportHtml = buildDocumentHtml(tableDoc, 'Table');
ok('export table block', tableExportHtml.indexOf('<table') >= 0);

(async function finishAsyncTests() {
  const softOk = await MegstudioBrand.hydrateOnOpen(hydrateDoc);
  ok('hydrateOnOpen soft applies', softOk === true);
  ok('hydrate sets brandKit label', hydrateDoc.brandKit.label === 'Classic Herald');
  ok('hydrate sets brandPalette', !!(hydrateDoc.brandPalette && hydrateDoc.brandPalette.colors));
  const softPalette = MegstudioBrand.paletteFromDoc(hydrateDoc);
  ok('palette uses brandPalette after hydrate', softPalette.source === 'kit' && softPalette.label === 'Classic Herald');

  ok('slugify publication', editionsLib.slugify('The Daily News') === 'the-daily-news');
  ok('edition access public', await editionsLib.checkEditionAccess({ access_tier: 'public' }, { query: {} }));
  ok('edition access code', await editionsLib.checkEditionAccess(
    { access_tier: 'subscribers', access_code_hash: editionsLib.hashAccessCode('SECRET') },
    { query: { code: 'SECRET' } }
  ));
  ok('edition access deny', !(await editionsLib.checkEditionAccess(
    { access_tier: 'subscribers', access_code_hash: editionsLib.hashAccessCode('SECRET') },
    { query: { code: 'WRONG' } }
  )));
  ok('subscriber code match', await editionsLib.checkEditionAccess(
    { access_tier: 'subscribers', publication_slug: 'daily' },
    { query: { code: 'SUB1' } },
    { subscriberCodes: [{ publication_slug: 'daily', code_hash: editionsLib.hashAccessCode('SUB1'), revoked: 0 }] }
  ));

  // Mode-filtered menubar
  const workspacePath = path.join(__dirname, '../js/megstudio-workspace.js');
  const menubarPath = path.join(__dirname, '../js/megstudio-menubar.js');
  loadScript(workspacePath, 'MegstudioWorkspace');
  loadScript(menubarPath, 'MegstudioMenubar');
  const magGroups = MegstudioMenubar.filterGroups({ publicationMode: 'magazine' });
  const newsGroups = MegstudioMenubar.filterGroups({ publicationMode: 'newspaper' });
  const letterGroups = MegstudioMenubar.filterGroups({ publicationMode: 'newsletter' });
  function groupCats(groups) {
    const cats = [];
    groups.forEach(function (g) {
      g.sections.forEach(function (s) { cats.push(s.category); });
    });
    return cats;
  }
  const magCats = groupCats(magGroups);
  const newsCats = groupCats(newsGroups);
  const letterCats = groupCats(letterGroups);
  ok('magazine menubar has Magazine, hides Newspaper', magCats.indexOf('Magazine') >= 0 && magCats.indexOf('Newspaper') < 0);
  ok('newspaper menubar has Newspaper, hides Magazine', newsCats.indexOf('Newspaper') >= 0 && newsCats.indexOf('Magazine') < 0);
  ok('newsletter menubar hides Print + Newspaper', letterCats.indexOf('Print') < 0 && letterCats.indexOf('Newspaper') < 0);
  ok('newsletter menubar keeps Publish', letterCats.indexOf('Publish') >= 0);
  const magLayout = magGroups.find(function (g) { return g.id === 'design'; })
    .sections.find(function (s) { return s.category === 'Layout'; });
  ok('menubar layout section is thinned to primaries', magLayout && magLayout.items.length <= 4);

  loadScript(path.join(__dirname, '../js/megstudio-inspect.js'), 'MegstudioInspect');
  const parsed = MegstudioInspect.parseChoicePrompt('Font (enter number):\n1. Geist\n2. Fraunces');
  ok('inspect parseChoicePrompt', parsed && parsed.choices.length === 2 && parsed.choices[0].label === 'Geist');

  const coverDoc = MegstudioData.createDocument('blank');
  coverDoc.mastheadText = 'ESSENCE';
  coverDoc.issue.date = 'November';
  coverDoc.issue.coverLine = '2025 Top Fashion Trends';
  MegstudioMagazine.generateCover(coverDoc, { style: 'photo', title: '2025 Top Fashion Trends' });
  const photoPage = coverDoc.pages[0];
  const photoMast = photoPage.blocks.find(function (b) { return b.templateSlot === 'cover-masthead'; });
  const photoHero = photoPage.blocks.find(function (b) { return b.templateSlot === 'cover-hero'; });
  ok('photo cover masthead sits on the picture', photoMast && photoHero && photoMast.zIndex > photoHero.zIndex);
  ok('photo cover masthead is a didot', photoMast && photoMast.fontFamily.indexOf('Bodoni') >= 0);
  ok('photo cover masthead has a halo', photoMast && photoMast.textShadowBlur > 0);
  ok('photo cover picture is full bleed', photoHero && photoHero.x === 0 && photoHero.y === 0 && photoHero.width === photoPage.width && photoHero.height === photoPage.height);
  const photoHtml = buildDocumentHtml(coverDoc, 'Cover');
  ok('export html loads display faces', photoHtml.indexOf('Bebas+Neue') >= 0 && photoHtml.indexOf('Bodoni+Moda') >= 0);
  ok('export html keeps the halo', photoHtml.indexOf('text-shadow:') >= 0);
  const photoBarcode = photoPage.blocks.find(function (b) { return b.templateSlot === 'cover-barcode'; });
  const photoDeck = photoPage.blocks.find(function (b) { return b.templateSlot === 'cover-dek'; });
  const bleed = coverDoc.bleedSize || 9;
  ok('photo cover barcode sits inside the trim', photoBarcode &&
    photoBarcode.x >= bleed && photoBarcode.y >= bleed &&
    photoBarcode.x + photoBarcode.width <= photoPage.width - bleed &&
    photoBarcode.y + photoBarcode.height <= photoPage.height - bleed);
  ok('photo cover deck darkens only its own line', photoDeck && photoDeck.textScrim === 'dark');
  ok('export html keeps the barcode and the scrim', photoHtml.indexOf('9771234567898') >= 0 && photoHtml.indexOf('linear-gradient') >= 0);
  const MoreEan = require(path.join(__dirname, '../js/ean13.js'));
  ok('ean-13 check digit', MoreEan.normalize('977123456789') === '9771234567898');
  ok('ean-13 quiet zone keeps bars off the edge', MoreEan.renderSvg('977123456789').indexOf('x="9"') >= 0);
  photoHero.src = 'data:image/png;base64,abc';
  MegstudioMagazine.generateCover(coverDoc, { style: 'classic', title: 'Kept' });
  const kept = coverDoc.pages[0].blocks.find(function (b) { return b.templateSlot === 'cover-hero'; });
  ok('photo cover keeps the placed picture', kept && kept.src === 'data:image/png;base64,abc');

  MegstudioMagazine.generateCover(coverDoc, { style: 'cutout', title: 'WE CAN CHANGE OUR REALITY' });
  const cutPage = coverDoc.pages[0];
  const cutMast = cutPage.blocks.find(function (b) { return b.templateSlot === 'cover-masthead'; });
  const cutSubject = cutPage.blocks.find(function (b) { return b.templateSlot === 'cover-subject'; });
  const cutLine = cutPage.blocks.find(function (b) { return b.templateSlot === 'cover-headline'; });
  ok('cutout masthead is condensed', cutMast && cutMast.fontFamily.indexOf('Bebas') >= 0);
  ok('cutout subject covers the masthead', cutSubject && cutMast && cutSubject.zIndex > cutMast.zIndex);
  loadScript(path.join(__dirname, '../js/megstudio-images.js'), 'MegstudioImages');
  const behindPage = {
    width: 816, height: 1056, background: '#ffffff', coverRecipe: 'cutout',
    blocks: [
      MegstudioData.createBlock('masthead', { x: 0, y: 8, width: 816, height: 180, text: 'AURA', zIndex: 8 }),
      MegstudioData.createBlock('kicker', { x: 28, y: 480, width: 120, height: 60, text: 'In an era', zIndex: 8 }),
      MegstudioData.createBlock('credit', { x: 40, y: 1020, width: 200, height: 16, text: 'off the photo', zIndex: 4 }),
      MegstudioData.createBlock('image', { x: 0, y: 70, width: 816, height: 900, src: 'portrait.png', fill: '#111111', zIndex: 3 }),
    ],
  };
  const behindImage = behindPage.blocks[3];
  const behind = MegstudioImages.orderTypeBehind(behindPage, behindImage);
  ok('type behind keeps the title', behind.texts.length === 1 && behind.texts[0].type === 'masthead');
  ok('masthead sits behind the portrait', behindPage.blocks[0].zIndex < behindImage.zIndex);
  ok('cover line stays in front of the portrait', behindPage.blocks[1].zIndex > behindImage.zIndex);
  ok('portrait frame is clear so the title shows around the subject', behindImage.fill === 'transparent' && behindImage.smartFill === false);
  ok('a line that misses the photo stays put', behindPage.blocks[2].zIndex === 4);
  ok('send behind finds the portrait under the masthead', MegstudioImages.frontImageUnder(behindPage, behindPage.blocks[0]) === behindImage);
  ok('cutout subject is transparent', cutSubject && cutSubject.fill === 'transparent' && cutSubject.objectFit === 'contain');
  ok('cutout cover line is in front of the subject', cutLine && cutLine.zIndex > cutSubject.zIndex);
  ok('cutout keeps the placed picture on the subject', cutSubject && cutSubject.src === 'data:image/png;base64,abc');
  const cutRail = cutPage.blocks.find(function (b) { return b.templateSlot === 'cover-kicker'; });
  const cutRight = cutPage.blocks.find(function (b) { return b.templateSlot === 'cover-rail-right'; });
  const cutPrice = cutPage.blocks.find(function (b) { return b.templateSlot === 'cover-price'; });
  const cutBarcode = cutPage.blocks.find(function (b) { return b.templateSlot === 'cover-barcode'; });
  ok('cover rails are tracked small caps', cutRail && cutRight && cutRail.textStyleId === 'ts-cover-rail' && cutRail.openTypeFeatures === 'smcp' && cutRail.letterSpacing > 0 && cutRight.align === 'right');
  ok('cover quote and price are styles', cutLine && cutLine.textStyleId === 'ts-cover-quote' && cutPrice && cutPrice.textStyleId === 'ts-cover-price');
  ok('cutout barcode sits inside the trim', cutBarcode && cutBarcode.x + cutBarcode.width <= cutPage.width - (coverDoc.bleedSize || 9));
  ok('bold cover style is the cutout recipe', (function () {
    MegstudioMagazine.generateCover(coverDoc, { style: 'bold', title: 'Bold' });
    return coverDoc.pages[0].coverRecipe === 'cutout';
  })());

  loadScript(path.join(__dirname, '../js/megstudio-typography.js'), 'MegstudioTypography');
  const haloCss = MegstudioTypography.typographyCss({
    type: 'masthead', fontSize: 96, textShadowBlur: 18, textShadowColor: '#ffffff', textStrokeWidth: 1, textStrokeColor: '#ffffff',
  }, null);
  ok('type halo and stroke reach css', haloCss.indexOf('text-shadow:') >= 0 && haloCss.indexOf('-webkit-text-stroke:') >= 0);

  const ImageOps = require(path.join(__dirname, '../js/image-ops.js'));
  const mw = 40;
  const mh = 40;
  const pixels = new Uint8ClampedArray(mw * mh * 4);
  for (let y = 0; y < mh; y++) {
    for (let x = 0; x < mw; x++) {
      const i = (y * mw + x) * 4;
      const inSubject = x >= 12 && x < 28 && y >= 12 && y < 28;
      const inIsland = x >= 18 && x < 22 && y >= 18 && y < 22;
      if (inIsland) {
        pixels[i] = 0; pixels[i + 1] = 180; pixels[i + 2] = 0; pixels[i + 3] = 255;
      } else if (inSubject) {
        pixels[i] = 200; pixels[i + 1] = 20; pixels[i + 2] = 20; pixels[i + 3] = 255;
      } else {
        pixels[i] = 0; pixels[i + 1] = 180; pixels[i + 2] = 0; pixels[i + 3] = 255;
      }
    }
  }
  ImageOps.keyImageData({ width: mw, height: mh, data: pixels }, 36, 3);
  function alphaAt(x, y) { return pixels[(y * mw + x) * 4 + 3]; }
  ok('cutout clears the backdrop at the edge', alphaAt(0, 0) === 0);
  ok('cutout keeps the subject', alphaAt(16, 20) === 255);
  ok('cutout keeps backdrop-colored pixels inside the subject', alphaAt(20, 20) === 255);

  const mattePx = new Uint8ClampedArray(20 * 20 * 4);
  for (let i = 0; i < mattePx.length; i += 4) {
    mattePx[i] = 200; mattePx[i + 1] = 30; mattePx[i + 2] = 30; mattePx[i + 3] = 255;
  }
  const matteData = { width: 20, height: 20, data: mattePx };
  ImageOps.paintMatteImageData(matteData, [{ mode: 'erase', r: 3, x: 10, y: 10 }]);
  ok('edge brush erases the stroke and leaves the corner', mattePx[(10 * 20 + 10) * 4 + 3] < 20 && mattePx[3] === 255);
  mattePx[(10 * 20 + 10) * 4 + 3] = 0;
  ImageOps.paintMatteImageData(matteData, [{ mode: 'restore', r: 2, x: 10, y: 10 }]);
  ok('edge brush restores alpha and does not re-key the corner', mattePx[(10 * 20 + 10) * 4 + 3] > 200 && mattePx[3] === 255);

  const proofDoc = MegstudioData.createDocument('blank');
  proofDoc.bleedSize = 9;
  proofDoc.pages[0].margin = 56;
  proofDoc.pages[0].background = '#d0d0d0';
  proofDoc.pages[0].blocks = [
    MegstudioData.createBlock('masthead', { x: 80, y: 40, width: 640, height: 90, text: 'SHORT', color: '#111111' }),
    MegstudioData.createBlock('barcode', { x: 2, y: 980, width: 140, height: 70, barcodeValue: '977123456789' }),
    MegstudioData.createBlock('headline', { x: 48, y: 400, width: 320, height: 80, text: 'On the photo', color: '#ffffff', zIndex: 4 }),
  ];
  const proofFlags = MegstudioMagazine.coverProofIssues(proofDoc);
  ok('cover proof flags a masthead inside the margin', proofFlags.some(function (i) { return i.code === 'masthead-inset'; }));
  ok('cover proof flags a barcode in the bleed', proofFlags.some(function (i) { return i.code === 'barcode-bleed'; }));
  ok('cover proof flags white type on a light ground', proofFlags.some(function (i) { return i.code === 'cover-contrast'; }));
  const heldId = proofDoc.pages[0].blocks[2].id;
  proofDoc.pages[0].blocks[2].textScrim = 'dark';
  const heldFlags = MegstudioMagazine.coverProofIssues(proofDoc);
  ok('a dark scrim holds white type', !heldFlags.some(function (i) { return i.code === 'cover-contrast'; }));
  proofDoc.pages[0].blocks[2].textScrim = '';
  const bright = {};
  bright[heldId] = 0.62;
  ok('sampled midtone pixels fail white type', MegstudioMagazine.coverProofIssues(proofDoc, bright).some(function (i) { return i.code === 'cover-contrast'; }));
  const darkPx = {};
  darkPx[heldId] = 0.05;
  ok('sampled dark pixels hold white type', !MegstudioMagazine.coverProofIssues(proofDoc, darkPx).some(function (i) { return i.code === 'cover-contrast'; }));

  const cleanCover = MegstudioData.createDocument('blank');
  MegstudioMagazine.generateCover(cleanCover, { style: 'photo', title: 'Held' });
  const cleanFlags = MegstudioMagazine.coverProofIssues(cleanCover);
  ok('generated photo cover passes cover proof', !cleanFlags.some(function (i) {
    return i.code === 'masthead-inset' || i.code === 'barcode-bleed' || i.code === 'cover-contrast';
  }));

  const sw = 40;
  const sh = 40;
  const shadowPx = new Uint8ClampedArray(sw * sh * 4);
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const i = (y * sw + x) * 4;
      const inSubject = x >= 8 && x < 32 && y >= 6 && y < 26;
      const shade = y >= 28;
      shadowPx[i] = inSubject ? 190 : shade ? 150 : 236;
      shadowPx[i + 1] = inSubject ? 40 : shade ? 148 : 234;
      shadowPx[i + 2] = inSubject ? 50 : shade ? 146 : 232;
      shadowPx[i + 3] = 255;
    }
  }
  ImageOps.keyImageData({ width: sw, height: sh, data: shadowPx }, 36, 2);
  function shadowAlpha(x, y) { return shadowPx[(y * sw + x) * 4 + 3]; }
  ok('cutout clears a contact shadow on a light backdrop', shadowAlpha(0, 39) === 0 && shadowAlpha(20, 32) === 0);
  ok('cutout keeps the subject above the shadow', shadowAlpha(20, 16) === 255);

  const gridDoc = MegstudioData.normalizeDocument(MegstudioData.createDocument('blank'));
  const gridPage = { width: 816, height: 1056, spreadRole: 'left' };
  const spec = MegstudioData.columnEdges(gridPage, gridDoc);
  ok('column grid draws 12 columns', spec.edges.length === 24);
  ok('left page grid starts at the outside margin', spec.edges[0] === spec.marginLeft && spec.marginLeft === 48);
  ok('baseline steps by the document rhythm', spec.baselines.length > 2 && spec.baselines[1] - spec.baselines[0] === spec.baseline);
  const crossing = MegstudioData.visualSpreadBox({ x: 700, width: 300 }, 816, 18);
  ok('a spread object widens across the gutter', crossing.x === 700 && crossing.width === 318);
  const onRight = MegstudioData.visualSpreadBox({ x: 900, width: 80 }, 816, 18);
  ok('an object on the right page clears the gutter', onRight.x === 918 && onRight.width === 80);
  const wrapHtml = MegstudioTypography.wrapExclusionsHtml(
    { id: 't', type: 'body', textWrap: true, x: 0, y: 0, width: 400, height: 600, wrapMargin: 12 },
    [{ id: 'img', type: 'image', x: 40, y: 80, width: 120, height: 200, src: 'data:image/png;base64,aaa' }]
  );
  ok('text wrap follows the cutout silhouette', wrapHtml.indexOf('shape-outside:url(') >= 0 && wrapHtml.indexOf('float:left') >= 0);

  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
})().catch(function (err) {
  console.error(err);
  process.exit(1);
});
