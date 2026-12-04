/* Week 02 formative tools. No credited answers, network calls, or learner JS. */
(() => {
  'use strict';
  const E=(tag,text,attrs={})=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
  const add=(p,...nodes)=>{p.append(...nodes);return p;};
  const button=(label,fn)=>{const b=E('button',label,{type:'button'});b.addEventListener('click',fn);return b;};
  const labeled=(label,node)=>add(E('label'),E('span',label),node);
  const select=(options)=>{const n=E('select');for(const [value,label] of options)n.append(E('option',label,{value}));return n;};
  const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const baseCsp="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";
  const documentText=(body,title='HTML preview',lang='en',style='')=>`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${baseCsp}"><title>${esc(title)}</title>${style?`<style>${style}</style>`:''}</head><body>${body}</body></html>`;
  const frame=()=>E('iframe',null,{title:'Actual HTML preview',sandbox:'',referrerpolicy:'no-referrer'});
  const allowed=new Set(['h1','h2','h3','p','strong','em','ul','ol','li','br']);
  // Parse in an inert template; reconstruct only allowed HTML elements and text.
  // No original attributes, comments, resource elements or markup are copied.
  function restrictedBody(raw){
    if(typeof raw!=='string'||raw.length>12000)throw Error('Use at most 12,000 characters.');
    const t=E('template');t.innerHTML=raw;let count=0;
    function copy(n,depth){if(++count>350||depth>24)throw Error('The example is too large or deeply nested.');if(n.nodeType===3)return document.createTextNode(n.data);if(n.nodeType===8)return document.createTextNode('');if(n.nodeType!==1||n.namespaceURI!=='http://www.w3.org/1999/xhtml'||!allowed.has(n.localName)||n.attributes.length)throw Error('Use only the listed text elements without attributes.');const out=E(n.localName);for(const ch of n.childNodes)out.append(copy(ch,depth+1));return out;}
    const holder=E('div');for(const ch of t.content.childNodes)holder.append(copy(ch,0));return holder.innerHTML;
  }
  const initial='<h1>Metsi Bicycle Workshop</h1>\n<p>We repair bicycles.</p>';
  const examples={paragraph:'<h1>Workshop</h1><p>We repair <strong>bicycles</strong> carefully.</p>',list:'<h1>Services</h1><ul><li>Brake checks</li><li><strong>Tyre repairs</strong></li></ul>',steps:'<h1>Book a service</h1><ol><li>Choose a service.</li><li>Ask for an available time.</li></ol>'};
  function mount(root,id,opts={}){
    root.replaceChildren();const lab=E('section',null,{class:'wd-lab','aria-label':id+' HTML experiment'});root.append(lab);
    let state={}, reset=()=>{};const restore=opts.initialState||{};
    const commit=()=>opts.onState?.({...state});
    const heading=(title,desc)=>add(lab,E('div','ACTUAL BROWSER EXPERIMENT',{class:'eyebrow'}),E('h4',title),E('p',desc));
    const status=E('p','',{role:'status',class:'feedback'});
    if(id==='I01'){
      heading('HTML construction laboratory','Write or insert markup, predict the result, and render real HTML. Restricted to h1–h3, p, strong, em, ul, ol, li and br without attributes.');
      const source=E('textarea',null,{rows:'8',maxlength:'12000',spellcheck:'false',class:'source'});const preview=frame();
      const pieces=[['Add heading','<h2>Services</h2>'],['Add paragraph','<p>Our workshop is open.</p>'],['Add list','<ul>\n  <li>Brake checks</li>\n  <li>Tyre repairs</li>\n</ul>'],['Add importance','<p>We repair <strong>bicycles</strong>.</p>']];
      const render=()=>{state={source:source.value};try{const safe=restrictedBody(source.value);preview.srcdoc=documentText(safe);status.textContent='Rendered with the browser HTML parser. This is not a full HTML validity check.';}catch(e){preview.srcdoc=documentText('<p>Preview paused.</p>');status.textContent=e.message;}commit();};
      const controls=E('div',null,{class:'controls'});for(const [name,fragment] of pieces)controls.append(button(name,()=>{source.value=(source.value+'\n'+fragment).slice(0,12000);render();}));
      reset=()=>{source.value=initial;render();};source.value=typeof restore.source==='string'?restore.source.slice(0,12000):initial;
      add(lab,labeled('HTML source',source),controls,button('Render',render),status,preview,button('Reset',reset));render();
    }else if(id==='I02'){
      heading('Source-to-preview mapper','Change document metadata and visible content separately. Select a part to locate it in the browser.');
      const title=E('input',null,{maxlength:'120'}), h=E('input',null,{maxlength:'120'}), p=E('input',null,{maxlength:'250'}),lang=select([['en','English'],['st','Sesotho']]);
      const choice=select([['doctype','doctype'],['html','html / lang'],['head','head'],['meta','meta charset'],['title','title'],['body','body'],['h1','h1'],['p','p']]);const code=E('pre',''), tab=E('div','',{class:'mini-tab'}), preview=frame();
      const defaults={title:'Home | Metsi Workshop',heading:'Metsi Bicycle Workshop',paragraph:'We repair bicycles.',lang:'en',selected:'title'};
      const explanations={doctype:'Requests standards-mode rendering; not visible content.',html:'Root element; lang identifies the document language, not a translation.',head:'Contains document information, not normal visible content.',meta:'Declares UTF-8 encoding; not visible content.',title:'The document title appears in the tab; it does not replace h1.',body:'Contains visible page content.',h1:'Main visible heading.',p:'Visible paragraph.'};
      const load=(s)=>{title.value=String(s.title??defaults.title).slice(0,120);h.value=String(s.heading??defaults.heading).slice(0,120);p.value=String(s.paragraph??defaults.paragraph).slice(0,250);lang.value=s.lang==='st'?'st':'en';choice.value=Object.hasOwn(explanations,s.selected)?s.selected:'title';};
      const draw=()=>{state={title:title.value,heading:h.value,paragraph:p.value,lang:lang.value,selected:choice.value};const rows=[['doctype','<!doctype html>'],['html',`<html lang="${lang.value}">`],['head','  <head>'],['meta','    <meta charset="utf-8">'],['title',`    <title>${esc(title.value)}</title>`],['head','  </head>'],['body','  <body>'],['h1',`    <h1>${esc(h.value)}</h1>`],['p',`    <p>${esc(p.value)}</p>`],['body','  </body>'],['html','</html>']];code.replaceChildren(...rows.map(([k,v])=>E('span',v+'\n',{class:k===choice.value?'selected-line':''})));tab.textContent='Browser tab model: '+title.value;tab.classList.toggle('selected-tab',choice.value==='title');const style=['body','h1','p'].includes(choice.value)?`${choice.value}{outline:2px solid #16766d;outline-offset:2px}`:'';preview.srcdoc=documentText(`<h1>${esc(h.value)}</h1><p>${esc(p.value)}</p>`,title.value,lang.value,style);status.textContent=explanations[choice.value];commit();};
      reset=()=>{load(defaults);draw();};load(restore);for(const n of [title,h,p])n.addEventListener('input',draw);for(const n of [lang,choice])n.addEventListener('change',draw);
      add(lab,labeled('Tab title',title),labeled('Visible heading',h),labeled('Paragraph',p),labeled('Document language',lang),labeled('Select source part',choice),code,tab,preview,status,button('Reset',reset));draw();
    }else if(id==='I03'){
      heading('Nested element tree','Inspect the actual parsed structure of a trusted example. Select an element or text node to locate its role.');
      const choice=select(Object.keys(examples).map(k=>[k,k]));const tree=E('div',null,{class:'tree'}),code=E('pre',''),preview=frame();let picked='';
      const draw=()=>{const markup=examples[choice.value],t=E('template');t.innerHTML=markup;const descriptions=new Map();let i=0;const treeRoot=E('ul');
        function visit(n,li,parent,depth){const key=String(i++),isText=n.nodeType===3;const name=isText?'text: '+n.data:`<${n.localName}>`;const b=button(name,()=>{picked=key;draw();tree.querySelector('[aria-pressed="true"]')?.focus();});b.setAttribute('aria-pressed',String(picked===key));li.append(b);descriptions.set(key,{name,parent,isText});if(!isText){n.setAttribute('data-node',key);if(n.childNodes.length){const ul=E('ul');for(const ch of n.childNodes){const item=E('li');visit(ch,item,`<${n.localName}>`,depth+1);ul.append(item);}li.append(ul);}}}
        for(const n of t.content.childNodes){const li=E('li');visit(n,li,'<body>',0);treeRoot.append(li);}if(!descriptions.has(picked))picked='';tree.replaceChildren(E('strong','body'),treeRoot);code.textContent=markup.replace(/></g,'>\n<');const selected=descriptions.get(picked);const div=E('div');div.append(t.content.cloneNode(true));preview.srcdoc=documentText(div.innerHTML,'Nested elements','en',picked&&!selected?.isText?`[data-node="${picked}"]{outline:2px solid #16766d;outline-offset:2px}`:'');status.textContent=selected?`${selected.name} is a child of ${selected.parent}.${selected.isText?' Text is not an element.':' The selected element is outlined in the preview.'}`:'Choose an element or text node.';state={example:choice.value,picked};commit();};
      reset=()=>{choice.value='paragraph';picked='';draw();};choice.value=Object.hasOwn(examples,restore.example)?restore.example:'paragraph';picked=typeof restore.picked==='string'?restore.picked:'';choice.addEventListener('change',()=>{picked='';draw();});add(lab,labeled('Example',choice),code,tree,preview,status,button('Reset',reset));draw();
    }else if(id==='I04'){
      heading('Relative-path navigator','Predict a destination using a fictional URL, then follow real links in a separate local classroom preview.');
      const start=select([['index.html','Home /index.html'],['services/index.html','Services /services/index.html']]);const path=select([['services/index.html','services/index.html'],['../index.html','../index.html'],['index.html','index.html'],['#hours','#hours']]);const code=E('pre',''),preview=frame();
      // fixtureBase is trusted integration configuration only; it must point at static allowlisted files.
      const fixtureBase=opts.fixtureBase||'interactive/fixtures/';let current='';
      const draw=()=>{const result=new URL(path.value,new URL(start.value,'https://workshop.example/site/'));code.textContent=`Current: /site/${start.value}\nhref="${path.value}"\nResolved: ${result.pathname}${result.hash}`;const good=['/site/index.html','/site/services/index.html'].includes(result.pathname);status.textContent=good?(result.hash&&result.pathname.includes('/services/')?'Page exists; the hours fragment is absent on the services fixture.':'The destination page exists in this fictional folder.'):'This path does not identify either supplied page.';if(current!==start.value){preview.src=new URL(start.value,new URL(fixtureBase,document.baseURI)).href;current=start.value;}state={start:start.value,path:path.value};commit();};
      reset=()=>{start.value='index.html';path.value='services/index.html';current='';draw();};start.value=restore.start==='services/index.html'?'services/index.html':'index.html';path.value=['services/index.html','../index.html','index.html','#hours'].includes(restore.path)?restore.path:'services/index.html';for(const n of [start,path])n.addEventListener('change',draw);add(lab,labeled('Starting document',start),labeled('Relative href',path),code,status,E('p','Follow the links below. The actual preview can navigate independently of the prediction controls.'),preview,button('Reload starting page',()=>{current='';draw();}),button('Reset',reset));draw();
    }else throw Error('Unknown Week 02 experiment: '+id);
    return {getState:()=>({...state}),reset};
  }
  window.WebWeek02=Object.freeze({mount});
})();
