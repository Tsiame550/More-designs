/* MORE Flow API credentials panel. The token is submitted once, never kept in memory. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const base=typeof window.moreApiBase==='function'?window.moreApiBase():location.origin;
function token(){try{return localStorage.getItem('more_api_token')||'';}catch{return '';}}
async function api(path,options={}){
  if(!token())throw Error('Sign in to manage API connections.');
  const response=await fetch(new URL(path,base).href,{
    ...options,
    headers:{'content-type':'application/json','authorization':'Bearer '+token(),...(options.headers||{})}
  });
  const body=await response.json().catch(()=>({}));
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
    line.append(text,button);list.appendChild(line);
  }
  window.dispatchEvent(new Event('more-flow-credentials-changed'));
}
async function refresh(){
  const result=await api('/flow/credentials');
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
