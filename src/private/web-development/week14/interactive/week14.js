/* Trusted, fixed React examples. React/ReactDOM must be provided by approved host adapter. */
(function(){'use strict';
function mount(root,id,opts={}){
 const R=opts.React||window.React, D=opts.ReactDOM||window.ReactDOM;
 if(!R||!D||(!D.createRoot&&!D.render))throw Error('Approved React runtime required');
 if(!['I01','I02','I03','I04'].includes(id))throw Error('Unknown lab');
 const h=R.createElement;const section=document.createElement('section');section.className='wd14';root.replaceChildren(section);
 const el=(tag,text,parent=section)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;parent.append(n);return n};
 const defaults={fixture:'standard',props:'open',jsx:'heading',keys:'stable',reverse:false}; const state={...defaults};
 const allowed={fixture:['standard','empty','single'],props:['open','complete','custom'],jsx:['heading','fragment','zero','literal'],keys:['stable','index']};
 for(const [k,v] of Object.entries(opts.initialState||{})){if(allowed[k]?.includes(v)||k==='reverse'&&typeof v==='boolean')state[k]=v}
 const title={I01:'Component tree',I02:'Props flow',I03:'JSX-to-render preview',I04:'Stable-key list'}[id];el('h3',title);
 const change=()=>opts.onState?.({...state}); let control;let flip;
 function choose(label,key,choices){const lab=el('label',label+' ');const s=el('select',undefined,lab);for(const [v,t] of choices){const o=el('option',t,s);o.value=v} s.value=state[key];s.addEventListener('change',()=>{state[key]=s.value;if(key==='keys')state.reverse=false;draw();change()});control=s;}
 if(id==='I01')choose('Fixture','fixture',[['standard','Four tasks'],['empty','Empty'],['single','One task']]);
 if(id==='I02')choose('Parent prop set','props',[['open','Open'],['complete','Complete'],['custom','Custom label']]);
 if(id==='I03')choose('JSX example','jsx',[['heading','Heading and expression'],['fragment','Fragment'],['zero','Zero and logical AND'],['literal','Literal angle brackets']]);
 if(id==='I04'){choose('Key strategy','keys',[['stable','Stable ID'],['index','Array index']]);flip=el('button','Reverse records');flip.type='button';flip.onclick=()=>{state.reverse=!state.reverse;draw();change()};}
 const source=el('pre','');const sample=el('div',undefined);sample.className='sample';const result=el('pre','');const reset=el('button','Reset');reset.type='button';
 const modern=typeof D.createRoot==='function';const reactRoot=modern?D.createRoot(sample):null;
 const render=element=>{if(modern)reactRoot.render(element);else D.render(element,sample)};
 const Stat=({label,value})=>h('section',{className:'stat'},h('h4',null,label),h('p',null,value));
 const Summary=({records})=>h('div',{className:'stats'},h(Stat,{label:'All tasks',value:records.length}),h(Stat,{label:'Completed',value:records.filter(t=>t.done).length}),h(Stat,{label:'Remaining',value:records.filter(t=>!t.done).length}));
 const Badge=({done,label})=>h('span',null,label??(done?'Done':'Open'));
 const Panel=({children})=>h('section',null,h('h4',null,'Task status'),children);
 const tasks=[{id:101,title:'Read lesson',done:true},{id:102,title:'Practice JSX',done:false},{id:103,title:'Review notes',done:false},{id:104,title:'Check checklist',done:true}];
 const Rows=({mode,reverse})=>{const records=reverse?[...tasks.slice(0,3)].reverse():tasks.slice(0,3);return h('ul',{className:'rows'},records.map((t,i)=>h('li',{key:mode==='stable'?t.id:i,'data-record':t.id},h('label',null,`${t.id}: ${t.title} `,h('input',{defaultValue:'',maxLength:60,placeholder:'Fictional draft'})))))};
 let generation=0; let explanation=''; const observer=id==='I03'?new MutationObserver(()=>{result.textContent=explanation+'\nCommitted HTML: '+sample.innerHTML}):null;observer?.observe(sample,{childList:true,subtree:true,attributes:true,characterData:true});
 function draw(){if(id==='I01'){const records=state.fixture==='empty'?[]:state.fixture==='single'?tasks.slice(0,1):tasks;source.textContent='Dashboard\n└─ Summary\n   ├─ StatCard (All tasks)\n   ├─ StatCard (Completed)\n   └─ StatCard (Remaining)';render(h(Summary,{records}));result.textContent=`3 StatCard uses; 1 StatCard definition; ${records.length} records.`;}
 else if(id==='I02'){const props=state.props==='custom'?{done:false,label:'Review later'}:{done:state.props==='complete'};source.textContent=`<Panel><Badge done={${props.done}}${props.label?' label="Review later"':''} /></Panel>`;render(h(Panel,null,h(Badge,props)));result.textContent=JSON.stringify(props,null,2);}
 else if(id==='I03'){let jsx,element,explain;if(state.jsx==='heading'){jsx='<h2 className="title">Tasks: {2 + 2}</h2>';element=h('h2',{className:'title'},'Tasks: ',2+2);explain='createElement("h2", { className: "title" }, "Tasks: ", 4)'}else if(state.jsx==='fragment'){jsx='<><h2>Welcome</h2><p>Choose a task.</p></>';element=R.Fragment?h(R.Fragment,null,h('h2',null,'Welcome'),h('p',null,'Choose a task.')):h('p',null,'Fragment unavailable in this legacy runtime. Use the approved modern React runtime.');explain='Fragment groups two DOM children without a wrapper.'}else if(state.jsx==='zero'){jsx='<p>{0 && "Tasks"}</p>';element=h('p',null,0&&'Tasks');explain='The expression returns number 0, not false.'}else{jsx='<p>{"<draft>"}</p>';element=h('p',null,'<draft>');explain='String is rendered literally as text.'}source.textContent=jsx+'\n\n'+explain;explanation='Fixed React element description; not a live compiler.';render(element);result.textContent=explanation+'\nCommitted HTML: '+sample.innerHTML;}
 else {source.textContent=`records.map((task, index) =>\n  <Row key={${state.keys==='stable'?'task.id':'index'}} task={task} />\n)`;render(h(Rows,{key:state.keys+'-'+generation,mode:state.keys,reverse:state.reverse}));result.textContent=`Order: ${state.reverse?'103, 102, 101':'101, 102, 103'}\nDraft values stay in native input nodes. Compare IDs after reversing.`;}}
 reset.onclick=()=>{Object.assign(state,defaults);generation++;control.value=state[id==='I01'?'fixture':id==='I02'?'props':id==='I03'?'jsx':'keys'];draw();change()};draw();return {getState:()=>({...state}),reset:()=>reset.click(),destroy:()=>{observer?.disconnect();if(modern)reactRoot.unmount();else D.unmountComponentAtNode(sample);section.remove()}};
}
window.WebWeek14={mount};})();
