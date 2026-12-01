'use strict';
const assert = require('node:assert/strict');
const F = require('../js/studio-features');
require('../js/studio-layers');
const page = { width: 600, height: 400, blocks: [
  { id: 'a', x: 20, y: 30, width: 80, height: 40, type: 'headline', text: 'A', fontSize: 20 },
  { id: 'b', x: 190, y: 120, width: 100, height: 50, type: 'headline', text: 'B', fontSize: 20 },
  { id: 'c', x: 440, y: 250, width: 60, height: 60, type: 'shape' },
] };
const original = F.clone(page);
assert.ok(F.distribute(page, ['a','b','c'], 'x'));
assert.equal(page.blocks[1].x - (page.blocks[0].x + page.blocks[0].width), page.blocks[2].x - (page.blocks[1].x + page.blocks[1].width));
F.align(page, ['a','b'], 'left', 'page'); assert.equal(page.blocks[0].x, 0); assert.equal(page.blocks[1].x, 0);
page.blocks[0].locked = true; F.align(page, ['a'], 'right', 'page'); assert.equal(page.blocks[0].x, 0);
const cards = [0, 120].map(x => ({ x, y: 40, width: 90, height: 90 }));
const dragged = { x: 244, y: 40, width: 90, height: 90 };
const equal = F.spacing(dragged, cards, 'x', 0, 400, 6);
assert.equal(equal.delta, -4);
assert.deepEqual(equal.gaps.map(gap => gap.stop - gap.start), [30, 30]);
const between = F.spacing({ ...dragged, x: 125 }, [cards[0], { ...cards[1], x: 240 }], 'x', 0, 400, 6);
assert.equal(between.delta, -5);
assert.deepEqual(between.gaps.map(gap => gap.stop - gap.start), [30, 30]);
assert.equal(F.spacing({ ...dragged, y: 200 }, cards, 'x', 0, 400, 6).delta, null);
assert.deepEqual(F.spacing(dragged, cards, 'x', 0, 400, .001).measurements.map(gap => gap.stop - gap.start), [34, 66]);
const adapted = F.adaptPage(original, 1200, 800, 'fit');
assert.equal(adapted.blocks[0].width, 160); assert.equal(adapted.blocks[0].fontSize, 40); assert.equal(original.blocks[0].width, 80);
const linkedPage = F.clone(original);
linkedPage.blocks[0].typographyStyleId = 'heading';
Object.assign(linkedPage.blocks[2], { shapeStyleId: 'brand', strokeWidth: 3 });
const resized = F.adaptPage(linkedPage, 1200, 800, 'fit');
assert.equal(resized.blocks[0].fontSize, 40);
assert.equal(resized.blocks[0].typographyStyleId, undefined);
assert.equal(resized.blocks[2].strokeWidth, 6);
assert.equal(resized.blocks[2].shapeStyleId, undefined);
const linkedVariant = F.adaptPage(linkedPage, 1200, 800, 'fit', { keepLinkedStyles: true });
assert.equal(linkedVariant.blocks[0].fontSize, 20);
assert.equal(linkedVariant.blocks[0].typographyStyleId, 'heading');
assert.equal(linkedVariant.blocks[2].strokeWidth, 3);
assert.equal(linkedVariant.blocks[2].shapeStyleId, 'brand');
const reflow = F.adaptPage(original, 600, 1000, 'reflow'); assert.equal(reflow.blocks[0].y, 75); assert.equal(reflow.blocks[0].width, 80);
const crop = F.coverCrop({ width: 200, height: 300 }, 1200, 800, 2, .5, .5);
assert.ok(crop.w > 0 && crop.h > 0 && crop.x + crop.w <= 1 && crop.y + crop.h <= 1);
assert.ok(Math.abs(crop.w / crop.h - (200 / 300) / (1200 / 800)) < 1e-8);
assert.deepEqual(F.menuRows('Tea | Hot | 20\nCoffee | Strong | 30'), [['Tea','Hot','20'],['Coffee','Strong','30']]);
const menu = { type: 'table', menuTable: true, tableData: F.menuRows('Tea | Hot | 20\nCoffee | Strong | 30'), fontSize: 20, width: 400, height: 136, menuRowHeight: 68 };
assert.ok(F.menuHtml(menu).includes('text-align:right')); assert.ok(F.menuHtml(menu).includes('Coffee'));
const issues = F.productionChecks({ pages: [{ id: 'p', width: 500, height: 500, blocks: [{ id: 'photo', type: 'image', src: 'x', x: 0, y: 0, width: 500, height: 500, sourceWidth: 100, sourceHeight: 100 }, { id: 'outside', type: 'headline', text: 'x', x: -20, y: 0, width: 50, height: 50 }] }] });
assert.ok(issues.some(/** Check issue.code against resolution. */ issue => issue.code === 'resolution')); assert.ok(issues.some(/** Check issue.code against outside. */ issue => issue.code === 'outside'));
const catalog = require('../js/studio-catalog'); assert.ok(catalog.TEMPLATES.length >= 15); assert.equal(catalog.create('carousel').pages.length, 3);
const exporter = require('../src/lib/studioExport');
const doc = catalog.create('menu-rows'); assert.ok(exporter.buildDocumentHtml(doc, 'Menu', '').includes('studio-menu-rows'));
const shape = catalog.create('sale'); const html = exporter.buildDocumentHtml(shape, 'Sale', ''); assert.ok(html.includes('<svg')); assert.ok(html.includes('ellipse') || html.includes('<path'));
console.log('Studio production features: alignment, locked layers, equal gaps, proportional/reflow copies, source-preserving crop, editable menus, preflight, carousel templates and SVG export passed');

const { buildDocumentHtml } = require('../src/lib/studioExport');
const fontHtml = buildDocumentHtml({ pages: [{ id: 'font', width: 200, height: 100, blocks: [{ id: 'text', type: 'headline', text: 'Font test', x: 0, y: 0, width: 200, height: 100, fontFamily: '"StudioCustomFont", sans-serif' }] }], customFonts: [{ family: 'StudioCustomFont', label: 'Custom font', dataUrl: 'https://example.test/font.woff2' }] }, 'Font regression', 'https://example.test');
assert.ok(fontHtml.includes('font-family:&quot;StudioCustomFont&quot;, sans-serif'), 'Quoted custom font families remain inside their HTML style attribute');
