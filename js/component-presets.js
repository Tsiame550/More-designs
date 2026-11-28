/* Complete, native editable component examples. No network or image dependencies. */
window.ComponentPresets = (() => {
  const clone = value => JSON.parse(JSON.stringify(value));
  const ink = '#172033', blue = '#3157d5', muted = '#64748b';
  let sequence = 0;
  function node(type,label,x,y,width,height,extra={}) {
    return {id:'preset-'+Date.now().toString(36)+'-'+(++sequence),type,label,x,y,width,height,fill:'transparent',opacity:100,rotation:0,visible:true,borderWidth:0,borderRadius:0,...extra};
  }
  const text = (value,x,y,w,h=24,size=14,color=ink,weight=400) => node('text',value,x,y,w,h,{text:value,fontFamily:'Inter, system-ui',fontSize:size,textColor:color,fontWeight:weight,lineHeight:1.4,textWrap:true});
  const rect = (label,x,y,w,h,fill,r=0) => node('rect',label,x,y,w,h,{fill,borderRadius:r});
  function build(name,width,rows) {
    let children=[], h=64, w=width;
    if(name==='Button') {w=152;h=44;children=[rect('Button background',0,0,w,h,blue,8),text('Get started',20,12,112,22,14,'#ffffff',600)];}
    if(name==='Badge') {w=108;h=30;children=[rect('Badge background',0,0,w,h,'#e4f5ed',15),node('ellipse','Status dot',12,11,8,8,{fill:'#16845b'}),text('Active',28,6,68,20,12,'#126c4a',600)];}
    if(name==='Avatar') {w=48;h=48;children=[node('ellipse','Avatar background',0,0,48,48,{fill:'#e9edff'}),text('JD',12,13,30,24,16,blue,600)];}
    if(name==='Toggle') {w=210;h=32;children=[rect('Switch track',0,2,48,28,blue,14),node('ellipse','Switch thumb',23,6,20,20,{fill:'#ffffff'}),text('Email notifications',60,6,150,24)];}
    if(name==='Card') {w=Math.min(width,352);h=260;children=[rect('Card surface',0,0,w,h,'#ffffff',12),rect('Cover background',16,16,w-32,96,'#e9edff',8),node('ellipse','Cover accent',w-110,30,64,64,{fill:'#bdcafb'}),text('PROJECT SPOTLIGHT',24,132,w-48,20,11,blue,600),text('Make room for better ideas',24,158,w-48,50,20,ink,600),text('Explore the project →',24,224,w-48,24,13,blue,600)];}
    if(name==='Navbar') {h=w<500?112:72;children=[rect('Navigation surface',0,0,w,h,'#ffffff',8),text('STUDIO',24,24,110,24,16,ink,700),text('Work',w<500?24:w-328,w<500?76:26,50,24,13),text('About',w<500?96:w-258,w<500?76:26,55,24,13),rect('Contact button',w-142,16,118,40,blue,7),text('Contact us',w-128,26,95,24,13,'#ffffff',600)];}
    if(name==='Table') {
      rows=rows||[['Alex Morgan','Product designer','Active'],['Sam Rivera','Developer','Active'],['Jordan Lee','Editor','Invited']];
      h=100+rows.length*64;
      children=[rect('Table surface',0,0,w,h,'#ffffff',10),text('Team members',20,18,w-40,28,18,ink,600),rect('Column header',0,60,w,40,'#f1f5f9')];
      const widths=[.44,.34,.22];let pos=0;
      ['Name','Role','Status'].forEach((v,c)=>{children.push(text(v,pos+16,72,w*widths[c]-24,22,12,muted,600));pos+=w*widths[c];});
      rows.forEach((row,r)=>{let x=0;row.forEach((value,c)=>{const cell=text(value,x+16,120+r*64,w*widths[c]-24,40,w<500?11:13,c===2?'#16734f':ink);cell.tableCell={row:r,column:c};children.push(cell);x+=w*widths[c];});children.push(rect('Row divider',16,163+r*64,w-32,1,'#e8edf3'));});
    }
    if(name==='Tabs' || name==='Accordion') {
      const column={enabled:true,direction:'column',gap:0,padding:{top:0,right:0,bottom:0,left:0}};
      const part=(n,role,index)=>Object.assign(n,{componentPart:{role,index}});
      const panel=(index,title,copy)=>part(node('frame',title+' panel',0,0,w,180,{fill:'#ffffff',borderRadius:10,borderWidth:1,borderColor:'#e2e8f0',autoLayout:{...column,gap:12,padding:{top:24,right:24,bottom:24,left:24}},children:[text(title,0,0,w-48,32,22,ink,600),{...text(copy,0,0,w-48,80,14,muted),textAlign:'left',verticalAlign:'top'}]}),'panel',index);
      if(name==='Tabs') {
        const labels=['Overview','Features','Details'];
        const list=part(node('frame','Tab navigation',0,0,w,52,{fill:'#f1f5f9',borderRadius:9,autoLayout:{...column,direction:'row'},children:labels.map((label,i)=>part(node('frame',label+' tab',0,0,w/3,52,{children:[text(label,12,14,w/3-24,24,14,ink,600),part(rect('Selected tab indicator',12,48,w/3-24,4,blue,2),'indicator',i)]}),'trigger',i))}),'tablist',0);
        children=[list,panel(0,'Everything in one place','Organize your work, share ideas, and keep your team moving forward.'),panel(1,'Built for your workflow','Flexible tools and thoughtful details help you focus on what matters.'),panel(2,'The details matter','Explore the information you need to make your next decision with confidence.')];
      } else {
        children=['What is included?','Can I customize the design?','How do I get started?'].map((title,i)=>{
          const trigger=part(node('frame',title,0,0,w,60,{fill:'#f8fafc',borderRadius:8,children:[text(title,20,18,w-76,24,14,ink,600),part(text('−',w-42,16,24,28,22,blue,500),'expanded',i),part(text('+',w-42,16,24,28,22,blue,500),'collapsed',i)]}),'trigger',i);
          const content=panel(i,['Everything you need','Make it your own','Start with an idea'][i],['A complete set of editable layers, ready for your content and visual style.','Select any state in Properties, then edit its text, spacing, colors, and layers.','Choose a section, add your content, and preview the experience before exporting.'][i]);
          return part(node('frame','Accordion item '+(i+1),0,0,w,240,{autoLayout:column,children:[trigger,content]}),'item',i);
        });
      }
      const root=node('frame',name,0,0,w,300,{children,clipContent:false,autoLayout:{...column,gap:name==='Tabs'?16:12},interactive:{type:name.toLowerCase(),initial:0}});
      return InteractiveComponents.applyState(root,0);
    }
    return node('frame',name,0,0,w,h,{children,clipContent:true,fill:'transparent'});
  }
  const names=['Button','Card','Badge','Avatar','Navbar','Toggle','Table','Tabs','Accordion'];
  function native(name) {
    const root=build(name,name==='Table'?720:name==='Navbar'?840:['Tabs','Accordion'].includes(name)?620:352);
    for(const [bp,width] of [['tablet',704],['mobile',342]]) {
      const variant=build(name,Math.min(root.width,width));
      // Shared identities make native frame edits propagate across inherited layouts.
      const alignIds=(nodes,base)=>nodes.forEach((child,i)=>{child.id=base[i].id;if(child.children)alignIds(child.children,base[i].children);});
      alignIds(variant.children,root.children);
      (root.responsive ||= {})[bp]={width:variant.width,height:variant.height,children:variant.children};
    }
    if(name==='Table')root.designPreset='table';
    return root;
  }
  function position() {
    const elements=Object.values(State.get('elements')||{});
    return {x:24,y:elements.length?Math.max(...elements.map(n=>n.y+n.height))+24:24};
  }
  function grow(height) {
    if(State.get('activeBreakpointId')==='desktop')State.set('frameHeight',Math.max(State.get('frameHeight'),height));
  }
  function insert(name) {
    const root=native(name);Object.assign(root,position());for(const bp of ['tablet','mobile'])Object.assign(root.responsive[bp],{x:root.x,y:root.y});
    State.pushHistory();let added;
    State.runWithoutHistory(()=>{added=State.addElement(root);State.updateElementSilent(added.id,{...root,id:added.id});grow(root.y+root.height+24);});
    Canvas.renderAll();Canvas.selectElement(added.id);Canvas.zoomToSelection();UI.showToast(root.interactive?'Click content to edit · Alt-click selects the whole component':name==='Table'?'Table added — edit rows in Properties or double-click a cell':name+' added — double-click to edit its layers');
    return added.id;
  }
  function contactForm() {
    const {x,y}=position(), name=Forms.uniqueFormName(State.get('elements'));
    const base={fill:'#ffffff',color:ink,textColor:ink,borderColor:'#cbd5e1',borderWidth:0,cornerRadius:8,fontFamily:'Inter, system-ui',fontSize:14,formRef:name};
    const items=[node('form-container','Contact form',0,0,440,640,{formName:name,fill:'transparent',borderRadius:12,borderColor:'#dce2ea',padding:24}),text('Let’s talk',24,24,392,40,28,ink,600),text('Tell us about your next project.',24,72,392,28,14,muted),node('form-input','Full name',24,126,392,78,{...base,fieldLabel:'Full name',showFieldLabel:true,name:'full_name',placeholder:'Jane Smith'}),node('form-input','Email',24,222,392,78,{...base,fieldLabel:'Email address',showFieldLabel:true,name:'email',inputType:'email',placeholder:'jane@example.com'}),node('form-textarea','Message',24,318,392,142,{...base,fieldLabel:'Message',showFieldLabel:true,name:'message',placeholder:'How can we help?',rows:4}),node('form-checkbox','Send me occasional updates',24,484,392,32,{...base,checked:false}),node('form-button','Send message',24,544,392,48,{...base,fill:blue,color:'#ffffff',textColor:'#ffffff',buttonType:'submit',variant:'primary'})];
    items.unshift(rect('Form surface',0,0,440,640,'#ffffff',12));
    items.forEach(item=>{item.responsive={tablet:{x:x+item.x,y:y+item.y,width:item.width,height:item.height,fontSize:item.fontSize},mobile:{x:24+Math.min(item.x,20),y:y+item.y,height:item.height,fontSize:item.fontSize,width:item.type==='form-container'||item.label==='Form surface'?342:302}};item.x+=x;item.y+=y;});
    State.pushHistory();let added;
    State.runWithoutHistory(()=>{added=State.addElements(items);grow(y+664);});
    Canvas.renderAll();Canvas.selectElement(added[1].id);Canvas.zoomToSelection();UI.showToast('Contact form added — select any field to edit it');
    return added;
  }
  function previewNative(host,root) {
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox',`-8 -8 ${root.width+16} ${root.height+16}`);svg.style.cssText='width:100%;height:90px;display:block';svg.setAttribute('aria-hidden','true');
    function draw(n,ox=0,oy=0){if(n.visible===false)return;const children=n.autoLayout?.enabled?AutoLayout.layoutChildren(n):n.children;n={...n,x:ox+n.x,y:oy+n.y};let el;if(n.type==='text'){el=document.createElementNS(ns,'text');el.setAttribute('x',n.x);el.setAttribute('y',n.y+n.fontSize);el.setAttribute('font-size',n.fontSize);el.setAttribute('font-family','system-ui');el.setAttribute('font-weight',n.fontWeight);el.setAttribute('fill',n.textColor);el.textContent=n.text;}else{el=document.createElementNS(ns,n.type==='ellipse'?'ellipse':'rect');if(n.type==='ellipse'){el.setAttribute('cx',n.x+n.width/2);el.setAttribute('cy',n.y+n.height/2);el.setAttribute('rx',n.width/2);el.setAttribute('ry',n.height/2);}else{for(const k of ['x','y','width','height'])el.setAttribute(k,n[k]);el.setAttribute('rx',n.borderRadius||0);}el.setAttribute('fill',n.fill);}svg.appendChild(el);(children||[]).forEach(child=>draw(child,n.x,n.y));}(root.autoLayout?.enabled?AutoLayout.layoutChildren(root):root.children).forEach(n=>draw(n));host.appendChild(svg);
  }
  function section(forms,addField) {
    const section=document.createElement('section');section.className='comp-section';
    const title=document.createElement('h3');title.textContent=forms?'Form elements':'Presets';title.style.cssText='font:600 12px system-ui;margin:16px 12px 4px';section.appendChild(title);
    const hint=document.createElement('p');hint.textContent=forms?'Start with a complete form, or add individual controls.':'Populated examples. Every layer is editable.';hint.style.cssText='font:11px/1.5 system-ui;color:var(--text-secondary);margin:4px 12px 10px';section.appendChild(hint);
    const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 10px 12px';section.appendChild(grid);
    const entries=forms?Forms.PRESETS:names.map(comp=>({comp}));
    entries.forEach(p=>{
      const card=document.createElement('button');card.type='button';card.className='comp-card';card.dataset.comp=p.comp;card.dataset.search=p.comp.toLowerCase();card.title=p.comp==='DB field'?'Input with a variable binding — configure in Properties':'Add '+p.comp+' to canvas';card.style.cssText='min-width:0;overflow:hidden;padding:8px;border:1px solid var(--border);border-radius:9px;background:var(--surface);color:var(--text-primary);cursor:pointer;text-align:left';
      const art=document.createElement('div');art.style.cssText='height:90px;background:#f5f7fb;border-radius:5px;overflow:hidden;position:relative;pointer-events:none';art.inert=true;art.setAttribute('aria-hidden','true');card.appendChild(art);
      if(!forms)previewNative(art,native(p.comp));
      else if(p.comp==='Form') {const miniature=document.createElement('div');miniature.style.cssText='padding:9px 15px;font:600 9px system-ui;color:#172033';miniature.textContent='Let’s talk';for(const label of ['Full name','Email address','Message']){const field=document.createElement('div');field.textContent=label;field.style.cssText='background:white;border:1px solid #dce2ea;border-radius:3px;margin-top:5px;padding:3px;font:6px system-ui;color:#64748b';miniature.appendChild(field);}art.appendChild(miniature);}
      else {const sample=document.createElement('div');const scale=Math.min(0.65,110/p.w,74/p.h);sample.style.cssText=`position:absolute;left:8px;top:8px;width:${p.w}px;height:${p.h}px;transform:scale(${scale});transform-origin:top left`;Forms.renderFormElement(sample,{...clone(p.def),id:'preview-'+p.comp});sample.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));sample.querySelectorAll('input,select,textarea,button').forEach(n=>n.tabIndex=-1);art.appendChild(sample);}
      const label=document.createElement('span');label.textContent=p.comp==='Form'?'Contact form':p.comp==='DB field'?'Bound input':p.comp;label.style.cssText='display:block;font:500 11px system-ui;margin-top:8px';card.appendChild(label);
      card.onclick=()=>forms?(p.comp==='Form'?contactForm():addField(p.comp,p.def,p.w,p.h)):insert(p.comp);grid.appendChild(card);
    });return section;
  }
  function tablePanel(el,section) {
    const body=section.querySelector('.prop-section-body');body.replaceChildren();
    const hint=document.createElement('p');hint.textContent='Edit table rows here, or double-click the table to style individual cells.';hint.style.cssText='font:12px/1.5 system-ui;padding:0 12px';body.appendChild(hint);
    const button=document.createElement('button');button.textContent='Edit table data';button.id='preset-edit-table';button.style.cssText='margin:4px 12px 12px;padding:8px 12px';body.appendChild(button);button.onclick=()=>editTable(el.id);
  }
  function retainStyles(nodes, previous) {
    nodes.forEach(n => {
      const old=(previous||[]).find(p => n.tableCell
        ? p.tableCell?.row===n.tableCell.row && p.tableCell?.column===n.tableCell.column
        : !p.tableCell && p.label===n.label);
      if(!old)return;
      const geometry={x:n.x,y:n.y,width:n.width,height:n.height};
      const value=n.tableCell?{text:n.text,tableCell:n.tableCell}:{};
      Object.assign(n,old,geometry,value);
    });
  }
  function editTable(id) {
    const el=State.getElement(id);if(!el)return;
    const cells=el.children.filter(n=>n.tableCell);const rows=[];cells.forEach(n=>(rows[n.tableCell.row] ||= [])[n.tableCell.column]=n.text);
    const dialog=document.createElement('dialog');dialog.id='preset-table-dialog';dialog.style.cssText='width:min(680px,90vw);max-height:85vh;overflow:auto;padding:24px;border:1px solid #dce2ea;border-radius:12px;color:#172033;background:white;font:14px system-ui';
    const heading=document.createElement('h2');heading.textContent='Edit table data';dialog.appendChild(heading);const area=document.createElement('div');dialog.appendChild(area);
    function render(){area.replaceChildren();rows.forEach((row,r)=>{const line=document.createElement('div');line.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) auto;gap:8px;margin:12px 0';row.forEach((value,c)=>{const label=document.createElement('label');label.textContent=['Name','Role','Status'][c];label.style.cssText='font-size:11px';const input=document.createElement('input');input.value=value;input.style.cssText='box-sizing:border-box;width:100%;padding:9px;margin-top:4px;border:1px solid #cbd5e1;border-radius:5px';input.oninput=()=>rows[r][c]=input.value;label.appendChild(input);line.appendChild(label);});const remove=document.createElement('button');remove.textContent='Remove';remove.setAttribute('aria-label','Remove row '+(r+1));remove.onclick=()=>{rows.splice(r,1);render();};line.appendChild(remove);area.appendChild(line);});}
    render();const add=document.createElement('button');add.textContent='Add row';add.onclick=()=>{rows.push(['New member','Role','Active']);render();};dialog.appendChild(add);
    const save=document.createElement('button');save.textContent='Save table';save.style.cssText='margin:16px;padding:10px 16px;background:#3157d5;color:white;border:0;border-radius:6px';save.onclick=()=>{const current=State.getElement(id);if(!current){dialog.close();return;}const next=build('Table',current.width,rows);retainStyles(next.children,current.children);const responsive=clone(current.responsive||{});for(const bp of ['tablet','mobile']){const variant=build('Table',responsive[bp]?.width||342,rows);retainStyles(variant.children,responsive[bp]?.children);variant.children.forEach((n,i)=>{n.id=next.children[i].id;});responsive[bp]={...responsive[bp],height:variant.height,children:variant.children};}State.updateElement(id,{children:next.children,height:next.height,responsive});Canvas.renderAll();dialog.close();};dialog.appendChild(save);
    const close=document.createElement('button');close.textContent='Cancel';close.onclick=()=>dialog.close();dialog.appendChild(close);dialog.addEventListener('close',()=>dialog.remove());document.body.appendChild(dialog);dialog.showModal();
  }
  return {section,insert,contactForm,native,tablePanel,previewNative};
})();
