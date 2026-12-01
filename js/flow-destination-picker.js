/* Destination titles/IDs are transient. Selection changes explicit fields; browsing never edits or runs a workflow. */
(function(root){
 'use strict';
 const kinds={github:'github_issue',notion:'notion_page',airtable:'airtable_create',slack:'slack_message'};
 function mount(container,{getSelection,onPick}){
  const button=document.createElement('button'),next=document.createElement('button'),select=document.createElement('select'),status=document.createElement('p');
  const style='border:0;background:none;padding:8px 0;color:inherit;text-align:left';
  button.type=next.type='button';button.textContent='Browse destinations';next.textContent='Next destinations';
  button.style.cssText=next.style.cssText=style;select.style.cssText=style+';width:100%';
  select.setAttribute('aria-label','Available destinations');select.hidden=next.hidden=true;status.setAttribute('role','status');
  container.append(button,select,next,status);
  let serial=0,items=[],cursor=null,loaded='';
  const signature=()=>JSON.stringify(getSelection());
  function reset(){serial++;items=[];cursor=null;loaded='';select.replaceChildren();select.hidden=next.hidden=true;button.disabled=false;status.textContent='';}
  async function load(page){
   const selection=getSelection(),snapshot=signature(),request=++serial;
   if(!selection.credentialId&&selection.kind!=='slack_message'){status.textContent='Choose a saved connection first.';return;}
   button.disabled=next.disabled=true;status.textContent='Loading available destinations…';
   try{
    const owner=root.moreFlowAccount;owner.assertCurrent();
    const base=typeof root.moreApiBase==='function'?root.moreApiBase():location.origin;
    const response=await fetch(new URL(selection.kind==='slack_message'?'/flow/slack/channels':'/flow/credentials/'+encodeURIComponent(selection.credentialId)+'/destinations',base),{
     method:'POST',headers:{'Content-Type':'application/json',authorization:'Bearer '+(localStorage.getItem('more_api_token')||'')},body:JSON.stringify({kind:selection.kind,cursor:page,baseId:selection.baseId})});
    const data=await response.json();owner.assertCurrent();
    if(request!==serial||!container.isConnected)return;
    if(snapshot!==signature()){reset();status.textContent='Connection or base changed. Browse again.';return;}
    if(!response.ok)throw Error(data.error||'Destinations could not load. Enter an ID manually.');
    items=(Array.isArray(data.items)?data.items:[]).filter(item=>item.kind===selection.kind).slice(0,['airtable_create','slack_message'].includes(selection.kind)?100:20);cursor=data.nextCursor||null;loaded=snapshot;
    select.replaceChildren();const empty=document.createElement('option');empty.value='';empty.textContent='Choose a destination';select.appendChild(empty);
    for(const item of items){const option=document.createElement('option');option.value=item.id;option.textContent=item.label;select.appendChild(option);}
    select.hidden=!items.length;next.hidden=!cursor;
    status.textContent=items.length?data.message:cursor?'No matching destinations on this page. Try the next page or enter an ID manually.':data.message||'No destinations found. Check service sharing or enter an ID manually.';
   }catch(error){if(request===serial&&container.isConnected){select.hidden=next.hidden=true;items=[];status.textContent=error.message;}}
   finally{if(request===serial){button.disabled=next.disabled=false;}}
  }
  button.addEventListener('click',()=>load(null));next.addEventListener('click',()=>load(cursor));
  select.addEventListener('change',()=>{
   if(loaded!==signature()){reset();status.textContent='Connection or base changed. Browse again.';return;}
   const item=items.find(item=>item.id===select.value);if(!item)return;
   onPick(item);
   if(item.kind==='airtable_create'&&!item.table_id){reset();status.textContent='Base selected. Browse again to choose a table.';}
   else status.textContent='Destination selected: '+item.label+'. Review its settings before testing.';
  });
  return {reset};
 }
 root.MoreFlowDestinationPicker={mount,kinds};
})(window);
