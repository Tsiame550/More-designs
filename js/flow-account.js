/* Resolve the authenticated owner before restoring or persisting any Flow draft. */
(function () {
  'use strict';
  const token = () => localStorage.getItem('more_api_token') || '';
  const initialToken = token();

  /** Do not let an open editor save or publish its old owner's draft under a new session. */
  function assertCurrent() {
    if (token() !== initialToken) {
      document.body.inert = true;
      location.reload();
      throw Error('Account changed. Reloading Flow.');
    }
  }

  async function resolveOwner() {
    let id = null;
    if (initialToken) {
      const base = typeof window.moreApiBase === 'function' ? window.moreApiBase() : location.origin;
      const response = await fetch(new URL('/auth/me', base), {
        headers: { Authorization: 'Bearer ' + initialToken }, signal: AbortSignal.timeout(8000),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || typeof result.user?.id !== 'string' || !result.user.id) {
        throw Error('Sign in again before opening your Flow drafts.');
      }
      id = result.user.id;
    }
    assertCurrent();
    const scope = id ? 'user:' + encodeURIComponent(id) : 'anonymous';
    const account = {
      id, storageKey: 'more.flow.v2:' + scope,
      sessionKey: name => 'more.flow.cloud.' + name + '.v2:' + scope,
      assertCurrent,
    };
    window.moreFlowAccount = account;
    return account;
  }
  window.addEventListener('storage', event => {
    if (event.key === 'more_api_token' || event.key === null) assertCurrent();
  });
  window.moreFlowAccountReady = resolveOwner();
  // The editor and cloud panels render a usable error; avoid an early unhandled rejection during script loading.
  window.moreFlowAccountReady.catch(() => {});
})();
