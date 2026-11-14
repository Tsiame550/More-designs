/* MORE Flow API credentials panel. The token is submitted once, never kept in memory. */
(async function(){
'use strict';
const owner=await window.moreFlowAccountReady.catch(()=>null);
if(!owner)return;
const $=id=>document.getElementById(id);
const base=typeof window.moreApiBase==='function'?window.moreApiBase():location.origin;
let oauthBusy=false,refreshGeneration=0,refreshBusy=false,lastCredentialSignature=null;
function token(){try{return localStorage.getItem('more_api_token')||'';}catch{return '';}}
async function api(path,options={}){
  owner.assertCurrent();
  if(!token())throw Error('Sign in to manage API connections.');
  const response=await fetch(new URL(path,base).href,{
    ...options,
    credentials:'include',cache:'no-store',
    headers:{'content-type':'application/json','authorization':'Bearer '+token(),...(options.headers||{})}
  });
  const body=await response.json().catch(()=>({}));
  owner.assertCurrent();
  if(!response.ok)throw Error(body.error||'API connection request failed');
  return body;
}
function message(value){$('apiConnectionStatus').textContent=value;}
function openConnections(){
  $('menuConnect').open=true;$('apiConnectionsMenu').open=true;$('apiConnectionDetails').open=true;
}
$('airtableReviewConnection')?.addEventListener('click',()=>{openConnections();$('apiConnectionDetails').scrollIntoView({block:'nearest'});});
async function authorizeAirtable(id){
  if(oauthBusy)return;
  oauthBusy=true;$('airtableConnect').disabled=true;
  $('airtableOAuthStatus').textContent='Opening Airtable authorization…';
  try{
    const input=id?{credential_id:id}:{name:$('airtableConnectionName').value.trim()};
    if($('airtableAllowRecordReads')?.checked)input.allow_record_reads=true;
    const result=await api('/flow/airtable/authorize',{method:'POST',body:JSON.stringify(input)});
    const destination=new URL(result.url);
    if(destination.origin!=='https://airtable.com'||destination.pathname!=='/oauth2/v1/authorize'||destination.username||destination.password||destination.hash)throw Error('Unexpected Airtable authorization URL');
    location.assign(destination.href);
  }catch(error){
    $('airtableOAuthStatus').textContent=error.message;oauthBusy=false;$('airtableConnect').disabled=false;
  }
}
$('airtableConnect')?.addEventListener('click',()=>authorizeAirtable());
function render(rows){
  const signature=JSON.stringify(rows.map(c=>[c.id,c.name,c.hostname,c.auth_type,c.provider,c.health,
    c.reconnect_required,c.last_error,c.scopes,c.updated_at]));
  if(signature===lastCredentialSignature)return;
  lastCredentialSignature=signature;
  // Only safe metadata enters the page, never token ciphertext or plaintext.
  window.moreFlowCredentials=rows.map(c=>({id:c.id,name:c.name,hostname:c.hostname,
    auth_type:c.auth_type,provider:c.provider,health:c.health,scopes:c.scopes||[],reconnect_required:c.reconnect_required}));
  const needsAttention=rows.filter(c=>c.provider==='airtable'&&(c.reconnect_required||c.health==='degraded'));
  if($('airtableReconnectNotice')){
    $('airtableReconnectNotice').hidden=!needsAttention.length;
    $('airtableReconnectMessage').textContent=needsAttention.some(c=>c.reconnect_required)?
      'Reconnect Airtable to restore access for affected workflows.':
      'An Airtable connection needs attention. Review access and permissions.';
  }
  $('apiConnectionCount').textContent=String(rows.length);
  const list=$('apiConnectionList');list.replaceChildren();
  if(!rows.length)list.textContent='No saved API connections.';
  for(const c of rows){
    const line=document.createElement('div');line.className='api-connection-row';
    const text=document.createElement('div'),name=document.createElement('strong'),host=document.createElement('small');
    name.textContent=c.name;host.textContent=c.hostname+(c.provider==='airtable'?' · Airtable OAuth':'');
    text.append(name,host);
    if(c.provider==='airtable'){
      const health=document.createElement('small');
      health.textContent=c.reconnect_required?'Reconnect required':c.health==='degraded'?'Access needs attention':'Access refreshes automatically';
      text.appendChild(health);
      const permissions=document.createElement('small'),granted=[];
      if(c.scopes?.includes('data.records:write'))granted.push('write records');
      if(c.scopes?.includes('data.records:read'))granted.push('read records for triggers');
      if(c.scopes?.includes('schema.bases:read'))granted.push('browse bases and tables');
      permissions.textContent=granted.length?'Permissions: '+granted.join(', '):'Permissions not reported';
      text.appendChild(permissions);
    }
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
        if(c.provider==='airtable'){
          await refresh();
          message(result.message+' Checked '+new Date(result.checked_at).toLocaleTimeString());
        }
        outcome.textContent=result.message+' Checked '+new Date(result.checked_at).toLocaleTimeString();
      }catch(error){outcome.textContent=error.message;message(error.message);}
      finally{check.disabled=false;}
    });
    line.append(text,check);
    if(c.provider==='airtable'){
      const reconnect=document.createElement('button');reconnect.type='button';reconnect.textContent='Reconnect';
      reconnect.setAttribute('aria-label','Reconnect '+c.name);
      reconnect.addEventListener('click',()=>authorizeAirtable(c.id));line.appendChild(reconnect);
    }
    line.appendChild(button);list.appendChild(line);
  }
  window.dispatchEvent(new Event('more-flow-credentials-changed'));
}
async function refresh(){
  const generation=++refreshGeneration;refreshBusy=true;
  let result;
  try{
    result=await api('/flow/credentials');
    if(generation===refreshGeneration)render(Array.isArray(result.credentials)?result.credentials:[]);
  }catch(error){if(generation===refreshGeneration){window.moreFlowCredentials=undefined;lastCredentialSignature=null;}throw error;}
  finally{if(generation===refreshGeneration)refreshBusy=false;}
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
const outcome=new URL(location.href).searchParams.get('airtable');
if(outcome){
  const clean=new URL(location.href);clean.searchParams.delete('airtable');
  history.replaceState(null,'',clean.pathname+clean.search+clean.hash);
  $('airtableOAuthStatus').textContent=outcome==='connected'?'Airtable connected. Select it in a workflow step.':
    outcome==='denied'?'Airtable authorization was cancelled. Existing connections were kept.':'Airtable authorization failed. Start the connection again.';
  openConnections();
}
const refreshIfVisible=()=>{if(!document.hidden&&!oauthBusy&&!refreshBusy&&token())refresh().catch(()=>{});};
window.addEventListener('focus',refreshIfVisible);
document.addEventListener('visibilitychange',refreshIfVisible);
setInterval(refreshIfVisible,60000);
})();
