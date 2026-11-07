/* MORE Flow integration directory — guides, not fictional one-click connections.
 * Native: Slack OAuth. API setup: uses existing host-approved bearer credentials.
 */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const catalog=$('integrationCatalog');
if(!catalog)return;
const entries=[
  {id:'slack',name:'Slack',mark:'S',kind:'native',subtitle:'Send channel messages',description:'Connect a Slack workspace using its authorization screen, then add a Slack message node to your workflow.',steps:'Slack OAuth must be configured on the MORE server. The workspace must approve the chat:write permission, and the bot must be invited to your target channel.',action:'Open Slack connection'},
  {id:'http',name:'Custom HTTP API',mark:'API',kind:'api',subtitle:'Connect an approved HTTPS endpoint',description:'Use GET, POST, PUT, or PATCH requests with JSON bodies. A connection can provide a host-bound bearer token.',steps:'The administrator must include the exact destination in MORE_FLOW_HTTP_ALLOWED_HOSTS. HTTPS redirects and private addresses are blocked.',action:'Configure HTTP connection'},
  {id:'github',name:'GitHub issues',mark:'GH',kind:'api',hostname:'api.github.com',subtitle:'Dedicated Create issue workflow action',description:'Create a GitHub issue using a dedicated MORE Flow node. No raw HTTP headers required. This uses an encrypted GitHub API bearer credential, not GitHub OAuth.',steps:'An administrator must approve api.github.com. Save a GitHub token with Issues write permission (or the necessary repository permissions), then add the GitHub issue node. Each execution creates an issue; retries can create duplicates.',action:'Configure GitHub connection'},
  {id:'notion',name:'Notion pages',mark:'N',kind:'api',hostname:'api.notion.com',subtitle:'Dedicated Create child page action',description:'Create a child page beneath an existing Notion page with a title and first paragraph. A dedicated worker action provides the required Notion-Version header and uses an encrypted bearer credential, not OAuth.',steps:'An administrator must approve api.notion.com. Add a Notion integration token with permission to insert content and share the parent page with that integration. Select the Notion page node, connection and parent page ID. Repeated executions may create duplicate pages.',action:'Configure Notion connection'},
  {id:'airtable',name:'Airtable records',mark:'AT',kind:'api',hostname:'api.airtable.com',subtitle:'Dedicated Create record workflow action',description:'Create one Airtable record using a dedicated node with base ID, table ID, and JSON field values. This uses an encrypted Airtable bearer credential, not OAuth.',steps:'An administrator must approve api.airtable.com. Save a personal access token with data.records:write and access to your base, then add an Airtable record node. Each execution creates a record; retries may create duplicates.',action:'Configure Airtable connection'}
];
let chosen=null;
const itemById=id=>entries.find(item=>item.id===id);
function make(tag,className,text){
  const el=document.createElement(tag);
  if(className)el.className=className;
  if(text!==undefined)el.textContent=text;
  return el;
}
function showEntry(entry){
  chosen=entry.id;
  const target=$('integrationDetails');
  target.replaceChildren();
  target.appendChild(make('h3','',entry.name));
  target.appendChild(make('p','',entry.description));
  target.appendChild(make('div','integration-method',entry.kind==='native'?'NATIVE CONNECTION':'API SETUP REQUIRED'));
  target.appendChild(make('p','',entry.steps));
  if(entry.hostname){
    const line=make('p');
    line.appendChild(make('span','','Approved hostname: '));
    line.appendChild(make('code','',entry.hostname));
    target.appendChild(line);
  }
  const note=make('div','integration-note',entry.kind==='api'
    ?'This uses MORE’s generic HTTP node. Confirm the destination is allowlisted by your server administrator. Do not put secret tokens into URLs, headers, or node settings.'
    :'Slack connections use MORE’s existing OAuth flow and store tokens encrypted on the server.');
  target.appendChild(note);
  const button=make('button','integration-action',entry.action);
  button.type='button';
  button.addEventListener('click',()=>{
    catalog.close();
    if(entry.id==='slack'){
      const target=$('slackConnect');
      target?.scrollIntoView({behavior:'smooth',block:'center'});
      target?.focus();
      return;
    }
    // Open credential setup and pre-fill only public host metadata, never secrets.
    const details=$('apiConnectionDetails');
    if(details)details.open=true;
    const name=$('apiConnectionName'),host=$('apiConnectionHost');
    if(name)name.value=entry.id==='http'?'':entry.name;
    if(host)host.value=entry.hostname||'';
    details?.scrollIntoView({behavior:'smooth',block:'start'});
    const tokenInput=$('apiConnectionToken');
    tokenInput?.focus();
  });
  target.appendChild(button);
  render();
}
function render(){
  const q=$('integrationSearch').value.trim().toLowerCase();
  const filter=$('integrationFilter').value;
  const target=$('integrationResults');
  target.replaceChildren();
  const matches=entries.filter(e=>(filter==='all'||e.kind===filter)&&
    (e.name+' '+e.subtitle+' '+e.description).toLowerCase().includes(q));
  for(const entry of matches){
    const button=make('button','integration-item');
    button.type='button';
    button.setAttribute('aria-selected',String(chosen===entry.id));
    button.appendChild(make('span','integration-monogram',entry.mark));
    const content=make('span','integration-item-main');
    content.appendChild(make('strong','',entry.name));
    content.appendChild(make('small','',entry.subtitle));
    button.appendChild(content);
    button.appendChild(make('span','integration-kind',entry.kind==='native'?'Native':'API setup'));
    button.addEventListener('click',()=>showEntry(entry));
    target.appendChild(button);
  }
  if(!matches.length)target.appendChild(make('p','muted','No integrations match your search.'));
}
$('openIntegrationCatalog').addEventListener('click',()=>{
  catalog.showModal();
  $('integrationSearch').focus();
  if(!chosen)showEntry(entries[0]);else render();
});
$('closeIntegrationCatalog').addEventListener('click',()=>catalog.close());
$('integrationSearch').addEventListener('input',render);
$('integrationFilter').addEventListener('change',render);
catalog.addEventListener('click',e=>{if(e.target===catalog)catalog.close()});
})();
