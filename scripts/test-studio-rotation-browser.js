'use strict';

// Exercise real canvas gestures with isolated document/history state and no network services.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    headless: true, args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent('<style>' + fs.readFileSync(path.join(root, 'css/studio.css'), 'utf8') + '</style><div id="stage" style="position:relative;margin:80px;width:600px;height:600px;transform-origin:top left"></div>');
    await page.addScriptTag({ path: path.join(root, 'js/studio-layers.js') });
    await page.addScriptTag({ path: path.join(root, 'js/studio-editor.js') });
    await page.evaluate(() => {
      window.rotationTest = {
        reset({ group = false, locked = false, lockedChild = false, zoom = 1 } = {}) {
          if (this.binding) this.binding.destroy();
          this.zoom = zoom;
          this.model = { id: 'rotation-page', width: 600, height: 600, blocks: group ? [
            { id: 'item', type: 'group', x: 200, y: 220, width: 200, height: 100, rotation: 0, zIndex: 1, locked },
            { id: 'one', type: 'headline', text: 'One', x: 200, y: 220, width: 80, height: 40, rotation: 0, zIndex: 2, parentId: 'item' },
            { id: 'two', type: 'headline', text: 'Two', x: 320, y: 280, width: 80, height: 40, rotation: 10, zIndex: 3, parentId: 'item', locked: lockedChild },
          ] : [{ id: 'item', type: 'headline', text: 'Rotate', x: 200, y: 220, width: 140, height: 80, rotation: 0, zIndex: 1, locked }] };
          this.gestures = 0; this.history = [JSON.stringify(this.model)];
          this.render = () => {
            const stage = document.getElementById('stage');
            stage.style.transform = 'scale(' + this.zoom + ')';
            stage.innerHTML = StudioEditor.renderPageInner(this.model, { selectedIds: ['item'], selectedId: 'item' });
            if (this.binding) this.binding.bindBlocks();
          };
          this.binding = StudioEditor.attachStage({
            stageEl: document.getElementById('stage'), getPage: () => this.model,
            getPages: () => [this.model], getSelectedIds: () => ['item'], getSelectedId: () => 'item',
            getZoom: () => this.zoom, getSnapEnabled: () => false,
            onHistoryPush: () => this.history.push(JSON.stringify(this.model)),
            onDragEnd: () => { this.gestures++; this.render(); },
          });
          this.render();
        },
        state() { return { model: this.model, history: this.history.length, gestures: this.gestures }; },
        undo() { this.history.pop(); this.model = JSON.parse(this.history[this.history.length - 1]); this.render(); },
      };
    });
    const reset = options => page.evaluate(options => rotationTest.reset(options), options || {});
    const state = () => page.evaluate(() => rotationTest.state());
    const rotate = async (modifiers = [], x = 120, y = -160) => {
      const target = await page.evaluate(({ x, y }) => {
        const block = rotationTest.model.blocks.find(block => block.id === 'item');
        const stage = document.getElementById('stage').getBoundingClientRect();
        return { x: stage.left + (block.x + block.width / 2 + x) * rotationTest.zoom, y: stage.top + (block.y + block.height / 2 + y) * rotationTest.zoom };
      }, { x, y });
      const handle = await page.locator('#stage .block[data-id="item"] [data-handle="rotate"]').boundingBox();
      for (const modifier of modifiers) await page.keyboard.down(modifier);
      await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
      await page.mouse.down(); await page.mouse.move(target.x, target.y, { steps: 5 }); await page.mouse.up();
      for (const modifier of modifiers.slice().reverse()) await page.keyboard.up(modifier);
    };
    for (const [modifiers, expected] of [[[], 37], [['Shift'], 30], [['Alt'], 36.9], [['Shift', 'Alt'], 30]]) {
      await reset(); await rotate(modifiers);
      const current = await state();
      assert.equal(current.model.blocks[0].rotation, expected, 'rotation increment follows the held modifier');
      assert.equal(current.history, 2, 'one gesture creates one undo step');
      assert.equal(current.gestures, 1);
      assert.equal(current.model.blocks[0].x, 200); assert.equal(current.model.blocks[0].y, 220);
      await page.evaluate(() => rotationTest.undo());
      assert.equal((await state()).model.blocks[0].rotation, 0, 'one undo restores the gesture');
    }
    await reset({ zoom: .5 }); await rotate(['Alt'], -120, -160);
    assert.equal((await state()).model.blocks[0].rotation, -36.9, 'fine rotation remains accurate at a different zoom and negative angle');
    await reset({ group: true });
    const original = (await state()).model;
    await rotate(['Shift']);
    const grouped = await state();
    assert.equal(grouped.model.blocks.find(block => block.id === 'one').rotation, 30);
    assert.equal(grouped.model.blocks.find(block => block.id === 'two').rotation, 40);
    assert.ok(Math.abs(grouped.model.blocks.find(block => block.id === 'one').x - (300 - 60 * Math.cos(Math.PI / 6) + 30 * Math.sin(Math.PI / 6) - 40)) < .001, 'group rotation carries child positions with the snapped angle');
    assert.equal(grouped.history, 2);
    await page.evaluate(() => rotationTest.undo());
    assert.deepEqual((await state()).model, original, 'group geometry and child angles restore together');
    await reset({ group: true, lockedChild: true });
    const protectedChild = (await state()).model.blocks.find(block => block.id === 'two');
    await rotate(['Shift']);
    assert.deepEqual((await state()).model.blocks.find(block => block.id === 'two'), protectedChild, 'rotation preserves existing locked-child protection');
    await reset({ locked: true });
    const lockedModel = (await state()).model;
    assert.equal(await page.locator('#stage [data-handle="rotate"]').count(), 0, 'locked artwork does not expose a rotation handle');
    const lockedBox = await page.locator('#stage .block[data-id="item"]').boundingBox();
    await page.mouse.move(lockedBox.x + 20, lockedBox.y + 20); await page.mouse.down();
    await page.mouse.move(lockedBox.x + 100, lockedBox.y + 60); await page.mouse.up();
    assert.deepEqual((await state()).model, lockedModel); assert.equal((await state()).history, 1);
    assert.deepEqual(errors, []);
    console.log('Studio rotation: normal/Shift/Alt increments, modifier priority, zoom/negative angles, group geometry, locked protection and one-step undo passed');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
