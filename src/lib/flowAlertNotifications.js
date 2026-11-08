'use strict';

/**
 * Durable Flow alert history and opt-in email delivery.
 *
 * The API server reconciles alerts independently of the background worker so
 * offline-worker conditions are still visible. Unique active alerts suppress
 * duplicate notifications across restarts and multiple API processes.
 */
const {v4:uuid}=require('uuid');
const db=require('./db');
const detector=require('./flowAlerts');
const mailer=require('./mailer');

async function init(){
  await db.exec(`
    CREATE TABLE IF NOT EXISTS flow_alert_preferences (
      automation_id TEXT PRIMARY KEY REFERENCES flow_automations(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      email_enabled BOOLEAN NOT NULL DEFAULT FALSE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS flow_alert_history (
      id TEXT PRIMARY KEY,
      automation_id TEXT NOT NULL REFERENCES flow_automations(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      code TEXT NOT NULL,
      severity TEXT NOT NULL,
      title TEXT NOT NULL,
      detail TEXT NOT NULL,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      resolved_at TIMESTAMPTZ,
      email_status TEXT NOT NULL DEFAULT 'disabled'
        CHECK (email_status IN ('disabled','pending','sending','sent','failed')),
      email_sent_at TIMESTAMPTZ,
      email_started_at TIMESTAMPTZ
    );
    ALTER TABLE flow_alert_history ADD COLUMN IF NOT EXISTS email_started_at TIMESTAMPTZ;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_flow_one_active_alert
      ON flow_alert_history(automation_id,code) WHERE active=TRUE;
    CREATE INDEX IF NOT EXISTS idx_flow_alert_history_owner
      ON flow_alert_history(user_id,automation_id,created_at DESC);
  `);
}

async function owner(userId,automationId){
  return db.get('SELECT id FROM flow_automations WHERE id=? AND user_id=?',[automationId,userId]);
}

async function preferences(userId,automationId){
  if(!await owner(userId,automationId))return null;
  const row=await db.get('SELECT email_enabled FROM flow_alert_preferences WHERE automation_id=? AND user_id=?',
    [automationId,userId]);
  return {email_enabled:row?.email_enabled===true,email_available:!!process.env.SMTP_HOST};
}
async function setPreferences(userId,automationId,emailEnabled){
  if(!await owner(userId,automationId))return null;
  if(emailEnabled && !process.env.SMTP_HOST){
    throw Object.assign(new Error('Email alerts require SMTP configuration'),{status:400});
  }
  await db.transaction(async tx=>{
    await tx.get('SELECT id FROM flow_automations WHERE id=? FOR UPDATE',[automationId]);
    await tx.run(`INSERT INTO flow_alert_preferences(automation_id,user_id,email_enabled)
      VALUES (?,?,?) ON CONFLICT(automation_id) DO UPDATE
        SET email_enabled=EXCLUDED.email_enabled,updated_at=NOW()
        WHERE flow_alert_preferences.user_id=EXCLUDED.user_id`,
      [automationId,userId,emailEnabled]);
    if(!emailEnabled){
      // Disabling delivery cancels pending, unsent messages. Re-enabling later
      // should not mail old incidents that arose during the disabled period.
      await tx.run(`UPDATE flow_alert_history SET email_status='disabled'
        WHERE automation_id=? AND user_id=? AND email_status='pending'`,
        [automationId,userId]);
    }
  });
  return preferences(userId,automationId);
}
async function history(userId,automationId){
  if(!await owner(userId,automationId))return null;
  const rows=await db.all(`SELECT id,code,severity,title,detail,active,created_at,resolved_at,email_status
    FROM flow_alert_history WHERE user_id=? AND automation_id=?
    ORDER BY created_at DESC LIMIT 50`,[userId,automationId]);
  return {events:rows};
}

/**
 * Reconcile a single automation inside a row lock. Repeated observations of an
 * existing condition never create new history entries or send extra mail.
 * Resolution allows a later *new* incident of the same category to be recorded.
 */
async function reconcile(automation){
  return db.transaction(async tx=>{
    // Take the lock before observing. Otherwise a slow concurrent checker
    // could apply a stale observation after a newer checker already resolved it.
    const locked=await tx.get('SELECT id FROM flow_automations WHERE id=? FOR UPDATE',[automation.id]);
    if(!locked)return 0;
    const observation=await detector.alerts(automation.user_id,automation.id);
    if(!observation)return 0;
    const active=new Set(observation.alerts.map(a=>a.code));
    const existing=await tx.all(`SELECT code FROM flow_alert_history
      WHERE automation_id=? AND active=TRUE`,[automation.id]);
    for(const prior of existing){
      if(active.has(prior.code))continue;
      // Never send a pending notification for a problem that has recovered.
      await tx.run(`UPDATE flow_alert_history
        SET active=FALSE,resolved_at=NOW(),
            email_status=CASE WHEN email_status='pending' THEN 'disabled' ELSE email_status END
        WHERE automation_id=? AND code=? AND active=TRUE`,[automation.id,prior.code]);
    }
    const enabled=await tx.get(`SELECT email_enabled FROM flow_alert_preferences
      WHERE automation_id=? AND user_id=?`,[automation.id,automation.user_id]);
    let inserted=0;
    for(const alert of observation.alerts){
      if(existing.some(item=>item.code===alert.code))continue;
      const id=uuid();
      const status=enabled?.email_enabled===true?'pending':'disabled';
      const row=await tx.get(`INSERT INTO flow_alert_history
        (id,automation_id,user_id,code,severity,title,detail,email_status)
        VALUES (?,?,?,?,?,?,?,?)
        ON CONFLICT DO NOTHING RETURNING id`,
        [id,automation.id,automation.user_id,alert.code,alert.severity,
          alert.title,alert.detail,status]);
      if(row)inserted++;
    }
    return inserted;
  });
}

async function checkAll(){
  const automations=await db.all('SELECT id,user_id FROM flow_automations');
  let created=0;
  for(const automation of automations){
    try{created+=await reconcile(automation);}
    catch(error){console.error('[flow alert check]',error.message);}
  }
  return created;
}

/**
 * Claim each pending email once, across multiple server processes.
 * If delivery fails, it is marked failed for manual inspection rather than
 * automatically replaying a message that might already have been accepted.
 */
async function sendPending(limit=20){
  if(!process.env.SMTP_HOST)return 0;
  let sent=0;
  for(let i=0;i<limit;i++){
    const row=await db.get(`UPDATE flow_alert_history SET email_status='sending', email_started_at=NOW()
      WHERE id=(SELECT h.id FROM flow_alert_history h
        JOIN flow_alert_preferences p ON p.automation_id=h.automation_id
        WHERE h.email_status='pending' AND h.active=TRUE AND p.email_enabled=TRUE
        ORDER BY h.created_at ASC FOR UPDATE OF h SKIP LOCKED LIMIT 1)
      RETURNING id,user_id,automation_id,title,detail,severity`);
    if(!row)break;
    try{
      const user=await db.get('SELECT email FROM users WHERE id=?',[row.user_id]);
      if(!user?.email)throw Error('Recipient email missing');
      await mailer.sendFlowAlertEmail(user.email,{title:row.title,detail:row.detail,severity:row.severity});
      await db.run(`UPDATE flow_alert_history SET email_status='sent',email_sent_at=NOW()
        WHERE id=? AND email_status='sending'`,[row.id]);
      sent++;
    }catch(error){
      await db.run(`UPDATE flow_alert_history SET email_status='failed'
        WHERE id=? AND email_status='sending'`,[row.id]);
      console.error('[flow alert email]',error.message);
    }
  }
  return sent;
}

async function checkAndDeliver(){
  await checkAll();
  await sendPending();
}

module.exports={init,preferences,setPreferences,history,reconcile,checkAll,sendPending,checkAndDeliver};
