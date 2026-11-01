/**
 * comments.js — more Design Tool
 *
 * Full comment system: pin placement on canvas, threaded replies,
 * resolve/reopen, delete, @mention highlighting, keyboard shortcuts,
 * and persisted storage (cloud API when signed in, localStorage offline).
 *
 * Usage:
 *   - Click the speech-bubble toolbar button (or press C) to enter comment mode
 *   - Click anywhere on the canvas to drop a pin and start typing
 *   - Click an existing pin to open its thread
 *   - Press Escape to exit comment mode / close thread
 */

const Comments = (() => {

  const STORE_KEY   = 'more_comments';
  let   _active     = false;   // comment mode on/off
  let   _openPinId  = null;    // which thread is open
  let   _myName     = '';      // current user name (from Sync if available)
  let   _pins       = [];       // in-memory cache (cloud or local)

  // ── Cloud vs local ────────────────────────────────────────────────────────

  function _api() {
    return (typeof API !== 'undefined') ? API : (typeof moreAPI !== 'undefined' ? moreAPI : null);
  }

  function _getFileId() {
    if (typeof ApiBridge !== 'undefined' && ApiBridge.fileId) return ApiBridge.fileId;
    return null;
  }

  function _useCloud() {
    const api = _api();
    return !!(api && api.comments && _getFileId() && localStorage.getItem('more_api_token'));
  }

  function _authorName(author) {
    if (!author) return 'User';
    return author.name || author.email || 'User';
  }

  function _apiMsgToLocal(row) {
    return {
      id:     row.id,
      author: _authorName(row.author),
      text:   row.content,
      ts:     row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    };
  }

  function _apiToPin(c) {
    const messages = [_apiMsgToLocal(c)];
    (c.replies || []).forEach(r => messages.push(_apiMsgToLocal(r)));
    return {
      id:       c.id,
      x:        c.pin_x ?? 0,
      y:        c.pin_y ?? 0,
      resolved: !!c.resolved,
      messages,
    };
  }

  // ── Persistence ──────────────────────────────────────────────────────────

  function _loadLocal() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || '[]'); } catch(e) { return []; }
  }

  function _saveLocal(list) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(list)); } catch(e) {}
  }

  async function _refreshPins() {
    if (_useCloud()) {
      try {
        const res = await _api().comments.list(_getFileId());
        _pins = (res.comments || []).map(_apiToPin);
        renderAllPins();
        if (_openPinId) _renderThread(_openPinId);
        return;
      } catch (e) {
        console.warn('[Comments] Cloud load failed — using local cache', e.message);
      }
    }
    _pins = _loadLocal();
    renderAllPins();
  }

  function _load() { return _pins; }

  function _save(list) {
    _pins = list;
    if (!_useCloud()) _saveLocal(list);
  }

  function _myNameNow() {
    if (window.Sync && typeof Sync.getMyName === 'function') return Sync.getMyName() || 'You';
    return _myName || 'You';
  }

  // ── Mode toggle ───────────────────────────────────────────────────────────

  function setMode(on) {
    _active = on;
    document.body.classList.toggle('comment-mode', on);
    const btn = document.getElementById('btn-comment-mode');
    if (btn) btn.classList.toggle('active', on);
    if (!on) closeThread();
    if (typeof UI !== 'undefined') {
      UI.showToast(on ? 'Comment mode — click canvas to add a comment' : 'Comment mode off');
    }
  }

  function toggle() { setMode(!_active); }
  function isActive() { return _active; }

  // ── Pin management ────────────────────────────────────────────────────────

  /**
   * A comment thread entry:
   * { id, x, y, resolved, messages: [{ id, author, text, ts }] }
   * x/y are canvas-surface-relative percentages (0–100) so they survive zoom/resize.
   */
  function _createPin(xPct, yPct) {
    const id   = 'c-' + Date.now();
    const list = _load();
    list.push({ id, x: xPct, y: yPct, resolved: false, messages: [], _pending: _useCloud() });
    _save(list);
    return id;
  }

  async function _addMessage(pinId, text) {
    const list = _load();
    const pin  = list.find(p => p.id === pinId);
    if (!pin) return;

    if (_useCloud()) {
      try {
        const fileId = _getFileId();
        const api    = _api();
        if (!pin.messages.length && pin._pending) {
          const { comment } = await api.comments.create(fileId, {
            content: text,
            pin_x:   pin.x,
            pin_y:   pin.y,
          });
          pin.id       = comment.id;
          pin._pending = false;
          pin.messages.push(_apiMsgToLocal(comment));
        } else {
          const { comment } = await api.comments.create(fileId, {
            content:   text,
            parent_id: pin.id,
          });
          pin.messages.push(_apiMsgToLocal(comment));
        }
        _save(list);
        renderAllPins();
        _renderThread(pin.id);
        _fireMentions(text);
        return;
      } catch (e) {
        console.warn('[Comments] Cloud save failed — saving locally', e.message);
        if (typeof UI !== 'undefined' && UI.showToast) {
          UI.showToast('Comment saved locally only — cloud sync failed');
        }
      }
    }

    const msg = { id: 'm-' + Date.now(), author: _myNameNow(), text, ts: Date.now() };
    pin.messages.push(msg);
    _save(list);
    renderAllPins();
    _renderThread(pinId);
    _fireMentions(text);
  }

  function _fireMentions(text) {
    const mentions = text.match(/@([A-Za-z0-9_]+)/g);
    if (mentions && window.Notifications) {
      mentions.forEach(m => {
        const name = m.slice(1);
        if (name.toLowerCase() !== _myNameNow().toLowerCase()) {
          Notifications.mention(_myNameNow(), text);
        }
      });
    }
  }

  async function _resolvePin(pinId, resolved) {
    const list = _load();
    const pin  = list.find(p => p.id === pinId);
    if (!pin) return;

    if (_useCloud() && !String(pinId).startsWith('c-')) {
      try {
        const api = _api();
        if (resolved) await api.comments.resolve(_getFileId(), pinId);
        else          await api.comments.unresolve(_getFileId(), pinId);
      } catch (e) {
        console.warn('[Comments] Cloud resolve failed', e.message);
      }
    }

    pin.resolved = resolved;
    _save(list);
    renderAllPins();
    _renderThread(pinId);
    if (typeof UI !== 'undefined') UI.showToast(resolved ? '✓ Comment resolved' : 'Comment reopened');
  }

  async function _deletePin(pinId) {
    if (_useCloud() && !String(pinId).startsWith('c-')) {
      try { await _api().comments.delete(_getFileId(), pinId); } catch (e) {
        console.warn('[Comments] Cloud delete failed', e.message);
      }
    }
    _save(_load().filter(p => p.id !== pinId));
    closeThread();
    renderAllPins();
    if (typeof UI !== 'undefined') UI.showToast('Comment deleted');
  }

  // ── Render all pins on canvas ─────────────────────────────────────────────

  function renderAllPins() {
    // Remove existing pins from DOM
    document.querySelectorAll('.comment-pin').forEach(n => n.remove());

    const surface = document.getElementById('canvas-surface');
    if (!surface) return;

    const showPins    = _active || _getShowPinsSetting();
    const showResolved = _getShowResolvedSetting();
    const list        = _load();
    let   visible     = list.filter(p => showResolved || !p.resolved);
    if (!showPins) visible = [];

    visible.forEach((pin, idx) => {
      const dom  = document.createElement('div');
      dom.className   = 'comment-pin' + (pin.resolved ? ' resolved' : '') + (pin.id === _openPinId ? ' active' : '');
      dom.dataset.pinId = pin.id;
      dom.title       = `${pin.messages.length} comment${pin.messages.length !== 1 ? 's' : ''}${pin.resolved ? ' (resolved)' : ''}`;

      // Position: x/y are percentages of surface size
      const sw = surface.offsetWidth  || 1440;
      const sh = surface.offsetHeight || 900;
      dom.style.cssText = `left:${pin.x / 100 * sw - 14}px;top:${pin.y / 100 * sh - 14}px;`;

      dom.innerHTML = `<span class="pin-number">${idx + 1}</span>`;
      dom.addEventListener('click', e => { e.stopPropagation(); openThread(pin.id, dom); });
      surface.appendChild(dom);
    });
  }

  function _getShowPinsSetting() {
    try { return JSON.parse(localStorage.getItem('more_prefs') || '{}').commentPins !== false; } catch(e) { return true; }
  }

  function _getShowResolvedSetting() {
    const el = document.getElementById('s-show-resolved');
    return el ? el.checked : false;
  }

  // ── Thread popover ────────────────────────────────────────────────────────

  function openThread(pinId, pinDom) {
    _openPinId = pinId;

    // Highlight active pin
    document.querySelectorAll('.comment-pin').forEach(p => p.classList.toggle('active', p.dataset.pinId === pinId));

    const thread = document.getElementById('comment-thread');
    if (!thread) return;

    _renderThread(pinId);
    thread.classList.add('visible');

    // Position near the pin
    _positionThread(pinDom, thread);

    // Focus the reply input
    const input = document.getElementById('comment-reply-input');
    if (input) setTimeout(() => input.focus(), 60);
  }

  function _positionThread(pinDom, threadEl) {
    if (!pinDom || !threadEl) return;
    const pr  = pinDom.getBoundingClientRect();
    const vw  = window.innerWidth;
    const vh  = window.innerHeight;
    const tw  = 310;
    const th  = 380;

    let left = pr.right + 12;
    let top  = pr.top - 10;

    if (left + tw > vw - 16) left = pr.left - tw - 12;
    if (left < 8)            left = 8;
    if (top + th > vh - 16)  top  = vh - th - 16;
    if (top < 8)             top  = 8;

    threadEl.style.left = left + 'px';
    threadEl.style.top  = top  + 'px';
  }

  function closeThread() {
    _openPinId = null;
    const thread = document.getElementById('comment-thread');
    if (thread) thread.classList.remove('visible');
    document.querySelectorAll('.comment-pin').forEach(p => p.classList.remove('active'));
  }

  function _renderThread(pinId) {
    const list = _load();
    const pin  = list.find(p => p.id === pinId);
    if (!pin) { closeThread(); return; }

    const listEl    = document.getElementById('comment-thread-list');
    const titleEl   = document.getElementById('comment-thread-title');
    const resolveBtn = document.getElementById('comment-resolve-btn');

    if (titleEl) titleEl.textContent = pin.resolved ? '✓ Resolved' : 'Comment';
    if (resolveBtn) {
      resolveBtn.textContent = pin.resolved ? 'Reopen' : 'Resolve';
      resolveBtn.style.color = pin.resolved ? 'var(--success,#10b981)' : '';
    }

    if (!listEl) return;

    if (!pin.messages.length) {
      listEl.innerHTML = '<div style="color:var(--text-tertiary);font-size:12px;padding:4px 0;">No messages yet. Type below to start.</div>';
      return;
    }

    listEl.innerHTML = pin.messages.map(msg => {
      const initials = (msg.author || 'You').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
      const color    = _authorColor(msg.author);
      const time     = _fmtTime(msg.ts);
      const body     = _renderText(msg.text);
      const isOwn    = msg.author === _myNameNow();
      return `
        <div style="display:flex;gap:8px;align-items:flex-start;" data-msg-id="${msg.id}">
          <div style="width:28px;height:28px;border-radius:50%;background:${color};color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0;font-family:system-ui;">${initials}</div>
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:baseline;gap:6px;margin-bottom:2px;">
              <span style="font-size:12px;font-weight:600;color:var(--text-primary,#111827);">${_esc(msg.author)}</span>
              <span style="font-size:10.5px;color:var(--text-tertiary,#9ca3af);">${time}</span>
              ${isOwn ? `<button onclick="Comments._deleteMsg('${pinId}','${msg.id}')" title="Delete" style="margin-left:auto;background:none;border:none;cursor:pointer;color:var(--text-tertiary);font-size:13px;line-height:1;padding:0 2px;opacity:0;transition:opacity 0.15s;" class="msg-del-btn" onmouseenter="this.style.opacity=1" onmouseleave="this.style.opacity=0">×</button>` : ''}
            </div>
            <div style="font-size:12.5px;color:var(--text-secondary,#374151);line-height:1.55;word-break:break-word;">${body}</div>
          </div>
        </div>`;
    }).join('');

    // Scroll to bottom
    listEl.scrollTop = listEl.scrollHeight;
  }

  function _deleteMsg(pinId, msgId) {
    const list = _load();
    const pin  = list.find(p => p.id === pinId);
    if (!pin) return;

    if (_useCloud() && !String(msgId).startsWith('m-')) {
      _api().comments.delete(_getFileId(), msgId).catch(e => {
        console.warn('[Comments] Cloud message delete failed', e.message);
      });
    }

    pin.messages = pin.messages.filter(m => m.id !== msgId);
    if (!pin.messages.length) { _deletePin(pinId); return; }
    _save(list);
    renderAllPins();
    _renderThread(pinId);
  }

  // ── Text helpers ──────────────────────────────────────────────────────────

  function _esc(s) {
    return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function _renderText(text) {
    // Escape first, then highlight @mentions
    return _esc(text)
      .replace(/@([A-Za-z0-9_]+)/g, '<span style="color:var(--accent,#7c3aed);font-weight:600;">@$1</span>');
  }

  function _fmtTime(ts) {
    const d   = new Date(ts);
    const now = Date.now();
    const diff = now - ts;
    if (diff < 60000)   return 'just now';
    if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
    if (diff < 86400000) return Math.floor(diff / 3600000) + 'h ago';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function _authorColor(name) {
    const colors = ['#7c3aed','#2563eb','#0891b2','#059669','#d97706','#dc2626','#db2777','#7c3aed'];
    let hash = 0;
    for (const c of String(name||'')) hash = (hash * 31 + c.charCodeAt(0)) & 0xffffffff;
    return colors[Math.abs(hash) % colors.length];
  }

  // ── Canvas click handler ──────────────────────────────────────────────────

  function _onCanvasClick(e) {
    if (!_active) return;
    const surface = document.getElementById('canvas-surface');
    if (!surface) return;

    // Click on a pin — let pin handler run instead
    if (e.target.closest('.comment-pin')) return;

    const rect = surface.getBoundingClientRect();
    const xPx  = e.clientX - rect.left;
    const yPx  = e.clientY - rect.top;
    const xPct = (xPx / surface.offsetWidth)  * 100;
    const yPct = (yPx / surface.offsetHeight) * 100;

    const pinId = _createPin(xPct, yPct);
    renderAllPins();

    // Find the newly created pin DOM and open thread on it
    const pinDom = document.querySelector(`.comment-pin[data-pin-id="${pinId}"]`);
    openThread(pinId, pinDom);
  }

  // ── Init ──────────────────────────────────────────────────────────────────

  function init() {
    // Wire comment mode button
    const modeBtn = document.getElementById('btn-comment-mode');
    if (modeBtn) modeBtn.addEventListener('click', toggle);

    // Canvas surface click
    const surface = document.getElementById('canvas-surface');
    if (surface) surface.addEventListener('click', _onCanvasClick);

    // Thread close button
    const closeBtn = document.getElementById('comment-thread-close');
    if (closeBtn) closeBtn.addEventListener('click', () => { closeThread(); if (_active) setMode(false); });

    // Resolve button
    const resolveBtn = document.getElementById('comment-resolve-btn');
    if (resolveBtn) {
      resolveBtn.addEventListener('click', () => {
        if (!_openPinId) return;
        const list = _load();
        const pin  = list.find(p => p.id === _openPinId);
        if (pin) _resolvePin(_openPinId, !pin.resolved);
      });
    }

    // Reply send
    const sendBtn  = document.getElementById('comment-reply-btn');
    const inputEl  = document.getElementById('comment-reply-input');

    function _sendReply() {
      const text = inputEl?.value.trim();
      if (!text || !_openPinId) return;
      _addMessage(_openPinId, text);
      if (inputEl) inputEl.value = '';
    }

    if (sendBtn)  sendBtn.addEventListener('click', _sendReply);
    if (inputEl) {
      inputEl.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); _sendReply(); }
        if (e.key === 'Escape') { closeThread(); if (_active) setMode(false); }
      });
    }

    // Keyboard: C to toggle, Escape to exit
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && _active) { setMode(false); return; }
      if (e.key === 'c' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;
        toggle();
      }
    });

    // Click outside thread to close
    document.addEventListener('click', e => {
      if (!_openPinId) return;
      const thread = document.getElementById('comment-thread');
      if (thread && !thread.contains(e.target) && !e.target.closest('.comment-pin')) {
        closeThread();
      }
    }, true);

    // Settings toggles
    const showPinsChk    = document.getElementById('s-comment-pins');
    const showResolvedChk = document.getElementById('s-show-resolved');
    if (showPinsChk)     showPinsChk.addEventListener('change',     () => renderAllPins());
    if (showResolvedChk) showResolvedChk.addEventListener('change', () => renderAllPins());

    // Re-render pins when canvas redraws
    if (window.State && State.on) {
      State.on('elements', () => renderAllPins());
    }

    // Cloud file ready / realtime comment events
    window.addEventListener('more:cloud-file-ready', () => { _refreshPins(); });
    if (typeof Realtime !== 'undefined') {
      const onCommentEvent = () => { _refreshPins(); };
      Realtime.on('comment:new',      onCommentEvent);
      Realtime.on('comment:deleted',   onCommentEvent);
      Realtime.on('comment:resolved',  onCommentEvent);
    }

    // Initial load
    _refreshPins();
  }

  return { init, toggle, isActive, setMode, renderAllPins, openThread, closeThread, _deleteMsg };

})();