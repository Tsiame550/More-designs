/* Destination checks read visibility only and send no action content or sample input. */
(async function(){
 'use strict';
 const editor=await window.moreFlowEditorReady;if(!editor)return;
 const owner=window.moreFlowAccount;
 const base=typeof window.moreApiBase==='function'?window.moreApiBase():location.origin;
 document.getElementById('inspector').addEventListener('input',()=>{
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
