'use strict';
const assert=require('node:assert/strict'),crypto=require('crypto');
const gmail=require('../src/lib/flowGmail'),tasks=require('../src/lib/flowEmailTasks'),box=require('../src/lib/secretBox');
module.exports=async({db})=>{
 assert.equal(process.env.MORE_FLOW_TEST_ISOLATED,'1');
 const owner='email-owner',other='email-other',saved={id:process.env.MORE_GOOGLE_CLIENT_ID,secret:process.env.MORE_GOOGLE_CLIENT_SECRET,redirect:process.env.MORE_GOOGLE_REDIRECT_URI};let server;
 const rules={from:'@example.com',to:'support@company.com',subject:'help',list_name:'Customer requests'};
 const due=()=>db.run("UPDATE flow_email_task_automations SET next_poll_at=NOW()-INTERVAL '1 second' WHERE user_id=?",[owner]);
 let tokenCalls=0,metadataCalls=0,historyCalls=0,historyId='100',page=0,unauthorized=false,hold=false,started,release;
 const provider=async(url,options)=>{
  const endpoint=new URL(url);assert.equal(options.redirect,'error');
  if(endpoint.hostname==='oauth2.googleapis.com'){tokenCalls++;assert.equal(options.method,'POST');const body=new URLSearchParams(options.body);assert.equal(body.get('client_secret'),'synthetic-client-secret');if(body.get('grant_type')==='authorization_code'){assert(body.get('code_verifier'));return new Response(JSON.stringify({access_token:'PRIVATE_GMAIL_ACCESS',refresh_token:'PRIVATE_GMAIL_REFRESH',token_type:'Bearer',expires_in:3600,scope:gmail.SCOPE}));}return new Response(JSON.stringify({access_token:'PRIVATE_GMAIL_REFRESHED_ACCESS',token_type:'Bearer',expires_in:3600}));}
  assert.equal(endpoint.hostname,'gmail.googleapis.com');assert.equal(options.method,'GET');assert(options.headers.authorization.startsWith('Bearer PRIVATE_GMAIL_'));
  const path=endpoint.pathname;
  if(path.endsWith('/profile'))return new Response(JSON.stringify({emailAddress:'owner@example.com',historyId}));
  if(path.endsWith('/history')){historyCalls++;assert.equal(endpoint.searchParams.get('labelId'),'INBOX');assert.equal(endpoint.searchParams.get('historyTypes'),'messageAdded');assert(!endpoint.searchParams.has('q'));if(unauthorized)return new Response('{}',{status:404});
   const records=page===0?[{id:'99',messagesAdded:[{message:{id:'old'}}]},{id:'101',messagesAdded:Array.from({length:7},(_,i)=>({message:{id:'message'+i}}))}]:[{id:historyId,messagesAdded:[{message:{id:'message1'}},{message:{id:'message7'}}]}];return new Response(JSON.stringify({history:records,historyId,nextPageToken:page===0?'next-page':undefined}));}
  metadataCalls++;assert.equal(endpoint.searchParams.get('format'),'metadata');assert.equal(endpoint.searchParams.getAll('metadataHeaders').join(','),'Subject,From,To');assert(!endpoint.searchParams.get('fields').includes('snippet'));
  const message=path.split('/').at(-1);assert.notEqual(message,'old');if(hold){started();await new Promise(resolve=>{release=resolve;});}
  return new Response(JSON.stringify({id:message,threadId:'thread'+message,labelIds:['INBOX'],payload:{headers:[{name:'From',value:message==='message0'?'spammer@elsewhere.com':'Client <customer@example.com>'},{name:'To',value:'Support <support@company.com>'},{name:'Subject',value:'=?UTF-8?Q?Please_help_with_PRIVATE_ORDER?='}],body:{data:'PRIVATE_BODY_MUST_NOT_PERSIST'}},snippet:'PRIVATE_SNIPPET'}));
 };
 try{
  process.env.MORE_GOOGLE_CLIENT_ID='synthetic-client';process.env.MORE_GOOGLE_CLIENT_SECRET='synthetic-client-secret';process.env.MORE_GOOGLE_REDIRECT_URI='https://app.example.invalid/flow/gmail/callback';
  for(const user of [owner,other])await db.run('INSERT INTO users(id,email) VALUES(?,?)',[user,user+'@example.invalid']);
  const url=new URL(await gmail.begin(owner));assert.equal(url.hostname,'accounts.google.com');assert.equal(url.searchParams.get('scope'),gmail.SCOPE);assert.equal(url.searchParams.get('code_challenge_method'),'S256');assert.equal(url.searchParams.get('access_type'),'offline');
  const state=url.searchParams.get('state');await gmail.finish({state,code:'synthetic-code'},{fetch:provider});assert.equal(tokenCalls,1);await assert.rejects(gmail.finish({state,code:'again'},{fetch:provider}));
  const connection=await db.get('SELECT * FROM flow_gmail_connections WHERE user_id=?',[owner]);assert(!connection.access_ciphertext.includes('PRIVATE'));assert.equal(box.decrypt(connection.refresh_ciphertext),'PRIVATE_GMAIL_REFRESH');assert(!(await gmail.status(other)).connected);assert(!JSON.stringify(await gmail.status(owner)).includes('PRIVATE'));
  // A replayed/later callback cannot overwrite a newer grant or reconnect after disconnect.
  const stale=new URL(await gmail.begin(owner)).searchParams.get('state'),fresh=new URL(await gmail.begin(owner)).searchParams.get('state');await gmail.finish({state:fresh,code:'new'},{fetch:provider});const beforeStale=tokenCalls;await assert.rejects(gmail.finish({state:stale,code:'stale'},{fetch:provider}),error=>error.status===409);assert.equal(tokenCalls,beforeStale);
  // Expired access refreshes once across concurrent requests, retaining Google's unchanged refresh token.
  await db.run("UPDATE flow_gmail_connections SET expires_at=NOW()-INTERVAL '1 minute' WHERE user_id=?",[owner]);const refreshBefore=tokenCalls;await Promise.all(Array.from({length:6},()=>gmail.api(owner,'/profile',[],{fetch:provider})));assert.equal(tokenCalls,refreshBefore+1);assert.equal(box.decrypt((await db.get('SELECT refresh_ciphertext FROM flow_gmail_connections WHERE user_id=?',[owner])).refresh_ciphertext),'PRIVATE_GMAIL_REFRESH');
  const example={from:'customer@example.com',to:'support@company.com',subject:'Please help with my order'};
  const preview=await tasks.preview(owner,{config:rules,example});assert.equal(preview.matches,true);assert.equal((await tasks.tasks(owner)).tasks.length,0);assert(!JSON.stringify(await db.get('SELECT * FROM flow_email_task_previews WHERE id=?',[preview.preview_id])).includes('Please help'));
  await assert.rejects(tasks.activate(other,{config:rules,preview_id:preview.preview_id},{fetch:provider}));await assert.rejects(tasks.activate(owner,{config:{...rules,subject:'changed'},preview_id:preview.preview_id},{fetch:provider}),error=>error.status===409);
  const activations=await Promise.all(Array.from({length:5},()=>tasks.activate(owner,{config:rules,preview_id:preview.preview_id},{fetch:provider})));assert.equal(activations.filter(value=>!value.duplicate).length,1);
  assert.equal((await db.get('SELECT cursor_id FROM flow_email_task_automations WHERE user_id=?',[owner])).cursor_id,'100');historyId='102';
  await due();await Promise.all(Array.from({length:5},()=>tasks.pollDue(1,{fetch:provider})));assert.equal(historyCalls,1);assert.equal(metadataCalls,5);
  let automation=await db.get('SELECT * FROM flow_email_task_automations WHERE user_id=?',[owner]);assert.equal(automation.cursor_id,'100');assert.equal(automation.window_id,'102');assert.equal(automation.page_token,null);
  await due();await tasks.pollDue(1,{fetch:provider});assert.equal(metadataCalls,7);automation=await db.get('SELECT * FROM flow_email_task_automations WHERE user_id=?',[owner]);assert.equal(automation.page_token,'next-page');assert.equal(automation.cursor_id,'100');
  page=1;await due();await tasks.pollDue(1,{fetch:provider});assert.equal(metadataCalls,8);automation=await db.get('SELECT * FROM flow_email_task_automations WHERE user_id=?',[owner]);assert.equal(automation.cursor_id,'102');assert.equal(automation.page_token,null);assert.equal(automation.created_count,7);assert.equal(automation.ignored_count,1);
  const list=await tasks.tasks(owner);assert.equal(list.tasks.length,7);assert.equal((await tasks.tasks(other)).tasks.length,0);assert(list.tasks.every(row=>row.title==='Please help with PRIVATE ORDER'));assert(list.tasks.every(row=>row.email_url.startsWith('https://mail.google.com/')));
  assert(!JSON.stringify(await db.all('SELECT * FROM flow_email_tasks WHERE user_id=?',[owner])).includes('PRIVATE_BODY'));assert(!JSON.stringify(await tasks.activity(owner)).includes('PRIVATE_SNIPPET'));
  const task=list.tasks[0];await assert.rejects(tasks.updateTask(other,task.id,'done'),error=>error.status===404);await assert.rejects(tasks.deleteTask(other,task.id),error=>error.status===404);await tasks.updateTask(owner,task.id,'done');assert.equal((await tasks.tasks(owner,{state:'done'})).tasks.length,1);await tasks.deleteTask(owner,task.id);
  // Reopening shares the worker capacity lock and never bypasses the 1,000-open-task cap.
  const capacityTask=(await tasks.tasks(owner)).tasks[0];await tasks.updateTask(owner,capacityTask.id,'done');
  const countBefore=(await db.get("SELECT COUNT(*)::int AS count FROM flow_email_tasks WHERE user_id=? AND state='open'",[owner])).count;
  await db.run(`INSERT INTO flow_email_tasks(id,user_id,automation_id,account_key,message_id,thread_id,source_email,title,sender,list_name)
   SELECT 'capacity-'||n,?,?,'test','capacity-'||n,'thread','owner@example.com','Capacity fixture','sender@example.com','Test' FROM generate_series(1,?) n`,[owner,automation.id,1000-countBefore]);
  await assert.rejects(tasks.updateTask(owner,capacityTask.id,'open'),error=>error.status===409);
  assert.equal((await db.get('SELECT state FROM flow_email_tasks WHERE id=?',[capacityTask.id])).state,'done');
  // Idempotent updates at capacity remain safe; completing another task frees a slot.
  await tasks.updateTask(owner,'capacity-1','open');await tasks.updateTask(owner,'capacity-1','done');
  await Promise.all([tasks.updateTask(owner,capacityTask.id,'open'),tasks.updateTask(owner,capacityTask.id,'open')]);
  assert.equal((await db.get("SELECT COUNT(*)::int AS count FROM flow_email_tasks WHERE user_id=? AND state='open'",[owner])).count,1000);
  await db.run("DELETE FROM flow_email_tasks WHERE user_id=? AND id LIKE 'capacity-%'",[owner]);
  const progress=await tasks.status(owner);assert.equal(progress.usage.open_tasks,6);assert.equal(progress.usage.completed_tasks,0);assert.equal(progress.usage.monthly_tasks,7);assert.equal((await tasks.status(other)).usage.monthly_tasks,0);assert.equal((await tasks.status(other)).usage.open_tasks,0);
  // Re-reading a completed page cannot recreate deleted tasks.
  await db.run("UPDATE flow_email_task_automations SET cursor_id='100',window_id='102',page_token='next-page' WHERE user_id=?",[owner]);await due();await tasks.pollDue(1,{fetch:provider});assert.equal((await tasks.tasks(owner,{state:'all'})).tasks.length,6);
  // Pause fences an in-flight metadata response; no task or cursor moves after pausing.
  historyId='104';page=1;await db.run("DELETE FROM flow_email_task_receipts WHERE automation_id=? AND message_id='message7'",[automation.id]);hold=true;let entered;const waiting=new Promise(resolve=>{entered=resolve;});started=entered;await due();const flight=tasks.pollDue(1,{fetch:provider});await waiting;await tasks.pause(owner);release();await flight;hold=false;assert.equal((await db.get('SELECT enabled FROM flow_email_task_automations WHERE user_id=?',[owner])).enabled,false);
  // History expiry is visible and requires explicit restart from new mail.
  const again=await tasks.preview(owner,{config:rules,example});await tasks.activate(owner,{config:rules,preview_id:again.preview_id},{fetch:provider});unauthorized=true;await due();await tasks.pollDue(1,{fetch:provider});assert.equal((await db.get('SELECT health FROM flow_email_task_automations WHERE user_id=?',[owner])).health,'history_expired');unauthorized=false;
  const restart=await tasks.preview(owner,{config:rules,example});await assert.rejects(tasks.activate(owner,{config:rules,preview_id:restart.preview_id},{fetch:provider}),error=>error.status===409);await tasks.activate(owner,{config:rules,preview_id:restart.preview_id,restart_from_now:true},{fetch:provider});assert.equal((await db.get('SELECT cursor_id FROM flow_email_task_automations WHERE user_id=?',[owner])).cursor_id,'104');
  // Browser-bound callbacks and authenticated owner/task APIs.
  const express=require('express'),jwt=require('../src/lib/jwt'),tokens={};for(const user of [owner,other]){tokens[user]=jwt.sign(user);await db.run('INSERT INTO sessions(id,user_id,jwt_jti,expires_at) VALUES(?,?,?,?)',[crypto.randomUUID(),user,tokens[user].jti,tokens[user].expiresAt]);}
  const app=express();app.use(express.json());app.use(require('cookie-parser')());app.use('/flow/gmail',require('../src/routes/flowGmail'));app.use('/flow/ready/email-task',require('../src/routes/flowEmailTasks'));server=app.listen(0,'127.0.0.1');await require('events').once(server,'listening');const origin='http://127.0.0.1:'+server.address().port,headers=user=>({'content-type':'application/json',authorization:'Bearer '+tokens[user].token});
  assert.equal((await fetch(origin+'/flow/ready/email-task/tasks')).status,401);assert.equal((await fetch(origin+'/flow/ready/email-task/tasks',{headers:headers(other)})).status,200);
  const auth=await fetch(origin+'/flow/gmail/authorize',{method:'POST',headers:headers(owner),body:'{}'});assert.equal(auth.status,200);assert.match(auth.headers.get('set-cookie'),/HttpOnly/);assert.match(auth.headers.get('set-cookie'),/Secure/);const authState=new URL((await auth.json()).url).searchParams.get('state');
  const invalidCallback=await fetch(origin+'/flow/gmail/callback?state='+authState+'&code=x',{redirect:'manual'});assert.equal(invalidCallback.status,302);assert.equal(invalidCallback.headers.get('location'),'/automations.html?gmail=failed');
  const revoked=new URL(await gmail.begin(owner)).searchParams.get('state');await gmail.disconnect(owner);const exchangeCount=tokenCalls;await assert.rejects(gmail.finish({state:revoked,code:'late'},{fetch:provider}));assert.equal(tokenCalls,exchangeCount);assert.equal((await gmail.status(owner)).connected,false);assert.equal((await tasks.tasks(owner,{state:'all'})).tasks.length,6);
  console.log('Real PostgreSQL email automation: PKCE/refresh/reconnect fencing, encrypted grants, example-only preview, idempotent activation, leased metadata pages, bounded catch-up/dedupe, no stored bodies, task ownership, pause/history recovery and secure callbacks passed');
 }finally{process.env.MORE_GOOGLE_CLIENT_ID=saved.id;process.env.MORE_GOOGLE_CLIENT_SECRET=saved.secret;process.env.MORE_GOOGLE_REDIRECT_URI=saved.redirect;if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}}
};
