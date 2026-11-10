/* Guided setup collects choices, then hands an unpublished draft to the manual editor. */
(async function(){
 'use strict';
 const editor=await window.moreFlowEditorReady;
 if(!editor)return;
 const $=id=>document.getElementById(id),dialog=$('guidedBuilder');
 const choicesKey=window.moreFlowAccount.storageKey+'.guided';
 let reviewed='',preferredConnection='',primaryPicker=null;

 function resetReview(){
  reviewed='';$('guidedReview').hidden=true;$('guidedSubmit').textContent='Review draft';
 }
 function review(draft){
  const content=$('guidedReviewContent'),issues=$('guidedReviewIssues');
  content.replaceChildren();issues.replaceChildren();
  $('guidedReviewSummary').textContent=(draft.trigger==='webhook'?'When another app sends an event':'When you start it manually')+
   ', '+(draft.steps.length>1?'perform '+draft.steps.length+' actions in order':draft.definition.name.toLowerCase()+' using '+names[$('guidedDestination').value])+'.';
  const rule=draft.definition.nodes.find(step=>step.id==='rule');
  $('guidedReviewRule').hidden=!rule;
  if(rule)$('guidedReviewRule').textContent='Only continue when '+rule.config.field+' '+
   ({exists:'has a value',equals:'equals',contains:'contains'}[rule.config.operator])+
   (rule.config.operator==='exists'?'':' "'+rule.config.value+'"')+'. With synthetic sample data: '+
   (MoreFlowEngine.evaluate(rule,draft.input)?'the action sequence would run.':'the action sequence would be skipped.');
  for(const [index,step] of draft.steps.entries())for(const item of MoreFlowGuided.preview(draft,MoreFlowEngine,step.id)){
   const label=document.createElement('dt'),value=document.createElement('dd');
   label.textContent=(draft.steps.length>1?(index+1)+'. '+names[step.destination]+' · ':'')+item.label;value.textContent=item.value;
   value.style.cssText='margin:4px 0 14px;white-space:pre-wrap';
   content.append(label,value);
  }
  const report=MoreFlowDiagnostics.inspect(draft.definition,MoreFlowEngine,{
   cloud:true,credentials:window.moreFlowCredentials,slackConnected:window.moreFlowSlackConnected
  });
  $('guidedReviewReadiness').textContent=report.ready
   ?'Setup looks complete. Provider access and permissions still need a real test.'
   :'You can create the draft now, but finish these items before running in cloud:';
  for(const issue of report.issues){
   const item=document.createElement('li'),index=draft.steps.findIndex(step=>step.id===issue.nodeId);
   item.textContent=(draft.steps.length>1&&index>=0?'Action '+(index+1)+': ':'')+issue.message;issues.appendChild(item);
  }
  reviewed=JSON.stringify(draft);
  $('guidedReview').hidden=false;$('guidedSubmit').textContent='Create draft';
  $('guidedReview').focus();
 }
 const names={slack:'Slack',airtable:'Airtable',notion:'Notion',github:'GitHub'};
 function manageConnections(destination){
  dialog.close();
  if(destination==='slack')$('slackConnect').focus();
  else{$('apiConnectionDetails').open=true;$('apiConnectionDetails').scrollIntoView({block:'nearest'});}
 }
 const additional=MoreFlowGuidedActions.create($('guidedAdditionalActions'),{
  onChange:()=>{resetReview();$('guidedAddAction').disabled=additional.get().length>=4;},
  onManage:manageConnections
 });
 $('guidedAddAction').addEventListener('click',()=>additional.add());
 primaryPicker=MoreFlowDestinationPicker.mount($('guidedDestinationPicker'),{
  getSelection:()=>({credentialId:$('guidedConnection').value,kind:MoreFlowDestinationPicker.kinds[$('guidedDestination').value],baseId:$('guidedDestination').value==='airtable'?$('guidedDestinationFields').querySelector('[data-guided-field="base_id"]')?.value||'':undefined}),
  onPick:item=>{
   for(const key of ['owner','repository','parent_page_id','base_id','table_id','channel']){
    const input=$('guidedDestinationFields').querySelector('[data-guided-field="'+key+'"]');
    if(input&&typeof item[key]==='string'&&input.value!==item[key]){input.value=item[key];input.dispatchEvent(new Event('input',{bubbles:true}));}
   }
  }
 });
 function connections(){
  const destination=$('guidedDestination').value,host=MoreFlowGuided.hosts[destination];
  const select=$('guidedConnection'),selected=select.value||preferredConnection;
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
  $('guidedDestinationPicker').hidden=!MoreFlowDestinationPicker.kinds[destination];
  primaryPicker?.reset();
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
   :destination==='slack'?'Browse public channels the bot has joined, or enter a private channel ID manually.':'Browse available destinations or enter an ID manually. Check access before a real test.';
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
 // Sample values are transient; only discovered path names enter option elements.
 $('guidedFindFields').addEventListener('click',()=>{
  const raw=$('guidedSampleEvent').value;
  $('guidedSampleEvent').value='';
  resetReview();
  try{
   const paths=MoreFlowGuided.discover(raw);
   $('guidedAvailablePaths').replaceChildren();
   for(const path of paths){const option=document.createElement('option');option.value=path;$('guidedAvailablePaths').appendChild(option);}
   for(const field of ['Name','Email','Message']){
    const select=$('guidedPick'+field);select.replaceChildren();
    const blank=document.createElement('option');blank.value='';blank.textContent='Choose a field from the sample';select.appendChild(blank);
    for(const path of paths){const option=document.createElement('option');option.value=path;option.textContent=path;select.appendChild(option);}
    select.hidden=false;
   }
   $('guidedSampleStatus').textContent=paths.length+' field paths found. Choose the fields below. Sample values were cleared.';
  }catch(error){
   $('guidedAvailablePaths').replaceChildren();
   for(const field of ['Name','Email','Message']){$('guidedPick'+field).replaceChildren();$('guidedPick'+field).hidden=true;}
   $('guidedSampleStatus').textContent=error.message+' Sample values were cleared.';
  }
 });
 for(const field of ['Name','Email','Message']){
  $('guidedPick'+field).addEventListener('change',()=>{
   if($('guidedPick'+field).value)$('guidedMap'+field).value=$('guidedPick'+field).value;
   resetReview();
  });
 }
 dialog.addEventListener('close',()=>{$('guidedSampleEvent').value='';});
 destinations();
 // Restore the last reviewed form only; the current canvas remains authoritative.
 try{
  const raw=localStorage.getItem(choicesKey);
  if(raw){
   const choices=JSON.parse(raw);MoreFlowGuided.build(choices);
   $('guidedGoal').value=choices.goal;destinations();
   $('guidedDestination').value=choices.destination;setupFields();
   $('guidedTrigger').value=choices.trigger;
   additional.set(choices.additionalActions||[]);
   preferredConnection=choices.setup?.credential_id||'';connections();
   $('guidedDestinationFields').querySelectorAll('[data-guided-field]').forEach(input=>{input.value=choices.setup?.[input.dataset.guidedField]||'';});
   for(const key of ['Name','Email','Message'])$('guidedMap'+key).value=choices.mapping?.[key.toLowerCase()]||key.toLowerCase();
   $('guidedRuleEnabled').checked=!!choices.filter;
   if(choices.filter){$('guidedRuleField').value=choices.filter.field;$('guidedRuleOperator').value=choices.filter.operator;$('guidedRuleValue').value=choices.filter.value||'';}
   $('guidedRuleValueLabel').hidden=$('guidedRuleOperator').value==='exists';
   $('guidedHelp').textContent='Your last reviewed choices were restored. The current canvas has not changed. Creating a new draft replaces it only after confirmation.';
  }
 }catch(_){}
 $('guidedGoal').addEventListener('change',destinations);
 $('guidedDestination').addEventListener('change',()=>{preferredConnection='';setupFields();});
 $('guidedDestinationFields').addEventListener('input',event=>{
  if(event.target.dataset.guidedField==='base_id'){
   const table=$('guidedDestinationFields').querySelector('[data-guided-field="table_id"]');if(table)table.value='';primaryPicker.reset();
  }
 });
 $('guidedConnection').addEventListener('change',()=>{preferredConnection=$('guidedConnection').value;primaryPicker.reset();});
 window.addEventListener('more-flow-slack-changed',()=>{connections();additional.refreshConnections();resetReview();});
 window.addEventListener('more-flow-credentials-changed',()=>{connections();additional.refreshConnections();resetReview();});
 $('guidedForm').addEventListener('input',resetReview);
 $('guidedForm').addEventListener('change',resetReview);
 $('openGuided').addEventListener('click',()=>{connections();resetReview();dialog.showModal();});
 $('guidedManageConnections').addEventListener('click',()=>manageConnections($('guidedDestination').value));
 $('guidedRuleOperator').addEventListener('change',()=>{
  $('guidedRuleValueLabel').hidden=$('guidedRuleOperator').value==='exists';
 });
 $('guidedCancel').addEventListener('click',()=>dialog.close());
 $('guidedForm').addEventListener('submit',event=>{
  event.preventDefault();
  const setup={credential_id:$('guidedConnection').value};
  $('guidedDestinationFields').querySelectorAll('[data-guided-field]').forEach(input=>{setup[input.dataset.guidedField]=input.value;});
  const mapping={name:$('guidedMapName').value,email:$('guidedMapEmail').value,message:$('guidedMapMessage').value};
  let draft,choices;
  try{choices={additionalActions:additional.get(),filter:$('guidedRuleEnabled').checked?{field:$('guidedRuleField').value,operator:$('guidedRuleOperator').value,value:$('guidedRuleValue').value}:null,mapping,setup,goal:$('guidedGoal').value,destination:$('guidedDestination').value,trigger:$('guidedTrigger').value};draft=MoreFlowGuided.build(choices);}
  catch(error){$('guidedError').textContent=error.message;$('guidedError').hidden=false;$('guidedMapping').open=true;if($('guidedRuleEnabled').checked)$('guidedRule').open=true;return;}
  $('guidedError').hidden=true;
  if(reviewed!==JSON.stringify(draft)){
    try{localStorage.setItem(choicesKey,JSON.stringify(choices));}catch(_){}
    review(draft);return;
  }
  if(!editor.createGuidedDraft(draft))return;
  $('triggerMode').value=draft.trigger;
  $('triggerMode').dispatchEvent(new Event('change'));
  dialog.close();
  editor.validateDefinition({cloud:true});
  $('cloudStatus').textContent='Guided draft ready. Complete the highlighted setup, save to cloud, then review a real test before enabling.';
 });
})();
