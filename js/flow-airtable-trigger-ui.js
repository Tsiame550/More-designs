/* Airtable trigger setup uses schema metadata only; sample values are synthetic. */
(async function(){
 'use strict';
 const editor=await window.moreFlowEditorReady;if(!editor)return;
 const $=id=>document.getElementById(id);
 const ids=['airtableTriggerConnection','airtableTriggerBase','airtableTriggerTable','airtableTriggerMinutes'];
 let available=[],loadedSource='',requestId=0;
 const raw=()=>editor.getDefinition().nodes.find(node=>node.type==='trigger')?.config?.airtable_source||{};
 const identity=value=>JSON.stringify([value.credential_id||'',value.base_id||'',value.table_id||'']);
 const controls=()=>({credential_id:$('airtableTriggerConnection').value,base_id:$('airtableTriggerBase').value.trim(),
  table_id:$('airtableTriggerTable').value.trim(),poll_minutes:Number($('airtableTriggerMinutes').value),field_ids:raw().field_ids||[]});
 const message=text=>{$('airtableTriggerSetupStatus').textContent=text;};
 function renderFields(value){
  const selected=new Set(value.field_ids||[]),container=$('airtableTriggerFields');container.replaceChildren();
  const fields=available.length?available:[...selected].map(id=>({id,name:id}));
  for(const field of fields){
   const label=document.createElement('label'),input=document.createElement('input');
   label.style.cssText='display:flex;align-items:center;gap:6px';input.type='checkbox';input.value=field.id;input.checked=selected.has(field.id);input.style.width='auto';
   label.append(input,document.createTextNode(field.name));container.appendChild(label);
   input.addEventListener('change',()=>{
    const choices=[...container.querySelectorAll('input:checked')].map(el=>el.value);
    if(choices.length>20){input.checked=false;message('Choose at most 20 fields.');return;}
    editor.setAirtableTrigger({...controls(),field_ids:choices});
   });
  }
 }
 function sync(){
  const value=raw(),source=identity(value);
  if(source!==loadedSource){requestId++;available=[];loadedSource=source;}
  const select=$('airtableTriggerConnection');
  const connections=(window.moreFlowCredentials||[]).filter(item=>item.hostname==='api.airtable.com');
  select.replaceChildren(new Option('Choose a connection',''));
  for(const item of connections)select.add(new Option(item.name+
   (item.auth_type==='oauth'&&!item.scopes?.includes('data.records:read')?' (record-reading access needed)':''),item.id));
  if(value.credential_id&&!connections.some(item=>item.id===value.credential_id))select.add(new Option('Saved connection unavailable',value.credential_id));
  select.value=value.credential_id||'';
  if($('airtableTriggerBase').value!==(value.base_id||''))$('airtableTriggerBase').value=value.base_id||'';
  if($('airtableTriggerTable').value!==(value.table_id||''))$('airtableTriggerTable').value=value.table_id||'';
  if($('airtableTriggerMinutes').value!==String(value.poll_minutes??1))$('airtableTriggerMinutes').value=String(value.poll_minutes??1);
  renderFields(value);
 }
 const picker=window.MoreFlowDestinationPicker.mount($('airtableTriggerDestinations'),{
  getSelection:()=>({kind:'airtable_create',credentialId:$('airtableTriggerConnection').value,baseId:$('airtableTriggerBase').value.trim()}),
  onPick:item=>{
   const value=controls();editor.setAirtableTrigger({...value,base_id:item.base_id,table_id:item.table_id||'',field_ids:[]});
  }
 });
 for(const id of ids){
  $(id).addEventListener('change',()=>{
   const value=controls();
   if(id!=='airtableTriggerMinutes'){value.field_ids=[];picker.reset();}
   if(id==='airtableTriggerConnection'){value.base_id='';value.table_id='';}
   if(id==='airtableTriggerBase')value.table_id='';
   editor.setAirtableTrigger(value);
  });
 }
 async function api(path,body){
  window.moreFlowAccount.assertCurrent();
  const base=typeof window.moreApiBase==='function'?window.moreApiBase():location.origin;
  const response=await fetch(new URL(path,base),{method:'POST',headers:{'content-type':'application/json',
   authorization:'Bearer '+(localStorage.getItem('more_api_token')||'')},body:JSON.stringify(body)});
  const data=await response.json();window.moreFlowAccount.assertCurrent();
  if(!response.ok)throw Error(data.error||'Airtable fields could not load.');return data;
 }
 $('airtableTriggerLoadFields').addEventListener('click',async()=>{
  const value=controls(),source=identity(value),request=++requestId;
  $('airtableTriggerLoadFields').disabled=true;message('Loading field names; no record values are requested…');
  try{
   const result=await api('/flow/airtable/fields',{credential_id:value.credential_id,base_id:value.base_id,table_id:value.table_id});
   if(request!==requestId||source!==identity(raw()))return;
   available=result.fields||[];loadedSource=source;renderFields(raw());message('Choose 1–20 fields. Only these fields enter workflow jobs.');
  }catch(error){if(request===requestId)message(error.message);}
  finally{$('airtableTriggerLoadFields').disabled=false;}
 });
 $('airtableTriggerExample').addEventListener('click',()=>{
  try{const value=window.MoreFlowAirtableTrigger.config(editor.getDefinition());
   editor.setAirtableTriggerExample(window.MoreFlowAirtableTrigger.example(value));message('Example values are synthetic. Review field types before testing.');
  }catch(error){message(error.message);}
 });
 window.addEventListener('more-flow-credentials-changed',sync);
 window.addEventListener('more-flow-changed',sync);
 window.addEventListener('more-flow-definition-loaded',()=>{picker.reset();sync();});
 sync();
})();
