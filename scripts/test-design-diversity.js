'use strict';
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const store = new Map();
const sandbox = {
  console, setTimeout, clearTimeout, AbortController, AbortSignal,
  sessionStorage: { getItem: /** Read item. */ k => store.get(k) || null, setItem: /** Set item. Returns the result of store.set. */ (k, v) => store.set(k, v) },
  localStorage: { getItem: /** Read item. */ () => null },
  fetch: /** Fetch url. Returns an object containing ok, status, json. */ async url => ({
    ok: !url.includes('/image'), status: url.includes('/image') ? 429 : 200,
    json: /** Compute json. Returns the value selected by the condition. */ async () => url.includes('/image') ? { error: 'Test: no image service', code: 'AI_QUOTA' } : { text: '{}' },
  }),
};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/ai-design.js'), 'utf8'), sandbox);
const ai = sandbox.AIDesign;
(/** Initialize the test design diversity module in its private scope. */ async () => {
  for (const mode of ['fresh', 'safe', 'experimental']) {
    let prior = [];
    const layouts = [];
    const geometries = [];
    for (let i = 0; i < 12; i++) {
      const proposal = await ai.differentDesign('Create a university website for Meridian', {
        elements: prior, redesignAttempt: i, exploreMode: mode, historyKey: mode,
      });
      const elements = proposal.pages[0].elements;
      const dna = ai.dnaFromElements(elements);
      const geometry = JSON.stringify(elements.map(/** Build a result tuple. */ el => [el.type, el.label, el.x, el.y, el.width, el.height]));
      assert.ok(!geometries.slice(-3).includes(geometry), 'recent geometry must change independently of copy or photos');
      assert.ok(!layouts.slice(mode === 'safe' ? -2 : -3).includes(proposal._redesignLayout), 'recent composition repeated at attempt ' + i + ' in ' + mode);
      if (prior.length) assert.ok(ai.dnaSimilarity(dna, ai.dnaFromElements(prior)) < ai.exploreThreshold(mode), 'built geometry passes similarity gate');
      const expected = proposal._layoutDNA.sectionFlow.join(',');
      assert.strictEqual(dna.sectionFlow.join(','), expected, 'rendered section order matches the planned order');
      layouts.push(proposal._redesignLayout);
      geometries.push(geometry);
      prior = elements;
    }
    assert.ok(new Set(layouts).size >= (mode === 'safe' ? 3 : 4), 'repeated requests explore multiple structural layouts');
    console.log(mode + ': 12 distinct-from-recent designs passed (' + layouts.join(', ') + ')');
    const continued = await ai.differentDesign('Create a university website for Meridian', {
      elements: prior, redesignAttempt: 0, exploreMode: mode, historyKey: mode,
    });
    assert.ok(!layouts.slice(mode === 'safe' ? -2 : -3).includes(continued._redesignLayout), 'saved history survives a reset attempt counter');
  }
})().catch(/** Handle a rejected test design diversity operation. */ error => { console.error(error); process.exitCode = 1; });
