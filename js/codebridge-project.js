/* Codebridge's text project filesystem. No host filesystem or shell access. */
(/** Initialize the codebridge project module in its private scope. */ function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CodebridgeProject=api;})(globalThis,/** Build a result with CORE, path, normalize, entries, read, write. */ function(){
  'use strict';
  const CORE=['index.html','style.css','script.js'];
  /**
   * Validate a relative project path. Reject traversal, empty segments, absolute paths and unsupported
   * characters before a filesystem mutation.
   *
   * @param {string} value Candidate relative project path.
   * @returns {string} Validated path.
   * @throws {Error} If the path is absolute, traverses parents, or contains unsupported segments.
   */
  function path(value){
    const name=String(value||'').trim().replace(/\\/g,'/').replace(/^\.\//,'');
    if(!name||name.length>240||name.split('/').some(/** Exclude part or check part against . or check part against .. or exclude test. */ part=>!part||part==='.'||part==='..'||!/^[-\w.]+$/.test(part)))throw new Error('Use letters, numbers, dots, dashes and folders separated by /.');
    return name;
  }
  /**
   * Copy valid additional text files and explicit folders from saved data; omit invalid paths and collisions
   * with managed entry files.
   *
   * @param {Object} data Stored project record.
   * @returns {{files: Object<string,string>, folders: string[]}} Valid additional file data.
   */
  function normalize(data){
    const files=Object.create(null),folders=[];
    if(data&&data.files&&typeof data.files==='object'&&!Array.isArray(data.files))Object.entries(data.files).forEach(/** Update files.name from Object.entries. */ ([key,text])=>{try{const name=path(key);if(!CORE.includes(name)&&typeof text==='string')files[name]=text;}catch(_){}});
    if(Array.isArray(data&&data.folders))data.folders.forEach(/** Apply path to this entry. */ key=>{try{const name=path(key);if(!CORE.includes(name)&&!Object.hasOwn(files,name)&&!folders.includes(name))folders.push(name);}catch(_){}});
    return {files,folders};
  }
  /**
   * Return a null prototype map combining the legacy entry panes and additional text files. This is the
   * virtual filesystem, not the host filesystem.
   *
   * @param {Object} doc Mutable project record.
   * @returns {Object<string,string>} Combined virtual file map.
   */
  function entries(doc){return Object.assign(Object.create(null),{'index.html':doc.html||'','style.css':doc.css||'','script.js':doc.js||''},doc.files||{});}
  /**
   * Return a virtual file's text; throw when that exact path does not exist.
   *
   * @param {Object} doc Project record.
   * @param {string} name Exact project path.
   * @returns {string} File text.
   * @throws {Error} If the file is absent.
   */
  function read(doc,name){const files=entries(doc);if(!Object.hasOwn(files,name))throw new Error('File not found: '+name);return files[name];}
  /**
   * Store text in the matching legacy pane or additional file entry. Validate the path and avoid inherited
   * property lookups for entry selection.
   *
   * @param {Object} doc Project record to mutate.
   * @param {string} name Destination path.
   * @param {*} text Content converted to text.
   */
  function write(doc,name,text){name=path(name);const key=name==='index.html'?'html':name==='style.css'?'css':name==='script.js'?'js':null;if(key)doc[key]=String(text);else doc.files[name]=String(text);}
  /**
   * Return a Set of explicit folders and the parent folders implied by existing file paths.
   *
   * @param {Object} doc Project record.
   * @returns {Set<string>} Explicit and implied folder paths.
   */
  function directories(doc){const result=new Set(doc.folders||[]);Object.keys(entries(doc)).forEach(/** Apply parts.pop and result.add to this entry. */ name=>{const parts=name.split('/');parts.pop();while(parts.length){result.add(parts.join('/'));parts.pop();}});return result;}
  /**
   * Throw when a destination already exists or one of its parent segments is a file. Called before creating
   * or moving content.
   */
  function available(doc,name){const files=entries(doc);if(Object.hasOwn(files,name)||directories(doc).has(name))throw new Error('A file or folder already uses that path.');const parts=name.split('/');parts.pop();while(parts.length){if(Object.hasOwn(files,parts.join('/')))throw new Error('A parent path is a file.');parts.pop();}}
  /**
   * Compute a portable reference from the directory of a source file to a target project path.
   *
   * @param {string} source Referencing file path.
   * @param {string} target Referenced project path.
   * @returns {string} URL path relative to the source directory.
   */
  function relative(source,target){const from=source.split('/');from.pop();const to=target.split('/');while(from.length&&to.length&&from[0]===to[0]){from.shift();to.shift();}return '../'.repeat(from.length)+to.join('/');}
  /**
   * Resolve a local URL against a source file, preserving its query and anchor separately. Return null for
   * external URLs, standalone anchors or invalid URLs.
   *
   * @param {string} source Referencing file path.
   * @param {string} value URL or reference found in source.
   * @returns {{name:string,suffix:string}|null} Local path plus query/anchor, or no local reference.
   */
  function resolve(source,value){if(!value||/^(?:[a-z][\w+.-]*:|\/\/|#)/i.test(value))return null;try{const url=new URL(value,'https://project.invalid/'+source);return {name:decodeURIComponent(url.pathname.slice(1)),suffix:url.search+url.hash};}catch(_){return null;}}
  /**
   * Create an empty text file or explicit folder after validating its destination; mutate the project and
   * return the normalized path.
   *
   * @param {Object} doc Project record to mutate.
   * @param {string} name New relative path.
   * @param {boolean} folder Whether to create a folder instead of a file.
   * @returns {string} Created path.
   */
  function create(doc,name,folder=false){name=path(name);available(doc,name);if(folder)doc.folders.push(name);else write(doc,name,'');return name;}
  /**
   * Delete an additional file or folder subtree from the virtual project. Protect managed entry filenames and
   * reject nonexistent paths.
   *
   * @param {Object} doc Project record to mutate.
   * @param {string} name Additional file or folder subtree to delete.
   * @throws {Error} If the path is missing or is a protected entry file.
   */
  function remove(doc,name){name=path(name);if(CORE.includes(name))throw new Error('Keep the entry files; clear their contents or create another page instead.');const files=entries(doc);if(!Object.hasOwn(files,name)&&!directories(doc).has(name))throw new Error('Path not found.');Object.keys(doc.files).forEach(/** Apply key.startsWith to this entry. */ key=>{if(key===name||key.startsWith(name+'/'))delete doc.files[key];});doc.folders=doc.folders.filter(/** Exclude matching key and name and exclude key.starts with. */ key=>key!==name&&!key.startsWith(name+'/'));}
  /**
   * Validate a rename/move, build all transformed text before mutation, and rewrite recognized
   * HTML/CSS/import references. Return the old to new path mapping used to keep editors and preview selection
   * attached.
   *
   * @param {Object} doc Project record to mutate.
   * @param {string} source Existing file/folder path.
   * @param {string} target Unoccupied destination path.
   * @returns {Map<string,string>} Renamed file paths for editor/preview reconciliation.
   */
  function move(doc,source,target){
    source=path(source);target=path(target);if(CORE.includes(source))throw new Error('The entry files keep their names.');if(target.startsWith(source+'/'))throw new Error('A folder cannot move inside itself.');available(doc,target);
    const old=entries(doc),mapping=new Map();Object.keys(old).forEach(/** Apply name.startsWith to this entry. */ name=>{if(name===source||name.startsWith(source+'/'))mapping.set(name,target+name.slice(source.length));});
    if(!mapping.size&&!directories(doc).has(source))throw new Error('Path not found.');
    const transformed=Object.create(null);
    Object.entries(old).forEach(/** Update text, transformed.next from Object.entries. */ ([name,text])=>{
      const next=mapping.get(name)||name;
      /**
       * Rebase a recognized local reference from its old source location to its new location, preserving query
       * strings and anchors; leave unknown targets untouched.
       */
      function rewrite(value){const ref=resolve(name,value);if(!ref||!Object.hasOwn(old,ref.name))return value;return relative(next,mapping.get(ref.name)||ref.name)+ref.suffix;}
      if(/\.html?$/i.test(name))text=text.replace(/\b(href|src|action)(\s*=\s*)(["'])([^"']*)\3/gi,/** Complete text.replace; run rewrite. */ (_,key,space,quote,value)=>key+space+quote+rewrite(value)+quote);
      if(/\.css$/i.test(name))text=text.replace(/url\(\s*(["']?)([^)'"\s]+)\1\s*\)/gi,/** Complete text.replace; run rewrite. */ (_,quote,value)=>'url('+quote+rewrite(value)+quote+')').replace(/(@import\s+)(["'])([^"']+)\2/gi,/** Complete text.replace.replace; run resolve and relative. */ (_,prefix,quote,value)=>{const ref=resolve(name,value);if(!ref||!Object.hasOwn(old,ref.name))return prefix+quote+value+quote;let next=relative(mapping.get(name)||name,mapping.get(ref.name)||ref.name)+ref.suffix;if(!next.startsWith('.'))next='./'+next;return prefix+quote+next+quote;});
      if(/\.m?js$/i.test(name))text=text.replace(/(\bfrom\s*|\bimport\s*\(?\s*)(["'])([^"']+)\2/g,/** Complete text.replace; run resolve and relative. */ (_,prefix,quote,value)=>{const ref=resolve(name,value);if(!ref||!Object.hasOwn(old,ref.name))return prefix+quote+value+quote;let next=relative(mapping.get(name)||name,mapping.get(ref.name)||ref.name)+ref.suffix;if(!next.startsWith('.'))next='./'+next;return prefix+quote+next+quote;});
      transformed[next]=text;
    });
    doc.files=Object.create(null);Object.entries(transformed).forEach(/** Apply write to this entry. */ ([name,text])=>write(doc,name,text));
    doc.folders=doc.folders.map(/** Combine target and name.slice or reuse name. */ name=>name===source||name.startsWith(source+'/')?target+name.slice(source.length):name);
    return mapping;
  }
  /**
   * Copy an additional file or folder without rewriting the original project. Reuse move's
   * reference rebasing on a detached document, then publish only the copied subtree.
   * Validate the entire destination before mutating live content.
   */
  function duplicate(doc,source,target){
    source=path(source);target=path(target);
    if(CORE.includes(source))throw new Error('Duplicate an additional page, file or folder; the entry files are managed separately.');
    const copy={html:doc.html,css:doc.css,js:doc.js,...normalize(doc)};
    move(copy,source,target);
    const copied=Object.entries(copy.files).filter(/** Select only the destination subtree from the detached copy. */ ([name])=>name===target||name.startsWith(target+'/'));
    const folders=copy.folders.filter(/** Keep explicit folders belonging to the duplicate. */ name=>name===target||name.startsWith(target+'/'));
    copied.forEach(/** Publish copied text after all reference transformations succeed. */ ([name,text])=>write(doc,name,text));
    folders.forEach(/** Preserve explicit empty folders in the duplicated subtree. */ name=>doc.folders.push(name));
    return target;
  }
  /**
   * Generate a complete HTML page with relative references to the shared entry stylesheet, script and home
   * page.
   */
  function starter(name){const title=name.split('/').pop().replace(/\.html?$/i,'').replace(/[-_]/g,' ');return '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>'+title+'</title>\n  <link rel="stylesheet" href="'+relative(name,'style.css')+'">\n</head>\n<body>\n  <nav><a href="'+relative(name,'index.html')+'">Home</a></nav>\n  <main>\n    <h1>'+title+'</h1>\n    <p>Your new page starts here.</p>\n  </main>\n  <script src="'+relative(name,'script.js')+'"><\/script>\n</body>\n</html>\n';}
  /**
   * Choose the editor/linter language from a filename; unknown extensions remain text rather than executable
   * project commands.
   */
  function language(name){if (/\.json$/i.test(name)) return 'json'; if (/\.md$/i.test(name)) return 'markdown'; return /\.css$/i.test(name)?'css':/\.(?:js|mjs)$/i.test(name)?'js':/\.(?:html?|svg)$/i.test(name)?'html':'text';}
  /**
   * Interpret the supported project filesystem commands and return output, working directory and change
   * flags. This dispatcher never invokes an OS process, Node runtime or package manager.
   *
   * @param {Object} doc Project record; supported write commands mutate it.
   * @param {string} input User entered project command.
   * @param {string} cwd Relative working directory, or empty for the project root.
   * @param {Function|null} beforeChange Optional capture hook called before a mutating command.
   * @returns {{output:string,cwd:string,changed:boolean,clear?:boolean}} Command result and UI flags.
   * @throws {Error} If a command or its arguments are unsupported.
   */
  function command(doc,input,cwd='',beforeChange=null){
    const tokens=String(input).match(/"[^"]*"|'[^']*'|\S+/g)||[];const args=tokens.map(/** Replace the supplied value. */ value=>value.replace(/^(["'])(.*)\1$/,'$2')),cmd=args.shift();
    const at=/** Compute at. Returns the value selected by the condition. */ value=>{const url=new URL(value||'.','https://project.invalid/'+(cwd?cwd+'/':''));const name=decodeURIComponent(url.pathname.slice(1)).replace(/\/$/,'');return name?path(name):'';};
    let output='',changed=false;
    if(!cmd)return {output,cwd,changed};
    if(cmd==='help')output='Project commands: pwd, ls [folder], cd folder, cat file, touch file, mkdir folder, mv old new, rm path, clear. This is not a system shell; Node/npm require a separate runtime.';
    else if(cmd==='pwd')output='/project'+(cwd?'/'+cwd:'');
    else if(cmd==='clear')return {output:'',cwd,changed,clear:true};
    else if(cmd==='ls'){const prefix=at(args[0]);if(prefix&&!directories(doc).has(prefix))throw new Error('Folder not found.');output=[...new Set([...Object.keys(entries(doc)),...directories(doc)].filter(/** Exclude prefix or compute starts with. */ name=>!prefix||name.startsWith(prefix+'/')).map(/** Select split. */ name=>(prefix?name.slice(prefix.length+1):name).split('/')[0]))].sort().join('\n')||'(empty folder)';}
    else if(cmd==='cd'){const next=at(args[0]||'/');if(next&&!directories(doc).has(next))throw new Error('Folder not found.');cwd=next;}
    else if(cmd==='cat'){if(args.length!==1)throw new Error('Usage: cat path');output=read(doc,at(args[0]));}
    else if(cmd==='touch'||cmd==='mkdir'){if(args.length!==1)throw new Error('Usage: '+cmd+' path');const name=at(args[0]);if(cmd==='touch'&&Object.hasOwn(entries(doc),name))return {output:'File already exists.',cwd,changed};if(beforeChange)beforeChange({kind:'create',path:name});create(doc,name,cmd==='mkdir');changed=true;}
    else if(cmd==='mv'){if(args.length!==2)throw new Error('Usage: mv old new');const from=at(args[0]),to=at(args[1]);if(beforeChange)beforeChange({kind:'move',from,to});move(doc,from,to);changed=true;}
    else if(cmd==='rm'){if(args.length!==1)throw new Error('Usage: rm path');const name=at(args[0]);if(beforeChange)beforeChange({kind:'delete',path:name});remove(doc,name);changed=true;}
    else throw new Error('Unsupported command: '+cmd+'. Type help. Node/npm and OS commands need a separate runtime.');
    return {output,cwd,changed};
  }
  /**
   * Build browser HTML from a virtual file map: inline local styles/scripts/SVG assets, resolve supported
   * module imports, and optionally add sandbox console, navigation and local-fetch helpers. Requires browser
   * DOMParser.
   *
   * @param {string} html HTML source to compile.
   * @param {Object<string,string>} files Available project text files.
   * @param {string} page Current page path used as the relative URL base.
   * @param {Object} options Optional sandbox bridges, anchor and shared libraries.
   * @returns {string} Complete HTML for preview or standalone export.
   */
  function compile(html,files,page,options={}){
    const dom=new DOMParser().parseFromString(html,'text/html');
    const firstProjectScript=dom.head.querySelector('script');
    (options.libraries||[]).forEach(/** Update node.rel from the current entry. */ library=>{
      const selector=library.type==='css'?'link[href]':'script[src]',attribute=library.type==='css'?'href':'src';
      if(Array.from(dom.querySelectorAll(selector)).some(/** Match node.get attribute to library.url. */ node=>node.getAttribute(attribute)===library.url))return;
      const node=dom.createElement(library.type==='css'?'link':'script');node.setAttribute(attribute,library.url);if(library.type==='css')node.rel='stylesheet';
      if(firstProjectScript&&library.type!=='css')dom.head.insertBefore(node,firstProjectScript);else dom.head.appendChild(node);
    });
    /**
     * Convert a known local SVG reference to an encoded data URL; leave external or unsupported asset
     * references unchanged.
     */
    function asset(source,value){const ref=resolve(source,value);if(ref&&Object.hasOwn(files,ref.name)&&/\.svg$/i.test(ref.name))return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(files[ref.name]);return value;}
    /**
     * Inline recognized local CSS imports recursively and rewrite SVG URLs relative to each stylesheet. A
     * visited set bounds circular imports.
     */
    function css(text,source,seen=new Set()){
      if(seen.has(source))return '/* Circular CSS import omitted: '+source+' */';seen=new Set(seen);seen.add(source);
      return text.replace(/@import\s+(?:url\(\s*)?(["'])([^"']+)\1\s*\)?\s*([^;]*);/gi,/** Complete text.replace; choose the value for the matching condition. */ (all,quote,value,media)=>{const ref=resolve(source,value);if(!ref||!Object.hasOwn(files,ref.name))return all;const result=css(files[ref.name],ref.name,seen);return media.trim()?'@media '+media+'{'+result+'}':result;}).replace(/url\(\s*(["']?)([^)'"\s]+)\1\s*\)/gi,/** Complete text.replace.replace; run asset. */ (_,quote,value)=>'url("'+asset(source,value)+'")');
    }
    dom.querySelectorAll('link[rel=stylesheet][href]').forEach(/** Update style.media, style.textContent from dom.querySelectorAll. */ node=>{const ref=resolve(page,node.getAttribute('href'));if(!ref||!Object.hasOwn(files,ref.name))return;const style=dom.createElement('style');if(node.media)style.media=node.media;style.textContent=css(files[ref.name],ref.name).replace(/<\/style/gi,'<\\/style');node.replaceWith(style);});
    dom.querySelectorAll('style').forEach(/** Update node.textContent from dom.querySelectorAll. */ node=>{node.textContent=css(node.textContent,page);});
    /**
     * Recursively package local module dependencies as data URLs, preserving sourceURL labels for diagnostics;
     * emit an explicit runtime error for circular graphs requiring a build runtime.
     */
    function moduleURL(name,parents=new Set()){
      if(parents.has(name))return 'data:text/javascript,'+encodeURIComponent('throw new Error("Circular local module imports require a build runtime.");');
      const seen=new Set(parents);seen.add(name);
      const text=files[name].replace(/(\bfrom\s*|\bimport\s*\(?\s*)(["'])([^"']+)\2/g,/** Complete files.name.replace; choose the value for the matching condition. */ (all,prefix,quote,value)=>{const ref=resolve(name,value);return ref&&Object.hasOwn(files,ref.name)?prefix+quote+moduleURL(ref.name,seen)+quote:all;});
      return 'data:text/javascript;charset=utf-8,'+encodeURIComponent(text+'\n//# sourceURL=codebridge/'+name).replace(/'/g,'%27');
    }
    dom.querySelectorAll('script[src]').forEach(/** Update node.type, node.src, node.textContent from dom.querySelectorAll. */ node=>{
      const ref=resolve(page,node.getAttribute('src'));if(!ref||!Object.hasOwn(files,ref.name))return;
      node.removeAttribute('integrity');node.removeAttribute('crossorigin');
      if(node.type==='module'||/\.mjs$/i.test(ref.name)){node.type='module';node.src=moduleURL(ref.name);}
      else{node.removeAttribute('src');node.textContent=files[ref.name].replace(/<\/script/gi,'<\\/script')+'\n//# sourceURL=codebridge/'+ref.name;}
    });
    dom.querySelectorAll('img[src],source[src],video[poster]').forEach(/** Apply node.hasAttribute and node.setAttribute to this entry. */ node=>{const key=node.hasAttribute('poster')?'poster':'src';node.setAttribute(key,asset(page,node.getAttribute(key)));});
    if(options.bridge){const bridge=dom.createElement('script');bridge.textContent=options.bridge;dom.head.prepend(bridge);}
    if(options.navigation){
      const script=dom.createElement('script');
      script.textContent='('+/** Install project page navigation and local GET responses inside the preview sandbox. */ function(project,page,hash){
        const local=/** Resolve a preview URL to its local project path and anchor; ignore external destinations. */ value=>{try{const url=new URL(value,'https://project.invalid/'+page);return url.origin==='https://project.invalid'?{path:decodeURIComponent(url.pathname.slice(1)),hash:url.hash}:null;}catch(_){return null;}};
        document.addEventListener('click',/** Route links to existing HTML files through the parent preview rather than leaving the sandbox. */ event=>{const link=event.target.closest('a[href]');if(!link||event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||link.hasAttribute('download')||link.target==='_blank')return;const value=link.getAttribute('href');if(value.startsWith('#'))return;const target=local(value);if(target&&Object.hasOwn(project,target.path)&&/\.html?$/i.test(target.path)){event.preventDefault();parent.postMessage({source:'cb-navigate',path:target.path,hash:target.hash},'*');}});
        const originalFetch=window.fetch.bind(window);window.fetch=/** Serve known project GET files from memory; delegate other requests to native fetch. */ function(input,init){const target=typeof input==='string'?local(input):null;if(target&&Object.hasOwn(project,target.path)&&(!init||!init.method||init.method.toUpperCase()==='GET'))return Promise.resolve(new Response(project[target.path],{headers:{'Content-Type':/\.json$/i.test(target.path)?'application/json':'text/plain'}}));return originalFetch(input,init);};
        if(hash)document.addEventListener('DOMContentLoaded',/** Reveal the requested page anchor after the new document is ready. */ ()=>{try{document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();}catch(_){}});
      }.toString()+')('+JSON.stringify(files).replace(/</g,'\\u003c')+','+JSON.stringify(page)+','+JSON.stringify(options.hash||'')+');';
      dom.head.insertBefore(script,dom.head.querySelector('script')?.nextSibling||dom.head.firstChild);
    }
    return '<!DOCTYPE html>\n'+dom.documentElement.outerHTML;
  }
  /**
   * Create bounded, session-only filesystem history. Entries retain inverse operations
   * and removed content rather than snapshots that could overwrite unrelated edits.
   */
  function createHistory(limit=40,byteLimit=8*1024*1024){
    const past=[],future=[];

    /** Capture only files and explicit folders within the requested subtree. */
    function capture(doc,name){
      const files=Object.create(null);
      Object.entries(entries(doc)).forEach(/** Retain the current contents of removed descendants. */ ([key,text])=>{if(key===name||key.startsWith(name+'/'))files[key]=text;});
      return {files,folders:doc.folders.filter(/** Retain explicit folder records in the same subtree. */ key=>key===name||key.startsWith(name+'/'))};
    }

    /** Validate every destination before restoring any removed data; never replace a newer file. */
    function restore(doc,payload){
      const current=entries(doc);
      [...Object.keys(payload.files),...payload.folders].forEach(/** Reject file collisions and file-valued parent paths before mutation. */ name=>{
        if(Object.hasOwn(current,name))throw new Error('Cannot restore '+name+' because that path now contains a file.');
        const parts=name.split('/');parts.pop();
        while(parts.length){if(Object.hasOwn(current,parts.join('/')))throw new Error('Cannot restore files inside '+parts.join('/')+'.');parts.pop();}
        if(Object.hasOwn(payload.files,name)&&directories(doc).has(name))throw new Error('Cannot restore '+name+' over an existing folder.');
      });
      Object.entries(payload.files).forEach(/** Restore each validated file without touching other project paths. */ ([name,text])=>write(doc,name,text));
      payload.folders.forEach(/** Reinstate explicit empty folders once. */ name=>{if(!doc.folders.includes(name))doc.folders.push(name);});
    }

    /** Estimate retained text bytes and discard the oldest distant history while keeping the latest action. */
    function trim(){
      const size=/** Count payload text rather than allocating another serialized copy. */ ()=>[...past,...future].reduce(/** Sum the approximate UTF16 storage retained by each entry. */ (sum,item)=>sum+(item.payload?Object.entries(item.payload.files).reduce(/** Count each retained path and its text. */ (n,[name,text])=>n+2*(name.length+text.length),0):0),0);
      while(past.length+future.length>1&&(past.length+future.length>limit||size()>byteLimit)){
        if(past.length)past.shift();else future.shift();
      }
    }

    /** Prepare an inverse before mutation; callers commit only after the operation succeeds. */
    function prepare(doc,operation){
      if(!operation||!['create','move','delete'].includes(operation.kind))throw new Error('Unsupported file history operation.');
      const item={...operation};
      if(item.kind==='delete')item.payload=capture(doc,item.path);
      return item;
    }

    /** Record a successful action and invalidate the old redo branch. */
    function commit(item){past.push(item);future.length=0;trim();}

    /** Execute one UI mutation as a history transaction; failed mutations add no entry. */
    function perform(doc,operation,mutation){const item=prepare(doc,operation),result=mutation();commit(item);return result;}

    /** Apply the current inverse or forward operation while preserving subsequent text edits. */
    function apply(doc,redo=false){
      const source=redo?future:past,target=redo?past:future,item=source.at(-1);
      if(!item)return null;
      let mapping=new Map(),selected=item.path;
      if(item.kind==='move'){
        const from=redo?item.from:item.to,to=redo?item.to:item.from;
        mapping=move(doc,from,to);selected=to;
      }else if((item.kind==='create'&&!redo)||(item.kind==='delete'&&redo)){
        const payload=capture(doc,item.path);
        remove(doc,item.path);item.payload=payload;
      }else restore(doc,item.payload);
      source.pop();target.push(item);trim();
      return {mapping,path:selected,kind:item.kind};
    }

    /** Return UI labels without exposing the mutable history stacks. */
    function state(){
      const label=/** Describe the next operation in its original direction. */ item=>item?item.kind+' '+(item.path||item.from):'';
      return {undo:label(past.at(-1)),redo:label(future.at(-1))};
    }

    /** Clear old document actions when loading or restoring a different project state. */
    function clear(){past.length=0;future.length=0;}
    return {prepare,commit,perform,apply,state,clear};
  }
  /** Import a bounded batch of UTF-8 text files into a new folder, committing only after full validation. */
  function importFiles(doc,destination,files,preservePaths=false){
    destination=path(destination);available(doc,destination);
    if(!Array.isArray(files)||!files.length||files.length>100)throw new Error('Select between 1 and 100 text files.');
    const staged={html:doc.html,css:doc.css,js:doc.js,...normalize(doc)};
    create(staged,destination,true);
    let bytes=0;
    for(const file of files){
      const name=path(file.name);
      if((!preservePaths&&name.includes('/'))||!/\.(?:html?|css|m?js|json|svg|txt|md|xml|csv|ya?ml)$/i.test(name))throw new Error('Import HTML, CSS, JS, JSON, SVG or other supported text files only.');
      if(typeof file.text!=='string'||/[\u0000-\u0008\u000e-\u001f]/.test(file.text))throw new Error('A selected file is not valid UTF-8 text.');
      bytes+=new TextEncoder().encode(file.text).length;
      if(bytes>2*1024*1024)throw new Error('Keep each import under 2 MB of text.');
      const target=create(staged,destination+'/'+name);write(staged,target,file.text);
    }
    doc.files=staged.files;doc.folders=staged.folders;
    return destination;
  }
  /** Check supported static local references without fetching URLs or evaluating user code. Results are bounded. */
  function checkReferences(doc,limit=100){
    const files=entries(doc),sources={...files,'<head>':doc.head||''},results=[];
    /** Resolve each literal target using its source directory; directory URLs may target an index page. */
    function inspect(name,text,pattern,group){
      let match;
      while((match=pattern.exec(text))){
        const value=group?match[group]:(match[2]||match[4]);if(!value||/[{}<>$]/.test(value))continue;
        const source=name==='<head>'?'index.html':name,ref=resolve(source,value);
        if(!ref||Object.hasOwn(files,ref.name)||Object.hasOwn(files,ref.name.replace(/\/$/,'')+'/index.html')||(!ref.name&&Object.hasOwn(files,'index.html')))continue;
        if(results.length>=limit)return false;
        const before=text.slice(0,match.index),line=before.split('\n').length,col=match.index-before.lastIndexOf('\n');
        results.push({name,line,col,target:value});
      }
      return true;
    }
    for(const name of Object.keys(sources).sort()){
      let text=sources[name];
      if(name==='<head>'||/\.html?$/i.test(name)){
        text=text.replace(/<!--[\s\S]*?-->|(<script\b[^>]*>)[\s\S]*?(<\/script\s*>)/gi,/** Keep source coordinates while ignoring comments and inline script bodies. */ (all,open,close)=>open?open+all.slice(open.length,all.length-close.length).replace(/[^\n]/g,' ')+close:all.replace(/[^\n]/g,' '));
        if(!inspect(name,text,/(?:^|\s)(?:href|src|poster)\s*=\s*(["'])([^"']*)\1/gi,2))return {results,truncated:true};
      }else if(/\.css$/i.test(name)){
        text=text.replace(/\/\*[\s\S]*?\*\//g,/** Blank CSS comments without shifting line numbers. */ all=>all.replace(/[^\n]/g,' '));
        if(!inspect(name,text,/url\(\s*(["']?)([^)'"\s]+)\1\s*\)|@import\s+(["'])([^"']+)\3/gi,0))return {results,truncated:true};
      }else if(/\.m?js$/i.test(name)){
        text=text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,/** Ignore commented module references while preserving source coordinates. */ all=>all.replace(/[^\n]/g,' '));
        if(!inspect(name,text,/\b(?:from\s*|import\s*\(?\s*)(["'])(\.{1,2}\/[^"']+|\/[^"']+)\1/g,2))return {results,truncated:true};
      }
    }
    return {results,truncated:false};
  }
  /** Search literal text, case insensitively, returning one result per matching line up to a bounded limit. */
  function search(doc,query,limit=100){
    query=String(query||'').trim().toLowerCase();
    if(!query)return {results:[],truncated:false};
    const results=[];
    const files=entries(doc);files['<head>']=doc.head||'';
    for(const name of Object.keys(files).sort()){
      const lines=files[name].split('\n');
      for(let index=0;index<lines.length;index++){
        const col=lines[index].toLowerCase().indexOf(query);
        if(col<0)continue;
        if(results.length>=limit)return {results,truncated:true};
        results.push({name,line:index+1,col:col+1,excerpt:lines[index].slice(Math.max(0,col-35),col+125).trim()});
      }
    }
    return {results,truncated:false};
  }
  return {CORE,path,normalize,entries,read,write,directories,create,remove,move,duplicate,relative,resolve,starter,language,command,compile,createHistory,search,importFiles,checkReferences};
});
