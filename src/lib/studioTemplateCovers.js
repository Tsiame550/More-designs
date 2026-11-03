/* Verified packaged covers are a fallback only for unchanged bundled artwork. */
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),manifestPath=path.join(root,'template-assets/studio-art/covers-manifest.json');
function canonical(value){if(Array.isArray(value))return value.map(canonical);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>[k,canonical(value[k])]));return value;}
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const contentHash=content=>hash(JSON.stringify(canonical(content)));
function sourcePaths(t){const files=new Set([t.preview_url]);for(const page of t.content.document.pages)for(const b of page.blocks)if(b.src)files.add(b.src);for(const image of Object.values(t.content.images||{}))if(image.src)files.add(image.src);for(const font of t.content.document.customFonts||[])if(font.dataUrl)files.add(font.dataUrl);return [...files];}
function localFile(url){if(!url.startsWith('/template-assets/studio-art/')||url.includes('..')||url.includes('?')||url.includes('#'))throw Error('Only bundled photo-art files qualify for a packaged cover.');return path.join(root,url);}
function writeManifest(pack){const templates=pack.map(t=>({slug:t.slug,contentHash:contentHash(t.content),preview:t.preview_url,files:Object.fromEntries(sourcePaths(t).map(url=>[url,hash(fs.readFileSync(localFile(url)))]))}));fs.writeFileSync(manifestPath,JSON.stringify({version:1,templates},null,2)+'\n');}
function packagedCover(content,options={}){
 const read=options.readFile||fs.readFileSync;
 let manifest;try{manifest=JSON.parse(read(manifestPath,'utf8'));}catch(_){return null;}
 if(manifest.version!==1)return null;const entry=manifest.templates.find(t=>t.contentHash===contentHash(content));if(!entry)return null;
 const current=require('../data/studio-art-pack').find(t=>t.slug===entry.slug);if(!current||contentHash(current.content)!==entry.contentHash||current.preview_url!==entry.preview)return null;
 try{if(sourcePaths(current).some(url=>!entry.files[url]||hash(read(localFile(url)))!==entry.files[url]))return null;return read(localFile(entry.preview));}catch(_){return null;}
}
module.exports={writeManifest,packagedCover,contentHash};
