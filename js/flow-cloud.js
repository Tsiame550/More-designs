/* MORE Flow cloud automation controls — editor integration. */
(async function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const editor = await window.moreFlowEditorReady;
  if (!editor) return;
  let current = null, webhookUrl = '', busy = false, refreshTimer = null;
  let cachedRuns = [], selectedRunId = '';
  let metricsRequestId = 0, contextVersion = 0, readinessRevision=0;
  function clearReadiness(){
    readinessRevision++;
    $('flowReadinessChecks').replaceChildren();$('flowReadinessStatus').textContent='';
  }
  window.addEventListener('more-flow-credentials-changed',clearReadiness);
  window.addEventListener('more-flow-slack-changed',clearReadiness);
  // Only workflow IDs and dirty state are remembered; never tokens or inputs.
  const selectionKey=window.moreFlowAccount.sessionKey('selected');
  const settingsKey=window.moreFlowAccount.storageKey+'.trigger';
  const unsavedKey=window.moreFlowAccount.sessionKey('unsaved');
  const remembered=key=>{try{return sessionStorage.getItem(key)||'';}catch(_){return '';}};
  const remember=(key,value)=>{try{if(value)sessionStorage.setItem(key,value);
    else sessionStorage.removeItem(key);}catch(_){}};

  const origin = typeof window.moreApiBase === 'function' ? window.moreApiBase() : location.origin;
  const url = path => new URL(path, origin).href;
  function token() { try { return localStorage.getItem('more_api_token') || ''; } catch (_) { return ''; } }
  function status(message, kind = '') {
    $('cloudStatus').textContent = message;
    $('cloudStatus').className = 'status ' + kind;
  }
  async function api(path, options = {}) {
    window.moreFlowAccount.assertCurrent();
    const jwt = token();
    if (!jwt) throw Error('Sign in to MORE to manage cloud automations.');
    const response = await fetch(url(path), {
      ...options, headers: { 'Content-Type': 'application/json',
        Authorization: 'Bearer ' + jwt, ...(options.headers || {}) }
    });
    window.moreFlowAccount.assertCurrent();
    let data;
    try { data = await response.json(); } catch (_) { data = {}; }
    window.moreFlowAccount.assertCurrent();
    if (!response.ok) {
      const error=Error(data.error || 'Request failed (' + response.status + ')');
      error.status=response.status;
      throw error;
    }
    return data;
  }
  // Reusable component library: local draft edits only, never cloud execution.
  const componentMessage=(message,error=false)=>{
    $('componentStatus').textContent=message;
    $('componentStatus').className='status'+(error?' error':'');
  };
  async function refreshComponents(){
    const data=await api('/flow/components');
    const picker=$('componentPicker'),previous=picker.value;
    picker.replaceChildren(new Option('Select a saved component',''));
    for(const item of data.components||[])picker.add(new Option(item.name,item.id));
    picker.value=previous;
  }
  refreshComponents().catch(error=>componentMessage('Library unavailable: '+error.message,true));
  $('componentRefresh').addEventListener('click',()=>refreshComponents()
    .then(()=>componentMessage('Library refreshed.'))
    .catch(error=>componentMessage(error.message,true)));
  function showComponentSteps(){
    const container=$('componentStepChoices');
    const previous=new Set([...container.querySelectorAll('input:checked')].map(el=>el.value));
    container.replaceChildren();
    const steps=editor.getDefinition().nodes.filter(node=>node.type!=='trigger');
    for(const step of steps){
      const label=document.createElement('label');
      label.style.display='flex';label.style.alignItems='center';label.style.gap='8px';
      const input=document.createElement('input');input.type='checkbox';input.value=step.id;
      input.checked=previous.has(step.id);
      label.append(input,document.createTextNode((step.label||step.type)+' · '+step.id));
      container.appendChild(label);
    }
    if(!steps.length)componentMessage('Add actions to the workflow before saving a component.');
  }
  $('componentSelectRefresh').addEventListener('click',showComponentSteps);
  showComponentSteps();
  $('componentPicker').addEventListener('change',()=>{
    const picker=$('componentPicker');
    if(picker.value)$('componentName').value=picker.selectedOptions[0].textContent;
  });
  async function selectedComponentId(){
    const id=$('componentPicker').value;
    if(!id)throw Error('Select a saved component first.');
    return id;
  }
  $('componentRename').addEventListener('click',async()=>{
    const button=$('componentRename');button.disabled=true;
    try{
      const id=await selectedComponentId();
      const name=$('componentName').value.trim();
      if(!name)throw Error('Enter a component name.');
      await api('/flow/components/'+encodeURIComponent(id),{
        method:'PATCH',body:JSON.stringify({name})});
      await refreshComponents();componentMessage('Component renamed.');
    }catch(error){componentMessage(error.message,true);}
    finally{button.disabled=false;}
  });
  $('componentDelete').addEventListener('click',async()=>{
    const button=$('componentDelete');button.disabled=true;
    try{
      const id=await selectedComponentId();
      if(!confirm('Delete this saved component? Existing workflows will not change.'))return;
      await api('/flow/components/'+encodeURIComponent(id),{method:'DELETE'});
      await refreshComponents();$('componentPicker').value='';componentMessage('Saved component deleted.');
    }catch(error){componentMessage(error.message,true);}
    finally{button.disabled=false;}
  });
  $('componentSave').addEventListener('click',async()=>{
    const button=$('componentSave');button.disabled=true;
    try{
      const selected=[...$('componentStepChoices').querySelectorAll('input:checked')].map(el=>el.value);
      const component=window.MoreFlowComponents.extract(editor.getDefinition(),selected);
      const response=await api('/flow/components',{method:'POST',body:JSON.stringify({
        name:$('componentName').value,component
      })});
      await refreshComponents();
      $('componentPicker').value=response.component.id;
      componentMessage('Saved '+response.component.name+' to your private library.');
    }catch(error){componentMessage(error.message,true);}
    finally{button.disabled=false;}
  });
  $('componentInsert').addEventListener('click',async()=>{
    const button=$('componentInsert');button.disabled=true;
    try{
      const id=$('componentPicker').value;
      if(!id)throw Error('Select a saved component first.');
      const response=await api('/flow/components/'+encodeURIComponent(id));
      const original=editor.getDefinition();
      // Only attach to an unambiguous terminal action. Branching workflows
      // must be edited explicitly rather than silently changing their logic.
      const terminals=original.nodes.filter(n=>!original.edges.some(e=>e.from===n.id));
      if(terminals.length!==1||terminals[0].type==='condition')
        throw Error('Insertion needs one terminal step. Simplify the workflow first.');
      const prefix='part'+Date.now().toString(36);
      const result=window.MoreFlowComponents.insert(original,response.component.definition,prefix);
      result.flow.edges.push({from:terminals[0].id,to:result.entry});
      window.MoreFlowEngine.validate(result.flow);
      if(!confirm('Append '+response.component.name+' to this local draft? Review connections and settings before publishing.'))return;
      editor.applyDraftDefinition(result.flow);
      showComponentSteps();
      componentMessage('Component inserted into draft. Review and save locally before publishing.');
    }catch(error){componentMessage(error.message,true);}
    finally{button.disabled=false;}
  });
  function settings() {
    const kind=$('triggerMode').value;
    const calendarMode=kind==='schedule'&&$('scheduleStyle').value==='calendar';
    return {trigger_kind:kind,
      schedule_minutes:kind==='schedule'&&!calendarMode?Number($('scheduleMinutes').value):null,
      schedule_rule:calendarMode?{
        frequency:$('scheduleFrequency').value,time:$('scheduleTime').value,
        timezone:$('scheduleTimezone').value.trim(),
        dayOfMonth:$('scheduleFrequency').value==='monthly'?Number($('scheduleDayOfMonth').value):null,
        days:$('scheduleFrequency').value==='weekly'?
          [...$('scheduleWeekdays').querySelectorAll('input:checked')].map(input=>Number(input.value)).sort((a,b)=>a-b):[]
      }:null};
  }
  function showScheduleControls(){
    $('airtableTriggerOptions').hidden=$('triggerMode').value!=='airtable';
    const show=$('triggerMode').value==='schedule';
    const calendarMode=$('scheduleStyle').value==='calendar';
    $('scheduleOptions').hidden=!show;
    $('scheduleIntervalOptions').hidden=calendarMode;
    $('scheduleCalendarOptions').hidden=!calendarMode;
    $('scheduleWeekdays').hidden=$('scheduleFrequency').value!=='weekly';
    $('scheduleMonthlyOptions').hidden=$('scheduleFrequency').value!=='monthly';
  }
  function loadSchedule(value){
    $('scheduleMinutes').value=String(value.schedule_minutes||60);
    const rule=value.schedule_rule||null;
    $('scheduleStyle').value=rule?'calendar':'interval';
    $('scheduleFrequency').value=rule?.frequency||'daily';
    $('scheduleTime').value=rule?.time||'08:00';
    $('scheduleDayOfMonth').value=String(rule?.dayOfMonth||1);
    $('scheduleTimezone').value=rule?.timezone||
      (Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC');
    const days=rule?.days||[1,2,3,4,5];
    $('scheduleWeekdays').querySelectorAll('input').forEach(input=>{
      input.checked=days.includes(Number(input.value));
    });
    showScheduleControls();
  }
  function backupSettings(){
    window.moreFlowAccount.assertCurrent();
    const value={automationId:current?.id||'',...settings()};
    if(!window.MoreFlowDraftSettings.restore(JSON.stringify(value),value.automationId))return;
    try{localStorage.setItem(settingsKey,JSON.stringify(value));}
    catch(_){status('Trigger settings could not be backed up in this browser.');}
  }
  // Local Save only acknowledges browser durability. Cloud actions compare published content.
  function hasUnpublishedChanges() {
    return !window.MoreFlowPublication.matches(current, editor.getDefinition(), settings());
  }
  editor.setPublicationGuard(() => !!current && hasUnpublishedChanges());
  function render() {
    const kind = $('triggerMode').value;
    showScheduleControls();
    $('webhookOptions').hidden = kind !== 'webhook';
    const next=$('nextScheduledRun');
    if(kind!=='schedule')next.textContent='';
    else if(!current?.enabled || !current.next_run_at)
      next.textContent='Next run: Enable the saved automation to start its schedule.';
    else if(hasUnpublishedChanges())
      next.textContent='Next run: Saved schedule is active; save your changes before changing it.';
    else {
      try {
        const zone=current.schedule_rule?.timezone||
          Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
        const date=new Date(current.next_run_at);
        const formatted=new Intl.DateTimeFormat(undefined,{
          timeZone:zone,month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',
          timeZoneName:'short'
        }).format(date);
        next.textContent='Next scheduled run: '+formatted;
      }catch(_){next.textContent='Next scheduled run: '+current.next_run_at;}
    }
    $('cloudToggle').disabled = !current || busy;
    $('cloudRun').disabled = !current || busy || hasUnpublishedChanges();
    $('openFlowBulk').disabled=!current||busy;$('openFlowPauses').disabled=!current||busy;
    $('cloudRun').title = current && hasUnpublishedChanges() ? 'Save editor changes to cloud before running.' : '';
    $('cloudToggle').textContent = current && current.enabled ? 'Pause automation' : 'Enable automation';
    $('cloudSave').disabled = busy;
    $('cloudSave').textContent = current && current.trigger_kind !== 'webhook' && kind === 'webhook' ? 'Create webhook automation' : 'Save to cloud';
    $('cloudRefresh').disabled = busy;
    $('checkFlowReadiness').disabled=!current||busy;
    $('openFlowVersions').disabled = !current || busy;
    $('forkPublishedFlow').disabled = !current || busy;
    $('openFlowUsage').disabled = busy;
    $('openRunHistory').disabled = !current || busy;
    $('openOperations').disabled = !current || busy;
    $('workerHealthRefresh').disabled = !current || busy;
    $('copyWebhook').disabled = !webhookUrl;
    $('webhookUrl').value = webhookUrl;
  }
  function reset(keepTrigger = false) {
    if($('flowBulkDialog')?.open)$('flowBulkDialog').close();
    if($('flowPausesDialog')?.open)$('flowPausesDialog').close();
    $('airtableTriggerHealth').textContent='Save to cloud, then enable to start watching.';
    contextVersion++;
    clearReadiness();
    current = null; webhookUrl = '';
    clearForkHistory();
    remember(selectionKey,'');remember(unsavedKey,'');
    $('cloudFlows').value = '';
    if (!keepTrigger) $('triggerMode').value = 'manual';
    loadSchedule({schedule_minutes:60});
    backupSettings();
    $('cloudRuns').textContent = 'Select a saved automation to see its runs.';
    cachedRuns = []; selectedRunId = '';
    metricsRequestId++;
    clearOperations();
    showHealth(null);
    if ($('runHistoryDialog').open) $('runHistoryDialog').close();
    if ($('flowVersionsDialog').open) $('flowVersionsDialog').close();
    status('Local draft. Save to cloud to create an automation.');
    render();
  }
  window.addEventListener('more-flow-new', () => reset());
  window.addEventListener('more-flow-changed', () => {
    if (current) {
      const unpublished = hasUnpublishedChanges();
      remember(unsavedKey,unpublished?'1':'');
      status(unpublished ? 'Editor changes are not published. Save to cloud before running.' : 'Editor matches the published automation.');
      render();
    }
  });
  $('scheduleMinutes').addEventListener('input',backupSettings);
  for(const id of ['scheduleStyle','scheduleFrequency','scheduleTime','scheduleTimezone','scheduleDayOfMonth']){
    $(id).addEventListener('change',()=>{showScheduleControls();backupSettings();render();});
    if(id==='scheduleTimezone'||id==='scheduleTime')
      $(id).addEventListener('input',backupSettings);
  }
  $('scheduleWeekdays').addEventListener('change',()=>{backupSettings();render();});
  $('triggerMode').addEventListener('change', () => {
    backupSettings();
    webhookUrl = '';
    render();
    if (current && current.trigger_kind !== 'webhook' && $('triggerMode').value === 'webhook')
      status('Save to cloud will create a separate webhook automation and keep your existing workflow.');
    else if (current) status('Trigger settings changed. Save to cloud, then re-enable.');
  });
  // Render only sanitized aggregate status, never worker identifiers or other users' jobs.
  function showHealth(data) {
    const dot=$('workerDot');
    dot.className='worker-dot';
    if (!data) {
      $('workerState').textContent='Not checked';
      $('workerSeen').textContent='Select a saved automation';
      $('workerQueued').textContent='—';
      $('workerRunning').textContent='—';
      $('workerStalled').textContent='—';
      $('workerHelp').textContent='Monitoring is read-only. Stalled jobs are not restarted automatically.';
      return;
    }
    const online=data.worker?.status==='online';
    dot.classList.add(online?'online':'offline');
    $('workerState').textContent=online?'Worker online':'Worker offline';
    $('workerSeen').textContent=data.worker?.last_seen
      ? 'Last heartbeat '+new Date(data.worker.last_seen).toLocaleString()
      : 'No heartbeat recorded';
    $('workerQueued').textContent=String(data.queue?.queued??0);
    $('workerRunning').textContent=String(data.queue?.running??0);
    $('workerStalled').textContent=String(data.queue?.stalled??0);
    const limits=data.limits;
    const saturation=limits?.saturated
      ? ' Queue capacity reached ('+limits.pending+'/'+limits.queue_max+'). New runs are temporarily refused.'
      : limits && limits.pending >= limits.queue_max * 0.8
      ? ' Queue nearing capacity ('+limits.pending+'/'+limits.queue_max+').'
      : '';
    const webhookLoad=limits
      ? ' Webhooks this minute: '+limits.webhook_current_minute+'/'+limits.webhook_max_per_minute+'.'
      : '';
    $('workerHelp').textContent=(Number(data.queue?.stalled||0)>0
      ? 'Running jobs are older than five minutes. Investigate before retrying; previous actions may have completed.'
      : online?'Worker heartbeat is healthy. Counts apply to this automation only.'
      :'Start the background worker (npm run worker) to process cloud automations.')+
      saturation+webhookLoad;
  }
  async function refreshHealth() {
    refreshTriggerHealth();
    if (!current) {showHealth(null);return;}
    const id=current.id;
    try {
      const data=await api('/flow/'+encodeURIComponent(id)+'/health');
      if (current?.id===id) showHealth(data);
    } catch(error) {
      if (current?.id===id) {
        showHealth(null);
        $('workerState').textContent='Health unavailable';
        $('workerHelp').textContent=error.message;
      }
    }
  }
  async function refreshTriggerHealth(){
    if(!current||current.trigger_kind!=='airtable'){
      $('airtableTriggerHealth').textContent='Save to cloud, then enable to start watching.';return;
    }
    const id=current.id,context=contextVersion;
    try{
      const data=await api('/flow/'+encodeURIComponent(id)+'/trigger-status');
      if(current?.id!==id||contextVersion!==context)return;
      const trigger=data.trigger;
      $('airtableTriggerHealth').textContent=trigger?
        (hasUnpublishedChanges()?'Published trigger: ':'')+trigger.status+' · '+trigger.message+
          ' Jobs queued: '+trigger.delivered+(trigger.last_success_at?' · Last checked '+new Date(trigger.last_success_at).toLocaleString():'')+
          (trigger.enabled&&trigger.next_poll_at?' · Next check '+new Date(trigger.next_poll_at).toLocaleString():''):
        'Trigger health unavailable.';
    }catch{if(current?.id===id&&contextVersion===context)$('airtableTriggerHealth').textContent='Trigger health unavailable. Try refreshing.';}
  }
  $('airtableTriggerRefresh').addEventListener('click',refreshTriggerHealth);
  setInterval(()=>{if(!document.hidden&&current?.trigger_kind==='airtable')refreshTriggerHealth();},30000);
  $('workerHealthRefresh').addEventListener('click',refreshHealth);
  async function withBusy(fn) {
    if (busy) return;
    busy = true; render();
    try { await fn(); } catch (error) { status(error.message, 'error'); }
    finally { busy = false; render(); }
  }
  // Fork history: read-only source/descendant metadata, no saved credentials.
  let forkHistoryRequest=0;
  function clearForkHistory(){
    forkHistoryRequest++;
    $('flowForkHistory').hidden=true;
    $('flowForkOrigin').replaceChildren();
    $('flowForkChildren').replaceChildren();
  }
  function navigateToRelatedFlow(id){
    if(!current||busy||!id)return;
    const list=$('cloudFlows');
    if(!Array.from(list.options).some(option=>option.value===id)){
      status('Refresh saved workflows before opening this related workflow.','error');
      return;
    }
    list.value=id;
    // The regular selector confirms before discarding unsaved editor edits.
    list.dispatchEvent(new Event('change'));
  }
  async function refreshForkHistory(){
    const id=current?.id,ctx=contextVersion,request=++forkHistoryRequest;
    if(!id){clearForkHistory();return;}
    const panel=$('flowForkHistory');
    panel.hidden=false;
    $('flowForkOrigin').textContent='Loading related workflows…';
    $('flowForkChildren').replaceChildren();
    try{
      const family=await api('/flow/'+encodeURIComponent(id)+'/forks');
      if(!current||current.id!==id||contextVersion!==ctx||request!==forkHistoryRequest)return;
      const origin=$('flowForkOrigin');
      origin.replaceChildren();
      if(family.origin){
        origin.append(document.createTextNode('Forked from '));
        if(family.origin.source_available&&family.origin.source_id){
          const button=document.createElement('button');
          button.type='button';
          button.className='link-btn';
          button.textContent=family.origin.current_source_name||family.origin.source_name;
          button.addEventListener('click',()=>navigateToRelatedFlow(family.origin.source_id));
          origin.append(button);
          if(family.origin.current_source_name&&
             family.origin.current_source_name!==family.origin.source_name){
            origin.append(document.createTextNode(
              ' (named '+family.origin.source_name+' when copied)'));
          }
        }else{
          origin.append(document.createTextNode(family.origin.source_name+' (source deleted)'));
        }
        if(family.origin.source_version_id)
          origin.append(document.createTextNode(' · historical version'));
      }else origin.textContent='This workflow has no recorded source.';
      const children=$('flowForkChildren');
      const rows=Array.isArray(family.children)?family.children:[];
      if(rows.length){
        const label=document.createElement('p');
        label.textContent='Direct forks ('+rows.length+(family.children_has_more?'+':'')+')';
        children.append(label);
        for(const item of rows){
          const button=document.createElement('button');
          button.type='button';
          const name=document.createElement('span');
          name.textContent=item.name;
          const meta=document.createElement('small');
          meta.textContent=item.enabled?'Active':'Paused';
          button.append(name,meta);
          button.addEventListener('click',()=>navigateToRelatedFlow(item.id));
          children.append(button);
        }
      }else children.textContent='No recorded forks from this workflow.';
    }catch(error){
      if(!current||current.id!==id||contextVersion!==ctx||request!==forkHistoryRequest)return;
      $('flowForkOrigin').textContent='Fork history unavailable: '+error.message;
    }
  }
  $('flowForkRefresh').addEventListener('click',()=>refreshForkHistory());
  function recordChoice(selectedId, rows) {
    const list = $('cloudFlows');
    list.replaceChildren(new Option('Local draft · not published',''));
    for (const item of rows) list.add(new Option(item.name + (item.enabled ? ' · Active' : ' · Paused'),item.id));
    list.value = selectedId || '';
    if (list.value !== (selectedId || '')) list.value = '';
  }
  async function refresh(selectId = current?.id || '', {preserveTriggerSettings = !!current && hasUnpublishedChanges()} = {}) {
    const refreshingContext=contextVersion;
    const response = await api('/flow');
    if(contextVersion!==refreshingContext)return response.automations;
    recordChoice(selectId, response.automations);
    const found = response.automations.find(a => a.id === selectId);
    if (found) {
      current = found;
      remember(selectionKey,found.id);
      if (!preserveTriggerSettings) {
        $('triggerMode').value = found.trigger_kind;
        loadSchedule(found);
        backupSettings();
      }
      render();
    } else if (current && current.id === selectId) reset();
    return response.automations;
  }
  async function load(item) {
    if($('flowBulkDialog')?.open)$('flowBulkDialog').close();
    if($('flowPausesDialog')?.open)$('flowPausesDialog').close();
    if ($('flowVersionsDialog').open) $('flowVersionsDialog').close();
    contextVersion++;
    clearReadiness();
    current = item;
    remember(selectionKey,item.id);remember(unsavedKey,'');
    webhookUrl = '';
    $('triggerMode').value = item.trigger_kind;
    loadSchedule(item);
    backupSettings();
    editor.loadDefinition(item.definition);
    $('cloudFlows').value = item.id;
    refreshForkHistory();
    status(item.enabled ? 'Automation active. Changes will pause it until re-enabled.' : 'Automation paused.',item.enabled?'good':'');
    await showRuns();
    await refreshHealth();
    if ($('runHistoryDialog').open) await refreshOperations();
    render();
  }
  $('cloudFlows').addEventListener('change', () => withBusy(async () => {
    const id = $('cloudFlows').value;
    if (!id) { reset(true); return; }
    const rows = await api('/flow');
    const item = rows.automations.find(a => a.id === id);
    if (!item) { status('Workflow not found', 'error'); return; }
    const oldId = current?.id || '';
    if ((editor.isDirty() || (current && hasUnpublishedChanges())) && !confirm('Discard unpublished editor changes to load this cloud workflow?')) {
      $('cloudFlows').value = oldId; return;
    }
    await load(item);
  }));
  $('cloudRefresh').addEventListener('click', () => withBusy(async () => {
    await refresh();
    if (current) {
      await showRuns(); await refreshHealth(); await refreshForkHistory();
    }
    status('Cloud automations refreshed.');
  }));
  $('checkFlowReadiness').addEventListener('click',()=>withBusy(async()=>{
    if(!current)return;
    const id=current.id,ctx=contextVersion;
    const target=$('flowReadinessStatus'),revision=readinessRevision;
    $('flowReadinessChecks').replaceChildren();
    target.textContent='Checking published connections using read-only requests…';
    try{
      const response=await api('/flow/'+encodeURIComponent(id)+'/readiness',{method:'POST'});
      if(!current||current.id!==id||ctx!==contextVersion||revision!==readinessRevision)return;
      const report=response.readiness;
      target.textContent=(report.blocked?'Needs attention. ':'Checks completed. ')+report.note;
      for(const check of report.checks){
        const li=document.createElement('li');
        li.textContent=check.nodeId+' · '+check.status+' · '+check.message;
        $('flowReadinessChecks').appendChild(li);
      }
    }catch(error){
      if(current?.id===id&&ctx===contextVersion&&revision===readinessRevision)target.textContent=error.message;
    }
  }));
  // Account-level run metering is distinct from execution history and
  // does not contain job payloads, error strings, or billing statements.
  const usageDialog=$('flowUsageDialog');
  let usageRequest=0;
  const usageCount=value=>Number(value||0).toLocaleString();
  function usageRows(target,items){
    const parent=$(target);parent.replaceChildren();
    if(!items.length){
      const tr=document.createElement('tr'),td=document.createElement('td');
      td.colSpan=2;td.textContent='No queued runs for this month.';
      tr.appendChild(td);parent.appendChild(tr);return;
    }
    for(const item of items){
      const tr=document.createElement('tr'),name=document.createElement('td'),
        count=document.createElement('td');
      name.textContent=item.name;
      count.textContent=usageCount(item.count);
      tr.append(name,count);parent.appendChild(tr);
    }
  }
  function usageMonthOptions(){
    const select=$('flowUsageMonth');select.replaceChildren();
    const date=new Date(),year=date.getUTCFullYear(),month=date.getUTCMonth();
    for(let offset=0;offset<12;offset++){
      const d=new Date(Date.UTC(year,month-offset,1));
      const value=d.toISOString().slice(0,7);
      select.add(new Option(value,value));
    }
  }
  async function refreshUsage(){
    const request=++usageRequest;
    const month=$('flowUsageMonth').value;
    $('flowUsageStatus').textContent='Loading account usage…';
    $('flowUsageWorkflows').replaceChildren();$('flowUsageWarning').hidden=true;
    $('flowUsageSources').replaceChildren();$('flowUsageDays').replaceChildren();
    for(const field of ['flowUsageTotal','flowUsageLimit','flowUsageRemaining'])$(field).textContent='—';
    $('flowUsageNote').textContent='';
    $('flowUsageRefresh').disabled=true;
    try{
      const response=await api('/flow/usage?month='+encodeURIComponent(month));
      if(request!==usageRequest||!usageDialog.open||
        month!==$('flowUsageMonth').value)return;
      const data=response.usage;
      $('flowUsageTotal').textContent=usageCount(data.total);
      $('flowUsageLimit').textContent=data.monthly_limit==null?
        (data.month===new Date().toISOString().slice(0,7)
          ?'No limit configured':'Historical limit not recorded')
        :usageCount(data.monthly_limit);
      $('flowUsageRemaining').textContent=data.remaining==null?
        '—':usageCount(data.remaining);
      const labels={manual:'Manual',schedule:'Scheduled',webhook:'Webhook',retry:'Retry',airtable:'Airtable trigger'};
      const sources=(data.sources||[]).filter(item=>
        Object.prototype.hasOwnProperty.call(labels,item.source))
        .map(item=>({name:labels[item.source],count:item.count}));
      usageRows('flowUsageSources',sources);
      usageRows('flowUsageDays',(data.daily||[]).map(item=>({name:item.day,count:item.count})));
      const workflows=(data.workflows||[]).map(item=>({name:item.name,count:item.count}));
      if(data.other_workflow_runs>0)workflows.push({name:'Other workflows',count:data.other_workflow_runs});
      usageRows('flowUsageWorkflows',workflows);
      const warning=$('flowUsageWarning');
      const limit=data.monthly_limit;
      warning.hidden=!(limit>0&&data.total>=limit*0.8);
      warning.textContent=warning.hidden?'':data.remaining===0?
        'Monthly allowance reached. New runs will be rejected until the allowance resets.':
        'Approaching the monthly allowance: '+usageCount(data.remaining)+' runs remain.';
      $('flowUsageNote').textContent=String(data.note||'');
      $('flowUsageStatus').textContent='Showing '+data.month+' usage in UTC. Counts are not charges.';
    }catch(error){
      if(request===usageRequest&&usageDialog.open)
        $('flowUsageStatus').textContent=error.message;
    }finally{if(request===usageRequest)$('flowUsageRefresh').disabled=false;}
  }
  $('openFlowUsage').addEventListener('click',()=>{
    usageMonthOptions();
    $('flowUsageTotal').textContent='—';$('flowUsageLimit').textContent='—';
    $('flowUsageRemaining').textContent='—';
    $('flowUsageSources').replaceChildren();$('flowUsageDays').replaceChildren();
    $('flowUsageWorkflows').replaceChildren();$('flowUsageWarning').hidden=true;
    usageDialog.showModal();
    refreshUsage();
  });
  $('flowUsageMonth').addEventListener('change',refreshUsage);
  $('flowUsageRefresh').addEventListener('click',refreshUsage);
  $('flowUsageClose').addEventListener('click',()=>usageDialog.close());
  usageDialog.addEventListener('close',()=>{usageRequest++;});
  // Published version history. Only owner-scoped metadata is listed; a
  // selected snapshot is fetched separately for a structural comparison.
  const versionsDialog=$('flowVersionsDialog');
  let versionList=null,selectedVersion=null,versionRequest=0;
  function versionNotice(message){
    $('flowVersionsStatus').textContent=message;
  }
  function resetVersionSelection(){
    selectedVersion=null;versionRequest++;
    $('flowVersionsRestore').disabled=true;
    $('flowVersionsFork').disabled=true;
    $('flowCheckpointName').disabled=true;
    $('flowCheckpointName').value='';
    $('flowCheckpointSave').disabled=true;
    $('flowCheckpointSave').textContent='Pin checkpoint';
    $('flowCheckpointUnpin').disabled=true;
    $('flowVersionsChanges').replaceChildren();
    $('flowVersionsSelected').textContent='Select a version';
    $('flowVersionsImpact').textContent='Select a version to preview restore impact.';
  }
  function versionMetric(name,value){
    const dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=name;dd.textContent=value;
    $('flowVersionsChanges').append(dt,dd);
  }
  async function selectPublishedVersion(versionId){
    if(!current||!versionList)return;
    const id=current.id,ctx=contextVersion;
    resetVersionSelection();
    // resetVersionSelection increments the counter, so capture anew.
    const active=versionRequest;
    versionNotice('Loading the selected version…');
    try {
      const data=await api('/flow/'+encodeURIComponent(id)+'/versions/'+encodeURIComponent(versionId));
      if(!versionsDialog.open||!current||current.id!==id||ctx!==contextVersion||versionRequest!==active)return;
      selectedVersion=data.version;
      const item=data.version.snapshot;
      const diff=window.MoreFlowVersionDiff.compare(current,item);
      $('flowVersionsSelected').textContent='Saved '+displayDate(data.version.created_at);
      $('flowVersionsChanges').replaceChildren();
      $('flowVersionsImpact').textContent=diff.unchanged?
        'This snapshot matches the current published workflow.':diff.executionChanged?
        'Restore changes workflow behavior. Review the details, then test before enabling.':
        'Only presentation or the workflow name changes. Action settings and routing match.';
      versionMetric('Workflow settings changed',diff.definitionSettingsChanged?'Yes':'No');
      versionMetric('Behavior changes',String(diff.behaviorChanges));
      versionMetric('Presentation-only steps',String(diff.presentationOnly));
      versionMetric('Reason',String(data.version.reason).replaceAll('_',' '));
      versionMetric('Nodes',diff.currentNodes+' current → '+diff.targetNodes+' historical');
      versionMetric('Added by restore',String(diff.added));
      versionMetric('Removed by restore',String(diff.removed));
      versionMetric('Modified nodes',String(diff.modified));
      versionMetric('Renamed steps',String(diff.nodeLabelsChanged));
      versionMetric('Changed action types',String(diff.nodeTypesChanged));
      versionMetric('Changed step settings',String(diff.nodeSettingsChanged));
      versionMetric('Connections in snapshot',String(diff.targetEdges));
      versionMetric('Connections added',String(diff.connectionsAdded));
      versionMetric('Connections removed',String(diff.connectionsRemoved));
      versionMetric('Rerouted connections',String(diff.connectionsRewired));
      versionMetric('Changed branch labels',String(diff.branchLabelsChanged));
      versionMetric('Trigger changed',diff.triggerChanged?'Yes':'No');
      versionMetric('Schedule changed',diff.scheduleChanged?'Yes':'No');
      versionMetric('Workflow renamed',diff.renamed?'Yes':'No');
      $('flowVersionsRestore').disabled=false;
      $('flowVersionsFork').disabled=false;
      $('flowCheckpointName').disabled=false;
      $('flowCheckpointName').value=data.version.checkpoint_label||'';
      $('flowCheckpointSave').disabled=false;
      $('flowCheckpointSave').textContent=data.version.pinned?'Rename checkpoint':'Pin checkpoint';
      $('flowCheckpointUnpin').disabled=!data.version.pinned;
      versionNotice(data.version.pinned?
        'Pinned checkpoint. Restoring is a separate, explicit action.':
        'Preview only. No workflow has changed.');
      for(const button of $('flowVersionsList').querySelectorAll('button'))
        button.setAttribute('aria-selected',String(button.dataset.versionId===versionId));
    }catch(error){
      if(versionRequest!==active)return;
      versionNotice(error.message);
    }
  }
  async function openPublishedVersions(){
    if(!current)throw Error('Select a saved workflow to view its versions.');
    const id=current.id,ctx=contextVersion;
    resetVersionSelection();
    versionNotice('Loading saved versions…');
    $('flowVersionsName').textContent=current.name+' · latest 30 saves + up to 10 checkpoints';
    $('flowVersionsList').replaceChildren();
    if(!versionsDialog.open)versionsDialog.showModal();
    try {
      const result=await api('/flow/'+encodeURIComponent(id)+'/versions');
      if(!versionsDialog.open||!current||current.id!==id||ctx!==contextVersion)return;
      versionList=result;
      const list=$('flowVersionsList');
      for(const record of result.versions){
        const button=document.createElement('button');
        button.type='button';button.dataset.versionId=record.id;
        button.setAttribute('role','option');button.setAttribute('aria-selected','false');
        const name=document.createElement('strong'),time=document.createElement('small');
        name.textContent=record.pinned?'PINNED · '+record.checkpoint_label:
          String(record.reason).replaceAll('_',' ');
        time.textContent=displayDate(record.created_at)+' · '+
          String(record.reason).replaceAll('_',' ');
        button.append(name,time);
        button.addEventListener('click',()=>selectPublishedVersion(record.id));
        list.appendChild(button);
      }
      versionNotice(result.versions.length?
        'Select a version to see the structural changes before restoring.':
        'No published history is available for this workflow.');
    }catch(error){versionNotice(error.message);}
  }
  async function updateCheckpoint(pinned){
    if(!current||!selectedVersion||busy)return;
    const id=current.id,versionId=selectedVersion.id,ctx=contextVersion;
    const label=$('flowCheckpointName').value.trim();
    if(pinned&&(!label||label.length>60)){
      versionNotice('Enter a checkpoint name of 1–60 characters.');return;
    }
    if(!pinned&&!confirm('Unpin this checkpoint? If it is older than the last 30 unpinned saves, it may disappear from history.'))
      return;
    const save=$('flowCheckpointSave'),unpin=$('flowCheckpointUnpin');
    save.disabled=true;unpin.disabled=true;
    versionNotice(pinned?'Saving checkpoint…':'Unpinning checkpoint…');
    try{
      await api('/flow/'+encodeURIComponent(id)+'/versions/'+encodeURIComponent(versionId)+'/checkpoint',{
        method:'PATCH',body:JSON.stringify(pinned?{pinned:true,label}:{pinned:false})
      });
      if(!versionsDialog.open||!current||current.id!==id||ctx!==contextVersion)return;
      await openPublishedVersions();
      if(!versionsDialog.open||!current||current.id!==id||ctx!==contextVersion)return;
      if(versionList?.versions.some(row=>row.id===versionId))
        await selectPublishedVersion(versionId);
      else versionNotice('Checkpoint removed. The old version was outside automatic retention.');
    }catch(error){
      if(!versionsDialog.open||!current||current.id!==id||ctx!==contextVersion)return;
      versionNotice(error.message);
      save.disabled=!selectedVersion;
      unpin.disabled=!selectedVersion?.pinned;
    }
  }
  let pendingFork=null;
  async function forkPublished(versionId=null){
    if(!current||busy)return;
    const sourceId=current.id,startingContext=contextVersion;
    const historical=versionId?selectedVersion:null;
    if(versionId&&(!historical||historical.id!==versionId))return;
    const sourceName=versionId?historical.snapshot?.name:current.name;
    const name=prompt('Name for the separate, paused workflow:',
      (String(sourceName||'Workflow')+' copy').slice(0,120));
    if(name===null)return;
    const trimmed=name.trim();
    if(!trimmed||trimmed.length>120){
      status('Fork name must be 1–120 characters.','error');
      return;
    }
    const unsaved=editor.isDirty()||hasUnpublishedChanges();
    if(!confirm((unsaved?'Your unpublished canvas edits will not be included. ':'')+
      'Create a separate, paused copy from the '+
      (versionId?'selected historical version':'latest published workflow')+
      '? The original automation will stay unchanged.'))return;
    await withBusy(async()=>{
      // Obtain a live fingerprint before forking so concurrent writes reject.
      const versions=await api('/flow/'+encodeURIComponent(sourceId)+'/versions');
      if(!current||current.id!==sourceId||startingContext!==contextVersion)return;
      // Retain the exact body after a lost response. A fresh fingerprint on
      // retry would turn the same intended copy into a conflicting request.
      const intent=JSON.stringify([sourceId,versionId,trimmed,startingContext]);
      if(pendingFork?.intent!==intent)pendingFork={intent,body:{
        name:trimmed,expected_fingerprint:versions.current_fingerprint,
        idempotency_key:crypto.randomUUID(),
        ...(versionId?{version_id:versionId}:{})
      }};
      let fork;
      try{
        fork=await api('/flow/'+encodeURIComponent(sourceId)+'/forks',{
          method:'POST',body:JSON.stringify(pendingFork.body)
        });
      }catch(error){
        // Explicit rejection needs a new intent; uncertain network/5xx
        // failures keep the receipt key so a retry cannot duplicate a copy.
        if(error.status>=400&&error.status<500)pendingFork=null;
        throw error;
      }
      pendingFork=null;
      if(!current||current.id!==sourceId||startingContext!==contextVersion)return;
      if(versionsDialog.open)versionsDialog.close();
      // A newly created fork must immediately appear in the saved-workflow
      // dropdown, otherwise navigating away loses its selector entry.
      await refresh(fork.automation.id,{preserveTriggerSettings:false});
      await load(fork.automation);
      if(fork.webhook_secret){
        webhookUrl=url('/flow/hooks/'+encodeURIComponent(fork.automation.id)+'/'+fork.webhook_secret);
        render();
      }
      status(fork.replayed?
        'Existing fork recovered. Webhook secrets are shown only on creation; rotate its secret if the first response was lost.':fork.webhook_secret?
        'Paused fork created. Copy the new webhook URL now; it is shown only once.':
        'Paused fork created. The original workflow was not changed.','good');
    });
  }
  $('forkPublishedFlow').addEventListener('click',()=>forkPublished());
  $('flowVersionsFork').addEventListener('click',()=>{
    if(selectedVersion)forkPublished(selectedVersion.id);
  });
  $('flowCheckpointSave').addEventListener('click',()=>updateCheckpoint(true));
  $('flowCheckpointUnpin').addEventListener('click',()=>updateCheckpoint(false));
  $('openFlowVersions').addEventListener('click',()=>openPublishedVersions().catch(error=>versionNotice(error.message)));
  $('flowVersionsClose').addEventListener('click',()=>versionsDialog.close());
  versionsDialog.addEventListener('close',()=>{
    versionList=null;
    resetVersionSelection();
    $('flowVersionsList').replaceChildren();
    versionNotice('');
  });
  $('flowVersionsRestore').addEventListener('click',async()=>{
    if(!current||!versionList||!selectedVersion||busy)return;
    const id=current.id,versionId=selectedVersion.id,ctx=contextVersion;
    const draftChanges=editor.isDirty()||hasUnpublishedChanges();
    const confirmation=draftChanges?
      'Restoring will discard unpublished editor changes, but published versions remain in history. This workflow will be paused. Continue?':
      'Restore this previous published version? The current published version will be saved in history and the automation will be paused.';
    if(!confirm(confirmation))return;
    $('flowVersionsRestore').disabled=true;
    versionNotice('Restoring the selected version…');
    try {
      const result=await api('/flow/'+encodeURIComponent(id)+'/versions/'+encodeURIComponent(versionId)+'/restore',{
        method:'POST',body:JSON.stringify({expected_fingerprint:versionList.current_fingerprint})
      });
      if(!current||current.id!==id||ctx!==contextVersion)return;
      versionsDialog.close();
      await load(result.automation);
      if(result.webhook_secret){
        webhookUrl=url('/flow/hooks/'+encodeURIComponent(id)+'/'+result.webhook_secret);
        render();
      }
      status(result.already_current?
        'This version already matches the published workflow. No changes made.':
        result.webhook_secret?
        'Workflow restored and paused. A new webhook URL was created: copy it now before leaving this page.':
        'Workflow restored and paused. Review it, then enable when ready.','good');
    }catch(error){
      versionNotice(error.message);
      $('flowVersionsRestore').disabled=false;
    }
  });
  $('cloudSave').addEventListener('click', () => withBusy(async () => {
    clearReadiness();
    const inspection=editor.validateDefinition();
    if(!inspection.ready)throw Error('Fix workflow validation errors before saving to cloud.');
    const definition = editor.getDefinition();
    const savingContext = contextVersion;
    window.MoreFlowEngine.validate(definition);
    const config = settings();
    if(config.trigger_kind==='airtable')window.MoreFlowAirtableTrigger.config(definition);
    if(config.trigger_kind==='schedule'){
      if(config.schedule_rule){
        const rule=config.schedule_rule;
        if(!['daily','weekly','monthly'].includes(rule.frequency)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(rule.time)||
          !rule.timezone||!rule.days?.length&&rule.frequency==='weekly'||
          rule.frequency==='monthly'&&(!Number.isInteger(rule.dayOfMonth)||rule.dayOfMonth<1||rule.dayOfMonth>28))
          throw Error('Choose a valid calendar time, timezone and weekdays.');
      } else if(!Number.isInteger(config.schedule_minutes)||config.schedule_minutes<1||config.schedule_minutes>43200)
        throw Error('Schedule interval must be between 1 and 43200 minutes.');
    }
    if (current && current.trigger_kind === 'webhook' && config.trigger_kind !== 'webhook') webhookUrl = '';
    // Webhook secrets are minted only by POST. Create a separate automation
    // when converting an existing non-webhook flow; keep the original untouched.
    const createWebhook = !!current && current.trigger_kind !== 'webhook' && config.trigger_kind === 'webhook';
    const updating = !!current && !createWebhook;
    const endpoint = updating ? '/flow/' + encodeURIComponent(current.id) : '/flow';
    const data = await api(endpoint, { method: updating ? 'PUT' : 'POST',
      body:JSON.stringify({name:definition.name,definition,...config}) });
    // New/load actions may replace the editor while this request is in flight.
    if (contextVersion !== savingContext) return;
    current = data.automation;
    remember(selectionKey,current.id);
    if (data.webhook_secret) {
      webhookUrl = url('/flow/hooks/' + encodeURIComponent(current.id) + '/' + data.webhook_secret);
    }
    // Back up the newest local draft, but never acknowledge it as the older published request.
    editor.saveLocal(true);
    await refresh(current.id, {preserveTriggerSettings:true});
    if(contextVersion!==savingContext)return;
    backupSettings();
    const unpublished = hasUnpublishedChanges();
    remember(unsavedKey,unpublished?'1':'');
    status(unpublished
      ? 'The submitted version was saved. Newer editor changes remain unpublished.'
      : config.trigger_kind === 'webhook'
        ? 'Webhook saved. Copy any newly created URL now. Enable when ready.'
        : 'Saved to cloud. Automation is paused until you enable it.', unpublished ? '' : 'good');
    await showRuns();
    await refreshHealth();
  }));
  $('cloudToggle').addEventListener('click', () => withBusy(async () => {
    if (!current) throw Error('Save a workflow to cloud first.');
    if (!current.enabled && hasUnpublishedChanges()) throw Error('Save your editor changes to cloud before enabling.');
    if(!current.enabled && hasUnpublishedChanges())
      throw Error('Save trigger settings to cloud before enabling.');
    if (!current.enabled && !editor.validateDefinition({cloud:true}).ready)
      throw Error('Resolve the workflow checks before enabling.');
    const enabled = !current.enabled;
    const data = await api('/flow/' + encodeURIComponent(current.id) + '/enabled',
      {method:'PATCH',body:JSON.stringify({enabled})});
    current = data.automation;
    await refresh(current.id);
    status(enabled ? 'Automation enabled. Worker must be running for execution.' : 'Automation paused.',
      enabled ? 'good' : '');
  }));
  // Account-wide triage is independent of the selected workflow and local draft.
  const operationsDialog=document.createElement('dialog');operationsDialog.id='flowOperationsInbox';operationsDialog.setAttribute('aria-labelledby','operationsInboxTitle');
  operationsDialog.style.cssText='width:min(1050px,96vw);max-height:92vh;overflow:auto';
  operationsDialog.innerHTML='<h2 id="operationsInboxTitle">Operations inbox</h2><p>Failures, connection problems and approvals across your account. Acknowledging records attention; it does not retry actions or repair a connection.</p>'+
   '<label for="inboxState">State</label><select id="inboxState"><option value="active">Open and acknowledged</option><option value="open">Open</option><option value="acknowledged">Acknowledged</option><option value="resolved">Resolved</option><option value="all">All</option></select>'+
   '<label for="inboxWorkflow">Workflow</label><select id="inboxWorkflow"><option value="">All workflows</option></select>'+
   '<label for="inboxKind">Category</label><select id="inboxKind"><option value="">All categories</option><option value="run_failed">Failed executions</option><option value="connection">API connections</option><option value="slack_connection">Slack connection</option><option value="bulk_paused">Paused bulk work</option><option value="trigger_attention">Triggers</option><option value="approval_pending">Pending approvals</option><option value="approval_expired">Expired approvals/continuations</option><option value="wait_overdue">Overdue waits</option><option value="worker_offline">Worker availability</option></select>'+
   '<label for="inboxSeverity">Severity</label><select id="inboxSeverity"><option value="">All severities</option><option value="critical">Critical</option><option value="warning">Warning</option><option value="info">Information</option></select>'+
   '<p id="inboxCounts"></p><p id="inboxMessage" role="status"></p><button type="button" class="btn" id="inboxRefresh">Refresh</button> <button type="button" class="btn" id="inboxClose">Close</button><div id="inboxRows"></div><button type="button" class="btn" id="inboxMore" hidden>Load more incidents</button>';
  document.body.appendChild(operationsDialog);let inboxBusy=false,inboxCursor=null,inboxGeneration=0;
  const inboxMessage=message=>{$('inboxMessage').textContent=message;};
  function inboxAssert(generation){window.moreFlowAccount.assertCurrent();if(!operationsDialog.open||generation!==inboxGeneration)throw Error('Inbox changed. Refresh and try again.');}
  async function inboxOperation(operation){if(inboxBusy)return;inboxBusy=true;for(const button of $('inboxRows').querySelectorAll('button'))button.disabled=true;for(const id of ['inboxRefresh','inboxMore','inboxState','inboxWorkflow','inboxKind','inboxSeverity'])$(id).disabled=true;
   try{await operation();}catch(error){if(operationsDialog.open)inboxMessage(error.message);}finally{inboxBusy=false;for(const button of $('inboxRows').querySelectorAll('button'))button.disabled=false;for(const id of ['inboxRefresh','inboxMore','inboxState','inboxWorkflow','inboxKind','inboxSeverity'])$(id).disabled=false;}
  }
  async function recoverIncident(incident,workflowId){
   const generation=inboxGeneration;inboxAssert(generation);
   let exactRun=null;if(incident.kind==='run_failed'){const detail=await api('/flow/operations/'+encodeURIComponent(incident.id));inboxAssert(generation);if(!detail.run){inboxMessage('This execution is no longer available. Its incident history is retained.');return;}exactRun=detail.run;}
   if(current?.id!==workflowId){
    if((editor.isDirty()||editor.hasLocalDraft()||current&&hasUnpublishedChanges())&&!window.confirm('Discard unpublished editor changes to review this saved workflow?'))return;
    const result=await api('/flow');inboxAssert(generation);const target=result.automations.find(item=>item.id===workflowId);if(!target)throw Error('This workflow is no longer available. Refresh the inbox.');
    operationsDialog.close();await load(target);
   }else operationsDialog.close();
   if(incident.recovery==='pauses')$('openFlowPauses').click();
   else if(incident.recovery==='bulk')$('openFlowBulk').click();
   else if(['connections','slack'].includes(incident.recovery)){$('menuConnect').open=true;$('menuConnect').scrollIntoView({block:'start'});status('Review the saved connection and permissions, then refresh the operations inbox.');}
   else if(incident.recovery==='trigger'){$('menuManage').open=true;$('airtableTriggerHealth').scrollIntoView({block:'center'});await refreshHealth();}
   else if(incident.recovery==='health'){$('menuManage').open=true;await refreshHealth();$('workerState').scrollIntoView({block:'center'});}
   else{selectedRunId=incident.source_id;await openOperationsDashboard();if(exactRun){if(!cachedRuns.some(run=>run.id===exactRun.id))cachedRuns.push(exactRun);$('historyStatusFilter').value='all';showDetails(exactRun);renderHistory();if(incident.source_attempt&&exactRun.attempts&&incident.source_attempt!==exactRun.attempts)$('historyDetail').append(node('p','trace-note','This incident records attempt '+incident.source_attempt+'. Showing current run state from attempt '+exactRun.attempts+'.'));}}
  }
  async function loadInbox(append=false){
   const generation=inboxGeneration;inboxAssert(generation);const query=new URLSearchParams({state:$('inboxState').value,kind:$('inboxKind').value,severity:$('inboxSeverity').value,automation_id:$('inboxWorkflow').value,limit:'25'});if(append&&inboxCursor)query.set('cursor',inboxCursor);
   const result=await api('/flow/operations?'+query);inboxAssert(generation);if(!append)$('inboxRows').replaceChildren();
   $('inboxCounts').textContent=(result.counts?.open||0)+' open · '+(result.counts?.acknowledged||0)+' acknowledged · '+(result.counts?.resolved||0)+' resolved across your account';
   inboxMessage(result.coverage?.historical_more?'Older recent failures are still being imported. Refresh for the next group.':result.coverage?.incomplete_kinds?.length?'Some source checks reached their scan limit. Existing incidents stay open until a complete check.':'Checked '+new Date(result.checked_at||Date.now()).toLocaleString()+' (your local time). Historical failures cover the last 30 days.');
   for(const incident of result.incidents||[]){
    const section=document.createElement('section');section.style.cssText='border-top:1px solid #ddd;padding:14px 0';section.dataset.incidentId=incident.id;
    const heading=document.createElement('h3');heading.textContent=incident.title+(incident.connection_name?' · '+incident.connection_name:'')+' · '+incident.severity+' · '+incident.state;
    const detail=document.createElement('p');detail.textContent=incident.detail;
    const cause=document.createElement('p');cause.textContent='Cause: '+incident.cause+(incident.source_attempt?' · Recorded attempt '+incident.source_attempt:'')+' · First seen '+new Date(incident.created_at).toLocaleString();section.append(heading,detail,cause);
    const affected=document.createElement('p');affected.textContent='Affected workflows: '+(incident.workflows||[]).map(item=>item.name||'Deleted workflow').join(', ')+(incident.affected_count>(incident.workflows||[]).length?' · '+incident.affected_count+' total':'');section.append(affected);
    for(const workflow of incident.workflows||[])if(workflow.name){const recover=document.createElement('button');recover.type='button';recover.className='btn';recover.textContent='Review '+workflow.name;recover.addEventListener('click',()=>inboxOperation(()=>recoverIncident(incident,workflow.automation_id)));section.append(recover);}
    for(const [action,label] of incident.state==='resolved'?(incident.live?[]:[['reopen','Reopen']]):[['acknowledge','Acknowledge'],['resolve',incident.live?'Verify recovery':'Resolve after review']]){
     if(action==='acknowledge'&&incident.state==='acknowledged')continue;
     const button=document.createElement('button');button.type='button';button.className='btn';button.textContent=label;
     button.addEventListener('click',()=>inboxOperation(async()=>{
      inboxAssert(generation);if(action==='resolve'&&!incident.live&&!window.confirm('Mark this incident reviewed? This does not retry the run or undo completed actions.'))return;
      await api('/flow/operations/'+encodeURIComponent(incident.id)+'/action',{method:'POST',body:JSON.stringify({action,expected_version:incident.version})});inboxAssert(generation);inboxCursor=null;await loadInbox();
     }));section.append(button);
    }
    const history=document.createElement('button'),historyRows=document.createElement('div');history.type='button';history.className='btn';history.textContent='Incident history';history.addEventListener('click',()=>inboxOperation(async()=>{
     const result=await api('/flow/operations/'+encodeURIComponent(incident.id));inboxAssert(generation);historyRows.replaceChildren();for(const event of result.events||[]){const row=document.createElement('p');row.textContent=event.action+' · '+(event.actor_id?'Account owner':'System')+' · '+new Date(event.created_at).toLocaleString();historyRows.append(row);}
     if(result.workflows?.length>(incident.workflows||[]).length){const list=document.createElement('p');list.textContent='Affected workflows (up to 100): '+result.workflows.map(item=>item.name||'Deleted workflow').join(', ');historyRows.append(list);}
    }));section.append(history,historyRows);$('inboxRows').append(section);
   }
   if(!append&&!result.incidents?.length)$('inboxRows').textContent='No incidents match these filters.';
   inboxCursor=result.next_cursor||null;$('inboxMore').hidden=!inboxCursor;
  }
  $('openOperationsInbox').addEventListener('click',()=>{if(inboxBusy)return;inboxGeneration++;inboxCursor=null;$('inboxRows').replaceChildren();$('inboxWorkflow').replaceChildren(new Option('All workflows',''));
   for(const option of $('cloudFlows').options)if(option.value)$('inboxWorkflow').add(new Option(option.textContent,option.value));$('inboxState').value='active';$('inboxKind').value='';$('inboxSeverity').value='';operationsDialog.showModal();inboxOperation(()=>loadInbox());});
  for(const id of ['inboxState','inboxWorkflow','inboxKind','inboxSeverity'])$(id).addEventListener('change',()=>{inboxGeneration++;inboxCursor=null;inboxOperation(()=>loadInbox());});
  $('inboxRefresh').addEventListener('click',()=>{inboxCursor=null;inboxOperation(()=>loadInbox());});$('inboxMore').addEventListener('click',()=>inboxOperation(()=>loadInbox(true)));
  $('inboxClose').addEventListener('click',()=>operationsDialog.close());operationsDialog.addEventListener('close',()=>{inboxGeneration++;$('inboxRows').replaceChildren();});
  window.addEventListener('pagehide',()=>operationsDialog.close());window.addEventListener('storage',event=>{if(event.key==='more_api_token'||event.key===null)operationsDialog.close();});
  // Owner-only, metadata-only approval inbox. No checkpoint values enter the DOM.
  const pausesDialog=document.createElement('dialog');pausesDialog.id='flowPausesDialog';
  pausesDialog.style.cssText='width:min(820px,94vw);max-height:90vh;overflow:auto';pausesDialog.setAttribute('aria-labelledby','flowPausesTitle');
  pausesDialog.innerHTML='<h2 id="flowPausesTitle">Approvals &amp; waits</h2><p>Only the workflow owner can decide. Approving resumes the saved workflow version after the paused step. Check earlier actions before cancelling or creating another run. Reminders stay in this inbox.</p><button class="btn" type="button" id="pausesRefresh">Refresh</button> <button class="btn" type="button" id="pausesClose">Close</button><p id="pausesMessage" role="status"></p><div id="pausesRows"></div>';
  document.body.appendChild(pausesDialog);let pauseContext=null,pauseBusy=false;
  const pauseMessage=message=>{$('pausesMessage').textContent=message;};
  function assertPause(context){window.moreFlowAccount.assertCurrent();if(!pausesDialog.open||pauseContext!==context||current?.id!==context.id)throw Error('Workflow changed. Reopen approvals and waits.');}
  async function loadPauses(){
   const context=pauseContext;assertPause(context);const result=await api('/flow/'+encodeURIComponent(context.id)+'/pauses');assertPause(context);$('pausesRows').replaceChildren();
   for(const pause of result.pauses||[]){
    const section=document.createElement('section');section.style.cssText='border-top:1px solid #ddd;padding:12px 0';
    const heading=document.createElement('h3');heading.textContent=(pause.kind==='approval'?pause.prompt||'Owner approval':'Timed wait')+' · '+pause.state;
    const detail=document.createElement('p');detail.textContent='Run '+pause.job_id+' · Step '+pause.node_id+' · Version '+String(pause.fingerprint||'').slice(0,8)+' · '+(pause.kind==='approval'?'Decision due ':'Resumes after ')+new Date(pause.due_at).toLocaleString()+' (your local time) · Run '+pause.job_status;
    section.append(heading,detail);
    if(pause.kind==='approval'&&pause.state==='pending'&&pause.can_review){const review=document.createElement('button'),details=document.createElement('div');review.type='button';review.className='btn';review.textContent='Review configured details';review.addEventListener('click',()=>pauseOperation(async()=>{
     assertPause(context);if(details.hasAttribute('data-pause-review-open')){details.replaceChildren();details.removeAttribute('data-pause-review-open');review.textContent='Review configured details';return;}
     const result=await api('/flow/'+encodeURIComponent(context.id)+'/pauses/'+encodeURIComponent(pause.id)+'/review');assertPause(context);details.replaceChildren();for(const field of result.fields||[]){const value=document.createElement('p');value.textContent=field.label+': '+(field.available?JSON.stringify(field.value):'Missing or non-scalar');details.append(value);}details.setAttribute('data-pause-review-open','');review.textContent='Hide review details';
    }));section.append(review,details);}
    if(pause.reminders){const note=document.createElement('p');note.textContent=pause.reminders+' in-app reminder(s).'+(pause.needs_attention?' Owner attention needed.':'');section.append(note);}
    if(pause.state==='expired'){const note=document.createElement('p');note.textContent='Deadline expired. Remaining actions were cancelled. Review this run before creating another.';section.append(note);}
    if(pause.state==='pending'&&pause.job_status==='waiting')for(const action of pause.kind==='approval'?['approve','reject','cancel']:['cancel']){
     const button=document.createElement('button');button.type='button';button.className='btn';button.textContent=action==='approve'?'Approve and resume':action==='reject'?'Reject':'Cancel remaining';
     button.addEventListener('click',()=>pauseOperation(async()=>{
      assertPause(context);if(!window.confirm(action==='approve'?'Approve this saved run and resume its remaining actions?':'Cancel the remaining actions? Earlier effects are preserved.'))return;
      const result=await api('/flow/'+encodeURIComponent(context.id)+'/pauses/'+encodeURIComponent(pause.id)+'/resolve',{method:'POST',body:JSON.stringify({action})});assertPause(context);
      pauseMessage(result.expired?'The decision deadline has expired. Remaining work was cancelled.':result.duplicate?'This decision was already recorded.':'Decision recorded: '+result.state+'.');await loadPauses();await showRuns();
     }));section.append(button);
    }
    $('pausesRows').append(section);
   }
   if(!result.pauses?.length)$('pausesRows').textContent='No approvals or waits for this workflow.';
  }
  async function pauseOperation(operation){if(pauseBusy)return;pauseBusy=true;$('pausesRefresh').disabled=true;
   try{await operation();}catch(error){if(pausesDialog.open)pauseMessage(error.message);}finally{pauseBusy=false;$('pausesRefresh').disabled=false;}
  }
  $('openFlowPauses').addEventListener('click',()=>{if(pauseBusy)return;pauseContext={id:current.id};$('pausesRows').replaceChildren();pauseMessage('');pausesDialog.showModal();pauseOperation(loadPauses);});
  $('pausesRefresh').addEventListener('click',()=>pauseOperation(loadPauses));$('pausesClose').addEventListener('click',()=>pausesDialog.close());pausesDialog.addEventListener('close',()=>{$('pausesRows').replaceChildren();});
  setInterval(()=>{if(pausesDialog.open&&!pauseBusy&&!$('pausesRows').querySelector('[data-pause-review-open]'))pauseOperation(loadPauses);},5000);
  window.addEventListener('pagehide',()=>pausesDialog.close());
  window.addEventListener('storage',event=>{if(event.key==='more_api_token'||event.key===null)pausesDialog.close();});
  // Bulk intake uses durable pages; examples and request bodies never enter browser storage.
  const bulkDialog=document.createElement('dialog');bulkDialog.id='flowBulkDialog';
  bulkDialog.style.cssText='width:min(850px,94vw);max-height:90vh;overflow:auto';
  bulkDialog.setAttribute('aria-labelledby','flowBulkTitle');
  bulkDialog.innerHTML='<h2 id="flowBulkTitle">Bulk runs</h2><p>Run the published workflow once for each JSON object. Each item can create real messages, records or pages. Items run sequentially. A failure pauses the batch; completed items are never replayed.</p>'+
   '<label for="bulkDestination">Add items to</label><select id="bulkDestination"><option value="">New bulk run</option></select>'+
   '<label for="bulkSourceMode">Input source</label><select id="bulkSourceMode"><option value="manual">Pasted JSON pages</option><option value="airtable">Import existing Airtable records</option></select>'+
   '<section id="bulkSourceFields" hidden><p>Read existing records created before submission. Up to 1000 records, using the original saved workflow. Review field mappings before starting.</p><label for="bulkSourceConnection">Airtable connection</label><select id="bulkSourceConnection"></select><label for="bulkSourceBase">Base ID</label><input id="bulkSourceBase" placeholder="app…" maxlength="17"><label for="bulkSourceTable">Table ID</label><input id="bulkSourceTable" placeholder="tbl…" maxlength="17"><div id="bulkSourceDestinations"></div><button type="button" id="bulkSourceLoadFields" class="btn">Load field names</button><div id="bulkSourceFieldChoices"></div><label for="bulkSourceFieldIds">Selected field IDs (1–20, comma separated)</label><input id="bulkSourceFieldIds" maxlength="400"></section>'+
   '<label for="bulkInput">JSON array · up to 100 items per page</label><textarea id="bulkInput" rows="6" style="width:100%" maxlength="262144" spellcheck="false"></textarea>'+
   '<details><summary>Iterate through nested collections</summary><p>Choose up to three array paths, each relative to the previous item. For orders and their lines: [[&quot;orders&quot;],[&quot;lines&quot;]]. Empty arrays produce no jobs. Map loop.item for one leaf, or loop.items for grouped Airtable batch writes.</p><label for="bulkIterationPaths">Collection paths (JSON array)</label><textarea id="bulkIterationPaths" rows="2" maxlength="4096">[]</textarea><label for="bulkIterationGroup">Leaves per job (1–10)</label><input id="bulkIterationGroup" type="number" min="1" max="10" value="1"><button type="button" id="bulkIterationPreview" class="btn">Preview loop counts</button><p id="bulkIterationSummary" role="status"></p></details>'+
   '<label for="bulkInterval">Minimum interval between item starts (seconds)</label><input id="bulkInterval" type="number" min="1" max="60" value="1">'+
   '<label><input id="bulkSealed" type="checkbox" checked> This is the last page</label>'+
   '<label><input id="bulkConfirm" type="checkbox"> I reviewed the published workflow and authorize real actions for these items.</label>'+
   '<p id="bulkMessage" role="status"></p><button type="button" class="btn primary" id="bulkSubmit">Submit items</button> '+
   '<button type="button" class="btn" id="bulkRefresh">Refresh progress</button> <button type="button" class="btn" id="bulkClose">Close</button><div id="bulkRows"></div>';
  document.body.appendChild(bulkDialog);
  let bulkContext=null,bulkRequest=null,bulkBusy=false;
  function bulkAssert(){window.moreFlowAccount.assertCurrent();if(!bulkDialog.open||!bulkContext||current?.id!==bulkContext.id)throw Error('Workflow changed. Reopen bulk runs.');}
  const bulkPath=()=>'/flow/'+encodeURIComponent(bulkContext.id)+'/bulk';
  const bulkMessage=message=>{$('bulkMessage').textContent=message;};
  async function bulkRefresh(){
   bulkAssert();const context=bulkContext,data=await api(bulkPath());bulkAssert();if(context!==bulkContext)return;
   const chooser=$('bulkDestination'),selected=chooser.value;chooser.replaceChildren(new Option('New bulk run',''));
   $('bulkRows').replaceChildren();
   for(const batch of data.batches||[]){
    if(batch.status==='active'&&!batch.sealed&&!batch.source)chooser.add(new Option(batch.id.slice(0,8)+' · awaiting pages',batch.id));
    const section=document.createElement('section');section.style.cssText='border-top:1px solid #ddd;padding:12px 0';
    const title=document.createElement('h3');title.textContent=batch.id.slice(0,8)+' · '+batch.status;
    const detail=document.createElement('p');detail.textContent=Object.entries(batch.progress||{}).map(([state,count])=>count+' '+state).join(' · ')+(batch.sealed?' · Last page received':' · Accepting pages');section.append(title,detail);
    if(batch.iteration?.paths?.length){const counts=document.createElement('p');counts.textContent=(batch.root_count||0)+' root inputs · '+(batch.leaf_count||0)+' leaves · '+(batch.skipped_count||0)+' empty collections · '+batch.iteration.group_size+' leaves per job';section.append(counts);}
    if(batch.source){const source=document.createElement('p');const health={waiting:'Waiting to read',reading:'Reading records',finished:'Import finished',rate_limited:'Waiting for Airtable rate limit',authorization_required:'Reconnect the Airtable connection',permissions_required:'Record-reading permission needed',source_invalid:'Check base and table access',iterator_expired:'Airtable cursor expired: restart the source scan',iteration_invalid:'Collection path or expanded input needs review',source_limit:'Import limit reached: finish with collected items or cancel',pagination_stalled:'Airtable cursor stopped advancing',unavailable:'Airtable temporarily unavailable',invalid_response:'Unexpected Airtable response',input_too_large:'A record exceeds the input limit',response_too_large:'Response exceeds the input limit',cancelled:'Import cancelled'};source.textContent='Airtable import · '+(health[batch.source.health]||'Review source setup')+' · '+batch.source.pages+' pages · '+batch.source.records+' records. Input: airtable.fields.<field ID>. Writes are never automatically replayed.';section.append(source);
     if(!batch.sealed&&['active','paused'].includes(batch.status))for(const [action,label] of [['restart_source','Restart source scan'],['finish_source','Finish with collected items']]){const button=document.createElement('button');button.type='button';button.className='btn';button.textContent=label;button.addEventListener('click',()=>bulkOperation(async()=>{
      if(!window.confirm(action==='restart_source'?'Re-read from the beginning? Saved record receipts prevent duplicate items. Paused batches stay paused.':'Stop importing additional records? Collected items remain available. Paused batches stay paused.'))return;
      await api(bulkPath()+'/'+encodeURIComponent(batch.id)+'/source-control',{method:'POST',body:JSON.stringify({action})});bulkAssert();await bulkRefresh();
     }));section.append(button);}
    }
    if(['active','paused'].includes(batch.status))for(const [action,label] of [['pause','Pause'],['resume','Resume unstarted'],['skip_failed','Continue past failed items'],['cancel','Cancel remaining']]){
     if(action==='pause'&&batch.status!=='active'||['resume','skip_failed'].includes(action)&&batch.status!=='paused')continue;
     const button=document.createElement('button');button.type='button';button.className='btn';button.textContent=label;
     button.addEventListener('click',()=>bulkOperation(async()=>{
      if(action==='skip_failed'&&!window.confirm('Failed items may already have created external effects. Continue only never-started items, leaving failed items unchanged?'))return;
      if(action==='cancel'&&!window.confirm('Cancel unstarted items? An action already running may finish.'))return;
      await api(bulkPath()+'/'+encodeURIComponent(batch.id)+'/control',{method:'POST',body:JSON.stringify({action,acknowledge:action==='skip_failed'})});
      bulkAssert();bulkMessage('Bulk run updated. Running items may finish.');await bulkRefresh();
     }));section.appendChild(button);
    }
    const items=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Per-item progress';items.append(summary);
    const list=document.createElement('ol');for(const item of batch.items||[]){const li=document.createElement('li');li.textContent='Item '+(item.position+1)+(item.iteration_paths?.length?' · Input positions '+item.iteration_paths.map(path=>path.map(index=>index+1).join(' › ')).join(', '):'')+': '+item.status+(item.failure_acknowledged?' · skipped after review':'')+(item.job_id?' · Run '+item.job_id:'');list.appendChild(li);}items.append(list);section.append(items);$('bulkRows').append(section);
   }
   if([...chooser.options].some(option=>option.value===selected))chooser.value=selected;
  }
  async function bulkOperation(operation){
   if(bulkBusy)return;bulkBusy=true;for(const id of ['bulkSubmit','bulkSourceMode','bulkDestination','bulkSourceLoadFields'])$(id).disabled=true;
   try{bulkAssert();await operation();}catch(error){bulkMessage(error.message);}finally{bulkBusy=false;for(const id of ['bulkSubmit','bulkDestination','bulkSourceLoadFields'])$(id).disabled=false;$('bulkSourceMode').disabled=!!$('bulkDestination').value;}
  }
  $('openFlowBulk').addEventListener('click',()=>{
   if(bulkBusy)return;bulkContext={id:current.id};$('bulkSourceMode').disabled=false;$('bulkIterationPaths').disabled=false;$('bulkIterationGroup').disabled=false;$('bulkIterationPaths').value='[]';$('bulkIterationGroup').value='1';$('bulkIterationSummary').textContent='';bulkPicker.reset();$('bulkSourceFieldChoices').replaceChildren();$('bulkSourceMode').value='manual';$('bulkSourceFields').hidden=true;$('bulkInput').disabled=false;bulkRequest=null;$('bulkInput').value='';$('bulkConfirm').checked=false;$('bulkRows').replaceChildren();bulkMessage('');bulkDialog.showModal();bulkOperation(bulkRefresh);
  });
  window.addEventListener('pagehide',()=>{bulkDialog.close();$('bulkInput').value='';bulkRequest=null;});
  window.addEventListener('storage',event=>{if(event.key==='more_api_token'||event.key===null){bulkDialog.close();$('bulkInput').value='';bulkRequest=null;}});
  $('bulkClose').addEventListener('click',()=>bulkDialog.close());
  bulkDialog.addEventListener('close',()=>{bulkPicker.reset();$('bulkSourceFieldChoices').replaceChildren();$('bulkInput').value='';$('bulkIterationSummary').textContent='';$('bulkConfirm').checked=false;bulkRequest=null;});
  const bulkSourceIdentity=()=>JSON.stringify([$('bulkSourceConnection').value,$('bulkSourceBase').value.trim(),$('bulkSourceTable').value.trim()]);
  const bulkPicker=window.MoreFlowDestinationPicker.mount($('bulkSourceDestinations'),{getSelection:()=>({kind:'airtable_create',credentialId:$('bulkSourceConnection').value,baseId:$('bulkSourceBase').value.trim()}),onPick:item=>{bulkAssert();$('bulkSourceBase').value=item.base_id;$('bulkSourceTable').value=item.table_id||'';$('bulkSourceFieldIds').value='';$('bulkSourceFieldChoices').replaceChildren();}});
  for(const id of ['bulkSourceConnection','bulkSourceBase','bulkSourceTable'])$(id).addEventListener('change',()=>{bulkPicker.reset();$('bulkSourceFieldChoices').replaceChildren();$('bulkSourceFieldIds').value='';if(id==='bulkSourceConnection'){$('bulkSourceBase').value='';$('bulkSourceTable').value='';}});
  $('bulkSourceLoadFields').addEventListener('click',()=>bulkOperation(async()=>{
   const identity=bulkSourceIdentity(),result=await api('/flow/airtable/fields',{method:'POST',body:JSON.stringify({credential_id:$('bulkSourceConnection').value,base_id:$('bulkSourceBase').value.trim(),table_id:$('bulkSourceTable').value.trim()})});bulkAssert();
   if(identity!==bulkSourceIdentity())throw Error('Source changed. Load field names again.');const selected=new Set($('bulkSourceFieldIds').value.split(',').map(id=>id.trim()));const choices=$('bulkSourceFieldChoices');choices.replaceChildren();
   for(const field of result.fields||[]){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=field.id;input.checked=selected.has(field.id);label.append(input,document.createTextNode(field.name));choices.append(label);
    input.addEventListener('change',()=>{const selected=[...choices.querySelectorAll('input:checked')].map(input=>input.value);if(selected.length>20){input.checked=false;bulkMessage('Choose at most 20 fields.');return;}$('bulkSourceFieldIds').value=selected.join(',');});
   }bulkMessage('Field names loaded. Only selected fields enter bulk items.');
  }));
  $('bulkDestination').addEventListener('change',()=>{const existing=!!$('bulkDestination').value;$('bulkSourceMode').disabled=existing;$('bulkIterationPaths').disabled=existing;$('bulkIterationGroup').disabled=existing;$('bulkIterationSummary').textContent=existing?'This bulk run keeps its original iteration settings.':'';if(existing){$('bulkSourceMode').value='manual';$('bulkSourceFields').hidden=true;$('bulkInput').disabled=false;}});
  $('bulkSourceMode').addEventListener('change',()=>bulkOperation(async()=>{
   const provider=$('bulkSourceMode').value==='airtable';$('bulkSourceFields').hidden=!provider;$('bulkInput').disabled=provider;
   if(!provider)return;const source=current.definition?.nodes?.find(node=>node.type==='trigger')?.config?.airtable_source||{};
   $('bulkSourceBase').value=source.base_id||'';$('bulkSourceTable').value=source.table_id||'';$('bulkSourceFieldIds').value=(source.field_ids||[]).join(',');
   const data=await api('/flow/credentials');bulkAssert();const chooser=$('bulkSourceConnection');chooser.replaceChildren(new Option('Choose connection',''));
   for(const connection of data.credentials||[])if(connection.hostname==='api.airtable.com')chooser.add(new Option(connection.name,connection.id));if(source.credential_id)chooser.value=source.credential_id;
  }));
  $('bulkIterationPreview').addEventListener('click',()=>{try{bulkAssert();if($('bulkDestination').value)throw Error('Iteration is fixed for an existing bulk run.');if($('bulkSourceMode').value!=='manual')throw Error('Use a representative pasted example to preview collection counts before an Airtable import.');const counts=window.MoreFlowIteration.preview(JSON.parse($('bulkInput').value||'[]'),{paths:JSON.parse($('bulkIterationPaths').value||'[]'),group_size:Number($('bulkIterationGroup').value)});$('bulkIterationSummary').textContent=counts.roots+' roots · '+counts.leaves+' leaves · '+counts.jobs+' jobs · '+counts.skipped+' empty collections. No actions sent.';}catch(error){$('bulkIterationSummary').textContent=error.message;}});
  $('bulkRefresh').addEventListener('click',()=>bulkOperation(bulkRefresh));
  $('bulkSubmit').addEventListener('click',()=>bulkOperation(async()=>{
   if(!$('bulkConfirm').checked)throw Error('Review and authorize the real actions first.');
   const destination=$('bulkDestination').value,provider=!destination&&$('bulkSourceMode').value==='airtable',items=provider?[]:JSON.parse($('bulkInput').value||'[]');
   if(!Array.isArray(items))throw Error('Enter a JSON array of objects.');
   if(!destination&&(hasUnpublishedChanges()||!editor.validateDefinition({cloud:true}).ready))throw Error('Publish changes and resolve workflow checks first.');
   const generation=editor.getEditGeneration();
   const ordered=value=>Array.isArray(value)?value.map(ordered):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,ordered(value[key])])):value;
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(ordered(current.definition))));bulkAssert();
   if(generation!==editor.getEditGeneration())throw Error('Workflow changed. Review the items again.');
   const fingerprint=Array.from(new Uint8Array(digest)).map(byte=>byte.toString(16).padStart(2,'0')).join('');
   const body={items,sealed:$('bulkSealed').checked,interval_ms:Number($('bulkInterval').value)*1000,definition_fingerprint:fingerprint};
   if(!destination){const iteration=window.MoreFlowIteration.config({paths:JSON.parse($('bulkIterationPaths').value||'[]'),group_size:Number($('bulkIterationGroup').value)});if(iteration.paths.length)body.iteration=iteration;}
   if(provider){body.source={provider:'airtable',credential_id:$('bulkSourceConnection').value,base_id:$('bulkSourceBase').value.trim(),table_id:$('bulkSourceTable').value.trim(),field_ids:$('bulkSourceFieldIds').value.split(',').map(id=>id.trim()).filter(Boolean)};body.sealed=false;}
   const signature=JSON.stringify([bulkContext.id,destination,body]);
   if(bulkRequest?.signature!==signature)bulkRequest={signature,key:crypto.randomUUID(),page:crypto.randomUUID()};
   body.request_key=bulkRequest.key;body.page_key=bulkRequest.page;
   const result=await api(bulkPath()+(destination?'/'+encodeURIComponent(destination)+'/pages':''),{method:'POST',body:JSON.stringify(body)});
   bulkAssert();$('bulkInput').value='';$('bulkConfirm').checked=false;bulkRequest=null;bulkMessage('Items accepted: '+result.id+'. Refresh to check progress.');await bulkRefresh();
  }));
  $('cloudRun').addEventListener('click', () => withBusy(async () => {
    if (!current) throw Error('Save a workflow to cloud first.');
    if (hasUnpublishedChanges()) throw Error('Save changes to cloud before starting a cloud run.');
    if (!editor.validateDefinition({cloud:true}).ready)
      throw Error('Resolve the workflow checks before running in cloud.');
    if(!editor.sampleInputReady())throw Error('Select the trigger and enter sample input before a real cloud test.');
    const input = JSON.parse(window.flowInput || '{}');
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('Trigger input must be a JSON object.');
    const effects = window.MoreFlowTestPlan.inspect(editor.getDefinition());
    if (effects.length) {
      const review = $('cloudTestReview'), list = $('cloudTestActions');
      list.replaceChildren();
      for (const effect of effects) {
        const item = document.createElement('li');
        item.textContent = effect.label + ' · ' + effect.action;
        list.appendChild(item);
      }
      const reviewingId = current.id, generation = editor.getEditGeneration();
      review.returnValue = 'cancel';
      const accepted = new Promise(resolve => review.addEventListener('close',
        () => resolve(review.returnValue === 'run'), {once:true}));
      review.showModal();
      if (!await accepted) { status('Cloud test cancelled. Nothing was queued.'); return; }
      window.moreFlowAccount.assertCurrent();
      if (!current || current.id !== reviewingId || generation !== editor.getEditGeneration() || hasUnpublishedChanges())
        throw Error('Workflow changed during review. Save it and review the test again.');
      if (!editor.validateDefinition({cloud:true}).ready)
        throw Error('Connection setup changed. Resolve workflow checks before testing.');
    }
    const result = await api('/flow/' + encodeURIComponent(current.id) + '/run',
      {method:'POST',body:JSON.stringify(input)});
    status('Cloud run queued: ' + result.job_id + '. Refresh to check completion.', 'good');
    await showRuns();
    await refreshHealth();
  }));
  $('openWebhookGuide').addEventListener('click',()=>{
    $('webhookGuideState').textContent=!current||current.trigger_kind!=='webhook'
      ?'Create and save a webhook automation before connecting a sender.'
      :hasUnpublishedChanges()?'The editor has unpublished changes. Save corrections before testing the webhook.'
      :current.enabled?'The published webhook automation is enabled. Tests may perform real actions.'
      :'The saved webhook automation is paused. Enable it when ready to receive events.';
    $('webhookGuideRuns').disabled=!current;
    try{$('webhookGuideSample').textContent=window.MoreFlowWebhookGuide.sample(window.flowInput||'{}');$('copyWebhookSample').disabled=false;}
    catch(error){$('webhookGuideSample').textContent=error.message;$('copyWebhookSample').disabled=true;}
    $('webhookGuide').showModal();
  });
  $('webhookGuideClose').addEventListener('click',()=>$('webhookGuide').close());
  $('webhookGuideRuns').addEventListener('click',()=>{$('webhookGuide').close();openOperationsDashboard();});
  $('copyWebhookSample').addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText($('webhookGuideSample').textContent);$('webhookGuideState').textContent='Synthetic example copied. No event was sent.';}
    catch(_){$('webhookGuideState').textContent='Could not copy. Select and copy the example text.';}
  });
  $('copyWebhook').addEventListener('click', async () => {
    if (!webhookUrl) return;
    try {
      await navigator.clipboard.writeText(webhookUrl);
      status('Webhook URL copied. Treat it like a password. It is shown only on creation.', 'good');
    } catch (_) {
      $('webhookUrl').type = 'text';
      $('webhookUrl').select();
      status('Copy the selected URL and keep it secret. It will not be shown again.');
    }
  });
  function jobTimestamp(value) {
    if (!value) return NaN;
    // Legacy jobs use "YYYY-MM-DD HH:mm:ss.sss" for UTC with no suffix.
    // Parsing these as browser-local time shifts durations by the UTC offset.
    if (typeof value === 'string' &&
        /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(value)) {
      return Date.parse(value.replace(' ', 'T') + 'Z');
    }
    return Date.parse(value);
  }
  function displayDate(value) {
    if (!value) return '—';
    const timestamp = jobTimestamp(value);
    return Number.isFinite(timestamp) ? new Date(timestamp).toLocaleString() : String(value);
  }
  function durationMs(run) {
    if (!run.finished_at || !run.created_at) return null;
    const ms = jobTimestamp(run.finished_at) - jobTimestamp(run.created_at);
    return Number.isFinite(ms) && ms >= 0 ? ms : null;
  }
  function formatDuration(ms) {
    if (ms == null) return '—';
    return ms < 1000 ? ms + ' ms' : (ms / 1000).toFixed(ms >= 10000 ? 0 : 1) + ' s';
  }
  function node(tag, className, content) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (content != null) el.textContent = String(content);
    return el;
  }
  /**
   * Render only server-authored alert categories. Never insert untrusted error
   * messages as HTML or show raw workflow payloads in monitoring.
   */
  function renderAlerts(data) {
    const container=$('operationsAlerts');
    container.replaceChildren();
    if (!data?.alerts?.length) {
      container.appendChild(node('p','operations-alert-empty','No active operational alerts.'));
      return;
    }
    for (const alert of data.alerts) {
      const item=node('div','operations-alert '+(alert.severity==='critical'?'critical':'warning'));
      item.appendChild(node('strong','',alert.title));
      item.appendChild(node('span','',alert.detail));
      container.appendChild(item);
    }
  }
  async function refreshAlerts(id, requestId) {
    try {
      const data=await api('/flow/'+encodeURIComponent(id)+'/alerts');
      if (requestId===metricsRequestId && current?.id===id) renderAlerts(data);
    } catch (_) {
      if (requestId===metricsRequestId && current?.id===id)
        $('operationsAlerts').replaceChildren(
          node('p','operations-alert-empty','Alerts unavailable. Check the backend and refresh.'));
    }
  }
  /**
   * Notifications are optional and disabled until the user explicitly enables
   * them. Keep incident history separate from transient alert evaluations.
   */
  async function refreshAlertHistory(id,requestId) {
    try {
      const [prefs,history]=await Promise.all([
        api('/flow/'+encodeURIComponent(id)+'/alert-preferences'),
        api('/flow/'+encodeURIComponent(id)+'/alert-history')
      ]);
      if(requestId!==metricsRequestId || current?.id!==id)return;
      const checkbox=$('operationsEmailEnabled');
      checkbox.disabled=!prefs.email_available;
      checkbox.checked=prefs.email_enabled===true;
      $('operationsEmailStatus').textContent=prefs.email_available
        ? 'Optional email delivery via configured SMTP.'
        : 'Email unavailable until SMTP is configured.';
      const container=$('operationsAlertHistory');
      container.replaceChildren();
      if(!history.events?.length){
        container.textContent='No incidents recorded yet.';
        return;
      }
      for(const alert of history.events){
        const row=node('div','operations-history-item');
        row.appendChild(node('time','',displayDate(alert.created_at)));
        row.appendChild(node('strong','',alert.title));
        row.appendChild(node('small','',alert.active?'Active':'Resolved'));
        container.appendChild(row);
      }
    }catch(error){
      if(requestId!==metricsRequestId || current?.id!==id)return;
      $('operationsEmailEnabled').disabled=true;
      $('operationsEmailStatus').textContent='Preferences unavailable.';
      $('operationsAlertHistory').textContent='Alert history unavailable: '+error.message;
    }
  }
  $('operationsEmailEnabled').addEventListener('change', async () => {
    if(!current)return;
    const checkbox=$('operationsEmailEnabled'),id=current.id;
    const desired=checkbox.checked;
    checkbox.disabled=true;
    try{
      const result=await api('/flow/'+encodeURIComponent(id)+'/alert-preferences',{
        method:'PUT',body:JSON.stringify({email_enabled:desired})
      });
      if(current?.id!==id)return;
      checkbox.checked=result.email_enabled===true;
      checkbox.disabled=!result.email_available;
      $('operationsEmailStatus').textContent=checkbox.checked
        ? 'Email alerts enabled for new incidents.'
        : 'Email alerts disabled.';
    }catch(error){
      if(current?.id!==id)return;
      checkbox.checked=!desired;
      checkbox.disabled=false;
      $('operationsEmailStatus').textContent='Could not save: '+error.message;
    }
  });
  /** Display server aggregates; execution histories remain independently paged. */
  function clearOperations(message = 'Select an automation') {
    for (const id of ['operationsTotal','operationsSuccess','operationsElapsed','operationsPressure']) {
      $(id).textContent = '—';
    }
    $('operationsTrend').replaceChildren();
    $('operationsTrend').setAttribute('aria-label','No execution trend loaded');
    $('operationsFailures').textContent = 'No execution data yet.';
    $('operationsAlerts').replaceChildren(node('p','operations-alert-empty',message));
    $('operationsEmailEnabled').checked=false;
    $('operationsEmailEnabled').disabled=true;
    $('operationsEmailStatus').textContent='Email alerts are off by default.';
    $('operationsAlertHistory').textContent='Select an automation to see history.';
    $('operationsStatus').textContent = message;
  }

  function renderOperations(data) {
    $('operationsTotal').textContent = String(data.total);
    $('operationsSuccess').textContent = data.success_rate == null
      ? '—' : data.success_rate.toFixed(1) + '%';
    $('operationsElapsed').textContent = formatDuration(data.avg_elapsed_ms);
    $('operationsPressure').textContent = data.queued + ' / ' + data.running;

    const chart = $('operationsTrend');
    chart.replaceChildren();
    const byDay = new Map((data.daily || []).map(item => [item.day,item]));
    const today = new Date();
    const utcToday = Date.UTC(today.getUTCFullYear(),today.getUTCMonth(),today.getUTCDate());
    const days = [];
    for (let i = data.period_days - 1; i >= 0; i--) {
      const day = new Date(utcToday - i*86400000).toISOString().slice(0,10);
      days.push(byDay.get(day) || {day,total:0,succeeded:0,failed:0});
    }
    const peak = Math.max(1,...days.map(d=>d.total));
    for (const d of days) {
      const bar = node('div','operations-day');
      bar.tabIndex = 0;
      const other=Math.max(0,d.total-d.succeeded-d.failed);
      const details = d.day + ': ' + d.total + ' total, ' +
        d.succeeded + ' succeeded, ' + d.failed + ' failed, ' + other + ' other';
      bar.title=details;
      bar.setAttribute('aria-label',details);
      for (const [name,count] of [['other',other],['failed',d.failed],['success',d.succeeded]]) {
        if (!count) continue;
        const segment=node('span',name);
        segment.style.height = (100 * count / peak) + '%';
        bar.appendChild(segment);
      }
      chart.appendChild(bar);
    }
    chart.setAttribute('aria-label','Daily execution trend across '+data.period_days+' days');
    const failureList = $('operationsFailures');
    failureList.replaceChildren();
    if (!(data.failure_categories || []).length) {
      failureList.textContent='No failures in this period.';
    } else {
      for (const item of data.failure_categories) {
        const row=node('div','operations-failure');
        row.appendChild(node('span','',item.category));
        row.appendChild(node('strong','',item.count));
        failureList.appendChild(row);
      }
    }
    $('operationsStatus').textContent = 'Updated '+new Date().toLocaleTimeString();
  }

  async function refreshOperations() {
    if (!current) { clearOperations(); return; }
    const id=current.id;
    const requestId=++metricsRequestId;
    $('operationsStatus').textContent='Loading metrics…';
    try {
      const days=Number($('operationsPeriod').value);
      // Refresh alerts independently: a metrics error must not hide warnings.
      const [data]=await Promise.all([
        api('/flow/'+encodeURIComponent(id)+'/metrics?days='+days),
        refreshAlerts(id,requestId),
        refreshAlertHistory(id,requestId)
      ]);
      if (requestId !== metricsRequestId || current?.id !== id) return;
      renderOperations(data);
    } catch (error) {
      if (requestId !== metricsRequestId || current?.id !== id) return;
      for (const id of ['operationsTotal','operationsSuccess','operationsElapsed','operationsPressure'])
        $(id).textContent='—';
      $('operationsTrend').replaceChildren();
      $('operationsFailures').textContent='Metrics unavailable.';
      $('operationsStatus').textContent='Metrics unavailable: '+error.message;
    }
  }
  $('operationsPeriod').addEventListener('change',refreshOperations);
  function showDetails(run) {
    selectedRunId = run.id;
    const target = $('historyDetail');
    target.replaceChildren();
    target.appendChild(node('h3', '', 'Execution details'));
    const details = document.createElement('dl');
    for (const [label, value] of [
      ['Status', run.status], ['Run ID', run.id],
      ...(run.retry_of ? [['Retried from', run.retry_of]] : []),
      ['Started / queued', displayDate(run.created_at)],
      ['Finished', displayDate(run.finished_at)],
      ['Elapsed', formatDuration(durationMs(run))]
    ]) {
      details.appendChild(node('dt', '', label));
      details.appendChild(node('dd', '', value));
    }
    target.appendChild(details);
    // Show the inverse relationship only when the retry appears in this
    // owner's current automation history. Never create cross-account links.
    const followup=cachedRuns.find(item=>item.retry_of===run.id);
    if (followup) {
      const lineage=node('p','trace-note',
        'Retried as '+followup.id+' · '+followup.status);
      target.appendChild(lineage);
    }
    if (run.status === 'failed') {
      const recovery = window.MoreFlowRecovery.inspect(run);
      target.appendChild(node('h4', '', 'How to recover'));
      target.appendChild(node('p', '', recovery.advice));
      target.appendChild(node('p', 'trace-note', recovery.risk));
      if (recovery.nodeId) {
        const inspect = node('button', '', 'Inspect failed step');
        inspect.type = 'button';
        inspect.style.cssText = 'border:0;background:none;padding:8px 0;text-align:left';
        inspect.addEventListener('click', () => {
          if (!editor.getDefinition().nodes.some(step => step.id === recovery.nodeId)) {
            status('This step is absent from the current workflow. Review the historical trace below.');
            return;
          }
          editor.showCloudTrace(run.result.events, recovery.nodeId);
          $('runHistoryDialog').close();
        });
        target.appendChild(inspect);
      }
      const recoveryPanel=node('section','checkpoint-recovery'),recoveryLoad=node('button','btn','Checkpoint recovery');
      recoveryLoad.type='button';recoveryLoad.dataset.runRecovery=run.id;
      const recoveryBody=node('div');recoveryPanel.append(recoveryLoad,recoveryBody);target.append(recoveryPanel);
      recoveryLoad.addEventListener('click',async()=>{
       const workflowId=current?.id;if(!workflowId)return;recoveryLoad.disabled=true;
       const valid=()=>{window.moreFlowAccount.assertCurrent();if(!$('runHistoryDialog').open||current?.id!==workflowId||selectedRunId!==run.id||!recoveryPanel.isConnected)throw Error('Execution selection changed. Reopen its recovery details.');};
       try{
        const data=await api('/flow/'+encodeURIComponent(workflowId)+'/runs/'+encodeURIComponent(run.id)+'/recovery');valid();recoveryBody.replaceChildren();
        if(!data.available){recoveryBody.textContent=data.reason||'No durable checkpoint is available. Review the legacy retry guidance.';return;}
        retry.disabled=true;recoveryBody.append(node('p','', 'Saved version '+String(data.fingerprint).slice(0,8)+' · '+data.phase+' · Next step '+(data.node_id||'complete')));
        recoveryBody.append(node('p','',data.phase==='in_flight'?'The request may already have reached the provider. Check its outcome before retrying or recording completion.':'Recovery uses the original saved version and skips completed actions. It does not apply current editor changes.'));
        const receipts=node('ol');for(const receipt of data.receipts||[])receipts.append(node('li','',receipt.node_id+' · '+receipt.node_type+' · '+receipt.state));recoveryBody.append(receipts);if(data.decisions?.length){const history=node('ul');for(const decision of data.decisions)history.append(node('li','',(decision.node_id||'Run')+' · '+decision.action+' · '+new Date(decision.created_at).toLocaleString()));recoveryBody.append(history);}
        const choices=node('select');choices.dataset.recoveryAction='';const names={resume:'Resume from saved boundary',finalize:'Finalize completed run',retry_uncertain:'Retry uncertain action (may duplicate effects)',confirm_completed:'Record confirmed completion and continue',cancel:'Cancel remaining work'};
        for(const action of data.actions||[]){const option=document.createElement('option');option.value=action;option.textContent=names[action]||action;choices.append(option);}
        if(!choices.options.length){recoveryBody.append(node('p','','No recovery decision is available in the current execution state.'));return;}
        const confirmLabel=node('label'),check=document.createElement('input');check.type='checkbox';check.dataset.recoveryConfirm='';confirmLabel.append(check,document.createTextNode(' I checked the provider and explicitly accept this uncertain-outcome decision.'));
        const outputLabel=node('label','','Normalized result JSON for the confirmed action'),output=document.createElement('textarea');output.rows=5;output.maxLength=16384;output.dataset.recoveryOutput='';
        const message=node('p');message.setAttribute('role','status');message.dataset.recoveryMessage='';const apply=node('button','btn primary','Apply recovery decision');apply.type='button';apply.dataset.recoveryApply='';
        let request=null;
        const update=()=>{const uncertain=['retry_uncertain','confirm_completed'].includes(choices.value);confirmLabel.hidden=!uncertain;outputLabel.hidden=output.hidden=choices.value!=='confirm_completed';check.checked=false;output.value='';message.textContent='';};choices.addEventListener('change',update);update();
        apply.addEventListener('click',async()=>{
         apply.disabled=true;try{
          valid();const uncertain=['retry_uncertain','confirm_completed'].includes(choices.value);if(uncertain&&!check.checked)throw Error('Check the provider and confirm the uncertain outcome first.');
          let confirmedOutput;if(choices.value==='confirm_completed')try{confirmedOutput=JSON.parse(output.value||'null');}catch{throw Error('Enter valid JSON for the confirmed action output.');}
          const body={action:choices.value,expected_version:data.version,...(uncertain?{confirm_uncertain:true}:{}),...(choices.value==='confirm_completed'?{output:confirmedOutput}:{})};
          const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(body)));valid();const signature=Array.from(new Uint8Array(digest)).map(byte=>byte.toString(16).padStart(2,'0')).join('');if(request?.signature!==signature)request={signature,id:crypto.randomUUID()};body.request_id=request.id;
          if(body.action==='cancel'&&!window.confirm('Cancel remaining work? Completed external effects will be preserved.'))return;
          const result=await api('/flow/'+encodeURIComponent(workflowId)+'/runs/'+encodeURIComponent(run.id)+'/recovery',{method:'POST',body:JSON.stringify(body)});valid();output.value='';check.checked=false;request=null;message.textContent=result.duplicate?'This recovery decision was already recorded.':'Recovery decision recorded. Refresh run history to check progress.';apply.hidden=true;
         }catch(error){if(recoveryPanel.isConnected)message.textContent=error.message;}finally{apply.disabled=false;}
        });
        recoveryBody.append(choices,confirmLabel,outputLabel,output,apply,message);
       }catch(error){if(recoveryPanel.isConnected)recoveryBody.textContent=error.message;}finally{recoveryLoad.disabled=false;}
      });
      const actions = node('div', 'history-retry-actions');
      const retry = node('button', 'btn primary', 'Retry failed run');
      retry.type = 'button';
      retry.addEventListener('click', async () => {
        if (!current || retry.disabled) return;
        if (hasUnpublishedChanges()) {
          status('Save your corrections to cloud before retrying. The retry uses the saved workflow.', 'error');
          return;
        }
        if (!editor.validateDefinition({cloud:true}).ready) {
          status('Resolve workflow checks before retrying.', 'error');
          return;
        }
        const selectedAutomation = current.id;
        if (!confirm('Retry this failed run using its original input and the CURRENT saved workflow? External actions may repeat. Continue?')) return;
        retry.disabled = true;
        try {
          const response = await api('/flow/' + encodeURIComponent(selectedAutomation) +
            '/runs/' + encodeURIComponent(run.id) + '/retry', {method:'POST'});
          status('Retry queued: ' + response.job_id + '. Refresh history for its outcome.', 'good');
          if (current && current.id === selectedAutomation) await showRuns();
        } catch (error) {
          status('Retry failed: ' + error.message, 'error');
          retry.disabled = false;
        }
      });
      actions.appendChild(retry);
      actions.appendChild(node('p', 'trace-note',
        'Retries are available for a limited period (normally 7 days after failure). The server checks expiry before queuing. Retries use the original input and the latest saved workflow definition. External side effects may happen again.'));
      target.appendChild(actions);
    }
    if (run.error) {
      target.appendChild(node('h4', 'error-text', 'Execution error'));
      target.appendChild(node('pre', 'error-text', run.error));
    }
    if (run.result && typeof run.result === 'object') {
      const result = run.result;
      if (Array.isArray(result.events) && result.events.length) {
        target.appendChild(node('h4', '', 'Step-by-step execution'));
        const note = node('p','trace-note',
          'Select a step to highlight it on the current canvas. The workflow may have changed since this execution.');
        target.appendChild(note);
        const list = node('div','debugger-steps');
        // Never inject log text as HTML. A failed run may include untrusted
        // provider error strings, which are displayed only as plain text.
        result.events.forEach((event, index) => {
          const item = node('button','debugger-step');
          item.type = 'button';
          const stepLabel = (index + 1) + '. ' + String(event.nodeId || 'Unknown node') +
            ' · ' + String(event.status || 'unknown') +
            (event.branch ? ' (' + event.branch + ')' : '') +
            (event.status === 'error' ? ' · Step failed' : '');
          item.textContent = stepLabel;
          item.addEventListener('click', () => {
            window.moreFlowEditor?.showCloudTrace(result.events, event.nodeId);
            list.querySelectorAll('.debugger-step').forEach(button =>
              button.setAttribute('aria-selected', String(button === item)));
          });
          list.appendChild(item);
        });
        target.appendChild(list);
        window.moreFlowEditor?.showCloudTrace(result.events);
      }
      // Only field shapes from the new server summary are displayed. Earlier
      // run records may contain legacy raw data/logs; never render those here.
      if (Array.isArray(result.fields) && result.fields.length) {
        target.appendChild(node('h4', '', 'Output fields (values hidden)'));
        const keys = result.fields.filter(item=>item && typeof item.field==='string')
          .map(item=>item.field+' · '+(item.type||'unknown')).join('\n');
        target.appendChild(node('pre', '', keys));
      }
      target.appendChild(node('p','trace-note',
        'Only field names, types and step status are shown. Private values are hidden.'));
    } else if (!run.error) {
      target.appendChild(node('p', 'muted', 'No execution output available for this run yet.'));
    }
  }
  function renderHistory() {
    $('historyWorkflowName').textContent = current ? current.name : 'Select a saved automation';
    $('historyTotal').textContent = String(cachedRuns.length);
    $('historySuccess').textContent = String(cachedRuns.filter(r => r.status === 'succeeded').length);
    $('historyFailed').textContent = String(cachedRuns.filter(r => r.status === 'failed').length);
    const times = cachedRuns.map(durationMs).filter(ms => ms !== null);
    $('historyDuration').textContent = times.length ?
      formatDuration(Math.round(times.reduce((a,b) => a+b,0) / times.length)) : '—';
    const filter = $('historyStatusFilter').value;
    const rows = cachedRuns.filter(r => filter === 'all' || r.status === filter);
    $('historyCount').textContent = rows.length + ' shown';
    const container = $('historyRunRows');
    container.replaceChildren();
    if (!rows.length) container.appendChild(node('p','muted','No runs match the selected status.'));
    for (const run of rows) {
      const button = node('button','history-run-row');
      button.type='button';
      button.setAttribute('aria-selected', String(run.id === selectedRunId));
      const details=node('div');
      details.appendChild(node('div','run-date',displayDate(run.created_at)));
      details.appendChild(node('div','run-id',run.id.slice(0,12)));
      details.appendChild(node('div','run-time',formatDuration(durationMs(run))));
      if (run.retry_of) details.appendChild(node('div','run-id','Retry of '+run.retry_of.slice(0,12)));
      button.appendChild(details);
      const badge=node('span','run-status-pill '+run.status,run.status);
      button.appendChild(badge);
      button.addEventListener('click',()=>{showDetails(run);renderHistory();});
      container.appendChild(button);
    }
    const selected = rows.find(r => r.id === selectedRunId);
    if (!selected && rows.length) showDetails(rows[0]);
    if (!rows.length) $('historyDetail').replaceChildren(node('p','muted','No execution selected.'));
  }
  $('historyStatusFilter').addEventListener('change',renderHistory);
  async function openOperationsDashboard() {
    if (!current) return;
    if (!$('runHistoryDialog').open) $('runHistoryDialog').showModal();
    renderHistory();
    await Promise.all([
      showRuns().catch(error => status(error.message,'error')),
      refreshOperations()
    ]);
  }
  $('openRunHistory').addEventListener('click',openOperationsDashboard);
  $('openOperations').addEventListener('click',openOperationsDashboard);
  $('historyClose').addEventListener('click',()=> $('runHistoryDialog').close());
  $('runHistoryDialog').addEventListener('close',()=>{for(const field of $('historyDetail').querySelectorAll('[data-recovery-output]'))field.value='';for(const field of $('historyDetail').querySelectorAll('[data-recovery-confirm]'))field.checked=false;for(const field of $('historyDetail').querySelectorAll('[data-recovery-message]'))field.textContent='';});
  $('historyRefresh').addEventListener('click',async()=>{
    if (!current) return;
    $('historyRefresh').disabled=true;
    try {
      await Promise.all([
        showRuns().catch(error => status(error.message,'error')),
        refreshOperations()
      ]);
    } finally { $('historyRefresh').disabled=false; }
  });
  async function showRuns() {
    if (!current) return;
    const activeId = current.id;
    const data = await api('/flow/' + encodeURIComponent(activeId) + '/runs');
    if (!current || current.id !== activeId) return;
    cachedRuns = Array.isArray(data.runs) ? data.runs : [];
    const list = $('cloudRuns');
    list.replaceChildren();
    if (!cachedRuns.length) list.textContent = 'No cloud runs yet.';
    else for (const run of cachedRuns.slice(0,5)) {
      const item = document.createElement('div');
      item.textContent = displayDate(run.created_at) + ' · ' + run.status;
      item.title = 'Click View all for execution details';
      list.appendChild(item);
    }
    if ($('runHistoryDialog').open) renderHistory();
  }
  // Reopen the last selected cloud automation on reload. If its canvas has
  // uncommitted local edits, keep the backed-up draft instead of overwriting
  // it with the older cloud definition.
  const selectedOnReload=remembered(selectionKey);
  let restoredSettings=null;
  try{restoredSettings=window.MoreFlowDraftSettings.restore(localStorage.getItem(settingsKey),selectedOnReload);}catch(_){}
  if(restoredSettings&&editor.hasLocalDraft()){
    $('triggerMode').value=restoredSettings.trigger_kind;
    loadSchedule(restoredSettings);
    render();
  }
  refresh(selectedOnReload,{preserveTriggerSettings:!!restoredSettings&&editor.hasLocalDraft()}).then(async automations => {
    const last=automations.find(item=>item.id===selectedOnReload);
    if (last) {
      if (editor.hasLocalDraft() && hasUnpublishedChanges()) {
        remember(unsavedKey,'1');
        status('Recovered unsaved local edits for '+last.name+'. Save to cloud when ready.');
        await showRuns();await refreshHealth();await refreshForkHistory();
      } else {
        await load(last);
      }
    } else {
      // An inaccessible or deleted automation must not replace the local draft.
      remember(selectionKey,'');remember(unsavedKey,'');
      status('Cloud connected. Choose a workflow or save this draft.');
    }
  }).catch(error => status(error.message, 'error'));
})().catch(error => {
  const target=document.getElementById('cloudStatus');
  if(target)target.textContent=error.message;
});
