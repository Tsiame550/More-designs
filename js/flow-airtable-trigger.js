/* Shared, non-executing Airtable trigger configuration. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 root.MoreFlowAirtableTrigger=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function config(definition){
  const trigger=definition?.nodes?.find(node=>node.type==='trigger');
  const value=trigger?.config?.airtable_source;
  if(!value||typeof value!=='object'||Array.isArray(value)||
   Object.keys(value).some(key=>!['credential_id','base_id','table_id','field_ids','poll_minutes'].includes(key)))throw Error('Configure the Airtable record trigger.');
  if(typeof value.credential_id!=='string'||!/^[A-Za-z0-9-]{1,80}$/.test(value.credential_id))throw Error('Choose an Airtable trigger connection.');
  if(typeof value.base_id!=='string'||!/^app[A-Za-z0-9]{14}$/.test(value.base_id))throw Error('Choose a valid Airtable trigger base.');
  if(typeof value.table_id!=='string'||!/^tbl[A-Za-z0-9]{14}$/.test(value.table_id))throw Error('Choose a valid Airtable trigger table.');
  if(!Array.isArray(value.field_ids)||!value.field_ids.length||value.field_ids.length>20||
   value.field_ids.some(id=>typeof id!=='string'||!/^fld[A-Za-z0-9]{14}$/.test(id))||new Set(value.field_ids).size!==value.field_ids.length)
   throw Error('Choose 1–20 Airtable fields to include in each trigger.');
  if(!Number.isInteger(value.poll_minutes)||value.poll_minutes<1||value.poll_minutes>60)throw Error('Poll interval must be 1–60 minutes.');
  return {credential_id:value.credential_id,base_id:value.base_id,table_id:value.table_id,
   field_ids:[...value.field_ids].sort(),poll_minutes:value.poll_minutes};
 }
 function example(value){return {airtable:{record_id:'rec00000000000000',base_id:value.base_id,table_id:value.table_id,
  created_time:'2026-01-01T00:00:00.000Z',fields:Object.fromEntries(value.field_ids.map(id=>[id,'Example value']))}};}
 return {config,example};
});
