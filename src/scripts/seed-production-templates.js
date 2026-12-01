/** Publish the current native collection. Prefer Admin → Templates for normal use. */
'use strict';
require('dotenv').config({quiet:true});
const db=require('../lib/db');
(async()=>{
  if(process.argv.includes('--no-purge'))throw new Error('Use Admin → Templates to manage individual templates; --no-purge is no longer supported.');
  await db.init();
  try {const result=await require('../lib/nativeTemplateCatalog').publish(db);console.log('Published',result.published,'native templates; replaced',result.deleted,'previous catalog entries.');}
  finally{await db.close();}
})().catch(error=>{console.error(error.message);process.exitCode=1;});
