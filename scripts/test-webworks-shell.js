'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'..');
const agentPlans=[],agentRequests=[],formSubmissions=[];
let formStatus=200;
const server = http.createServer(/** Complete http.createServer; run URL and res.setHeader. Accesses filesystem data and writes the HTTP response. */ async(req,res)=>{
  const url = new URL(req.url,'http://localhost');
  res.setHeader('Access-Control-Allow-Origin',req.headers.origin||'*');res.setHeader('Access-Control-Allow-Credentials','true');res.setHeader('Access-Control-Allow-Headers','*');
  if(req.method==='OPTIONS'){res.end();return;}
  if(url.pathname==='/form-submit-test'){let body='';for await(const chunk of req)body+=chunk;formSubmissions.push(body);res.statusCode=formStatus;res.end('{}');return;}
  if(url.pathname==='/media/items'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({items:[{name:'Library subject',src:'/scripts/fixtures/studio-subject-astronaut.png',meta:{license:'cc0',creator:'Test artist'}}]}));return;}
  if(url.pathname==='/billing/summary'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({plan:'pro',feature_flags:{ai:true}}));return;}
  if(url.pathname==='/ai/messages'){let input='';for await(const chunk of req)input+=chunk;const request=JSON.parse(input||'{}');agentRequests.push(request);const response=agentPlans.shift()||{mode:'chat',message:'Try a clearer headline and more breathing room around the main section.',actions:[]};res.setHeader('Content-Type','application/json');res.end(JSON.stringify({text:JSON.stringify(response)}));return;}

  const filename = path.resolve(root,'.'+decodeURIComponent(url.pathname));
  if(filename.startsWith(root+path.sep)&&fs.existsSync(filename)&&fs.statSync(filename).isFile()){
    res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[path.extname(filename)]||'application/octet-stream');
    let bytes=fs.readFileSync(filename);
    if(url.pathname==='/app.html')bytes=bytes.toString().replace('<!-- MORE_EDITOR_SCRIPTS -->',require('./editor-scripts').map(/** Complete require.map. */ src=>'<script src="/'+src+'"></script>').join('\n'));
    res.end(bytes);return;
  }
  res.setHeader('Content-Type','application/json');res.end(JSON.stringify({ok:true,user:{id:'shell-test',name:'Designer',plan:'pro'},files:[],assets:[],kits:[],notifications:[],templates:[]}));
});
(/** Initialize the test webworks shell module in its private scope. Accesses filesystem data. */ async()=>{
  await new Promise(/** Connect completion and rejection for the test webworks shell promise. */ resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
  let browser;
  try{
    browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
    const context=await browser.newContext({viewport:{width:1440,height:1000}});
    await context.addInitScript(/** Complete context.addInitScript; run localStorage.setItem. Updates browser storage. */ ()=>{try{localStorage.setItem('more_api_token','shell-test');}catch(_) {}});
    await context.route('**/*',/** Complete context.route; compute abort. Performs a network request. */ route=>{const u=new URL(route.request().url());if(u.hostname==='localhost'&&u.port==='3001')return route.continue({url:origin+u.pathname+u.search});if(u.origin===origin||['data:','blob:'].includes(u.protocol))return route.continue();return route.abort();});
    const page=await context.newPage();page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',/** Handle pageerror for page. */ e=>errors.push(e.message));
    await page.goto(origin+'/app.html',{waitUntil:'domcontentloaded'});
    await page.locator('#ww-device-slot #breakpoint-bar').waitFor();
    await page.waitForFunction(/** Complete page.waitForFunction; run document.querySelector. */ ()=>typeof Canvas!=='undefined'&&document.querySelector('#canvas-viewport'));
    const id=await page.evaluate(/** Complete page.evaluate; select t.id. */ ()=>{const t=State.addElement({type:'text',text:'Spaces for living well.',label:'Hero heading',x:80,y:160,width:580,height:180,fontSize:72,fontFamily:'Georgia',fill:'#29252c'});Canvas.renderAll();Canvas.selectElement(t.id);return t.id;});
    if(process.env.WEBWORKS_TEXTFIT_ONLY){
      const baseline=await page.evaluate(/** Start with deliberately undersized plain text using a local font. */ id=>{CanvasFeatures.setAutoFit(false);State.updateElement(id,{text:'Create beautiful pages with clear typography and thoughtful spacing. This paragraph should remain fully readable when the design gets narrower.',fontFamily:'Arial',fontSize:20,lineHeight:1.5,width:260,height:20,textWrap:false});Canvas.selectElement(id);return {history:State.get('history').past.length,text:State.getElement(id).text};},id);
      await page.locator('[data-inspector-group=style]').click();await page.locator('#typo-fit-height').click();await page.waitForFunction(/** Wait until measured height has been applied. */ id=>State.getElement(id).height>20&&State.getElement(id).textWrap===true,id);
      const desktop=await page.evaluate(/** Fit should preserve text, width and typography while recording one action. */ id=>({raw:structuredClone(State.getElement(id)),history:State.get('history').past.length}),id);assert.equal(desktop.raw.width,260);assert.equal(desktop.raw.fontSize,20);assert.equal(desktop.raw.text,baseline.text);assert.equal(desktop.history,baseline.history+1);
      await page.evaluate(/** Make a separate narrow mobile text box with wrapping disabled. */ id=>{CanvasFeatures.setActiveBreakpoint('mobile');State.updateElement(id,{width:160,height:20,fontSize:18,textWrap:false});Canvas.selectElement(id);},id);await page.locator('#typo-fit-height').click();await page.waitForFunction(/** Wait for the independent mobile height override. */ id=>State.getElement(id).responsive.mobile.height>20&&State.getElement(id).responsive.mobile.textWrap===true,id);
      const mobile=await page.evaluate(/** The source desktop values must remain unchanged. */ id=>({raw:structuredClone(State.getElement(id)),resolved:CanvasFeatures.resolveElement(State.getElement(id)),history:State.get('history').past.length,html:CodeGen.generatePage('html')}),id);assert.equal(mobile.raw.height,desktop.raw.height);assert.equal(mobile.raw.width,260);assert.equal(mobile.raw.fontSize,20);assert.equal(mobile.resolved.width,160);assert.equal(mobile.resolved.fontSize,18);assert.ok(mobile.resolved.height>20);
      await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Undo reverses height and wrapping together. */ id=>State.getElement(id).responsive.mobile.height,id),20);assert.equal(await page.evaluate(/** Wrapping belongs to the same undo action. */ id=>State.getElement(id).responsive.mobile.textWrap,id),false);await page.keyboard.press('Control+Shift+Z');
      await page.locator('#typo-textwrap').click();assert.equal(await page.evaluate(/** The wrap toggle must invert the effective mobile value. */ id=>State.getElement(id).responsive.mobile.textWrap,id),false);assert.equal(await page.evaluate(/** The ordinary wrap toggle must not modify desktop wrapping. */ id=>State.getElement(id).textWrap,id),true);await page.locator('#btn-undo').click();
      const preview=await context.newPage();await preview.setViewportSize({width:390,height:844});await preview.setContent(mobile.html);const bounds=await preview.locator('[data-more-id="'+id+'"]').evaluate(/** The exported text box should fit all wrapped lines without clipping. */ node=>({width:node.clientWidth,height:node.clientHeight,content:node.scrollHeight,font:parseFloat(getComputedStyle(node).fontSize)}));assert.equal(bounds.width,160);assert.equal(bounds.font,18);assert.ok(bounds.content<=bounds.height+1,JSON.stringify(bounds));await preview.close();
      const noOp=await page.evaluate(/** An already-fitted box and locked text must not add undo entries. */ async id=>{State.markSaved();const before=State.get('history').past.length;const same=await Canvas.fitTextHeight(id);State.updateElementSilent(id,{locked:true});const locked=await Canvas.fitTextHeight(id);State.updateElementSilent(id,{locked:false});return {same,locked,before,after:State.get('history').past.length,dirty:State.get('isDirty')};},id);assert.equal(noOp.same,false);assert.equal(noOp.locked,false);assert.equal(noOp.after,noOp.before);assert.equal(noOp.dirty,false);
      const canceled=await page.evaluate(/** A device switch while fonts are pending must cancel the stale fit. */ async id=>{const original=TextLayoutEngine.ensureFontFamilyLoaded;let release;const waiting=new Promise(/** Hold the font step until after the device changes. */ resolve=>{release=resolve;});TextLayoutEngine.ensureFontFamilyLoaded=/** Reuse the controlled font-loading promise. */ ()=>waiting;try{const before=State.get('history').past.length,pending=Canvas.fitTextHeight(id);CanvasFeatures.setActiveBreakpoint('tablet');release();return {changed:await pending,before,after:State.get('history').past.length};}finally{TextLayoutEngine.ensureFontFamilyLoaded=original;}},id);assert.equal(canceled.changed,false);assert.equal(canceled.after,canceled.before);
      assert.deepEqual(errors,[]);console.log('Plain text fitting: measured wrapped height, separate mobile geometry, effective wrap toggle, one-step undo/redo, no-op/lock protection, font-race cancellation and unclipped exported text passed');return;
    }
    if(process.env.WEBWORKS_FIT_ONLY){
      const setup=await page.evaluate(/** Prepare an oversized heading plus cases that must remain manual review. */ id=>{
        CanvasFeatures.setAutoFit(false);State.updateElement(id,{responsive:{tablet:{width:420,fontSize:48},mobile:{x:10,width:420,fontSize:30}}});
        const rotated=State.addElement({type:'rect',label:'Rotated review',x:0,y:10,width:200,height:400,rotation:90});
        const locked=State.addElement({type:'rect',label:'Locked review',x:0,y:10,width:700,height:100,locked:true});
        const free=State.addElement({type:'frame',label:'Freehand children',x:0,y:10,width:600,height:100,children:[{id:'free-child',type:'rect',x:0,y:0,width:100,height:50}]});
        Canvas.renderAll();State.markSaved();return {rotated:rotated.id,locked:locked.id,free:free.id,base:structuredClone(State.getElement(id)),history:State.get('history').past.length,active:State.get('activeBreakpointId')};
      },id);
      await page.locator('#ww-responsive-options summary').click();await page.locator('#ww-check-overflow').click();
      for(const protectedId of [setup.rotated,setup.locked,setup.free])assert.equal(await page.locator('[data-overflow-fit="'+protectedId+'"]').count(),0);
      await page.locator('[data-overflow-fit="'+id+'"][data-fit-breakpoint="mobile"]').click();
      const fitted=await page.evaluate(/** The fit must change only the target device's horizontal fields. */ id=>({raw:structuredClone(State.getElement(id)),active:State.get('activeBreakpointId'),history:State.get('history').past.length,dirty:State.get('isDirty')}),id);assert.equal(fitted.raw.responsive.mobile.width,390);assert.equal(fitted.raw.responsive.mobile.x,0);assert.equal(fitted.raw.responsive.mobile.fontSize,30);assert.equal(fitted.raw.height,setup.base.height);assert.equal(fitted.raw.width,setup.base.width);assert.deepEqual(fitted.raw.responsive.tablet,setup.base.responsive.tablet);assert.equal(fitted.active,setup.active);assert.equal(fitted.history,setup.history+1);assert.equal(fitted.dirty,true);assert.equal(await page.locator('[data-overflow-id="'+id+'"][data-overflow-breakpoint="mobile"]').count(),0);
      await page.keyboard.press('Escape');await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Undo restores the previous device sizing. */ id=>State.getElement(id).responsive.mobile.width,id),420);await page.keyboard.press('Control+Shift+Z');assert.equal(await page.evaluate(/** Redo reapplies the same horizontal fit. */ id=>State.getElement(id).responsive.mobile.width,id),390);
      const guards=await page.evaluate(/** Already-fitting, locked, rotated and freehand-container requests are no-ops. */ ({id,setup})=>{State.markSaved();const before=State.get('history').past.length;return {values:[CanvasFeatures.fitResponsiveWidth(id,'mobile'),CanvasFeatures.fitResponsiveWidth(setup.locked,'mobile'),CanvasFeatures.fitResponsiveWidth(setup.rotated,'mobile'),CanvasFeatures.fitResponsiveWidth(setup.free,'mobile'),CanvasFeatures.fitResponsiveWidth(id,'desktop')],before,after:State.get('history').past.length,dirty:State.get('isDirty')};},{id,setup});assert.ok(guards.values.every(/** Protected or unnecessary fits must not mutate. */ value=>value===false));assert.equal(guards.after,guards.before);assert.equal(guards.dirty,false);
      const stack=await page.evaluate(/** An enabled grid must reflow after its target width is fitted. */ ()=>{const parent=State.addElement({type:'frame',label:'Fit grid',x:10,y:500,width:600,height:200});State.updateElementSilent(parent.id,{autoLayout:{enabled:true,direction:'grid',columns:3,gap:16,padding:{top:16,right:16,bottom:16,left:16}},children:[0,1,2].map(/** Create fill cells for width reflow. */ index=>({id:'fit-cell-'+index,type:'rect',x:0,y:0,width:100,height:60,alSizing:'fill'}))});AutoLayout.syncLayout(parent.id);State.notifyElements();const fitted=CanvasFeatures.fitResponsiveWidth(parent.id,'mobile');CanvasFeatures.setActiveBreakpoint('mobile');return {id:parent.id,fitted,resolved:CanvasFeatures.resolveElement(State.getElement(parent.id)),html:CodeGen.generatePage('html')};});assert.equal(stack.fitted,true);assert.ok(Math.abs(stack.resolved.children[0].width-(390-32-32)/3)<.01);
      const preview=await context.newPage();await preview.setViewportSize({width:390,height:844});await preview.setContent(stack.html);const heading=await preview.locator('[data-more-id="'+id+'"]').evaluate(/** Export must honor the fitted mobile geometry and retained typography. */ node=>({x:node.offsetLeft,width:parseFloat(getComputedStyle(node).width),font:parseFloat(getComputedStyle(node).fontSize)}));assert.deepEqual(heading,{x:0,width:390,font:30});await preview.close();assert.deepEqual(errors,[]);console.log('Responsive width fit: one-click review action, isolated target edits, protected cases, no-op history, undo/redo, grid reflow and exported geometry passed');return;
    }
    if(process.env.WEBWORKS_VISIBILITY_ONLY){
      const baseline=await page.evaluate(/** Prepare unrelated device geometry that visibility actions must retain. */ id=>{State.updateElement(id,{responsive:{tablet:{width:420},mobile:{width:300}}});Canvas.selectElement(id);return {history:State.get('history').past.length,active:State.get('activeBreakpointId')};},id);
      await page.locator('#ww-device-visibility summary').click();await page.getByRole('button',{name:'Hide on Tablet',exact:true}).click();
      const hidden=await page.evaluate(/** Target-device visibility must not switch the editor or change the base layer. */ id=>({raw:structuredClone(State.getElement(id)),active:State.get('activeBreakpointId'),history:State.get('history').past.length,dirty:State.get('isDirty')}),id);assert.equal(hidden.raw.visible,true);assert.equal(hidden.raw.responsive.tablet.visible,false);assert.equal(hidden.raw.responsive.tablet.width,420);assert.equal(hidden.raw.responsive.mobile.width,300);assert.equal(hidden.active,baseline.active);assert.equal(hidden.history,baseline.history+1);assert.equal(hidden.dirty,true);
      const preview=await context.newPage();const html=await page.evaluate(/** Export current device visibility to standalone HTML. */ ()=>CodeGen.generatePage('html'));
      for(const width of [1440,768,390]){await preview.setViewportSize({width,height:1000});await preview.setContent(html);const display=await preview.locator('[data-more-id="'+id+'"]').evaluate(/** Read actual visibility at each viewport. */ node=>getComputedStyle(node).display);assert.equal(display==='none',width===768,'tablet hiding must not leak into mobile');}
      await page.getByRole('button',{name:'Use base visibility on Tablet',exact:true}).click();assert.equal(await page.evaluate(/** Inheritance reset preserves independent tablet sizing. */ id=>State.getElement(id).responsive.tablet.width,id),420);assert.equal(await page.evaluate(/** Only the visibility field should be removed. */ id=>State.getElement(id).responsive.tablet.visible,id),undefined);
      await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Undo restores the tablet visibility override. */ id=>State.getElement(id).responsive.tablet.visible,id),false);await page.keyboard.press('Control+Shift+Z');
      const mobileOnly=await page.evaluate(/** Keep a base-hidden layer in export when it is explicitly visible on mobile. */ ()=>{const layer=State.addElement({type:'rect',label:'Mobile only accent',visible:false,x:20,y:400,width:100,height:60,fill:'#14532d'});CanvasFeatures.setDeviceVisibility(layer.id,'mobile',true);return {id:layer.id,html:CodeGen.generatePage('html')};});
      for(const width of [1440,768,390]){await preview.setViewportSize({width,height:1000});await preview.setContent(mobileOnly.html);const display=await preview.locator('[data-more-id="'+mobileOnly.id+'"]').evaluate(/** A mobile-only layer must remain hidden at wider sizes. */ node=>getComputedStyle(node).display);assert.equal(display!=='none',width===390);}await preview.close();
      const noOp=await page.evaluate(/** Equal values, locks, nested selections and desktop targets cannot create mutations. */ id=>{State.markSaved();const before=State.get('history').past.length;const same=CanvasFeatures.setDeviceVisibility(id,'mobile',true),desktop=CanvasFeatures.setDeviceVisibility(id,'desktop',false);State.updateElementSilent(id,{locked:true});const locked=CanvasFeatures.setDeviceVisibility(id,'tablet',true);State.updateElementSilent(id,{locked:false});return {same,desktop,locked,before,after:State.get('history').past.length,dirty:State.get('isDirty')};},mobileOnly.id);assert.equal(noOp.same,false);assert.equal(noOp.desktop,false);assert.equal(noOp.locked,false);assert.equal(noOp.after,noOp.before);assert.equal(noOp.dirty,false);
      assert.deepEqual(errors,[]);console.log('Device visibility: target-only edits, base inheritance, preserved sizing, undo/redo, no-op/lock protection, tablet/mobile cascade and mobile-only exported layers passed');return;
    }
    if(process.env.WEBWORKS_DEVICE_LAYOUT_ONLY){
      const setup=await page.evaluate(/** Create a shared desktop grid with independent narrower device widths. */ ()=>{
        CanvasFeatures.setAutoFit(false);
        const parent=State.addElement({type:'frame',label:'Responsive cards',x:40,y:100,width:600,height:400});
        State.updateElementSilent(parent.id,{children:[0,1,2].map(/** Create equally sized fill cards. */ index=>({id:'device-card-'+index,type:'rect',x:0,y:0,width:100,height:60,fill:'#14532d',visible:true,alSizing:'fill'})),autoLayout:{enabled:true,direction:'grid',columns:3,gap:16,padding:{top:16,left:16,right:16,bottom:16},align:'flex-start',justify:'flex-start'}});
        AutoLayout.syncLayout(parent.id);State.notifyElements();Canvas.renderAll();Canvas.selectElement(parent.id);
        const base=structuredClone(State.getElement(parent.id));CanvasFeatures.setActiveBreakpoint('tablet');State.updateElement(parent.id,{width:500});AutoLayout.patch(parent.id,{columns:2});
        CanvasFeatures.setActiveBreakpoint('mobile');State.updateElement(parent.id,{width:320});Canvas.selectElement(parent.id);return {id:parent.id,base,tablet:structuredClone(State.getElement(parent.id).responsive.tablet)};
      });
      await page.locator('#al-grid-columns').fill('1');await page.locator('#al-grid-columns').press('Tab');await page.locator('#al-gap').fill('12');await page.locator('#al-gap').press('Tab');
      const grid=await page.evaluate(/** Read raw base settings and the effective mobile geometry. */ id=>({raw:structuredClone(State.getElement(id)),resolved:CanvasFeatures.resolveElement(State.getElement(id)),html:CodeGen.generatePage('html')}),setup.id);
      assert.equal(grid.raw.autoLayout.columns,3);assert.equal(grid.raw.autoLayout.gap,16);assert.deepEqual(grid.raw.children,setup.base.children);assert.deepEqual(grid.raw.responsive.tablet,setup.tablet);assert.equal(grid.raw.responsive.mobile.autoLayout.columns,1);assert.equal(grid.resolved.autoLayout.enabled,true);assert.equal(grid.resolved.autoLayout.direction,'grid');assert.equal(grid.resolved.autoLayout.gap,12);assert.equal(grid.resolved.children[0].width,288);assert.equal(grid.resolved.children[1].y,88);
      await page.locator('[data-al-dir="column"]').click();const column=await page.evaluate(/** A mobile direction edit must not overwrite either shared or tablet layout settings. */ id=>({raw:structuredClone(State.getElement(id)),resolved:CanvasFeatures.resolveElement(State.getElement(id)),history:State.get('history').past.length}),setup.id);assert.equal(column.raw.autoLayout.direction,'grid');assert.equal(column.raw.responsive.mobile.autoLayout.direction,'column');assert.ok(Math.abs(column.resolved.children[1].y-(16+(400-32-24)/3+12))<.01);
      await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Undo restores the inherited mobile grid direction. */ id=>CanvasFeatures.resolveElement(State.getElement(id)).autoLayout.direction,setup.id),'grid');await page.keyboard.press('Control+Shift+Z');
      const exported=await context.newPage();for(const width of [1440,768,390]){await exported.setViewportSize({width,height:1000});const expected=await page.evaluate(/** Resolve and export the same parent for the requested device. */ ({id,width})=>{CanvasFeatures.setActiveBreakpoint(width===1440?'desktop':width===768?'tablet':'mobile');return {resolved:CanvasFeatures.resolveElement(State.getElement(id)),html:CodeGen.generatePage('html')};},{id:setup.id,width});await exported.setContent(expected.html);const actual=await exported.locator('[data-more-id="'+setup.id+'"]').evaluate(/** Compare rendered child positions and sizes with numeric canvas geometry. */ node=>({display:getComputedStyle(node).display,children:[...node.children].map(/** Read local child coordinates. */ child=>({x:child.offsetLeft,y:child.offsetTop,width:parseFloat(getComputedStyle(child).width),height:parseFloat(getComputedStyle(child).height)}))}));for(let index=0;index<3;index++){assert.ok(Math.abs(actual.children[index].x-expected.resolved.children[index].x)<1);assert.ok(Math.abs(actual.children[index].y-expected.resolved.children[index].y)<1);assert.ok(Math.abs(actual.children[index].width-expected.resolved.children[index].width)<1);}assert.equal(actual.display,width===390?'flex':'grid');}await exported.close();
      await page.evaluate(/** Reset the stack override without removing the independent width override. */ id=>CanvasFeatures.resetResponsiveProperties([id],['autoLayout']),setup.id);const reset=await page.evaluate(/** Reverting device stack settings restores inherited base configuration. */ id=>({raw:structuredClone(State.getElement(id)),resolved:CanvasFeatures.resolveElement(State.getElement(id))}),setup.id);assert.equal(reset.raw.responsive.mobile.width,320);assert.equal(reset.raw.responsive.mobile.autoLayout,undefined);assert.equal(reset.resolved.autoLayout.columns,3);assert.equal(reset.raw.autoLayout.columns,3);assert.ok(Math.abs(reset.resolved.children[0].width-(320-32-32)/3)<.01,'reset flow still uses the device width');
      const withAuto=await page.evaluate(/** Auto-fit and explicit device flow must compose without changing desktop configuration. */ id=>{AutoLayout.patch(id,{columns:1,gap:10});CanvasFeatures.setAutoFit(true);return {resolved:CanvasFeatures.resolveElement(State.getElement(id)),raw:structuredClone(State.getElement(id))};},setup.id);assert.equal(withAuto.resolved.autoLayout.columns,1);assert.equal(withAuto.raw.autoLayout.columns,3);assert.equal(withAuto.resolved.children[1].x,16);
      assert.deepEqual(errors,[]);console.log('Device stack layout: independent grid columns/gap/direction, inherited settings, unchanged base children, undo/redo, per-device reset and canvas/export agreement passed');return;
    }
    if(process.env.WEBWORKS_OVERFLOW_ONLY){
      const setup=await page.evaluate(/** Create explicit overflow, rotated overhang and a hidden oversized layer. */ id=>{
        CanvasFeatures.setAutoFit(false);State.updateElement(id,{x:10,width:420,responsive:{tablet:{x:10,width:400},mobile:{x:10,width:420}}});
        const rotated=State.addElement({type:'rect',label:'Rotated card',x:0,y:20,width:200,height:400,rotation:90});
        const hidden=State.addElement({type:'rect',label:'Hidden oversize',x:0,y:0,width:2000,height:100,visible:false});
        Canvas.renderAll();State.markSaved();return {rotated:rotated.id,hidden:hidden.id,history:State.get('history').past.length,elements:JSON.stringify(State.peekElements()),active:State.get('activeBreakpointId')};
      },id);
      const inspected=await page.evaluate(/** Check both devices without changing source, selection history or active device. */ ()=>({report:CanvasFeatures.checkResponsiveOverflow(),limited:CanvasFeatures.checkResponsiveOverflow(1),history:State.get('history').past.length,elements:JSON.stringify(State.peekElements()),active:State.get('activeBreakpointId'),dirty:State.get('isDirty')}));
      assert.equal(inspected.history,setup.history);assert.equal(inspected.elements,setup.elements);assert.equal(inspected.active,setup.active);assert.equal(inspected.dirty,false);assert.equal(inspected.limited.truncated,true);
      assert.equal(inspected.report.results.find(/** Locate the manually oversized mobile layer. */ item=>item.id===id&&item.breakpoint==='mobile').right,40);assert.equal(inspected.report.results.some(/** A fitting tablet override must not be reported. */ item=>item.id===id&&item.breakpoint==='tablet'),false);assert.equal(inspected.report.results.find(/** Rotation can overhang the left edge even when x is nonnegative. */ item=>item.id===setup.rotated&&item.breakpoint==='mobile').left,100);assert.equal(inspected.report.results.some(/** Hidden layers do not contribute visible bounds. */ item=>item.id===setup.hidden),false);
      await page.locator('#ww-responsive-options summary').click();await page.locator('#ww-check-overflow').click();
      const result=page.locator('[data-overflow-id="'+id+'"][data-overflow-breakpoint="mobile"]');await result.click();assert.equal(await page.evaluate(/** Navigation activates the affected device. */ ()=>State.get('activeBreakpointId')),'mobile');assert.equal(await page.evaluate(/** Navigation selects the offending layer. */ ()=>State.get('selectedElementId')),id);
      await page.evaluate(/** Fix the width on mobile, leaving existing review results stale. */ id=>State.updateElement(id,{width:300}),id);await page.locator('#ww-responsive-options summary').click();await result.click();assert.match(await page.locator('#ww-overflow-status').textContent(),/result changed/);
      await page.locator('#ww-check-overflow').click();assert.equal(await result.count(),0);assert.equal(await page.locator('#ww-check-overflow').evaluate(/** New review controls remain borderless. */ node=>getComputedStyle(node).borderTopWidth),'0px');
      const unsupported=await page.evaluate(/** Live HTML is explicitly outside the geometric design-layer check. */ ()=>{State.set('rawPageHtml','<h1>Live page</h1>');const report=CanvasFeatures.checkResponsiveOverflow();State.set('rawPageHtml',null);return report;});assert.equal(unsupported.unsupported,true);
      assert.deepEqual(errors,[]);console.log('Responsive overflow: independent device geometry, rotated bounds, hidden layers, bounded/nonmutating checks, result navigation and stale/live-HTML handling passed');return;
    }
    if(process.env.WEBWORKS_RESPONSIVE_ONLY){
      const baseline=await page.evaluate(/** Set up independent tablet and mobile edits against an unchanged desktop base. */ id=>{
        CanvasFeatures.setAutoFit(false);CanvasFeatures.setActiveBreakpoint('tablet');State.updateElement(id,{width:420,fontSize:48});
        CanvasFeatures.setActiveBreakpoint('mobile');State.updateElement(id,{width:250,fontSize:30,x:20,fill:'#14532d'});Canvas.selectElement(id);
        return {base:State.getElement(id).width,tablet:structuredClone(State.getElement(id).responsive.tablet),history:State.get('history').past.length};
      },id);
      await page.locator('#prop-bp-edit-banner [data-device-changes] summary').click();assert.match(await page.locator('#prop-bp-edit-banner strong').textContent(),/Mobile.*Custom values/);
      if(process.env.WEBWORKS_RESPONSIVE_SCREENSHOT)await page.screenshot({path:process.env.WEBWORKS_RESPONSIVE_SCREENSHOT});
      assert.equal(await page.locator('[data-responsive-reset="width"]').evaluate(/** New responsive actions remain borderless. */ node=>getComputedStyle(node).borderTopWidth),'0px');
      await page.locator('[data-responsive-reset="width"]').click();
      const afterWidth=await page.evaluate(/** A single reset must preserve other mobile edits and every other breakpoint. */ id=>({raw:structuredClone(State.getElement(id)),resolved:CanvasFeatures.resolveElement(State.getElement(id)),history:State.get('history').past.length,dirty:State.get('isDirty')}),id);
      assert.equal(afterWidth.raw.width,baseline.base);assert.equal(afterWidth.resolved.width,baseline.base);assert.equal(afterWidth.raw.responsive.mobile.width,undefined);assert.equal(afterWidth.raw.responsive.mobile.fontSize,30);assert.equal(afterWidth.raw.responsive.mobile.fill,'#14532d');assert.deepEqual(afterWidth.raw.responsive.tablet,baseline.tablet);assert.equal(afterWidth.history,baseline.history+1);assert.equal(afterWidth.dirty,true);
      await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Undo restores only the removed override. */ id=>State.getElement(id).responsive.mobile.width,id),250);
      await page.keyboard.press('Control+Shift+Z');assert.equal(await page.evaluate(/** Redo reapplies the property reset. */ id=>State.getElement(id).responsive.mobile.width,id),undefined);
      const noOp=await page.evaluate(/** No-op and locked resets should not add history or mark the document dirty. */ id=>{
        State.markSaved();const history=State.get('history').past.length;const missing=CanvasFeatures.resetResponsiveProperties([id],['width']);
        State.updateElementSilent(id,{locked:true});const locked=CanvasFeatures.resetResponsiveProperties([id],['fontSize']);State.updateElementSilent(id,{locked:false});
        return {missing,locked,history,after:State.get('history').past.length,dirty:State.get('isDirty')};
      },id);assert.equal(noOp.missing,0);assert.equal(noOp.locked,0);assert.equal(noOp.after,noOp.history);assert.equal(noOp.dirty,false);
      await page.locator('#ww-reset-device-changes').click();
      const reset=await page.evaluate(/** All-device reset affects only this layer on mobile. */ id=>({responsive:structuredClone(State.getElement(id).responsive),resolved:CanvasFeatures.resolveElement(State.getElement(id))}),id);assert.equal(reset.responsive.mobile,undefined);assert.deepEqual(reset.responsive.tablet,baseline.tablet);assert.equal(reset.resolved.fontSize,72);assert.match(await page.locator('#prop-bp-edit-banner strong').textContent(),/Inherited layout/);
      await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** The all-property reset is also a single undo step. */ id=>State.getElement(id).responsive.mobile.fontSize,id),30);
      const html=await page.evaluate(/** Export uses the same responsive values as the canvas resolver. */ ()=>CodeGen.generatePage('html'));
      const exported=await context.newPage();await exported.setViewportSize({width:390,height:844});await exported.setContent(html);
      assert.equal(await exported.locator('[data-more-id="'+id+'"]').evaluate(/** Verify the retained mobile font override survives export. */ node=>parseFloat(getComputedStyle(node).fontSize)),30);await exported.close();
      const autoReset=await page.evaluate(/** Reset a pinned position back to its computed responsive position, retaining other edits. */ id=>{
        CanvasFeatures.setAutoFit(true);const expected=CanvasFeatures.getAutoLayoutMap('mobile')[id].x;const count=CanvasFeatures.resetResponsiveProperties([id],['x']);return {count,expected,actual:CanvasFeatures.resolveElement(State.getElement(id)).x,font:State.getElement(id).responsive.mobile.fontSize};
      },id);assert.equal(autoReset.count,1);assert.equal(autoReset.actual,autoReset.expected);assert.equal(autoReset.font,30);
      await page.evaluate(/** Return to the desktop source without introducing overrides. */ ()=>CanvasFeatures.setActiveBreakpoint('desktop'));assert.match(await page.locator('#prop-bp-edit-banner strong').textContent(),/Desktop.*Base layout/);
      const desktopNoOp=await page.evaluate(/** Desktop reset is a no-op. */ id=>{const before=State.get('history').past.length;return {count:CanvasFeatures.resetResponsiveProperties([id]),before,after:State.get('history').past.length};},id);assert.equal(desktopNoOp.count,0);assert.equal(desktopNoOp.after,desktopNoOp.before);
      const copyBefore=await page.evaluate(/** Capture existing target overrides and history before copying from tablet. */ id=>{CanvasFeatures.setActiveBreakpoint('tablet');Canvas.selectElement(id);return {mobile:structuredClone(State.getElement(id).responsive.mobile),base:State.getElement(id).width,history:State.get('history').past.length};},id);
      if(!await page.locator('#prop-bp-edit-banner [data-device-changes]').evaluate(/** Read the disclosure before opening its actions. */ node=>node.open))await page.locator('#prop-bp-edit-banner [data-device-changes] summary').click();
      assert.equal(await page.locator('#ww-copy-device-changes').textContent(),'Copy changes to Mobile');await page.locator('#ww-copy-device-changes').click();
      const copied=await page.evaluate(/** Inspect the independent source, target and desktop values. */ id=>({raw:structuredClone(State.getElement(id)),history:State.get('history').past.length,dirty:State.get('isDirty')}),id);
      assert.equal(copied.raw.responsive.mobile.width,420);assert.equal(copied.raw.responsive.mobile.fontSize,48);assert.equal(copied.raw.responsive.mobile.fill,copyBefore.mobile.fill);assert.deepEqual(copied.raw.responsive.tablet,baseline.tablet);assert.equal(copied.raw.width,copyBefore.base);assert.equal(copied.history,copyBefore.history+1);assert.equal(copied.dirty,true);
      const copyNoOp=await page.evaluate(/** Repeated identical copies and forbidden desktop destinations are no-ops. */ id=>{State.markSaved();const before=State.get('history').past.length;return {same:CanvasFeatures.copyResponsiveProperties([id],'tablet','mobile'),desktop:CanvasFeatures.copyResponsiveProperties([id],'tablet','desktop'),before,after:State.get('history').past.length,dirty:State.get('isDirty')};},id);assert.equal(copyNoOp.same,0);assert.equal(copyNoOp.desktop,0);assert.equal(copyNoOp.after,copyNoOp.before);assert.equal(copyNoOp.dirty,false);
      await page.locator('#btn-undo').click();assert.deepEqual(await page.evaluate(/** Undo the copy without losing earlier mobile customization. */ id=>State.getElement(id).responsive.mobile,id),copyBefore.mobile);
      await page.keyboard.press('Control+Shift+Z');assert.equal(await page.evaluate(/** Redo restores the copied target values. */ id=>State.getElement(id).responsive.mobile.fontSize,id),48);
      const subset=await page.evaluate(/** A property subset copies only its requested source value and respects locks. */ id=>{State.updateElement(id,{fontSize:44});const before=State.get('history').past.length;const count=CanvasFeatures.copyResponsiveProperties([id],'tablet','mobile',['fontSize']);State.updateElementSilent(id,{locked:true});const locked=CanvasFeatures.copyResponsiveProperties([id],'mobile','tablet',['fill']);State.updateElementSilent(id,{locked:false});return {count,locked,before,after:State.get('history').past.length,mobile:structuredClone(State.getElement(id).responsive.mobile)};},id);assert.equal(subset.count,1);assert.equal(subset.locked,0);assert.equal(subset.after,subset.before+1);assert.equal(subset.mobile.fontSize,44);assert.equal(subset.mobile.width,420);assert.equal(subset.mobile.fill,copyBefore.mobile.fill);
      const copiedHtml=await page.evaluate(/** Generate the exported page after copying responsive overrides. */ ()=>CodeGen.generatePage('html'));const copyPreview=await context.newPage();await copyPreview.setViewportSize({width:390,height:844});await copyPreview.setContent(copiedHtml);
      const exportedCopy=await copyPreview.locator('[data-more-id="'+id+'"]').evaluate(/** Compare exported mobile typography and width with the copied values. */ node=>({font:parseFloat(getComputedStyle(node).fontSize),width:parseFloat(getComputedStyle(node).width)}));assert.equal(exportedCopy.font,44);assert.equal(exportedCopy.width,420);await copyPreview.close();
      assert.deepEqual(errors,[]);console.log('Webworks responsive inspector: per-property and all-device resets, base/other-device preservation, undo/redo, no-op/lock protection, device copying and exported values passed');return;
    }
    if(process.env.WEBWORKS_COPY_ONLY){
      const setup=await page.evaluate(/** Complete page.evaluate; build a result with ids, original, count, history. */ ()=>{
        let clipboard='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:/** Write text. */ async text=>{clipboard=text;},read:/** Read the supplied value. Returns an array. */ async()=>[{types:['text/plain'],getType:/** Read type. Returns a new Blob value. */ async()=>new Blob([clipboard],{type:'text/plain'})}]}});
        const form=State.addElement({type:'form-container',formName:'enquiry',x:100,y:100,width:300,height:240});
        const field=State.addElement({type:'form-input',formRef:'enquiry',fieldLabel:'Your email',helperText:'Work email only',required:true,x:120,y:140,width:250,height:90});
        const group=State.addElement({type:'group',x:500,y:100,width:200,height:180,children:[{id:'copy-photo',type:'image',x:10,y:20,width:100,height:90,src:'/scripts/fixtures/studio-subject-astronaut.png',imageFit:'contain',imageOffsetX:23}]});
        State.updateElementSilent(group.id,{customMetadata:{campaign:'Summer'},imageFit:'contain'});
        State.addProtoLink({sourceId:group.id,action:'scroll',scrollTargetId:form.id});
        Canvas.renderAll();State.setSelectedIds([form.id,field.id,group.id]);State.markSaved();
        return {ids:[form.id,field.id,group.id],original:JSON.stringify(State.peekElements()),count:State.getLayerOrder().length,history:State.get('history').past.length};
      });
      await page.keyboard.press('Control+d');
      const copies=await page.evaluate(/** Complete page.evaluate; transform the collection into result values. */ ()=>State.getSelectedIds().map(/** Read element. */ id=>State.getElement(id)));
      assert.equal(copies.length,3);assert.equal(copies[0].formName,'enquiry-copy');assert.equal(copies[1].formRef,copies[0].formName);assert.equal(copies[1].helperText,'Work email only');
      assert.notEqual(copies[2].children[0].id,'copy-photo');assert.equal(copies[2].children[0].imageOffsetX,23);assert.equal(copies[2].customMetadata.campaign,'Summer');assert.equal(copies[2].x,520);
      const copiedLink=await page.evaluate(/** Complete page.evaluate; select state.get proto links from. */ id=>State.getProtoLinksFrom(id)[0],copies[2].id);assert.equal(copiedLink.scrollTargetId,copies[0].id);
      assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get.past.length. */ ()=>State.get('history').past.length),setup.history+1);
      await page.evaluate(/** Complete page.evaluate; compute undo. */ ()=>State.undo());assert.equal(await page.evaluate(/** Complete page.evaluate; compute stringify. */ ()=>JSON.stringify(State.peekElements())),setup.original);assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get proto links.length. */ ()=>State.getProtoLinks().length),1);
      await page.evaluate(/** Complete page.evaluate; compute redo. */ ()=>State.redo());assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get proto links.length. */ ()=>State.getProtoLinks().length),2);
      await page.evaluate(/** Complete page.evaluate; set selected ids. */ ids=>State.setSelectedIds(ids),copies.map(/** Select el.id. */ el=>el.id));
      await page.keyboard.press('Control+c');await page.keyboard.press('Control+Shift+V');
      await page.waitForFunction(/** Complete page.waitForFunction; match state.get layer order.length to n. */ n=>State.getLayerOrder().length===n,setup.count+6);
      const inPlace=await page.evaluate(/** Complete page.evaluate; transform the collection into result values. */ ()=>State.getSelectedIds().map(/** Read element. */ id=>State.getElement(id)));
      assert.equal(inPlace[2].x,copies[2].x);assert.equal(inPlace[2].y,copies[2].y);assert.equal(inPlace[1].formRef,inPlace[0].formName);assert.notEqual(inPlace[0].formName,copies[0].formName);
      assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get proto links from.scroll target id. */ id=>State.getProtoLinksFrom(id)[0].scrollTargetId,inPlace[2].id),inPlace[0].id);
      await page.keyboard.press('Control+v');await page.waitForFunction(/** Complete page.waitForFunction; match state.get layer order.length to n. */ n=>State.getLayerOrder().length===n,setup.count+9);
      assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.x. */ ()=>State.getElement(State.getSelectedIds()[2]).x),copies[2].x+20);
      await page.keyboard.press('Control+v');await page.waitForFunction(/** Complete page.waitForFunction; match state.get layer order.length to n. */ n=>State.getLayerOrder().length===n,setup.count+12);
      assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.x. */ ()=>State.getElement(State.getSelectedIds()[2]).x),copies[2].x+40);
      const before=await page.evaluate(/** Complete page.evaluate; select state.get layer order.length. */ ()=>State.getLayerOrder().length);await page.evaluate(/** Complete page.evaluate; compute undo. */ ()=>State.undo());assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get layer order.length. */ ()=>State.getLayerOrder().length),before-3);
      assert.deepEqual(errors,[]);console.log('Copy/paste: atomic multi-duplicate, nested IDs and metadata, form and interaction remapping, undo/redo, paste in place and repeated offsets passed');return;
    }
    if(process.env.WEBWORKS_SCALE_ONLY){
      const setup=await page.evaluate(/** Complete page.evaluate; build a result with a, b, locked, single, original, history. */ ()=>{
        const a=State.addElement({type:'text',text:'Scale me',x:100,y:100,width:200,height:80,fontSize:20,borderWidth:2,rotation:30});
        const b=State.addElement({type:'group',x:400,y:200,width:200,height:100,children:[{id:'scale-child',type:'text',text:'Nested',x:10,y:20,width:80,height:30,fontSize:12}]});
        const locked=State.addElement({type:'rect',x:700,y:100,width:100,height:100,locked:true});
        Canvas.renderAll();Canvas.selectElement(a.id);const single= getComputedStyle(document.getElementById('ww-selection-scale')).display;
        State.setSelectedIds([a.id,b.id,locked.id]);State.markSaved();
        return {a:a.id,b:b.id,locked:locked.id,single,original:JSON.stringify(State.peekElements()),history:State.get('history').past.length};
      });
      assert.equal(setup.single,'none');await page.locator('#ww-selection-scale').waitFor({state:'visible'});
      await page.locator('#ww-scale-percent').fill('150');await page.locator('#ww-scale-apply').click();
      const result=await page.evaluate(/** Complete page.evaluate; build a result with a, b, locked, dirty, history. */ ids=>({a:State.getElement(ids.a),b:State.getElement(ids.b),locked:State.getElement(ids.locked),dirty:State.get('isDirty'),history:State.get('history').past.length}),setup);
      assert.equal(result.a.width,300);assert.equal(result.a.height,120);assert.equal(result.a.fontSize,30);assert.equal(result.a.rotation,30);assert.equal(result.a.borderWidth,3);
      assert.ok(Math.abs(result.b.x-result.a.x-450)<1e-8);assert.ok(Math.abs(result.b.y-result.a.y-150)<1e-8);assert.equal(result.b.children[0].x,15);assert.equal(result.b.children[0].fontSize,18);
      assert.equal(result.locked.x,700);assert.equal(result.locked.width,100);assert.equal(result.history,setup.history+1);assert.ok(result.dirty);assert.equal(await page.locator('#ww-scale-percent').inputValue(),'100');
      await page.evaluate(/** Complete page.evaluate; compute undo. */ ()=>State.undo());assert.equal(await page.evaluate(/** Complete page.evaluate; compute stringify. */ ()=>JSON.stringify(State.peekElements())),setup.original);
      await page.evaluate(/** Complete page.evaluate; compute redo. */ ()=>State.redo());assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.font size. */ id=>State.getElement(id).fontSize,setup.a),30);
      const before=await page.evaluate(/** Complete page.evaluate; select state.get.past.length. */ ()=>State.get('history').past.length);
      await page.locator('#ww-scale-apply').click();assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get.past.length. */ ()=>State.get('history').past.length),before);
      await page.locator('#ww-scale-appearance').uncheck();await page.locator('#ww-scale-percent').fill('50');await page.locator('#ww-scale-apply').click();
      assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.width. */ id=>State.getElement(id).width,setup.a),150);assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.font size. */ id=>State.getElement(id).fontSize,setup.a),30);
      assert.equal(await page.evaluate(/** Complete page.evaluate; scale selection. */ ()=>Canvas.scaleSelection(0)),false);assert.equal(await page.evaluate(/** Complete page.evaluate; scale selection. */ ()=>Canvas.scaleSelection(NaN)),false);
      assert.deepEqual(errors,[]);console.log('Selection scale: contextual UI, rotated geometry, nested content, locked layers, dirty state, undo/redo and appearance option passed');return;
    }
    if(process.env.WEBWORKS_SNAPPING_ONLY){
      const ids=await page.evaluate(/** Complete page.evaluate; build a result with a, b, locked. */ ()=>{
        State.set('elements',{});State.set('layerOrder',[]);State.set('snapEnabled',true);State.set('tool','select');
        const a=State.addElement({type:'rect',x:101,y:100,width:80,height:60,fill:'#4466aa'});
        const b=State.addElement({type:'rect',x:244,y:211,width:80,height:60,fill:'#66aa44'});
        const locked=State.addElement({type:'rect',x:444,y:311,width:80,height:60,locked:true});
        Canvas.renderAll();Canvas.setZoom(50);State.setSelectedIds([a.id,b.id,locked.id]);return {a:a.id,b:b.id,locked:locked.id};
      });
      /** Compute drag. Returns guides. */
      async function drag(id,dx,dy,alt=false){
        const node=page.locator('.canvas-element[data-element-id="'+id+'"]');await node.scrollIntoViewIfNeeded();const box=await node.boundingBox();
        const zoom=await page.evaluate(/** Complete page.evaluate; run Canvas.getZoom. */ ()=>Canvas.getZoom()/100);
        if(alt)await page.keyboard.down('Alt');
        await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+dx*zoom,box.y+box.height/2+dy*zoom,{steps:4});
        const guides=await page.locator('.snap-guide').count();await page.mouse.up();if(alt)await page.keyboard.up('Alt');return guides;
      }
      const before=await page.evaluate(/** Complete page.evaluate; select state.get.past.length. */ ()=>State.get('history').past.length);
      await drag(ids.a,17,19);
      const moved=await page.evaluate(/** Complete page.evaluate; build a result with a, b, locked, history. */ ids=>({a:State.getElement(ids.a),b:State.getElement(ids.b),locked:State.getElement(ids.locked),history:State.get('history').past.length}),ids);
      assert.equal(moved.b.x-moved.a.x,143);assert.equal(moved.b.y-moved.a.y,111);assert.equal(moved.locked.x,444);assert.equal(moved.locked.y,311);assert.equal(moved.history,before+1);
      await page.evaluate(/** Complete page.evaluate; compute undo. */ ()=>State.undo());assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.x. */ id=>State.getElement(id).x,ids.a),101);
      await page.evaluate(/** Complete page.evaluate; select element. */ id=>Canvas.selectElement(id),ids.a);await drag(ids.a,13,17,true);
      const free=await page.evaluate(/** Complete page.evaluate; build a result with x, y. */ id=>({x:State.getElement(id).x,y:State.getElement(id).y}),ids.a);assert.ok(Math.abs(free.x-114)<2.1);assert.ok(Math.abs(free.y-117)<2.1);assert.notEqual(free.x%8,0);
      await page.evaluate(/** Complete page.evaluate; compute undo. */ ()=>State.undo());
      // At 50%, a 7-canvas-pixel difference is within the five-screen-pixel guide radius.
      await page.evaluate(/** Complete page.evaluate; run State.updateElementSilent and Canvas.renderAll. */ id=>{State.updateElementSilent(id,{x:580,y:100,width:80,height:60});Canvas.renderAll();Canvas.selectElement(id);},ids.a);
      const guides=await drag(ids.a,91,33);assert.ok(guides>0);assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.x. */ id=>State.getElement(id).x,ids.a),680);
      assert.equal(await page.locator('.snap-guide').count(),0,'guides clear after release');
      await page.evaluate(/** Complete page.evaluate; run State.updateElementSilent and Canvas.renderAll. */ id=>{State.updateElementSilent(id,{x:580,y:100});Canvas.renderAll();Canvas.selectElement(id);Canvas.setZoom(100);},ids.a);
      await drag(ids.a,91,33);assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.x. */ id=>State.getElement(id).x,ids.a),672,'outside guide radius at 100%');

      // Alt also bypasses the artboard center guide.
      await page.evaluate(/** Complete page.evaluate; run State.updateElementSilent and Canvas.renderAll. */ id=>{State.updateElementSilent(id,{x:580,y:100});Canvas.renderAll();Canvas.selectElement(id);},ids.a);
      assert.equal(await drag(ids.a,91,33,true),0);assert.ok(Math.abs(await page.evaluate(/** Complete page.evaluate; select state.get element.x. */ id=>State.getElement(id).x,ids.a)-671)<2.1);
      assert.deepEqual(errors,[]);console.log('Snapping: group spacing, locked selection, undo, Alt bypass, artboard center and zoom-aware guide radius passed');return;
    }
    if(process.env.WEBWORKS_LABELS_ONLY){
      const setup=await page.evaluate(/** Complete page.evaluate; build a result with id. */ ()=>{
        const field=State.addElement({type:'form-input',label:'Email',name:'label_email',inputType:'email',required:true,x:100,y:100,width:300,height:44});
        Canvas.renderAll();Canvas.selectElement(field.id);return {id:field.id};
      });
      await page.locator('#form-prop-show-label').check();
      await page.locator('#form-prop-field-label').fill('Work email');await page.locator('#form-prop-field-label').press('Tab');
      await page.locator('#form-prop-helper-text').fill('Use your company address <not personal>.');await page.locator('#form-prop-helper-text').press('Tab');
      const copy=await page.evaluate(/** Complete page.evaluate; build a result with height, helper. */ id=>({height:State.getElement(id).height,helper:State.getElement(id).helperText}),setup.id);
      assert.ok(copy.height>=98);assert.equal(copy.helper,'Use your company address <not personal>.');
      await page.evaluate(/** Complete page.evaluate; compute undo. */ ()=>State.undo());assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.helper text or build the formatted text. */ id=>State.getElement(id).helperText||'',setup.id),'');
      await page.evaluate(/** Complete page.evaluate; compute redo. */ ()=>State.redo());assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.helper text. */ id=>State.getElement(id).helperText,setup.id),copy.helper);
      const html=await page.evaluate(/** Complete page.evaluate; generate page. */ ()=>CodeGen.generatePage('html'));
      const preview=await context.newPage();await preview.setContent(html);
      const input=preview.getByRole('textbox',{name:'Work email',exact:true}),label=preview.locator('label').filter({hasText:'Work email'});
      assert.equal(await input.getAttribute('required'),'');assert.equal(await label.locator('[aria-hidden=true]').textContent(),'*');
      await label.click();assert.equal(await input.evaluate(/** Complete input.evaluate; match document.active element to n. */ n=>document.activeElement===n),true);
      const details=await input.evaluate(/** Complete input.evaluate; build a result with helper, height, shell. */ n=>({helper:document.getElementById(n.getAttribute('aria-describedby')).textContent,height:parseFloat(getComputedStyle(n).height),shell:parseFloat(getComputedStyle(n.closest('.more-field-shell')).height)}));
      assert.equal(details.helper,copy.helper);assert.ok(details.height>=24);assert.ok(details.shell>=98);assert.equal(await preview.locator('personal').count(),0);
      assert.equal(await page.evaluate(/** Complete page.evaluate; read attribute. */ id=>document.getElementById('more-control-'+id)?.getAttribute('aria-describedby'),setup.id),'more-control-'+setup.id+'-help');
      await preview.close();assert.deepEqual(errors,[]);console.log('Manual field labels: editing, frame sizing, undo/redo, label focus, required marker, helper association and escaped HTML passed');return;
    }
    if(process.env.WEBWORKS_FIELDS_ONLY){
      const setup=await page.evaluate(/** Complete page.evaluate; build a result with id, html. */ ()=>{
        const field=State.addElement({type:'form-input',label:'Your email',name:'state_email',inputType:'email',required:true,x:100,y:100,width:300,height:44,fill:'#ffffff',borderColor:'#cccccc',fieldStates:{focus:{fill:'#eeeeff',borderColor:'#3344aa'},invalid:{fill:'#ffeeee',borderColor:'#cc3300'},disabled:{fill:'#dddddd'}}});
        State.addElement({type:'form-textarea',label:'Your message',name:'state_message',x:100,y:170,width:300,height:90,fieldStates:{focus:{fill:'#ddffee'}}});
        State.addElement({type:'form-select',label:'Your plan',name:'state_plan',x:100,y:290,width:300,height:44,options:[{label:'Choose',value:''},{label:'Pro',value:'pro'}],required:true,fieldStates:{disabled:{fill:'#dddddd'}}});
        Canvas.renderAll();Canvas.selectElement(field.id);return {id:field.id,html:CodeGen.generatePage('html')};
      });
      await page.locator('#form-field-states summary').click();
      await page.locator('#form-field-state-focus-fill').fill('#ddeeff');await page.locator('#form-field-state-focus-fill').press('Tab');
      assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.field states.focus.fill. */ id=>State.getElement(id).fieldStates.focus.fill,setup.id),'#ddeeff');
      await page.evaluate(/** Complete page.evaluate; compute undo. */ ()=>State.undo());assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.field states.focus.fill. */ id=>State.getElement(id).fieldStates.focus.fill,setup.id),'#eeeeff');
      await page.evaluate(/** Complete page.evaluate; compute redo. */ ()=>State.redo());assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.field states.focus.fill. */ id=>State.getElement(id).fieldStates.focus.fill,setup.id),'#ddeeff');
      const preview=await context.newPage();await preview.emulateMedia({reducedMotion:'reduce'});await preview.setContent(setup.html);
      const email=preview.locator('input[name=state_email]'),message=preview.locator('textarea[name=state_message]'),select=preview.locator('select[name=state_plan]');
      const style=/** Compute style. Returns the result of node.evaluate. */ (node,key)=>node.evaluate(/** Complete node.evaluate; select get computed style.key. */ (n,key)=>getComputedStyle(n)[key],key);
      assert.equal(await style(email,'backgroundColor'),'rgb(255, 255, 255)');
      assert.equal(await email.evaluate(/** Complete email.evaluate; check whether. */ n=>n.matches(':user-invalid')),false);
      await preview.keyboard.press('Tab');assert.equal(await style(email,'backgroundColor'),'rgb(238, 238, 255)');assert.equal(await style(email,'outlineWidth'),'2px');
      await email.fill('not-an-email');await preview.keyboard.press('Tab');
      assert.equal(await email.evaluate(/** Complete email.evaluate; check whether. */ n=>n.matches(':user-invalid')),true);assert.equal(await style(email,'backgroundColor'),'rgb(255, 238, 238)');assert.equal(await style(email,'borderTopColor'),'rgb(204, 51, 0)');
      assert.equal(await style(message,'backgroundColor'),'rgb(221, 255, 238)');
      await email.fill('designer@example.com');await preview.keyboard.press('Tab');assert.equal(await email.evaluate(/** Complete email.evaluate; check whether. */ n=>n.matches(':user-invalid')),false);assert.equal(await style(email,'backgroundColor'),'rgb(255, 255, 255)');
      await email.evaluate(/** Complete email.evaluate. */ n=>{n.disabled=true;});assert.equal(await style(email,'backgroundColor'),'rgb(221, 221, 221)');assert.equal(await style(email,'cursor'),'not-allowed');
      await select.evaluate(/** Complete select.evaluate. */ n=>{n.disabled=true;});assert.equal(await style(select,'backgroundColor'),'rgb(221, 221, 221)');
      assert.equal(await style(email,'transitionDuration'),'0s');
      await preview.close();assert.deepEqual(errors,[]);console.log('Manual fields: editing, undo/redo, untouched validation, focus, invalid correction, textarea/select, disabled and reduced motion passed');return;
    }
    if(process.env.WEBWORKS_BUTTONS_ONLY){
      const setup=await page.evaluate(/** Complete page.evaluate; build a result with id, html. */ ()=>{
        const button=State.addElement({type:'form-button',label:'Try button',buttonType:'button',x:100,y:100,width:240,height:60,fill:'#112233',color:'#ffffff',buttonStates:{hover:{fill:'#225544'},active:{fill:'#cc3300'},focus:{fill:'#3344aa'},disabled:{fill:'#777777'}}});
        Canvas.renderAll();Canvas.selectElement(button.id);return {id:button.id,html:CodeGen.generatePage('html')};
      });
      await page.locator('#form-button-states summary').click();
      await page.locator('#form-state-hover-fill').fill('#00aa66');await page.locator('#form-state-hover-fill').press('Tab');
      assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.button states.hover.fill. */ id=>State.getElement(id).buttonStates.hover.fill,setup.id),'#00aa66');
      await page.evaluate(/** Complete page.evaluate; compute undo. */ ()=>State.undo());assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.button states.hover.fill. */ id=>State.getElement(id).buttonStates.hover.fill,setup.id),'#225544');
      await page.evaluate(/** Complete page.evaluate; compute redo. */ ()=>State.redo());assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.button states.hover.fill. */ id=>State.getElement(id).buttonStates.hover.fill,setup.id),'#00aa66');
      const preview=await context.newPage();await preview.setContent(setup.html);
      const button=preview.getByRole('button',{name:'Try button',exact:true});
      // Reduced motion makes state assertions immediate, and also checks its CSS override.
      await preview.emulateMedia({reducedMotion:'reduce'});
      const background=/** Compute background. Returns the result of button.evaluate. */ ()=>button.evaluate(/** Complete button.evaluate; select get computed style.background color. */ n=>getComputedStyle(n).backgroundColor);
      assert.equal(await background(),'rgb(17, 34, 51)');
      await preview.keyboard.press('Tab');
      assert.equal(await button.evaluate(/** Complete button.evaluate; check whether. */ n=>n.matches(':focus-visible')),true);assert.equal(await background(),'rgb(51, 68, 170)');
      assert.equal(await button.evaluate(/** Complete button.evaluate; select get computed style.outline width. */ n=>getComputedStyle(n).outlineWidth),'2px');
      await button.evaluate(/** Complete button.evaluate; unfocus the supplied value. */ n=>n.blur());await button.hover();assert.equal(await background(),'rgb(34, 85, 68)');
      await preview.mouse.down();assert.equal(await background(),'rgb(204, 51, 0)');await preview.mouse.up();
      await button.evaluate(/** Complete button.evaluate. */ n=>{n.disabled=true;});await button.hover({force:true});
      assert.equal(await background(),'rgb(119, 119, 119)');assert.equal(await button.evaluate(/** Complete button.evaluate; select get computed style.cursor. */ n=>getComputedStyle(n).cursor),'not-allowed');
      assert.equal(await button.evaluate(/** Complete button.evaluate; select get computed style.transition duration. */ n=>getComputedStyle(n).transitionDuration),'0s');
      await preview.close();assert.deepEqual(errors,[]);console.log('Manual buttons: state editing, undo/redo, hover, pressed, keyboard focus, disabled and reduced motion passed');return;
    }
    if(process.env.WEBWORKS_FORMS_ONLY){
      const setup=await page.evaluate(/** Complete page.evaluate; build a result with html, formId, emailId, action. */ ()=>{
        State.getActivePage().elements={};
        const form=State.addElement({type:'form-container',formName:'contact-form',x:40,y:40,width:500,height:500,formAction:'/form-submit-test',formSuccessMessage:'Thanks, accepted!',formErrorMessage:'Please retry.'});
        const email=State.addElement({type:'form-input',label:'Email',name:'email',inputType:'email',required:true,formRef:'contact-form',x:60,y:80,width:300,height:40,minLength:3,maxLength:80});
        State.addElement({type:'form-checkbox',label:'I agree',name:'consent',required:true,formRef:'contact-form',x:60,y:140,width:240,height:40});
        State.addElement({type:'form-button',label:'Send',buttonType:'submit',formRef:'contact-form',x:60,y:200,width:200,height:40});
        Canvas.renderAll();Canvas.selectElement(form.id);
        return {html:CodeGen.generatePage('html'),formId:form.id,emailId:email.id,action:State.getElement(form.id).formAction};
      });
      assert.equal(setup.action,'/form-submit-test');
      assert.equal(await page.locator('#form-prop-action').inputValue(),'/form-submit-test');
      await page.locator('#form-prop-success').fill('Received!');await page.locator('#form-prop-success').press('Tab');
      assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.form success message. */ id=>State.getElement(id).formSuccessMessage,setup.formId),'Received!');
      await page.evaluate(/** Complete page.evaluate; compute undo. */ ()=>State.undo());
      assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.form success message. */ id=>State.getElement(id).formSuccessMessage,setup.formId),'Thanks, accepted!');
      await page.evaluate(/** Complete page.evaluate; compute redo. */ ()=>State.redo());
      assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.form success message. */ id=>State.getElement(id).formSuccessMessage,setup.formId),'Received!');
      await page.evaluate(/** Complete page.evaluate; select element. */ id=>Canvas.selectElement(id),setup.emailId);
      await page.locator('#form-prop-minLength').fill('5');await page.locator('#form-prop-minLength').press('Tab');
      assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.min length. */ id=>State.getElement(id).minLength,setup.emailId),5);
      await page.evaluate(/** Complete page.evaluate; select element. */ id=>Canvas.selectElement(id),setup.formId);
      await page.locator('#form-prop-name').fill('enquiries');await page.locator('#form-prop-name').press('Tab');
      const renamed=await page.evaluate(/** Complete page.evaluate; build a result with name, ref, html. */ ids=>({name:State.getElement(ids.formId).formName,ref:State.getElement(ids.emailId).formRef,html:CodeGen.generatePage('html')}),setup);
      assert.equal(renamed.name,'enquiries');assert.equal(renamed.ref,'enquiries');assert.match(renamed.html,/form="enquiries"/);
      await page.evaluate(/** Complete page.evaluate; compute undo. */ ()=>State.undo());assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.form ref. */ id=>State.getElement(id).formRef,setup.emailId),'contact-form');
      await page.evaluate(/** Complete page.evaluate; compute redo. */ ()=>State.redo());assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.form ref. */ id=>State.getElement(id).formRef,setup.emailId),'enquiries');
      const organize=await page.evaluate(/** Complete page.evaluate; build a result with duplicate, blank, unchanged, historyUnchanged. */ ids=>{
        const other=State.addElement({type:'form-container',formName:'newsletter',x:700,y:40,width:300,height:300});
        const before=State.get('history').past.length;
        const duplicate=Forms.renameForm(ids.formId,'newsletter'),blank=Forms.renameForm(ids.formId,' ');
        return {duplicate,blank,unchanged:State.getElement(ids.formId).formName==='enquiries',historyUnchanged:State.get('history').past.length===before};
      },setup);
      assert.match(organize.duplicate,/already uses/);assert.ok(organize.blank);assert.ok(organize.unchanged);assert.ok(organize.historyUnchanged);
      await page.evaluate(/** Complete page.evaluate; select element. */ id=>Canvas.selectElement(id),setup.emailId);
      assert.equal(await page.locator('#form-prop-form-ref').inputValue(),'enquiries');
      await page.locator('#form-prop-form-ref').selectOption('newsletter');
      assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.form ref. */ id=>State.getElement(id).formRef,setup.emailId),'newsletter');
      await page.evaluate(/** Complete page.evaluate; compute undo. */ ()=>State.undo());assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.form ref. */ id=>State.getElement(id).formRef,setup.emailId),'enquiries');
      const preview=await context.newPage();await preview.goto(origin+'/');await preview.setContent(setup.html);
      const email=preview.locator('input[name=email]'),consent=preview.locator('input[name=consent]'),send=preview.getByRole('button',{name:'Send',exact:true});
      assert.equal(await preview.locator('form').evaluate(/** Complete preview.locator.evaluate; select f.no validate. */ f=>f.noValidate),false);
      assert.equal(await email.getAttribute('maxlength'),'80');assert.equal(await consent.getAttribute('required'),'');
      await send.click();assert.equal(formSubmissions.length,0);assert.equal(await email.evaluate(/** Complete email.evaluate; select n.validity.value missing. */ n=>n.validity.valueMissing),true);
      await email.fill('invalid');await send.click();assert.equal(formSubmissions.length,0);
      await email.fill('designer@example.com');await send.click();assert.equal(formSubmissions.length,0);
      await consent.check();await send.click();await preview.locator('.more-form-status[data-state=success]').waitFor();
      assert.equal(await preview.locator('.more-form-status').textContent(),'Thanks, accepted!');assert.equal(formSubmissions.length,1);assert.match(formSubmissions[0],/designer@example.com/);assert.equal(await send.isEnabled(),true);
      formStatus=503;await send.click();await preview.locator('.more-form-status[data-state=error]').waitFor();assert.equal(await email.inputValue(),'designer@example.com');assert.equal(await send.isEnabled(),true);
      formStatus=200;await send.click();await preview.locator('.more-form-status[data-state=success]').waitFor();assert.equal(formSubmissions.length,3);
      await preview.locator('form').evaluate(/** Complete preview.locator.evaluate. */ f=>{f.dataset.moreConnected='0';});await send.click();await preview.locator('.more-form-status[data-state=error]').waitFor();assert.match(await preview.locator('.more-form-status').textContent(),/submission URL/);assert.equal(formSubmissions.length,3);
      assert.equal(await page.evaluate(/** Complete page.evaluate; check membership in forms.form attributes. */ ()=>Forms.formAttributes({id:'unsafe',formAction:'javascript:alert(1)'}).includes('data-more-connected="0"')),true);
      await preview.close();assert.deepEqual(errors,[]);console.log('Manual forms: validation, configuration, HTML submission, failure preservation and retry passed');return;
    }
    if(process.env.WEBWORKS_LINKS_ONLY){
      const setup=await page.evaluate(/** Complete page.evaluate; build a result with button, jump, target, card, urlId, saved. */ ()=>{
        State.set('elements',{});State.set('layerOrder',[]);State.set('protoLinks',[]);State.set('frameHeight',2400);
        const button=State.addElement({type:'frame',label:'Visit button',buttonType:'button',x:80,y:80,width:240,height:60,fill:'#7253c9',children:[{id:'visit-label',type:'text',text:'Visit example',x:10,y:10,width:220,height:40,textColor:'#fff',fontSize:18}]});const jump=State.addElement({type:'text',text:'Jump to details',x:80,y:200,width:240,height:50});const target=State.addElement({type:'frame',label:'Details',x:80,y:1600,width:1000,height:300});const card=State.addElement({type:'frame',x:450,y:80,width:300,height:180,children:[{id:'nested-contact',type:'text',text:'Contact us',x:20,y:20,width:220,height:50,fontSize:18}]});
        State.markSaved();const before=State.get('history').past.length;const hover=State.addProtoLink({sourceId:button.id,trigger:'mouseenter',action:'url',url:'https://hover.invalid'});const url=State.addProtoLink({sourceId:button.id,action:'url',url:'https://example.com/old',externalTarget:'_blank'});const saved=State.get('isDirty');State.updateProtoLink(url.id,{url:'https://example.com/path?a=1&b=2'});State.undo();const undone=State.getProtoLinksFrom(button.id).find(/** Match link.id to url.id. */ link=>link.id===url.id).url;State.redo();State.removeProtoLinkById(url.id);State.undo();
        const scroll=State.addProtoLink({sourceId:jump.id,action:'scroll',scrollTargetId:target.id,scrollBehavior:'auto'});State.addProtoLink({sourceId:'nested-contact',action:'url',url:'/contact',externalTarget:'_self'});Canvas.renderAll();Canvas.selectElement(button.id);
        return {button:button.id,jump:jump.id,target:target.id,card:card.id,urlId:url.id,saved,undone,scrollTarget:State.getProtoLinksFrom(jump.id)[0].scrollTargetId,html:CodeGen.generatePage('html'),safe:[CodeGen.safeLinkHref('javascript:alert(1)'),CodeGen.safeLinkHref('mailto:hello@example.com'),CodeGen.safeLinkHref('../contact')]};
      });
      assert.equal(setup.saved,true);assert.equal(setup.undone,'https://example.com/old');assert.equal(setup.scrollTarget,setup.target);assert.deepEqual(setup.safe,[null,'mailto:hello@example.com','../contact']);
      const preview=await context.newPage();await preview.setViewportSize({width:1440,height:800});await preview.setContent(setup.html);const visit=preview.getByRole('link',{name:'Visit example'});assert.equal(await visit.getAttribute('href'),'https://example.com/path?a=1&b=2');assert.equal(await visit.getAttribute('target'),'_blank');assert.match(await visit.getAttribute('rel'),/noopener/);assert.equal(await visit.locator('button,a').count(),0,'no nested interactive wrappers');assert.equal(await preview.getByRole('link',{name:'Contact us'}).getAttribute('href'),'/contact');assert.equal(await preview.getByRole('link',{name:'Contact us'}).getAttribute('target'),null);
      await preview.getByRole('link',{name:'Jump to details'}).click();await preview.waitForFunction(/** Complete preview.waitForFunction; check scroll y against 500. */ ()=>scrollY>500);const navigation=context.waitForEvent('request',{predicate:/** Compute predicate. */ req=>req.url()==='https://example.com/path?a=1&b=2'});await visit.focus();await preview.keyboard.press('Enter');await navigation;await preview.close();
      await page.locator('[data-inspector-group=advanced]').click();const urlInput=page.locator('#interactions-list input[placeholder="https://example.com"]').last();await urlInput.fill('https://example.com/manual');await urlInput.press('Tab');assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get proto links from.find.url. */ id=>State.getProtoLinksFrom(id).find(/** Check link.trigger against click. */ link=>link.trigger==='click').url,setup.button),'https://example.com/manual');await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get proto links from.find.url. */ id=>State.getProtoLinksFrom(id).find(/** Check link.trigger against click. */ link=>link.trigger==='click').url,setup.button),'https://example.com/path?a=1&b=2');assert.deepEqual(errors,[]);
      console.log('Links: interaction save/undo/redo, click vs hover, native nested links, external target, keyboard navigation, scroll targets and manual URL editing passed');return;
    }
    if(process.env.WEBWORKS_IMAGES_ONLY){
      const image=await page.evaluate(/** Complete page.evaluate; build a result with id, source, history. */ ()=>{State.set('elements',{});State.set('layerOrder',[]);const c=document.createElement('canvas');c.width=200;c.height=100;const ctx=c.getContext('2d');ctx.fillStyle='#14532d';ctx.fillRect(0,0,200,100);const source=c.toDataURL('image/png');const photo=State.addElement({type:'image',label:'Product photo',x:80,y:80,width:320,height:180,rotation:10,src:source,imageFit:'contain'});Canvas.renderAll();Canvas.selectElement(photo.id);State.markSaved();return {id:photo.id,source,history:State.get('history').past.length};});
      const slider=page.locator('#image-offset-x');await slider.waitFor();const box=await slider.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width*0.9,box.y+box.height/2,{steps:5});await page.mouse.up();
      const moved=await page.evaluate(/** Complete page.evaluate; build a result with x, history, dirty. */ id=>({x:State.getElement(id).imageOffsetX,history:State.get('history').past.length,dirty:State.get('isDirty')}),image.id);assert.ok(moved.x>70);assert.equal(moved.history,image.history+1,'one crop gesture is one undo entry');assert.equal(moved.dirty,true);await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.image offset x. */ id=>State.getElement(id).imageOffsetX,image.id),50);
      await page.getByRole('button',{name:'Top right',exact:true}).click();assert.deepEqual(await page.evaluate(/** Complete page.evaluate; build a result with x, y. */ id=>({x:State.getElement(id).imageOffsetX,y:State.getElement(id).imageOffsetY}),image.id),{x:100,y:0});
      const replacement=await page.evaluate(/** Complete page.evaluate; select canvas.to data url.split. */ ()=>{const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;const ctx=canvas.getContext('2d');ctx.fillStyle='#d97706';ctx.fillRect(0,0,64,64);return canvas.toDataURL('image/png').split(',')[1];});
      const chooserPromise=page.waitForEvent('filechooser');await page.locator('#btn-pick-image').click();const chooser=await chooserPromise;await chooser.setFiles({name:'replacement.png',mimeType:'image/png',buffer:Buffer.from(replacement,'base64')});await page.waitForFunction(/** Complete page.waitForFunction; exclude matching state.get element.src and source. */ ({id,source})=>State.getElement(id).src!==source,image);
      const replaced=await page.evaluate(/** Complete page.evaluate; compute structured clone. */ id=>structuredClone(State.getElement(id)),image.id);assert.equal(replaced.width,320);assert.equal(replaced.height,180);assert.equal(replaced.rotation,10);assert.equal(replaced.imageFit,'contain');assert.equal(replaced.imageOffsetX,100);
      await page.locator('#image-fit-select').selectOption('none');const html=await page.evaluate(/** Complete page.evaluate; generate page. */ ()=>CodeGen.generatePage('html'));const preview=await context.newPage();await preview.setContent(html);const exported=await preview.locator('[data-more-id="'+image.id+'"] img').evaluate(/** Complete preview.locator.evaluate; build a result with fit, position. */ el=>({fit:getComputedStyle(el).objectFit,position:getComputedStyle(el).objectPosition}));assert.deepEqual(exported,{fit:'none',position:'100% 0%'});await preview.close();
      await page.locator('#image-reset-crop').click();assert.deepEqual(await page.evaluate(/** Complete page.evaluate; build a result with fit, x, y. */ id=>({fit:State.getElement(id).imageFit,x:State.getElement(id).imageOffsetX,y:State.getElement(id).imageOffsetY}),image.id),{fit:'cover',x:50,y:50});await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.image fit. */ id=>State.getElement(id).imageFit,image.id),'none');assert.deepEqual(errors,[]);
      console.log('Manual images: real crop drag and undo/save, position presets, replacement frame preservation, actual-size export and reset passed');return;
    }
    if(process.env.WEBWORKS_TEXTSTYLES_ONLY){
      const result=await page.evaluate(/** Complete page.evaluate; build a result with a, b, style, createdDirty, beforeApply, appliedHistory. */ ()=>{
        State.set('elements',{});State.set('layerOrder',[]);
        const a=State.addElement({type:'text',label:'Heading one',text:'Clear ideas',x:80,y:80,width:500,height:80,fontSize:24});const b=State.addElement({type:'text',label:'Heading two',text:'Thoughtful details',x:80,y:180,width:500,height:80,fontSize:24});const locked=State.addElement({type:'text',text:'Locked',x:80,y:280,width:200,height:40,locked:true});const frame=State.addElement({type:'frame',x:700,y:80,width:500,height:180,children:[{id:'nested-heading',type:'text',label:'Nested heading',text:'Inside a card',x:20,y:20,width:400,height:80,fontSize:24}]});
        State.markSaved();const style=TextStyles.createStyle({name:'Brand heading',fontFamily:'Arial',fontSize:32,textColor:'#14532d'}),createdDirty=State.get('isDirty');const beforeApply=State.get('history').past.length;TextStyles.applyStyle([a.id,b.id,locked.id],style);const appliedHistory=State.get('history').past.length,lockedUnchanged=!State.getElement(locked.id).textStyleId;
        TextStyles.applyStyle('nested-heading',style);State.updateElement(b.id,{textColor:'#b91c1c'});
        const beforeUpdate=State.get('history').past.length;TextStyles.updateStyle(style,{fontSize:40,textColor:'#1d4ed8'});const updated={history:State.get('history').past.length,a:State.getElement(a.id).fontSize,b:State.getElement(b.id).textColor,nested:State.getElement(frame.id).children[0].fontSize,uses:TextStyles.getUsages(style).length};
        State.undo();const undone={size:TextStyles.getStyle(style).fontSize,a:State.getElement(a.id).fontSize,nested:State.getElement(frame.id).children[0].fontSize};State.redo();
        const html=CodeGen.generatePage('html');TextStyles.deleteStyle(style);const deleted={missing:!TextStyles.getStyle(style),link:State.getElement(a.id).textStyleId,nested:State.getElement(frame.id).children[0].textStyleId,size:State.getElement(a.id).fontSize};State.undo();const restored=!!TextStyles.getStyle(style)&&State.getElement(a.id).textStyleId===style;
        TextStyles.detachStyle(a.id);const detached={link:State.getElement(a.id).textStyleId,size:State.getElement(a.id).fontSize};State.undo();State.selectElement(a.id);
        return {a:a.id,b:b.id,style,createdDirty,beforeApply,appliedHistory,lockedUnchanged,beforeUpdate,updated,undone,deleted,restored,detached,html};
      });
      assert.equal(result.createdDirty,true);assert.equal(result.appliedHistory,result.beforeApply+1);assert.equal(result.lockedUnchanged,true);assert.equal(result.updated.history,result.beforeUpdate+1);assert.equal(result.updated.a,40);assert.equal(result.updated.b,'#b91c1c');assert.equal(result.updated.nested,40);assert.equal(result.updated.uses,3);assert.deepEqual(result.undone,{size:32,a:32,nested:32});assert.deepEqual(result.deleted,{missing:true,link:null,nested:null,size:40});assert.equal(result.restored,true);assert.deepEqual(result.detached,{link:null,size:40});
      const preview=await context.newPage();await preview.setContent(result.html);assert.equal(await preview.locator('[data-more-id="'+result.a+'"]').evaluate(/** Complete preview.locator.evaluate; select get computed style.font size. */ el=>getComputedStyle(el).fontSize),'40px');assert.equal(await preview.locator('[data-more-id="'+result.b+'"]').evaluate(/** Complete preview.locator.evaluate; select get computed style.color. */ el=>getComputedStyle(el).color),'rgb(185, 28, 28)');await preview.close();
      await page.evaluate(/** Complete page.evaluate; set panel tab. */ ()=>Panel.setPanelTab('textstyles'));await page.locator('.ts-apply[data-id="'+result.style+'"]').click();assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.text style id. */ id=>State.getElement(id).textStyleId,result.a),null,'style UI detaches linked selection');assert.deepEqual(errors,[]);
      await page.locator('#ts-add').click();const capturedStyle=await page.evaluate(/** Complete page.evaluate; compute structured clone. */ ()=>structuredClone(State.get('textStyles').at(-1)));assert.equal(capturedStyle.fontSize,40);assert.equal(capturedStyle.fontFamily,'Arial');await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Complete page.evaluate; read style. */ id=>TextStyles.getStyle(id),capturedStyle.id),null,'new style definition undoes');assert.equal(await page.locator('#panel-textstyles').getByText('TextStyles render error:',{exact:false}).count(),0);assert.deepEqual(errors,[]);
      console.log('Text styles: create/save, multi-apply, locks, nested propagation, local overrides, definition undo/redo, delete/detach and HTML export passed');return;
    }
    if(process.env.WEBWORKS_COMPONENTS_ONLY){
      const result=await page.evaluate(/** Complete page.evaluate; build a result with main, first, second, promotionDirty, placement, inherited. */ ()=>{
        State.set('elements',{});State.set('layerOrder',[]);
        const card=State.addElement({type:'frame',label:'Reusable card',x:80,y:80,width:280,height:180,fill:'#ffffff',children:[{id:'card-title',type:'text',label:'Title',text:'Shared title',x:20,y:20,width:240,height:60,fontSize:24,textColor:'#111827',fill:'transparent'}]});State.markSaved();
        const main=Components.makeComponent(card.id),promotionDirty=State.get('isDirty'),first=Components.createInstance(main.id,{x:420,y:80}),second=Components.createInstance(main.id,{x:760,y:80});
        State.updateElement(first.id,{rotation:15});State.updateMainComponent(main.id,{x:100,y:300,rotation:45,fill:'#e0e7ff'});
        const placement={x:State.getElement(first.id).x,y:State.getElement(first.id).y,rotation:Components.resolve(State.getElement(first.id)).rotation};
        const slot=Object.values(State.getElement(main.id).slots)[0];Components.setSlotValue(first.id,slot,{text:'First instance content'});Components.setSlotValue(second.id,slot,{text:'Second instance content'});
        const variant=Components.addVariant(main.id,'Accent');State.updateMainComponent(main.id,{fill:'#14532d'});Components.captureIntoVariant(main.id,variant.id);State.updateMainComponent(main.id,{fill:'#ffffff'});Components.applyVariant(first.id,variant.id);
        Components.setInstanceOverride(second.id,'fill','#7253c9');State.updateMainComponent(main.id,{fill:'#ffeecc'});
        const inherited=Components.resolve(State.getElement(first.id)),overridden=Components.resolve(State.getElement(second.id));
        const html=CodeGen.generatePage('html'),mobile=CanvasFeatures.getAutoLayoutMap('mobile')[first.id];
        const beforeReset=State.get('history').past.length;Components.resetInstanceOverrides(second.id);const reset={history:State.get('history').past.length,fill:Components.resolve(State.getElement(second.id)).fill,text:Components.resolve(State.getElement(second.id)).children[0].text};State.undo();
        const beforeDetach=State.get('history').past.length;Components.detachInstance(first.id);const detached=structuredClone(State.getElement(first.id)),detachHistory=State.get('history').past.length;State.undo();
        return {main:main.id,first:first.id,second:second.id,promotionDirty,placement,inherited:{fill:inherited.fill,text:inherited.children[0].text},overridden:{fill:overridden.fill,text:overridden.children[0].text},html,mobile,beforeReset,reset,beforeDetach,detachHistory,detached,restored:State.getElement(first.id).mainId};
      });
      assert.equal(result.promotionDirty,true);assert.deepEqual(result.placement,{x:420,y:80,rotation:15});assert.equal(result.inherited.fill,'#14532d');assert.equal(result.inherited.text,'First instance content');assert.equal(result.overridden.fill,'#7253c9');assert.equal(result.overridden.text,'Second instance content');assert.equal(result.reset.history,result.beforeReset+1);assert.equal(result.reset.fill,'#ffeecc');assert.equal(result.reset.text,'Shared title');assert.equal(result.detached.type,'frame');assert.equal(result.detached.children[0].text,'First instance content');assert.equal(result.detached.fill,'#14532d');assert.equal(result.detachHistory,result.beforeDetach+1);assert.equal(result.restored,result.main);assert.equal(result.mobile.children[0].text,'First instance content');
      const preview=await context.newPage();await preview.setContent(result.html);assert.equal(await preview.locator('[data-more-id="'+result.first+'"]').getByText('First instance content',{exact:true}).count(),1);assert.equal(await preview.locator('[data-more-id="'+result.second+'"]').getByText('Second instance content',{exact:true}).count(),1);assert.equal(await preview.locator('[data-more-id="'+result.first+'"]').evaluate(/** Complete preview.locator.evaluate; select get computed style.background color. */ el=>getComputedStyle(el).backgroundColor),'rgb(20, 83, 45)');assert.equal(await preview.locator('[data-more-id="'+result.second+'"]').evaluate(/** Complete preview.locator.evaluate; select get computed style.background color. */ el=>getComputedStyle(el).backgroundColor),'rgb(114, 83, 201)');await preview.close();assert.deepEqual(errors,[]);
      const countBefore=await page.evaluate(/** Complete page.evaluate; select components.get instances.length. */ id=>{State.selectElement(id);return Components.getInstances(id).length;},result.main);await page.keyboard.press('k');assert.equal(await page.evaluate(/** Complete page.evaluate; select components.get instances.length. */ id=>Components.getInstances(id).length,result.main),countBefore+1,'K creates a linked instance');await page.locator('#btn-undo').click();await page.evaluate(/** Complete page.evaluate; select element. */ id=>State.selectElement(id),result.main);await page.keyboard.press('Control+k');assert.equal(await page.evaluate(/** Complete page.evaluate; select components.get instances.length. */ id=>Components.getInstances(id).length,result.main),countBefore,'Ctrl+K does not create a component');await page.keyboard.press('Escape');
      console.log('Components: independent placement, main propagation, variants/slots in export and mobile, reset, detach children, dirty state and one-step undo passed');return;
    }
    if(process.env.WEBWORKS_NESTING_ONLY){
      const setup=await page.evaluate(/** Complete page.evaluate; build a result with parent, child, history, before. */ ()=>{State.set('elements',{});State.set('layerOrder',[]);const parent=State.addElement({type:'frame',label:'Container',x:100,y:100,width:400,height:300,rotation:30,clipContent:false});const child=State.addElement({type:'frame',label:'Card',x:200,y:180,width:100,height:60,rotation:15,fill:'#14532d'});State.selectElement(child.id);Canvas.renderAll();Panel.rebuildLayers();return {parent:parent.id,child:child.id,history:State.get('history').past.length,before:JSON.stringify(State.peekElements())};});
      await page.locator('.rail-btn[data-rail-tab=layers]').click();
      await page.locator('[data-layer-id="'+setup.child+'"]').dragTo(page.locator('[data-layer-id="'+setup.parent+'"]'));
      const nested=await page.evaluate(/** Complete page.evaluate; build a result with root, x, y, angle, fill, history. */ ({parent,child})=>{const p=State.getElement(parent),c=p.children.find(/** Match c.id to child. */ c=>c.id===child),rad=p.rotation*Math.PI/180,x=c.x+c.width/2-p.width/2,y=c.y+c.height/2-p.height/2;return {root:!!State.getElement(child),x:p.x+p.width/2+x*Math.cos(rad)-y*Math.sin(rad),y:p.y+p.height/2+x*Math.sin(rad)+y*Math.cos(rad),angle:p.rotation+c.rotation,fill:c.fill,history:State.get('history').past.length};},setup);
      assert.equal(nested.root,false);assert.ok(Math.abs(nested.x-250)<0.01&&Math.abs(nested.y-210)<0.01,'reparent preserves world center under rotation');assert.equal(nested.angle,15);assert.equal(nested.fill,'#14532d');assert.equal(nested.history,setup.history+1);
      await page.locator('.al-child-extract-btn[data-child-id="'+setup.child+'"]').click();
      const extracted=await page.evaluate(/** Complete page.evaluate; compute structured clone. */ child=>structuredClone(State.getElement(child)),setup.child);assert.ok(Math.abs(extracted.x-200)<0.01&&Math.abs(extracted.y-180)<0.01);assert.equal(extracted.rotation,15);assert.equal(extracted.fill,'#14532d');
      await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Complete page.evaluate; exclude. */ child=>!!State.getElement(child),setup.child),false,'move out undoes as one operation');await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Complete page.evaluate; compute stringify. */ ()=>JSON.stringify(State.peekElements())),setup.before,'drag nest undoes as one operation');
      const guards=await page.evaluate(/** Complete page.evaluate; build a result with locked, lockedPreserved, first, cycle, self. */ ({parent,child})=>{State.updateElement(child,{locked:true});const before=JSON.stringify(State.peekElements()),locked=AutoLayout.reparent([child],parent),lockedPreserved=before===JSON.stringify(State.peekElements());State.updateElement(child,{locked:false});const first=AutoLayout.reparent([child],parent);const cycle=AutoLayout.reparent([parent],child);const self=AutoLayout.reparent([parent],parent);return {locked,lockedPreserved,first,cycle,self};},setup);assert.equal(guards.locked.ok,false);assert.equal(guards.lockedPreserved,true);assert.equal(guards.first.ok,true);assert.equal(guards.cycle.ok,false);assert.equal(guards.self.ok,false);
      const flow=await page.evaluate(/** Complete page.evaluate; build a result with result, x, y. */ ()=>{const stack=State.addElement({type:'frame',label:'Stack',x:600,y:100,width:500,height:150,autoLayout:{enabled:true,direction:'row',gap:12,padding:{top:16,right:16,bottom:16,left:16}},children:[]});const item=State.addElement({type:'rect',x:20,y:20,width:100,height:60});const result=AutoLayout.reparent([item.id],stack.id),c=State.getElement(stack.id).children[0];return {result,x:c.x,y:c.y};});assert.equal(flow.result.ok,true);assert.equal(flow.x,16);assert.equal(flow.y,16);assert.deepEqual(errors,[]);
      console.log('Nesting: real layer drag, rotated position/style preservation, Move out, atomic undo, locks/cycles and stack flow passed');return;
    }
    if(process.env.WEBWORKS_LAYOUT_ONLY){
      const stack=await page.evaluate(/** Complete page.evaluate; build a result with a, b, before, history. */ ()=>{
        State.set('elements',{});State.set('layerOrder',[]);
        const a=State.addElement({type:'rect',label:'Right card',x:300,y:100,width:100,height:60});const b=State.addElement({type:'rect',label:'Left card',x:80,y:100,width:100,height:60});
        State.setSelectedIds([a.id,b.id]);return {a:a.id,b:b.id,before:JSON.stringify(State.peekElements()),history:State.get('history').past.length};
      });
      await page.keyboard.press('Shift+A');
      const wrapped=await page.evaluate(/** Complete page.evaluate; build a result with id, enabled, type, children, history. */ ()=>{const parent=State.getElement(State.get('selectedElementId'));return {id:parent.id,enabled:parent.autoLayout?.enabled,type:parent.type,children:parent.children.map(/** Select c.id. */ c=>c.id),history:State.get('history').past.length};});
      assert.equal(wrapped.enabled,true);assert.equal(wrapped.type,'frame');assert.deepEqual(wrapped.children,[stack.b,stack.a]);assert.equal(wrapped.history,stack.history+1,'stack creation is one undo step');
      await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Complete page.evaluate; compute stringify. */ ()=>JSON.stringify(State.peekElements())),stack.before);await page.keyboard.press('Control+Shift+Z');
      const flow=await page.evaluate(/** Complete page.evaluate; build a result with children, html. */ ({parentId,childId})=>{State.updateElement(parentId,{width:500,height:160});AutoLayout.patch(parentId,{gap:24,padding:{top:16,right:16,bottom:16,left:16}});AutoLayout.setChildSizing(parentId,childId,'fill','main');const parent=State.getElement(parentId);return {children:structuredClone(parent.children),html:CodeGen.generatePage('html')};},{parentId:wrapped.id,childId:stack.a});
      assert.equal(flow.children[0].x,16);assert.equal(flow.children[1].x,140);assert.equal(flow.children[1].width,344);
      const preview=await context.newPage();await preview.setContent(flow.html);const exported=await preview.evaluate(/** Complete preview.evaluate; transform the collection into result values. */ ids=>ids.map(/** Build a result with width, left, top. */ id=>{const el=document.querySelector('[data-more-id="'+id+'"]'),css=getComputedStyle(el);return {width:parseFloat(css.width),left:el.offsetLeft,top:el.offsetTop};}),[stack.b,stack.a]);assert.equal(exported[0].left,16);assert.equal(exported[1].left,140);assert.equal(exported[1].width,344);await preview.close();
      const wrappedRows=await page.evaluate(/** Complete page.evaluate; compute structured clone. */ parentId=>{const parent=State.getElement(parentId);State.updateElement(parentId,{width:180,children:parent.children.map(/** Build a result with width, height, alSizing. */ c=>({...c,width:100,height:60,alSizing:'fixed'}))});AutoLayout.patch(parentId,{direction:'row-wrap',gap:12});AutoLayout.setContainerSizing(parentId,'hug');return structuredClone(State.getElement(parentId));},wrapped.id);
      assert.equal(wrappedRows.width,180,'wrap hug retains the width constraint');assert.equal(wrappedRows.height,164);assert.equal(wrappedRows.children[1].y,88);assert.deepEqual(errors,[]);
      await page.evaluate(/** Complete page.evaluate; run State.getElement and map. */ parentId=>{const parent=State.getElement(parentId);const kids=[...parent.children,{...parent.children[0],id:'grid-third'},{...parent.children[0],id:'grid-fourth'}].map(/** Build a result with width, height, alSizing. */ child=>({...child,width:100,height:60,alSizing:'fill'}));State.updateElement(parentId,{width:600,height:400,alSizing:'fixed',children:kids});Canvas.selectElement(parentId);AutoLayout.renderPanel(State.getElement(parentId));},wrapped.id);
      await page.locator('[data-al-dir="grid"]').click();await page.locator('#al-grid-columns').fill('2');await page.locator('#al-grid-columns').press('Tab');
      const gridState=await page.evaluate(/** Complete page.evaluate; build a result with parent, mobile, html. */ parentId=>({parent:structuredClone(State.getElement(parentId)),mobile:CanvasFeatures.getAutoLayoutMap('mobile')[parentId],html:CodeGen.generatePage('html')}),wrapped.id);
      assert.equal(gridState.parent.autoLayout.direction,'grid');assert.equal(gridState.parent.autoLayout.columns,2);assert.equal(gridState.parent.children[0].width,278);assert.equal(gridState.parent.children[2].y,88);
      const gridPreview=await context.newPage();await gridPreview.setContent(gridState.html);const gridBox=await gridPreview.evaluate(/** Complete gridPreview.evaluate; build a result with display, children. */ id=>{const p=document.querySelector('[data-more-id="'+id+'"]');return {display:getComputedStyle(p).display,children:[...p.children].map(/** Build a result with id, x, y, width. */ el=>({id:el.dataset.moreId,x:el.offsetLeft,y:el.offsetTop,width:parseFloat(getComputedStyle(el).width)}))};},wrapped.id);
      assert.equal(gridBox.display,'grid');for(let i=0;i<4;i++){assert.equal(gridBox.children[i].x,gridState.parent.children[i].x);assert.equal(gridBox.children[i].y,gridState.parent.children[i].y);assert.equal(gridBox.children[i].width,gridState.parent.children[i].width);}
      await gridPreview.setViewportSize({width:390,height:844});await gridPreview.setContent(gridState.html);const mobileGrid=await gridPreview.evaluate(/** Complete gridPreview.evaluate; transform the collection into result values. */ id=>[...document.querySelector('[data-more-id="'+id+'"]').children].map(/** Build a result with x, y, width. */ el=>({x:el.offsetLeft,y:el.offsetTop,width:parseFloat(getComputedStyle(el).width)})),wrapped.id);for(let i=0;i<4;i++){assert.ok(Math.abs(mobileGrid[i].x-gridState.mobile.children[i].x)<1);assert.ok(Math.abs(mobileGrid[i].y-gridState.mobile.children[i].y)<1);assert.ok(Math.abs(mobileGrid[i].width-gridState.mobile.children[i].width)<1);}await gridPreview.close();
      await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.auto layout.columns. */ id=>State.getElement(id).autoLayout.columns,wrapped.id),undefined,'column-count change undoes independently');assert.deepEqual(errors,[]);
      await page.keyboard.press('Control+Shift+Z');
      const spanChild=gridState.parent.children[0].id;const historyBeforeSpan=await page.evaluate(/** Complete page.evaluate; select state.get.past.length. */ ()=>State.get('history').past.length);
      await page.locator('.al-child-span[data-child-id="'+spanChild+'"]').selectOption('2');
      const spanState=await page.evaluate(/** Complete page.evaluate; build a result with parent, mobile, html, history. */ id=>({parent:structuredClone(State.getElement(id)),mobile:CanvasFeatures.getAutoLayoutMap('mobile')[id],html:CodeGen.generatePage('html'),history:State.get('history').past.length}),wrapped.id);
      assert.equal(spanState.parent.children[0].gridColumnSpan,2);assert.equal(spanState.parent.children[0].width,568);assert.equal(spanState.parent.children[1].y,88);assert.equal(spanState.history,historyBeforeSpan+1);
      const spanPreview=await context.newPage();for(const width of [1440,390]){await spanPreview.setViewportSize({width,height:1000});await spanPreview.setContent(spanState.html);const actual=await spanPreview.evaluate(/** Complete spanPreview.evaluate; transform the collection into result values. */ id=>[...document.querySelector('[data-more-id="'+id+'"]').children].map(/** Build a result with x, y, width, span. */ el=>({x:el.offsetLeft,y:el.offsetTop,width:parseFloat(getComputedStyle(el).width),span:getComputedStyle(el).gridColumn})),wrapped.id);const expected=width===1440?spanState.parent.children:spanState.mobile.children;for(let i=0;i<4;i++){assert.ok(Math.abs(actual[i].x-expected[i].x)<1);assert.ok(Math.abs(actual[i].y-expected[i].y)<1);assert.ok(Math.abs(actual[i].width-expected[i].width)<1);}if(width===1440)assert.match(actual[0].span,/span 2/);}await spanPreview.close();
      await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.children.grid column span. */ id=>State.getElement(id).children[0].gridColumnSpan,wrapped.id),undefined,'column span is one undo step');assert.deepEqual(errors,[]);
      console.log('Manual containers: Shift+A nesting, reading order, fill, gap/padding, export geometry, wrap hug and one-step undo passed');return;
    }
    if(process.env.WEBWORKS_PRECISION_ONLY){
      const result=await page.evaluate(/** Complete page.evaluate; build a result with lefts, dirty, lockedX, alignmentUndo, gaps, distributionDirty. */ ()=>{
        State.set('elements',{});State.set('layerOrder',[]);
        const a=State.addElement({type:'rect',x:100,y:100,width:200,height:80,rotation:90});
        const b=State.addElement({type:'rect',x:420,y:160,width:100,height:140,rotation:0});
        const c=State.addElement({type:'rect',x:700,y:180,width:180,height:80,rotation:30});
        const locked=State.addElement({type:'rect',x:950,y:80,width:100,height:100,locked:true});
        const ids=[a.id,b.id,c.id];
        const bounds=/** Compute bounds. Returns an object containing left, right, top, bottom. */ id=>{const e=State.getElement(id),r=e.rotation*Math.PI/180,w=Math.abs(e.width*Math.cos(r))+Math.abs(e.height*Math.sin(r)),h=Math.abs(e.width*Math.sin(r))+Math.abs(e.height*Math.cos(r));return {left:e.x+e.width/2-w/2,right:e.x+e.width/2+w/2,top:e.y+e.height/2-h/2,bottom:e.y+e.height/2+h/2};};
        let notices=0;State.on('elements',/** Handle elements for State; update notices. */ ()=>notices++);
        State.setSelectedIds([...ids,locked.id]);State.markSaved();const original=JSON.stringify(State.peekElements());
        Canvas.align('left');const lefts=ids.map(/** Select bounds.left. */ id=>bounds(id).left),dirty=State.get('isDirty'),lockedX=State.getElement(locked.id).x;
        State.undo();const alignmentUndo=JSON.stringify(State.peekElements())===original;
        State.setSelectedIds(ids);State.markSaved();const before=JSON.stringify(State.peekElements());Canvas.distribute('h');
        const boxes=ids.map(bounds).sort(/** Compare a.left with b.left. */ (a,b)=>a.left-b.left),gaps=[boxes[1].left-boxes[0].right,boxes[2].left-boxes[1].right];
        const distributionDirty=State.get('isDirty');State.undo();const distributionUndo=JSON.stringify(State.peekElements())===before;
        State.selectElement(a.id);Canvas.align('left');const singleLeft=bounds(a.id).left;
        return {lefts,dirty,lockedX,alignmentUndo,gaps,distributionDirty,distributionUndo,singleLeft,notices};
      });
      assert.ok(Math.max(...result.lefts)-Math.min(...result.lefts)<1,'rotated visible edges align');assert.equal(result.lockedX,950);assert.equal(result.dirty,true);assert.equal(result.alignmentUndo,true);assert.ok(Math.abs(result.gaps[0]-result.gaps[1])<1.5,'rotated visible gaps match');assert.equal(result.distributionDirty,true);assert.equal(result.distributionUndo,true);assert.ok(Math.abs(result.singleLeft)<1,'single rotated object aligns visually to artboard');assert.ok(result.notices>=3);assert.deepEqual(errors,[]);
      console.log('Precision: rotated alignment and distribution, locked layers, autosave dirty notifications and one-step undo passed');return;
    }
    if(process.env.WEBWORKS_AGENT_ONLY){
      await page.locator('.rail-btn[data-rail-tab=ai]').click();await page.waitForFunction(/** Complete page.waitForFunction; check whether. */ ()=>document.body.classList.contains('ai-workspace-open'));await page.evaluate(/** Complete page.evaluate; select element. */ ()=>State.selectElement(null));
      const send=/** Send text and plan. Returns the result of page.locator.last.textContent. */ async(text,plan)=>{agentPlans.push(plan);await page.locator('#ai-input').fill(text);await page.locator('#ai-send-btn').click();await page.waitForFunction(/** Complete page.waitForFunction; exclude document.get element by id.disabled. */ ()=>!document.getElementById('ai-send-btn').disabled);return page.locator('.ai-message--assistant').last().textContent();};
      const edit=/** Compute edit. Returns an object containing mode, actions. */ actions=>({mode:'edit',actions});
      const baseline=await page.evaluate(/** Complete page.evaluate; build a result with elements, order. */ ()=>({elements:State.peekElements(),order:State.getLayerOrder()}));
      await page.evaluate(/** Complete page.evaluate; run Canvas.renderAll. */ ()=>{State.set('elements',{});State.set('layerOrder',[]);Canvas.renderAll();});
      agentPlans.push(edit([{tool:'update_element',target:{id:'missing-hero'},props:{text:'Treehouse stays'}}]));
      assert.match(await send('A booking page for a treehouse hotel',{mode:'design',elements:[{ref:'heading',type:'text',x:80,y:100,width:600,height:100,text:'Treehouse stays',fontSize:40}]}),/new editable composition/);
      assert.equal(await page.evaluate(/** Complete page.evaluate; compute some. */ ()=>Object.values(State.peekElements()).some(/** Check n.text against Treehouse stays. */ n=>n.text==='Treehouse stays')),true,'empty-page creation recovers from invented edit targets');
      await page.evaluate(/** Complete page.evaluate; run Canvas.renderAll. */ ({elements,order})=>{State.set('elements',elements);State.set('layerOrder',order);Canvas.renderAll();},baseline);
      assert.match(await send('Change the background to green',edit([{tool:'set_page_background',color:'#008000'}])),/Done/);
      assert.equal(await page.evaluate(/** Complete page.evaluate; select object.values.find.fill. */ ()=>Object.values(State.peekElements()).find(/** Check n.label against Page background. */ n=>n.label==='Page background').fill),'#008000');
      await send('Put a green button in the bottom-left corner',edit([{tool:'create_element',ref:'button',type:'button',props:{label:'Green button',text:'Shop now',fill:'#008000',width:160,height:48},anchor:'bottom-left',margin:24}]));
      let button=await page.evaluate(/** Complete page.evaluate; find the supplied value. */ ()=>Object.values(State.peekElements()).find(/** Check n.label against Green button. */ n=>n.label==='Green button'));assert.equal(button.x,24);assert.equal(button.y,828);assert.equal(button.children[0].text,'Shop now');
      await send('Move that button to the top-right corner',edit([{tool:'move_element',target:{last:true},anchor:'top-right',margin:24}]));
      button=await page.evaluate(/** Complete page.evaluate; find the supplied value. */ ()=>Object.values(State.peekElements()).find(/** Check n.label against Green button. */ n=>n.label==='Green button'));assert.equal(button.x,1256);assert.equal(button.y,24);
      await send('Add a big rectangle with a small one inside',edit([{tool:'create_element',ref:'outer',type:'rect',props:{label:'Outer',x:100,y:100,width:400,height:300,fill:'#ded4f0'}},{tool:'create_element',ref:'inner',type:'rect',props:{label:'Inner',x:30,y:30,width:80,height:60,fill:'#7253c9'},parent:'outer'}]));
      let outer=await page.evaluate(/** Complete page.evaluate; find the supplied value. */ ()=>Object.values(State.peekElements()).find(/** Check n.label against Outer. */ n=>n.label==='Outer'));assert.equal(outer.type,'frame');assert.equal(outer.children[0].label,'Inner');
      await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Complete page.evaluate; compute some. */ ()=>Object.values(State.peekElements()).some(/** Check n.label against Outer. */ n=>n.label==='Outer')),false,'nested request is one actual editor undo');
      await page.locator('#btn-redo').click();assert.ok(await page.evaluate(/** Complete page.evaluate; check object.values.find.children.length against 1. */ ()=>Object.values(State.peekElements()).find(/** Check n.label against Outer. */ n=>n.label==='Outer').children.length===1));
      await send('Make the background white',edit([{tool:'set_page_background',color:'#ffffff'}]));
      await send('Make the heading green',edit([{tool:'update_element',target:{id},props:{fill:'#008000'}}]));
      assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.text color. */ id=>State.getElement(id).textColor,id),'#008000','requested text ink survives the actual renderer');
      const greenPixels=await page.evaluate(/** Complete page.evaluate; reuse count. */ id=>{const el=document.querySelector('#canvas-surface [data-element-id="'+id+'"]'),canvas=document.getElementById('canvas-overlay'),a=el.getBoundingClientRect(),b=canvas.getBoundingClientRect(),scale=canvas.width/b.width,x=Math.max(0,Math.floor((a.x-b.x)*scale)),y=Math.max(0,Math.floor((a.y-b.y)*scale)),w=Math.min(canvas.width-x,Math.ceil(a.width*scale)),h=Math.min(canvas.height-y,Math.ceil(a.height*scale));if(w<=0||h<=0)return 0;const pixels=canvas.getContext('2d').getImageData(x,y,w,h).data;let count=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>100&&pixels[i+1]>80&&pixels[i+1]>pixels[i]*2&&pixels[i+1]>pixels[i+2]*2)count++;return count;},id);assert.ok(greenPixels>10,'the canvas paints green text pixels');
      agentPlans.push(edit([{tool:'search_assets',query:'astronaut'}]));
      await send('Add a photo from our online library',edit([{tool:'create_element',ref:'library-photo',type:'image',props:{label:'Library photo',src:'/scripts/fixtures/studio-subject-astronaut.png',x:600,y:200,width:180,height:240}}]));
      assert.equal(await page.evaluate(/** Complete page.evaluate; select object.values.find.asset credit.meta.creator. */ ()=>Object.values(State.peekElements()).find(/** Check n.label against Library photo. */ n=>n.label==='Library photo').assetCredit.meta.creator),'Test artist');
      const original=await page.evaluate(/** Complete page.evaluate; compute stringify. */ ()=>JSON.stringify(State.peekElements()));
      const question=await send('Put it at the left right corner',{mode:'clarify',message:'Do you mean the bottom-left or bottom-right corner?',actions:[]});assert.match(question,/bottom-left/);assert.equal(await page.evaluate(/** Complete page.evaluate; compute stringify. */ ()=>JSON.stringify(State.peekElements())),original);
      const design=/** Compute design. Returns an object containing mode, actions. */ n=>({mode:'design',actions:[{tool:'replace_page',width:1440,height:1200,background:'#ffffff',elements:Array.from({length:9},/** Complete Array.from; build a result with ref, type, props. */ (_,i)=>({ref:'p'+i,type:i%2?'rect':'text',props:{label:'Part '+i,text:'Direction '+n,x:(i*137+n*97)%1100,y:(i*113+n*61)%950,width:100+n*25,height:40+n*14,fill:i%2?'#ece5f8':'#27232d'}}))}]});
      for(let i=1;i<=3;i++)assert.match(await send('Freestyle another website design',design(i)),/new editable composition/);
      agentPlans.push(design(1));assert.match(await send('Another one, different from before',design(4)),/new editable composition/);
      assert.ok(agentRequests.some(/** Report a negative match. */ r=>{try{return JSON.parse(r.messages.at(-1).content).retry?.includes('repeats');}catch(_){return false;}}),'repeated fourth design is retried');
      await page.evaluate(/** Complete page.evaluate; run State.selectElement. */ ()=>{State.set('rawPageHtml','<!doctype html><html><body><h1 id="title">Original</h1></body></html>');State.selectElement(null);});
      await send('Make the page background green',edit([{tool:'set_page_background',color:'#008000'}]));assert.match(await page.evaluate(/** Complete page.evaluate; read the supplied value. */ ()=>State.get('rawPageHtml')),/background(?:-color)?: rgb\(0, 128, 0\)/);
      await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Complete page.evaluate; read the supplied value. */ ()=>State.get('rawPageHtml')),'<!doctype html><html><body><h1 id="title">Original</h1></body></html>');
      agentPlans.push({mode:'design',message:'Creating a login page',actions:[]});
      const login={mode:'design',width:1440,height:900,background:'#f7f5fb',elements:[{id:'login-card',type:'frame',x:470,y:140,width:500,height:620,fill:'#ffffff',borderRadius:16},{id:'login-title',type:'text',parentId:'login-card',x:40,y:40,width:420,height:50,text:'Welcome back',fontSize:32,color:'#14532d'},{id:'login-email',type:'input',parentId:'login-card',x:40,y:170,width:420,height:48,inputType:'email',placeholder:'Email address',name:'email',required:true},{id:'login-password',type:'input',parentId:'login-card',x:40,y:260,width:420,height:48,inputType:'password',placeholder:'Password',name:'password'},{id:'login-submit',type:'button',parentId:'login-card',x:40,y:360,width:420,height:48,text:'Sign in',fill:'#7253c9'}]};
      assert.match(await send('create a login page',login),/new editable composition/);
      assert.equal(await page.evaluate(/** Complete page.evaluate; select object.values.flat map.find.text color. */ ()=>Object.values(State.peekElements()).flatMap(/** Complete Object.values.flatMap; select n.children or build a result tuple. */ n=>n.children||[]).find(/** Check n.text against Welcome back. */ n=>n.text==='Welcome back').textColor),'#14532d','flat CSS color alias reaches native heading');
      await page.locator('#canvas-surface input[type=email]').waitFor();assert.equal(await page.locator('#canvas-surface input[type=password]').count(),1);assert.equal(await page.locator('#canvas-surface input[type=email]').getAttribute('placeholder'),'Email address');
      const exported=await page.evaluate(/** Complete page.evaluate; generate page. */ ()=>CodeGen.generatePage('html'));assert.match(exported,/type="email"/);assert.match(exported,/type="password"/);
      const accessibleExport=await context.newPage();await accessibleExport.setContent(exported);
      const emailControl=accessibleExport.getByRole('textbox',{name:'Email address'});assert.equal(await emailControl.count(),1);assert.equal(await emailControl.getAttribute('required'),'');
      const signIn=accessibleExport.getByRole('button',{name:'Sign in'});assert.equal(await signIn.count(),1,'editable AI button exports native semantics');
      await accessibleExport.keyboard.press('Tab');assert.equal(await emailControl.evaluate(/** Complete emailControl.evaluate; match document.active element to el. */ el=>document.activeElement===el),true);
      await accessibleExport.keyboard.press('Tab');assert.equal(await accessibleExport.locator('input[type=password]').evaluate(/** Complete accessibleExport.locator.evaluate; match document.active element to el. */ el=>document.activeElement===el),true);
      await accessibleExport.keyboard.press('Tab');assert.equal(await signIn.evaluate(/** Complete signIn.evaluate; match document.active element to el. */ el=>document.activeElement===el),true);assert.notEqual(await signIn.evaluate(/** Complete signIn.evaluate; select get computed style.outline style. */ el=>getComputedStyle(el).outlineStyle),'none');
      await signIn.evaluate(/** Complete signIn.evaluate; add event listener. */ el=>el.addEventListener('click',/** Handle click for el; update el.dataset.activated. */ ()=>el.dataset.activated='yes'));await accessibleExport.keyboard.press('Enter');assert.equal(await signIn.getAttribute('data-activated'),'yes');await accessibleExport.close();

      const beforeSections=await page.evaluate(/** Complete page.evaluate; compute stringify. */ ()=>JSON.stringify(State.peekElements()));
      const sectionPlan=/** Compute section plan. Returns an object containing mode, elements. */ text=>({mode:'design',elements:[{ref:'title',type:'text',x:40,y:40,width:600,height:60,fontSize:32,text}]});
      agentPlans.push({mode:'compose',width:1440,background:'#ffffff',sections:[{name:'Introduction',height:500,goal:'Introduce the brand'},{name:'Projects',height:600,goal:'Show projects'}]},sectionPlan('A fresh perspective'));
      assert.match(await send('Build a complete portfolio page',sectionPlan('Selected projects')),/new editable composition/);
      const sectionState=await page.evaluate(/** Complete page.evaluate; build a result with height, frames, html. */ ()=>({height:State.get('frameHeight'),frames:Object.values(State.peekElements()).filter(/** Check n.type against frame. */ n=>n.type==='frame').map(/** Build a result with y, children. */ n=>({y:n.y,children:n.children.map(/** Select c.text. */ c=>c.text)})),html:CodeGen.generatePage('html')}));
      assert.equal(sectionState.height,1100);assert.equal(sectionState.frames[1].y,500);assert.match(sectionState.html,/A fresh perspective/);assert.match(sectionState.html,/Selected projects/);
      const parity=await page.evaluate(/** Complete page.evaluate; build a result with id, expected. */ ()=>{const frame=Object.values(State.peekElements()).find(/** Check n.type against frame. */ n=>n.type==='frame');const map=CanvasFeatures.getAutoLayoutMap('mobile');return {id:frame.children[0].id,expected:map[frame.id].children[0]};});
      const exportedPage=await context.newPage();await exportedPage.setViewportSize({width:390,height:844});await exportedPage.setContent(sectionState.html);
      const exportedGeometry=await exportedPage.evaluate(/** Complete exportedPage.evaluate; build a result with width, height, x, y. */ id=>{const n=document.querySelector('[data-more-id="'+id+'"]');if(!n)return null;const css=getComputedStyle(n);return {width:parseFloat(css.width),height:parseFloat(css.height),x:parseFloat(css.left),y:parseFloat(css.top)};},parity.id);
      assert.ok(exportedGeometry,'export retains nested element IDs');for(const key of ['width','height','x','y'])assert.ok(Math.abs(exportedGeometry[key]-parity.expected[key])<1,'exported nested '+key+' matches mobile canvas');await exportedPage.close();
      await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Complete page.evaluate; compute stringify. */ ()=>JSON.stringify(State.peekElements())),beforeSections,'whole page generation is one real undo step');
      await page.locator('.ai-tools-disclosure').evaluate(/** Complete page.locator.evaluate. */ el=>el.open=true);
      const beforeReview=await page.evaluate(/** Complete page.evaluate; compute stringify. */ ()=>JSON.stringify(State.peekElements()));
      agentPlans.push({mode:'chat',message:'Align the heading and button to establish a consistent left edge.',actions:[]});
      await page.locator('[data-ai-action="review-page"]').click();await page.waitForFunction(/** Complete page.waitForFunction; exclude document.get element by id.disabled. */ ()=>!document.getElementById('ai-send-btn').disabled);
      assert.equal(await page.evaluate(/** Complete page.evaluate; compute stringify. */ ()=>JSON.stringify(State.peekElements())),beforeReview,'review button leaves design untouched');
      agentPlans.push(edit([{tool:'create_element',ref:'contact',type:'text',props:{x:40,y:820,width:600,height:50,text:'Let us build something together',fill:'#7253c9'}},{tool:'set_page_height',height:1000}]));
      await page.locator('[data-ai-action="finish-page"]').click();await page.waitForFunction(/** Complete page.waitForFunction; exclude document.get element by id.disabled. */ ()=>!document.getElementById('ai-send-btn').disabled);
      assert.match(await page.locator('.ai-message--assistant').last().textContent(),/added/);assert.equal(await page.evaluate(/** Complete page.evaluate; read the supplied value. */ ()=>State.get('frameHeight')),1000);
      await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Complete page.evaluate; compute stringify. */ ()=>JSON.stringify(State.peekElements())),beforeReview,'completion can be undone as one edit');
      assert.deepEqual(errors,[]);console.log('Canvas agent browser: live chat actions without selection, button placement/follow-up, true nesting, actual undo/redo, clarification without mutation, four freestyle designs with retry, live HTML background and undo passed');return;
    }
    if(process.env.WEBWORKS_AI_ONLY){
      await page.locator('.rail-btn[data-rail-tab=ai]').click();
      await page.waitForFunction(/** Complete page.waitForFunction; check whether. */ ()=>document.body.classList.contains('ai-workspace-open'));
      const canvas=await page.locator('#canvas-wrapper').boundingBox(),chat=await page.locator('#ai-assistant-panel').boundingBox();
      assert.ok(canvas.x+canvas.width<=chat.x+1,'canvas and chat occupy separate columns');
      assert.ok(chat.width>=340&&canvas.width>600);assert.ok(Math.abs(canvas.height-chat.height)<2);
      assert.equal(await page.locator('#sidebar-left').isVisible(),false);assert.equal(await page.locator('#panel-right').isVisible(),false);
      assert.equal(await page.locator('#ai-actions').isVisible(),false,'advanced actions are disclosed on demand');
      await page.locator('.ai-tools-disclosure summary').click();assert.ok(await page.locator('#ai-actions').isVisible());
      await page.locator('.ai-tools-disclosure summary').click();
      await page.locator('#ai-input').fill('How can I improve the visual hierarchy?');await page.locator('#ai-send-btn').click();
      await page.locator('.ai-message--assistant').filter({hasText:'Try a clearer headline'}).waitFor();
      assert.equal(await page.locator('#ai-input').isEnabled(),true);
      const messageCount=await page.locator('.ai-message').count();
      await page.locator('#ai-close-btn').click();assert.ok(await page.locator('#sidebar-left').isVisible());assert.ok(await page.locator('#panel-right').isVisible());
      await page.locator('.rail-btn[data-rail-tab=ai]').click();assert.equal(await page.locator('.ai-message').count(),messageCount,'conversation persists after leaving AI workspace');
      await page.locator('#ai-clear-btn').click();assert.equal(await page.locator('.ai-message').count(),1);
      if(process.env.WEBWORKS_SCREENSHOTS){fs.mkdirSync(process.env.WEBWORKS_SCREENSHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.WEBWORKS_SCREENSHOTS,'ai-workspace-desktop.png')});}
      await page.setViewportSize({width:390,height:844});
      assert.ok(await page.locator('#ai-workspace-views').isVisible());assert.ok(await page.locator('#ai-assistant-panel').isVisible());assert.equal(await page.locator('#canvas-wrapper').isVisible(),false);
      await page.locator('[data-ai-view=canvas]').click();assert.ok(await page.locator('#canvas-wrapper').isVisible());assert.equal(await page.locator('#ai-assistant-panel').isVisible(),false);
      await page.locator('[data-ai-view=chat]').click();assert.ok(await page.locator('#ai-input').isVisible());
      assert.equal(await page.evaluate(/** Complete page.evaluate. */ ()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      const input=await page.locator('#ai-input').boundingBox();assert.ok(input.y+input.height<=844,'composer remains visible on phones');
      if(process.env.WEBWORKS_SCREENSHOTS)await page.screenshot({path:path.join(process.env.WEBWORKS_SCREENSHOTS,'ai-workspace-mobile.png')});
      await page.locator('#ai-close-btn').click();await page.setViewportSize({width:1440,height:1000});
      await page.locator('#view-code').click();await page.locator('.rail-btn[data-rail-tab=ai]').click();
      assert.equal(await page.evaluate(/** Complete page.evaluate; read the supplied value. */ ()=>State.get('viewMode')),'design','AI opens alongside a visible canvas even from Code view');
      await page.locator('#view-code').click();assert.equal(await page.locator('#ai-assistant-panel').isVisible(),false,'switching to Code exits AI workspace');
      assert.deepEqual(errors,[]);console.log('AI workspace: two separate columns, contextual tools, real send/response, persistent chat, clear/close, phone views, pinned composer and Code transitions passed');return;
    }
    await page.locator('#ww-inspector-toggle[aria-expanded="true"]').waitFor();
    assert.ok(await page.locator('#panel-right').isVisible());
    assert.ok(await page.locator('#prop-section-content').isVisible());
    assert.equal(await page.locator('#prop-section-typography').isVisible(),false);
    await page.locator('[data-inspector-group=style]').click();assert.ok(await page.locator('#prop-section-typography').isVisible());
    await page.locator('[data-inspector-group=advanced]').click();assert.ok(await page.locator('#prop-section-codegen').isVisible());
    await page.locator('[data-inspector-group=layout]').click();
    await page.locator('#prop-section-layout [data-prop=x]').fill('120');await page.locator('#prop-section-layout [data-prop=x]').press('Tab');
    assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.x. */ id=>State.getElement(id).x,id),120);
    await page.locator('#ww-focus').focus();
    await page.evaluate(/** Complete page.evaluate; run State.pushHistory and State.updateElementSilent. Records undo history. */ id=>{State.pushHistory();State.updateElementSilent(id,{x:150});Canvas.renderAll();},id);
    await page.locator('#ww-history #btn-undo').click();assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.x. */ id=>State.getElement(id).x,id),120);
    await page.locator('#ww-device-slot [data-bp=mobile]').click();
    assert.equal(await page.evaluate(/** Complete page.evaluate; read the supplied value. */ ()=>State.get('activeBreakpointId')),'mobile');
    await page.locator('#ww-device-slot [data-bp=desktop]').click();
    await page.locator('#ww-responsive-options summary').click();assert.ok(await page.locator('#bp-auto-fit').isVisible());await page.keyboard.press('Escape');
    await page.locator('#ww-insert summary').click();await page.locator('#tool-rect').click();
    assert.equal(await page.evaluate(/** Complete page.evaluate; read the supplied value. */ ()=>State.get('tool')),'rect');await page.locator('#tool-select').click();await page.evaluate(/** Complete page.evaluate; select element. */ id=>Canvas.selectElement(id),id);
    await page.locator('#ww-focus').click();assert.equal(await page.locator('#panel-right').isVisible(),false);assert.equal(await page.locator('#sidebar-panels').isVisible(),false);
    await page.locator('#ww-focus').click();assert.ok(await page.locator('#panel-right').isVisible());
    await page.locator('#rail-avatar-btn').click();assert.ok(await page.locator('#profile-dropdown').isVisible());await page.keyboard.press('Escape');
    await page.locator('#btn-export').click();assert.equal(await page.locator('#export-modal').evaluate(/** Complete page.locator.evaluate; exclude n.class list.contains. */ n=>!n.classList.contains('hidden')),true);await page.locator('#btn-close-export').click();
    await page.locator('#view-code').click();assert.ok(await page.locator('#panel-code').isVisible());await page.locator('#view-design').click();
    await page.evaluate(/** Complete page.evaluate; select element. */ ()=>State.selectElement(null));assert.equal(await page.locator('#panel-right').isVisible(),false,'empty inspector gives space to canvas');
    // Live HTML selection uses its own inspector rather than canvas property groups.
    await page.evaluate(/** Complete page.evaluate; run HtmlWebEdit.setSelectionFromMessage. */ ()=>{State.set('rawPageHtml','<!doctype html><h1 data-more-id="title">A live website</h1>');HtmlWebEdit.setSelectionFromMessage({editId:'title',tag:'h1',kind:'text',text:'A live website'});});
    await page.waitForFunction(/** Complete page.waitForFunction; exclude document.body.class list.contains. */ ()=>!document.body.classList.contains('ww-no-selection'));
    assert.ok(await page.locator('#prop-section-web').isVisible());assert.equal(await page.locator('.ww-inspector-tabs').isVisible(),false);
    await page.evaluate(/** Complete page.evaluate; run HtmlWebEdit.clearSelection. */ ()=>{HtmlWebEdit.clearSelection();State.set('rawPageHtml',null);});
    for(const width of [1440,1280,1024,768,390]){
      await page.setViewportSize({width,height:900});
      assert.equal(await page.evaluate(/** Complete page.evaluate. */ ()=>document.documentElement.scrollWidth<=innerWidth+1),true,'no page overflow at '+width);
      assert.equal(await page.locator('#topbar').evaluate(/** Complete page.locator.evaluate. */ n=>n.scrollWidth<=n.clientWidth+1),true,'header fits at '+width);
    }
    if(process.env.WEBWORKS_SCREENSHOTS){
      await page.setViewportSize({width:1440,height:1000});
      await page.evaluate(/** Complete page.evaluate; run State.addElement and State.updateElementSilent. */ ()=>{State.set('frameWidth',1440);State.set('frameHeight',1050);State.set('frameBg','#f7f4ee');State.addElement({type:'text',text:'FORM & FIELD',label:'Site identity',x:80,y:40,width:400,height:50,fontSize:26,fontFamily:'Georgia',fill:'#262229'});State.addElement({type:'text',text:'Architecture and interiors for modern life.',x:80,y:390,width:500,height:80,fontSize:22,fill:'#6f6668'});State.addElement({type:'image',src:'/template-assets/studio-art/retreat.png',x:720,y:110,width:640,height:700});State.updateElementSilent(State.getLayerOrder()[0],{text:'Spaces for\nliving well.',fontSize:68,lineHeight:1.1,width:600,height:240});Canvas.renderAll();Canvas.selectElement(State.getLayerOrder()[0]);window.moreSwitchRailTab('pages');Canvas.zoomToFit();});
      await page.evaluate(/** Complete page.evaluate; create a new Promise. */ ()=>new Promise(/** Connect completion and rejection for the test webworks shell promise. */ resolve=>requestAnimationFrame(/** Defer requestAnimationFrame until this scheduled callback. */ ()=>requestAnimationFrame(resolve))));
      fs.mkdirSync(process.env.WEBWORKS_SCREENSHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.WEBWORKS_SCREENSHOTS,'webworks-desktop.png')});
      await page.locator('#ww-focus').click();await page.screenshot({path:path.join(process.env.WEBWORKS_SCREENSHOTS,'webworks-focus.png')});await page.locator('#ww-focus').click();
      await page.setViewportSize({width:390,height:844});await page.locator('.rail-btn[data-rail-tab=pages]').click();await page.evaluate(/** Complete page.evaluate; compute zoom to fit. */ ()=>Canvas.zoomToFit());await page.screenshot({path:path.join(process.env.WEBWORKS_SCREENSHOTS,'webworks-mobile.png')});
    }
    assert.deepEqual(errors,[]);console.log('Webworks: live controls, contextual inspector groups, property edits/undo, responsive switch/settings, insert, focus, profile, export, code, HTML inspector and five viewport sizes passed');
  }finally{if(browser&&process.env.WEBWORKS_SCREENSHOTS){fs.mkdirSync(process.env.WEBWORKS_SCREENSHOTS,{recursive:true});await browser.contexts()[0]?.pages()[0]?.screenshot({path:path.join(process.env.WEBWORKS_SCREENSHOTS,'last-state.png')});}if(browser)await browser.close();server.closeAllConnections();await new Promise(/** Connect completion and rejection for the test webworks shell promise. */ resolve=>server.close(resolve));}
})().catch(/** Handle a rejected test webworks shell operation. */ e=>{console.error(e);process.exitCode=1;});
