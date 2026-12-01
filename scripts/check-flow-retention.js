'use strict';
/**
 * READ-ONLY retention audit for MORE Flow, no updates or deletes.
 *
 * Usage (with development PostgreSQL):
 *   node scripts/check-flow-retention.js
 *
 * Database rows can contain customer data. This report returns aggregate
 * counts only; it never reads or prints individual payload values.
 */
require('dotenv').config();
const {Pool}=require('pg');
const QUERY=`
 SELECT
   COUNT(*)::int AS total_runs,
   COUNT(*) FILTER (WHERE status='succeeded')::int AS succeeded,
   COUNT(*) FILTER (WHERE status='failed')::int AS failed,
   COUNT(*) FILTER (
     WHERE status IN ('succeeded','failed','cancelled')
       AND payload::jsonb ? 'input'
   )::int AS terminal_input_retained,
   COUNT(*) FILTER (
     WHERE status='succeeded'
       AND payload::jsonb ? 'input'
   )::int AS completed_input_retained,
   COUNT(*) FILTER (
     WHERE status='failed'
       AND payload::jsonb ? 'input'
   )::int AS retryable_input_retained,
   COUNT(*) FILTER (
     WHERE status IN ('succeeded','failed','cancelled')
       AND payload::jsonb ? 'input'
       AND NULLIF(finished_at,'')::timestamptz < NOW() - INTERVAL '7 days'
   )::int AS terminal_input_older_than_7d,
   COUNT(*) FILTER (
     WHERE result IS NOT NULL
       AND (result::jsonb ? 'data' OR result::jsonb ? 'logs')
   )::int AS legacy_raw_result_records
 FROM jobs WHERE type='flow.run'`;
async function main(){
 if(!process.env.DATABASE_URL)throw Error('DATABASE_URL required for retention audit.');
 const pool=new Pool({connectionString:process.env.DATABASE_URL,max:1});
 try{
  const {rows}=await pool.query(QUERY);
  console.log('MORE Flow retention audit (aggregate counts; no data changes):');
  console.log(JSON.stringify(rows[0]||{},null,2));
  console.log('Review retention policy and existing backups before any cleanup.');
 }finally{await pool.end();}
}
if(require.main===module)main().catch(error=>{
 console.error('Retention audit failed:',error.message);process.exitCode=1;
});
module.exports={QUERY,main};
