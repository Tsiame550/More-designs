'use strict';

/**
 * Read-only, owner-scoped aggregate metrics for a saved Flow automation.
 * Deliberately do not expose payload, result, raw error, credentials, or
 * cross-tenant data. PostgreSQL aggregates avoid fetching private job rows.
 */
const db = require('./db');

function periodDays(raw) {
  const days = Number(raw);
  if (![7,30].includes(days)) throw Object.assign(new Error('days must be 7 or 30'),{status:400});
  return days;
}

async function metrics(userId, automationId, rawDays=7) {
  const days=periodDays(rawDays);
  const owned=await db.get('SELECT id FROM flow_automations WHERE id=? AND user_id=?',
    [automationId,userId]);
  if (!owned) return null;
  const params=[userId,automationId,days];
  // Durations are end-to-end from enqueue to finish, not execution-only.
  // Only completed jobs enter the denominator of the success percentage.
  const summary=await db.get(`
    SELECT COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE status='succeeded')::int AS succeeded,
      COUNT(*) FILTER (WHERE status='failed')::int AS failed,
      COUNT(*) FILTER (WHERE status='queued')::int AS queued,
      COUNT(*) FILTER (WHERE status='running')::int AS running,
      ROUND(AVG(EXTRACT(EPOCH FROM ((NULLIF(finished_at,'')::timestamp AT TIME ZONE 'UTC') - (created_at::timestamp AT TIME ZONE 'UTC')))*1000)
        FILTER (WHERE status IN ('succeeded','failed')
          AND finished_at IS NOT NULL))::bigint AS avg_elapsed_ms
    FROM jobs WHERE user_id=? AND type='flow.run'
      AND payload::jsonb->>'automationId'=?
      AND created_at::timestamptz >= NOW() - (? * INTERVAL '1 day')`,params);

  // Group in UTC so day boundaries are stable, regardless of server locale.
  const rows=await db.all(`
    SELECT TO_CHAR(DATE_TRUNC('day', created_at::timestamptz AT TIME ZONE 'UTC'),'YYYY-MM-DD') AS day,
      COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE status='succeeded')::int AS succeeded,
      COUNT(*) FILTER (WHERE status='failed')::int AS failed
    FROM jobs WHERE user_id=? AND type='flow.run'
      AND payload::jsonb->>'automationId'=?
      AND created_at::timestamptz >= NOW() - (? * INTERVAL '1 day')
    GROUP BY DATE_TRUNC('day',created_at::timestamptz AT TIME ZONE 'UTC')
    ORDER BY day ASC`,params);

  // Summarize errors into broad categories; provider error strings may
  // include user-controlled content and must not leak into analytics.
  const failures=await db.all(`
    SELECT CASE
      WHEN error ILIKE '%Worker disconnected%' THEN 'Worker interrupted'
      WHEN error ILIKE '%maximum duration%' OR error ILIKE '%timeout%'
        OR error ILIKE '%timed out%' THEN 'Time limit'
      WHEN error ILIKE '%requires cloud execution%' THEN 'Cloud configuration'
      ELSE 'Execution error'
    END AS category, COUNT(*)::int AS count
    FROM jobs WHERE user_id=? AND type='flow.run'
      AND payload::jsonb->>'automationId'=?
      AND created_at::timestamptz >= NOW() - (? * INTERVAL '1 day') AND status='failed'
    GROUP BY category ORDER BY count DESC, category ASC`,params);

  const succeeded=Number(summary?.succeeded||0), failed=Number(summary?.failed||0);
  const completed=succeeded+failed;
  return {
    period_days:days,
    total:Number(summary?.total||0),
    succeeded,failed,
    queued:Number(summary?.queued||0),
    running:Number(summary?.running||0),
    success_rate:completed?Math.round((succeeded/completed)*1000)/10:null,
    avg_elapsed_ms:summary?.avg_elapsed_ms == null?null:Number(summary.avg_elapsed_ms),
    daily:rows.map(row=>({
      day:row.day,total:Number(row.total),succeeded:Number(row.succeeded),failed:Number(row.failed)
    })),
    failure_categories:failures.map(row=>({category:row.category,count:Number(row.count)}))
  };
}

module.exports={metrics,periodDays};
