'use strict';
const fs=require('fs');
const path=require('path');
const library=require('../../js/native-library');
const COLLECTION='native-collection-2026-11-interactions';
function templates(){
  return library.packs.map(pack=>{
    const draft=library.build(pack.id),elements={};
    for(const node of draft.nodes){
      delete node._librarySection;
      if(node.src){const bytes=fs.readFileSync(path.resolve(__dirname,'../..',node.src));node.src='data:image/jpeg;base64,'+bytes.toString('base64');}
      elements[node.id]=node;
    }
    const pageId='page-'+pack.id;
    const document={version:3,moreNativeTemplate:1,frameWidth:1440,frameHeight:draft.height,framePreset:'1440x900',desktopFrameSize:{width:1440,height:draft.height},elements,layerOrder:Object.keys(elements),rawPageHtml:null,activePageId:pageId};
    document.pages=[{id:pageId,name:pack.name,frameWidth:1440,frameHeight:draft.height,framePreset:'1440x900',elements,layerOrder:Object.keys(elements),rawPageHtml:null}];
    return {id:'native-'+pack.id,name:pack.name,category:pack.category,description:pack.note+'. Editable native layers with desktop, tablet and mobile layouts.',preview_url:'/template-previews/native-'+pack.id+'.png',code:JSON.stringify(document)};
  });
}
async function publish(db){
  // Prepare every file and payload before starting a destructive transaction.
  const rows=templates(),ts=new Date().toISOString();
  return db.transaction(async tx=>{
    await tx.run('LOCK TABLE templates IN EXCLUSIVE MODE');
    const old=await tx.get('SELECT COUNT(*)::int AS n FROM templates');
    await tx.run('DELETE FROM templates');
    for(const t of rows)await tx.run('INSERT INTO templates (id,name,category,description,preview_url,code,featured,published,created_at,updated_at) VALUES ($1,$2,$3,$4,$5,$6,1,1,$7,$7)',[t.id,t.name,t.category,t.description,t.preview_url,t.code,ts]);
    return {collection:COLLECTION,deleted:old.n,published:rows.length,templates:rows.map(({code,...t})=>({...t,published:true,featured:true,format:'native'}))};
  });
}
module.exports={templates,publish,COLLECTION};
