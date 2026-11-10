/* MORE Flow API credentials panel. The token is submitted once, never kept in memory. */
(async function(){
'use strict';
const owner=await window.moreFlowAccountReady.catch(()=>null);
if(!owner)return;
const $=id=>document.getElementById(id);
const base=typeof window.moreApiBase==='function'?window.moreApiBase():location.origin;
function token(){try{return localStorage.getItem('more_api_token')||'';}catch{return '';}}
async function api(path,options={}){
  owner.assertCurrent();
  if(!token())throw Error('Sign in to manage API connections.');
  const response=await fetch(new URL(path,base).href,{
    ...options,
    headers:{'content-type':'application/json','authorization':'Bearer '+token(),...(options.headers||{})}
  });
  const body=await response.json().catch(()=>({}));
  owner.assertCurrent();
  if(!response.ok)throw Error(body.error||'API connection request failed');
  return body;
}
function message(value){$('apiConnectionStatus').textContent=value;}
function render(rows){
  // Only safe metadata enters the page, never token ciphertext or plaintext.
  window.moreFlowCredentials=rows.map(c=>({id:c.id,name:c.name,hostname:c.hostname}));
  $('apiConnectionCount').textContent=String(rows.length);
  const list=$('apiConnectionList');list.replaceChildren();
  if(!rows.length)list.textContent='No saved API connections.';
  for(const c of rows){
    const line=document.createElement('div');line.className='api-connection-row';
    const text=document.createElement('div'),name=document.createElement('strong'),host=document.createElement('small');
    name.textContent=c.name;host.textContent=c.hostname;
    text.append(name,host);
    const button=document.createElement('button');button.type='button';button.textContent='Remove';
    button.setAttribute('aria-label','Remove '+c.name);
    button.addEventListener('click',async()=>{
      if(!confirm('Remove API connection "'+c.name+'"? Workflows using it will fail until updated.'))return;
      button.disabled=true;
      try{await api('/flow/credentials/'+encodeURIComponent(c.id),{method:'DELETE'});
        await refresh();message('Connection removed.');
      }catch(err){button.disabled=false;message(err.message);}
    });
    const check=document.createElement('button');check.type='button';check.textContent='Check access';
    check.style.cssText='border:0;background:none;padding:8px';
    check.setAttribute('aria-label','Check access for '+c.name);
    const outcome=document.createElement('small');outcome.setAttribute('role','status');
    text.appendChild(outcome);
    check.addEventListener('click',async()=>{
      check.disabled=true;outcome.textContent='Checking read-only access…';
      try{
        const result=await api('/flow/credentials/'+encodeURIComponent(c.id)+'/check',{method:'POST'});
        outcome.textContent=result.message+' Checked '+new Date(result.checked_at).toLocaleTimeString();
      }catch(error){outcome.textContent=error.message;}
      finally{check.disabled=false;}
    });
    line.append(text,check,button);list.appendChild(line);
  }
  window.dispatchEvent(new Event('more-flow-credentials-changed'));
}
async function refresh(){
  let result;
  try{result=await api('/flow/credentials');}
  catch(error){window.moreFlowCredentials=undefined;throw error;}
  render(Array.isArray(result.credentials)?result.credentials:[]);
}
$('apiConnectionDetails').addEventListener('toggle',()=>{
  if($('apiConnectionDetails').open)refresh().catch(err=>message(err.message));
});
$('apiConnectionForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const button=$('apiConnectionCreate');
  const value=$('apiConnectionToken').value;
  button.disabled=true;
  try{
    await api('/flow/credentials',{method:'POST',body:JSON.stringify({
      name:$('apiConnectionName').value.trim(),
      hostname:$('apiConnectionHost').value.trim().toLowerCase(),
      token:value
    })});
    $('apiConnectionToken').value='';
    $('apiConnectionName').value='';
    $('apiConnectionHost').value='';
    await refresh();
    message('API connection saved securely. Select it in an HTTP node.');
  }catch(err){
    $('apiConnectionToken').value='';
    message(err.message+' Reenter the token to try again.');
  }finally{button.disabled=false;}
});
if(token())refresh().catch(err=>message(err.message));
})();
