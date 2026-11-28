/** Project-wide component discovery and the Save → insert → edit-main workflow. */
(function(root){
  function records(){
    const active=State.getActivePageId(),pages=State.get('pages')||[];
    return [{id:active,name:pages.find(p=>p.id===active)?.name||'Current page',elements:State.get('elements')||{}},...pages.filter(p=>p.id!==active)];
  }
  function entries(){
    const found=new Map();
    records().forEach(page=>Object.values(page.elements||{}).forEach(node=>{if(node._isMain&&!node._groupChild)found.set(node.id,{node,pageId:page.id,pageName:page.name});}));
    return [...found.values()];
  }
  function find(id){
    const local=State.getElement(id);if(local?._isMain)return local;
    return entries().find(entry=>entry.node.id===id)?.node||null;
  }
  function count(id){return records().reduce((total,page)=>total+Object.values(page.elements||{}).filter(n=>n.mainId===id).length,0);}
  function goTo(id){
    const entry=entries().find(item=>item.node.id===id);if(!entry)return;
    if(State.getActiveGroupId())State.exitGroupEdit();
    State.switchPage(entry.pageId);Canvas.renderAll();Canvas.selectElement(id);Canvas.zoomToSelection();
  }
  function insert(id){
    const main=find(id);if(!main)return;
    if(State.getActiveGroupId())State.exitGroupEdit();
    const elements=Object.values(State.peekElements()).filter(n=>!n._groupChild);
    const position=bp=>{
      const map=bp==='desktop'?null:CanvasFeatures.getAutoLayoutMap(bp);
      return {x:24,y:Math.max(0,...elements.map(n=>{const view={...n,...map?.[n.id],...n.responsive?.[bp]};return view.visible===false?0:(view.y||0)+(+view.height||0); }))+24};
    };
    const desktop=position('desktop'),responsive={};
    for(const bp of State.get('breakpoints')||[])if(bp.id!=='desktop')responsive[bp.id]={...main.responsive?.[bp.id],...position(bp.id)};
    const instance=Components.createInstance(id,{...desktop,responsive});
    if(instance){Canvas.renderAll();Canvas.selectElement(instance.id);Canvas.zoomToSelection({zoomIn:false});UI.showToast('Linked copy added — edit the main component to update shared design.');}
    return instance;
  }
  function openSave(){
    const ids=State.getSelectedIds(),selected=ids.length===1&&State.getElement(ids[0]);
    if(!selected||selected.locked||selected._groupChild||selected.mainId||selected._isMain){UI.showToast('Select one original layer or frame. Group multiple layers first.');return;}
    if(!['frame','group','component'].includes(selected.type)){UI.showToast('Place these layers in a frame or group before saving.');return;}
    const dialog=document.createElement('dialog');dialog.id='project-component-save-dialog';dialog.setAttribute('aria-label','Save component');dialog.style.cssText='width:min(420px,90vw);padding:24px;border:1px solid var(--border);border-radius:14px;background:var(--surface);color:var(--text-primary);font:14px system-ui';
    const form=document.createElement('form');form.innerHTML='<h2 style="font-size:20px;margin:0 0 12px">Save to project library</h2><p style="font-size:13px;line-height:1.5;margin-bottom:16px">This design becomes the main component. Linked copies follow its shared design.</p>';
    const label=document.createElement('label');label.textContent='Component name';const input=document.createElement('input');input.id='project-component-name';input.required=true;input.maxLength=80;input.value=selected.label||'New component';input.style.cssText='display:block;box-sizing:border-box;width:100%;padding:10px;margin:8px 0 16px;border:1px solid var(--border);border-radius:6px;background:var(--surface);color:inherit';label.appendChild(input);form.appendChild(label);
    const save=document.createElement('button');save.type='submit';save.textContent='Save component';save.style.cssText='padding:10px 16px;background:var(--accent,#7253c9);color:white;border:0;border-radius:6px';form.appendChild(save);
    const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';cancel.style.cssText='padding:10px 16px;margin-left:8px';cancel.onclick=()=>dialog.close();form.appendChild(cancel);
    input.oninput=()=>input.setCustomValidity('');
    form.onsubmit=e=>{e.preventDefault();if(!input.value.trim()){input.setCustomValidity('Enter a component name.');input.reportValidity();return;}const node=State.getElement(selected.id);if(!node||node.locked||node.mainId||node._isMain){dialog.close();return;}
      State.pushHistory();State.runWithoutHistory(()=>{State.updateElementSilent(node.id,{label:input.value.trim()});Components.makeComponent(node.id);});
      dialog.close();Components.renderComponentsSidebar();Canvas.selectElement(node.id);};
    dialog.appendChild(form);dialog.addEventListener('close',()=>dialog.remove());document.body.appendChild(dialog);dialog.showModal();input.focus();input.select();
  }
  function contentEditor(instance,host){
    const main=find(instance.mainId);if(!main)return;
    const nodes=new Map();function visit(node){nodes.set(node.id,node);(node.children||[]).forEach(visit);}visit(main);
    const details=document.createElement('details');details.style.cssText='margin:12px;font-size:12px';details.open=Object.keys(instance.slotValues||{}).length>0;
    const summary=document.createElement('summary');summary.textContent='Customize this copy';details.appendChild(summary);
    const hint=document.createElement('p');hint.className='panel-note';hint.textContent='Text changes here affect only this copy. Shared styles still follow the main component.';details.appendChild(hint);
    Object.entries(Components.getSlots(main.id)).forEach(([id,key])=>{
      const source=nodes.get(id);if(!source||source.type!=='text')return;
      const label=document.createElement('label');label.textContent=source.label||'Text';label.style.cssText='display:block;margin:12px 0 4px';
      const input=document.createElement('textarea');input.rows=2;input.setAttribute('aria-label',source.label||'Text');input.dataset.projectSlot=key;input.value=instance.slotValues?.[key]?.text??source.text??'';input.disabled=!!instance.locked;input.style.cssText='display:block;box-sizing:border-box;width:100%;padding:8px;margin:5px 0;border:1px solid var(--border);border-radius:5px;background:var(--surface);color:var(--text-primary)';input.onchange=()=>{Components.setSlotValue(instance.id,key,{text:input.value});Canvas.renderAll();};label.appendChild(input);details.appendChild(label);
      if(instance.slotValues?.[key]){const reset=document.createElement('button');reset.textContent='Use shared text';reset.setAttribute('aria-label','Reset '+(source.label||'text'));reset.disabled=!!instance.locked;reset.onclick=()=>{Components.setSlotValue(instance.id,key,null);Canvas.renderAll();};details.appendChild(reset);}
    });
    host.appendChild(details);
  }
  function section(thumbnail){
    const section=document.createElement('section');section.className='comp-section';section.dataset.projectLibrary='';section.style.cssText='padding:12px';
    const heading=document.createElement('h3');heading.textContent='Project library';heading.style.cssText='font:600 13px system-ui;margin:0 0 8px';section.appendChild(heading);
    const save=document.createElement('button');save.id='project-component-save';save.type='button';save.textContent='Save selected';save.style.cssText='padding:9px 12px;width:100%;border:1px solid var(--border);border-radius:7px;background:var(--surface);color:var(--text-primary)';save.onclick=openSave;section.appendChild(save);
    const hint=document.createElement('p');hint.className='panel-note';hint.textContent='Save a frame or group, then reuse linked copies on any page.';hint.style.cssText='font-size:11px;line-height:1.5;margin:8px 0 12px';section.appendChild(hint);
    const mains=entries();
    if(!mains.length){const empty=document.createElement('p');empty.textContent='Your saved components will appear here.';empty.className='panel-note';section.appendChild(empty);}
    mains.forEach(({node,pageName})=>{
      const card=document.createElement('article');card.className='comp-card user-comp-card';card.dataset.mainId=node.id;card.dataset.search=(node.label+' '+pageName).toLowerCase();card.style.cssText='padding:12px;border:1px solid var(--border);border-radius:9px;margin-top:10px;background:var(--surface)';
      if(thumbnail){const art=document.createElement('div');art.setAttribute('aria-hidden','true');art.style.cssText='height:64px;overflow:hidden;margin-bottom:8px;background:var(--surface-2)';if(globalThis.ComponentPresets?.previewNative){ComponentPresets.previewNative(art,node);art.firstElementChild.style.height='64px';}else art.innerHTML=thumbnail(node);card.appendChild(art);}
      const title=document.createElement('strong');title.textContent=node.label;title.style.cssText='font-size:12px;display:block';card.appendChild(title);
      const detail=document.createElement('p');const total=count(node.id);detail.textContent=pageName+' · '+total+' linked '+(total===1?'copy':'copies');detail.style.cssText='font-size:11px;color:var(--text-secondary);margin:6px 0 10px';card.appendChild(detail);
      const buttons=document.createElement('div');buttons.style.cssText='display:flex;gap:8px';card.appendChild(buttons);
      for(const [name,action] of [['Insert linked copy',()=>insert(node.id)],['Edit main',()=>goTo(node.id)]]){const button=document.createElement('button');button.type='button';button.textContent=name;button.style.cssText='padding:7px;font-size:11px;border:1px solid var(--border);border-radius:6px;background:var(--surface);color:var(--text-primary)';button.onclick=action;buttons.appendChild(button);}
      section.appendChild(card);
    });
    return section;
  }
  root.ProjectComponents={entries,find,count,goTo,insert,openSave,contentEditor,section};
})(globalThis);
