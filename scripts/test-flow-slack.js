'use strict';

/**
 * MORE Flow Slack connector regression tests.
 *
 * No Slack account or PostgreSQL is required: database and network operations
 * are replaced with deterministic fakes. Run with npm run test:flow-slack.
 */
const assert = require('node:assert/strict');
const Module = require('node:module');


process.env.JWT_SECRET ||= 'more-flow-local-test-key-with-more-than-32-chars';
process.env.MORE_SLACK_CLIENT_ID = 'client-test';
process.env.MORE_SLACK_CLIENT_SECRET = 'secret-test';
process.env.MORE_SLACK_REDIRECT_URI = 'https://more.example.test/flow/slack/callback';

const values = new Map();
const db = {
  async run(sql, params) {
    if (sql.includes('INSERT INTO flow_slack_oauth_states')) {
      values.set('state', { hash: params[0], userId: params[1] });
    } else if (sql.includes('INSERT INTO flow_slack_connections')) {
      values.set('connection', {
        userId: params[0], teamId: params[1], teamName: params[2], token: params[3],
        refresh:params[4],expires:params[5],scopes:params[6],health:'healthy'
      });
    } else if(sql.includes('UPDATE flow_slack_connections SET connection_health')){
      const connection=values.get('connection');
      if(connection?.userId===params[2]&&connection.token===params[3]){connection.health=params[0];connection.error=params[1];}
    } else if (sql.includes('DELETE FROM flow_slack_connections')) {
      values.delete('connection');
    }
  },
  async get(sql, params) {
    if (sql.includes('DELETE FROM flow_slack_oauth_states')) {
      const state = values.get('state');
      if (!state || state.hash !== params[0]) return null;
      values.delete('state');
      return { user_id: state.userId };
    }
    if (sql.includes('SELECT * FROM flow_slack_connections')||sql.includes('SELECT token_ciphertext')) {
      const connection = values.get('connection');
      return connection && connection.userId === params[0]
        ? { token_ciphertext: connection.token,refresh_token_ciphertext:connection.refresh,
          token_expires_at:connection.expires,scopes:connection.scopes,connection_health:connection.health } : null;
    }
    if (sql.includes('SELECT team_id')) {
      const connection = values.get('connection');
      return connection && connection.userId === params[0]
        ? { team_id: connection.teamId, team_name: connection.teamName,connection_health:connection.health,
          health_error_code:connection.error,scopes:connection.scopes,automatic_refresh:!!connection.refresh } : null;
    }
    return null;
  }
};

// Replace only the database dependency of the connector under test.
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (parent?.filename?.replace(/\\/g, '/')?.endsWith('/src/lib/flowSlack.js') && request === './db') {
    return db;
  }
  return originalLoad.call(this, request, parent, isMain);
};
let slack;
try { slack = require('../src/lib/flowSlack'); }
finally { Module._load = originalLoad; }

async function main() {
  const url = new URL(await slack.begin('user-one'));
  assert.equal(url.origin, 'https://slack.com');
  assert.equal(url.searchParams.get('scope'), 'chat:write,channels:read');
  assert.equal(url.searchParams.get('redirect_uri'), process.env.MORE_SLACK_REDIRECT_URI);
  const state = url.searchParams.get('state');
  assert.equal(state.length, 64);

  await slack.finish({ code: 'temporary-code', state }, {
    fetch: async (endpoint, options) => {
      assert.equal(endpoint, 'https://slack.com/api/oauth.v2.access');
      assert.equal(options.method, 'POST');
      assert.equal(String(options.body.get('client_secret')), 'secret-test');
      return new Response(JSON.stringify({
        ok: true, scope: 'chat:write', access_token: 'xoxb-testing-bot-token',
        team: { id: 'TTEST123', name: 'MORE demo' }
      }));
    }
  });
  assert.equal((await slack.status('user-one')).connected, true);
  await assert.rejects(() => slack.finish({ code: 'second', state }),
    /expired or already used/);

  assert.ok(values.get('connection').token !== 'xoxb-testing-bot-token',
    'Slack token must be encrypted at rest');

  const response = await slack.sendMessage('user-one', {
    config: { channel: 'C12345678', message: 'Hello {{name}}' }
  }, { name: 'MORE' }, (text, data) => text.replace('{{name}}', data.name), {
    fetch: async (endpoint, options) => {
      assert.equal(endpoint, 'https://slack.com/api/chat.postMessage');
      assert.equal(options.headers.authorization, 'Bearer xoxb-testing-bot-token');
      assert.deepEqual(JSON.parse(options.body), {
        channel: 'C12345678', text: 'Hello MORE', unfurl_links: false, unfurl_media: false
      });
      return new Response(JSON.stringify({ ok: true, channel: 'C12345678', ts: '123.45' }));
    }
  });
  assert.equal(response.ok, true);
  assert.equal(response.ts, '123.45');

  await assert.rejects(() => slack.sendMessage('user-one', {
    config: { channel: 'https://localhost', message: 'hello' }
  }, {}, x => x), /channel/);
  // Verify execution engine passes Slack action results into later steps.
  const engine = require('../js/flow-engine');
  const workflow = {
    nodes: [
      { id: 'start', type: 'trigger', config: {} },
      { id: 'send', type: 'slack_message', config: { output: 'slack_result' } },
      { id: 'log', type: 'log', config: { message: '{{slack_result.ok}}' } }
    ],
    edges: [{ from: 'start', to: 'send' }, { from: 'send', to: 'log' }]
  };
  const execution = await engine.run(workflow, {}, {
    slackMessage: async () => ({ ok: true, ts: '123.45' })
  });
  assert.equal(execution.status, 'success');
  assert.deepEqual(execution.logs, ['true']);
  const localExecution = await engine.run(workflow, {});
  assert.equal(localExecution.status, 'failed');
  assert.match(localExecution.error, /cloud execution/);

  const checked = await slack.checkAccess('user-one', {
    lookup:async()=>[{address:'8.8.8.8'}],fetch:async(endpoint,options)=>{
      assert.equal(endpoint,'https://slack.com/api/auth.test');assert.equal(options.method,'GET');
      assert.equal(options.redirect,'error');assert.equal(options.headers.authorization,'Bearer xoxb-testing-bot-token');
      return new Response(JSON.stringify({ok:true,team_id:'PRIVATE_TEAM',user_id:'PRIVATE_USER'}));
    }
  });
  assert.equal(checked.ok,true);assert(!JSON.stringify(checked).includes('PRIVATE'));
  const noConnection = await slack.checkAccess('another-user',{fetch:()=>{throw Error('must not send');}});
  assert.equal(noConnection.status,'not_connected');
  const blocked = await slack.checkAccess('user-one',{lookup:async()=>[{address:'127.0.0.1'}],fetch:()=>{throw Error('must not send');}});
  assert.equal(blocked.status,'blocked');
  for(const [body,expected] of [[{ok:false,error:'ratelimited'},'rate_limited'],[{ok:false,error:'PRIVATE_PROVIDER_DETAIL'},'unavailable'],[{ok:true},'invalid_response']]){
    const outcome=await slack.checkAccess('user-one',{lookup:async()=>[{address:'8.8.8.8'}],fetch:async()=>new Response(JSON.stringify(body))});
    assert.equal(outcome.status,expected);assert(!JSON.stringify(outcome).includes('PRIVATE_PROVIDER_DETAIL'));
  }
  const oversized=await slack.checkAccess('user-one',{lookup:async()=>[{address:'8.8.8.8'}],fetch:async()=>new Response('x'.repeat(16385))});
  assert.equal(oversized.status,'check_failed');
  const listed=await slack.listChannels('user-one',null,{lookup:async()=>[{address:'8.8.8.8'}],fetch:async(endpoint,options)=>{
    const url=new URL(endpoint);assert.equal(url.origin+url.pathname,'https://slack.com/api/conversations.list');assert.equal(url.searchParams.get('types'),'public_channel');assert.equal(options.method,'GET');assert.equal(options.redirect,'error');
    return new Response(JSON.stringify({ok:true,channels:[{id:'C12345678',name:'marketing',is_member:true,topic:{value:'PRIVATE_TOPIC'}},{id:'C87654321',name:'not-joined',is_member:false},{id:'C22222222',name:'archived',is_member:true,is_archived:true}],response_metadata:{next_cursor:'next_cursor='}}));
  }});
  assert.equal(listed.items.length,1);assert.equal(listed.items[0].channel,'C12345678');assert.equal(listed.nextCursor,'next_cursor=');assert(!JSON.stringify(listed).includes('PRIVATE_TOPIC'));
  const missingScope=await slack.listChannels('user-one',null,{lookup:async()=>[{address:'8.8.8.8'}],fetch:async()=>new Response(JSON.stringify({ok:false,error:'missing_scope'}))});
  assert.match(missingScope.message,/Reconnect Slack/);
  assert.equal((await slack.listChannels('another-user',null,{fetch:()=>{throw Error('must not send');}})).items.length,0);
  await assert.rejects(slack.listChannels('user-one','https://bad.invalid'),/cursor/);
  const rejected = await slack.checkAccess('user-one',{lookup:async()=>[{address:'8.8.8.8'}],fetch:async()=>new Response(JSON.stringify({ok:false,error:'invalid_auth'}))});
  assert.equal(rejected.status,'unauthorized');assert(!JSON.stringify(rejected).includes('PRIVATE_ERROR'));
  assert.equal((await slack.status('user-one')).reconnect_required,true);
  await slack.disconnect('user-one');
  assert.equal((await slack.status('user-one')).connected, false);
  console.log('MORE Flow Slack connector tests passed.');
}
main().catch(err => { console.error(err); process.exitCode = 1; });
