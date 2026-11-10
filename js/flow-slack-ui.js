(async function () {
  'use strict';

  /**
   * Slack connection UI.
   *
   * Only a short-lived OAuth URL reaches the browser. The access token is
   * encrypted and held by the MORE server, never by localStorage.
   */
  const status = document.getElementById('slackStatus');
  const connect = document.getElementById('slackConnect');
  const check = document.getElementById('slackCheck');
  let hasConnection = false;
  const disconnect = document.getElementById('slackDisconnect');
  if (!status || !connect || !disconnect || !check) return;

  const owner = await window.moreFlowAccountReady.catch(() => null);
  if (!owner) return;
  const base = typeof window.moreApiBase === 'function'
    ? window.moreApiBase() : location.origin;

  function authHeaders() {
    let token = '';
    try { token = localStorage.getItem('more_api_token') || ''; } catch (_) {}
    if (!token) throw new Error('Sign in to MORE to connect Slack.');
    return { authorization: 'Bearer ' + token };
  }

  async function request(path, method = 'GET') {
    owner.assertCurrent();
    const response = await fetch(new URL(path, base).href, {
      method,
      headers: authHeaders(),
      cache: 'no-store'
    });
    const data = await response.json().catch(() => ({}));
    owner.assertCurrent();
    if (!response.ok) throw new Error(data.error || 'Slack request failed');
    return data;
  }

  async function refresh() {
    window.moreFlowSlackConnected = undefined;
    const data = await request('/flow/slack/connection');
    hasConnection = data.connected === true;
    check.disabled = !hasConnection;
    window.moreFlowSlackConnected = hasConnection;
    status.textContent = data.connected
      ? 'Connected to ' + data.team_name
      : 'No Slack workspace connected.';
    connect.textContent = data.connected ? 'Reconnect Slack' : 'Connect Slack';
    disconnect.disabled = !data.connected;
  }

  check.addEventListener('click', async () => {
    check.disabled = true;connect.disabled = true;disconnect.disabled = true;
    status.textContent = 'Checking Slack access without sending a message…';
    try {
      const result = await request('/flow/slack/connection/check', 'POST');
      if(result.status==='not_connected')hasConnection=false;
      window.moreFlowSlackConnected = result.ok===true ? true : result.status==='unauthorized'||result.status==='not_connected' ? false : undefined;
      status.textContent = result.message;
      window.dispatchEvent(new Event('more-flow-slack-changed'));
    } catch(error) {
      window.moreFlowSlackConnected = undefined;status.textContent = error.message;
      window.dispatchEvent(new Event('more-flow-slack-changed'));
    } finally {
      check.disabled = !hasConnection;connect.disabled = false;disconnect.disabled = !hasConnection;
    }
  });

  connect.addEventListener('click', async () => {
    connect.disabled = true;
    try {
      const result = await request('/flow/slack/authorize', 'POST');
      // Restrict redirects to Slack's official OAuth endpoint.
      const destination = new URL(result.url);
      if (destination.origin !== 'https://slack.com' ||
          destination.pathname !== '/oauth/v2/authorize') {
        throw new Error('Unexpected authorization URL');
      }
      window.location.assign(destination.href);
    } catch (error) {
      status.textContent = error.message;
      connect.disabled = false;
    }
  });

  disconnect.addEventListener('click', async () => {
    if (!confirm('Disconnect this Slack workspace from MORE Flow?')) return;
    disconnect.disabled = true;
    try {
      await request('/flow/slack/connection', 'DELETE');
      await refresh();
    } catch (error) {
      status.textContent = error.message;
      disconnect.disabled = false;
    }
  });

  const outcome = new URL(location.href).searchParams.get('slack');
  if (outcome) {
    history.replaceState(null, '', location.pathname);
    if (outcome === 'failed') status.textContent = 'Slack authorization failed.';
    else if (outcome === 'denied') status.textContent = 'Slack authorization was cancelled.';
  }
  refresh().catch(error => { status.textContent = error.message; });
})();
