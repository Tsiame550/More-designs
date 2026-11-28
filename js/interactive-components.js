/** Native component state editing and the disposable frontend runtime. */
(function(root){
  const copy=value=>JSON.parse(JSON.stringify(value));
  function walk(node,fn){fn(node);(node.children||[]).forEach(child=>walk(child,fn));}
  function scoped(node,fn){fn(node);(node.children||[]).forEach(child=>{if(!child.interactive)scoped(child,fn);});}
  function applyState(node,index){
    node.interactive={...node.interactive,initial:index};
    function apply(container){
      scoped(container,n=>{
        const part=n.componentPart;if(!part)return;
        if(['panel','indicator','expanded','collapsed'].includes(part.role))n.visible=part.role==='collapsed'?part.index!==index:part.index===index;
      });
      if(container.interactive?.type==='toggle')return;
      function measure(n){
        (n.children||[]).filter(child=>!child.interactive).forEach(measure);
        if(n.componentPart?.role==='item')n.height=(n.children||[]).filter(c=>c.visible!==false).reduce((h,c)=>h+c.height,0);
      }
      measure(container);
      container.height=(container.children||[]).filter(c=>c.visible!==false).reduce((h,c)=>h+c.height,0)+Math.max(0,(container.children||[]).filter(c=>c.visible!==false).length-1)*(container.autoLayout?.gap||0);
    }
    apply(node);
    Object.values(node.responsive||{}).forEach(variant=>{if(variant.children){const view={...node,...variant};apply(view);variant.height=view.height;}});
    return node;
  }
  function setState(id,index){
    const selected=State.getElement(id);if(!selected||selected.locked||selected.mainId||!selected.interactive)return;
    const session=State.getActiveFrameEdit?.();
    const owner=selected._groupChild?selected._groupId:id,target=selected._origChildId||id;
    if(State.getActiveGroupId?.())State.exitGroupEdit();
    const current=State.getElement(owner);if(!current||current.locked)return;
    const next=copy(current);
    function update(node){
      if(node.id===target){applyState(node,index);return;}
      (node.children||[]).forEach(update);
      Object.values(node.responsive||{}).forEach(variant=>(variant.children||[]).forEach(update));
    }
    update(next);
    // A component state changes the whole graph and its device snapshots together.
    // Property routing would otherwise replace the prepared snapshots with the old active-device values.
    State.pushHistory();State.set('elements',{...State.peekElements(),[owner]:next});State.markDirty();
    Canvas.renderAll();
    if(session&&target!==owner){
      State.enterFrameEdit(owner);
      if(session.targetId!==owner)State.enterFrameEdit(session.targetId);
      const proxy=Object.values(State.peekElements()).find(n=>n._groupChild&&n._origChildId===target);
      Canvas.selectElement(proxy?.id||owner);
    }else Canvas.selectElement(owner);
  }
  function editContent(id){
    const selected=State.getElement(id);if(!selected||selected.locked||selected.mainId)return;
    let content=null;
    scoped(selected,node=>{if(node.componentPart?.role==='panel'&&node.componentPart.index===selected.interactive?.initial)content=node;});
    if(!content){UI.showToast('Choose a section in Editing state first.');return;}
    if(!Canvas.editFrameContents(id))return;
    Canvas.editFrameContents(content.id);
  }
  function panel(el,section){
    const body=section.querySelector('.prop-section-body');body.replaceChildren();
    if(el.mainId){
      const hint=document.createElement('p');hint.className='panel-note';hint.style.margin='12px';hint.textContent='This is a linked instance. Edit the main component to update its shared content.';body.appendChild(hint);
      const edit=document.createElement('button');edit.textContent='Edit main component';edit.style.cssText='margin:4px 12px 12px;padding:8px 12px';edit.onclick=()=>ProjectComponents.goTo(el.mainId);body.appendChild(edit);
      if(!el._groupChild){const detach=document.createElement('button');detach.textContent='Detach instance';detach.style.cssText='margin:4px 12px 12px;padding:8px 12px';detach.disabled=!!el.locked;detach.onclick=()=>{Components.detachInstance(el.id);Canvas.selectElement(el.id);};body.appendChild(detach);}
      ProjectComponents.contentEditor(el,body);
      return;
    }

    const label=document.createElement('label');label.textContent='Editing state';label.style.cssText='display:block;margin:12px;font-size:12px';
    const select=document.createElement('select');select.id='component-editing-state';select.disabled=!!el.locked;select.setAttribute('aria-label','Editing state');select.style.cssText='display:block;width:100%;margin-top:8px;padding:8px';
    if(el.interactive.type==='accordion'||el.interactive.type==='navigation')select.add(new Option(el.interactive.type==='navigation'?'Menu closed':'All collapsed','-1'));
    if(el.interactive.type==='toggle'){select.add(new Option('On','0'));select.add(new Option('Off','-1'));}
    scoped(el,n=>{if(n.componentPart?.role==='trigger'){let title=n.label;walk(n,c=>{if(c.type==='text'&&!c.componentPart)title=c.text||title;});select.add(new Option(title,String(n.componentPart.index)));}});
    select.value=String(el.interactive.initial??0);select.onchange=()=>setState(el.id,Number(select.value));label.appendChild(select);body.appendChild(label);
    const edit=document.createElement('button');edit.textContent='Edit content';edit.id='component-edit-content';edit.disabled=!!el.locked||(el.interactive.type!=='toggle'&&el.interactive.initial<0);edit.style.cssText='margin:4px 12px;padding:8px 12px';edit.onclick=()=>el.interactive.type==='toggle'?Canvas.editFrameContents(el.id):editContent(el.id);body.appendChild(edit);
    const hint=document.createElement('p');hint.className='panel-note';hint.style.margin='12px';hint.textContent=el.interactive.type==='toggle'?'Choose On or Off to set the starting state. Click the label or shapes to edit them; double-click text to type. The switch toggles in Preview and HTML export with click, Space, or Enter.':'Click visible text or shapes to select and edit them. Double-click text to type. Click a tab label or question to reveal its content. Alt-click selects the whole component. Editing state sets the starting view in Preview and HTML export.';body.appendChild(hint);
  }
  function attributes(node){
    let result='';
    if(['tabs','accordion','navigation','toggle'].includes(node.interactive?.type))result+=' data-more-ui="'+node.interactive.type+'" data-more-initial="'+Number(node.interactive.initial??0)+'"';
    if(['tablist','trigger','panel','indicator','expanded','collapsed','item','label'].includes(node.componentPart?.role))result+=' data-more-part="'+node.componentPart.role+'" data-more-index="'+Number(node.componentPart.index??0)+'"';
    return result;
  }
  function install(){
    if(window.MoreInteractiveComponents){window.MoreInteractiveComponents.refresh();return;}
    let serial=0;const mounted=new WeakSet();
    const style=el=>MoreExportStyles.forElement(el);
    function mount(container){
      if(mounted.has(container))return;mounted.add(container);
      const tabs=container.dataset.moreUi==='tabs';
      if(container.dataset.moreUi==='navigation'){container.setAttribute('role','navigation');container.setAttribute('aria-label','Primary navigation');}
      const parts=role=>[...container.querySelectorAll('[data-more-part="'+role+'"]')].filter(el=>el.closest('[data-more-ui]')===container);
      const triggers=parts('trigger'),panels=parts('panel'),prefix='more-ui-'+(++serial)+'-';
      const index=el=>Number(el.dataset.moreIndex);
      if(container.dataset.moreUi==='toggle'){
        container.setAttribute('role','switch');container.tabIndex=0;style(container).cursor='pointer';
        const label=parts('label')[0];
        if(label){if(!label.id)label.id=prefix+'label';container.setAttribute('aria-labelledby',label.id);}
        else container.setAttribute('aria-label','Toggle');
        const visualParts=[...parts('expanded'),...parts('collapsed')];
        visualParts.forEach(el=>el.setAttribute('aria-hidden','true'));
        function checked(on){
          container.setAttribute('aria-checked',String(on));container.dataset.moreActive=on?'0':'-1';
          visualParts.forEach(el=>{const visible=(el.dataset.morePart==='expanded')===on;el.hidden=!visible;style(el).display=visible?'block':'none';});
        }
        function toggle(){checked(container.getAttribute('aria-checked')!=='true');}
        container.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();toggle();});
        container.addEventListener('keydown',e=>{if(e.target===container&&(e.key===' '||e.key==='Enter')){e.preventDefault();e.stopPropagation();if(!e.repeat)toggle();}});
        checked(Number(container.dataset.moreInitial??0)===0);return;
      }
      if(tabs)parts('tablist').forEach(el=>{el.setAttribute('role','tablist');el.setAttribute('aria-label','Sections');});
      ['indicator','expanded','collapsed'].forEach(role=>parts(role).forEach(el=>el.setAttribute('aria-hidden','true')));
      triggers.forEach((el,i)=>{
        if(!el.id)el.id=prefix+'control-'+i;el.setAttribute('role',tabs?'tab':'button');style(el).cursor='pointer';
        if(container.dataset.moreUi==='navigation')el.setAttribute('aria-label','Toggle navigation menu');
        const panel=panels.find(p=>index(p)===index(el));
        if(panel){if(!panel.id)panel.id=prefix+'panel-'+i;panel.setAttribute('role',tabs?'tabpanel':'region');if(tabs)panel.tabIndex=0;panel.setAttribute('aria-labelledby',el.id);el.setAttribute('aria-controls',panel.id);}
      });
      function show(el,visible,display){el.hidden=!visible;style(el).display=visible?display:'none';}
      function select(value){
        container.dataset.moreActive=String(value);
        triggers.forEach(el=>{const active=index(el)===value;el.setAttribute(tabs?'aria-selected':'aria-expanded',String(active));el.tabIndex=tabs?(active?0:-1):0;});
        panels.forEach(el=>show(el,index(el)===value,'flex'));
        ['indicator','expanded','collapsed'].forEach(role=>parts(role).forEach(el=>show(el,role==='collapsed'?index(el)!==value:index(el)===value,'flex')));
        style(container).height='auto';parts('item').forEach(el=>style(el).height='auto');
      }
      function activate(el){const value=index(el);select(!tabs&&Number(container.dataset.moreActive)===value?-1:value);}
      triggers.forEach(el=>{
        el.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();activate(el);});
        el.addEventListener('keydown',e=>{
          if(e.target!==el)return;
          let next;
          if(tabs&&['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){
            const pos=triggers.indexOf(el);next=e.key==='Home'?0:e.key==='End'?triggers.length-1:(pos+(e.key==='ArrowRight'?1:-1)+triggers.length)%triggers.length;
          }else if(!tabs&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
            const pos=triggers.indexOf(el);next=e.key==='Home'?0:e.key==='End'?triggers.length-1:(pos+(e.key==='ArrowDown'?1:-1)+triggers.length)%triggers.length;
          }else if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();activate(el);return;}
          if(next!==undefined){e.preventDefault();e.stopPropagation();if(tabs)select(index(triggers[next]));triggers[next].focus();}
        });
      });
      let initial=Number(container.dataset.moreInitial||0);
      if(!triggers.some(el=>index(el)===initial))initial=tabs?(triggers.length?index(triggers[0]):-1):-1;
      select(initial);
    }
    function refresh(){document.querySelectorAll('[data-more-ui]').forEach(mount);}
    window.MoreInteractiveComponents={refresh};refresh();
    // Overlay clones contain fresh DOM controls and need fresh event handlers.
    new MutationObserver(refresh).observe(document.body,{childList:true,subtree:true});
  }
  function hasComponents(elements){
    function contains(node){return !!node.interactive||(node.children||[]).some(contains)||Object.values(node.responsive||{}).some(variant=>(variant.children||[]).some(contains));}
    return Object.values(elements||{}).some(contains);
  }
  root.InteractiveComponents={hasComponents,applyState,setState,editContent,panel,attributes,source:()=> '('+install.toString()+')();'};
})(globalThis);
