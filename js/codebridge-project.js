/* Codebridge's text project filesystem. No host filesystem or shell access. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CodebridgeProject=api;})(globalThis,function(){
  'use strict';
  const CORE=['index.html','style.css','script.js'];
  function path(value){
    const name=String(value||'').trim().replace(/\\/g,'/').replace(/^\.\//,'');
    if(!name||name.length>240||name.split('/').some(part=>!part||part==='.'||part==='..'||!/^[-\w.]+$/.test(part)))throw new Error('Use letters, numbers, dots, dashes and folders separated by /.');
    return name;
  }
  function normalize(data){
    const files=Object.create(null),folders=[];
    if(data&&data.files&&typeof data.files==='object'&&!Array.isArray(data.files))Object.entries(data.files).forEach(([key,text])=>{try{const name=path(key);if(!CORE.includes(name)&&typeof text==='string')files[name]=text;}catch(_){}});
    if(Array.isArray(data&&data.folders))data.folders.forEach(key=>{try{const name=path(key);if(!CORE.includes(name)&&!Object.hasOwn(files,name)&&!folders.includes(name))folders.push(name);}catch(_){}});
    return {files,folders};
  }
  function entries(doc){return Object.assign(Object.create(null),{'index.html':doc.html||'','style.css':doc.css||'','script.js':doc.js||''},doc.files||{});}
  function read(doc,name){const files=entries(doc);if(!Object.hasOwn(files,name))throw new Error('File not found: '+name);return files[name];}
  function write(doc,name,text){name=path(name);const key=name==='index.html'?'html':name==='style.css'?'css':name==='script.js'?'js':null;if(key)doc[key]=String(text);else doc.files[name]=String(text);}
  function directories(doc){const result=new Set(doc.folders||[]);Object.keys(entries(doc)).forEach(name=>{const parts=name.split('/');parts.pop();while(parts.length){result.add(parts.join('/'));parts.pop();}});return result;}
  function available(doc,name){const files=entries(doc);if(Object.hasOwn(files,name)||directories(doc).has(name))throw new Error('A file or folder already uses that path.');const parts=name.split('/');parts.pop();while(parts.length){if(Object.hasOwn(files,parts.join('/')))throw new Error('A parent path is a file.');parts.pop();}}
  function relative(source,target){const from=source.split('/');from.pop();const to=target.split('/');while(from.length&&to.length&&from[0]===to[0]){from.shift();to.shift();}return '../'.repeat(from.length)+to.join('/');}
  function resolve(source,value){if(!value||/^(?:[a-z][\w+.-]*:|\/\/|#)/i.test(value))return null;try{const url=new URL(value,'https://project.invalid/'+source);return {name:decodeURIComponent(url.pathname.slice(1)),suffix:url.search+url.hash};}catch(_){return null;}}
  function create(doc,name,folder=false){name=path(name);available(doc,name);if(folder)doc.folders.push(name);else write(doc,name,'');return name;}
  function remove(doc,name){name=path(name);if(CORE.includes(name))throw new Error('Keep the entry files; clear their contents or create another page instead.');const files=entries(doc);if(!Object.hasOwn(files,name)&&!directories(doc).has(name))throw new Error('Path not found.');Object.keys(doc.files).forEach(key=>{if(key===name||key.startsWith(name+'/'))delete doc.files[key];});doc.folders=doc.folders.filter(key=>key!==name&&!key.startsWith(name+'/'));}
  function move(doc,source,target){
    source=path(source);target=path(target);if(CORE.includes(source))throw new Error('The entry files keep their names.');if(target.startsWith(source+'/'))throw new Error('A folder cannot move inside itself.');available(doc,target);
    const old=entries(doc),mapping=new Map();Object.keys(old).forEach(name=>{if(name===source||name.startsWith(source+'/'))mapping.set(name,target+name.slice(source.length));});
    if(!mapping.size&&!directories(doc).has(source))throw new Error('Path not found.');
    const transformed=Object.create(null);
    Object.entries(old).forEach(([name,text])=>{
      const next=mapping.get(name)||name;
      function rewrite(value){const ref=resolve(name,value);if(!ref||!Object.hasOwn(old,ref.name))return value;return relative(next,mapping.get(ref.name)||ref.name)+ref.suffix;}
      if(/\.html?$/i.test(name))text=text.replace(/\b(href|src|action)(\s*=\s*)(["'])([^"']*)\3/gi,(_,key,space,quote,value)=>key+space+quote+rewrite(value)+quote);
      if(/\.css$/i.test(name))text=text.replace(/url\(\s*(["']?)([^)'"\s]+)\1\s*\)/gi,(_,quote,value)=>'url('+quote+rewrite(value)+quote+')').replace(/(@import\s+)(["'])([^"']+)\2/gi,(_,prefix,quote,value)=>{const ref=resolve(name,value);if(!ref||!Object.hasOwn(old,ref.name))return prefix+quote+value+quote;let next=relative(mapping.get(name)||name,mapping.get(ref.name)||ref.name)+ref.suffix;if(!next.startsWith('.'))next='./'+next;return prefix+quote+next+quote;});
      if(/\.m?js$/i.test(name))text=text.replace(/(\bfrom\s*|\bimport\s*\(?\s*)(["'])([^"']+)\2/g,(_,prefix,quote,value)=>{const ref=resolve(name,value);if(!ref||!Object.hasOwn(old,ref.name))return prefix+quote+value+quote;let next=relative(mapping.get(name)||name,mapping.get(ref.name)||ref.name)+ref.suffix;if(!next.startsWith('.'))next='./'+next;return prefix+quote+next+quote;});
      transformed[next]=text;
    });
    doc.files=Object.create(null);Object.entries(transformed).forEach(([name,text])=>write(doc,name,text));
    doc.folders=doc.folders.map(name=>name===source||name.startsWith(source+'/')?target+name.slice(source.length):name);
    return mapping;
  }
  function starter(name){const title=name.split('/').pop().replace(/\.html?$/i,'').replace(/[-_]/g,' ');return '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>'+title+'</title>\n  <link rel="stylesheet" href="'+relative(name,'style.css')+'">\n</head>\n<body>\n  <nav><a href="'+relative(name,'index.html')+'">Home</a></nav>\n  <main>\n    <h1>'+title+'</h1>\n    <p>Your new page starts here.</p>\n  </main>\n  <script src="'+relative(name,'script.js')+'"><\/script>\n</body>\n</html>\n';}
  function language(name){return /\.css$/i.test(name)?'css':/\.(?:js|mjs)$/i.test(name)?'js':/\.(?:html?|svg)$/i.test(name)?'html':'text';}
  function command(doc,input,cwd=''){
    const tokens=String(input).match(/"[^"]*"|'[^']*'|\S+/g)||[];const args=tokens.map(value=>value.replace(/^(["'])(.*)\1$/,'$2')),cmd=args.shift();
    const at=value=>{const url=new URL(value||'.','https://project.invalid/'+(cwd?cwd+'/':''));const name=decodeURIComponent(url.pathname.slice(1)).replace(/\/$/,'');return name?path(name):'';};
    let output='',changed=false;
    if(!cmd)return {output,cwd,changed};
    if(cmd==='help')output='Project commands: pwd, ls [folder], cd folder, cat file, touch file, mkdir folder, mv old new, rm path, clear. This is not a system shell; Node/npm require a separate runtime.';
    else if(cmd==='pwd')output='/project'+(cwd?'/'+cwd:'');
    else if(cmd==='clear')return {output:'',cwd,changed,clear:true};
    else if(cmd==='ls'){const prefix=at(args[0]);if(prefix&&!directories(doc).has(prefix))throw new Error('Folder not found.');output=[...new Set([...Object.keys(entries(doc)),...directories(doc)].filter(name=>!prefix||name.startsWith(prefix+'/')).map(name=>(prefix?name.slice(prefix.length+1):name).split('/')[0]))].sort().join('\n')||'(empty folder)';}
    else if(cmd==='cd'){const next=at(args[0]||'/');if(next&&!directories(doc).has(next))throw new Error('Folder not found.');cwd=next;}
    else if(cmd==='cat'){if(args.length!==1)throw new Error('Usage: cat path');output=read(doc,at(args[0]));}
    else if(cmd==='touch'||cmd==='mkdir'){if(args.length!==1)throw new Error('Usage: '+cmd+' path');const name=at(args[0]);if(cmd==='touch'&&Object.hasOwn(entries(doc),name))return {output:'File already exists.',cwd,changed};create(doc,name,cmd==='mkdir');changed=true;}
    else if(cmd==='mv'){if(args.length!==2)throw new Error('Usage: mv old new');move(doc,at(args[0]),at(args[1]));changed=true;}
    else if(cmd==='rm'){if(args.length!==1)throw new Error('Usage: rm path');remove(doc,at(args[0]));changed=true;}
    else throw new Error('Unsupported command: '+cmd+'. Type help. Node/npm and OS commands need a separate runtime.');
    return {output,cwd,changed};
  }
  function compile(html,files,page,options={}){
    const dom=new DOMParser().parseFromString(html,'text/html');
    const firstProjectScript=dom.head.querySelector('script');
    (options.libraries||[]).forEach(library=>{
      const selector=library.type==='css'?'link[href]':'script[src]',attribute=library.type==='css'?'href':'src';
      if(Array.from(dom.querySelectorAll(selector)).some(node=>node.getAttribute(attribute)===library.url))return;
      const node=dom.createElement(library.type==='css'?'link':'script');node.setAttribute(attribute,library.url);if(library.type==='css')node.rel='stylesheet';
      if(firstProjectScript&&library.type!=='css')dom.head.insertBefore(node,firstProjectScript);else dom.head.appendChild(node);
    });
    function asset(source,value){const ref=resolve(source,value);if(ref&&Object.hasOwn(files,ref.name)&&/\.svg$/i.test(ref.name))return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(files[ref.name]);return value;}
    function css(text,source,seen=new Set()){
      if(seen.has(source))return '/* Circular CSS import omitted: '+source+' */';seen=new Set(seen);seen.add(source);
      return text.replace(/@import\s+(?:url\(\s*)?(["'])([^"']+)\1\s*\)?\s*([^;]*);/gi,(all,quote,value,media)=>{const ref=resolve(source,value);if(!ref||!Object.hasOwn(files,ref.name))return all;const result=css(files[ref.name],ref.name,seen);return media.trim()?'@media '+media+'{'+result+'}':result;}).replace(/url\(\s*(["']?)([^)'"\s]+)\1\s*\)/gi,(_,quote,value)=>'url("'+asset(source,value)+'")');
    }
    dom.querySelectorAll('link[rel=stylesheet][href]').forEach(node=>{const ref=resolve(page,node.getAttribute('href'));if(!ref||!Object.hasOwn(files,ref.name))return;const style=dom.createElement('style');if(node.media)style.media=node.media;style.textContent=css(files[ref.name],ref.name).replace(/<\/style/gi,'<\\/style');node.replaceWith(style);});
    dom.querySelectorAll('style').forEach(node=>{node.textContent=css(node.textContent,page);});
    function moduleURL(name,parents=new Set()){
      if(parents.has(name))return 'data:text/javascript,'+encodeURIComponent('throw new Error("Circular local module imports require a build runtime.");');
      const seen=new Set(parents);seen.add(name);
      const text=files[name].replace(/(\bfrom\s*|\bimport\s*\(?\s*)(["'])([^"']+)\2/g,(all,prefix,quote,value)=>{const ref=resolve(name,value);return ref&&Object.hasOwn(files,ref.name)?prefix+quote+moduleURL(ref.name,seen)+quote:all;});
      return 'data:text/javascript;charset=utf-8,'+encodeURIComponent(text+'\n//# sourceURL=codebridge/'+name).replace(/'/g,'%27');
    }
    dom.querySelectorAll('script[src]').forEach(node=>{
      const ref=resolve(page,node.getAttribute('src'));if(!ref||!Object.hasOwn(files,ref.name))return;
      node.removeAttribute('integrity');node.removeAttribute('crossorigin');
      if(node.type==='module'||/\.mjs$/i.test(ref.name)){node.type='module';node.src=moduleURL(ref.name);}
      else{node.removeAttribute('src');node.textContent=files[ref.name].replace(/<\/script/gi,'<\\/script')+'\n//# sourceURL=codebridge/'+ref.name;}
    });
    dom.querySelectorAll('img[src],source[src],video[poster]').forEach(node=>{const key=node.hasAttribute('poster')?'poster':'src';node.setAttribute(key,asset(page,node.getAttribute(key)));});
    if(options.bridge){const bridge=dom.createElement('script');bridge.textContent=options.bridge;dom.head.prepend(bridge);}
    if(options.navigation){
      const script=dom.createElement('script');
      script.textContent='('+function(project,page,hash){
        const local=value=>{try{const url=new URL(value,'https://project.invalid/'+page);return url.origin==='https://project.invalid'?{path:decodeURIComponent(url.pathname.slice(1)),hash:url.hash}:null;}catch(_){return null;}};
        document.addEventListener('click',event=>{const link=event.target.closest('a[href]');if(!link||event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||link.hasAttribute('download')||link.target==='_blank')return;const value=link.getAttribute('href');if(value.startsWith('#'))return;const target=local(value);if(target&&Object.hasOwn(project,target.path)&&/\.html?$/i.test(target.path)){event.preventDefault();parent.postMessage({source:'cb-navigate',path:target.path,hash:target.hash},'*');}});
        const originalFetch=window.fetch.bind(window);window.fetch=function(input,init){const target=typeof input==='string'?local(input):null;if(target&&Object.hasOwn(project,target.path)&&(!init||!init.method||init.method.toUpperCase()==='GET'))return Promise.resolve(new Response(project[target.path],{headers:{'Content-Type':/\.json$/i.test(target.path)?'application/json':'text/plain'}}));return originalFetch(input,init);};
        if(hash)document.addEventListener('DOMContentLoaded',()=>{try{document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();}catch(_){}});
      }.toString()+')('+JSON.stringify(files).replace(/</g,'\\u003c')+','+JSON.stringify(page)+','+JSON.stringify(options.hash||'')+');';
      dom.head.insertBefore(script,dom.head.querySelector('script')?.nextSibling||dom.head.firstChild);
    }
    return '<!DOCTYPE html>\n'+dom.documentElement.outerHTML;
  }
  return {CORE,path,normalize,entries,read,write,directories,create,remove,move,relative,resolve,starter,language,command,compile};
});
