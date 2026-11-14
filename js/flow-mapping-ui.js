/* Field mapping UI. Definitions keep paths/transforms only; preview samples stay in memory. */
(async function(){
 'use strict';
 const editor=await window.moreFlowEditorReady;if(!editor)return;
 const model=window.MoreFlowMappings,owner=window.moreFlowAccount;
 const samples=new Map(),metadata=new Map();let editing=null,entries=[],schemaRequest=0;
 const dialog=document.createElement('dialog');dialog.id='flowMappingDialog';dialog.className='flow-mapping-dialog';
 dialog.setAttribute('aria-labelledby','flowMappingTitle');
 dialog.innerHTML='<div class="mapping-head"><div><h2 id="flowMappingTitle">Map a field</h2><p id="mappingDestination"></p></div><button type="button" id="mappingClose" class="btn">Close</button></div>'+
  '<div class="mapping-grid"><section><label for="mappingSource">Value comes from</label><select id="mappingSource"></select>'+
  '<label for="mappingSearch">Find a field</label><input id="mappingSearch" type="search" placeholder="Search fields and types">'+
  '<label for="mappingPath">Available fields</label><select id="mappingPath" size="8"></select><p id="mappingFieldNote"></p>'+
  '<button type="button" id="mappingLoadSchema" class="btn" hidden>Load Airtable field names</button>'+
  '<details><summary>Provide a representative example</summary><p>Example values stay in memory. They are never saved with the workflow or sent to a provider.</p>'+
  '<label for="mappingSample">Example JSON for this source</label><textarea id="mappingSample" rows="5" maxlength="32768" spellcheck="false"></textarea>'+
  '<button type="button" id="mappingUseSample" class="btn">Use example</button><button type="button" id="mappingClearSample" class="btn">Clear example</button></details></section>'+
  '<section><label for="mappingTargetPath">Destination</label><select id="mappingTargetPath"></select>'+
  '<div id="mappingNewKeyWrap"><label for="mappingNewKey">New JSON field name</label><input id="mappingNewKey" maxlength="128">'+
  '<button type="button" id="mappingAddKey" class="btn">Add destination field</button></div>'+
  '<button type="button" id="mappingLoadTargetSchema" class="btn" hidden>Load destination fields</button>'+
  '<div id="mappingTargetTypeWrap"><label for="mappingTargetType">Destination value type</label><select id="mappingTargetType"><option value="any">Any JSON type</option><option value="string">Text</option><option value="number">Number</option><option value="boolean">Boolean</option><option value="array">Array</option><option value="object">Object</option></select></div>'+
  '<label for="mappingTransform">Transform</label><select id="mappingTransform"></select>'+
  '<div id="mappingSeparatorWrap" hidden><label for="mappingSeparator">Join separator</label><input id="mappingSeparator" maxlength="16" value=", "></div>'+
  '<label for="mappingMissing">If the source field is missing</label><select id="mappingMissing"><option value="fail">Stop this step</option><option value="null">Use null</option><option value="fallback">Use a fallback literal</option></select>'+
  '<div id="mappingFallbackWrap" hidden><label for="mappingFallbackType">Fallback type</label><select id="mappingFallbackType"><option value="string">Text</option><option value="number">Number</option><option value="boolean">Boolean</option><option value="null">Null</option></select>'+
  '<label for="mappingFallback">Fallback value</label><input id="mappingFallback" maxlength="1000"></div>'+
  '<button type="button" id="mappingPreview" class="btn">Preview transformation</button><pre id="mappingPreviewOutput" role="status"></pre>'+
  '<p id="mappingNotice" role="status"></p><button type="button" id="mappingApply" class="btn primary">Apply mapping</button></section></div>';
 document.body.appendChild(dialog);
 const $=id=>document.getElementById(id);
 const names={identity:'Keep original type',text:'Convert to text',number:'Convert to number',boolean:'Convert to boolean',
  trim:'Trim whitespace',lowercase:'Lowercase',uppercase:'Uppercase',json:'Parse JSON',stringify:'JSON text',join:'Join array'};
 for(const op of model.transforms)$('mappingTransform').add(new Option(names[op],op));
 const flow=()=>editor.getDefinition();
 const selectedNode=()=>flow().nodes.find(node=>node.id===editing?.nodeId);
 const sourceNode=()=>flow().nodes.find(node=>node.id===$('mappingSource').value);
 const signature=node=>JSON.stringify({type:node?.type,config:node?.config});
 const airtableIdentity=source=>JSON.stringify([source?.credential_id,source?.base_id,source?.table_id]);
 function notice(message){$('mappingNotice').textContent=message;}
 function assertEditing(){owner.assertCurrent();if(!editing||editor.getEditGeneration()!==editing.generation)throw Error('Workflow changed. Reopen field mapping.');}
 function sampleFor(node){
  const cached=samples.get(node.id);if(cached&&cached.signature===signature(node))return cached.value;
  if(cached)samples.delete(node.id);
  if(node.type==='trigger')try{return JSON.parse(window.flowInput||'{}');}catch{}
  return undefined;
 }
 function options(){
  $('mappingSeparatorWrap').hidden=$('mappingTransform').value!=='join';
  $('mappingFallbackWrap').hidden=$('mappingMissing').value!=='fallback';
  $('mappingFallback').disabled=$('mappingFallbackType').value==='null';
  $('mappingPreviewOutput').textContent='';
 }
 function refreshPaths(preferred){
  if(!editing)return;const node=sourceNode();if(!node){$('mappingPath').replaceChildren();entries=[];notice('Choose an available source step.');return;}
  const labels={},schema=metadata.get(airtableIdentity(node.config?.airtable_source));
  if(schema)for(const field of schema)labels['airtable.fields.'+field.id]=field.name;
  entries=model.catalog(flow(),node.id,sampleFor(node),labels);
  if(preferred&&!entries.some(item=>JSON.stringify(item.path)===JSON.stringify(preferred)))
   entries.push({path:preferred,type:'unknown',origin:'saved',label:preferred.join(' → ')||'Whole value'});
  const query=$('mappingSearch').value.trim().toLowerCase();
  const chooser=$('mappingPath'),previous=preferred?JSON.stringify(preferred):chooser.value;chooser.replaceChildren();
  for(const item of entries.filter(item=>(item.label+' '+item.type).toLowerCase().includes(query))){
   chooser.add(new Option(item.label+' · '+item.type+' · '+item.origin,JSON.stringify(item.path)));
  }
  if([...chooser.options].some(option=>option.value===previous))chooser.value=previous;
  else if(chooser.options.length)chooser.selectedIndex=0;
  $('mappingLoadSchema').hidden=!node.config?.airtable_source;
  $('mappingFieldNote').textContent='Sample fields are examples, not a guarantee. Provider outputs need a mock response in safe tests.';
  $('mappingPreviewOutput').textContent='';
 }
 function refreshTargets(rule){
  const node=selectedNode(),field=editing.field,chooser=$('mappingTargetPath');chooser.replaceChildren();
  const json=model.isJson(node,field);$('mappingNewKeyWrap').hidden=!json;
  $('mappingTargetTypeWrap').hidden=!(json||node.type==='set'||field==='condition_input');
  $('mappingTargetType').value=rule?.target.expected_type||'any';
  $('mappingLoadTargetSchema').hidden=node.type!=='airtable_create'||field!=='fields';
  chooser.add(new Option(json?'Whole JSON value':'This field','[]'));
  if(json){
   let object;try{object=JSON.parse(node.config?.[field]||'{}');}catch{}
   let count=0;
   function walk(value,parts,depth){
    if(++count>100||depth>6)return;
    if(parts.length)chooser.add(new Option(parts.join(' → '),JSON.stringify(parts)));
    if(value&&typeof value==='object')for(const [key,item] of Object.entries(value))if(!['__proto__','prototype','constructor'].includes(key))walk(item,[...parts,key],depth+1);
   }
   walk(object,[],0);
  }
  if(rule&&!Array.from(chooser.options).some(option=>option.value===JSON.stringify(rule.target.path)))chooser.add(new Option(rule.target.path.join(' → ')||'Whole value',JSON.stringify(rule.target.path)));
  chooser.value=JSON.stringify(rule?.target.path||[]);
 }
 function buildRule(){
  assertEditing();if(!$('mappingPath').value)throw Error('Choose an available source field.');
  const rule={target:{field:editing.field,path:JSON.parse($('mappingTargetPath').value)},
   source:{node_id:$('mappingSource').value,path:JSON.parse($('mappingPath').value)},
   transform:$('mappingTransform').value,required:$('mappingMissing').value==='fail'};
  if(!$('mappingTargetTypeWrap').hidden&&$('mappingTargetType').value!=='any')rule.target.expected_type=$('mappingTargetType').value;
  if(rule.transform==='join')rule.separator=$('mappingSeparator').value;
  if($('mappingMissing').value==='fallback'){
   const type=$('mappingFallbackType').value,raw=$('mappingFallback').value;
   if(type==='null')rule.fallback=null;
   else if(type==='string')rule.fallback=raw;
   else if(type==='number'){
    if(!raw.trim()||!Number.isFinite(Number(raw)))throw Error('Enter a numeric fallback.');rule.fallback=Number(raw);
   }else{if(!/^(true|false)$/i.test(raw))throw Error('Enter true or false for the fallback.');rule.fallback=raw.toLowerCase()==='true';}
  }
  model.validateRule(flow(),selectedNode(),rule);return rule;
 }
 function open(nodeId,field,index=null){
  owner.assertCurrent();const node=flow().nodes.find(node=>node.id===nodeId);if(!node)return;
  const rule=index===null?null:node.config?.field_mappings?.[index];
  editing={nodeId,field,index,generation:editor.getEditGeneration()};
  $('mappingDestination').textContent=(node.label||node.type)+' · '+field.replaceAll('_',' ');
  $('mappingSource').replaceChildren();
  for(const source of model.sources(flow(),nodeId))$('mappingSource').add(new Option(source.label+' · '+source.id,source.id));
  if(rule&&!Array.from($('mappingSource').options).some(option=>option.value===rule.source.node_id))
   $('mappingSource').add(new Option('Source step unavailable',rule.source.node_id));
  if(rule)$('mappingSource').value=rule.source.node_id;
  $('mappingSearch').value='';$('mappingSample').value='';$('mappingNewKey').value='';
  $('mappingTransform').value=rule?.transform||'identity';$('mappingMissing').value=rule&&Object.prototype.hasOwnProperty.call(rule,'fallback')?'fallback':rule?.required===false?'null':'fail';
  $('mappingFallbackType').value=rule?.fallback===null?'null':rule&&'fallback'in rule?typeof rule.fallback:'string';
  $('mappingFallback').value=rule&&'fallback'in rule?String(rule.fallback??''):'';
  $('mappingSeparator').value=rule?.separator??', ';refreshTargets(rule);options();refreshPaths(rule?.source.path);notice('');
  dialog.showModal();
 }
 function decorate(){
  const id=editor.getSelectedNodeId(),node=flow().nodes.find(item=>item.id===id);if(!node)return;
  const inspector=$('inspector');inspector.querySelectorAll('.flow-mapping-tools').forEach(el=>el.remove());
  for(const control of inspector.querySelectorAll('[data-prop]')){
   const field=node.type==='condition'&&control.dataset.prop==='field'?'condition_input':control.dataset.prop;
   if(!(model.targets[node.type]||[]).includes(field))continue;
   const tools=document.createElement('div');tools.className='flow-mapping-tools';
   const add=document.createElement('button');add.type='button';add.className='btn';add.textContent='Map field';
   add.setAttribute('aria-label','Map '+field+' for '+node.id);add.addEventListener('click',()=>{
    const index=node.config?.field_mappings?.findIndex(rule=>rule.target?.field===field&&!rule.target.path?.length)??-1;
    open(node.id,field,index<0?null:index);
   });tools.appendChild(add);
   const list=node.config?.field_mappings||[];
   for(let index=0;index<list.length;index++){
    const rule=list[index];if(rule.target?.field!==field)continue;
    const row=document.createElement('div'),text=document.createElement('small'),edit=document.createElement('button'),remove=document.createElement('button');
    text.textContent=(rule.source.node_id||'Missing source')+' → '+(rule.target.path?.join(' → ')||field)+' · '+(names[rule.transform||'identity']||'Unknown transform');
    edit.type=remove.type='button';edit.textContent='Edit mapping';remove.textContent='Remove mapping';edit.className=remove.className='btn';
    edit.addEventListener('click',()=>open(node.id,field,index));remove.addEventListener('click',()=>{
     try{editor.setFieldMappings(node.id,list.filter((_,item)=>item!==index),editor.getEditGeneration());}
     catch(error){notice(error.message);window.alert(error.message);}
    });row.append(text,edit,remove);tools.appendChild(row);
   }
   const overridden=list.some(rule=>rule.target?.field===field&&!rule.target.path?.length);
   if(overridden){control.readOnly=true;const info=document.createElement('small');info.textContent='This value comes from its mapping.';tools.appendChild(info);
    control.parentElement.querySelectorAll('.flow-variable-picker button').forEach(button=>{button.disabled=true;});}
   control.parentElement.appendChild(tools);
  }
  if(node.config?.field_mappings?.length){
   const clear=document.createElement('button');clear.className='flow-mapping-tools btn';clear.type='button';clear.textContent='Clear all mappings on this step';
   clear.addEventListener('click',()=>editor.setFieldMappings(node.id,[],editor.getEditGeneration()));inspector.appendChild(clear);
  }
 }
 $('mappingClose').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{schemaRequest++;editing=null;$('mappingSample').value='';$('mappingPreviewOutput').textContent='';});
 $('mappingSource').addEventListener('change',()=>{$('mappingSample').value='';$('mappingSearch').value='';refreshPaths();});
 $('mappingSearch').addEventListener('input',()=>refreshPaths());
 for(const id of ['mappingTransform','mappingMissing','mappingFallbackType'])$(id).addEventListener('change',options);
 $('mappingPath').addEventListener('change',()=>{$('mappingPreviewOutput').textContent='';});
 $('mappingTargetPath').addEventListener('change',()=>{
  const type=$('mappingTargetPath').selectedOptions[0]?.dataset.type;if(type)$('mappingTargetType').value=type;
  $('mappingPreviewOutput').textContent='';
 });
 $('mappingAddKey').onclick=()=>{
  const key=$('mappingNewKey').value;if(!key||key.length>128||['__proto__','prototype','constructor'].includes(key)){notice('Choose a safe JSON field name.');return;}
  const value=JSON.stringify([key]);if(!Array.from($('mappingTargetPath').options).some(option=>option.value===value))$('mappingTargetPath').add(new Option(key,value));
  $('mappingTargetPath').value=value;$('mappingNewKey').value='';
 };
 $('mappingUseSample').onclick=()=>{
  try{assertEditing();const node=sourceNode();if(!node)throw Error('Choose a source step.');
   const raw=$('mappingSample').value;if(new TextEncoder().encode(raw).byteLength>32768)throw Error('Example exceeds 32 KB.');
   const value=JSON.parse(raw);samples.set(node.id,{signature:signature(node),value});$('mappingSample').value='';refreshPaths();notice('Example loaded in memory. It is not part of the workflow.');
  }catch{notice('Enter valid example JSON up to 32 KB.');}
 };
 $('mappingClearSample').onclick=()=>{const node=sourceNode();if(node)samples.delete(node.id);$('mappingSample').value='';refreshPaths();notice('Example cleared. Trigger fields may still come from the editor test input.');};
 $('mappingPreview').onclick=()=>{
  try{const rule=buildRule(),sample=sampleFor(sourceNode());if(sample===undefined)throw Error('Add a representative example to preview this output.');
   const result=model.preview(rule,sample,selectedNode());$('mappingPreviewOutput').textContent=result.ok?result.type+' · '+result.value:result.message;
  }catch(error){notice(error.message);}
 };
 $('mappingApply').onclick=()=>{
  try{const rule=buildRule(),node=selectedNode(),list=[...(node.config?.field_mappings||[])];
   if(editing.index===null)list.push(rule);else list[editing.index]=rule;
   editor.setFieldMappings(node.id,list,editing.generation);dialog.close();
  }catch(error){notice(error.message);}
 };
 $('mappingLoadSchema').onclick=async()=>{
  const request=++schemaRequest;
  try{assertEditing();const source=sourceNode()?.config?.airtable_source;if(!source)return;
   const identity=airtableIdentity(source),base=typeof window.moreApiBase==='function'?window.moreApiBase():location.origin;
   const response=await fetch(new URL('/flow/airtable/fields',base),{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+localStorage.getItem('more_api_token')},
    body:JSON.stringify({credential_id:source.credential_id,base_id:source.base_id,table_id:source.table_id})});
   const data=await response.json();assertEditing();if(request!==schemaRequest||identity!==airtableIdentity(sourceNode()?.config?.airtable_source))return;
   if(!response.ok)throw Error('Field names could not load. Check base access.');metadata.set(identity,data.fields||[]);refreshPaths();notice('Loaded schema names only. No record values were requested.');
  }catch(error){if(request===schemaRequest)notice(error.message);}
 };
 $('mappingLoadTargetSchema').onclick=async()=>{
  const request=++schemaRequest;
  try{assertEditing();const node=selectedNode(),config=node.config||{};
   const base=typeof window.moreApiBase==='function'?window.moreApiBase():location.origin;
   const response=await fetch(new URL('/flow/airtable/fields',base),{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+localStorage.getItem('more_api_token')},
    body:JSON.stringify({credential_id:config.credential_id,base_id:config.base_id,table_id:config.table_id})});
   const data=await response.json();assertEditing();if(request!==schemaRequest)return;
   if(!response.ok)throw Error('Destination fields could not load. Choose a static base/table and check access.');
   const types={number:'number',currency:'number',percent:'number',duration:'number',rating:'number',count:'number',autoNumber:'number',
    checkbox:'boolean',multipleSelects:'array',multipleRecordLinks:'array',multipleAttachments:'array',multipleCollaborators:'array',
    singleCollaborator:'object',singleLineText:'string',multilineText:'string',richText:'string',email:'string',url:'string',phoneNumber:'string',singleSelect:'string',date:'string',dateTime:'string'};
   const chooser=$('mappingTargetPath');
   let existing={};try{existing=JSON.parse(config.fields||'{}');}catch{}
   for(const field of data.fields||[]){
    if(!/^fld[A-Za-z0-9]{14}$/.test(field.id))continue;
    const key=Object.prototype.hasOwnProperty.call(existing,field.name)?field.name:field.id;
    const value=JSON.stringify([key]),current=Array.from(chooser.options).find(option=>option.value===value);
    const option=current||new Option('',value);option.textContent=field.name+' · '+(types[field.type]||'any');
    option.dataset.type=types[field.type]||'any';if(!current)chooser.add(option);
   }
   notice('Loaded destination names and types only. Choose a field from Destination.');
  }catch(error){if(request===schemaRequest)notice(error.message);}
 };
 function clearContext(){samples.clear();metadata.clear();if(dialog.open)dialog.close();}
 window.addEventListener('more-flow-definition-loaded',clearContext);
 window.addEventListener('more-flow-new',clearContext);
 window.addEventListener('pagehide',clearContext);
 window.addEventListener('storage',event=>{if(event.key==='more_api_token'||event.key===null)clearContext();});
 window.addEventListener('more-flow-inspector-rendered',decorate);
 decorate();
})();
