/* Fixed fictional in-memory records. Shared pure logic for Node and the browser. */
(function(){
'use strict';
const tasks=[{id:1,title:'Read lesson',minutes:15,done:true},{id:2,title:'Practice Node',minutes:30,done:false}];
const teams=[{id:1,name:'Reading club'},{id:2,name:'Workshop'}];
function json(status,value,extra={}){return {status,headers:{'Content-Type':'application/json; charset=utf-8',...extra},body:JSON.stringify(value)};}
function route(method,target){
 let path;try{path=new URL(target,'http://localhost').pathname;}catch{return json(400,{error:'Invalid target'});}
 const values={'/health':{status:'ok'},'/tasks':tasks,'/teams':teams};
 if(!Object.hasOwn(values,path))return json(404,{error:'Not found'});
 if(method!=='GET')return json(405,{error:'Method not allowed'},{Allow:'GET'});
 return json(200,values[path]);
}
const api=Object.freeze({route});
if(typeof module==='object'&&module.exports)module.exports=api;
else globalThis.WebWeek17Routing=api;
})();
