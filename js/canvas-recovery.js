/**
 * Serialize browser recovery writes and acknowledge only the captured document revision.
 * Storage, document access and user feedback are supplied by the editor shell.
 */
(function exposeCanvasRecovery(root) {
  'use strict';

  /** Create an independent save queue for one editor instance. */
  function create(options) {
    let pending = null;
    let requested = false;

    /** Persist one revision, falling back to the synchronous browser mirror. */
    async function persist() {
      await new Promise(function yieldBeforeCapture(resolve) { setTimeout(resolve, 0); });
      try {
        const key = options.key();
        const generation = options.generation();
        const doc = options.capture();
        if (!doc) return;
        let indexed = false;
        try {
          indexed = await options.store(key, doc);
        } catch (error) {
          // An IndexedDB failure is recoverable if the mirror accepts the document.
          if (options.onStorageFallback) options.onStorageFallback(error);
        }
        const mirrored = options.mirror(key, doc);
        if (!indexed && !mirrored) throw new Error('No recovery storage accepted this document');

        // A completed old-file/account write is a backup, not a save of the current editor.
        if (key !== options.key() || doc.cloudFileId !== options.fileId()) return;
        options.onStored(doc);
        if (generation != null && generation !== options.generation()) {
          requested = true;
          return;
        }
        options.onSaved();
      } catch (error) {
        options.onError(error);
      }
    }

    /** Coalesce callers while draining any edits that arrive during a write. */
    function save() {
      if (!options.ready()) return Promise.resolve();
      requested = true;
      if (pending) return pending;
      pending = (async function drainWrites() {
        while (requested) {
          requested = false;
          await persist();
        }
      })().finally(function releaseQueue() { pending = null; });
      return pending;
    }

    return { save };
  }

  root.CanvasRecovery = { create };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.CanvasRecovery;
})(typeof globalThis !== 'undefined' ? globalThis : this);
