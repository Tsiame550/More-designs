'use strict';

/**
 * Slack connection lifecycle for MORE Flow.
 *
 * OAuth state is single-use, short-lived and bound to the authenticated MORE
 * account that initiated installation. Tokens are encrypted at rest and never
 * returned by connection endpoints or serialized into workflow definitions.
 */
const { readText } = require('./flowResponse');
const crypto = require('node:crypto');
const dns = require('node:dns').promises;
const { isPrivate } = require('./flowHttpAction');
const { v4: uuid } = require('uuid');
const db = require('./db');
const { encrypt, decrypt } = require('./secretBox');

const AUTH_URL = 'https://slack.com/oauth/v2/authorize';
const TOKEN_URL = 'https://slack.com/api/oauth.v2.access';
const POST_URL = 'https://slack.com/api/chat.postMessage';
const STATE_TTL_MS = 10 * 60 * 1000;

function configuration() {
  const clientId = process.env.MORE_SLACK_CLIENT_ID;
  const clientSecret = process.env.MORE_SLACK_CLIENT_SECRET;
  const redirectUri = process.env.MORE_SLACK_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri ||
      !redirectUri.startsWith('https://')) {
    throw new Error('Slack OAuth is not configured (HTTPS redirect required)');
  }
  return { clientId, clientSecret, redirectUri };
}

function stateHash(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

/** Initialized once at server startup; the worker only reads connections. */
async function init() {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS flow_slack_oauth_states (
      state_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS flow_slack_connections (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      team_id TEXT NOT NULL,
      team_name TEXT NOT NULL,
      token_ciphertext TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

/** Create an authorization URL without exposing client secrets to the browser. */
async function begin(userId) {
  const config = configuration();
  const state = crypto.randomBytes(32).toString('hex');
  await db.run(
    'INSERT INTO flow_slack_oauth_states (state_hash,user_id,expires_at) VALUES (?,?,?)',
    [stateHash(state), userId, new Date(Date.now() + STATE_TTL_MS).toISOString()]
  );
  const url = new URL(AUTH_URL);
  url.searchParams.set('client_id', config.clientId);
  url.searchParams.set('scope', 'chat:write,channels:read');
  url.searchParams.set('redirect_uri', config.redirectUri);
  url.searchParams.set('state', state);
  return url.href;
}

/**
 * Consume the OAuth state before exchanging the temporary authorization code.
 * DELETE ... RETURNING prevents concurrent callbacks from reusing the state.
 */
async function finish({ code, state }, deps = {}) {
  const config = configuration();
  if (typeof state !== 'string' || !/^[a-f0-9]{64}$/.test(state) ||
      typeof code !== 'string' || !code || code.length > 4096) {
    throw new Error('Invalid OAuth callback');
  }
  const row = await db.get(
    `DELETE FROM flow_slack_oauth_states
     WHERE state_hash = ? AND expires_at > NOW() RETURNING user_id`,
    [stateHash(state)]
  );
  if (!row) throw new Error('OAuth state expired or already used');

  const request = deps.fetch || fetch;
  const response = await request(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code, client_id: config.clientId, client_secret: config.clientSecret,
      redirect_uri: config.redirectUri
    }),
    redirect: 'error',
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw new Error('Slack authorization service unavailable');
  const result = JSON.parse(await readText(response));
  if (!result.ok || !String(result.access_token || '').startsWith('xoxb-') ||
      !result.scope?.split(',').includes('chat:write') || !result.team?.id) {
    throw new Error('Slack did not grant the required bot permission');
  }
  await db.run(
    `INSERT INTO flow_slack_connections
       (user_id,team_id,team_name,token_ciphertext)
     VALUES (?,?,?,?)
     ON CONFLICT (user_id) DO UPDATE SET
       team_id=EXCLUDED.team_id, team_name=EXCLUDED.team_name,
       token_ciphertext=EXCLUDED.token_ciphertext, updated_at=NOW()`,
    [row.user_id, result.team.id, String(result.team.name || 'Slack workspace').slice(0,150),
      encrypt(result.access_token)]
  );
  return { connected: true };
}

/** Public-facing metadata deliberately excludes encrypted or plaintext tokens. */
async function status(userId) {
  const row = await db.get(
    'SELECT team_id,team_name,updated_at FROM flow_slack_connections WHERE user_id=?',
    [userId]
  );
  return { connected: !!row, team_id: row?.team_id || null,
    team_name: row?.team_name || null, updated_at: row?.updated_at || null };
}

/** Removes MORE's stored credential; workspace owners can revoke in Slack. */
async function disconnect(userId) {
  await db.run('DELETE FROM flow_slack_connections WHERE user_id=?', [userId]);
}

/**
 * Send a message as the installed Slack bot. Channel IDs are explicit to avoid
 * using untrusted workflow data as a destination URL.
 */
async function sendMessage(userId, node, data, interpolate, deps = {}) {
  const row = await db.get(
    'SELECT token_ciphertext FROM flow_slack_connections WHERE user_id=?',
    [userId]
  );
  if (!row) throw new Error('Connect a Slack workspace before running this action');

  const channel = interpolate(node.config?.channel || '', data).trim();
  const message = interpolate(node.config?.message || '', data).trim();
  if (!/^[CGD][A-Z0-9]{7,20}$/.test(channel)) {
    throw new Error('Slack channel must be a valid channel or conversation ID');
  }
  if (!message || message.length > 4000) {
    throw new Error('Slack message must contain 1–4000 characters');
  }
  const request = deps.fetch || fetch;
  const response = await request(POST_URL, {
    method: 'POST',
    headers: {
      authorization: 'Bearer ' + decrypt(row.token_ciphertext),
      'content-type': 'application/json; charset=utf-8'
    },
    body: JSON.stringify({ channel, text: message, unfurl_links: false,
      unfurl_media: false }),
    redirect: 'error',
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw new Error('Slack message API is unavailable');
  const result = JSON.parse(await readText(response));
  if (!result.ok) throw new Error('Slack rejected message: ' +
    String(result.error || 'unknown').slice(0,80));

  // Return only non-secret metadata to the workflow execution log.
  return { ok: true, channel: result.channel, ts: result.ts };
}

/** Verify the stored bot with Slack auth.test; never post messages or expose workspace identity. */
async function checkAccess(userId, deps = {}) {
  const row = await db.get('SELECT token_ciphertext FROM flow_slack_connections WHERE user_id=?', [userId]);
  const result = (ok, status, message) => ({ok, status, message, checked_at:new Date().toISOString()});
  if (!row) return result(false, 'not_connected', 'Connect a Slack workspace first.');
  try {
    const addresses = await (deps.lookup || dns.lookup)('slack.com', {all:true,verbatim:true});
    if (!addresses.length || addresses.some(item => isPrivate(item.address)))
      return result(false, 'blocked', 'Slack resolved to a blocked network address.');
    const response = await (deps.fetch || fetch)('https://slack.com/api/auth.test', {
      method:'GET', headers:{authorization:'Bearer '+decrypt(row.token_ciphertext)},
      redirect:'error', signal:AbortSignal.timeout(8000)
    });
    if (!response.ok) {
      if (response.body) await response.body.cancel().catch(() => {});
      if ([401,403].includes(response.status)) return result(false, 'unauthorized', 'Slack rejected this connection. Reconnect the workspace and check its permissions.');
      return result(false, response.status===429?'rate_limited':'unavailable',
        response.status===429?'Slack rate limit reached. Wait before checking again.':'Slack could not verify the connection. Try again later.');
    }
    const data = JSON.parse(await readText(response));
    if (!data.ok) {
      if (['ratelimited','rate_limited'].includes(data.error)) return result(false, 'rate_limited', 'Slack rate limit reached. Wait before checking again.');
      if (['invalid_auth','token_revoked','account_inactive','not_authed','missing_scope'].includes(data.error))
        return result(false, 'unauthorized', 'Slack rejected this connection. Reconnect the workspace and check its permissions.');
      return result(false, 'unavailable', 'Slack could not verify the connection. Try again later.');
    }
    if (typeof data.team_id!=='string'||!data.team_id||typeof data.user_id!=='string'||!data.user_id)
      return result(false, 'invalid_response', 'Slack returned an unexpected response.');
    return result(true, 'accepted', 'Slack connection accepted. Channel membership and message permissions still need a workflow test.');
  } catch (_) {
    return result(false, 'check_failed', 'Slack check could not finish. Try again or check service availability.');
  }
}
/** List only public member channels. Older chat-only installations retain manual ID entry. */
async function listChannels(userId, cursor=null, deps={}) {
  const row=await db.get('SELECT token_ciphertext FROM flow_slack_connections WHERE user_id=?',[userId]);
  if(!row)return {items:[],nextCursor:null,message:'Connect Slack first, or enter a channel ID manually.'};
  const validCursor=value=>typeof value==='string'&&/^[A-Za-z0-9_\/=+-]{1,512}$/.test(value);
  if(cursor!==null&&!validCursor(cursor)){const error=Error('Invalid Slack channel cursor.');error.status=400;throw error;}
  const addresses=await (deps.lookup||dns.lookup)('slack.com',{all:true,verbatim:true});
  if(!addresses.length||addresses.some(item=>isPrivate(item.address)))throw Error('Blocked Slack address');
  const url=new URL('https://slack.com/api/conversations.list');
  url.searchParams.set('types','public_channel');url.searchParams.set('exclude_archived','true');url.searchParams.set('limit','100');
  if(cursor)url.searchParams.set('cursor',cursor);
  const response=await (deps.fetch||fetch)(url.href,{method:'GET',redirect:'error',signal:AbortSignal.timeout(8000),headers:{authorization:'Bearer '+decrypt(row.token_ciphertext)}});
  if(!response.ok){if(response.body)await response.body.cancel().catch(()=>{});throw Error('Slack channel listing unavailable');}
  const data=JSON.parse(await readText(response,256*1024));
  if(!data.ok){
    if(data.error==='missing_scope')return {items:[],nextCursor:null,message:'Reconnect Slack to allow public channel browsing, or enter a channel ID manually.'};
    throw Error('Slack channel listing rejected');
  }
  if(!Array.isArray(data.channels))throw Error('Invalid Slack channel list');
  const nextCursor=data.response_metadata?.next_cursor||null;
  if(nextCursor&&!validCursor(nextCursor))throw Error('Invalid Slack pagination');
  const items=data.channels.slice(0,100).filter(channel=>typeof channel.id==='string'&&/^C[A-Z0-9]{7,20}$/.test(channel.id)&&channel.is_member===true&&!channel.is_archived&&!channel.is_private&&typeof channel.name==='string')
    .map(channel=>({id:channel.id,kind:'slack_message',label:'#'+channel.name.replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,80),channel:channel.id}));
  return {items,nextCursor,message:'Choose a public channel the bot has joined. Private channel IDs can be entered manually.'};
}
module.exports = { init, begin, finish, status, disconnect, sendMessage, checkAccess, listChannels };
