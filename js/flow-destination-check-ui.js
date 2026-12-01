/* Destination checks read visibility only and send no action content or sample input. */
(async function(){
 'use strict';
 const editor=await window.moreFlowEditorReady;if(!editor)return;
 const owner=window.moreFlowAccount;
 const inspector=document.getElementById('inspector');
 function mountPickers(){
  inspector.querySelectorAll('[data-destination-picker]:not([data-picker-mounted])').forEach(container=>{
   container.dataset.pickerMounted='true';
   container.flowPicker=MoreFlowDestinationPicker.mount(container,{
    getSelection:()=>{
     const step=editor.getDefinition().nodes.find(node=>node.id===container.dataset.destinationPicker);
     return {credentialId:step?.config?.credential_id||'',kind:step?.type,baseId:step?.type==='airtable_create'?step.config.base_id||'':undefined};
    },
    onPick:item=>{
     for(const key of ['owner','repository','parent_page_id','base_id','table_id','channel']){
      const input=inspector.querySelector('[data-prop="'+key+'"]');
      if(input&&typeof item[key]==='string'&&input.value!==item[key]){input.value=item[key];input.dispatchEvent(new Event('input',{bubbles:true}));}
     }
     if(item.kind==='airtable_create'&&!item.table_id){const table=inspector.querySelector('[data-prop="table_id"]');if(table){table.value='';table.dispatchEvent(new Event('input',{bubbles:true}));}}
    }
   });
  });
 }
 new MutationObserver(mountPickers).observe(inspector,{childList:true,subtree:true});mountPickers();
 const base=typeof window.moreApiBase==='function'?window.moreApiBase():location.origin;
 document.getElementById('inspector').addEventListener('input',event=>{
  if(event.target.dataset.prop==='base_id'){const table=inspector.querySelector('[data-prop="table_id"]');if(table?.value){table.value='';table.dispatchEvent(new Event('input',{bubbles:true}));}}
  if(['credential_id','base_id'].includes(event.target.dataset.prop))inspector.querySelectorAll('[data-destination-picker]').forEach(container=>container.flowPicker?.reset());
  const status=document.querySelector('[data-destination-status]');
  if(status)status.textContent='Settings changed. Check visibility again.';
 });
 document.getElementById('inspector').addEventListener('click',async event=>{
  const button=event.target.closest('[data-destination-check]');if(!button||button.disabled)return;
  const status=button.nextElementSibling;
  const step=editor.getDefinition().nodes.find(node=>node.id===button.dataset.destinationCheck);
  if(!step)return;
  if(!step.config?.credential_id){status.textContent='Choose a saved service connection first.';return;}
  button.disabled=true;status.textContent='Checking visibility without creating anything…';
  const generation=editor.getEditGeneration();
  try{
   owner.assertCurrent();
   const response=await fetch(new URL('/flow/credentials/'+encodeURIComponent(step.config.credential_id)+'/destination-check',base),{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+(localStorage.getItem('more_api_token')||'')},
    body:JSON.stringify({type:step.type,owner:step.config.owner,repository:step.config.repository,parent_page_id:step.config.parent_page_id})
   });
   const data=await response.json();owner.assertCurrent();
   if(!response.ok)throw Error(data.error||'Destination check failed.');
   status.textContent=generation===editor.getEditGeneration()?data.message:'The workflow changed. Check the destination again.';
  }catch(error){status.textContent=error.message;}
  finally{button.disabled=false;}
 });
})();
