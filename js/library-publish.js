/**
 * library-publish.js — Add to Library (Design → community creations)
 */
(/** Initialize the library publish module in its private scope. */ function () {
  const FALLBACK_CATS = [
    'Magazine', 'Poster', 'Presentation', 'Logo', 'Social', 'Photo',
    'Illustration', 'UI', 'Website', 'Template', 'Brand', 'Other',
  ];

  /** Compute toast. */
  function toast(msg, isErr) {
    if (typeof UI !== 'undefined' && UI.showToast) UI.showToast(msg, !!isErr);
    else console.log('[Library]', msg);
  }

  /** Compute file name. */
  function fileName() {
    const el = document.getElementById('file-name');
    const fromUi = el && el.textContent ? el.textContent.trim() : '';
    if (fromUi) return fromUi;
    if (typeof State !== 'undefined' && State.get) return String(State.get('fileName') || 'Untitled');
    return 'Untitled';
  }

  /** Compute current file id. */
  function currentFileId() {
    try {
      if (typeof ApiBridge !== 'undefined' && ApiBridge.fileId) return ApiBridge.fileId;
      if (window.__bridge && window.__bridge.fileId) return window.__bridge.fileId;
      if (typeof API !== 'undefined' && API.cloudSave && API.cloudSave._fileId) return API.cloudSave._fileId;
    } catch (_) { /* ignore */ }
    return localStorage.getItem('more_current_file') || null;
  }

  /** Capture the supplied value. Returns an object containing version, pages, elements, layerOrder, fileName. */
  function snapshot() {
    if (typeof API !== 'undefined' && typeof API.serializeDocument === 'function') {
      return API.serializeDocument();
    }
    return { version: 3, pages: [], elements: {}, layerOrder: [], fileName: fileName() };
  }

  /** Compute suggest username. Returns the value selected by the condition. */
  function suggestUsername() {
    const u = (typeof ApiBridge !== 'undefined' && ApiBridge.user) ? ApiBridge.user : null;
    const base = String((u && (u.username || u.name || u.email)) || 'creator')
      .split('@')[0]
      .replace(/[^a-zA-Z0-9_]/g, '')
      .slice(0, 20);
    return base.length >= 3 ? base : 'creator';
  }

  /** Ensure cloud file. Returns id from file. */
  async function ensureCloudFile() {
    let id = currentFileId();
    if (id) return id;
    if (typeof API === 'undefined' || !API.files) {
      throw new Error('Save this file to the cloud first, then try again.');
    }
    const data = snapshot();
    const created = await API.files.create(fileName() || 'Untitled', data, 'design');
    const file = created && created.file;
    if (!file || !file.id) throw new Error('Could not create a cloud file');
    if (typeof ApiBridge !== 'undefined' && typeof ApiBridge.attachFile === 'function') {
      ApiBridge.attachFile(file.id, file.name);
    } else if (typeof API.cloudSave !== 'undefined' && API.cloudSave.init) {
      API.cloudSave.init(file.id);
    }
    return file.id;
  }

  /** Capture cover. */
  async function captureCover() {
    if (window.Thumbnail && typeof Thumbnail.capture === 'function') {
      const url = await Thumbnail.capture().catch(/** Handle a rejected capture cover operation. */ () => null);
      if (url) return url;
    }
    return null;
  }

  /** Compute placeholder cover. Returns the result of c.toDataURL. */
  function placeholderCover() {
    const c = document.createElement('canvas');
    c.width = 400;
    c.height = 300;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#E8E6DC';
    ctx.fillRect(0, 0, 400, 300);
    ctx.fillStyle = '#18180F';
    ctx.font = '600 18px system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('more', 200, 150);
    return c.toDataURL('image/png');
  }

  /** Compute qs. Returns the result of document.getElementById. */
  function qs(id) {
    return document.getElementById(id);
  }

  /** Set cover preview. */
  function setCoverPreview(dataUrl) {
    const img = qs('lib-pub-cover-img');
    const ph = qs('lib-pub-cover-ph');
    if (!img) return;
    if (dataUrl) {
      img.src = dataUrl;
      img.style.display = 'block';
      if (ph) ph.style.display = 'none';
    } else {
      img.removeAttribute('src');
      img.style.display = 'none';
      if (ph) ph.style.display = 'flex';
    }
    img.dataset.cover = dataUrl || '';
  }

  /** Load meta. Returns an object containing categories. */
  async function loadMeta() {
    try {
      if (typeof API !== 'undefined' && API.community) {
        return await API.community.meta();
      }
    } catch (_) { /* ignore */ }
    return { categories: FALLBACK_CATS };
  }

  /** Compute fill categories. */
  async function fillCategories() {
    const sel = qs('lib-pub-category');
    if (!sel || sel.dataset.ready === '1') return;
    const meta = await loadMeta();
    const cats = meta.categories || FALLBACK_CATS;
    sel.innerHTML = cats.map(/** Complete cats.map. */ function (c) {
      return '<option value="' + c.replace(/"/g, '') + '">' + c + '</option>';
    }).join('');
    if (cats.includes('Website')) sel.value = 'Website';
    else if (cats.includes('Other')) sel.value = 'Other';
    sel.dataset.ready = '1';
  }

  /** Open the supplied value. */
  async function open() {
    const overlay = qs('library-publish-modal');
    if (!overlay) {
      toast('Publish dialog missing', true);
      return;
    }
    qs('lib-pub-title').value = fileName();
    qs('lib-pub-desc').value = '';
    qs('lib-pub-tags').value = '';
    qs('lib-pub-template').checked = false;
    qs('lib-pub-remix').checked = false;
    qs('lib-pub-vis').value = 'public';
    qs('lib-pub-error').textContent = '';
    if (window.moreLoad) moreLoad.action(qs('lib-pub-submit'), false);
    else {
      qs('lib-pub-submit').disabled = false;
      qs('lib-pub-submit').textContent = 'Publish to Library';
    }

    const user = (typeof ApiBridge !== 'undefined' && ApiBridge.user) ? ApiBridge.user : null;
    const hasUser = !!(user && user.username);
    const userRow = qs('lib-pub-username-row');
    if (userRow) userRow.hidden = hasUser;
    const uname = qs('lib-pub-username');
    if (uname && !hasUser) uname.value = suggestUsername();

    await fillCategories();
    overlay.classList.remove('hidden');
    overlay.setAttribute('aria-hidden', 'false');

    setCoverPreview(null);
    const cover = await captureCover() || placeholderCover();
    setCoverPreview(cover);

    const title = qs('lib-pub-title');
    if (title) title.focus();
  }

  /** Close the supplied value. */
  function close() {
    const overlay = qs('library-publish-modal');
    if (overlay) {
      overlay.classList.add('hidden');
      overlay.setAttribute('aria-hidden', 'true');
    }
  }

  /** Ensure username. */
  async function ensureUsername() {
    const user = (typeof ApiBridge !== 'undefined' && ApiBridge.user) ? ApiBridge.user : null;
    if (user && user.username) return user.username;
    const input = qs('lib-pub-username');
    const slug = String(input && input.value || '').trim();
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(slug)) {
      throw new Error('Choose a username (3–24 letters, numbers, or underscores).');
    }
    const res = await API.auth.patchMe({ username: slug });
    return (res && res.user && res.user.username) || slug;
  }

  /** Compute publish. May navigate the current page. */
  async function publish() {
    const errEl = qs('lib-pub-error');
    const btn = qs('lib-pub-submit');
    errEl.textContent = '';
    const title = String(qs('lib-pub-title').value || '').trim();
    if (!title) {
      errEl.textContent = 'Title is required.';
      return;
    }
    if (window.moreLoad) moreLoad.action(btn, true, 'Publishing…');
    else {
      btn.disabled = true;
      btn.textContent = 'Publishing…';
    }
    try {
      await ensureUsername();
      const sourceId = await ensureCloudFile();
      const tags = String(qs('lib-pub-tags').value || '')
        .split(',')
        .map(/** Trim the supplied value. */ function (t) { return t.trim(); })
        .filter(Boolean);
      const img = qs('lib-pub-cover-img');
      const cover = (img && img.dataset.cover) || '';
      const snap = snapshot();
      const remixedFrom = snap && snap.community && snap.community.remixed_from_id
        ? String(snap.community.remixed_from_id)
        : null;
      const body = {
        title: title.slice(0, 120),
        description: String(qs('lib-pub-desc').value || '').trim().slice(0, 2000),
        category: qs('lib-pub-category').value || 'Other',
        tags: tags,
        is_showcase: true,
        is_template: !!qs('lib-pub-template').checked,
        is_remixable: !!qs('lib-pub-remix').checked,
        visibility: qs('lib-pub-vis').value === 'unlisted' ? 'unlisted' : 'public',
        source_type: 'design_file',
        source_id: sourceId,
        cover_url: cover,
        snapshot: snap,
      };
      if (remixedFrom) body.remixed_from_id = remixedFrom;
      const res = await API.community.publish(body);
      const creation = res && res.creation;
      close();
      const id = creation && creation.id;
      toast('Published to Library');
      if (id && typeof UI !== 'undefined' && UI.showToast) {
        UI.showToast('Published — open Library to view');
      }
      if (id) {
        const go = await MoreDialog.confirm('View this creation in Library now?');
        if (go) window.location.href = 'community.html#c/' + encodeURIComponent(id);
      }
    } catch (e) {
      const msg = window.moreLoad
        ? moreLoad.say((e && e.message) || 'Publish failed')
        : ((e && e.message) || 'Publish failed');
      errEl.textContent = msg;
      if (window.moreLoad) moreLoad.action(btn, false);
      else {
        btn.disabled = false;
        btn.textContent = 'Publish to Library';
      }
    }
  }

  /** Bind the supplied value. */
  function bind() {
    const overlay = qs('library-publish-modal');
    if (!overlay) return;
    qs('btn-close-library-publish') && qs('btn-close-library-publish').addEventListener('click', close);
    qs('btn-cancel-library-publish') && qs('btn-cancel-library-publish').addEventListener('click', close);
    qs('lib-pub-submit') && qs('lib-pub-submit').addEventListener('click', publish);
    overlay.addEventListener('click', /** Handle click for overlay; run close. */ function (e) {
      if (e.target === overlay) close();
    });
    document.addEventListener('keydown', /** Handle keydown for document; run overlay.classList.contains and close. */ function (e) {
      if (e.key === 'Escape' && overlay && !overlay.classList.contains('hidden')) close();
    });
    const shareBtn = qs('btn-share-add-library');
    if (shareBtn) {
      shareBtn.addEventListener('click', /** Handle click for shareBtn; run qs and share.classList.add. */ function () {
        const share = qs('share-modal');
        if (share) share.classList.add('hidden');
        open();
      });
    }
    const topBtn = qs('btn-add-library');
    if (topBtn) topBtn.addEventListener('click', open);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }

  window.LibraryPublish = { open: open, close: close };
})();
