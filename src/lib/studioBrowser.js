'use strict';
const fs=require('fs'),path=require('path');
const SETUP='Run npm run setup:studio-renderer, then restart the server. You can also set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH to an installed Chrome or Edge executable.';
/** Compute browser candidates. Returns candidates. */
function browserCandidates({env=process.env,platform=process.platform,bundledPath}={}){
 const p=platform==='win32'?path.win32:path.posix,candidates=[];
 const add=/** Add value. */ value=>{if(value&&!candidates.includes(value))candidates.push(value);};
 add(String(env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||'').trim().replace(/^"|"$/g,''));add(bundledPath);
 const names=platform==='win32'?['chrome.exe','msedge.exe','chromium.exe']:['chromium','chromium-browser','google-chrome','google-chrome-stable','microsoft-edge'];
 (env.PATH||'').split(platform==='win32'?';':':').filter(Boolean).forEach(/** Visit each entry while preparing browser candidates. */ dir=>names.forEach(/** Apply add to this entry. */ name=>add(p.join(dir,name))));
 if(platform==='win32'){
  [env.PROGRAMFILES,env['PROGRAMFILES(X86)'],env.LOCALAPPDATA,'C:\\Program Files','C:\\Program Files (x86)'].filter(Boolean).forEach(/** Apply add to this entry. */ dir=>{add(p.join(dir,'Google','Chrome','Application','chrome.exe'));add(p.join(dir,'Microsoft','Edge','Application','msedge.exe'));});
 }else if(platform==='darwin'){
  ['/Applications',env.HOME&&p.join(env.HOME,'Applications')].filter(Boolean).forEach(/** Apply add to this entry. */ dir=>{add(p.join(dir,'Google Chrome.app','Contents','MacOS','Google Chrome'));add(p.join(dir,'Microsoft Edge.app','Contents','MacOS','Microsoft Edge'));});
 }else names.forEach(/** Apply add to this entry. */ name=>{add('/usr/bin/'+name);add('/opt/google/chrome/'+name);});
 return candidates;
}
/** Compute launch studio browser. Returns the result of chromium.launch. */
async function launchStudioBrowser(options={}){
 const chromium=options.chromium||require('playwright').chromium,env=options.env||process.env,platform=options.platform||process.platform,exists=options.exists||fs.existsSync;
 const candidates=browserCandidates({env,platform,bundledPath:chromium.executablePath()}).filter(exists),failures=[];
 for(const executablePath of candidates){try{return await chromium.launch({headless:true,executablePath,args:platform==='linux'?['--no-sandbox']:[],timeout:15000});}catch(error){failures.push(error);}}
 const error=new Error('No usable Chromium browser is available for Studio rendering. '+SETUP);error.code='STUDIO_BROWSER_UNAVAILABLE';error.status=503;error.cause=failures[0];throw error;
}
module.exports={browserCandidates,launchStudioBrowser,SETUP};
