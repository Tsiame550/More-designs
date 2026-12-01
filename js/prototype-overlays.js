/** Shared dialog behavior for browser previews and exported frontends. */
(function(root){
  function install(){
    if(window.MorePrototypeOverlay)return;
    let layer=null,previous=null,scroll='';
    const displays=new WeakMap();
    const style=el=>MoreExportStyles.forElement(el);
    function close(){
      if(!layer)return;
      const old=layer;layer=null;
      if(window.MoreExportStyles)[old,...old.querySelectorAll('*')].forEach(el=>MoreExportStyles.release(el));
      old.remove();style(document.body).overflow=scroll;
      if(previous&&previous.isConnected)previous.focus();previous=null;
    }
    function hideSource(source){
      if(!source)return;
      if(!displays.has(source))displays.set(source,getComputedStyle(source).display);
      style(source).display='none';
    }
    function open(source,options={}){
      if(!source)return;
      close();previous=document.activeElement;scroll=style(document.body).overflow;
      layer=document.createElement('div');layer.id='more-prototype-overlay';
      Object.assign(style(layer),{position:'fixed',inset:'0',zIndex:'99999',display:'flex',padding:'16px',boxSizing:'border-box',background:options.background||'rgba(0,0,0,0.4)',alignItems:options.position==='top'?'flex-start':options.position==='bottom'?'flex-end':'center',justifyContent:options.position==='left'?'flex-start':options.position==='right'?'flex-end':'center'});
      const display=displays.get(source)||getComputedStyle(source).display;
      const dialog=source.cloneNode(true);
      // Cloned markup keeps layer identities for delegated interactions, but DOM IDs must remain unique.
      const ids=new Map();[dialog,...dialog.querySelectorAll('[id]')].forEach((el,i)=>{if(el.id){ids.set(el.id,'more-overlay-'+i);el.id='more-overlay-'+i;}});
      [dialog,...dialog.querySelectorAll('*')].forEach(el=>{
        ['for','aria-labelledby','aria-describedby','aria-controls'].forEach(attr=>{if(el.hasAttribute(attr))el.setAttribute(attr,el.getAttribute(attr).split(' ').map(id=>ids.get(id)||id).join(' '));});
      });
      dialog.hidden=false;dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.tabIndex=-1;
      if(!dialog.hasAttribute('aria-label')&&!dialog.hasAttribute('aria-labelledby'))dialog.setAttribute('aria-label',options.label||'Dialog');
      Object.assign(style(dialog),{position:'relative',left:'auto',top:'auto',right:'auto',bottom:'auto',margin:'0',transform:'none',visibility:'visible',display:display==='none'?'block':display,maxWidth:'100%',maxHeight:'100%',overflow:'auto',flexShrink:'1'});
      layer.appendChild(dialog);document.body.appendChild(layer);style(document.body).overflow='hidden';
      layer.addEventListener('click',e=>{if(e.target===layer)close();});
      (dialog.querySelector('button,a[href],input,select,textarea,[tabindex="0"]')||dialog).focus();
    }
    document.addEventListener('keydown',e=>{
      if(!layer){if((e.key==='Enter'||e.key===' ')&&e.target.matches('[role=button][tabindex]')){e.preventDefault();e.target.click();}return;}
      if((e.key==='Enter'||e.key===' ')&&e.target.matches('[role=button][tabindex]')){e.preventDefault();e.target.click();return;}
      if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return;}
      if(e.key!=='Tab')return;
      const nodes=[...layer.querySelectorAll('button,a[href],input,select,textarea,[tabindex]')].filter(el=>el.tabIndex>=0&&!el.disabled&&el.getClientRects().length);
      const first=nodes[0],last=nodes[nodes.length-1];
      if(!first){e.preventDefault();layer.firstElementChild.focus();}
      else if(e.shiftKey&&(document.activeElement===first||!nodes.includes(document.activeElement))){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&(document.activeElement===last||!nodes.includes(document.activeElement))){e.preventDefault();first.focus();}
    },true);
    window.MorePrototypeOverlay={open,close,hideSource,isOpen:()=>!!layer};
  }
  root.PrototypeOverlays={source:()=> '('+install.toString()+')();'};
})(globalThis);
