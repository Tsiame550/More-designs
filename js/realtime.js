/**
 * realtime.js — more Design Tool
 *
 * WebSocket client for the backend /ws relay (src/lib/wsRelay.js).
 * Used for cloud-file collaboration: presence, cursors, deltas, comments, notifications.
 *
 * Depends on: more-api-client.js (optional), api-bridge.js (for fileId + token)
 */

const Realtime = (() => {

  const TOKEN_KEY = 'more_api_token';

  let _ws         = null;
  let _fileId     = null;
  let _joined     = false;
  let _handlers   = {};
  let _reconnect  = null;

  function _wsUrl() {
    if (typeof window !== 'undefined') {
      if (window._more_WS_URL) return String(window._more_WS_URL);
      const meta = document.querySelector('meta[name="more-ws"]');
      if (meta && meta.content) return meta.content.replace(/\/$/, '');
    }
    const base = (typeof window !== 'undefined' && window._more_API_BASE)
      ? window._more_API_BASE
      : 'http://localhost:3001';
    return base.replace(/^http/i, 'ws').replace(/\/$/, '') + '/ws';
  }

  function _token() {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  }

  function _dispatch(msg) {
    const list = _handlers[msg.type];
    if (list) list.forEach(fn => { try { fn(msg); } catch (e) { console.warn('[Realtime]', e); } });
    const any = _handlers['*'];
    if (any) any.forEach(fn => { try { fn(msg); } catch (e) { console.warn('[Realtime]', e); } });
  }

  function connect(fileId) {
    const token = _token();
    if (!fileId || !token) return;
    if (_fileId === fileId && _ws && (_ws.readyState === WebSocket.OPEN || _ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    disconnect(false);
    _fileId = fileId;
    _joined = false;

    try {
      _ws = new WebSocket(_wsUrl());
    } catch (e) {
      console.warn('[Realtime] WebSocket create failed:', e.message);
      _scheduleReconnect();
      return;
    }

    _ws.onopen = () => {
      _ws.send(JSON.stringify({ type: 'join', fileId, token }));
    };

    _ws.onmessage = (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.type === 'joined') {
        _joined = true;
        window.dispatchEvent(new CustomEvent('more:realtime:joined', { detail: msg }));
      }
      if (msg.type === 'error') {
        console.warn('[Realtime] Server error:', msg.message);
      }
      _dispatch(msg);
    };

    _ws.onclose = () => {
      _joined = false;
      if (_fileId) _scheduleReconnect();
    };

    _ws.onerror = () => { /* onclose handles reconnect */ };
  }

  function _scheduleReconnect() {
    clearTimeout(_reconnect);
    if (!_fileId) return;
    _reconnect = setTimeout(() => {
      if (_fileId) connect(_fileId);
    }, 5000);
  }

  function disconnect(clearFile = true) {
    clearTimeout(_reconnect);
    _joined = false;
    if (clearFile) _fileId = null;
    if (_ws) {
      try { _ws.close(); } catch (_) {}
      _ws = null;
    }
  }

  function send(msg) {
    if (!_ws || _ws.readyState !== WebSocket.OPEN || !_joined) return false;
    try {
      _ws.send(JSON.stringify(msg));
      return true;
    } catch {
      return false;
    }
  }

  function on(type, fn) {
    if (!_handlers[type]) _handlers[type] = [];
    _handlers[type].push(fn);
    return () => {
      _handlers[type] = (_handlers[type] || []).filter(f => f !== fn);
    };
  }

  function isConnected() {
    return !!(_ws && _ws.readyState === WebSocket.OPEN && _joined);
  }

  function getFileId() { return _fileId; }

  return { connect, disconnect, send, on, isConnected, getFileId };

})();

if (typeof window !== 'undefined') window.Realtime = Realtime;
