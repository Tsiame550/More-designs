/* Autosave for editors that replace a complete file document. */
(function (global) {
  'use strict';

  global.moreDocumentSave = function ({ tool, request, fileId, snapshot, create, status }) {
    let revision;
    let timer;
    let saving;
    let edit = 0;
    let saved = 0;
    let conflicted = false;
    let draftKey;

    const key = () => 'more-draft:' + tool + ':' + (fileId() || 'new');

    function removeDraft() {
      try { if (draftKey) sessionStorage.removeItem(draftKey); } catch (_) {}
    }

    function persistDraft() {
      if (edit === saved) return true;
      try {
        const nextKey = key();
        sessionStorage.setItem(nextKey, JSON.stringify({ revision, payload: snapshot() }));
        if (draftKey && draftKey !== nextKey) removeDraft();
        draftKey = nextKey;
        return true;
      } catch (_) {
        return false;
      }
    }

    function save() {
      clearTimeout(timer);
      if (saving) return saving;
      if (edit === saved) edit++;
      saving = (async function () {
        if (conflicted) throw new Error('Cloud file changed. Your draft is still open in this tab.');
        while (edit !== saved) {
          const version = edit;
          const payload = snapshot();
          persistDraft();
          if (!fileId() && create) {
            const result = await create(payload);
            revision = result.revision;
            if (edit !== version) persistDraft();
          } else {
            const result = await request(fileId(), { ...payload, revision });
            revision = result.revision ?? revision;
          }
          saved = version;
        }
        removeDraft();
        status('Saved');
      })().catch(error => {
        conflicted ||= error.status === 409;
        const backedUp = persistDraft();
        const message = (conflicted ? 'Cloud file changed' : error.message || 'Save failed') +
          (backedUp ? ' · draft kept in this tab' : ' · keep this tab open to preserve your edits');
        status(message);
        throw new Error(message);
      }).finally(() => {
        saving = null;
        clearTimeout(timer);
      });
      return saving;
    }

    function retry() {
      if (edit !== saved && !conflicted) save().catch(() => {});
    }

    global.addEventListener('online', retry);
    global.addEventListener('pagehide', persistDraft);
    global.addEventListener('beforeunload', event => {
      if (!persistDraft()) {
        event.preventDefault();
        event.returnValue = '';
      }
    });

    return {
      save,
      schedule() {
        edit++;
        clearTimeout(timer);
        if (conflicted) {
          const backedUp = persistDraft();
          status(backedUp ? 'Cloud file changed · draft kept in this tab' : 'Cloud file changed · keep this tab open');
          return;
        }
        status('Saving…');
        timer = setTimeout(retry, 900);
      },
      restore(cloudRevision) {
        revision = cloudRevision;
        try {
          const record = JSON.parse(sessionStorage.getItem(key()));
          if (!record?.payload?.data) return null;
          draftKey = key();
          conflicted = record.revision !== cloudRevision;
          edit++;
          if (conflicted) status('Cloud file changed · showing your unsaved draft');
          else timer = setTimeout(retry, 900);
          return record.payload;
        } catch (_) {
          return null;
        }
      },
    };
  };
})(window);
