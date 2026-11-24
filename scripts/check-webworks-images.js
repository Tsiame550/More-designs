'use strict';
const diagnostics=require('../src/lib/photoSourceDiagnostics');
const {runStage}=require('./webworks-live-stage');
async function checkImages(options={}) {
  const catalog=options.catalog || require('../src/lib/mediaLibrary'),log=options.log || console.log;
  const configured=!!String(process.env.PIXABAY_API_KEY || '').trim();
  log('Pixabay key: '+(configured?'configured (value hidden)':'not configured; using Openverse'));
  let found;
  try {
    found=await runStage('PHOTO SEARCH',20000,signal=>catalog.items({category:'photos',q:options.query || 'children learning',limit:3,provider:configured?'pixabay':undefined,diagnostics:true,signal}),log);
  } catch(error) {
    for(const source of error.photoSources || [diagnostics.failure('Photo search',error)])log(diagnostics.describe(source));
    log('FAIL: photo search could not complete on this machine. No Gemini request or project change was made.');
    if(error.photoSources?.some(row=>row.provider==='Pixabay'&&['rejected','blocked'].includes(row.state)))log('Check PIXABAY_API_KEY and key/IP access restrictions in this project’s .env.');
    if(error.photoSources?.some(row=>['network','timeout'].includes(row.state)))log('Check this machine’s DNS, firewall or proxy access to the reported image sources.');
    return 1;
  }
  for(const source of found.photoSources || [])log(diagnostics.describe(source));
  if(!found.items?.length){log('No photos matched this query. Sources responded; try another subject.');return 2;}
  log('SEARCH OK: '+found.items.length+' photo result(s). Checking actual image bytes…');
  try {
    const file=await runStage('IMAGE DOWNLOAD',12000,signal=>catalog.load('photos',found.items[0].id,{signal}),log);
    if(!file.body?.length || !/^image\//.test(file.mime))throw Object.assign(Error('Invalid image response'),{code:'PHOTO_RESULT_INVALID'});
    log('DOWNLOAD OK: '+file.body.length+' bytes ('+file.mime+')'+(file.downloadSource?' via '+file.downloadSource:'')+'.');
    log('PASS: live photo lookup and image download. No Gemini request or project change was made.');return 0;
  } catch(error) {for(const attempt of error.imageAttempts || [diagnostics.failure('Image download',error)])log(diagnostics.describe(attempt));log('FAIL: search returned results, but image bytes could not be loaded from this machine.');return 1;}
}
module.exports=checkImages;
if(require.main===module) {
  require('dotenv').config({path:require('node:path').resolve(__dirname,'../.env'),quiet:true});
  // This disposable diagnostic owns the process. Exit also closes any transport
  // that ignored its stage deadline; no application server is running here.
  checkImages({query:process.argv.slice(2).join(' ') || undefined}).then(code=>process.exit(code)).catch(error=>{console.error(diagnostics.describe(diagnostics.failure('Image check',error)));process.exit(1);});
}
