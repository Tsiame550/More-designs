/* MORE Flow preflight diagnostics, shared by Node tests and browser editor.
 * This is guidance, not an execution engine. Cloud-specific secrets are not
 * inspected here; connector authentication is checked by server actions.
 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.MoreFlowDiagnostics=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const outputKey=/^[A-Za-z_]\w*$/;
  const reserved=new Set(['__proto__','prototype','constructor']);
  const safeKey=value=>outputKey.test(String(value||'').trim())&&!reserved.has(String(value||'').trim());
  function inspect(flow,engine,context={}){
    const issues=[];
    const add=(level,code,message,nodeId)=>issues.push({level,code,message,nodeId:nodeId||null});
    if(!flow||!Array.isArray(flow.nodes)||!Array.isArray(flow.edges)){
      add('error','invalid_document','Workflow requires nodes and connections.');
      return {ready:false,issues};
    }
    // Validate the shared graph rules first, without rejecting ordinary drafts
    // simply because they have not yet been connected to the trigger.
    try{engine.validate(flow,{allowDisconnected:true});}
    catch(error){
      add('error','invalid_graph',error.message);
      return {ready:false,issues};
    }
    const byId=new Map(flow.nodes.map(node=>[node.id,node]));
    const adjacency=new Map(flow.nodes.map(node=>[node.id,[]]));
    for(const edge of flow.edges)adjacency.get(edge.from).push(edge);
    const visited=new Set();
    const start=flow.nodes.find(node=>node.type==='trigger');
    function visit(id){
      if(visited.has(id))return;
      visited.add(id);
      for(const edge of adjacency.get(id))visit(edge.to);
    }
    visit(start.id);
    for(const node of flow.nodes){
      const config=node.config||{};
      const supplied=field=>config.field_mappings?.some(rule=>rule.target?.field===field);
      if(!visited.has(node.id))add('error','disconnected','Connect this step to the trigger.',node.id);
      if(node.type==='condition'){
        const out=adjacency.get(node.id);
        for(const branch of ['true','false'])
          if(!out.some(edge=>edge.branch===branch))
            add('warning','missing_branch','Condition has no '+branch.toUpperCase()+' path.',node.id);
        if(!String(config.field||'').trim()&&!config.field_mappings?.some(rule=>rule.target?.field==='condition_input'))
          add('error','condition_field','Choose the field to evaluate.',node.id);
      }
      if(node.type==='set'&&!safeKey(config.key))
        add('error','set_field','Set value needs a valid field name.',node.id);
      if(node.type==='http'){
        if(!supplied('url')&&!/^https:\/\/[^\s/]+/i.test(String(config.url||'').trim()))
          add('error','http_url','Enter an HTTPS endpoint URL.',node.id);
        if(config.headers){
          try{
            const headers=JSON.parse(config.headers);
            if(!headers||typeof headers!=='object'||Array.isArray(headers))
              add('error','http_headers','Headers must be a JSON object.',node.id);
          }catch(_){add('error','http_headers','Headers must be valid JSON.',node.id);}
        }
        if(config.body){
          try{JSON.parse(config.body);}
          catch(_){
            // Templates often substitute values inside JSON strings. Only
            // reject malformed syntax, not unresolved variable names.
            add('error','http_body','Request body must be valid JSON.',node.id);
          }
        }
      }
      if(node.type==='github_issue'&&(!config.credential_id||!config.owner&&!supplied('owner')||!config.repository&&!supplied('repository')||!config.title&&!supplied('title')))
        add('error','github_setup','Select a GitHub connection, repository and issue title.',node.id);
      if(node.type==='airtable_create'&&(!config.credential_id||!config.base_id&&!supplied('base_id')||!config.table_id&&!supplied('table_id')))
        add('error','airtable_setup','Select an Airtable connection, base and table.',node.id);
      if(node.type==='airtable_create'){
        if(config.write_mode!==undefined&&!['single','batch'].includes(config.write_mode))add('error','airtable_write_mode','Choose single or batch Airtable writes.',node.id);
        if(config.write_mode==='batch'&&!supplied('records')){
          let records;try{records=JSON.parse(config.records||'[]');}catch(_){}
          if(!Array.isArray(records)||records.length<1||records.length>10||records.some(record=>!record||typeof record!=='object'||Array.isArray(record)||!Object.keys(record).length))add('error','airtable_batch','Provide 1–10 record field objects or map a record array.',node.id);
        }
      }
      if(node.type==='notion_page'&&(!config.credential_id||!config.parent_page_id&&!supplied('parent_page_id')||!config.title&&!supplied('title')))
        add('error','notion_setup','Select a Notion connection, parent page and title.',node.id);
      if(node.type==='slack_message'&&(!config.channel&&!supplied('channel')||!config.message&&!supplied('message')))
        add('error','slack_setup','Enter a Slack channel and message.',node.id);
      // Connection metadata is guidance only; the server still authorizes every run.
      const connectionLevel=context.cloud?'error':'warning';
      const hosts={github_issue:'api.github.com',airtable_create:'api.airtable.com',notion_page:'api.notion.com'};
      if(config.credential_id&&(node.type==='http'||hosts[node.type])){
        if(!Array.isArray(context.credentials))
          add(connectionLevel,'connection_unknown','Open API connections and reload them before cloud execution.',node.id);
        else {
          const credential=context.credentials.find(item=>item.id===config.credential_id);
          if(!credential)add(connectionLevel,'connection_missing','This API connection is unavailable. Choose a saved connection in this step.',node.id);
          else {
            let hostname=hosts[node.type];
            if(node.type==='http'&&!supplied('url')&&!String(config.url||'').includes('{{')){
              try{hostname=new URL(config.url).hostname;}catch(_){}
            }
            if(hostname&&credential.hostname!==hostname)
              add(connectionLevel,'connection_host','Choose an API connection for '+hostname+'.',node.id);
          }
        }
      }
      if(node.type==='slack_message'&&context.slackConnected!==true)
        add(connectionLevel,'slack_connection',context.slackConnected===false?
          'Connect a Slack workspace before cloud execution.':'Slack connection is not verified. Reload the page to check it.',node.id);
      if(['http','github_issue','airtable_create','notion_page','slack_message'].includes(node.type)){
        const fallback={http:'http_result',github_issue:'github_issue',airtable_create:'airtable_record',
          notion_page:'notion_page',slack_message:'slack_result'}[node.type];
        if(!safeKey(config.output||fallback))
          add('error','output_field','Output field must be a valid identifier.',node.id);
      }
    }
    // Variable uncertainty is advisory: real webhook/scheduled inputs can
    // differ from the editor's illustrative trigger JSON.
    if(context.variableChecks&&typeof context.variableChecks.inspect==='function'){
      for(const issue of context.variableChecks.inspect(flow,context.input)){
        issues.push(issue);
      }
    }
    if(flow.nodes.some(node=>node.config?.field_mappings?.length)){
      const mappings=typeof module==='object'&&module.exports?require('./flow-mappings'):globalThis.MoreFlowMappings;
      if(mappings)issues.push(...mappings.inspect(flow,context.input));
    }
    return {ready:!issues.some(issue=>issue.level==='error'),issues};
  }
  return {inspect};
});
