/* Shared deadlines for generation, draft review and disposable image capture. */
(function (root, factory) {
  const timing = factory();
  if (typeof module === 'object' && module.exports) module.exports = timing;
  else root.WebworksAssistantTiming = timing;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  return Object.freeze({ generation: 60000, activeGeneration: 90000, modelIdle: 20000, review: 60000, capture: 4500, assetSearch: 18000, assets: 10000, imageWork: 54000, request: 146000, total: 450000, ollama: Object.freeze({ generation: 180000, request: 240000, review: 180000, total: 900000 }) });
});
