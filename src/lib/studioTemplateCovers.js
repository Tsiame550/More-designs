/* Verified packaged covers are a fallback only for unchanged bundled artwork. */
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),manifestPath=path.join(root,'template-assets/studio-art/covers-manifest.json');
/** Compute canonical. Returns value. */
function canonical(value){if(Array.isArray(value))return value.map(canonical);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().filter(/** Exclude matching value.k and undefined. */ k=>value[k]!==undefined).map(/** Build a result tuple. */ k=>[k,canonical(value[k])]));return value;}
const hash=/** Hash bytes. Returns the result of crypto.createHash.update.digest. */ bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const contentHash=/** Compute content hash. Returns the result of hash. */ content=>hash(JSON.stringify(canonical(content)));
/** Compute source paths. Returns an array. */
function sourcePaths(t){const files=new Set([t.preview_url]);for(const page of t.content.document.pages)for(const b of page.blocks)if(b.src)files.add(b.src);for(const image of Object.values(t.content.images||{}))if(image.src)files.add(image.src);for(const font of t.content.document.customFonts||[])if(font.dataUrl)files.add(font.dataUrl);return [...files];}
/** Compute local file. Returns the result of path.join. */
function localFile(url){if(!url.startsWith('/template-assets/studio-art/')||url.includes('..')||url.includes('?')||url.includes('#'))throw Error('Only bundled photo-art files qualify for a packaged cover.');return path.join(root,url);}
/** Write manifest. Accesses filesystem data. */
function writeManifest(pack){const templates=pack.map(/** Build a result with slug, contentHash, preview, files. */ t=>({slug:t.slug,contentHash:contentHash(t.content),preview:t.preview_url,files:Object.fromEntries(sourcePaths(t).map(/** Build a result tuple. Accesses filesystem data. */ url=>[url,hash(fs.readFileSync(localFile(url)))]))}));fs.writeFileSync(manifestPath,JSON.stringify({version:1,templates},null,2)+'\n');}
/** Compute packaged cover. */
function packagedCover(content,options={}){
 const read=options.readFile||fs.readFileSync;
 let manifest;try{manifest=JSON.parse(read(manifestPath,'utf8'));}catch(_){return null;}
 if(manifest.version!==1)return null;const entry=manifest.templates.find(/** Match t.content hash to content hash. */ t=>t.contentHash===contentHash(content));if(!entry)return null;
 const current=require('../data/studio-art-pack').find(/** Match t.slug to entry.slug. */ t=>t.slug===entry.slug);if(!current||contentHash(current.content)!==entry.contentHash||current.preview_url!==entry.preview)return null;
 try{if(sourcePaths(current).some(/** Exclude entry.files.url or exclude matching hash and entry.files.url. */ url=>!entry.files[url]||hash(read(localFile(url)))!==entry.files[url]))return null;return read(localFile(entry.preview));}catch(_){return null;}
}
module.exports={writeManifest,packagedCover,contentHash};
