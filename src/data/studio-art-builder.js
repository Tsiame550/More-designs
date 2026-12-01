/* Shared native-layer authoring helpers for admin-imported photographic templates. */
'use strict';
const BASE='/template-assets/studio-art/';
const DISPLAY='"StudioArtDisplay", sans-serif';
/** Compute composition. Returns an object containing document, page, text, shape, photo, finish. */
function composition(slug,name,category,purpose){
 const document={product:'studio',version:1,format:'custom',designType:category,marketingPurpose:purpose,pages:[],masters:[],textStyles:[],brand:{},customFonts:[{id:'showcase-display',family:'StudioArtDisplay',label:'Studio Art Display',stack:DISPLAY,dataUrl:BASE+'display.ttf'}],artDirection:{collection:'Photo Art / Volume 02',sourceImagery:'AI-generated photographic source assets. All layout, typography, shapes and effects are editable.',capabilities:[]}};
 let page,seq=0;
 const add=/** Add type and props. Returns block. */ (type,props)=>{const block=Object.assign({id:slug+'-layer-'+(++seq),type,x:0,y:0,width:100,height:100,zIndex:page.blocks.length+1,rotation:0,opacity:1,fill:'transparent',fontFamily:'Arial, sans-serif',fontWeight:400,fontSize:24,lineHeight:1.2,color:'#242822'},props);page.blocks.push(block);return block;};
 return {document,
  /** Compute page. Returns page. */ page(name,width,height,background){page={id:slug+'-page-'+(document.pages.length+1),name,width,height,background,margin:64,blocks:[]};document.pages.push(page);return page;},
  /** Compute text. Returns the result of add. */ text(text,x,y,width,height,fontSize,props={}){return add('headline',Object.assign({text,x,y,width,height,fontSize,layerName:text.replace(/\n/g,' ').slice(0,55),templateSlot:'copy-'+(seq+1)},props));},
  /** Compute shape. Returns the result of add. */ shape(shapeKind,x,y,width,height,fill,props={}){return add('shape',Object.assign({shapeKind,x,y,width,height,fill,stroke:'transparent',strokeWidth:0},props));},
  /** Compute photo. Returns the result of add. */ photo(file,x,y,width,height,props={}){const dimensions={sneaker:[1254,1254],coffee:[1536,1024],retreat:[1024,1536],dancer:[1024,1536],portrait:[1024,1536],perfume:[1145,1374],fashion:[1024,1536],headphones:[1254,1254],burger:[1312,1199]}[file];return add('image',Object.assign({src:BASE+file+'.png',x,y,width,height,objectFit:'contain',sourceWidth:dimensions[0],sourceHeight:dimensions[1],templateSlot:'hero',campaignRole:'hero',layerName:'Photograph / '+file,assetCredit:{name:file+' / generated source photograph',provider:'More Studio · generated photographic asset',meta:{generation:'AI-generated source imagery',collection:'Photo Art / Volume 02',fictional:true}}},props));},
  /** Compute finish. Returns an object containing slug, name, description, category, format, theme. */ finish(file,description,capabilities){document.artDirection.capabilities=capabilities;return {slug,name,description,category,format:'custom',theme:'classic',publication_mode:'design',preview_url:BASE+slug+'-preview.png',pages:document.pages.map(/** Build a result with name. */ p=>({name:p.name})),featured:true,sort_order:10+['velocity-launch','ritual-coffee','still-retreat'].indexOf(slug),content:{document,images:{hero:{src:BASE+file+'.png',credit:'More Studio · generated photographic source asset'}},text:{}}};}
 };
}

module.exports={composition,BASE,DISPLAY};
