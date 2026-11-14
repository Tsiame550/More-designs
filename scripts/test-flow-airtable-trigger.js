'use strict';
const assert=require('node:assert/strict');
const {config,example}=require('../js/flow-airtable-trigger');
const source={credential_id:'connection-1',base_id:'app1234567890ABCD',table_id:'tbl1234567890ABCD',
 field_ids:['fldABCDEFGHIJKLMN','fld1234567890ABCD'],poll_minutes:2};
const definition=value=>({nodes:[{id:'start',type:'trigger',config:{airtable_source:value}}],edges:[]});
const checked=config(definition(source));
assert.deepEqual(checked.field_ids,['fld1234567890ABCD','fldABCDEFGHIJKLMN']);
assert.deepEqual(source.field_ids,['fldABCDEFGHIJKLMN','fld1234567890ABCD']);
assert.deepEqual(Object.keys(example(checked).airtable.fields),checked.field_ids);
assert.equal(example(checked).airtable.record_id,'rec00000000000000');
for(const invalid of [null,{}, {...source,token:'SECRET'},{...source,credential_id:'../other'},
 {...source,base_id:'https://untrusted.invalid'},{...source,table_id:'../../table'},
 {...source,field_ids:[]},{...source,field_ids:['fld1234567890ABCD','fld1234567890ABCD']},
 {...source,field_ids:['Name']},{...source,poll_minutes:0},{...source,poll_minutes:61},{...source,poll_minutes:1.5}])
 assert.throws(()=>config(definition(invalid)));
const {restore}=require('../js/flow-draft-settings');
assert.deepEqual(restore(JSON.stringify({automationId:'a',trigger_kind:'airtable'}),'a'),
 {trigger_kind:'airtable',schedule_minutes:null,schedule_rule:null});
const {matches}=require('../js/flow-publication');
const flow=definition(source);
assert.equal(matches({trigger_kind:'airtable',definition:flow},flow,{trigger_kind:'airtable'}),true);
assert.equal(matches({trigger_kind:'airtable',definition:flow},definition({...source,table_id:'tblABCDEFGHIJKLMN'}),{trigger_kind:'airtable'}),false);
console.log('Airtable new-record trigger: configuration, synthetic input, draft recovery and publication comparisons passed');
