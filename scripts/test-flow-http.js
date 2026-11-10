'use strict';
const assert=require('node:assert/strict');
const {httpAction,allowedUrl,isPrivate}=require('../src/lib/flowHttpAction');
const engine=require('../js/flow-engine');
async function main(){
  for(const ip of ['127.0.0.1','10.0.0.1','192.168.2.3','169.254.169.254','172.20.2.1','::1','fd00::1'])
    assert.equal(isPrivate(ip),true,'Expected blocked address: '+ip);
  assert.equal(isPrivate('8.8.8.8'),false);
  for(const input of ['http://example.com/hook','https://localhost/path',
    'https://example.com:8443','https://example.com.evil.test/hook',
    'https://name:secret@example.com/hook']){
    assert.throws(()=>allowedUrl(input,'example.com'));
  }
  const workflow={nodes:[
    {id:'t',type:'trigger',config:{}},
    {id:'r',type:'http',config:{url:'https://example.com/hook',body:'{"name":"{{name}}"}',output:'reply'}},
    {id:'l',type:'log',config:{message:'{{reply.ok}}'}}
  ],edges:[{from:'t',to:'r'},{from:'r',to:'l'}]};
  engine.validate(workflow);
  const run=await engine.run(workflow,{name:'More'},{httpAction:(node,data,interpolate)=>
    httpAction(node,data,interpolate,{
      allowlist:'example.com',
      lookup:async()=>[{address:'8.8.8.8'}],
      fetch:async(url,opts)=>{
        assert.equal(url,'https://example.com/hook');
        assert.equal(opts.redirect,'error');
        assert.deepEqual(JSON.parse(opts.body),{name:'More'});
        return {ok:true,status:200,headers:{get:()=>null},body:new Response('{ "ok":true }').body};
      }
    })
  });
  assert.equal(run.status,'success');
  assert.deepEqual(run.logs,['true']);
  const failed=await engine.run(workflow,{name:'More'});
  assert.equal(failed.status,'failed');
  assert.match(failed.error,/cloud execution/);
  await assert.rejects(()=>httpAction(workflow.nodes[1],{name:'More'},engine.interpolate,{
    allowlist:'example.com',
    lookup:async()=>[{address:'127.0.0.1'}],
    fetch:async()=>{throw Error('Must not call network');}
  }),/blocked address/);
  // Additional connector methods and headers share the same SSRF protections.
  for(const method of ['GET','POST','PUT','PATCH']){
    let request;
    const config={method,url:'https://example.com/hook',
      headers:'{"Accept":"application/json"}',body:'{"name":"{{name}}"}'};
    const value=await httpAction({config},{name:'More'},engine.interpolate,{
      allowlist:'example.com',lookup:async()=>[{address:'8.8.8.8'}],
      fetch:async(url,opts)=>{
        request=opts;
        return {ok:true,status:200,headers:{get:()=>null},body:new Response('{ "ok":true }').body};
      }
    });
    assert.equal(value.ok,true);
    assert.equal(request.method,method);
    assert.equal(request.headers.accept,'application/json');
    if(method==='GET')assert.equal(request.body,undefined);
    else assert.deepEqual(JSON.parse(request.body),{name:'More'});
  }
  await assert.rejects(()=>httpAction({config:{
    method:'GET',url:'https://example.com',headers:'{"Authorization":"Bearer test"}'
  }},{},engine.interpolate,{
    allowlist:'example.com',lookup:async()=>[{address:'8.8.8.8'}],
    fetch:async()=>{throw Error('Network must not be called');}
  }),/Unsupported HTTP header/);
  console.log('MORE Flow HTTP integration unit tests passed.');
}
main().catch(err=>{console.error(err);process.exitCode=1;});
