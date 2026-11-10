/* Guided setup collects choices, then hands an unpublished draft to the manual editor. */
(async function(){
 'use strict';
 const editor=await window.moreFlowEditorReady;
 if(!editor)return;
 const $=id=>document.getElementById(id),dialog=$('guidedBuilder');
 const names={slack:'Slack',airtable:'Airtable',notion:'Notion',github:'GitHub'};
 function connections(){
  const destination=$('guidedDestination').value,host=MoreFlowGuided.hosts[destination];
  const select=$('guidedConnection'),selected=select.value;
  select.replaceChildren();
  const blank=document.createElement('option');blank.value='';blank.textContent='Choose later';select.appendChild(blank);
  const rows=(window.moreFlowCredentials||[]).filter(row=>row.hostname===host);
  for(const row of rows){
   const option=document.createElement('option');option.value=row.id;option.textContent=row.name;select.appendChild(option);
  }
  if(rows.some(row=>row.id===selected))select.value=selected;
  $('guidedConnectionLabel').hidden=!host;
  $('guidedConnectionStatus').textContent=destination==='slack'
   ? window.moreFlowSlackConnected===true?'Slack workspace connected.': 'Connect Slack before running in cloud.'
   : rows.length?'Choose a saved '+names[destination]+' connection.':'No saved '+names[destination]+' connection is available. You can add one or finish this later.';
 }
 function setupFields(){
  const destination=$('guidedDestination').value,container=$('guidedDestinationFields');
  container.replaceChildren();
  for(const field of MoreFlowGuided.fields[destination]){
   const label=document.createElement('label');label.textContent=field.label;
   const input=document.createElement('input');input.dataset.guidedField=field.key;
   input.placeholder=field.hint;input.pattern=field.pattern.replace(/-\]/g,'\\-]');input.maxLength=150;
   input.style.cssText='display:block;border:0;background:transparent;padding:10px 0;width:100%;color:inherit';
   input.setAttribute('aria-label',field.label);label.appendChild(input);container.appendChild(label);
  }
  $('guidedDestinationNote').textContent=destination==='airtable'
   ?'The starter expects columns named Name, Email and Message. Adjust them in the editor to match your table.'
   :'Destination IDs are not discovered automatically. Check that your connection has access to this destination.';
  connections();
 }
 function destinations(){
  $('guidedDestination').replaceChildren();
  for(const id of MoreFlowGuided.destinations[$('guidedGoal').value]){
   const option=document.createElement('option');option.value=id;option.textContent=names[id];
   $('guidedDestination').appendChild(option);
  }
  setupFields();
 }
 destinations();
 $('guidedGoal').addEventListener('change',destinations);
 $('guidedDestination').addEventListener('change',setupFields);
 window.addEventListener('more-flow-credentials-changed',connections);
 $('openGuided').addEventListener('click',()=>{connections();dialog.showModal();});
 $('guidedManageConnections').addEventListener('click',()=>{
  dialog.close();
  if($('guidedDestination').value==='slack')$('slackConnect').focus();
  else{$('apiConnectionDetails').open=true;$('apiConnectionDetails').scrollIntoView({block:'nearest'});}
 });
 $('guidedCancel').addEventListener('click',()=>dialog.close());
 $('guidedForm').addEventListener('submit',event=>{
  event.preventDefault();
  const setup={credential_id:$('guidedConnection').value};
  $('guidedDestinationFields').querySelectorAll('[data-guided-field]').forEach(input=>{setup[input.dataset.guidedField]=input.value;});
  const mapping={name:$('guidedMapName').value,email:$('guidedMapEmail').value,message:$('guidedMapMessage').value};
  let draft;
  try{draft=MoreFlowGuided.build({mapping,setup,goal:$('guidedGoal').value,destination:$('guidedDestination').value,trigger:$('guidedTrigger').value});}
  catch(error){$('guidedError').textContent=error.message;$('guidedError').hidden=false;$('guidedMapping').open=true;return;}
  $('guidedError').hidden=true;
  if(!editor.createGuidedDraft(draft))return;
  $('triggerMode').value=draft.trigger;
  $('triggerMode').dispatchEvent(new Event('change'));
  dialog.close();
  editor.validateDefinition({cloud:true});
  $('cloudStatus').textContent='Guided draft ready. Complete the highlighted setup, save to cloud, then review a real test before enabling.';
 });
})();
