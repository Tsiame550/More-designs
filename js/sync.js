/**
 * sync.js — more Design Tool
 * Production-grade real-time collaboration engine.
 *
 * Architecture:
 *   • BroadcastChannel  — zero-latency sync across tabs in the same browser/origin
 *   • WebRTC (PeerJS)   — peer-to-peer sync across devices
 *   • LocalStorage signaling fallback — when PeerJS broker is unreachable,
 *     peers discover each other via a shared localStorage key + storage events.
 *   • Room ID — encoded in URL hash (#room=<id>). Share the URL to invite.
 *
 * Collab fixes applied (v2):
 *   FIX-C1 — Delta-only patches: track dirty element IDs, broadcast only changed elements
 *   FIX-C2 — One-sided state exchange: only the joining peer requests state (no echo storm)
 *   FIX-C3 — Peer heartbeat: ping every 5s, evict peers silent for 15s (no ghost avatars)
 *   FIX-C4 — Cursor coordinates in canvas surface space (zoom-independent)
 *   FIX-C5 — Offline queue: buffer patches while disconnected, replay on reconnect
 */

const Sync = (/** Initialize the sync module in its private scope. */ function () {

  const PEERJS_BROKERS = [
    { host: '0.peerjs.com',  port: 443, path: '/',        secure: true },
    { host: 'peerjs.com',    port: 443, path: '/peerjs',  secure: true },
  ];

  /** Compute broker peer options. Returns opts. */
  function _brokerPeerOptions(brokerCfg) {
    const opts = { ...brokerCfg, debug: 0 };
    const turns = typeof window !== 'undefined' && window._more_TURN;
    if (Array.isArray(turns) && turns.length) {
      opts.config = {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          ...turns.map(/** Build a result with urls. */ u => ({ urls: u })),
        ],
      };
    }
    return opts;
  }
  const PEERJS_SOURCES = [
    'js/vendor/peerjs.min.js',
    'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js',
    'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js',
  ];

  const BC_CHANNEL     = 'more_sync';
  const LS_SIGNAL_KEY  = 'more_signal_';
  const LS_SIGNAL_TTL  = 8000;
  const SIGNAL_POLL_MS = 1200;

  const MSG_PATCH         = 'patch';
  const MSG_FULL          = 'full';
  const MSG_REQUEST_STATE = 'request_state'; // FIX-C2
  const MSG_CURSOR        = 'cursor';
  const MSG_META          = 'meta';
  const MSG_PRESENCE      = 'presence';
  const MSG_PING          = 'ping';
  const MSG_PONG          = 'pong';

  const CURSOR_TTL            = 3000;
  const DEBOUNCE_MS           = 80;
  const HEARTBEAT_INTERVAL_MS = 5000;  // FIX-C3
  const HEARTBEAT_TIMEOUT_MS  = 15000; // FIX-C3

  const PEER_COLORS = [
    '#3B82F6','#8B5CF6','#000000','#10B981',
    '#F59E0B','#EF4444','#06B6D4','#84CC16',
  ];

  // ── State ─────────────────────────────────────────────────────────────────
  let _roomId         = null;
  let _myPeerId       = null;
  let _myName         = _loadMyName();
  let _myColor        = null;
  let _peer           = null;
  let _connections    = {};
  let _presence       = {};
  let _bc             = null;
  let _active         = false;
  let _isMuted        = false;
  let _peerJsLoaded   = false;
  let _brokerOk       = false;
  /** @type {'webrtc'|'local'|'cloud'} */
  let _collabMode     = 'local';
  let _p2pFailToastShown = false;
  let _p2pRetryable   = false;
  let _signalTimer    = null;
  let _heartbeatTimer = null; // FIX-C3

  // FIX-C1: dirty sets for delta patches
  let _dirtyIds     = new Set();
  let _dirtyDeleted = new Set();
  let _debounceTimer = null;

  // FIX-C5: offline queue
  let _offlineQueue    = [];
  const OFFLINE_QUEUE_MAX = 50;

  let _cursors   = {};
  let _cursorEls = {};

  // Cloud WebSocket relay (when editing a signed-in cloud file)
  let _cloudUserId = null;
  let _cloudActive = false;

  // ── Name persistence ──────────────────────────────────────────────────────
  /** Load my name. Returns the result of _randomName. */
  function _loadMyName() {
    try { return localStorage.getItem('more_my_name') || _randomName(); } catch(e) { return _randomName(); }
  }
  /** Save my name. Updates browser storage. */
  function _saveMyName(n) {
    try { localStorage.setItem('more_my_name', n); } catch(e) {}
  }
  /** Compute random name. */
  function _randomName() {
    const adj  = ['Swift','Bold','Calm','Keen','Neat','Wise','Bright','Sharp'];
    const noun = ['Fox','Bear','Wolf','Hawk','Lynx','Puma','Crane','Raven'];
    return adj[Math.random()*adj.length|0] + noun[Math.random()*noun.length|0];
  }

  // ── Room utilities ────────────────────────────────────────────────────────
  /** Generate room id. */
  function _genRoomId() {
    return Math.random().toString(36).slice(2,8) + Math.random().toString(36).slice(2,8);
  }
  /** Compute room from hash. Returns the value selected by the condition. */
  function _roomFromHash() {
    const m = window.location.hash.match(/[#&]room=([a-z0-9]+)/i);
    return m ? m[1] : null;
  }
  /** Set hash. */
  function _setHash(id) {
    // Preserve #file=<id> (and any other hash params). Replacing the whole hash
    // with only #room= races ApiBridge open-from-URL (Library Use/Remix, dashboard).
    const raw = (window.location.hash || '').replace(/^#/, '');
    const map = {};
    raw.split('&').forEach(/** Update map.part, map from raw.split. */ function (part) {
      if (!part) return;
      const eq = part.indexOf('=');
      if (eq === -1) map[part] = '';
      else map[part.slice(0, eq)] = decodeURIComponent(part.slice(eq + 1));
    });
    map.room = id;
    const parts = [];
    if (map.file) parts.push('file=' + encodeURIComponent(map.file));
    parts.push('room=' + encodeURIComponent(map.room));
    Object.keys(map).forEach(/** Apply encodeURIComponent to this entry. */ function (k) {
      if (k === 'file' || k === 'room') return;
      parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(map[k]));
    });
    const h = '#' + parts.join('&');
    if (window.location.hash !== h) history.replaceState(null, '', h);
  }

  // ── Identity helpers ──────────────────────────────────────────────────────
  /** Compute color for peer. Returns from PEER_COLORS. */
  function _colorForPeer(pid) {
    let h = 0;
    for (let i = 0; i < pid.length; i++) h = (h*31 + pid.charCodeAt(i))|0;
    return PEER_COLORS[Math.abs(h) % PEER_COLORS.length];
  }
  /** Compute initials. Returns the value selected by the condition. */
  function _initials(name) {
    const p = name.trim().split(/\s+/);
    return p.length >= 2 ? (p[0][0]+p[1][0]).toUpperCase() : name.slice(0,2).toUpperCase();
  }
  /** Compute my presence. Returns an object containing peerId, name, color, initials. */
  function _myPresence() {
    return { peerId: _myPeerId, name: _myName, color: _myColor, initials: _initials(_myName) };
  }

  // ── PeerJS loader (local vendor first, then CDNs) ───────────────────────
  /** Load peer js. Returns the result of trySource. */
  function _loadPeerJs() {
    if (window.Peer || _peerJsLoaded) return Promise.resolve();

    /** Compute try source. Returns a new Promise value. */
    function trySource(idx) {
      if (idx >= PEERJS_SOURCES.length) {
        return Promise.reject(new Error('All PeerJS sources failed — using localStorage signaling only'));
      }
      const src = PEERJS_SOURCES[idx];
      return new Promise(/** Connect completion and rejection for the try source promise. */ (resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.onload = /** Compute s.onload. */ () => { _peerJsLoaded = true; resolve(); };
        s.onerror = /** Compute s.onerror. */ () => {
          s.remove();
          trySource(idx + 1).then(resolve, reject);
        };
        document.head.appendChild(s);
      });
    }

    return trySource(0);
  }

  // ── Message helpers ───────────────────────────────────────────────────────
  /** Notify p2p degraded. */
  function _notifyP2pDegraded(reason) {
    _p2pRetryable = !_cloudActive;
    const liveEl = document.getElementById('live-sync');
    if (liveEl) {
      liveEl.title = reason + (_p2pRetryable ? ' — click to retry P2P' : '');
      liveEl.style.cursor = _p2pRetryable ? 'pointer' : '';
    }
    if (!_p2pFailToastShown && typeof UI !== 'undefined') {
      _p2pFailToastShown = true;
      UI.showToast?.(
        _p2pRetryable
          ? 'Cross-device P2P unavailable — same-browser tabs still sync. Click the sync badge to retry.'
          : reason,
        7000
      );
    }
  }

  /** Set collab mode. */
  function _setCollabMode(mode, reason) {
    _collabMode = mode;
    if (typeof UI === 'undefined') return;
    const liveEl = document.getElementById('live-sync');
    if (mode === 'webrtc') {
      _p2pRetryable = false;
      _p2pFailToastShown = false;
      UI.setSyncState('synced');
      if (liveEl) { liveEl.style.cursor = ''; if (reason) liveEl.title = reason; }
    } else if (mode === 'cloud') {
      _p2pRetryable = false;
      UI.setSyncState('synced');
      if (liveEl) { liveEl.style.cursor = ''; if (reason) liveEl.title = reason; }
    } else {
      UI.setSyncState('local');
      if (reason && /P2P|brokers unreachable|unavailable/i.test(reason)) {
        _notifyP2pDegraded(reason);
      } else if (liveEl && reason) {
        liveEl.title = reason;
        liveEl.style.cursor = '';
      }
    }
  }

  /** Retry p2 p. Returns the result of _initWebRTC.catch. */
  function retryP2P() {
    if (_cloudActive || _collabMode === 'webrtc') return;
    _p2pFailToastShown = false;
    _brokerOk = false;
    if (_peer) {
      try { _peer.destroy(); } catch (_) {}
      _peer = null;
    }
    if (typeof UI !== 'undefined') UI.showToast?.('Retrying cross-device P2P…', 3000);
    return _initWebRTC().catch(/** Handle a rejected retry p2 p operation. */ e => console.warn('[Sync] P2P retry failed:', e));
  }

  /** Connect p2p retry. */
  function _wireP2pRetry() {
    const liveEl = document.getElementById('live-sync');
    if (!liveEl || liveEl._p2pRetryWired) return;
    liveEl._p2pRetryWired = true;
    liveEl.addEventListener('click', /** Handle click for liveEl; run retryP2P. */ () => {
      if (_p2pRetryable && _collabMode === 'local' && !_cloudActive) retryP2P();
    });
  }

  /** Read collab mode. Returns collab mode. */
  function getCollabMode() { return _collabMode; }

  /** Check whether peers. */
  function _hasPeers() {
    return !!_bc || Object.values(_connections).some(/** Select c.open. */ c => c.open);
  }

  /** Compute msg. Returns an object containing type, payload, peerId. */
  function _msg(type, payload) {
    return { type, payload, peerId: _myPeerId };
  }

  /** Compute broadcast. */
  function _broadcast(msg) {
    if (_isMuted) return;
    if (_bc) { try { _bc.postMessage(msg); } catch(e) {} }
    Object.values(_connections).forEach(/** Apply conn.send to this entry. */ conn => {
      if (conn.open) { try { conn.send(msg); } catch(e) {} }
    });
    _relayToCloud(msg);
  }

  /** Compute relay to cloud. */
  function _relayToCloud(msg) {
    if (!_cloudActive || typeof Realtime === 'undefined') return;
    switch (msg.type) {
      case MSG_CURSOR:
        Realtime.send({ type: 'cursor', x: msg.payload.x, y: msg.payload.y, nodeId: msg.payload.nodeId });
        break;
      case MSG_PRESENCE:
        if (msg.payload && !msg.payload.left) {
          Realtime.send({
            type: 'presence',
            name:   msg.payload.name,
            avatar: msg.payload.initials,
            color:  msg.payload.color,
          });
        }
        break;
      case MSG_PATCH:
        Realtime.send({ type: 'delta', patch: msg.payload });
        break;
      default:
        break;
    }
  }

  /** Handle cloud message. */
  function _handleCloudMessage(msg) {
    if (!msg || !msg.type) return;
    const uid = msg.userId;
    if (uid && uid === _cloudUserId) return;

    switch (msg.type) {
      case 'joined':
        _cloudUserId = msg.userId;
        _cloudActive = true;
        (msg.peers || []).forEach(/** Apply _addPresence and _initials to this entry. */ p => {
          _addPresence({
            peerId:   p.userId,
            name:     p.name,
            color:    p.color,
            initials: _initials(p.name || '?'),
          });
        });
        Realtime.send({
          type: 'presence',
          name:   _myName,
          avatar: _initials(_myName),
          color:  _myColor,
        });
        break;

      case 'peer:join':
        _addPresence({
          peerId:   msg.userId,
          name:     msg.name,
          color:    msg.color,
          initials: _initials(msg.name || '?'),
        });
        break;

      case 'peer:leave':
        _removePresence(msg.userId);
        break;

      case 'cursor':
        _updateCursor(msg.userId, { x: msg.x, y: msg.y, label: msg.name });
        break;

      case 'delta':
        if (msg.patch) _applyPatch(msg.patch);
        break;

      case 'presence':
        _addPresence({
          peerId:   msg.userId,
          name:     msg.name,
          color:    msg.color,
          initials: msg.avatar || _initials(msg.name || '?'),
        });
        break;

      default:
        break;
    }
  }

  /** Initialize cloud relay. */
  function _initCloudRelay() {
    if (typeof Realtime === 'undefined') return;

    ['joined', 'peer:join', 'peer:leave', 'cursor', 'delta', 'presence'].forEach(/** Apply Realtime.on to this entry. */ type => {
      Realtime.on(type, _handleCloudMessage);
    });

    window.addEventListener('more:realtime:joined', /** Handle more:realtime:joined for window; run _setCollabMode. */ () => {
      _cloudActive = true;
      _setCollabMode('cloud', 'Cloud file — collaborators sync via server');
    });

    window.addEventListener('more:cloud-file-ready', /** Handle more:cloud-file-ready for window; run Realtime.connect. */ () => {
      if (typeof ApiBridge !== 'undefined' && ApiBridge.fileId) {
        Realtime.connect(ApiBridge.fileId);
      }
    });
  }

  /** Send to. */
  function _sendTo(conn, msg) {
    if (_isMuted) return;
    try { if (conn && conn.open) conn.send(msg); } catch(e) {}
  }

  // ── Full state ────────────────────────────────────────────────────────────
  /** Build full state. Returns the value selected by the condition. */
  function _buildFullState() {
    const base = {
      elements:    State.getAllElements(),
      layerOrder:  State.getLayerOrder(),
      fileName:    State.get('fileName'),
      frameWidth:  State.get('frameWidth'),
      frameHeight: State.get('frameHeight'),
      framePreset: State.get('framePreset'),
      tokens:      State.get('tokens'),
    };
    return (typeof CanvasFeatures !== 'undefined')
      ? CanvasFeatures.buildExtendedSyncState(base)
      : base;
  }

  /** Apply full state. */
  function _applyFullState(data) {
    _mute(/** Complete _mute; run State.loadSnapshot and BrandKitsUI.syncActiveFromState. */ () => {
      State.loadSnapshot(data);
      if (data.fileName)    State.set('fileName',    data.fileName);
      if (data.frameWidth)  State.set('frameWidth',  data.frameWidth);
      if (data.frameHeight) State.set('frameHeight', data.frameHeight);
      if (data.framePreset) State.set('framePreset', data.framePreset);
      if (data.tokens)      State.set('tokens',      data.tokens);
      if (data.brandKitId !== undefined) State.set('brandKitId', data.brandKitId || null);
      if (data.brandKitLabel !== undefined) State.set('brandKitLabel', data.brandKitLabel || '');
      if (typeof BrandKitsUI !== 'undefined' && BrandKitsUI.syncActiveFromState) {
        BrandKitsUI.syncActiveFromState();
      }
      if (typeof CanvasFeatures !== 'undefined') CanvasFeatures.applyExtendedSyncState(data);
      Canvas.renderAll();
      if (typeof Panel !== 'undefined' && Panel.refresh) Panel.refresh();
      if (typeof CanvasFeatures !== 'undefined') {
        CanvasFeatures.refreshFingerprints();
        CanvasFeatures.refreshFieldFingerprints?.();
      }
    });
  }

  // ── FIX-C1: Delta patch builder ───────────────────────────────────────────
  /** Build delta patch. Returns an object containing updated, deleted, layerOrder. */
  function _buildDeltaPatch() {
    const elements   = State.peekElements ? State.peekElements() : State.getAllElements();
    const layerOrder = State.getLayerOrder();
    const updated    = [];

    _dirtyIds.forEach(/** Collect this entry in updated. */ id => {
      const el = elements[id];
      if (el) updated.push({ id, props: JSON.parse(JSON.stringify(el)) });
    });

    const deleted = [..._dirtyDeleted].filter(/** Exclude elements.id. */ id => !elements[id]);

    _dirtyIds.clear();
    _dirtyDeleted.clear();

    return { updated, deleted, layerOrder };
  }

  // ── Patch apply ──────────────────────────────────────────────────────────
  /** Apply patch. */
  function _applyPatch(patch, force) {
    if (!force && typeof CanvasFeatures !== 'undefined' && !CanvasFeatures.applyPatchWithConflictGuard(patch)) return;
    _mute(/** Complete _mute; run forEach. */ () => {
      (patch.added   || []).forEach(/** Apply State.getElement and State.addElement to this entry. */ el  => { if (!State.getElement(el.id)) State.addElement({...el,id:el.id}); });
      (patch.updated || []).forEach(/** Apply State.getElement and State.updateElement to this entry. */ ({id,props}) => {
        if (State.getElement(id)) State.updateElement(id, props);
        else State.addElement({ ...props, id });
      });
      (patch.deleted || []).forEach(/** Apply State.getElement and State.deleteElement to this entry. */ id => { if (State.getElement(id)) State.deleteElement(id); });
    });
    Canvas.renderAll();
    if (typeof Panel !== 'undefined' && Panel.refresh) Panel.refresh();
    if (typeof CanvasFeatures !== 'undefined') CanvasFeatures.refreshFingerprints();
  }

  /** Compute force apply patch. */
  function _forceApplyPatch(patch) { _applyPatch(patch, true); }

  /** Apply meta. */
  function _applyMeta(meta) {
    _mute(/** Complete _mute; run State.setProtoLinks and CanvasFeatures.applyExtendedSyncState. */ () => {
      if (meta.fileName  !== undefined) State.set('fileName',    meta.fileName);
      if (meta.frameWidth)              State.set('frameWidth',  meta.frameWidth);
      if (meta.frameHeight)             State.set('frameHeight', meta.frameHeight);
      if (meta.framePreset)             State.set('framePreset', meta.framePreset);
      if (meta.tokens)                  State.set('tokens',      meta.tokens);
      if (meta.brandKitId !== undefined) State.set('brandKitId', meta.brandKitId || null);
      if (meta.brandKitLabel !== undefined) State.set('brandKitLabel', meta.brandKitLabel || '');
      if (meta.variables)               State.set('variables',   meta.variables);
      if (meta.variableCollections)     State.set('variableCollections', meta.variableCollections);
      if (meta.textStyles)              State.set('textStyles',  meta.textStyles);
      if (Array.isArray(meta.protoLinks)) State.setProtoLinks(meta.protoLinks);
      if (meta.breakpoints) State.set('breakpoints', meta.breakpoints);
      if (meta.activeBreakpointId) State.set('activeBreakpointId', meta.activeBreakpointId);
      if (typeof CanvasFeatures !== 'undefined') CanvasFeatures.applyExtendedSyncState(meta);
    });
  }

  /** Compute mute. */
  function _mute(fn) { _isMuted = true; try { fn(); } finally { _isMuted = false; } }

  // ── Presence management ───────────────────────────────────────────────────
  /** Add presence. */
  function _addPresence(data) {
    if (!data || !data.peerId || data.peerId === _myPeerId) return;
    _presence[data.peerId] = {
      ...data,
      initials: _initials(data.name || '?'),
      lastSeen: Date.now(), // FIX-C3
    };
    _renderPresenceStack();
  }

  /** Remove presence. */
  function _removePresence(peerId) {
    delete _presence[peerId];
    _renderPresenceStack();
    const el = _cursorEls[peerId];
    if (el && el.parentNode) el.parentNode.removeChild(el);
    delete _cursorEls[peerId];
    delete _cursors[peerId];
  }

  // FIX-C3: Heartbeat — evict ghost peers that stop responding
  /** Start heartbeat. */
  function _startHeartbeat() {
    if (_heartbeatTimer) return;
    _heartbeatTimer = setInterval(/** Defer _broadcast and _msg until this scheduled callback. */ () => {
      if (!_active) return;
      _broadcast(_msg(MSG_PING, { ts: Date.now() }));
      const now = Date.now();
      Object.entries(_presence).forEach(/** Apply _removePresence and conn.close to this entry. */ ([peerId, p]) => {
        if (now - p.lastSeen > HEARTBEAT_TIMEOUT_MS) {
          console.log('[Sync] Evicting stale peer:', peerId);
          _removePresence(peerId);
          const conn = _connections[peerId];
          if (conn) { try { conn.close(); } catch(e) {} delete _connections[peerId]; }
        }
      });
    }, HEARTBEAT_INTERVAL_MS);
  }

  // ── Room pill ─────────────────────────────────────────────────────────────
  /** Update room pill. */
  function _updateRoomPill() {
    if (!_roomId) return;
    /** Apply the supplied value. */
    function _apply() {
      const pill   = document.getElementById('room-pill');
      const pillId = document.getElementById('room-pill-id');
      const sep    = document.getElementById('room-sep');
      if (!pill) return;
      if (pillId) pillId.textContent = 'Room\u00a0' + _roomId;
      pill.style.removeProperty('display');
      pill.style.display = 'inline-flex';
      if (sep) { sep.style.removeProperty('display'); sep.style.display = 'block'; }
    }
    _apply();
    requestAnimationFrame(/** Defer _apply until this scheduled callback. */ () => _apply());
    setTimeout(_apply, 300);
  }

  // ── Avatar stack renderer ─────────────────────────────────────────────────
  /** Render presence stack. */
  function _renderPresenceStack() {
    const stack = document.getElementById('presence-stack');
    if (!stack) return;
    _updateRoomPill();

    const peers = Object.values(_presence);
    // Never show the local user's nickname chip in the topbar — only remote collaborators.
    const all   = peers;
    const MAX   = 5;

    stack.innerHTML = '';
    stack.style.display = all.length ? 'flex' : 'none';
    const presenceSep = document.getElementById('presence-sep');
    if (presenceSep) presenceSep.style.display = all.length ? '' : 'none';

    const shown    = all.slice(0, MAX);
    const overflow = all.length - MAX;

    shown.forEach(/** Update av.className, av.title, av.textContent from shown. */ (p, i) => {
      const av = document.createElement('div');
      av.className   = 'avatar';
      av.title       = p.name;
      av.textContent = p.initials;
      av.style.setProperty('--avatar-bg', p.color);
      av.style.marginLeft = i > 0 ? '-6px' : '0';
      av.style.zIndex     = String(shown.length - i);
      av.style.border     = '2px solid var(--color-surface-raised, #fff)';
      av.style.transition = 'transform .15s';
      av.style.cursor     = 'default';
      av.addEventListener('mouseenter', /** Handle mouseenter for av; update av.style.transform. */ () => { av.style.transform = 'translateY(-2px) scale(1.12)'; });
      av.addEventListener('mouseleave', /** Handle mouseleave for av; update av.style.transform. */ () => { av.style.transform = ''; });
      stack.appendChild(av);
    });

    if (overflow > 0) {
      const badge = document.createElement('div');
      badge.className   = 'avatar';
      badge.title       = `${overflow} more collaborator${overflow > 1 ? 's' : ''}`;
      badge.textContent = `+${overflow}`;
      badge.style.setProperty('--avatar-bg', '#6B7280');
      badge.style.marginLeft = '-6px';
      badge.style.zIndex     = '0';
      stack.appendChild(badge);
    }

    const peerCount = peers.length;
    if (_collabMode === 'webrtc') {
      if (typeof UI !== 'undefined') UI.setSyncState('synced');
    } else if (_collabMode === 'cloud') {
      if (typeof UI !== 'undefined') UI.setSyncState('synced');
    } else {
      _setCollabMode('local', peerCount > 0
        ? `${peerCount} tab(s) in this browser — cross-device P2P unavailable`
        : 'Same-browser tab sync — share URL #room= for other tabs');
    }
    const liveEl = document.getElementById('live-sync');
    if (liveEl && peerCount > 0 && _collabMode !== 'local') {
      liveEl.title = `${peerCount} collaborator${peerCount > 1 ? 's' : ''} online`;
    }
  }

  // ── FIX-C4: Cursor rendering in surface-space coordinates ─────────────────
  /** Update cursor. */
  function _updateCursor(peerId, data) {
    if (!data) return;
    if (typeof Settings !== 'undefined' && Settings.get('showCollabCursors') === false) {
      if (_cursorEls[peerId]) _cursorEls[peerId].style.display = 'none';
      return;
    }
    _cursors[peerId] = { ...data, lastSeen: Date.now() };

    // Render into canvas-surface so coordinates are zoom-agnostic
    const surface = document.getElementById('canvas-surface');
    if (!surface) return;

    let el = _cursorEls[peerId];
    if (!el) {
      const pres  = _presence[peerId];
      const color = pres ? pres.color : _colorForPeer(peerId);
      const name  = pres ? pres.name  : (data.label || 'Guest');

      el = document.createElement('div');
      el.className = 'sync-cursor';
      el.style.cssText = 'position:absolute;pointer-events:none;z-index:9999;' +
        'display:flex;flex-direction:column;align-items:flex-start;gap:2px;' +
        'transition:left 0.06s linear,top 0.06s linear;';

      const arrow = document.createElementNS('http://www.w3.org/2000/svg','svg');
      arrow.setAttribute('width','16'); arrow.setAttribute('height','20');
      arrow.setAttribute('viewBox','0 0 16 20');
      const path = document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d','M0 0 L0 16 L4 12 L8 20 L10 19 L6 11 L12 11 Z');
      path.setAttribute('fill', color);
      path.setAttribute('stroke','white');
      path.setAttribute('stroke-width','1');
      arrow.appendChild(path);

      const lbl = document.createElement('span');
      lbl.style.cssText = `background:${color};color:#fff;font-size:10px;` +
        'font-family:Inter,system-ui,sans-serif;padding:1px 5px;border-radius:3px;' +
        'white-space:nowrap;margin-top:2px;box-shadow:0 1px 3px rgba(0,0,0,0.2);';
      lbl.textContent = name; // textContent — peer names are user input

      el.appendChild(arrow);
      el.appendChild(lbl);
      surface.appendChild(el);
      _cursorEls[peerId] = el;
    }

    el.style.left    = data.x + 'px';
    el.style.top     = data.y + 'px';
    el.style.display = 'flex';
    if (el.lastElementChild) el.lastElementChild.hidden = typeof Settings !== 'undefined' && Settings.get('showCursorLabel') === false;
    clearTimeout(el._hideTimer);
    el._hideTimer = setTimeout(/** Defer update cursor work until this scheduled callback. */ () => { if (el) el.style.display = 'none'; }, CURSOR_TTL);
  }

  /** Clean up cursors. */
  function _cleanupCursors() {
    const now = Date.now();
    Object.entries(_cursors).forEach(/** Apply el.parentNode.removeChild to this entry. */ ([peerId, c]) => {
      if (now - c.lastSeen > CURSOR_TTL + 500) {
        const el = _cursorEls[peerId];
        if (el && el.parentNode) el.parentNode.removeChild(el);
        delete _cursorEls[peerId];
        delete _cursors[peerId];
      }
    });
  }

  // ── Message handler ───────────────────────────────────────────────────────
  /** Handle message. */
  function _handleMessage(msg) {
    if (!msg || !msg.type) return;
    if (msg.peerId === _myPeerId) return;

    // FIX-C3: refresh lastSeen on any message from a known peer
    if (msg.peerId && _presence[msg.peerId]) {
      _presence[msg.peerId].lastSeen = Date.now();
    }

    switch (msg.type) {

      case MSG_FULL:
        _applyFullState(msg.payload);
        if (typeof UI !== 'undefined') UI.showToast('Canvas synced from collaborator');
        break;

      // FIX-C2: only the requester gets the full state back
      case MSG_REQUEST_STATE: {
        const requesterConn = _connections[msg.peerId];
        if (requesterConn) {
          _sendTo(requesterConn, _msg(MSG_FULL, _buildFullState()));
        } else if (_bc) {
          try { _bc.postMessage(_msg(MSG_FULL, _buildFullState())); } catch(e) {}
        }
        break;
      }

      case MSG_PATCH:
        _applyPatch(msg.payload);
        break;

      case MSG_META:
        _applyMeta(msg.payload);
        break;

      case MSG_CURSOR:
        _updateCursor(msg.peerId, msg.payload);
        break;

      case MSG_PRESENCE:
        if (msg.payload && msg.payload.left) {
          _removePresence(msg.peerId);
        } else {
          _addPresence(msg.payload);
          _broadcast(_msg(MSG_PRESENCE, _myPresence()));
        }
        break;

      case MSG_PING:
        _broadcast(_msg(MSG_PONG, { ts: Date.now() }));
        _broadcast(_msg(MSG_PRESENCE, _myPresence()));
        break;

      case MSG_PONG:
        // lastSeen updated above — nothing more needed
        break;
    }
  }

  // ── FIX-C1: State → delta patch accumulator ───────────────────────────────
  /** Handle element changed. */
  function _onElementChanged(id) {
    if (_isMuted || !_active) return;
    if (id) _dirtyIds.add(id);
    _schedulePatch();
  }

  /** Handle elements changed. */
  function _onElementsChanged() {
    if (_isMuted || !_active) return;
    // layerOrder / bulk path — only mark all when we have no targeted dirties yet
    if (!_dirtyIds.size) {
      State.getLayerOrder().forEach(/** Apply _dirtyIds.add to this entry. */ id => _dirtyIds.add(id));
    }
    _schedulePatch();
  }

  /** Schedule patch. */
  function _schedulePatch() {
    clearTimeout(_debounceTimer);
    _debounceTimer = setTimeout(/** Defer _buildDeltaPatch and _msg until this scheduled callback. */ () => {
      const patch = _buildDeltaPatch();
      if (!patch.updated.length && !patch.deleted.length) return;
      const msg = _msg(MSG_PATCH, patch);
      if (!_hasPeers() && !_cloudActive) {
        // FIX-C5: no peers — buffer for replay on reconnect
        _offlineQueue.push(msg);
        if (_offlineQueue.length > OFFLINE_QUEUE_MAX) _offlineQueue.shift();
        return;
      }
      _broadcast(msg);
    }, DEBOUNCE_MS);
  }

  // FIX-C5: Flush queued patches accumulated while offline
  /** Flush offline queue. */
  function _flushOfflineQueue() {
    if (!_offlineQueue.length) return;
    console.log('[Sync] Flushing offline queue:', _offlineQueue.length, 'patches');
    const queue = _offlineQueue.splice(0);
    queue.forEach(/** Apply _broadcast to this entry. */ msg => _broadcast(msg));
  }

  /** Handle meta changed. */
  function _onMetaChanged() {
    if (_isMuted || !_active) return;
    _broadcast(_msg(MSG_META, {
      fileName:    State.get('fileName'),
      frameWidth:  State.get('frameWidth'),
      frameHeight: State.get('frameHeight'),
      framePreset: State.get('framePreset'),
      tokens:      State.get('tokens'),
      variables:   State.get('variables'),
      variableCollections: State.get('variableCollections'),
      textStyles:  State.get('textStyles'),
      protoLinks:  State.getProtoLinks ? State.getProtoLinks() : [],
      breakpoints: State.get('breakpoints'),
      activeBreakpointId: State.get('activeBreakpointId'),
      autoResponsive: State.get('autoResponsive') !== false,
    }));
  }

  // ── FIX-C4: Cursor broadcast in surface-space coords ──────────────────────
  /** Initialize cursor broadcast. */
  function _initCursorBroadcast() {
    const viewport = document.getElementById('canvas-viewport');
    if (!viewport) return;
    let t = null;
    viewport.addEventListener('mousemove', /** Handle mousemove for viewport; run clearTimeout and setTimeout. */ e => {
      if (!_active) return;
      clearTimeout(t);
      t = setTimeout(/** Defer document.getElementById and surface.getBoundingClientRect until this scheduled callback. */ () => {
        const surface = document.getElementById('canvas-surface');
        if (!surface) return;
        const rect  = surface.getBoundingClientRect();
        // Divide by CSS scale to get logical surface coordinates
        const zoom  = (typeof Canvas !== 'undefined' && Canvas.getZoom)
          ? Canvas.getZoom() / 100 : 1;
        const sx = (e.clientX - rect.left) / zoom;
        const sy = (e.clientY - rect.top)  / zoom;
        _broadcast(_msg(MSG_CURSOR, { x: sx, y: sy, label: _myName }));
      }, 30);
    });
  }

  // ── BroadcastChannel ──────────────────────────────────────────────────────
  /** Initialize broadcast channel. */
  function _initBroadcastChannel() {
    if (!window.BroadcastChannel) return;
    _bc = new BroadcastChannel(BC_CHANNEL + '_' + _roomId);
    _bc.onmessage = /** Compute bc.onmessage. Returns the result of _handleMessage. */ e => _handleMessage(e.data);
  }

  // ── LocalStorage signaling ────────────────────────────────────────────────
  /** Compute ls key. */
  function _lsKey() { return LS_SIGNAL_KEY + _roomId; }

  /** Compute ls write. Updates browser storage. */
  function _lsWrite() {
    try {
      const data = JSON.parse(localStorage.getItem(_lsKey()) || '{}');
      data[_myPeerId] = Date.now();
      localStorage.setItem(_lsKey(), JSON.stringify(data));
    } catch(e) {}
  }

  /** Compute ls read remotes. Returns an array. Updates browser storage. */
  function _lsReadRemotes() {
    try {
      const data  = JSON.parse(localStorage.getItem(_lsKey()) || '{}');
      const now   = Date.now();
      const alive = {};
      let changed = false;
      Object.entries(data).forEach(/** Update alive.id, changed from Object.entries. */ ([id, ts]) => {
        if (now - ts < LS_SIGNAL_TTL) { alive[id] = ts; }
        else { changed = true; }
      });
      if (changed) localStorage.setItem(_lsKey(), JSON.stringify(alive));
      return Object.keys(alive).filter(/** Exclude matching id and my peer id. */ id => id !== _myPeerId);
    } catch(e) { return []; }
  }

  /** Start ls signaling. */
  function _startLsSignaling() {
    _lsWrite();
    _signalTimer = setInterval(/** Defer _lsWrite and _lsReadRemotes until this scheduled callback. */ () => {
      _lsWrite();
      if (!_peer || !_peer.open) return;
      _lsReadRemotes().forEach(/** Apply _connectToPeer to this entry. */ pid => { if (!_connections[pid]) _connectToPeer(pid); });
    }, SIGNAL_POLL_MS);

    window.addEventListener('storage', /** Handle storage for window; run _lsKey and _lsReadRemotes. */ e => {
      if (e.key !== _lsKey() || !_peer || !_peer.open) return;
      _lsReadRemotes().forEach(/** Apply _connectToPeer to this entry. */ pid => { if (!_connections[pid]) _connectToPeer(pid); });
    });

    // Remove self from the signal key immediately when the tab closes,
    // so remote peers don't see a ghost entry for up to LS_SIGNAL_TTL ms.
    window.addEventListener('beforeunload', /** Handle beforeunload for window; run localStorage.getItem and _lsKey. Updates browser storage. */ () => {
      try {
        const data = JSON.parse(localStorage.getItem(_lsKey()) || '{}');
        delete data[_myPeerId];
        if (Object.keys(data).length) {
          localStorage.setItem(_lsKey(), JSON.stringify(data));
        } else {
          localStorage.removeItem(_lsKey());
        }
      } catch(_) {}
    });
  }

  // ── WebRTC / PeerJS ────────────────────────────────────────────────────────
  /** Initialize web rtc. */
  async function _initWebRTC() {
    try { await _loadPeerJs(); }
    catch (e) {
      console.warn('[Sync] PeerJS unavailable — BroadcastChannel + cloud relay only.', e.message);
      _setCollabMode('local', 'P2P unavailable — same-browser tabs and cloud files still sync');
      return;
    }

    const peerId = _roomId + '-' + Math.random().toString(36).slice(2, 7);
    _myPeerId    = peerId;
    _myColor     = _colorForPeer(peerId);

    let brokerIdx = 0;

    /** Compute try broker. */
    function _tryBroker() {
      if (brokerIdx >= PEERJS_BROKERS.length) {
        console.warn('[Sync] All brokers failed — BroadcastChannel / cloud relay only');
        _setCollabMode('local', 'P2P brokers unreachable — same-browser tabs still sync');
        return;
      }
      const cfg = PEERJS_BROKERS[brokerIdx++];
      _peer = new Peer(peerId, _brokerPeerOptions(cfg));

      const timeout = setTimeout(/** Defer _peer.destroy and _tryBroker until this scheduled callback. */ () => {
        if (!_brokerOk) { _peer.destroy(); _tryBroker(); }
      }, 6000);

      _peer.on('open', /** Handle open for _peer; run clearTimeout and _setCollabMode. */ id => {
        clearTimeout(timeout);
        _brokerOk = true;
        _setCollabMode('webrtc', 'Real-time P2P sync active');
        console.log('[Sync] Peer open:', id, 'via', cfg.host);
        _lsWrite();
        _renderPresenceStack();
        _tryConnectToRoom();
        _flushOfflineQueue(); // FIX-C5
      });

      _peer.on('connection', /** Handle connection for _peer; run _setupConnection. */ conn => _setupConnection(conn, false));

      _peer.on('error', /** Handle error for _peer; run clearTimeout and _peer.destroy. */ err => {
        // peer-unavailable means this browser is the only one in the room.
        if (err.type === 'peer-unavailable') return;
        console.warn('[Sync] Peer error:', err.type);
        if (err.type === 'network' || err.type === 'server-error') {
          clearTimeout(timeout); _peer.destroy(); _tryBroker(); return;
        }
        if (_brokerOk) _setCollabMode('local', 'P2P connection error — retrying…');
      });

      _peer.on('disconnected', /** Handle disconnected for _peer; run _setCollabMode and setTimeout. */ () => {
        if (_brokerOk) _setCollabMode('local', 'P2P disconnected — reconnecting…');
        setTimeout(/** Defer _peer.reconnect until this scheduled callback. */ () => { if (_peer && !_peer.destroyed) _peer.reconnect(); }, 3000);
      });
    }

    _tryBroker();
  }

  /** Compute try connect to room. */
  function _tryConnectToRoom() {
    const anchorId = _roomId + '-anchor';
    if (_myPeerId !== anchorId) _connectToPeer(anchorId);
    _lsReadRemotes().forEach(/** Apply _connectToPeer to this entry. */ pid => _connectToPeer(pid));
  }

  /** Compute connect to peer. */
  function _connectToPeer(pid) {
    if (!pid || _connections[pid] || pid === _myPeerId || !_peer) return;
    try {
      const conn = _peer.connect(pid, { reliable: true, serialization: 'json' });
      _setupConnection(conn, true);
    } catch(e) {}
  }

  // FIX-C2: One-sided state exchange.
  //   isOutgoing = true  → joining peer: send presence + request canvas state
  //   isOutgoing = false → host peer: send presence only; respond to MSG_REQUEST_STATE
  /** Compute setup connection. */
  function _setupConnection(conn, isOutgoing) {
    conn.on('open', /** Handle open for conn; run _sendTo and _msg. */ () => {
      _connections[conn.peer] = conn;
      console.log('[Sync] Connected to peer:', conn.peer, isOutgoing ? '(out)' : '(in)');

      _sendTo(conn, _msg(MSG_PRESENCE, _myPresence()));

      if (isOutgoing) {
        // Joining peer requests the current canvas
        _sendTo(conn, _msg(MSG_REQUEST_STATE, {}));
      }
      // Host does nothing — waits for MSG_REQUEST_STATE, responds in _handleMessage

      if (typeof UI !== 'undefined') UI.showToast('Collaborator joined');
      _lsWrite();
      _flushOfflineQueue(); // FIX-C5
    });

    conn.on('data', /** Handle data for conn; run _handleMessage. */ msg => _handleMessage(msg));

    conn.on('close', /** Handle close for conn; run _removePresence. */ () => {
      const pid = conn.peer;
      delete _connections[pid];
      _removePresence(pid);
      console.log('[Sync] Peer disconnected:', pid);
    });

    conn.on('error', /** Handle error for conn; run _removePresence. */ err => {
      const pid = conn.peer;
      delete _connections[pid];
      _removePresence(pid);
      console.warn('[Sync] Conn error:', err);
    });
  }

  // ── State subscriptions ───────────────────────────────────────────────────
  /** Subscribe to to state. */
  function _subscribeToState() {
    if (State.on) State.on('elementChanged', _onElementChanged);
    State.on('elements',    _onElementsChanged);
    State.on('layerOrder',  _onElementsChanged);
    State.on('fileName',    _onMetaChanged);
    State.on('frameWidth',  _onMetaChanged);
    State.on('frameHeight', _onMetaChanged);
    State.on('tokens',      _onMetaChanged);
    if (State.on) {
      State.on('protoLinks', _onMetaChanged);
      State.on('variables', _onMetaChanged);
    }
    if (State.subscribe) {
      State.subscribe('protoLinks', _onMetaChanged);
      State.subscribe('breakpoints', _onMetaChanged);
    }
  }

  // ── Share modal ───────────────────────────────────────────────────────────
  /** Show share modal. */
  function _showShareModal() {
    const existing = document.getElementById('sync-share-modal');
    if (existing) { existing.remove(); return; }

    const url       = window.location.origin + window.location.pathname + '#room=' + _roomId;
    const peerCount = Object.keys(_presence).length;
    const me        = _myPresence();

    const modal = document.createElement('div');
    modal.id = 'sync-share-modal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:10000;' +
      'display:flex;align-items:center;justify-content:center;padding:16px;';

    const card = document.createElement('div');
    card.style.cssText = 'background:#fff;border-radius:16px;width:460px;max-width:100%;' +
      'max-height:90vh;overflow-y:auto;box-shadow:0 24px 80px rgba(0,0,0,0.25);' +
      'font-family:Inter,system-ui,sans-serif;padding:0;';

    /** Compute el. Returns e. */
    function _el(tag, css, text) {
      const e = document.createElement(tag);
      if (css)  e.style.cssText = css;
      if (text !== undefined) e.textContent = text;
      return e;
    }

    // Header
    const hdr = _el('div','display:flex;align-items:center;justify-content:space-between;padding:20px 24px 0;margin-bottom:20px;');
    const hdrL = _el('div');
    hdrL.appendChild(_el('h2','font-size:17px;font-weight:700;color:#111827;margin:0 0 2px;','Invite to collaborate'));
    hdrL.appendChild(_el('p','font-size:12px;color:#6B7280;margin:0;','Share the link — changes sync live, peer-to-peer'));
    const closeBtn = _el('button','background:none;border:none;cursor:pointer;width:32px;height:32px;' +
      'border-radius:8px;display:flex;align-items:center;justify-content:center;color:#6B7280;font-size:20px;flex-shrink:0;','×');
    closeBtn.addEventListener('mouseenter', /** Handle mouseenter for closeBtn; update closeBtn.style.background. */ () => { closeBtn.style.background = '#F3F4F6'; });
    closeBtn.addEventListener('mouseleave', /** Handle mouseleave for closeBtn; update closeBtn.style.background. */ () => { closeBtn.style.background = ''; });
    hdr.appendChild(hdrL); hdr.appendChild(closeBtn);

    // Copy link
    const linkBox = _el('div','margin:0 24px 20px;');
    const linkInner = _el('div','background:#F8FAFC;border:2px solid #E2E8F0;border-radius:10px;padding:14px 16px;');
    linkInner.appendChild(_el('div','font-size:10px;font-weight:700;color:#64748B;text-transform:uppercase;letter-spacing:.08em;margin-bottom:8px;','Invite link'));
    const linkRow = _el('div','display:flex;gap:8px;align-items:center;');
    const urlInput = document.createElement('input');
    urlInput.readOnly = true; urlInput.value = url;
    urlInput.style.cssText = 'flex:1;background:none;border:none;outline:none;font-size:12px;color:#1E293B;font-family:monospace;cursor:text;min-width:0;';
    urlInput.addEventListener('click', /** Handle click for urlInput; run urlInput.select. */ () => urlInput.select());
    const copyBtn = _el('button','padding:8px 16px;background:#1A56DB;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:13px;font-weight:600;white-space:nowrap;flex-shrink:0;','Copy link');
    copyBtn.addEventListener('mouseenter', /** Handle mouseenter for copyBtn; update copyBtn.style.background. */ () => { copyBtn.style.background = '#1e40af'; });
    copyBtn.addEventListener('mouseleave', /** Handle mouseleave for copyBtn; update copyBtn.style.background. */ () => { copyBtn.style.background = '#1A56DB'; });
    copyBtn.addEventListener('click', /** Handle click for copyBtn; run navigator.clipboard.writeText.then and navigator.clipboard.writeText. */ () => {
      navigator.clipboard.writeText(url).then(/** Continue the show share modal workflow after completion. */ () => {
        copyBtn.textContent = '✓ Copied!'; copyBtn.style.background = '#059669';
        setTimeout(/** Defer show share modal work until this scheduled callback. */ () => { copyBtn.textContent = 'Copy link'; copyBtn.style.background = '#1A56DB'; }, 2000);
        if (typeof UI !== 'undefined') UI.showToast('Link copied! Share it to invite collaborators.');
      }, /** Continue the show share modal workflow after completion. */ () => { urlInput.select(); document.execCommand('copy'); });
    });
    linkRow.appendChild(urlInput); linkRow.appendChild(copyBtn);
    linkInner.appendChild(linkRow);
    linkBox.appendChild(linkInner);
    linkBox.appendChild(_el('p','font-size:11px;color:#94A3B8;margin:8px 0 0;text-align:center;','Anyone with this link joins your session instantly'));

    // Status badges
    const badges = _el('div','margin:0 24px 20px;display:flex;gap:8px;');
    const roomBadge = _el('div','flex:1;background:#F0FDF4;border:1px solid #BBF7D0;border-radius:8px;padding:10px 14px;');
    roomBadge.appendChild(_el('div','font-size:10px;font-weight:700;color:#15803D;text-transform:uppercase;letter-spacing:.06em;margin-bottom:3px;','Room ID'));
    roomBadge.appendChild(_el('div','font-size:14px;font-weight:700;color:#111827;font-family:monospace;letter-spacing:.08em;', _roomId));
    const statusBadge = _el('div','flex:1;background:#EFF6FF;border:1px solid #BFDBFE;border-radius:8px;padding:10px 14px;');
    statusBadge.appendChild(_el('div','font-size:10px;font-weight:700;color:#1D4ED8;text-transform:uppercase;letter-spacing:.06em;margin-bottom:3px;','Status'));
    statusBadge.appendChild(_el('div','font-size:12px;color:#374151;', _brokerOk ? 'WebRTC connected' : 'Local (same machine)'));
    badges.appendChild(roomBadge); badges.appendChild(statusBadge);

    // Who's here
    const whoSec = _el('div','margin:0 24px 20px;');
    whoSec.appendChild(_el('div','font-size:11px;font-weight:700;color:#6B7280;text-transform:uppercase;letter-spacing:.06em;margin-bottom:8px;',
      `${peerCount + 1} ${peerCount === 0 ? 'person' : 'people'} in this session`));
    const peerList = _el('div','background:#F9FAFB;border:1px solid #E5E7EB;border-radius:10px;padding:0 12px;');

    /** Compute peer row. Returns row. */
    function _peerRow(p, isMe, first) {
      const row = _el('div',`display:flex;align-items:center;gap:10px;padding:8px 0;${first ? '' : 'border-top:1px solid #F3F4F6;'}`);
      const av  = _el('div',`width:32px;height:32px;border-radius:50%;background:${p.color};display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#fff;flex-shrink:0;`, p.initials);
      const info = _el('div');
      const nameEl = _el('div','font-size:13px;font-weight:600;color:#111827;', p.name);
      if (isMe) {
        const you = _el('span','font-size:11px;color:#9CA3AF;font-weight:400;margin-left:4px;','(you)');
        nameEl.appendChild(you);
      }
      info.appendChild(nameEl);
      row.appendChild(av); row.appendChild(info);
      if (!isMe) row.appendChild(_el('span','margin-left:auto;font-size:10px;padding:2px 7px;background:#F0FDF4;color:#15803D;border-radius:999px;','online'));
      return row;
    }

    peerList.appendChild(_peerRow(me, true, true));
    Object.values(_presence).forEach(/** Apply peerList.appendChild and _peerRow to this entry. */ p => peerList.appendChild(_peerRow(p, false, false)));
    whoSec.appendChild(peerList);

    // Your name
    const nameSec = _el('div','margin:0 24px 24px;');
    nameSec.appendChild(_el('div','font-size:11px;font-weight:700;color:#6B7280;text-transform:uppercase;letter-spacing:.06em;margin-bottom:8px;','Your name'));
    const nameRow = _el('div','display:flex;gap:8px;');
    const nameInput = document.createElement('input');
    nameInput.type = 'text'; nameInput.value = _myName; nameInput.placeholder = 'Enter your name';
    nameInput.style.cssText = 'flex:1;padding:9px 12px;border:1px solid #E5E7EB;border-radius:8px;font-size:13px;color:#374151;outline:none;background:#fff;';
    nameInput.addEventListener('focus', /** Handle focus for nameInput; update nameInput.style.borderColor. */ () => { nameInput.style.borderColor = '#1A56DB'; });
    nameInput.addEventListener('blur',  /** Handle blur for nameInput; update nameInput.style.borderColor. */ () => { nameInput.style.borderColor = '#E5E7EB'; });
    const nameSave = _el('button','padding:9px 16px;background:#F3F4F6;color:#374151;border:1px solid #E5E7EB;border-radius:8px;cursor:pointer;font-size:13px;font-weight:500;','Update');
    nameSave.addEventListener('click', /** Handle click for nameSave; run setMyName and UI.showToast. */ () => {
      const n = nameInput.value.trim();
      if (!n) return;
      setMyName(n);
      if (typeof UI !== 'undefined') UI.showToast('Name updated to "' + n + '"');
      modal.remove();
    });
    nameRow.appendChild(nameInput); nameRow.appendChild(nameSave);
    nameSec.appendChild(nameRow);

    card.appendChild(hdr);
    card.appendChild(linkBox);
    card.appendChild(badges);
    card.appendChild(whoSec);
    card.appendChild(nameSec);
    modal.appendChild(card);
    document.body.appendChild(modal);

    closeBtn.addEventListener('click', /** Handle click for closeBtn; run modal.remove. */ () => modal.remove());
    modal.addEventListener('click', /** Handle click for modal; run modal.remove. */ e => { if (e.target === modal) modal.remove(); });
  }

  // ── Public API ────────────────────────────────────────────────────────────
  /** Initialize the supplied value. */
  async function init() {
    _roomId   = _roomFromHash() || _genRoomId();
    _setHash(_roomId);

    _myPeerId = _myPeerId || ('local-' + Math.random().toString(36).slice(2,8));
    _myColor  = _myColor  || _colorForPeer(_myPeerId);

    _initBroadcastChannel();
    _subscribeToState();
    _initCursorBroadcast();
    _startLsSignaling();
    _startHeartbeat(); // FIX-C3

    _initCloudRelay();

    _wireP2pRetry();
    _initWebRTC().catch(/** Handle a rejected init operation. */ e => console.warn('[Sync] WebRTC init error:', e));

    setInterval(_cleanupCursors, 2000);
    _active = true;

    _updateRoomPill();
    _renderPresenceStack();
    if (!_cloudActive) _setCollabMode('local', 'Same-browser tab sync — opening #room= URL in another tab shares edits');

    setTimeout(/** Defer _broadcast and _msg until this scheduled callback. */ () => _broadcast(_msg(MSG_PRESENCE, _myPresence())), 100);

    console.log('[Sync] Ready. Room:', _roomId, '| Name:', _myName);
  }

  /** Set my name. */
  function setMyName(n) {
    _myName = n;
    _saveMyName(n);
    _broadcast(_msg(MSG_PRESENCE, _myPresence()));
    _renderPresenceStack();
  }

  /** Read my name. Returns my name. */
  function getMyName() { return _myName; }

  /** Read room. Returns room id. */
  function getRoom()      { return _roomId; }
  /** Read peer count. Returns length from Object.keys. */
  function getPeerCount() { return Object.keys(_presence).length; }
  /** Check whether active. Returns active. */
  function isActive()     { return _active; }
  /** Read presence. Returns an object containing me, peers. */
  function getPresence()  { return { me: _myPresence(), peers: Object.values(_presence) }; }

  /** Push full state. */
  function pushFullState() {
    if (!_active) return;
    _broadcast(_msg(MSG_FULL, _buildFullState()));
  }

  return { init, getRoom, getPeerCount, isActive, isMuted: /** Check whether muted. Returns is muted. */ () => _isMuted, getPresence, getCollabMode, retryP2P, pushFullState, setMyName, getMyName, showShareModal: _showShareModal, _forceApplyPatch };

})();

globalThis.Sync = Sync;
