'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../js/ai-canvas-agent.js'),'utf8');
function setup(plans){
 let state={activePageId:'one',elements:{},layerOrder:[],frameWidth:600,frameHeight:500,rawPageHtml:null,selectedElementIds:[]};const history=[],stored=new Map(),requests=[];
 const State={get:k=>state[k],set:(k,v)=>state[k]=v,peekElements:()=>state.elements,getLayerOrder:()=>state.layerOrder.slice(),getSelectedIds:()=>state.selectedElementIds,pushHistory:()=>history.push(structuredClone(state)),runWithoutHistory:fn=>fn(),markDirty:()=>{},selectElement:()=>{},undo:()=>{state=history.pop();},getActivePage:()=>null};
 let i=0;const box={console,State,location:{origin:'http://test',hash:'#one'},sessionStorage:{getItem:k=>stored.get(k)||null,setItem:(k,v)=>stored.set(k,v)},localStorage:{getItem:()=>null},crypto:require('node:crypto').webcrypto,AbortSignal,fetch:async(url,opts)=>{requests.push(JSON.parse(opts.body));let plan=plans[i++];if(typeof plan==='function')plan=plan(state);if(plan instanceof Error)throw plan;return{ok:true,json:async()=>({text:JSON.stringify(plan)})};}};box.globalThis=box;vm.createContext(box);vm.runInContext(source,box);return{agent:box.AICanvasAgent,State,requests,history,state:()=>state};
}
const edit=actions=>({mode:'edit',actions});const create=(ref,type,props,other={})=>({tool:'create_element',ref,type,props,...other});
(async()=>{
 const fixture=setup([
 edit([{tool:'set_page_background',color:'green'}]),
 edit([create('button','button',{label:'Green button',fill:'#008000',text:'Go',width:150,height:48},{anchor:'bottom-left',margin:20})]),
 edit([{tool:'move_element',target:{last:true},anchor:'top-right',margin:12}]),
 edit([create('outer','rect',{label:'Large rectangle',x:100,y:80,width:300,height:260}),create('inner','rect',{label:'Small rectangle',width:80,height:60,x:25,y:30},{parent:'outer'})]),
 edit([{tool:'update_element',target:{label:'missing'},props:{fill:'red'}}]),
 edit([create('bad','rect',{width:NaN})]),
 ]);
 await fixture.agent.execute('Make the background green');assert.equal(Object.values(fixture.state().elements)[0].fill,'green');
 await fixture.agent.execute('Place a green button bottom left');let button=Object.values(fixture.state().elements).find(n=>n.label==='Green button');assert.equal(button.x,20);assert.equal(button.y,432);assert.equal(button.children[0].text,'Go');
 await fixture.agent.execute('Move that button to the top right');button=Object.values(fixture.state().elements).find(n=>n.label==='Green button');assert.equal(button.x,438);assert.equal(button.y,12);
 const before=fixture.history.length;await fixture.agent.execute('Big rectangle with a small one inside');assert.equal(fixture.history.length,before+1,'one undo step per request');let outer=Object.values(fixture.state().elements).find(n=>n.label==='Large rectangle');assert.equal(outer.type,'frame');assert.equal(outer.children[0].x,25);assert.equal(outer.children[0].label,'Small rectangle');
 const saved=JSON.stringify(fixture.state());await assert.rejects(()=>fixture.agent.execute('Change missing'),/identify/);assert.equal(JSON.stringify(fixture.state()),saved);
 await assert.rejects(()=>fixture.agent.execute('Invalid geometry'),/Invalid/);assert.equal(JSON.stringify(fixture.state()),saved);
 fixture.State.undo();assert.ok(!Object.values(fixture.state().elements).some(n=>n.label==='Large rectangle'),'undo removes both nested shapes together');
 const ambiguous=setup([edit([{tool:'update_element',target:{label:'Box'},props:{fill:'green'}}])]);ambiguous.state().elements={a:{id:'a',label:'Box',type:'rect',x:0,y:0,width:30,height:30},b:{id:'b',label:'Box',type:'rect',x:40,y:0,width:30,height:30}};await assert.rejects(()=>ambiguous.agent.execute('Make the box green'),/More than one/);assert.equal(ambiguous.history.length,0);
 const locked=setup([edit([{tool:'update_element',target:{id:'a'},props:{fill:'green'}}])]);locked.state().elements={a:{id:'a',label:'Locked',locked:true,type:'rect',x:0,y:0,width:30,height:30}};await assert.rejects(()=>locked.agent.execute('Make it green'),/locked/);
 const design=n=>({mode:'design',actions:[{tool:'replace_page',width:600,height:800,background:'#fff',elements:Array.from({length:9},(_,i)=>({ref:'part-'+i,type:i%2?'rect':'text',props:{x:(i*73+n*31)%480,y:(i*117+n*59)%680,width:70+n*13,height:35+n*9,text:'Fresh '+n}}))}]});
 const repeated=setup([design(1),design(2),design(3),design(1),design(4),design(1),design(2),design(3)]);
 for(let i=0;i<4;i++)await repeated.agent.execute('Create another original design');assert.equal(repeated.requests.length,5,'fourth repeated layout is retried, not cycled after three');assert.ok(JSON.parse(repeated.requests[4].messages.at(-1).content).retry);
 const last=JSON.stringify(repeated.state());await assert.rejects(()=>repeated.agent.execute('Another design'),/repeated/);assert.equal(JSON.stringify(repeated.state()),last,'repeated designs never replace the canvas');
 const covered=setup([edit([{tool:'set_page_background',color:'#008000'}])]);covered.state().elements={cover:{id:'cover',type:'frame',x:0,y:0,width:600,height:500,fill:'#fff',fillType:'linear',children:[]}};covered.state().layerOrder=['cover'];await covered.agent.execute('Background green');assert.equal(covered.state().elements.cover.fill,'#008000');assert.equal(covered.state().elements.cover.fillType,'solid');
 const atomic=setup([edit([create('first','rect',{label:'First'}),{tool:'update_element',target:{id:'missing'},props:{fill:'green'}}])]);await assert.rejects(()=>atomic.agent.execute('Two edits'),/identify/);assert.equal(Object.keys(atomic.state().elements).length,0,'no partial edits if later tool fails');assert.equal(atomic.history.length,0);
 const stale=setup([state=>{state.frameWidth=800;return edit([{tool:'set_page_background',color:'green'}]);}]);await assert.rejects(()=>stale.agent.execute('Background green'),/canvas changed/);assert.equal(stale.history.length,0,'concurrent edits are not overwritten');assert.equal(Object.keys(stale.state().elements).length,0);
 const unverifiable=setup([edit([create('box','rect',{label:'Box'})])]);const realSet=unverifiable.State.set;unverifiable.State.set=(key,value)=>{realSet(key,value);if(key==='elements')value.unexpected={id:'unexpected',type:'rect',x:0,y:0,width:1,height:1};};await assert.rejects(()=>unverifiable.agent.execute('Add a box'),/restored/);assert.equal(Object.keys(unverifiable.state().elements).length,0,'verification failure rolls back the whole request');
 const failure=setup([new Error('provider offline')]);await assert.rejects(()=>failure.agent.execute('Design a page'),/offline/);assert.equal(failure.history.length,0,'no canned fallback on provider failure');
 console.log('Canvas agent: unselected background/button/nesting, follow-up targets, single undo, ambiguity/locks, atomic validation, four designs beyond three attempts, duplicate retries and provider failures passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
