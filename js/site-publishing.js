/** Publish complete websites and restore immutable releases without rewinding the draft. */
window.SitePublishing=(()=>{
  'use strict';
  const fileId=()=>window.ApiBridge?.fileId;
  async function request(method,route,body){
    const response=await fetch(Deploy.apiBase()+'/deploy/more/'+route,{method,headers:{Authorization:'Bearer '+Deploy.token(),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
    const data=await response.json();if(!response.ok)throw Error(data.error||'Publishing request failed.');return data;
  }
  function open(){
    if(document.getElementById('site-publishing'))return;
    const project=fileId();
    const dialog=document.createElement('dialog');dialog.id='site-publishing';dialog.style.cssText='width:min(620px,90vw);max-height:85vh;padding:28px;border:1px solid #ddd;border-radius:16px;color:#252331;background:white';
    dialog.innerHTML='<h2>Publish website</h2><p>Publish all pages at one stable URL. Restoring a release changes the live website; your editor draft stays as it is.</p><p data-url></p><label>Release name <input data-label maxlength="100" placeholder="e.g. New homepage" style="width:100%;padding:9px;box-sizing:border-box"></label><p><button data-publish type="button">Publish website</button> <button data-refresh type="button">Refresh</button> <button data-close type="button">Close</button></p><p role="status" aria-live="polite"></p><div data-releases></div>';
    document.body.appendChild(dialog);dialog.showModal();
    const status=dialog.querySelector('[role=status]'),list=dialog.querySelector('[data-releases]');let site=null,busy=false;
    const context=()=>{if(fileId()!==project)throw Error('The open project changed. Close this panel and reopen it.');};
    function lock(value){busy=value;dialog.querySelectorAll('button,input').forEach(b=>b.disabled=value);}
    async function refresh(){
      context();if(!project||!Deploy.token())throw Error('Sign in and save this project to your account before publishing.');
      site=(await request('GET','site?file_id='+encodeURIComponent(project))).site;
      context();list.replaceChildren();const target=dialog.querySelector('[data-url]');target.replaceChildren();
      dialog.querySelector('[data-publish]').textContent=site?'Publish update':'Publish website';
      if(!site){target.textContent='This project has not been published.';return;}
      const link=document.createElement('a');link.href=site.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=site.url;target.append(link);
      if(['localhost','127.0.0.1','[::1]'].includes(new URL(site.url).hostname))target.append(document.createTextNode(' — local preview; other people cannot visit this URL.'));
      const result=await request('GET','sites/'+encodeURIComponent(site.id)+'/releases');context();site=result.site;
      for(const release of result.releases){
        const row=document.createElement('p'),text=document.createElement('span');text.textContent='v'+release.version+' · '+release.label+(release.active?' · Live':'')+' · '+release.pages+' page(s) · '+new Date(release.created_at).toLocaleString()+' ';row.append(text);
        if(!release.active){const restore=document.createElement('button');restore.type='button';restore.textContent='Restore v'+release.version;restore.onclick=()=>run(async()=>{
          if(!confirm('Restore version '+release.version+' (“'+release.label+'”) at the live URL? Your editor draft will stay unchanged.'))return;
          context();await request('POST','sites/'+encodeURIComponent(site.id)+'/rollback',{release_id:release.id,base_release_id:site.active_release_id});await refresh();status.textContent='Version '+release.version+' is live. Your editor draft is unchanged.';
        });row.append(restore);}list.append(row);
      }
    }
    async function run(action){if(busy)return;lock(true);status.textContent='Working…';try{await action();if(status.textContent==='Working…')status.textContent='Ready.';}catch(error){status.textContent=error.message;try{await refresh();}catch(_){} }finally{lock(false);}}
    dialog.querySelector('[data-publish]').onclick=()=>run(async()=>{
      context();if(!project||!window.API?.cloudSave?.push)throw Error('Save this project to your account first.');
      const saved=await API.cloudSave.push();if(!saved||API.cloudSave._needsSave)throw Error('The project could not be saved. Resolve the save error before publishing.');context();
      status.textContent='Publishing all pages…';
      const generation=window.State?.getEditGeneration?.();
      const zipBlob=await Deploy.getZipBlob('html',{scope:'full',flatRoot:true,includeJS:true,includeReact:false});context();
      if(generation!==window.State?.getEditGeneration?.())throw Error('The design changed while preparing the release. Save and publish again.');
      await Deploy.quickmore(project,{zipBlob,scope:'full',flatRoot:true,includeJS:true,includeReact:false,baseReleaseId:site?.active_release_id||'',sourceRevision:API.cloudSave.getRevision(),label:dialog.querySelector('[data-label]').value});
      context();await refresh();status.textContent='Website published. The URL above opens the live release.';
    });
    dialog.querySelector('[data-refresh]').onclick=()=>run(refresh);
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    dialog.addEventListener('cancel',event=>{if(busy)event.preventDefault();});dialog.addEventListener('close',()=>dialog.remove());
    run(refresh).then(()=>{if(status.textContent==='Working…')status.textContent='Ready.';});
  }
  return {open};
})();
