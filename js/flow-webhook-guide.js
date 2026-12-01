/* Synthetic webhook examples preserve input field shape without copying private values. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 root.MoreFlowWebhookGuide=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function sample(raw){
  if(typeof raw!=='string'||new TextEncoder().encode(raw).byteLength>16384)throw Error('Use a sample input smaller than 16 KB.');
  let input;try{input=JSON.parse(raw);}catch(_){throw Error('Set valid JSON sample input in the trigger inspector first.');}
  if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Sample input must be a JSON object.');
  let fields=0;
  function shape(value,depth=0){
   if(depth>8)throw Error('Sample input nesting exceeds eight levels.');
   if(Array.isArray(value))return value.length?[shape(value[0],depth+1)]:[];
   if(value&&typeof value==='object'){
    const output=Object.create(null);
    for(const [key,item] of Object.entries(value)){
     if(['__proto__','constructor','prototype'].includes(key)||/token|secret|password|authorization|cookie|credential|api.?key/i.test(key))continue;
     if(++fields>200)throw Error('Use sample input with at most 200 fields.');
     output[key]=shape(item,depth+1);
    }
    return output;
   }
   if(typeof value==='number')return 1;
   if(typeof value==='boolean')return true;
   return value===null?null:'Example value';
  }
  return JSON.stringify(shape(input),null,2);
 }
 return {sample};
});
