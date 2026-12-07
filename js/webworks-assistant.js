/* Webworks' docked design partner. Replies and previews never mutate the canvas. */
(function (global) {
  'use strict';
  let panel, form, input, thread, welcome, scopeSelect, taskSelect, replaceCheck, connection;
  let localModel = false;
  let pending = null, controller = null, messages = [], identityKey = '', open = false, applying = false, connected = null;
  let previewOverlay, previewResize;
  let supportsVision = false;
  let workingLabel = '', workingSince = 0;
  let draftRetry = null;
  let availableAssets = [];
  let assetResultOrder = [];
  const $ = selector => panel.querySelector(selector);
  const icons = {
    sparkles: '<path d="m12 3 2.1 6.9L21 12l-6.9 2.1L12 21l-2.1-6.9L3 12l6.9-2.1Z"/><path d="m20 2 .7 2.3L23 5l-2.3.7L20 8l-.7-2.3L17 5l2.3-.7Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', close: '<path d="m6 6 12 12M6 18 18 6"/>',
    arrow: '<path d="M12 19V5m-6 6 6-6 6 6"/>',
    layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>',
    scan: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/><rect x="8" y="8" width="8" height="8" rx="1"/>',
    review: '<path d="m9 11 2 2 4-4"/><circle cx="12" cy="11" r="8"/><path d="m17 17 4 4"/>',
    chat: '<path d="M21 11a8 8 0 0 1-8 8H5l-3 3V11a9 9 0 0 1 19 0Z"/><path d="M7 9h9M7 13h6"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>', check: '<path d="m5 12 4 4L19 6"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  };
  function icon(name) { return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>'; }
  function node(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function button(text, cls, action) { const b = node('button', cls, text); b.type = 'button'; if (action) b.addEventListener('click', action); return b; }
  function base() { return typeof moreApiBase === 'function' ? moreApiBase() : global._more_API_BASE || location.origin; }
  function headers() { const h = { 'Content-Type': 'application/json' }; try { const token = localStorage.getItem('more_api_token'); if (token) h.Authorization = 'Bearer ' + token; } catch (_) {} return h; }
  function identity() {
    let token = ''; try { token = localStorage.getItem('more_api_token') || ''; } catch (_) {}
    let hash = 2166136261; for (let i = 0; i < token.length; i++) hash = Math.imul(hash ^ token.charCodeAt(i), 16777619);
    return 'webworks:assistant:v1:' + (hash >>> 0) + ':' + (new URLSearchParams(location.hash.slice(1)).get('file') || 'local');
  }
  function save() { try { sessionStorage.setItem(identityKey, JSON.stringify(messages.slice(-40))); } catch (_) {} }
  function syncIdentity() {
    const key = identity(); if (identityKey === key) return;
    controller?.abort(); clearDraftRetry(); hidePreview(); pending = null; availableAssets=[];assetResultOrder=[];identityKey = key; messages = [];
    try { const rows = JSON.parse(sessionStorage.getItem(key) || '[]'); if (Array.isArray(rows)) messages = rows.filter(m => m && ['user', 'assistant'].includes(m.role) && typeof m.text === 'string').slice(-40); } catch (_) {}
    if (thread) { thread.replaceChildren(); messages.forEach(m => renderMessage(m.role, m.text + (m.preview ? '\n\nThis preview expired after reopening. Ask for a fresh preview.' : ''))); welcome.hidden = !!messages.length; }
  }
  function snapshot() {
    const deviceElements=['tablet','mobile'].includes(State.get('activeBreakpointId'))?Object.fromEntries(Object.entries(State.peekElements()).map(([id,el])=>[id,CanvasFeatures.resolveElement(el)])):undefined;
    return JSON.parse(JSON.stringify({ page: State.getActivePageId(), deviceElements, ...(deviceElements?{autoFit:CanvasFeatures.isAutoFitEnabled(),desktopWidth:State.get('desktopFrameSize')?.width || 1440}:{}), elements: State.peekElements(), order: State.getLayerOrder(), width: State.get('frameWidth') || 1440, height: State.get('frameHeight') || 900, html: State.get('rawPageHtml') || null, links: State.getProtoLinks(), breakpoint: State.get('activeBreakpointId') || 'desktop' }));
  }
  function scope() { return { task: taskSelect.value, ids: scopeSelect.value === 'selection' ? State.getSelectedIds().slice() : [], replace: replaceCheck.checked && scopeSelect.value === 'page' && taskSelect.value === 'create' }; }
  function context(snap, currentScope, request) {
    const viewport = Canvas.getViewportBounds?.();
    return WebworksAssistantContext.build(snap, {
      request,scope:currentScope,selectedIds:State.getSelectedIds(),
      pageName:State.getActivePage()?.name,pages:State.getPages(),
      viewport:viewport ? {x:viewport.left,y:viewport.top,width:viewport.right-viewport.left,height:viewport.bottom-viewport.top} : null,
      assets:typeof Assets !== 'undefined' ? Assets.getAssets() : [],
      resolve:typeof CanvasFeatures !== 'undefined' ? CanvasFeatures.resolveElement : undefined,
    });
  }
  function working(text) {
    workingLabel=text; workingSince=Date.now();
    $('[data-request-status]').textContent=text;
    $('[data-working]').lastElementChild.textContent=text;
  }
  async function checkDraft(plan,snap,frozenScope,text,history,beforeContext,visual,signal,fresh,resume) {
    const prefix=resume?.prefix || 'wa-'+Date.now().toString(36);
    const assets=resume?.assets || Object.create(null);
    let corrected=resume?.corrected || false;
    for (let attempt=resume?.attempt || 0;attempt<2;attempt++) {
      fresh(); WebworksAssistantPlan.validateShape(plan); WebworksAssistantPlan.validateTargets(plan,beforeContext);
      if(WebworksAssistantAssets.references(plan).length) working('Loading images for your draft…');
      await WebworksAssistantAssets.resolve(plan,typeof Assets!=='undefined'?Assets.getAssets():[],assets,signal,base(),headers());
      fresh();
      const prepared=WebworksAssistantPlan.prepare(plan,snap,frozenScope,prefix,assets);
      const measureText=typeof TextLayoutEngine!=='undefined'?el=>{
        const pad=typeof el.padding==='number'?el.padding:0;
        const value=TextLayoutEngine.calculateLayout(el.text,{x:0,y:0,width:el.width,height:el.height},{fontFamily:el.fontFamily || 'Inter, system-ui',fontSize:el.fontSize || 14,fontWeight:el.fontWeight || 400,lineHeight:el.lineHeight || 1.5,letterSpacing:el.letterSpacing || 0,textWrap:!!el.textWrap,maxWidth:Math.max(1,el.width-pad*2)});
        return {width:value.totalWidth+pad*2,height:value.totalHeight+pad*2};
      }:undefined;
      const analysis=WebworksAssistantCheck.analyze(WebworksAssistantPlan.displaySnapshot(snap),WebworksAssistantPlan.displaySnapshot(prepared.draft),{measureText});
      const afterContext=WebworksAssistantContext.build(prepared.draft,{scope:{task:'review',ids:[],replace:false},selectedIds:analysis.changedIds,request:text,pageName:State.getActivePage()?.name,pages:State.getPages()});
      working(corrected?'Checking the refined draft…':'Checking the draft against your request…');
      const afterVisual=supportsVision?await WebworksAssistantContext.captureDraft(prepared.draft,afterContext,signal):{status:'unavailable',reason:'provider-text-only',images:[]};
      fresh();
      let review;
      if(resume?.reviewFeedback && attempt===resume.attempt)review=resume.reviewFeedback;
      else {
        try {
          const response=await fetch(base()+'/webworks/assistant/review',{method:'POST',credentials:'include',headers:headers(),signal,body:JSON.stringify({message:text,history,context:beforeContext,afterContext,proposal:plan,analysis,visual,afterVisual})});
          review=await response.json().catch(()=>({})); fresh();
          if(review.code==='ASSET_CATALOG_EXPIRED')availableAssets=[];
          if (!response.ok) throw Object.assign(Error(review.error || 'The draft could not be checked. Your design is unchanged.'),{stage:'review',retryable:review.retryable===true || [503,504].includes(response.status),retryAfterSeconds:review.retryAfterSeconds});
        } catch (error) {
          fresh();
          error.stage='review';
          if (error.retryable || error instanceof TypeError) error.reviewRetry={plan,prefix,corrected,attempt,assets};
          throw error;
        }
      }
      if (!['ready','revise','unresolved'].includes(review.verdict) || typeof review.message!=='string' || !Array.isArray(review.requirements) || !review.requirements.length || !Array.isArray(review.notes) || !review.coverage) throw Error('The draft review could not be read. Your design is unchanged.');
      if (review.verdict==='ready' && review.requirements.every(item=>item.status==='met')) return {plan,prepared,prefix,assets,review:{...review,findings:analysis.issues,corrected,draftFingerprint:WebworksAssistantPlan.fingerprint(prepared.draft)}};
      if (review.verdict==='revise' && attempt===0 && (review.proposal || review.correction)) {
        working('Refining the draft…');
        if(review.proposal)plan=review.proposal;
        else {
          try {
            const response=await fetch(base()+'/webworks/assistant/messages',{method:'POST',credentials:'include',headers:headers(),signal,body:JSON.stringify({message:text,history,context:beforeContext,visual,assetCatalog:availableAssets,revisionFeedback:{correction:review.correction,proposal:plan}})});
            const result=await response.json().catch(()=>({}));fresh();
            if(result.code==='ASSET_CATALOG_EXPIRED')availableAssets=[];
            if(!response.ok)throw Object.assign(Error('Draft refinement could not complete. '+(result.error || 'Try again.')),{stage:result.imageRecovery?'image-search':result.stage,imageRecovery:result.imageRecovery,retryable:result.retryable===true || [503,504].includes(response.status),retryAfterSeconds:result.retryAfterSeconds});
            if(result.kind==='reply')return {reply:result};
            WebworksAssistantPlan.validateShape(result);WebworksAssistantPlan.validateTargets(result,beforeContext);
            if(Array.isArray(result.assetCatalog))availableAssets=result.assetCatalog;
            plan=result;
          } catch(error) {
            fresh();if(error.stage!=='image-search')error.stage='refinement';
            if(error.imageRecovery)error.imageReviewResume={prefix,corrected:true,attempt:1,assets};
            if(error.retryable || error instanceof TypeError)error.reviewRetry={plan,prefix,corrected,attempt,assets,reviewFeedback:review};
            throw error;
          }
        }
        corrected=true;continue;
      }
      const remaining=review.requirements.filter(item=>item.status!=='met').map(item=>item.description).join('; ');
      return {reply:{kind:'reply',operation:'reply',message:(attempt && review.verdict==='revise'?'The draft still needs changes after one correction. ':review.message)+(remaining?'\nUnresolved: '+remaining:''),scopeSuggestion:review.scopeSuggestion},unresolved:{plan,prepared,prefix,assets,review}};
    }
  }
  function refreshScope() {
    if (!panel) return;
    syncIdentity();
    const ids = State.getSelectedIds(), current = scopeSelect.value;
    const selected = ids.map(id => State.getElement(id)).filter(Boolean);
    const option = scopeSelect.querySelector('[value="selection"]');
    option.disabled = !ids.length; option.textContent = ids.length === 1 ? selected[0]?.label || 'Selected element' : ids.length + ' selected elements';
    if (!ids.length) scopeSelect.value = 'page'; else if (scopeSelect.dataset.auto !== 'false' && current !== 'selection') scopeSelect.value = 'selection';
    $('[data-scope-page]').textContent = (State.getActivePage()?.name || 'Page') + ' · ' + (State.get('activeBreakpointId') || 'desktop').replace(/^./, c => c.toUpperCase());
    $('[data-replace-row]').hidden = taskSelect.value !== 'create' || scopeSelect.value !== 'page' || !Object.keys(State.peekElements()).length;
    if ($('[data-replace-row]').hidden) replaceCheck.checked = false;
    if(draftRetry?.view && (draftRetry.payload.requestIdentity!==identity() || WebworksAssistantPlan.fingerprint(snapshot())!==WebworksAssistantPlan.fingerprint(draftRetry.payload.snap) || JSON.stringify(scope())!==JSON.stringify(draftRetry.payload.frozenScope) || JSON.stringify(ids)!==JSON.stringify(draftRetry.payload.selectedIds))) {
      draftRetry.view.disabled=true;hidePreview();
    }
    if (pending && !applying && (WebworksAssistantPlan.fingerprint(snapshot()) !== pending.fingerprint || JSON.stringify(scope()) !== JSON.stringify(pending.scope))) {
      pending.stale = true; pending.apply.disabled = true; pending.view.disabled = true;
      pending.note.textContent = 'The canvas or scope changed. Request a fresh preview before applying.';
      hidePreview();
    }
  }
  function scroll() { const scroller = $('[data-scroll]'); scroller.scrollTop = scroller.scrollHeight; }
  function renderMessage(role, text) {
    const row = node('article', 'wa-message wa-message--' + role);
    if (role === 'assistant') { const label = node('div', 'wa-message-author'); label.innerHTML = icon('sparkles'); label.append(node('span', '', 'Webworks AI')); row.append(label); }
    const copy = node('div', 'wa-message-copy', text); row.append(copy); thread.append(row); welcome.hidden = true; return row;
  }
  function remember(role, text) { messages.push({ role, text }); messages = messages.slice(-40); save(); return renderMessage(role, text); }
  function clearDraftRetry() {
    if (!draftRetry) return;
    // Remove the old listener too so expired rows cannot retain image/context
    // payloads through their closure. Only one disposable draft is kept.
    draftRetry.button.remove();draftRetry.note.remove();draftRetry.view?.remove();
    if(draftRetry.view)hidePreview();
    clearInterval(draftRetry.timer); draftRetry=null;
  }
  function offerDraftRetry(row,payload,retryAfterSeconds,labelOverride) {
    clearDraftRetry();
    const label=labelOverride || (payload.imageRecovery?'Retry image search':payload.reviewState?.reviewFeedback?'Retry draft refinement':'Retry draft review');
    const id=Symbol('draft-review'), retry=button(label,'wa-secondary',()=>{
      if (controller || pending || draftRetry?.id!==id || retry.disabled) return;
      const cached=draftRetry.payload;
      if (cached.requestIdentity!==identity()) {clearDraftRetry();return;}
      send(cached.text,cached);
    });
    const retryAt=Date.now()+Math.max(0,Math.min(86400,Number(retryAfterSeconds) || 0))*1000;
    const note=node('p','wa-proposal-note',payload.imageRecovery?'Retries images for the existing draft without generating the design again. Nothing has been applied.':(payload.reviewState.reviewFeedback?'Refines':'Checks')+' the existing draft again. Nothing has been applied.');
    draftRetry={id,button:retry,note,payload,retryAt};
    if (retryAt>Date.now()) {
      const tick=()=>{
        if (draftRetry?.id!==id) return;
        const seconds=Math.max(0,Math.ceil((retryAt-Date.now())/1000));
        retry.disabled=seconds>0;retry.textContent=seconds?label+' ('+seconds+'s)':label;
        if (!seconds) clearInterval(draftRetry.timer);
      };
      draftRetry.timer=setInterval(tick,1000);tick();
    }
    row.append(retry,note);
  }
  function offerUnresolvedDraft(row,payload,draft) {
    const remaining=draft.review.requirements.filter(item=>item.status!=='met').map(item=>item.description).join('; ');
    const feedback={...draft.review,verdict:'revise',proposal:undefined,correction:(draft.review.correction || draft.review.message+' '+remaining).slice(0,2000)};
    payload.reviewState={plan:draft.plan,prefix:draft.prefix,corrected:true,attempt:0,assets:draft.assets,reviewFeedback:feedback};
    offerDraftRetry(row,payload,0,'Continue refining');
    draftRetry.note.textContent='Inspect the unfinished draft or request one more refinement and review. Nothing has been applied.';
    const view=button('View unfinished draft','wa-secondary',()=>{
      if(controller || draftRetry?.payload!==payload)return;
      if(payload.requestIdentity!==identity() || WebworksAssistantPlan.fingerprint(snapshot())!==WebworksAssistantPlan.fingerprint(payload.snap) || JSON.stringify(scope())!==JSON.stringify(payload.frozenScope) || JSON.stringify(State.getSelectedIds())!==JSON.stringify(payload.selectedIds)) {
        view.disabled=true;hidePreview();return;
      }
      showPreview({snap:payload.snap,prepared:draft.prepared,unfinished:true});
    });
    draftRetry.view=view;row.append(view);
  }
  function offerPageRetry(row, text, snap, frozenScope, requestIdentity) {
    if (!frozenScope.ids.length || !['edit','create'].includes(frozenScope.task)) return;
    const retry = button('Use Whole page and retry', 'wa-secondary', () => {
      if (controller || pending || requestIdentity !== identity()) return;
      retry.disabled = true;
      if (WebworksAssistantPlan.fingerprint(snapshot()) !== WebworksAssistantPlan.fingerprint(snap) || JSON.stringify(State.getSelectedIds()) !== JSON.stringify(frozenScope.ids) || taskSelect.value !== frozenScope.task) {
        input.value = text; updateSend(); input.focus();
        remember('assistant','The canvas, selection or request type changed. Review the request and send it again for a fresh preview.'); scroll(); return;
      }
      scopeSelect.value = 'page'; scopeSelect.dataset.auto = 'false'; replaceCheck.checked = false;
      refreshScope(); send(text);
    });
    row.append(retry);
  }
  function dismissProposal(message) {
    if (!pending) return; hidePreview();
    pending.card.replaceChildren(node('div', 'wa-proposal-receipt', message));
    if (messages.at(-1)?.preview) { messages.at(-1).preview = false; save(); }
    pending = null; updateSend();
  }
  function hidePreview() { document.body.classList.remove('wa-mobile-preview'); previewResize?.disconnect(); previewResize = null; previewOverlay?.remove(); previewOverlay = null; }
  function showPreview(preview=pending) {
    if (!preview || preview.stale) return;
    hidePreview();
    if (matchMedia('(max-width:800px)').matches) document.body.classList.add('wa-mobile-preview');
    const overlay = node('section', 'wa-preview'); overlay.setAttribute('aria-label', 'Design preview');
    const toolbar = node('header', 'wa-preview-toolbar');
    const info = node('div'); info.append(node('strong', '', preview.unfinished?'Unfinished draft':'Design preview'), node('span', '', preview.unfinished?'Review found unresolved issues. Not applied to your canvas.':'Not applied to your canvas'));
    const controls = node('div', 'wa-preview-switch');
    const before = button('Current', '', () => draw(false)), after = button('Proposed', '', () => draw(true));
    const close = button(matchMedia('(max-width:800px)').matches ? 'Back to chat' : 'Close preview', 'wa-link', hidePreview); controls.append(before, after, close); toolbar.append(info, controls);
    const stage = node('div', 'wa-preview-stage'); overlay.append(toolbar, stage); document.getElementById('canvas-wrapper').append(overlay); previewOverlay = overlay;
    let showAfter = true;
    function draw(proposed) {
      showAfter = proposed; stage.replaceChildren(); before.setAttribute('aria-pressed', String(!proposed)); after.setAttribute('aria-pressed', String(proposed));
      const snap = proposed ? preview.prepared.draft : preview.snap;
      const scale = Math.min((stage.clientWidth - 48) / snap.width, Math.max(160, stage.clientHeight - 40) / Math.min(snap.height, 1600), 1);
      const holder = node('div', 'wa-preview-holder'); holder.style.width = snap.width * scale + 'px'; holder.style.height = snap.height * scale + 'px';
      const page = WebworksAssistantContext.renderSnapshot(snap);
      page.style.transform = 'scale('+scale+')';
      holder.append(page); stage.append(holder);
    }
    previewResize = new ResizeObserver(() => draw(showAfter)); previewResize.observe(stage); requestAnimationFrame(() => draw(true));
  }
  function imageSources(ids,assets,choose=false) {
    const sources=node('details','wa-more-changes');sources.open=choose;
    sources.append(node('summary','',choose?'Image search results':'Images and sources ('+ids.length+')'));
    const list=node('ul','wa-change-list');
    for(const id of ids) {
      const asset=assets[id];if(!asset)continue;
      const item=node('li'),image=node('img','wa-asset-thumb');image.src=asset.src;image.alt=asset.name;
      const info=node('span','',asset.name),source=asset.source;
      info.append(node('small','',source.credit+(source.license?' · '+source.license:'')));
      if(/^https?:\/\//.test(source.sourceUrl)) {const link=node('a','', 'View source');link.href=source.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';info.append(link);}
      if(choose)info.append(button('Use image','wa-link',()=>{if(!controller&&!pending){taskSelect.value='edit';refreshScope();send('Use this image in my design.',null,id);}}));
      item.append(image,info);list.append(item);
    }
    sources.append(list);return sources;
  }
  function proposal(plan, snap, frozenScope, row, checked) {
    const {prefix,prepared,review}=checked;
    const card = node('section', 'wa-proposal'); card.setAttribute('aria-label', 'Proposed changes');
    const heading = node('div', 'wa-proposal-heading'); heading.append(node('span', 'wa-eyebrow', 'READY TO REVIEW'), node('span', 'wa-preview-tag', 'Preview'));
    card.append(heading, node('h3', '', typeof plan.title === 'string' ? plan.title.slice(0, 100) : prepared.operation === 'batch' ? 'Combined changes' : prepared.operation === 'delete' ? 'Remove layers' : 'A new direction'));
    function changeList(changes) {
      const list = node('ul', 'wa-change-list');
      changes.forEach(change => { const li = node('li'); li.innerHTML = icon('check'); const text = node('span', '', change.label); const small = node('small', '', change.detail); text.append(small); li.append(text); list.append(li); });
      return list;
    }
    const list = changeList(prepared.changes.slice(0,6));
    const quality=node('details','wa-review-summary');
    const label=review.coverage.visual==='available' && review.coverage.scene==='complete'?'Request and canvas reviewed':review.coverage.visual==='unavailable'?'Reviewed using layer data':'Reviewed with a partial canvas view';
    quality.append(node('summary','',label));
    const checks=node('ul','wa-review-checks');
    review.requirements.forEach(item=>checks.append(node('li','',item.description)));
    if (review.corrected) checks.append(node('li','','The draft was refined after review.'));
    if (review.coverage.visual==='unavailable') checks.append(node('li','','Canvas images were unavailable; the review used layer data.'));
    if (review.coverage.scene==='partial') checks.append(node('li','','Some scene details were omitted; review coverage is limited.'));
    review.notes.forEach(note=>checks.append(node('li','',note)));
    review.findings.forEach(item=>checks.append(node('li','',(item.layerLabels || []).join(', ')+': '+item.message)));
    quality.append(checks);
    const imageIds=WebworksAssistantAssets.references(plan);
    if(imageIds.length)card.append(imageSources(imageIds,checked.assets));
    const note = node('p', 'wa-proposal-note', prepared.operation === 'batch' ? prepared.stepCount + ' action' + (prepared.stepCount===1?'':'s') + ' will change your canvas together. One Undo restores the whole change. Nothing changes until you apply.' : prepared.operation === 'delete' ? 'Applying removes ' + prepared.removedIds.length + ' layer' + (prepared.removedIds.length===1?'':'s') + '. Undo restores them. Nothing changes until you apply.' : prepared.operation === 'replace' ? 'Applying replaces this page. Other pages are preserved.' : 'Nothing changes until you apply.');
    if(['tablet','mobile'].includes(snap.breakpoint)) {
      const operations=plan.operation==='batch'?plan.steps.map(step=>step.operation):[plan.operation];
      if(operations.some(operation=>['insert','replace','delete','duplicate','group','ungroup','reorder','reparent'].includes(operation)))note.textContent+=' Shared layer changes apply to every device.';
      note.textContent+=' Position and alignment edits apply to '+(snap.breakpoint==='tablet'?'Tablet':'Mobile')+'.';
    }
    const actions = node('div', 'wa-proposal-actions');
    const view = button('View preview', 'wa-secondary', () => showPreview()); view.prepend(node('span', 'wa-button-icon')); view.firstChild.innerHTML = icon('eye');
    const apply = button('Apply changes', 'wa-primary', applyProposal), discard = button('Discard', 'wa-link', () => { dismissProposal('Preview discarded. Your design is unchanged.'); remember('assistant', 'Preview discarded.'); scroll(); });
    actions.append(apply, discard); card.append(list);
    if (prepared.changes.length > 6) {
      const more = node('details', 'wa-more-changes');
      more.append(node('summary','','Show '+(prepared.changes.length-6)+' more changes'),changeList(prepared.changes.slice(6)));
      card.append(more);
    }
    card.append(quality, view, note, actions); row.append(card);
    pending = { prepared, review, assets:checked.assets, plan:JSON.parse(JSON.stringify(plan)), prefix, snap, fingerprint: WebworksAssistantPlan.fingerprint(snap), scope: frozenScope, card, apply, view, note, stale: false };
    messages.at(-1).preview = true; save(); updateSend();
    showPreview();
  }
  function applyProposal() {
    if (!pending || pending.stale || pending.review.verdict!=='ready' || pending.review.requirements.some(item=>item.status!=='met')) return;
    if (WebworksAssistantPlan.fingerprint(snapshot()) !== pending.fingerprint || JSON.stringify(scope()) !== JSON.stringify(pending.scope)) { refreshScope(); return; }
    // Revalidate against the current immutable snapshot immediately before the commit.
    let prepared;
    try { prepared = WebworksAssistantPlan.prepare(pending.plan, snapshot(), pending.scope, pending.prefix,pending.assets); }
    catch (error) { dismissProposal(error.message + ' Your design is unchanged.'); return; }
    if (WebworksAssistantPlan.fingerprint(prepared.draft)!==pending.review.draftFingerprint) { dismissProposal('The draft changed after review. Request a fresh preview.'); return; }
    const draft = prepared.draft;
    applying = true;
    State.pushHistory({ includeProtoLinks: true });
    try {
      State.runWithoutHistory(() => {
        State.set('elements', draft.elements); State.set('layerOrder', draft.order); State.set('frameHeight', draft.height);
        if (Array.isArray(draft.links)) State.setProtoLinks(draft.links);
        if (pending.prepared.operation === 'replace') { State.setProtoLinks(draft.links || []); State.selectElement(null); }
        if (pending.prepared.operation === 'delete') {
          State.setProtoLinks(draft.links || []);
          const removed = new Set(pending.prepared.removedIds);
          State.setSelectedIds(State.getSelectedIds().filter(id => !removed.has(id)));
        }
        if (pending.prepared.selectionIds) {
          // Nested layers are selected through their editable root container.
          const desired = new Set(pending.prepared.selectionIds);
          const contains = el => desired.has(el.id) || (el.children || []).some(child => typeof child === 'string' ? desired.has(child) : contains(child));
          State.setSelectedIds(draft.order.filter(id => draft.elements[id] && contains(draft.elements[id])));
        } else if (!['delete', 'replace'].includes(pending.prepared.operation)) {
          State.setSelectedIds(State.getSelectedIds().filter(id => draft.elements[id]));
        }
        State.markDirty();
      });
      Canvas.renderAll(); if (typeof Panel !== 'undefined') Panel.rebuildLayers();
      dismissProposal('Applied · one step in your undo history');
      remember('assistant', 'Changes applied. Use Undo in the editor to restore the previous design.');
    } catch (_) { State.undo(); if (State.get('history')?.future) State.get('history').future.length = 0; dismissProposal('The edit could not be applied. Your previous design was restored.'); }
    finally { applying = false; refreshScope(); scroll(); }
  }
  function busy(active) {
    if (active) working('Thinking about your request…');
    input.disabled = active; taskSelect.disabled = active; scopeSelect.disabled = active;
    $('[data-new-chat]').disabled = active; $('[data-send]').hidden = active; $('[data-stop]').hidden = !active;
    $('[data-working]').hidden = !active; $('[data-request-status]').textContent = active ? 'Thinking about your request…' : '';
    updateSend();
  }
  function updateSend() { $('[data-send]').disabled = !input.value.trim() || !!controller || !!pending; }
  async function send(text,resume,selectedAssetId) {
    if (controller || pending) return;
    syncIdentity(); text = String(text || input.value).trim(); if (!text) return;
    if (text.length > 6000) { input.setCustomValidity('Keep the request under 6,000 characters.'); input.reportValidity(); return; } input.setCustomValidity('');
    if (resume && (resume.requestIdentity!==identityKey || WebworksAssistantPlan.fingerprint(snapshot())!==WebworksAssistantPlan.fingerprint(resume.snap) || JSON.stringify(scope())!==JSON.stringify(resume.frozenScope) || JSON.stringify(State.getSelectedIds())!==JSON.stringify(resume.selectedIds))) {
      clearDraftRetry();input.value=text;updateSend();input.focus();
      remember('assistant','The canvas or scope changed. Send a fresh request before reviewing another draft.');scroll();return;
    }
    const history = resume?.history || messages.slice(-14).map(m => ({ role: m.role, content: m.text.slice(0, 8000) }));
    const snap = resume?.snap || snapshot(), frozenScope = resume?.frozenScope || scope(), requestIdentity = identityKey;
    const selectedIds=resume?.selectedIds || State.getSelectedIds().slice();
    clearDraftRetry();
    if (!resume) remember('user', text);
    input.value = ''; input.style.height = ''; updateSend();
    controller = new AbortController(); const ownController = controller; let timedOut = false;
    // The transaction includes generation, up to two reviews and three bounded
    // captures. A generation-only deadline would cut off valid later stages.
    const editableRequest=['edit','create'].includes(frozenScope.task);
    const deadlines = localModel ? WebworksAssistantTiming.ollama : WebworksAssistantTiming;
    const requestBudget=resume?.imageRecovery?deadlines.total:resume?(!resume.reviewState.attempt?deadlines.request:0)+(2-resume.reviewState.attempt)*(deadlines.review+WebworksAssistantTiming.capture+WebworksAssistantTiming.assets)+1000:editableRequest?deadlines.total:deadlines.request+WebworksAssistantTiming.capture+WebworksAssistantTiming.assets+500;
    const timeout = setTimeout(() => { timedOut = true; ownController.abort(); }, requestBudget);
    const progress = setInterval(() => {
      const elapsed = Math.floor((Date.now()-workingSince)/1000);
      if (elapsed<10) return;
      const text=workingLabel+' ('+elapsed+'s)';
      $('[data-working]').lastElementChild.textContent=text;
      if (elapsed%10===0) $('[data-request-status]').textContent=text;
    },1000);
    busy(true); scroll();
    let requestContext,visual;
    try {
      requestContext = resume?.requestContext || context(snap, frozenScope, text);
      if(!resume)requestContext.assetSearchResults=assetResultOrder;
      if(selectedAssetId)requestContext.selectedAssetId=selectedAssetId;
      working(supportsVision ? 'Reading your canvas…' : 'Thinking about your request…');
      visual = resume?.visual || (supportsVision ? await WebworksAssistantContext.capture(snap,requestContext,ownController.signal) : {status:'unavailable',reason:'provider-text-only',images:[]});
      ownController.signal.throwIfAborted();
      if (requestIdentity !== identity()) return;
      if (WebworksAssistantPlan.fingerprint(snapshot()) !== WebworksAssistantPlan.fingerprint(snap) || JSON.stringify(scope()) !== JSON.stringify(frozenScope)) throw Error('Your canvas or selection changed while preparing the request. Please send it again for a fresh view.');
      let plan=resume?.reviewState?.plan;
      if (!resume || resume.imageRecovery) {
        working(resume?.imageRecovery?'Finding images for your draft…':'Thinking about your request…');
        availableAssets=availableAssets.filter(row=>Date.now()-row.issuedAt<3600000);
        const response = await fetch(base() + '/webworks/assistant/messages', { method: 'POST', credentials: 'include', headers: headers(), signal: ownController.signal, body: JSON.stringify({ message: text, history, context:requestContext,visual,assetCatalog:availableAssets,imageRecovery:resume?.imageRecovery }) });
        plan = await response.json().catch(() => ({}));
        if(plan.code==='ASSET_CATALOG_EXPIRED')availableAssets=[];
        ownController.signal.throwIfAborted();
        if (!response.ok) throw Object.assign(Error(plan.error || 'The request could not be completed. Please try again.'),{stage:plan.imageRecovery?'image-search':plan.stage || 'generation',imageRecovery:plan.imageRecovery,retryable:plan.retryable,retryAfterSeconds:plan.retryAfterSeconds});
      }
      ownController.signal.throwIfAborted();
      if (requestIdentity !== identity()) return;
      if (!['reply', 'proposal'].includes(plan.kind) || typeof plan.message !== 'string') throw Error('The AI reply could not be read. Please try again.');
      if(Array.isArray(plan.assetCatalog))availableAssets=plan.assetCatalog;
      if (plan.kind === 'proposal') {
        WebworksAssistantPlan.validateShape(plan);
        WebworksAssistantPlan.validateTargets(plan, requestContext);
      }
      const fresh=()=>{
        ownController.signal.throwIfAborted();
        if (requestIdentity!==identity() || WebworksAssistantPlan.fingerprint(snapshot())!==WebworksAssistantPlan.fingerprint(snap) || JSON.stringify(scope())!==JSON.stringify(frozenScope) || JSON.stringify(State.getSelectedIds())!==JSON.stringify(selectedIds)) throw Error('Your canvas or selection changed during the request. Ask for a fresh preview.');
      };
      let checked;
      let gallery,galleryIds=[];
      if (plan.kind==='proposal') {
        fresh(); checked=await checkDraft(plan,snap,frozenScope,text,history,requestContext,visual,ownController.signal,fresh,resume?.reviewState);
        plan=checked.reply || checked.plan;
      }
      if(plan.kind==='reply' && Array.isArray(plan.assetGallery) && plan.assetGallery.length) {
        working('Loading image search results…');
        const references={operation:'insert',assetCatalog:availableAssets,elements:plan.assetGallery.slice(0,6).map(id=>({type:'image',props:{assetId:id}}))};
        const images=await WebworksAssistantAssets.resolve(references,typeof Assets!=='undefined'?Assets.getAssets():[],Object.create(null),ownController.signal,base(),headers(),false,{allowPartial:true});
        galleryIds=plan.assetGallery.slice(0,6).filter(id=>Object.hasOwn(images,id));
        gallery=imageSources(galleryIds,images,true);
        const failed=plan.assetGallery.slice(0,6).length-galleryIds.length;
        if(failed)gallery.append(node('small','',failed+' image preview'+(failed===1?'':'s')+' could not load. Showing available images.'));
      }
      fresh();
      if (!plan.local) { connection.textContent = 'Connected'; connection.title = checked?.review ? 'The draft was reviewed before preview.' : plan.contextUsed?.visual === 'available' ? 'The AI received your canvas view and layer context.' : 'The AI used the available canvas context.'; connection.classList.add('is-connected'); }
      const row = remember('assistant', plan.message);
      if (checked?.unresolved)offerUnresolvedDraft(row,{text,history,snap,frozenScope,selectedIds,requestIdentity,requestContext,visual},checked.unresolved);
      if (plan.kind === 'proposal') proposal(plan,snap,frozenScope,row,checked);
      else if (plan.scopeSuggestion === 'page') offerPageRetry(row,text,snap,frozenScope,requestIdentity);
      if(gallery){assetResultOrder=galleryIds;row.append(gallery);}
    } catch (error) {
      if (requestIdentity !== identity()) return;
      if (!ownController.signal.aborted) { connection.textContent = 'Request failed'; connection.classList.remove('is-connected'); }
      const errorText = ownController.signal.aborted ? timedOut ? 'The request took too long. Your design is unchanged.' : 'Request stopped. Your design is unchanged.' : (error.stage==='image-search'?'Images could not be added. ':error.stage==='review'?'The draft could not be reviewed. ':error.stage==='generation'?'The AI could not complete your request. ':'')+error.message;
      const row = remember('assistant', errorText); row.classList.add('wa-message--error');
      row.append(button('Edit and try again', 'wa-link', () => { input.value = messages.filter(m => m.role === 'user').at(-1)?.text || ''; updateSend(); input.focus(); }));
      if (error.code === 'OUTSIDE_SCOPE') offerPageRetry(row,text,snap,frozenScope,requestIdentity);
      if(error.imageRecovery && !ownController.signal.aborted)offerDraftRetry(row,{text,history,snap,frozenScope,selectedIds,requestIdentity,requestContext,visual,imageRecovery:error.imageRecovery,reviewState:error.imageReviewResume},error.retryAfterSeconds);
      else if (error.reviewRetry && !ownController.signal.aborted) offerDraftRetry(row,{text,history,snap,frozenScope,selectedIds,requestIdentity,requestContext,visual,reviewState:error.reviewRetry},error.retryAfterSeconds);
    } finally { clearTimeout(timeout); clearInterval(progress); if (controller === ownController) { controller = null; busy(false); scroll(); input.focus(); } }
  }
  async function newChat() {
    if (controller) return;
    if (messages.length && !(await MoreDialog.confirm('Start a new conversation? Your canvas stays as it is. Any unapplied preview will be discarded.'))) return;
    clearDraftRetry();availableAssets=[];assetResultOrder=[];dismissProposal('Preview discarded.'); messages = []; save(); thread.replaceChildren(); welcome.hidden = false; updateSend(); input.focus();
  }
  async function checkConnection() {
    try { const response = await fetch(base() + '/webworks/assistant/status', { credentials: 'include', headers: headers() }); const status = await response.json(); connected = response.ok && status.connected === true; supportsVision = connected && status.vision === true; localModel = connected && status.localModel === true; }
    catch (_) { connected = false; supportsVision = false; localModel = false; }
    connection.textContent = connected ? 'Configured' : 'Not connected'; connection.title = connected ? 'Credentials are configured. A successful request confirms provider access.' : 'The server needs AI credentials.'; connection.classList.remove('is-connected');
  }
  function setOpen(value) {
    if(value && State.getActiveFrameEdit?.()){State.exitGroupEdit();Canvas.renderAll();}
    open = !!value;
    if (open && ['code', 'split'].includes(State.get('viewMode'))) Panel.setViewMode('design');
    document.body.classList.toggle('wa-open', open); panel.hidden = !open;
    document.querySelectorAll('[data-wa-toggle]').forEach(b => { b.setAttribute('aria-expanded', String(open)); b.classList.toggle('active', open); });
    if (!open) hidePreview(); else { refreshScope(); checkConnection(); requestAnimationFrame(() => input.focus()); }
    window.dispatchEvent(new Event('resize'));
  }
  function mountAssistant() {
    if (!document.getElementById('app-body') || global.WebworksAssistant) return;
    panel = node('aside', 'wa-panel'); panel.id = 'webworks-assistant'; panel.hidden = true; panel.setAttribute('aria-label', 'Webworks AI design partner');
    panel.innerHTML = `<header class="wa-header"><div class="wa-brand-mark">${icon('sparkles')}</div><div class="wa-header-title"><h2>Webworks AI</h2><span data-connection class="wa-connection">Checking connection</span></div><div class="wa-header-actions"><button type="button" class="wa-icon-button" data-new-chat aria-label="New conversation" title="New conversation">${icon('plus')}</button><button type="button" class="wa-icon-button" data-close aria-label="Close AI panel" title="Close AI panel">${icon('close')}</button></div></header>
      <div class="wa-scroll" data-scroll><section class="wa-welcome" data-welcome><span class="wa-welcome-orbit">${icon('sparkles')}</span><p class="wa-eyebrow">YOUR DESIGN PARTNER</p><h3>Good ideas.<br>Thoughtfully made.</h3><p class="wa-welcome-copy">A starting point, a sharper detail, or a completely new direction. Let’s make it yours.</p><div class="wa-starters"><button type="button" data-starter="create">${icon('layout')}<span><strong>Start with an idea</strong><small>Turn a brief into an editable design</small></span>${icon('chevron')}</button><button type="button" data-starter="edit">${icon('scan')}<span><strong>Refine your design</strong><small>Work on a detail or the whole page</small></span>${icon('chevron')}</button><button type="button" data-starter="review">${icon('review')}<span><strong>Get a fresh perspective</strong><small>Find opportunities before making changes</small></span>${icon('chevron')}</button></div></section><div class="wa-thread" data-thread role="log" aria-label="Design conversation" aria-live="polite" aria-relevant="additions"></div><div class="wa-working" data-working hidden><span class="wa-thinking-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>Thinking about your request</span></div></div>
      <footer class="wa-footer"><div class="wa-scope"><span class="wa-scope-icon">${icon('scan')}</span><div><label for="wa-scope-select">Working on</label><select id="wa-scope-select" aria-label="Editing scope"><option value="selection" disabled>Selected elements</option><option value="page" selected>Whole page</option></select></div><span data-scope-page class="wa-scope-page"></span></div><form class="wa-composer"><label class="wa-sr" for="wa-prompt">Describe what you want to create or change</label><textarea id="wa-prompt" maxlength="6000" rows="3" placeholder="Describe what you’d like to make…"></textarea><div class="wa-composer-tools"><label class="wa-task-label" for="wa-task">${icon('sparkles')}<select id="wa-task" aria-label="Request type"><option value="edit">Design & edit</option><option value="create">Create a design</option><option value="review">Review only</option><option value="ask">Ask a question</option></select></label><button type="submit" class="wa-send" data-send disabled aria-label="Send message">${icon('arrow')}</button><button type="button" class="wa-send wa-stop" data-stop hidden aria-label="Stop request">${icon('stop')}</button></div></form><label class="wa-replace-row" data-replace-row hidden><input type="checkbox" data-replace> Allow replacing the current page</label><div class="wa-footer-note"><span>Preview first. You’re in control.</span><span>↵ Send · ⇧↵ New line</span></div><p class="wa-sr" data-request-status role="status"></p></footer>`;
    document.getElementById('app-body').append(panel);
    form = $('.wa-composer'); input = $('#wa-prompt'); thread = $('[data-thread]'); welcome = $('[data-welcome]'); scopeSelect = $('#wa-scope-select'); taskSelect = $('#wa-task'); replaceCheck = $('[data-replace]'); connection = $('[data-connection]');
    const trigger = button('AI', 'rail-btn'); trigger.id = 'wa-rail-trigger'; trigger.dataset.waToggle = ''; trigger.setAttribute('aria-label', 'Open Webworks AI'); trigger.setAttribute('aria-expanded', 'false'); trigger.innerHTML = icon('sparkles') + '<span>AI</span>'; trigger.addEventListener('click', () => setOpen(!open)); document.querySelector('.rail-top').append(trigger);
    const headerTrigger = button('Ask AI', 'wa-header-trigger'); headerTrigger.dataset.waToggle = ''; headerTrigger.setAttribute('aria-expanded', 'false'); headerTrigger.prepend(node('span', '')); headerTrigger.firstChild.innerHTML = icon('sparkles'); headerTrigger.addEventListener('click', () => setOpen(!open)); document.querySelector('.ww-header-actions')?.prepend(headerTrigger);
    $('[data-close]').addEventListener('click', () => { setOpen(false); headerTrigger.focus(); }); $('[data-new-chat]').addEventListener('click', newChat); $('[data-stop]').addEventListener('click', () => controller?.abort());
    form.addEventListener('submit', e => { e.preventDefault(); send(); });
    input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 180) + 'px'; updateSend(); });
    input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
    panel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); headerTrigger.focus(); } });
    scopeSelect.addEventListener('change', () => { scopeSelect.dataset.auto = 'false'; refreshScope(); }); taskSelect.addEventListener('change', refreshScope); replaceCheck.addEventListener('change', refreshScope);
    $('[data-starter="create"]').addEventListener('click', () => { taskSelect.value = 'create'; scopeSelect.value = 'page'; scopeSelect.dataset.auto = 'false'; refreshScope(); input.value = ''; input.placeholder = 'Tell me about your page: the audience, purpose, and feel…'; input.focus(); });
    $('[data-starter="edit"]').addEventListener('click', () => { taskSelect.value = 'edit'; input.placeholder = 'What would you like to refine?'; input.focus(); });
    $('[data-starter="review"]').addEventListener('click', () => { taskSelect.value = 'review'; refreshScope(); send('Review this design. Suggest three specific improvements to its hierarchy, spacing and typography. Do not change anything.'); });
    for (const event of ['selectedElementId', 'elements', 'activePageId', 'activeBreakpointId', 'rawPageHtml', 'frameWidth', 'frameHeight']) State.on(event, refreshScope);
    State.on('viewMode', () => { if (['code', 'split'].includes(State.get('viewMode'))) setOpen(false); });
    window.addEventListener('hashchange', refreshScope);
    syncIdentity(); refreshScope();
    global.WebworksAssistant = { open: () => setOpen(true), close: () => setOpen(false) };
  }
  function mountComingSoon() {
    if (!document.getElementById('app-body') || document.getElementById('wa-rail-trigger')) return;
    const railTrigger = button('AI', 'rail-btn wa-coming-soon-trigger');
    railTrigger.id = 'wa-rail-trigger';
    railTrigger.disabled = true;
    railTrigger.innerHTML = icon('sparkles') + '<span>AI</span>';
    railTrigger.setAttribute('aria-label', 'Webworks AI, coming soon');
    document.querySelector('.rail-top')?.append(railTrigger);

    const notice = node('div', 'wa-coming-soon');
    const headerTrigger = button('Webworks AI', 'wa-header-trigger wa-coming-soon-trigger');
    headerTrigger.disabled = true;
    headerTrigger.setAttribute('aria-describedby', 'wa-coming-soon-label');
    headerTrigger.prepend(node('span', ''));
    headerTrigger.firstChild.innerHTML = icon('sparkles');
    const label = node('small', 'wa-coming-soon-label', 'Coming soon');
    label.id = 'wa-coming-soon-label';
    notice.append(headerTrigger, label);
    document.querySelector('.ww-header-actions')?.prepend(notice);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountComingSoon);
  } else {
    mountComingSoon();
  }
})(globalThis);
