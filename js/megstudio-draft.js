/* megstudio-draft.js — Phase 9: offline draft cache & recovery */
(function (global) {
  'use strict';

  const PREFIX = 'megstudio_draft_';

  function draftKey(fileId) {
    return PREFIX + (fileId || 'unsaved');
  }

  function canUseStorage() {
    try {
      return !!global.localStorage;
    } catch (_) {
      return false;
    }
  }

  function cacheDraft(fileId, doc, fileName) {
    if (!canUseStorage() || !doc) return false;
    try {
      const payload = {
        fileId: fileId,
        fileName: fileName || 'Untitled magazine',
        savedAt: new Date().toISOString(),
        doc: doc,
      };
      global.localStorage.setItem(draftKey(fileId), JSON.stringify(payload));
      return true;
    } catch (_) {
      return false;
    }
  }

  function loadCachedDraft(fileId) {
    if (!canUseStorage()) return null;
    try {
      const raw = global.localStorage.getItem(draftKey(fileId));
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_) {
      return null;
    }
  }

  function clearCachedDraft(fileId) {
    if (!canUseStorage()) return;
    try {
      global.localStorage.removeItem(draftKey(fileId));
    } catch (_) {}
  }

  function hasPendingDraft(fileId, serverUpdatedAt) {
    const cached = loadCachedDraft(fileId);
    if (!cached || !cached.savedAt) return false;
    if (!serverUpdatedAt) return true;
    try {
      const serverTs = new Date(serverUpdatedAt.replace(' ', 'T') + 'Z').getTime();
      const localTs = new Date(cached.savedAt).getTime();
      return localTs > serverTs + 2000;
    } catch (_) {
      return true;
    }
  }

  async function offerDraftRecovery(fileId, serverUpdatedAt, onRestore, onDiscard) {
    if (!hasPendingDraft(fileId, serverUpdatedAt)) return false;
    const cached = loadCachedDraft(fileId);
    if (!cached) return false;
    const when = cached.savedAt.replace('T', ' ').slice(0, 16);
    const msg = 'A local draft from ' + when + ' was found (offline or unsaved edits). Restore it?';
    if (await MoreDialog.confirm(msg)) {
      if (onRestore) onRestore(cached);
      return true;
    }
    clearCachedDraft(fileId);
    if (onDiscard) onDiscard();
    return false;
  }

  global.MegstudioDraft = {
    cacheDraft: cacheDraft,
    loadCachedDraft: loadCachedDraft,
    clearCachedDraft: clearCachedDraft,
    hasPendingDraft: hasPendingDraft,
    offerDraftRecovery: offerDraftRecovery,
  };
})(typeof window !== 'undefined' ? window : globalThis);
