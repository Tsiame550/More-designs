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
  let lastState='',refreshId=0,busy=false;
  const notice=document.getElementById('slackReconnectNotice');
  const details=document.getElementById('slackConnectionDetails');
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
      credentials: 'include',
      cache: 'no-store'
    });
    const data = await response.json().catch(() => ({}));
    owner.assertCurrent();
    if (!response.ok) throw new Error(data.error || 'Slack request failed');
    return data;
  }

  function showNotice(message='') {
    if(!notice)return;
    notice.hidden=!message;
    document.getElementById('slackReconnectMessage').textContent=message;
  }
  document.getElementById('slackReviewConnection')?.addEventListener('click',()=>{
    document.getElementById('menuConnect').open=true;
    document.getElementById('slackConnectionMenu').open=true;
    connect.focus();
  });
  async function refresh() {
    const revision=++refreshId;
    window.moreFlowSlackConnected = undefined;
    const data = await request('/flow/slack/connection');
    if(revision!==refreshId)return null;
    hasConnection = (data.installed??data.connected) === true;
    check.disabled = !hasConnection;
    window.moreFlowSlackConnected = data.connected===true;
    status.textContent = data.reconnect_required
      ? 'Slack access has expired or been revoked. Reconnect to resume Slack actions.' : data.connected
      ? 'Connected to ' + data.team_name
      : 'No Slack workspace connected.';
    const attention=data.reconnect_required?'Reconnect Slack to resume affected workflows.':
      data.last_error==='permissions_required'||data.missing_scopes?.includes('channels:read')?'Reconnect Slack to grant channel browsing permission.':
      data.last_error==='configuration_error'?'Slack access refresh needs an administrator’s attention.':
      data.health==='degraded'?'Slack could not refresh access. Check the connection or try again later.':'';
    showNotice(attention);
    if(details)details.textContent=hasConnection?[
      data.automatic_refresh?'Access refreshes automatically.':data.token_expires_at?
        'Reconnect Slack to restore automatic access refresh.':'This connection has no scheduled token expiry.',
      Array.isArray(data.scopes)&&data.scopes.length?'Permissions: '+data.scopes.join(', ')+'.':'',
      data.checked_at?'Last verified: '+new Date(data.checked_at).toLocaleString()+'.':''
    ].filter(Boolean).join(' '):'';
    connect.textContent = hasConnection ? 'Reconnect Slack' : 'Connect Slack';
    disconnect.disabled = !hasConnection;
    const state=JSON.stringify([data.connected,data.health,data.updated_at]);
    if(lastState&&lastState!==state)window.dispatchEvent(new Event('more-flow-slack-changed'));
    lastState=state;
    return data;
  }

  check.addEventListener('click', async () => {
    if(busy)return;busy=true;
    check.disabled = true;connect.disabled = true;disconnect.disabled = true;
    status.textContent = 'Checking Slack access without sending a message…';
    try {
      const result = await request('/flow/slack/connection/check', 'POST');
      const data=await refresh();
      const changed=result.status==='unauthorized'&&data?.connected===true;
      if(!changed){
        if(result.status==='not_connected')hasConnection=false;
        window.moreFlowSlackConnected=result.ok===true?true:
          result.status==='unauthorized'||result.status==='not_connected'?false:undefined;
      }
      status.textContent=changed?'The Slack connection changed during this check. Check access again.':result.message;
      window.dispatchEvent(new Event('more-flow-slack-changed'));
    } catch(error) {
      window.moreFlowSlackConnected = undefined;status.textContent = error.message;
      window.dispatchEvent(new Event('more-flow-slack-changed'));
    } finally {
      busy=false;
      check.disabled = !hasConnection;connect.disabled = false;disconnect.disabled = !hasConnection;
    }
  });

  connect.addEventListener('click', async () => {
    if(busy)return;busy=true;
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
      connect.disabled = false;busy=false;
    }
  });

  disconnect.addEventListener('click', async () => {
    if(busy)return;
    if (!confirm('Disconnect this Slack workspace from MORE Flow?')) return;
    busy=true;disconnect.disabled = true;
    try {
      await request('/flow/slack/connection', 'DELETE');
      await refresh();
      window.dispatchEvent(new Event('more-flow-slack-changed'));
    } catch (error) {
      status.textContent = error.message;
      disconnect.disabled = false;
    } finally {busy=false;}
  });

  const outcome = new URL(location.href).searchParams.get('slack');
  if (outcome) {
    const clean=new URL(location.href);clean.searchParams.delete('slack');
    history.replaceState(null, '', clean.pathname+clean.search+clean.hash);
  }
  await refresh().catch(error => { status.textContent = error.message; });
  if(outcome==='failed'||outcome==='denied')status.textContent=
    (outcome==='failed'?'Slack authorization failed. ':'Slack authorization was cancelled. ')+status.textContent;
  // Read stored health only; polling never calls a provider or posts a message.
  const refreshIfVisible=()=>{if(!document.hidden&&!busy)refresh().catch(()=>{});};
  window.addEventListener('focus',refreshIfVisible);
  document.addEventListener('visibilitychange',refreshIfVisible);
  setInterval(refreshIfVisible,60000);
})();
