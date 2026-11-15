/* MORE Flow execution core — dependency-free, browser and Node compatible. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.MoreFlowEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const TYPES = ['trigger', 'set', 'condition', 'log', 'http', 'slack_message', 'github_issue', 'airtable_create', 'notion_page', 'approval', 'wait'];
  const MAX_NODES = 150;
  const MAX_STEPS = 300;
  function assert(v, m) { if (!v) throw new Error(m); }
  function own(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }
  function pauses(){return typeof module==='object'&&module.exports?require('./flow-pause-config'):globalThis.MoreFlowPauseConfig;}
  function mappings(){return typeof module==='object'&&module.exports?require('./flow-mappings'):globalThis.MoreFlowMappings;}
  function validate(flow, options = {}) {
    assert(flow && typeof flow === 'object', 'Workflow must be an object');
    assert(Array.isArray(flow.nodes) && Array.isArray(flow.edges), 'Workflow needs nodes and edges');
    assert(flow.nodes.length > 0 && flow.nodes.length <= MAX_NODES, 'Workflow must contain 1–150 nodes');
    const ids = new Set();
    for (const n of flow.nodes) {
      assert(n && typeof n.id === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(n.id), 'Invalid node id');
      assert(!ids.has(n.id), 'Duplicate node id: ' + n.id);
      assert(TYPES.includes(n.type), 'Unknown node type: ' + n.type);
      if(['approval','wait'].includes(n.type)){assert(pauses(),'Pause support is unavailable');pauses().config(n);}
      ids.add(n.id);
    }
    if(flow.nodes.some(n=>['approval','wait'].includes(n.type)))assert(new TextEncoder().encode(JSON.stringify(flow)).byteLength<=262144,'Workflows with durable pauses must fit within 256 KB');
    const starts = flow.nodes.filter(n => n.type === 'trigger');
    assert(starts.length === 1, 'Workflow must contain exactly one trigger');
    const adjacency = new Map(flow.nodes.map(n => [n.id, []]));
    const incoming = new Map(flow.nodes.map(n => [n.id, 0]));
    for (const e of flow.edges) {
      assert(e && ids.has(e.from) && ids.has(e.to), 'Connection references a missing node');
      assert(e.from !== e.to, 'A node cannot connect to itself');
      const from = flow.nodes.find(n => n.id === e.from);
      assert(e.branch === undefined || e.branch === 'true' || e.branch === 'false', 'Unknown connection branch');
      assert(from.type === 'condition' || e.branch === undefined, 'Only conditions have branch connections');
      assert(!adjacency.get(e.from).some(p => p.to === e.to && p.branch === e.branch), 'Duplicate connection');
      adjacency.get(e.from).push({ to: e.to, branch: e.branch });
      incoming.set(e.to, incoming.get(e.to) + 1);
    }
    assert(incoming.get(starts[0].id) === 0, 'Trigger cannot have an incoming connection');
    for (const n of flow.nodes) {
      const out = adjacency.get(n.id);
      if (n.type !== 'condition') assert(out.length <= 1, 'Non-condition node has multiple outputs: ' + n.id);
      else {
        assert(out.every(e => e.branch === 'true' || e.branch === 'false'), 'Condition outputs require true/false branches');
        assert(new Set(out.map(e => e.branch)).size === out.length, 'Condition cannot repeat a branch');
      }
      if (n.type !== 'trigger') assert(incoming.get(n.id) <= 1, 'Node cannot have multiple incoming connections');
    }
    const seen = new Set(), stack = new Set();
    function walk(id) {
      assert(!stack.has(id), 'Workflow contains a cycle');
      if (seen.has(id)) return;
      stack.add(id);
      for (const e of adjacency.get(id)) walk(e.to);
      stack.delete(id); seen.add(id);
    }
    walk(starts[0].id);
    if (!options.allowDisconnected) assert(seen.size === flow.nodes.length, 'Workflow has disconnected nodes');
    // Also validate disconnected draft components. A hidden cycle must not
    // survive in a draft just because it is not yet linked to the trigger.
    for (const n of flow.nodes) if (!seen.has(n.id)) walk(n.id);
    if(flow.nodes.some(node=>node.config?.field_mappings!==undefined)){
      assert(mappings(),'Field mapping support is unavailable');mappings().validate(flow);
    }
    return { start: starts[0], adjacency };
  }
  function lookup(data, path) {
    if (!/^[a-zA-Z_][\w]*(\.[a-zA-Z_]\w*)*$/.test(String(path))) return undefined;
    return String(path).split('.').reduce((v, key) =>
      v !== null && typeof v === 'object' && own(v, key) ? v[key] : undefined, data);
  }
  function interpolate(str, data) {
    return String(str == null ? '' : str).replace(/\{\{\s*([a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*)*)\s*\}\}/g,
      (_, path) => { const v = lookup(data, path); return v === undefined || v === null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); });
  }
  function evaluate(node, data, mappedInput, render=interpolate) {
    const left = mappedInput ? mappedInput.value : lookup(data, node.config?.field || '');
    const op = node.config?.operator || 'equals';
    const right = render(node.config?.value ?? '', data);
    if (op === 'exists') return left !== undefined && left !== null && left !== '';
    if (op === 'not_exists') return left === undefined || left === null || left === '';
    if (op === 'contains') return String(left ?? '').includes(right);
    if (op === 'greater') return Number(left) > Number(right) && String(left ?? '').trim() !== '' && right.trim() !== '';
    if (op === 'less') return Number(left) < Number(right) && String(left ?? '').trim() !== '' && right.trim() !== '';
    if (op === 'not_equals') return String(left ?? '') !== right;
    if (op === 'equals') return String(left ?? '') === right;
    throw new Error('Unsupported condition operator: ' + op);
  }
  async function run(flow, input = {}, options = {}) {
    const { start, adjacency } = validate(flow);
    assert(input && typeof input === 'object' && !Array.isArray(input), 'Trigger input must be a JSON object');
    // Bound retained state independently of the server's shared JSON parser.
    const bytes = value => new TextEncoder().encode(JSON.stringify(value)).byteLength;
    const stateLimit = 1024 * 1024, traceLimit = 2 * 1024 * 1024;
    assert(bytes(input) <= stateLimit, 'Workflow input exceeds 1 MB');
    const continuation=options.continuation;
    if(continuation){assert(continuation&&typeof continuation==='object'&&Number.isInteger(continuation.steps)&&continuation.steps>=0&&continuation.steps<=MAX_STEPS,'Invalid continuation');assert(continuation.current===null||flow.nodes.some(node=>node.id===continuation.current),'Invalid continuation step');assert(continuation.data&&typeof continuation.data==='object'&&!Array.isArray(continuation.data)&&bytes(continuation.data)<=stateLimit,'Invalid continuation state');}
    const data = JSON.parse(JSON.stringify(continuation?continuation.data:input));
    const hasMappings=flow.nodes.some(node=>node.config?.field_mappings?.length);
    const mappedSources=new Set(hasMappings?flow.nodes.flatMap(node=>(node.config?.field_mappings||[]).map(rule=>rule.source.node_id)):[]);
    const stepOutputs=new Map(continuation?continuation.outputs:mappedSources.has(start.id)?[[start.id,JSON.parse(JSON.stringify(input))]]:[]);
    let mappedOutputBytes=continuation?Array.from(stepOutputs.values()).reduce((sum,value)=>sum+bytes(value),0):stepOutputs.size?bytes(input):0;
    assert(mappedOutputBytes<=2*1024*1024,'Mapping source outputs exceed 2 MB');
    const dryRun=options.dryRun===true;
    // Simulation is enforced in the execution engine, not by callers:
    // connector callbacks are never invoked, even when supplied.
    const simulatedActions=[];
    const actionNames={http:'HTTP request',slack_message:'Slack message',
      github_issue:'GitHub issue',airtable_create:'Airtable record',notion_page:'Notion page'};
    // Engine-level enforcement also protects callers that do not use the
    // Testing Lab form parser. Mock content must never become executable state.
    function copyMock(value){
      assert(value&&typeof value==='object'&&!Array.isArray(value),
        'Mock response must be a JSON object');
      assert(bytes(value)<=16*1024,'Mock response exceeds 16 KB');
      const copy=JSON.parse(JSON.stringify(value));
      const queue=[[copy,0]];
      while(queue.length){
        const [item,depth]=queue.pop();
        assert(depth<=32,'Mock response nesting exceeds the safe limit');
        if(!item||typeof item!=='object')continue;
        for(const [key,next] of Object.entries(item)){
          assert(!['__proto__','constructor','prototype'].includes(key),
            'Mock response includes an unsafe field name');
          queue.push([next,depth+1]);
        }
      }
      return copy;
    }
    let traceBytes = 0, logBytes = 0;
    function validateFields() {
      for (const n of flow.nodes) {
        const defaults = {http:'http_result', slack_message:'slack_result',
          github_issue:'github_issue', airtable_create:'airtable_record', notion_page:'notion_page'};
        if (n.type !== 'set' && !defaults[n.type]) continue;
        const key = String(n.type === 'set' ? n.config?.key || '' : n.config?.output || defaults[n.type]).trim();
        assert(/^[a-zA-Z_]\w*$/.test(key) && !['__proto__','prototype','constructor'].includes(key),
          'Invalid ' + n.type + ' output field');
      }
    }
    const events = continuation?JSON.parse(JSON.stringify(continuation.events)):[], logs = continuation?JSON.parse(JSON.stringify(continuation.logs)):[];
    assert(Array.isArray(events)&&events.length<=MAX_STEPS&&Array.isArray(logs)&&bytes(logs)<=70000,'Invalid continuation trace');
    logBytes=logs.reduce((sum,value)=>sum+bytes(value),0);
    const onEvent = typeof options.onEvent === 'function' ? options.onEvent : () => {};
    // This is a cooperative deadline checked between actions. Each outbound
    // connector must also enforce its own network timeout; a promise cannot be
    // safely cancelled just by abandoning it with Promise.race.
    const maxDurationMs = Number.isFinite(options.maxDurationMs)
      ? Math.max(1, Math.min(options.maxDurationMs, 120000)) : 120000;
    const startedAt = Date.now();
    function checkDeadline() {
      if (Date.now() - startedAt > maxDurationMs)
        throw new Error('Workflow execution exceeded maximum duration of ' + maxDurationMs + ' ms');
    }
    let current = continuation?continuation.current:start.id;
    for (let steps = continuation?continuation.steps:0; current != null; steps++) {
      if (steps >= MAX_STEPS) throw new Error('Workflow exceeded execution step limit');
      let node = flow.nodes.find(n => n.id === current);
      const event = { nodeId: node.id, type: node.type, status: 'running', at: new Date().toISOString() };
      onEvent(event);
      try {
        let usedMock=false;
        checkDeadline();
        // Preflight every static output field before the first external effect.
        if (steps === 0) validateFields();
        const mapped=hasMappings?mappings().apply(node,{data,outputs:stepOutputs},interpolate):{node,interpolate,mapped:new Set()};
        node=mapped.node;
        const render=mapped.interpolate;
        const boundaryState=(next,stepCount,eventList)=>JSON.parse(JSON.stringify({current:next,steps:stepCount,data,outputs:[...stepOutputs],events:eventList.map(({nodeId,type,status,branch,at})=>({nodeId,type,status,...(branch?{branch}:{}),...(at?{at}:{})})),logs}));
        if(!dryRun&&typeof options.checkpoint==='function')await options.checkpoint('before',node,boundaryState(current,steps,events));
        // Fail closed when a future provider action is introduced without a
        // corresponding explicit dry-run interception path.
        if(dryRun&&!['trigger','set','condition','log','approval','wait'].includes(node.type)&&
           !actionNames[node.type])
          throw Error('This action cannot yet be simulated safely');
        if(['approval','wait'].includes(node.type)&&!dryRun){
          assert(typeof options.suspend==='function','Approvals and waits require cloud execution or safe simulation');
          const next=adjacency.get(current)[0]?.to??null;
          const metadata=events.map(({nodeId,type,status,branch,at})=>({nodeId,type,status,...(branch?{branch}:{}),...(at?{at}:{})}));
          const saved={current:next,steps:steps+1,data,outputs:[...stepOutputs],events:[...metadata,{...event,status:'success'}],logs};
          await options.suspend(node,JSON.parse(JSON.stringify(saved)));
          const waiting={...event,status:'running'};events.push(waiting);onEvent(waiting);
          return {status:'waiting',events,logs:[],data:{}};
        }
        if (node.type === 'set') {
          const key = String(node.config?.key || '').trim();
          assert(/^[a-zA-Z_]\w*$/.test(key) && !['__proto__', 'prototype', 'constructor'].includes(key), 'Set action needs a safe field name');
          data[key] = mapped.mapped.has('value') ? node.config.value : render(node.config?.value || '', data);
        } else if (node.type === 'log') {
          const message = render(node.config?.message || '', data);
          logBytes += bytes(message);
          assert(logBytes <= 65536, 'Workflow logs exceed 64 KB');
          logs.push(message);
        } else if (node.type === 'http' && !dryRun) {
          assert(typeof options.httpAction === 'function', 'HTTP actions require cloud execution');
          const key = String(node.config?.output || 'http_result').trim();
          assert(/^[a-zA-Z_]\w*$/.test(key) && !['__proto__','prototype','constructor'].includes(key), 'Invalid HTTP output field');
          data[key] = await options.httpAction(node, data, render);
        }
        else if (node.type === 'github_issue' && !dryRun) {
          // A provider action runs only through the authenticated worker.
          assert(typeof options.githubIssue === 'function', 'GitHub actions require cloud execution');
          const key = String(node.config?.output || 'github_issue').trim();
          assert(/^[a-zA-Z_]\w*$/.test(key) &&
            !['__proto__', 'prototype', 'constructor'].includes(key), 'Invalid GitHub output field');
          const output = await options.githubIssue(node, data, render);
          data[key] = output;
        }
        else if (node.type === 'airtable_create' && !dryRun) {
          assert(typeof options.airtableCreate === 'function', 'Airtable actions require cloud execution');
          const key=String(node.config?.output||'airtable_record').trim();
          assert(/^[a-zA-Z_]\w*$/.test(key) &&
            !['__proto__','prototype','constructor'].includes(key), 'Invalid Airtable output field');
          // Validate the output key before invoking a provider write.
          const output=await options.airtableCreate(node,data,render);
          data[key]=output;
        }
        else if (node.type === 'notion_page' && !dryRun) {
          assert(typeof options.notionPage === 'function', 'Notion actions require cloud execution');
          const key=String(node.config?.output||'notion_page').trim();
          assert(/^[a-zA-Z_]\w*$/.test(key) &&
            !['__proto__','prototype','constructor'].includes(key), 'Invalid Notion output field');
          // Check before provider execution to avoid unintended page creation.
          const output=await options.notionPage(node,data,render);
          data[key]=output;
        }
        else if (node.type === 'slack_message' && !dryRun) {
          // Slack credentials exist only in the worker, never the browser preview.
          assert(typeof options.slackMessage === 'function', 'Slack actions require cloud execution');
          const key = String(node.config?.output || 'slack_result').trim();
          assert(/^[a-zA-Z_]\w*$/.test(key) &&
            !['__proto__', 'prototype', 'constructor'].includes(key), 'Invalid Slack output field');
          data[key] = await options.slackMessage(node, data, render);
        }
        else if (dryRun && actionNames[node.type]) {
          const defaults={http:'http_result',slack_message:'slack_result',
            github_issue:'github_issue',airtable_create:'airtable_record',notion_page:'notion_page'};
          const key=String(node.config?.output||defaults[node.type]).trim();
          // Simulated actions never invoke the provider callbacks. Optional
          // user-supplied mock outputs model downstream branches locally only.
          const failures=options.mockFailures;
          if(failures&&Object.prototype.hasOwnProperty.call(failures,node.id)){
            const kind=failures[node.id];
            assert(['error','timeout','rate_limit'].includes(kind),'Invalid simulated failure category');
            // Throw locally before any action callback. This models failure
            // routing only, not an actual delay or a provider retry policy.
            const failure=Error('Simulated provider '+kind);
            failure.simulatedKind=kind;
            throw failure;
          }
          const mocks=options.mockOutputs;
          usedMock=!!(mocks&&typeof mocks==='object'&&
            Object.prototype.hasOwnProperty.call(mocks,node.id));
          if(usedMock){
            const supplied=mocks[node.id];
            data[key]=copyMock(supplied);
          } else {
            data[key]={simulated:true,provider:node.type,status:'skipped'};
          }
          simulatedActions.push({
            nodeId:node.id,type:node.type,label:actionNames[node.type],mocked:usedMock
          });
        }
        checkDeadline();
        const branch = node.type === 'condition' ? String(evaluate(node, data, mapped.conditionInput, render)) : undefined;
        if(mappedSources.has(node.id)&&node.type!=='trigger'){
          const key=mappings().output(node),value=data[key];
          mappedOutputBytes+=bytes(value);
          assert(mappedOutputBytes<=2*1024*1024,'Mapping source outputs exceed 2 MB');
          stepOutputs.set(node.id,value);
        }
        const size = bytes(data);
        assert(size <= stateLimit, 'Workflow state exceeds 1 MB');
        const done = { ...event, status: 'success', branch,
          ...(dryRun && actionNames[node.type] ? {simulated:true,mocked:usedMock} : {}) };
        // Cloud execution needs only metadata. Local previews keep a bounded trace.
        if (options.snapshots !== false) {
          if (traceBytes + size <= traceLimit) {
            done.snapshot = JSON.parse(JSON.stringify(data));
            traceBytes += size;
          } else done.snapshotOmitted = true;
        }
        events.push(done); onEvent(done);
        const next = adjacency.get(current).find(e => branch === undefined || e.branch === branch);
        if(!dryRun&&typeof options.checkpoint==='function')await options.checkpoint('after',node,boundaryState(next?.to??null,steps+1,events));
        current = next?.to ?? null;
      } catch (err) {
        const failed = { ...event, status: 'error', error: err.message,
          ...(dryRun&&err.simulatedKind?{simulated:true,failureKind:err.simulatedKind}: {}) };
        events.push(failed); onEvent(failed);
        return { status: 'failed', events, logs, data, error: err.message,
          ...(dryRun?{dryRun:true,simulatedActions}: {}) };
      }
    }
    return { status: 'success', events, logs, data,
      ...(dryRun?{dryRun:true,simulatedActions}: {}) };
  }
  return { validate, interpolate, evaluate, run, TYPES };
});
