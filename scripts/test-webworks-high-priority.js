'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),crypto=require('crypto'),AdmZip=require('adm-zip'),{parse}=require('@babel/parser');
async function saveRaces(){
 const timers=[],writes=[],statuses=[];let current='A',release;
 const box={console:{log(){},warn(){},error(){}},window:{addEventListener(){}},navigator:{onLine:true},document:{getElementById(){return null;}},localStorage:{getItem(){return 'client';},setItem(){}},crypto,setTimeout(fn){timers.push(fn);return timers.length;},clearTimeout(){},State:{captureDocument(){return {version:3,pages:[{name:current}]};},getEditGeneration(){return 1;},get(){return null;}},fetch:async(url,opts)=>{writes.push({url,body:JSON.parse(opts.body)});if(release===true)await new Promise(resolve=>{release=resolve;});return {ok:true,json:async()=>({revision:99})};}};
 vm.createContext(box);vm.runInContext(fs.readFileSync('js/more-api-client.js','utf8')+';this.api=API;',box);box.api.init({base:'/api'});
 for(const change of [()=>{current='B';box.api.cloudSave.init('B',1);},()=>{box.api.cloudSave.disable();},()=>{box.api.auth.setToken('other-owner');},()=>{box.api.cloudSave.init('A',1);}]){
  box.api.cloudSave.init('A',1);const saving=box.api.cloudSave.push();change();timers.shift()();await saving;assert.equal(writes.length,0,'changed identity must fence capture and network writes');
 }
 current='A';box.api.cloudSave.init('A',1);release=true;const first=box.api.cloudSave.push();timers.shift()();while(typeof release!=='function')await new Promise(resolve=>setImmediate(resolve));
 box.api.cloudSave.init('A',7);release();await first;assert.equal(box.api.cloudSave.getRevision(),7,'old completion cannot acknowledge a reopened same-ID document');
 release=null;current='B';box.api.cloudSave.init('B',2);const normal=box.api.cloudSave.push();timers.shift()();await normal;assert.equal(writes.at(-1).url,'/api/files/B');assert.equal(writes.at(-1).body.data.pages[0].name,'B');assert.equal(box.api.cloudSave.getRevision(),99);
}
function nestedReact(){
 const render=require('../js/codegen-react').create({resolveElement:x=>x,componentName:()=> 'Outer',cssProperties:el=>['width: '+el.width+'px;','height: '+el.height+'px;'],geometryJsx:()=>'',svgMarkup:()=>'',linkProps:()=>({}),fillCss:()=> 'transparent'});
 const tree={type:'group',width:300,height:200,children:[{type:'group',width:200,height:100,x:10,y:20,autoLayout:{enabled:true},children:[{type:'group',width:100,height:50,children:[{type:'text',text:'NESTED_HEADING <safe>',width:50,height:20},{type:'image',src:'assets/photo.png',label:'Portrait',width:20,height:20}]}]},{type:'text',visible:false,text:'HIDDEN',width:10,height:10}]};
 const output=render(tree,{});parse(output,{sourceType:'module',plugins:['typescript','jsx']});
 assert(output.includes('NESTED_HEADING <safe>'));assert(output.includes('assets/photo.png'));assert(!output.includes('HIDDEN'));assert(output.includes('OuterGroup1Group1Text1'));assert(render.getCSS().includes('left: 10px'));assert(!/\bstyle\s*=/.test(output));
}
async function mixedExport(){
 const pages=[{id:'live',name:'Home',slug:'home',rawPageHtml:'<html><head></head><body>LIVE_CONTENT<a data-more-nav="canvas">Next</a></body></html>',elements:{},layerOrder:[]},{id:'canvas',name:'Canvas',slug:'canvas',elements:{text:{id:'text',type:'text',text:'CANVAS_CONTENT'}},layerOrder:['text']},{id:'empty',name:'Empty',slug:'empty',elements:{},layerOrder:[]}];
 const state={get:key=>({pages,fileName:'Mixed',activePageId:'live'})[key],getActivePageId:()=> 'live',getAllElements:()=>({}),getElement:()=>null,getLayerOrder:()=>[],_flushActivePage(){}};
 const box={CleanExport:require('../js/clean-export'),console,State:state,TextEncoder,TextDecoder,Uint8Array,Blob,atob,CodeGen:{generatePage(){assert.deepEqual(Array.from(state.getLayerOrder()),['text']);return '<html><head><style>.canvas{color:red}</style></head><body>'+state.getAllElements().text.text+'<script>window.canvasRuntime=true;</script></body></html>';}}};vm.createContext(box);vm.runInContext(fs.readFileSync('js/export-zip.js','utf8')+';this.exporter=ExportZip;',box);
 await assert.rejects(box.exporter.buildZipBlob('react',{scope:'full'}),error=>!!error.userMessage);
 const before=JSON.stringify(pages),blob=await box.exporter.buildZipBlob('html',{scope:'full',flatRoot:true});const zip=new AdmZip(Buffer.from(await blob.arrayBuffer()));
 for(const file of ['index.html','canvas.html','empty.html'])assert(zip.getEntry(file),'missing '+file);
 assert(zip.readAsText('index.html').includes('LIVE_CONTENT'));assert(zip.readAsText('index.html').includes('href="canvas.html"'));assert(zip.readAsText('canvas.html').includes('CANVAS_CONTENT'));assert(!zip.readAsText('canvas.html').includes('window.canvasRuntime'));assert(zip.getEntries().some(entry=>entry.entryName.endsWith('.js')&&zip.readAsText(entry).includes('window.canvasRuntime = true')));assert.equal(JSON.parse(zip.readAsText('meta/project.json')).pages.length,3);assert.equal(JSON.stringify(pages),before);
 const one=await box.exporter.buildZipBlob('html',{scope:'current',flatRoot:true});assert(!new AdmZip(Buffer.from(await one.arrayBuffer())).getEntry('canvas.html'));
}
(async()=>{await saveRaces();nestedReact();await mixedExport();console.log('Webworks high priorities: file/account/save-context fencing, recursive React output, and complete mixed-site ZIPs passed.');})().catch(error=>{console.error(error);process.exitCode=1;});
