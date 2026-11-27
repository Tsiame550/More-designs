'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),AdmZip=require('adm-zip');
const db=require('./db');
const {SITES_DIR,flattenNestedSiteRoot,getContentRoot,planHostTarget}=require('./moreHost');
const SCHEMA_SQL=`
ALTER TABLE hosted_sites ADD COLUMN IF NOT EXISTS active_release_id TEXT;
CREATE TABLE IF NOT EXISTS hosted_site_releases (
 id TEXT PRIMARY KEY,site_id TEXT NOT NULL REFERENCES hosted_sites(id) ON DELETE CASCADE,
 version INTEGER NOT NULL,label TEXT NOT NULL,kind TEXT NOT NULL DEFAULT 'publish',disk_path TEXT NOT NULL,
 checksum TEXT NOT NULL,file_count INTEGER NOT NULL,byte_count BIGINT NOT NULL,page_count INTEGER NOT NULL,
 source_revision INTEGER,form_schema_json TEXT,created_at TEXT NOT NULL,UNIQUE(site_id,version)
);
CREATE INDEX IF NOT EXISTS idx_hosted_releases_site ON hosted_site_releases(site_id,version DESC);`;
const fail=(message,status=400)=>Object.assign(new Error(message),{status});
function hostingOrigin(){
  const app=new URL(process.env.APP_ORIGIN||'http://localhost:3001');
  const host=new URL(process.env.HOSTING_ORIGIN||app.origin);
  if(!['http:','https:'].includes(host.protocol)||host.username||host.password||host.pathname!=='/')throw fail('HOSTING_ORIGIN must be an HTTP(S) origin.',503);
  if(process.env.NODE_ENV==='production'&&(host.hostname===app.hostname||host.protocol!=='https:'))throw fail('Configure a separate HTTPS HOSTING_ORIGIN before public hosting.',503);
  return host.origin;
}
function safeDir(dir){
  const root=path.resolve(SITES_DIR),value=path.resolve(dir||'');
  return value.startsWith(root+path.sep)&&fs.existsSync(value)&&!fs.lstatSync(value).isSymbolicLink()?value:null;
}
function inspect(dir){
  let files=0,bytes=0,pages=0;const hash=crypto.createHash('sha256');
  function visit(at){for(const entry of fs.readdirSync(at,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const absolute=path.join(at,entry.name);if(entry.isSymbolicLink())throw fail('Symbolic links are not supported in hosted sites.');if(entry.isDirectory())visit(absolute);else if(entry.isFile()){const data=fs.readFileSync(absolute);files++;bytes+=data.length;if(entry.name.endsWith('.html'))pages++;hash.update(path.relative(dir,absolute));hash.update(data);}}}
  visit(dir);return {files,bytes,pages,checksum:hash.digest('hex')};
}
function unpack(zipPath,dir){
  const entries=new AdmZip(zipPath).getEntries();let bytes=0;
  if(entries.length>5000)throw fail('The site contains too many files.');
  fs.mkdirSync(dir,{recursive:true});
  for(const entry of entries){
    const name=entry.entryName.replace(/\\/g,'/'),parts=name.split('/').filter(Boolean);
    if(!parts.length)continue;
    if(name.startsWith('/')||/^[a-z]:/i.test(name)||parts.some(p=>p==='..'||p.startsWith('.'))||((entry.attr>>>16)&0xf000)===0xa000)throw fail('The archive contains an unsafe path or symbolic link.');
    if(entry.header.size>150*1024*1024||(bytes+=entry.header.size)>150*1024*1024)throw fail('The expanded site is too large.');
    const target=path.resolve(dir,...parts);if(!target.startsWith(path.resolve(dir)+path.sep))throw fail('Unsafe archive path.');
    if(entry.isDirectory)fs.mkdirSync(target,{recursive:true});else{const data=entry.getData();if(data.length!==entry.header.size)throw fail('An archive entry has an invalid size.');fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,data);}
  }
  flattenNestedSiteRoot(dir);
  if(!fs.existsSync(path.join(dir,'index.html'))||!fs.statSync(path.join(dir,'index.html')).isFile()||!fs.statSync(path.join(dir,'index.html')).size)throw fail('The website must contain a non-empty index.html.');
}
function formSchema(data){
  const elements={};
  function visit(node){if(!node||typeof node!=='object')return;if(node.type?.startsWith('form-')){const out={};for(const key of ['id','type','label','fieldLabel','name','field','required','inputType','minLength','maxLength','formName','formRef','formDestination','formAction'])if(node[key]!==undefined)out[key]=node[key];elements[node.id]=out;}(node.children||[]).forEach(visit);}
  (data.pages||[]).forEach(p=>Object.values(p.elements||{}).forEach(visit));Object.values(data.elements||{}).forEach(visit);
  return {elements,fields:Array.isArray(data.fields)?data.fields:[]};
}
function pinForms(dir,fileId,releaseId){
  if(!fileId)return;
  function visit(at){for(const entry of fs.readdirSync(at,{withFileTypes:true})){const file=path.join(at,entry.name);if(entry.isDirectory())visit(file);else if(entry.name.endsWith('.html')){const html=fs.readFileSync(file,'utf8');const next=html.replace(/<form\b[^>]*>/gi,tag=>{
    if(!/data-more-project-form=["']1["']/i.test(tag))return tag;
    return tag.replace(/\baction=(["'])(.*?)\1/i,(whole,quote,action)=>{try{const url=new URL(action.replace(/&amp;/g,'&'));if(!url.pathname.endsWith('/forms/'+encodeURIComponent(fileId)+'/submit'))return whole;url.searchParams.set('release',releaseId);return 'action='+quote+url.href.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+quote;}catch{return whole;}});
  });if(next!==html)fs.writeFileSync(file,next);}}}
  visit(dir);
}
function publicRelease(row,active){return {id:row.id,version:row.version,label:row.label,kind:row.kind,created_at:row.created_at,files:Number(row.file_count),bytes:Number(row.byte_count),pages:Number(row.page_count),active:row.id===active};}
async function siteForFile(userId,fileId){
  const file=await db.get('SELECT id FROM files WHERE id=? AND owner_id=?',[fileId,userId]);if(!file)throw fail('Project not found.',404);
  return await db.get('SELECT id,slug,url,active_release_id FROM hosted_sites WHERE file_id=? AND user_id=? ORDER BY created_at DESC LIMIT 1',[fileId,userId])||null;
}
async function releases(userId,siteId){
  const site=await db.get('SELECT id,url,active_release_id FROM hosted_sites WHERE id=? AND user_id=?',[siteId,userId]);if(!site)throw fail('Published site not found.',404);
  return {site,releases:(await db.all('SELECT * FROM hosted_site_releases WHERE site_id=? ORDER BY version DESC LIMIT 50',[siteId])).map(r=>publicRelease(r,site.active_release_id))};
}
async function publish(userId,zipPath,opts={}){
  await require('./designPublishingPolicy').assertHostedToolFile(userId,opts.fileId);
  const origin=hostingOrigin(),releaseId=crypto.randomUUID(),incoming=path.join(SITES_DIR,'.incoming',releaseId);let finalDir,legacyDir,committed=false;
  const quota=await require('./deployLimits').assertDeployAllowed(userId);if(!quota.ok)throw fail(quota.error,429);
  try{
    unpack(zipPath,incoming);
    const result=await db.transaction(async tx=>{
      if(opts.fileId){const file=await tx.get('SELECT id FROM files WHERE id=? AND owner_id=? FOR UPDATE',[opts.fileId,userId]);if(!file)throw fail('Project not found.',404);}
      const previous=opts.fileId?await tx.get('SELECT * FROM hosted_sites WHERE file_id=? AND user_id=? ORDER BY created_at DESC LIMIT 1 FOR UPDATE',[opts.fileId,userId]):null;
      if(opts.baseReleaseId!==undefined&&(opts.baseReleaseId||null)!==(previous?.active_release_id||null))throw fail('The live site changed. Refresh releases before publishing.',409);
      const plan=planHostTarget(previous,{fileId:opts.fileId,title:opts.title}),siteId=previous?.id||crypto.randomUUID(),url=origin+'/h/'+plan.slug+'/',ts=new Date().toISOString();
      let canvas=null;
      if(opts.fileId){canvas=await tx.get('SELECT data,revision FROM file_canvas WHERE file_id=?',[opts.fileId]);if(opts.sourceRevision!=null&&Number(canvas?.revision)!==Number(opts.sourceRevision))throw fail('The saved project changed. Save and publish again.',409);}
      const schema=canvas?JSON.stringify(formSchema(JSON.parse(canvas.data))):null;
      if(!previous)await tx.run('INSERT INTO hosted_sites(id,user_id,file_id,slug,disk_path,url,created_at) VALUES (?,?,?,?,?,?,?)',[siteId,userId,opts.fileId||null,plan.slug,'',url,ts]);
      async function insertRelease(id,version,label,kind,dir,stats,formData){await tx.run('INSERT INTO hosted_site_releases(id,site_id,version,label,kind,disk_path,checksum,file_count,byte_count,page_count,source_revision,form_schema_json,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',[id,siteId,version,label,kind,dir,stats.checksum,stats.files,stats.bytes,stats.pages,canvas?.revision||null,formData,ts]);}
      if(previous&&!previous.active_release_id){const oldRoot=safeDir(previous.disk_path);if(oldRoot&&fs.existsSync(path.join(getContentRoot(oldRoot),'index.html'))){const oldId=crypto.randomUUID();legacyDir=path.join(SITES_DIR,'.releases',plan.slug,oldId);fs.mkdirSync(path.dirname(legacyDir),{recursive:true});fs.cpSync(getContentRoot(oldRoot),legacyDir,{recursive:true});await insertRelease(oldId,1,'Previous published site','legacy',legacyDir,inspect(legacyDir),null);}}
      const max=await tx.get('SELECT COALESCE(MAX(version),0)::int AS n FROM hosted_site_releases WHERE site_id=?',[siteId]),version=max.n+1;
      pinForms(incoming,opts.fileId,releaseId);const stats=inspect(incoming);
      finalDir=path.join(SITES_DIR,'.releases',plan.slug,releaseId);fs.mkdirSync(path.dirname(finalDir),{recursive:true});fs.renameSync(incoming,finalDir);
      const label=String(opts.label||'Version '+version).trim().slice(0,100)||'Version '+version;
      await insertRelease(releaseId,version,label,'publish',finalDir,stats,schema);
      await tx.run('UPDATE hosted_sites SET active_release_id=?,disk_path=?,url=? WHERE id=? AND user_id=?',[releaseId,finalDir,url,siteId,userId]);
      await tx.run("INSERT INTO deploy_history(id,user_id,provider,status,url,message,format,error_detail,created_at) VALUES (?,?,'more','success',?,?,'html',NULL,?)",[crypto.randomUUID(),userId,url,'Published version '+version,ts]);
      if(opts.fileId)await tx.run('UPDATE files SET deploy_url=?,updated_at=? WHERE id=? AND owner_id=?',[url,ts,opts.fileId,userId]);
      return {id:siteId,release_id:releaseId,version,slug:plan.slug,url,siteDir:finalDir,republished:!!previous};
    });
    committed=true;return result;
  }finally{
    fs.rmSync(incoming,{recursive:true,force:true});
    if(!committed)for(const dir of [finalDir,legacyDir])if(dir){
      // A lost COMMIT acknowledgement must never delete a committed release.
      try{const referenced=await db.get('SELECT id FROM hosted_site_releases WHERE disk_path=?',[dir]);if(!referenced)fs.rmSync(dir,{recursive:true,force:true});}catch(_){/* Keep uncertain files for recovery. */}
    }
  }
}
async function rollback(userId,siteId,releaseId,baseReleaseId){
  if(typeof baseReleaseId!=='string')throw fail('Refresh releases before restoring a version.');
  return db.transaction(async tx=>{
    const site=await tx.get('SELECT * FROM hosted_sites WHERE id=? AND user_id=? FOR UPDATE',[siteId,userId]);if(!site)throw fail('Published site not found.',404);
    await require('./designPublishingPolicy').assertHostedToolFile(userId,site.file_id,tx);
    if(site.active_release_id!==baseReleaseId)throw fail('The live site changed. Refresh releases before restoring.',409);
    const release=await tx.get('SELECT * FROM hosted_site_releases WHERE id=? AND site_id=?',[releaseId,siteId]);if(!release)throw fail('Release not found.',404);
    const dir=safeDir(release.disk_path);if(!dir||!fs.existsSync(path.join(dir,'index.html')))throw fail('The release files are unavailable. The live site was retained.',409);
    if(inspect(dir).checksum!==release.checksum)throw fail('The release files changed. The live site was retained.',409);
    if(site.active_release_id!==release.id){await tx.run('UPDATE hosted_sites SET active_release_id=?,disk_path=? WHERE id=? AND user_id=?',[release.id,dir,siteId,userId]);await tx.run("INSERT INTO deploy_history(id,user_id,provider,status,url,message,format,error_detail,created_at) VALUES (?,?,'more','success',?,?,'html',NULL,?)",[crypto.randomUUID(),userId,site.url,'Restored version '+release.version,new Date().toISOString()]);}
    return {url:site.url,release_id:release.id,version:release.version};
  });
}
async function publishedDir(slug){
  if(!/^[a-z0-9-]+$/.test(slug||''))return null;
  const row=await db.get('SELECT disk_path FROM hosted_sites WHERE slug=?',[slug]);return row?safeDir(row.disk_path):null;
}
module.exports={SCHEMA_SQL,publish,releases,rollback,siteForFile,publishedDir,hostingOrigin};
