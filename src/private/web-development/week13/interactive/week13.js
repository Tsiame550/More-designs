(function(){'use strict';
const names={I01:'Type narrowing trace',I02:'Compiler error repair',I03:'Package/build pipeline',I04:'Runtime validation workbench'};
const sets={I01:{kind:['number','string'],step:['0','1','2']},I02:{case:['mismatch','union','optional'],variant:['broken','fixed'],revealed:['no','yes']},I03:{pipeline:['healthy','broken'],stage:['typecheck','lint','build','test']},I04:{fixture:['valid','empty','malformed','missing','wrong-type','duplicate','range','optional','extra']}};
const base={id:1,title:'Read',minutes:15,done:false};
const fixtures={valid:JSON.stringify([base,{id:2,title:'Practice',minutes:30,done:true}],null,2),empty:'[]',malformed:'[{',missing:JSON.stringify([{id:1,title:'Read',minutes:15}]),'wrong-type':JSON.stringify([{...base,minutes:'15'}]),duplicate:JSON.stringify([base,base]),range:JSON.stringify([{...base,minutes:1441}]),optional:JSON.stringify([{...base,note:5}]),extra:JSON.stringify([{...base,unrecognized:'discard'}])};
function mount(root,id,{initialState={},onState=()=>{}}={}){
 if(!Object.hasOwn(names,id))throw new RangeError('Unknown activity');
 const records=window.WebWeek13Records,runtime=window.WebWeek13Runtime;if(!records||!runtime)throw Error('Load fixed assets first');
 const defaults=Object.fromEntries(Object.entries(sets[id]).map(([k,v])=>[k,v[0]]));
 const clean=s=>({...defaults,...Object.fromEntries(Object.entries(sets[id]).filter(([k,v])=>v.includes(s?.[k])).map(([k])=>[k,s[k]]))});
 let state=clean(initialState),dead=false;const panel=document.createElement('section');panel.className='wd13';root.replaceChildren(panel);
 const el=(tag,text,parent=panel)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;parent.append(n);return n;};
 const title=el('h3',names[id]);const controls=el('div',undefined);controls.className='wd13-controls';const output=el('div',undefined);output.className='wd13-output';output.setAttribute('aria-live','polite');
 const selects={};function select(key,label,labels){const l=el('label',label,controls),s=el('select',undefined,l);for(const v of sets[id][key]){const o=el('option',labels?.[v]||v,s);o.value=v;}s.value=state[key];s.addEventListener('change',()=>{state[key]=s.value;if(id==='I02'&&key!=='revealed')state.revealed='no';if(id==='I01'&&key==='kind')state.step='0';render();});selects[key]=s;}
 function button(text,action){const b=el('button',text,controls);b.type='button';b.addEventListener('click',action);return b;}
 if(id==='I01'){select('kind','Input type');button('Previous step',()=>{state.step=String(Math.max(0,Number(state.step)-1));render();});button('Next step',()=>{state.step=String(Math.min(2,Number(state.step)+1));render();});}
 if(id==='I02'){select('case','Compiler example',{mismatch:'Mismatched assignment',union:'Union member access',optional:'Optional property'});select('variant','Source version');button('Reveal recorded compiler result',()=>{state.revealed='yes';render();});}
 if(id==='I03'){select('pipeline','Project scenario',{healthy:'Valid source',broken:'Type mismatch'});select('stage','Pipeline stage');}
 if(id==='I04'){select('fixture','JSON fixture',{valid:'Valid tasks',empty:'Empty collection',malformed:'Malformed JSON',missing:'Missing property','wrong-type':'String minutes',duplicate:'Duplicate IDs',range:'Out-of-range minutes',optional:'Invalid optional note',extra:'Extra property'});}
 button('Reset',()=>{state=clean({});render();});
 function render(){if(dead)return;for(const [k,s] of Object.entries(selects))s.value=state[k];output.replaceChildren();
 const add=(tag,text)=>el(tag,text,output);
 if(id==='I01'){const val=state.kind==='number'?15:' read ';const type=typeof val;const code='function describe(value: string | number): string {\n  if (typeof value === "number") {\n    return `${value.toFixed(1)} minutes`;\n  }\n  return value.trim().toUpperCase();\n}';add('pre',code);add('p','Actual input: '+JSON.stringify(val));add('p',['Declared type: string | number','typeof value === "number": '+String(type==='number')+'; narrowed branch: '+type,'Actual compiled JavaScript result: '+runtime.describe(val)][Number(state.step)]);add('p','Step '+(Number(state.step)+1)+' of 3. Branch visualization is explanatory; result uses compiled TypeScript.');}
 if(id==='I02'){const r=records.compiler[state.case+'-'+state.variant];add('p','Recorded compiler: '+records.version+' · fixed source, not live compilation.');add('pre',r.source);if(state.revealed==='yes'){add('p',r.exitCode===0?'PASS — exit code 0':'FAIL — exit code '+r.exitCode);add('pre',r.command+'\n'+r.output);}else add('p','Predict whether this version type-checks before revealing the recorded result.');}
 if(id==='I03'){const p=records.pipeline[state.pipeline];const r=p[state.stage];const list=add('ol');for(const [k,v] of Object.entries(p)){el('li',k+': '+(v.exitCode===null?'SKIPPED':v.exitCode===0?'PASS':'FAIL'),list);}add('p','Recorded local npm commands · tsc emits modules, not a Vite bundle.');add('pre',r.command+'\n'+r.output);}
 if(id==='I04'){const text=fixtures[state.fixture];add('pre',text);try{const tasks=runtime.parseTasks(text);add('p','ACCEPTED — '+tasks.length+' task(s)');add('pre',JSON.stringify({tasks,summary:runtime.summarize(tasks)},null,2));}catch(e){add('p','REJECTED — '+e.name+': '+e.message);}add('p','Actual compiled validator; only bounded fictional fixtures, no network or storage.');}
 onState({...state});}
 render();return {getState:()=>({...state}),reset(){state=clean({});render();},destroy(){dead=true;panel.remove();}};
}
window.WebWeek13=Object.freeze({mount});})();
