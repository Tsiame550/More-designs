/* Optional guided actions stay as editable choices until the user reviews and creates a draft. */
(function(root){
 'use strict';
 const names={slack:'Slack',airtable:'Airtable',notion:'Notion',github:'GitHub'};
 const style='border:0;background:none;padding:8px 0;color:inherit;text-align:left';
 function create(container,{onChange,onManage}){
  let items=[];
  const field=(tag,label)=>{
   const wrap=document.createElement('label');wrap.textContent=label;
   const control=document.createElement(tag);control.style.cssText=style+';display:block;width:100%';
   control.setAttribute('aria-label',label);wrap.appendChild(control);return {wrap,control};
  };
  const option=(value,label)=>{const item=document.createElement('option');item.value=value;item.textContent=label;return item;};
  function refreshConnections(){
   container.querySelectorAll('[data-extra-connection]').forEach(select=>{
    const item=items[Number(select.dataset.extraConnection)],host=MoreFlowGuided.hosts[item.destination];
    select.replaceChildren(option('','Choose later'));
    for(const row of window.moreFlowCredentials||[])if(row.hostname===host)select.appendChild(option(row.id,row.name));
    const saved=item.setup.credential_id||'';
    if(saved&&![...select.options].some(entry=>entry.value===saved))select.appendChild(option(saved,'Unavailable connection'));
    select.value=saved;
   });
  }
  function render(){
   container.replaceChildren();
   items.forEach((item,index)=>{
    const row=document.createElement('div');row.dataset.extraAction=String(index);let picker=null;
    const heading=document.createElement('strong');heading.textContent='Action '+(index+2);row.appendChild(heading);
    const goal=field('select','Goal for action '+(index+2));
    for(const [id,name] of Object.entries(MoreFlowGuided.goals))goal.control.appendChild(option(id,name));
    goal.control.value=item.goal;row.appendChild(goal.wrap);
    goal.control.addEventListener('change',()=>{
     item.goal=goal.control.value;
     if(!MoreFlowGuided.destinations[item.goal].includes(item.destination)){item.destination=MoreFlowGuided.destinations[item.goal][0];item.setup={};}
     render();onChange();
    });
    const destination=field('select','Service for action '+(index+2));
    for(const id of MoreFlowGuided.destinations[item.goal])destination.control.appendChild(option(id,names[id]));
    destination.control.value=item.destination;row.appendChild(destination.wrap);
    destination.control.addEventListener('change',()=>{item.destination=destination.control.value;item.setup={};render();onChange();});
    if(MoreFlowGuided.hosts[item.destination]){
     const connection=field('select','Connection for action '+(index+2));connection.control.dataset.extraConnection=String(index);
     connection.control.addEventListener('change',()=>{item.setup.credential_id=connection.control.value;picker?.reset();onChange();});row.appendChild(connection.wrap);
    }else{
     const note=document.createElement('p');note.textContent='Uses your connected Slack workspace.';row.appendChild(note);
    }
    for(const definition of MoreFlowGuided.fields[item.destination]){
     const input=field('input',definition.label+' for action '+(index+2));
     input.control.dataset.extraField=definition.key;
     input.control.value=item.setup[definition.key]||'';input.control.placeholder=definition.hint;
     input.control.maxLength=150;input.control.pattern=definition.pattern.replace(/-\]/g,'\\-]');
     input.control.addEventListener('input',()=>{item.setup[definition.key]=input.control.value;if(definition.key==='base_id'){item.setup.table_id='';const table=row.querySelector('[data-extra-field="table_id"]');if(table)table.value='';picker?.reset();}onChange();});row.appendChild(input.wrap);
    }
    if(item.destination==='airtable'){const note=document.createElement('p');note.textContent='The starter uses Name, Email and Message columns. Match them to your table in the manual editor before a real test.';row.appendChild(note);}
    if(MoreFlowDestinationPicker.kinds[item.destination]){
     const pickerContainer=document.createElement('div');row.appendChild(pickerContainer);
     picker=MoreFlowDestinationPicker.mount(pickerContainer,{
      getSelection:()=>({credentialId:item.setup.credential_id||'',kind:MoreFlowDestinationPicker.kinds[item.destination],baseId:item.destination==='airtable'?item.setup.base_id||'':undefined}),
      onPick:choice=>{
       for(const key of ['owner','repository','parent_page_id','base_id','table_id','channel']){
        const input=row.querySelector('[data-extra-field="'+key+'"]');
        if(input&&typeof choice[key]==='string'){item.setup[key]=choice[key];input.value=choice[key];}
       }
       if(choice.kind==='airtable_create'&&!choice.table_id){item.setup.table_id='';row.querySelector('[data-extra-field="table_id"]').value='';}
       onChange();
      }
     });
    }
    const controls=document.createElement('div');controls.style.cssText='display:flex;gap:18px;flex-wrap:wrap';
    function button(label,handler,disabled=false){
     const button=document.createElement('button');button.type='button';button.textContent=label;button.style.cssText=style;
     button.setAttribute('aria-label',label+' action '+(index+2));button.disabled=disabled;button.addEventListener('click',handler);controls.appendChild(button);
    }
    button('Manage connections',()=>onManage(item.destination));
    button('Move up',()=>{[items[index-1],items[index]]=[items[index],items[index-1]];render();onChange();},index===0);
    button('Move down',()=>{[items[index+1],items[index]]=[items[index],items[index+1]];render();onChange();},index===items.length-1);
    button('Remove',()=>{items.splice(index,1);render();onChange();});
    row.appendChild(controls);container.appendChild(row);
   });
   refreshConnections();
  }
  return {
   get:()=>JSON.parse(JSON.stringify(items)),
   add(){if(items.length>=4)return;items.push({goal:'notify',destination:'slack',setup:{}});render();onChange();},
   set(values=[]){
    if(!Array.isArray(values)||values.length>4)throw Error('Invalid guided action list');
    items=values.map(value=>{
     MoreFlowGuided.build({...value,trigger:'manual',additionalActions:[]});
     const setup={};
     for(const key of ['credential_id',...MoreFlowGuided.fields[value.destination].map(field=>field.key)])
      if(typeof value.setup?.[key]==='string')setup[key]=value.setup[key];
     return {goal:value.goal,destination:value.destination,setup};
    });render();onChange();
   },
   refreshConnections
  };
 }
 root.MoreFlowGuidedActions={create};
})(window);
