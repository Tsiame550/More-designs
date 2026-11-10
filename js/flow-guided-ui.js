/* Guided setup collects choices, then hands an unpublished draft to the manual editor. */
(async function(){
 'use strict';
 const editor=await window.moreFlowEditorReady;
 if(!editor)return;
 const $=id=>document.getElementById(id),dialog=$('guidedBuilder');
 const names={slack:'Slack',airtable:'Airtable',notion:'Notion',github:'GitHub'};
 function destinations(){
  $('guidedDestination').replaceChildren();
  for(const id of MoreFlowGuided.destinations[$('guidedGoal').value]){
   const option=document.createElement('option');option.value=id;option.textContent=names[id];
   $('guidedDestination').appendChild(option);
  }
 }
 destinations();
 $('guidedGoal').addEventListener('change',destinations);
 $('openGuided').addEventListener('click',()=>dialog.showModal());
 $('guidedCancel').addEventListener('click',()=>dialog.close());
 $('guidedForm').addEventListener('submit',event=>{
  event.preventDefault();
  const draft=MoreFlowGuided.build({goal:$('guidedGoal').value,destination:$('guidedDestination').value,trigger:$('guidedTrigger').value});
  if(!editor.createGuidedDraft(draft))return;
  $('triggerMode').value=draft.trigger;
  $('triggerMode').dispatchEvent(new Event('change'));
  dialog.close();
  editor.validateDefinition({cloud:true});
  $('cloudStatus').textContent='Guided draft ready. Complete the highlighted setup, save to cloud, then review a real test before enabling.';
 });
})();
