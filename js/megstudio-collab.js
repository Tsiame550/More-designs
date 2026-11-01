/* megstudio-collab.js — Real-time sync hook for Megstudio documents */
(function (global) {
  'use strict';

  let fileId = null;
  let applying = false;
  let onRemote = null;
  let unsubMegstudio = null;
  let broadcastTimer = null;
  let lastBroadcastAt = 0;
  const BROADCAST_MIN_MS = 800;

  function connect(id, applyDoc) {
    fileId = id;
    onRemote = applyDoc;
    if (typeof global.Realtime === 'undefined' || !Realtime.connect) return;
    try {
      Realtime.connect(id);
      if (unsubMegstudio) unsubMegstudio();
      unsubMegstudio = Realtime.on('megstudio-doc', function (msg) {
        if (applying || !msg || !msg.doc) return;
        if (typeof onRemote === 'function') onRemote(msg.doc, { fromRemote: true });
      });
    } catch (_) { /* offline */ }
  }

  function disconnect() {
    if (broadcastTimer) {
      clearTimeout(broadcastTimer);
      broadcastTimer = null;
    }
    if (unsubMegstudio) {
      unsubMegstudio();
      unsubMegstudio = null;
    }
    fileId = null;
    onRemote = null;
  }

  function applyRemote(doc, applyFn) {
    applying = true;
    try {
      if (typeof applyFn === 'function') applyFn(doc);
    } finally {
      applying = false;
    }
  }

  function sendNow(doc) {
    if (!fileId || typeof global.Realtime === 'undefined' || !Realtime.send) return;
    try {
      Realtime.send({ type: 'megstudio-doc', doc: doc, revision: doc && doc._revision });
      lastBroadcastAt = Date.now();
    } catch (_) { /* ignore */ }
  }

  function broadcast(doc) {
    if (!fileId || typeof global.Realtime === 'undefined' || !Realtime.send) return;
    const elapsed = Date.now() - lastBroadcastAt;
    if (elapsed >= BROADCAST_MIN_MS) {
      if (broadcastTimer) {
        clearTimeout(broadcastTimer);
        broadcastTimer = null;
      }
      sendNow(doc);
      return;
    }
    if (broadcastTimer) clearTimeout(broadcastTimer);
    broadcastTimer = setTimeout(function () {
      broadcastTimer = null;
      sendNow(doc);
    }, BROADCAST_MIN_MS - elapsed);
  }

  global.MegstudioCollab = { connect: connect, disconnect: disconnect, broadcast: broadcast, applyRemote: applyRemote };
})(typeof window !== 'undefined' ? window : globalThis);
