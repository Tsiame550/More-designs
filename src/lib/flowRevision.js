'use strict';
/** Stable definition identity: JSONB key order must not change a queued revision. */
const crypto=require('node:crypto');
function ordered(value){
 if(Array.isArray(value))return value.map(ordered);
 if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(key=>[key,ordered(value[key])]));
 return value;
}
function fingerprint(definition){
 if(!definition||typeof definition!=='object')throw Error('Workflow definition is unavailable');
 return crypto.createHash('sha256').update(JSON.stringify(ordered(definition))).digest('hex');
}
module.exports={fingerprint};
