'use strict';
// Account/base scoped reservation and cooldown shared by API and worker processes.
const db=require('./db');
async function init(database=db){await database.exec(`CREATE TABLE IF NOT EXISTS flow_provider_limits(
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, scope TEXT NOT NULL,
 next_at_ms BIGINT NOT NULL DEFAULT 0, cooldown_ms BIGINT NOT NULL DEFAULT 0,
 PRIMARY KEY(user_id,scope));`);}
function scope(base){if(!/^app[A-Za-z0-9]{14}$/.test(base))throw Error('Invalid provider rate scope');return 'airtable:'+base;}
function retryAfter(value,now=Date.now()){
 const seconds=typeof value==='string'&&/^\d+(?:\.\d+)?$/.test(value)?Number(value):NaN;
 const delay=Number.isFinite(seconds)?seconds*1000:Date.parse(value)-now;
 return Math.max(30000,Math.min(3600000,Number.isFinite(delay)?delay:30000));
}
async function reserve(user,base,now=Date.now()){
 const row=await db.get(`INSERT INTO flow_provider_limits(user_id,scope,next_at_ms) VALUES(?,?,?)
 ON CONFLICT(user_id,scope) DO UPDATE SET next_at_ms=EXCLUDED.next_at_ms
 WHERE flow_provider_limits.next_at_ms<=? AND flow_provider_limits.cooldown_ms<=?
 RETURNING scope`,[user,scope(base),now+250,now,now]);
 if(row)return 0;
 const current=await db.get('SELECT next_at_ms,cooldown_ms FROM flow_provider_limits WHERE user_id=? AND scope=?',[user,scope(base)]);
 return Math.max(1,Number(current.next_at_ms)-now,Number(current.cooldown_ms)-now);
}
async function cooldown(user,base,value){
 const until=Date.now()+retryAfter(value);
 await db.run(`INSERT INTO flow_provider_limits(user_id,scope,cooldown_ms) VALUES(?,?,?)
 ON CONFLICT(user_id,scope) DO UPDATE SET cooldown_ms=GREATEST(flow_provider_limits.cooldown_ms,EXCLUDED.cooldown_ms)`,[user,scope(base),until]);
 return until;
}
async function acquire(user,base){
 const deadline=Date.now()+2000;
 for(;;){const delay=await reserve(user,base);if(!delay)return;
  if(Date.now()+delay>deadline)throw Object.assign(Error('Airtable is cooling down. Retry after the shared provider delay.'),
   {status:429,triggerCode:'rate_limited',delay:Math.ceil(delay/1000),retryAfter:Math.ceil(delay/1000)});
  await new Promise(resolve=>setTimeout(resolve,delay));
 }
}
module.exports={init,reserve,cooldown,acquire,retryAfter};
