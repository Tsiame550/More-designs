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
const REFRESH_WINDOW_MS = 2 * 60 * 1000;
const RECONNECT_ERRORS = new Set(['invalid_auth','token_revoked','account_inactive','not_authed',
  'invalid_refresh_token','invalid_grant','token_expired']);
const HEALTH_CODES = new Set(['authorization_required','permissions_required','refresh_unavailable',
  'rate_limited','configuration_error']);

function configuration() {
  const clientId = process.env.MORE_SLACK_CLIENT_ID;
  const clientSecret = process.env.MORE_SLACK_CLIENT_SECRET;
  const redirectUri = process.env.MORE_SLACK_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri ||
      !validRedirect(redirectUri)) {
    throw new Error('Slack OAuth is not configured (HTTPS redirect required)');
  }
  return { clientId, clientSecret, redirectUri };
}
function validRedirect(value) {
  try { const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password&&!url.hash; }
  catch { return false; }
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
    ALTER TABLE flow_slack_connections ADD COLUMN IF NOT EXISTS refresh_token_ciphertext TEXT;
    ALTER TABLE flow_slack_connections ADD COLUMN IF NOT EXISTS token_expires_at TIMESTAMPTZ;
    ALTER TABLE flow_slack_connections ADD COLUMN IF NOT EXISTS scopes TEXT[] NOT NULL DEFAULT '{}';
    ALTER TABLE flow_slack_connections ADD COLUMN IF NOT EXISTS connection_health TEXT NOT NULL DEFAULT 'unverified';
    ALTER TABLE flow_slack_connections ADD COLUMN IF NOT EXISTS health_checked_at TIMESTAMPTZ;
    ALTER TABLE flow_slack_connections ADD COLUMN IF NOT EXISTS health_error_code TEXT;
    ALTER TABLE flow_slack_connections ADD COLUMN IF NOT EXISTS next_refresh_attempt_at TIMESTAMPTZ;
  `);
}

/** Create an authorization URL without exposing client secrets to the browser. */
async function begin(userId) {
  const config = configuration();
  const state = crypto.randomBytes(32).toString('hex');
  await db.run('DELETE FROM flow_slack_oauth_states WHERE expires_at<=NOW()');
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

/** Cancel only a browser-validated state; denial must not leave reusable receipts. */
async function cancel(state) {
  if(typeof state==='string'&&/^[a-f0-9]{64}$/.test(state))
    await db.run('DELETE FROM flow_slack_oauth_states WHERE state_hash=?',[stateHash(state)]);
}

function tokenData(result, previousScopes=[]) {
  const access=result.access_token;
  const scopes=typeof result.scope==='string'?result.scope.split(',').filter(Boolean):previousScopes;
  if(typeof access!=='string'||access.length>4096||
     !/^(?:xoxb-|xoxe\.xoxb-)[A-Za-z0-9-]+$/.test(access)||!scopes.includes('chat:write'))
    throw Error('Slack did not grant the required bot permission');
  const rotating=result.refresh_token!=null||result.expires_in!=null||access.startsWith('xoxe.');
  if(rotating&&(typeof result.refresh_token!=='string'||
     !/^xoxe-[A-Za-z0-9-]{1,4090}$/.test(result.refresh_token)||
     !Number.isInteger(result.expires_in)||result.expires_in<1||result.expires_in>2592000))
    throw Error('Slack returned invalid token rotation data');
  return {access:encrypt(access),refresh:rotating?encrypt(result.refresh_token):null,
    expires:rotating?new Date(Date.now()+result.expires_in*1000).toISOString():null,
    scopes:scopes.filter(s=>/^[a-z_]+(?::[a-z_]+)*$/.test(s)).slice(0,100)};
}

/** Health writes are conditional on the credential actually observed. A late
 * provider response must never invalidate a newer reconnect or resurrect a disconnect. */
async function recordHealth(userId,row,health,code=null,store=db) {
  await store.run(`UPDATE flow_slack_connections SET connection_health=?,health_error_code=?,health_checked_at=NOW()
    WHERE user_id=? AND token_ciphertext=?
      AND (connection_health<>'reconnect_required' OR ?='reconnect_required')`,
    [health,HEALTH_CODES.has(code)?code:null,userId,row.token_ciphertext,health]);
}
function authorizationError() {return Error('Connection authorization failed. Reconnect Slack.');}

/** Serialize rotating refresh tokens across API and worker processes. Refresh
 * failures are committed as health metadata; provider errors never reach logs. */
async function connection(userId,deps={}) {
  let row=await db.get('SELECT * FROM flow_slack_connections WHERE user_id=?',[userId]);
  if(!row)return null;
  if(row.connection_health==='reconnect_required')throw authorizationError();
  if(!row.token_expires_at||new Date(row.token_expires_at).getTime()>Date.now()+REFRESH_WINDOW_MS)return row;
  const outcome=await db.transaction(async tx=>{
    row=await tx.get('SELECT * FROM flow_slack_connections WHERE user_id=? FOR UPDATE',[userId]);
    if(!row)return {row:null};
    if(row.connection_health==='reconnect_required')return {error:'authorization'};
    const expires=new Date(row.token_expires_at).getTime();
    if(!row.token_expires_at||expires>Date.now()+REFRESH_WINDOW_MS)return {row};
    if(!row.refresh_token_ciphertext){
      await recordHealth(userId,row,'reconnect_required','authorization_required',tx);
      return {error:'authorization'};
    }
    if(new Date(row.next_refresh_attempt_at||0).getTime()>Date.now())
      return expires>Date.now()+10000?{row}:{error:'unavailable'};
    const config=(()=>{try{return configuration();}catch{return null;}})();
    let response,result,replacement=null,reconnect=false,code='refresh_unavailable',retrySeconds=60;
    if(!config){code='configuration_error';retrySeconds=300;}
    else try{
      response=await (deps.fetch||fetch)(TOKEN_URL,{
        method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},
        body:new URLSearchParams({grant_type:'refresh_token',client_id:config.clientId,
          client_secret:config.clientSecret,refresh_token:decrypt(row.refresh_token_ciphertext)}),
        redirect:'error',signal:AbortSignal.timeout(10000)
      });
      const text=await readText(response);
      try{result=JSON.parse(text);}catch{if(response.status!==429)throw Error('Invalid refresh response');result={};}
      if(response.status===429||['ratelimited','rate_limited'].includes(result.error)){
        code='rate_limited';retrySeconds=Math.max(60,Math.min(3600,Number(response.headers.get('retry-after'))||60));
      }else if(response.ok&&result.ok){
        const next=tokenData(result,row.scopes||[]);
        if(!next.refresh)throw Error('Missing rotated refresh token');
        replacement=next;
      }else if(RECONNECT_ERRORS.has(result.error)){
        reconnect=true;
      }else if(['invalid_client_id','bad_client_secret','invalid_client'].includes(result.error)){
        code='configuration_error';retrySeconds=300;
      }
    }catch(_){/* Transient or malformed response: back off without discarding the stored credential. */}
    if(reconnect){
      await recordHealth(userId,row,'reconnect_required','authorization_required',tx);
      return {error:'authorization'};
    }
    if(replacement){
      const next=replacement;
      // Persist each replacement refresh token before releasing the owner lock.
      await tx.run(`UPDATE flow_slack_connections SET token_ciphertext=?,refresh_token_ciphertext=?,
        token_expires_at=?,scopes=?,connection_health='healthy',health_error_code=NULL,
        health_checked_at=NOW(),next_refresh_attempt_at=NULL,updated_at=NOW() WHERE user_id=?`,
        [next.access,next.refresh,next.expires,next.scopes,userId]);
      return {row:{...row,token_ciphertext:next.access,refresh_token_ciphertext:next.refresh,
        token_expires_at:next.expires,scopes:next.scopes,connection_health:'healthy'}};
    }
    await recordHealth(userId,row,'degraded',code,tx);
    await tx.run('UPDATE flow_slack_connections SET next_refresh_attempt_at=? WHERE user_id=?',
      [new Date(Date.now()+retrySeconds*1000).toISOString(),userId]);
    return expires>Date.now()+10000?{row}:{error:'unavailable'};
  });
  if(outcome.error==='authorization')throw authorizationError();
  if(outcome.error)throw Error('Slack token refresh is temporarily unavailable. Try again later.');
  return outcome.row;
}

async function providerFailure(userId,row,error) {
  if(error==='token_expired'&&row.refresh_token_ciphertext){
    await recordHealth(userId,row,'degraded','refresh_unavailable');
    throw Error('Slack token refresh is temporarily unavailable. Try again later.');
  }
  if(RECONNECT_ERRORS.has(error)){
    await recordHealth(userId,row,'reconnect_required','authorization_required');
    throw authorizationError();
  }
  if(error==='missing_scope')await recordHealth(userId,row,'reconnect_required','permissions_required');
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
  if (!result.ok || typeof result.team?.id!=='string' || !result.team.id) {
    throw new Error('Slack did not grant the required bot permission');
  }
  const tokens=tokenData(result);
  await db.run(
    `INSERT INTO flow_slack_connections
       (user_id,team_id,team_name,token_ciphertext,refresh_token_ciphertext,token_expires_at,scopes,
        connection_health,health_checked_at)
     VALUES (?,?,?,?,?,?,?,'healthy',NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       team_id=EXCLUDED.team_id, team_name=EXCLUDED.team_name,
       token_ciphertext=EXCLUDED.token_ciphertext,refresh_token_ciphertext=EXCLUDED.refresh_token_ciphertext,
       token_expires_at=EXCLUDED.token_expires_at,scopes=EXCLUDED.scopes,connection_health='healthy',
       health_checked_at=NOW(),health_error_code=NULL,next_refresh_attempt_at=NULL,updated_at=NOW()`,
    [row.user_id, result.team.id, String(result.team.name || 'Slack workspace').slice(0,150),
      tokens.access,tokens.refresh,tokens.expires,tokens.scopes]
  );
  return { connected: true };
}

/** Public-facing metadata deliberately excludes encrypted or plaintext tokens. */
async function status(userId) {
  const row = await db.get(
    `SELECT team_id,team_name,updated_at,connection_health,health_checked_at,health_error_code,
      token_expires_at,scopes,(refresh_token_ciphertext IS NOT NULL) AS automatic_refresh
      FROM flow_slack_connections WHERE user_id=?`,
    [userId]
  );
  const health=row?.connection_health||'unverified';
  return { connected: !!row&&health!=='reconnect_required', installed:!!row,
    reconnect_required:health==='reconnect_required',health:row?health:'not_connected',
    checked_at:row?.health_checked_at||null,last_error:HEALTH_CODES.has(row?.health_error_code)?row.health_error_code:null,
    automatic_refresh:row?.automatic_refresh===true,token_expires_at:row?.token_expires_at||null,
    missing_scopes:row?.scopes?.length?['chat:write','channels:read'].filter(scope=>!row.scopes.includes(scope)):[],
    scopes:row?.scopes||[],team_id: row?.team_id || null,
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
  const channel = interpolate(node.config?.channel || '', data).trim();
  const message = interpolate(node.config?.message || '', data).trim();
  if (!/^[CGD][A-Z0-9]{7,20}$/.test(channel)) {
    throw new Error('Slack channel must be a valid channel or conversation ID');
  }
  if (!message || message.length > 4000) {
    throw new Error('Slack message must contain 1–4000 characters');
  }
  const row=await connection(userId,deps);
  if (!row) throw new Error('Connect a Slack workspace before running this action');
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
  if (!response.ok) {
    if(response.body)await response.body.cancel().catch(()=>{});
    if(response.status===401)await providerFailure(userId,row,'invalid_auth');
    throw new Error('Slack message API is unavailable');
  }
  const result = JSON.parse(await readText(response));
  if (!result.ok) {
    await providerFailure(userId,row,result.error);
    throw new Error('Slack rejected the message. Check channel access and permissions.');
  }
  await recordHealth(userId,row,'healthy');

  // Return only non-secret metadata to the workflow execution log.
  return { ok: true, channel: result.channel, ts: result.ts };
}

/** Verify the stored bot with Slack auth.test; never post messages or expose workspace identity. */
async function checkAccess(userId, deps = {}) {
  const result = (ok, status, message) => ({ok, status, message, checked_at:new Date().toISOString()});
  try {
    const row=await connection(userId,deps);
    if (!row) return result(false, 'not_connected', 'Connect a Slack workspace first.');
    const addresses = await (deps.lookup || dns.lookup)('slack.com', {all:true,verbatim:true});
    if (!addresses.length || addresses.some(item => isPrivate(item.address)))
      return result(false, 'blocked', 'Slack resolved to a blocked network address.');
    const response = await (deps.fetch || fetch)('https://slack.com/api/auth.test', {
      method:'GET', headers:{authorization:'Bearer '+decrypt(row.token_ciphertext)},
      redirect:'error', signal:AbortSignal.timeout(8000)
    });
    if (!response.ok) {
      if (response.body) await response.body.cancel().catch(() => {});
      if ([401,403].includes(response.status)) {
        await providerFailure(userId,row,'invalid_auth');
        return result(false, 'unauthorized', 'Slack rejected this connection. Reconnect the workspace and check its permissions.');
      }
      return result(false, response.status===429?'rate_limited':'unavailable',
        response.status===429?'Slack rate limit reached. Wait before checking again.':'Slack could not verify the connection. Try again later.');
    }
    const data = JSON.parse(await readText(response));
    if (!data.ok) {
      if (['ratelimited','rate_limited'].includes(data.error)) return result(false, 'rate_limited', 'Slack rate limit reached. Wait before checking again.');
      if (['invalid_auth','token_revoked','account_inactive','not_authed','missing_scope'].includes(data.error))
        {await providerFailure(userId,row,data.error);return result(false, 'unauthorized', 'Slack rejected this connection. Reconnect the workspace and check its permissions.');}
      return result(false, 'unavailable', 'Slack could not verify the connection. Try again later.');
    }
    if (typeof data.team_id!=='string'||!data.team_id||typeof data.user_id!=='string'||!data.user_id)
      return result(false, 'invalid_response', 'Slack returned an unexpected response.');
    await recordHealth(userId,row,'healthy');
    return result(true, 'accepted', 'Slack connection accepted. Channel membership and message permissions still need a workflow test.');
  } catch (error) {
    if(error.message===authorizationError().message)
      return result(false,'unauthorized','Slack rejected this connection. Reconnect the workspace and check its permissions.');
    return result(false, 'check_failed', 'Slack check could not finish. Try again or check service availability.');
  }
}
/** List only public member channels. Older chat-only installations retain manual ID entry. */
async function listChannels(userId, cursor=null, deps={}) {
  const validCursor=value=>typeof value==='string'&&/^[A-Za-z0-9_\/=+-]{1,512}$/.test(value);
  if(cursor!==null&&!validCursor(cursor)){const error=Error('Invalid Slack channel cursor.');error.status=400;throw error;}
  const row=await connection(userId,deps);
  if(!row)return {items:[],nextCursor:null,message:'Connect Slack first, or enter a channel ID manually.'};
  const addresses=await (deps.lookup||dns.lookup)('slack.com',{all:true,verbatim:true});
  if(!addresses.length||addresses.some(item=>isPrivate(item.address)))throw Error('Blocked Slack address');
  const url=new URL('https://slack.com/api/conversations.list');
  url.searchParams.set('types','public_channel');url.searchParams.set('exclude_archived','true');url.searchParams.set('limit','100');
  if(cursor)url.searchParams.set('cursor',cursor);
  const response=await (deps.fetch||fetch)(url.href,{method:'GET',redirect:'error',signal:AbortSignal.timeout(8000),headers:{authorization:'Bearer '+decrypt(row.token_ciphertext)}});
  if(!response.ok){if(response.body)await response.body.cancel().catch(()=>{});if(response.status===401)await providerFailure(userId,row,'invalid_auth');throw Error('Slack channel listing unavailable');}
  const data=JSON.parse(await readText(response,256*1024));
  if(!data.ok){
    if(data.error==='missing_scope'){
      // Channel browsing is optional for older chat-only installations.
      await recordHealth(userId,row,'degraded','permissions_required');
      return {items:[],nextCursor:null,message:'Reconnect Slack to allow public channel browsing, or enter a channel ID manually.'};
    }
    await providerFailure(userId,row,data.error);
    throw Error('Slack channel listing rejected');
  }
  if(!Array.isArray(data.channels))throw Error('Invalid Slack channel list');
  const nextCursor=data.response_metadata?.next_cursor||null;
  if(nextCursor&&!validCursor(nextCursor))throw Error('Invalid Slack pagination');
  await recordHealth(userId,row,'healthy');
  const items=data.channels.slice(0,100).filter(channel=>typeof channel.id==='string'&&/^C[A-Z0-9]{7,20}$/.test(channel.id)&&channel.is_member===true&&!channel.is_archived&&!channel.is_private&&typeof channel.name==='string')
    .map(channel=>({id:channel.id,kind:'slack_message',label:'#'+channel.name.replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,80),channel:channel.id}));
  return {items,nextCursor,message:'Choose a public channel the bot has joined. Private channel IDs can be entered manually.'};
}
module.exports = { init, begin, finish, cancel, status, disconnect, sendMessage, checkAccess, listChannels };
