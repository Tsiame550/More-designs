/**
 * canvas-persist.js — Decide which canvas snapshot survives a reload.
 * Local autosave wins over an empty or older cloud copy of the same file.
 * A different file in the URL is never replaced by the previous canvas.
 */
(/** Initialize the canvas persist module in its private scope. */ function (root) {
  'use strict';

  /** Capture has work. */
  function snapshotHasWork(data) {
    if (!data || typeof data !== 'object') return false;
    if (data.elements && typeof data.elements === 'object' && Object.keys(data.elements).length > 0) return true;
    if (typeof data.rawPageHtml === 'string' && data.rawPageHtml.trim()) return true;
    if (!Array.isArray(data.pages)) return false;
    for (let i = 0; i < data.pages.length; i++) {
      const p = data.pages[i];
      if (!p) continue;
      if (p.elements && typeof p.elements === 'object' && Object.keys(p.elements).length > 0) return true;
      if (Array.isArray(p.layerOrder) && p.layerOrder.length > 0) return true;
      if (typeof p.rawPageHtml === 'string' && p.rawPageHtml.trim()) return true;
    }
    return false;
  }

  /** Compute time of. Returns the value selected by the condition. */
  function timeOf(data) {
    const t = data && data.savedAt ? Date.parse(data.savedAt) : NaN;
    return Number.isFinite(t) ? t : 0;
  }

  /** Compute pick newer. Returns the value selected by the condition. */
  function pickNewer(a, b) {
    if (!a) return b || null;
    if (!b) return a;
    const aWork = snapshotHasWork(a);
    const bWork = snapshotHasWork(b);
    if (aWork !== bWork) return aWork ? a : b;
    return timeOf(a) >= timeOf(b) ? a : b;
  }

  /**
   * bootFileId: #file= being opened, or null.
   * storedFileId: last design file id saved for this user.
   */
  function autosaveMatchesOpen(data, bootFileId, storedFileId) {
    if (!snapshotHasWork(data)) return false;
    const tagged = data.cloudFileId ? String(data.cloudFileId) : '';
    const boot = bootFileId ? String(bootFileId) : '';
    const stored = storedFileId ? String(storedFileId) : '';
    if (tagged) {
      if (boot) return tagged === boot;
      return !stored || tagged === stored;
    }
    if (boot && stored && boot !== stored) return false;
    return true;
  }

  /** local already belongs to this file. Keep it when it is newer or the cloud copy is empty. */
  function preferLocalOverCloud(local, cloud) {
    if (!snapshotHasWork(local)) return false;
    if (!snapshotHasWork(cloud)) return true;
    const cloudAt = timeOf(cloud);
    if (!cloudAt) return true;
    const localAt = timeOf(local);
    if (!localAt) return false;
    return localAt >= cloudAt;
  }

  const api = {
    snapshotHasWork: snapshotHasWork,
    pickNewer: pickNewer,
    autosaveMatchesOpen: autosaveMatchesOpen,
    preferLocalOverCloud: preferLocalOverCloud,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CanvasPersist = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
