'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'..');
const formSubmissions=[];
const nativeResponses=[];
const assistantRequests=[];
const assistantReviewRequests=[];
let assistantActionReply;
let assistantReviewReply;
let formStatus=200;
const server = http.createServer(/** Complete http.createServer; run URL and res.setHeader. Accesses filesystem data and writes the HTTP response. */ async(req,res)=>{
  const url = new URL(req.url,'http://localhost');
  res.setHeader('Access-Control-Allow-Origin',req.headers.origin||'*');res.setHeader('Access-Control-Allow-Credentials','true');res.setHeader('Access-Control-Allow-Headers','*');
  if(req.method==='OPTIONS'){res.end();return;}
  if(url.pathname==='/webworks/assistant/status'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({connected:true,vision:true}));return;}
  if(url.pathname.startsWith('/media/file/photos/assistant-')) {
    if(url.pathname.endsWith('missing')){res.statusCode=404;res.end();return;}
    res.setHeader('Content-Type','image/png');
    const send=()=>res.end(fs.readFileSync(path.join(root,'scripts/fixtures/webworks-vision.png')));
    if(url.pathname.endsWith('slow'))setTimeout(send,2000);else send();return;
  }
  if(url.pathname==='/webworks/assistant/review'){
    let raw='';for await(const chunk of req)raw+=chunk;const request=JSON.parse(raw);assistantReviewRequests.push(request);
    res.setHeader('Content-Type','application/json');
    const reply=assistantReviewReply?await assistantReviewReply(request):{verdict:'ready',message:'Requested changes are reflected in the draft.',requirements:[{description:'Requested changes are reflected in the draft.',status:'met',layerIds:[]}],notes:[],coverage:{visual:request.visual?.status==='available'&&request.afterVisual?.status==='available'?'available':'partial',scene:request.analysis?.truncated?'partial':'complete',textMetrics:request.analysis?.textMetrics}};
    res.statusCode=reply.httpStatus || 200;
    res.end(JSON.stringify(reply));return;
  }
  if(url.pathname==='/webworks/assistant/messages'){
    let raw='';for await(const chunk of req)raw+=chunk;const request=JSON.parse(raw);assistantRequests.push(request);
    res.setHeader('Content-Type','application/json');
    if(request.message==='fail'){res.statusCode=503;res.end(JSON.stringify({error:'AI is not connected yet. Your design is unchanged.'}));return;}
    const reply=request.message.startsWith('Action fixture:') || request.context.selectedAssetId || process.env.WEBWORKS_ASSISTANT_JSON_ONLY
      ?(typeof assistantActionReply==='function'?await assistantActionReply(request):assistantActionReply)
      :request.message==='Remove unused navigation labels'
      ?{kind:'proposal',title:'Remove unused labels',message:'Preview removing the unused labels.',operation:'delete',deleteIds:request.context.elements.filter(el=>['Unused top label','Unused navigation label'].includes(el.label)).map(el=>el.id),updates:[],elements:[]}
      :request.message==='hi'
      ?{kind:'reply',message:'Hi! What would you like to make or improve today?'}
      :request.context.scope.task==='create'
      ?{kind:'proposal',title:'A new section',message:'A new native section, preserving the existing page.',operation:'insert',height:1400,elements:[{type:'frame',props:{label:'New section',x:0,y:900,width:1440,height:400,fill:'#f4f0fa'},children:[{type:'text',props:{label:'Section heading',text:'An intentional new section',x:64,y:64,width:800,height:100,fontSize:56,textColor:'#24202e'},children:[]}]}]}
      :request.context.scope.task==='review'||request.context.scope.task==='ask'
      ?{kind:'reply',message:'Give the heading more breathing room, strengthen its hierarchy, and align the call to action.'}
      :{kind:'proposal',title:'A clearer first impression',message:'I propose a stronger heading with more confident typography.',operation:'edit',updates:[{id:request.context.scope.ids[0]||request.context.elements[0].id,props:{text:'A thoughtful new direction.',fontSize:56}}]};
    res.statusCode=reply.httpStatus || 200;
    if(request.message==='slow'){setTimeout(()=>res.end(JSON.stringify(reply)),2000);return;}
    res.end(JSON.stringify(reply));return;
  }
  if(process.env.WEBWORKS_NATIVE_INTERACTIONS_ONLY && url.pathname==='/forms/native-interaction-test/submit'){let body='';for await(const chunk of req)body+=chunk;formSubmissions.push(body);if(formStatus<300)nativeResponses.push({created_at:'2026-11-24',payload:Object.fromEntries(new URLSearchParams(body))});res.setHeader('Content-Type','application/json');res.statusCode=formStatus;res.end(JSON.stringify({ok:formStatus<300}));return;}
  if(process.env.WEBWORKS_NATIVE_INTERACTIONS_ONLY && url.pathname==='/files/native-interaction-test/form-responses'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({responses:nativeResponses}));return;}
  if(process.env.WEBWORKS_SITE_PAGES_ONLY&&url.pathname==='/forms/site-pages-check/submit'){let body='';for await(const chunk of req)body+=chunk;formSubmissions.push(body);res.statusCode=201;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({ok:true}));return;}
  if(url.pathname==='/form-submit-test'){let body='';for await(const chunk of req)body+=chunk;formSubmissions.push(body);res.statusCode=formStatus;res.end('{}');return;}
  if(url.pathname==='/media/items'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({items:[{name:'Library subject',src:'/scripts/fixtures/studio-subject-astronaut.png',meta:{license:'cc0',creator:'Test artist'}}]}));return;}
  if(process.env.WEBWORKS_NATIVE_LIBRARY_ONLY && url.pathname==='/templates') {res.setHeader('Content-Type','application/json');res.end(JSON.stringify({templates:require('../src/lib/nativeTemplateCatalog').templates().map(({code,...t})=>({...t,format:'native',featured:true}))}));return;}
  if(process.env.WEBWORKS_NATIVE_LIBRARY_ONLY && url.pathname.startsWith('/templates/native-')) {const t=require('../src/lib/nativeTemplateCatalog').templates().find(t=>url.pathname==='/templates/'+t.id);res.setHeader('Content-Type','application/json');res.end(JSON.stringify({template:{...t,format:'native',published:true}}));return;}
  if(url.pathname==='/billing/summary'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({plan:'pro',feature_flags:{}}));return;}

  const filename = path.resolve(root,'.'+decodeURIComponent(url.pathname));
  if(filename.startsWith(root+path.sep)&&fs.existsSync(filename)&&fs.statSync(filename).isFile()){
    res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg'})[path.extname(filename)]||'application/octet-stream');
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
    browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath()),args:['--no-sandbox']});
    const context=await browser.newContext({viewport:{width:1440,height:1000}});
    await context.addInitScript(/** Complete context.addInitScript; run localStorage.setItem. Updates browser storage. */ ()=>{try{localStorage.setItem('more_api_token','shell-test');}catch(_) {}});
    await context.route('**/*',/** Complete context.route; compute abort. Performs a network request. */ route=>{const u=new URL(route.request().url());if(u.hostname==='localhost'&&u.port==='3001')return route.continue({url:origin+u.pathname+u.search});if(u.origin===origin||['data:','blob:'].includes(u.protocol))return route.continue();return route.abort();});
    const page=await context.newPage();page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',/** Handle pageerror for page. */ e=>errors.push(e.message));
    await page.goto(origin+'/app.html',{waitUntil:'domcontentloaded'});
    await page.locator('#ww-device-slot #breakpoint-bar').waitFor();
    await page.waitForFunction(/** Complete page.waitForFunction; run document.querySelector. */ ()=>typeof Canvas!=='undefined'&&document.querySelector('#canvas-viewport'));
    assert.equal(await page.locator('[data-rail-tab=ai], #btn-ai-enhance, #ai-assistant-panel').count(), 0, 'retired AI controls are absent');
    assert.equal(await page.evaluate(() => typeof globalThis.AI), 'undefined', 'retired AI module is not loaded');
    if (process.env.WEBWORKS_CANVAS_FIRST_ONLY) {
      const navigation = page.locator('#ww-navigation-toggle');
      const sidebar = page.locator('#sidebar-panels');
      const viewport = page.locator('#canvas-viewport');
      const width = () => viewport.evaluate(node => node.clientWidth);
      assert.equal(await sidebar.isVisible(), false);
      const fullWidth = await width();
      await navigation.click();
      assert.equal(await navigation.getAttribute('aria-expanded'), 'true');
      assert.ok(await page.locator('#panel-pages').isVisible());
      assert.ok(await width() < fullWidth);
      await page.locator('[data-rail-tab="layers"]').click();
      await page.locator('#panel-layers .ww-panel-close').click();
      assert.equal(await width(), fullWidth);
      await navigation.click();
      assert.ok(await page.locator('#panel-layers').isVisible());
      await page.locator('#ww-focus').click();
      assert.equal(await sidebar.isVisible(), false);
      await page.locator('[data-rail-tab="templates"]').click();
      assert.ok(await page.locator('#panel-templates').isVisible());
      await page.locator('#ww-focus').click();
      await navigation.click();
      assert.ok(await page.locator('#panel-templates').isVisible());
      assert.ok(await page.locator('#ww-device-slot [data-bp="mobile"]').isVisible());
      assert.deepEqual(errors, []);
      console.log('Webworks Canvas first: wider initial viewport, restored panels, accessible toggle and focus mode passed');
      return;
    }
    const id=await page.evaluate(/** Complete page.evaluate; select t.id. */ ()=>{const t=State.addElement({type:'text',text:'Spaces for living well.',label:'Hero heading',x:80,y:160,width:580,height:180,fontSize:72,fontFamily:'Georgia',fill:'#29252c'});Canvas.renderAll();Canvas.selectElement(t.id);return t.id;});
    if (process.env.WEBWORKS_SCROLL_POSITION_ONLY) {
      const bars = await page.evaluate(() => {
        const fixed = State.addElement({ type: 'rect', x: 0, y: 20, width: 1440, height: 40, fill: '#332244' });
        const sticky = State.addElement({ type: 'rect', x: 0, y: 200, width: 1440, height: 40, fill: '#996699' });
        State.addElement({ type: 'rect', x: 0, y: 1900, width: 1440, height: 60 });
        Canvas.renderAll();
        Canvas.selectElement(fixed.id);
        return { fixed: fixed.id, sticky: sticky.id };
      });
      const control = page.locator('#scroll-position-select');
      await control.evaluate(select => { select.closest('details')?.setAttribute('open', ''); });
      await control.selectOption('fixed');
      await page.evaluate(id => Canvas.selectElement(id), bars.sticky);
      await control.selectOption('sticky');
      const opened = page.waitForEvent('popup');
      await page.evaluate(() => CanvasPreview.openInTab());
      const tab = await opened;
      await tab.setViewportSize({ width: 1200, height: 700 });
      const tops = () => tab.evaluate(() => Object.fromEntries(
        [...document.querySelectorAll('[data-more-scroll-position]')].map(el =>
          [el.dataset.moreScrollPosition, el.getBoundingClientRect().top])
      ));
      await tab.waitForFunction(() => typeof window.__svRefit === 'function');
      const initial = await tops();
      assert.ok(initial.fixed > 0 && initial.sticky > initial.fixed);
      await tab.evaluate(() => scrollTo(0, 500));
      await tab.waitForFunction(() => Math.abs(document.querySelector('[data-more-scroll-position="sticky"]').getBoundingClientRect().top) < 2);
      assert.ok(Math.abs((await tops()).fixed - initial.fixed) < 2);
      await tab.close();
      assert.deepEqual(errors, []);
      console.log('Webworks scroll positioning: inspector settings, fixed viewport offset and sticky threshold passed');
      return;
    }
    if (process.env.WEBWORKS_BOTTOM_DRAG_ONLY) {
      const frameId = await page.evaluate(() => {
        const frame = State.addElement({ type: 'frame', x: 8, y: 850, width: 1432, height: 168 });
        Canvas.renderAll();
        Canvas.selectElement(frame.id);
        return frame.id;
      });
      const surface = page.locator('#canvas-surface');
      await page.waitForFunction(() => parseFloat(document.getElementById('canvas-surface').style.height) === 1018);
      const layer = surface.locator('.canvas-element[data-element-id="' + frameId + '"]');
      await layer.scrollIntoViewIfNeeded();
      const box = await layer.boundingBox();
      const viewport = await page.locator('#canvas-viewport').boundingBox();
      const readY = () => page.evaluate(id => State.getElement(id).y, frameId);
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2, viewport.y + viewport.height - 12, { steps: 6 });
      const moved = await readY();
      await page.waitForFunction(({ id, moved }) => State.getElement(id).y > moved + 30, { id: frameId, moved });
      await page.mouse.up();
      const finalY = await readY();
      await page.waitForFunction(y => Math.abs(parseFloat(document.getElementById('canvas-surface').style.height) - (y + 168)) < 1, finalY);
      assert.ok(finalY > 850);
      assert.deepEqual(errors, []);
      console.log('Webworks: the artboard fits the lowest frame and scrolls as it is dragged downward');
      return;
    }
    if (process.env.WEBWORKS_OPEN_TAB_ONLY) {
      const pages = await page.evaluate(() => {
        const canvas = State.getActivePageId();
        const portfolio = State.addPage('Portfolio');
        State.switchPage(portfolio.id);
        State.set('rawPageHtml', '<!doctype html><html><body><h1>Portfolio fixture</h1></body></html>');
        State._flushActivePage();
        State.switchPage(canvas);
        Canvas.renderAll();
        return { canvas, portfolio: portfolio.id };
      });
      const preview = async () => {
        const opened = page.waitForEvent('popup');
        await page.locator('#btn-preview-chevron').click();
        await page.locator('#preview-drop-browser').click();
        const tab = await opened;
        await tab.waitForLoadState();
        return tab;
      };
      let tab = await preview();
      assert.match(await tab.locator('body').innerText(), /Spaces for living well/);
      assert.doesNotMatch(await tab.locator('body').innerText(), /Portfolio fixture/);
      await tab.close();

      await page.evaluate(id => { State.switchPage(id); Canvas.renderAll(); }, pages.portfolio);
      tab = await preview();
      await tab.getByRole('heading', { name: 'Portfolio fixture' }).waitFor();
      await tab.close();

      await page.evaluate(() => { const blank = State.addPage('Empty'); State.switchPage(blank.id); Canvas.renderAll(); });
      tab = await preview();
      assert.equal(await tab.locator('body').innerText(), '');
      await tab.close();
      assert.deepEqual(errors, []);
      console.log('Browser preview follows the active canvas, live HTML, and blank page');
      return;
    }
    if(process.env.WEBWORKS_PRESET_DRAG_ONLY){await require('./test-preset-drag-browser')(page,errors);return;}
    if(process.env.WEBWORKS_PROJECT_COMPONENTS_ONLY){await require('./test-project-components-browser')(page,errors);return;}
    if(process.env.WEBWORKS_DIRECT_COMPONENT_EDITING_ONLY){await require('./test-direct-component-editing-browser')(page,errors);return;}
    if(process.env.WEBWORKS_MAIN_COMPONENT_EDITING_ONLY){await require('./test-main-component-editing-browser')(page,errors);return;}
    if(process.env.WEBWORKS_INTERACTIVE_COMPONENTS_ONLY){await require('./test-interactive-components-browser')(page,errors);return;}
    if(process.env.WEBWORKS_PROTOTYPE_NAVIGATION_ONLY){await require('./test-prototype-navigation-browser')(page,errors);return;}
    if(process.env.WEBWORKS_EDITING_LIFECYCLE_ONLY){await require('./test-editing-lifecycle-browser')(page,errors);return;}
    if(process.env.WEBWORKS_RESPONSIVE_LAYOUT_ONLY){await require('./test-responsive-layout-browser')(page,errors);return;}
    if(process.env.WEBWORKS_COMPONENT_PRESETS_ONLY){await require('./test-component-presets-browser')(page,errors);return;}
    if(process.env.WEBWORKS_EDITING_STABILITY_ONLY){await require('./test-editing-stability-browser')(page,errors);return;}
    if (process.env.WEBWORKS_SITE_CONTENT_ONLY) {await require('./test-site-content-browser')(page,errors);return;}
    if (process.env.WEBWORKS_SITE_PAGES_ONLY) {await require('./test-site-pages-browser')(page,errors,{formSubmissions});return;}
    if (process.env.WEBWORKS_NATIVE_INTERACTIONS_ONLY) {await require('./test-native-template-interactions-browser')(page,errors,{formSubmissions,setStatus:status=>formStatus=status});return;}
    if (process.env.WEBWORKS_NATIVE_LIBRARY_ONLY) { await require('./test-native-library-browser')(page, errors); return; }
    if (process.env.WEBWORKS_STYLE_PANEL_ONLY) {
      await page.locator('[data-inspector-group=style]').click();
      assert(await page.locator('#prop-section-typography').isVisible());
      assert.equal(await page.locator('#prop-section-fill').isVisible(),false);
      const rect=await page.evaluate(()=>{const el=State.addElement({type:'rect',x:20,y:20,width:100,height:60});Canvas.selectElement(el.id);return el.id;});
      assert.equal(await page.locator('#prop-section-typography').isVisible(),false);
      assert(await page.locator('#prop-section-fill').isVisible());
      for(const name of ['motion','border','shadow'])assert.equal(await page.locator('#prop-section-'+name+' .prop-section-body').isVisible(),false);
      const toggle=page.locator('#prop-section-motion [aria-controls="prop-section-motion-body"]');
      await toggle.focus();await page.keyboard.press('Enter');
      assert(await page.locator('#motion-preset-panel').isVisible());
      await page.evaluate(id=>{State.updateElement(id,{text:'Button'});Canvas.selectElement(id);},rect);
      assert(await page.locator('#prop-section-typography').isVisible());
      assert(await page.locator('#motion-preset-panel').isVisible());
      assert.deepEqual(errors,[]);console.log('Style inspector: contextual fill/type, collapsed secondary controls, keyboard expansion and retained open sections passed');return;
    }
    if (process.env.WEBWORKS_MOTION_PANEL_ONLY) {
      await page.evaluate(id => {const panel=document.createElement('div');panel.id='motion-panel-test';document.body.prepend(panel);MotionPresets.renderPanel(panel,id);},id);
      const panel=page.locator('#motion-panel-test');
      assert.equal(await panel.locator('[data-motion-category]').count(),3);
      assert.equal(await panel.locator('.motion-preset-btn').count(),0);
      await panel.locator('[data-motion-category="entrance"]').selectOption('fade-in');
      await panel.locator('[data-motion-category="hover"]').selectOption('hover-lift');
      assert.equal(await panel.locator('[data-motion-category="entrance"]').inputValue(),'fade-in');
      assert.equal(await panel.locator('.motion-advanced').getAttribute('open'),null);
      await panel.locator('[data-motion-category="entrance"]').selectOption('');
      assert.equal(await panel.locator('[data-motion-category="hover"]').inputValue(),'hover-lift');
      await panel.locator('.motion-advanced summary').click();
      await panel.locator('#motion-add-track').waitFor({state:'visible'});
      assert.deepEqual(errors,[]);console.log('Motion panel: compact category selectors, independent presets, clearing and expandable keyframe controls passed');return;
    }
    if (process.env.WEBWORKS_CANVAS_PREVIEW_ONLY) {
      await page.setViewportSize({ width: 2400, height: 1600 });
      const fixture = await page.evaluate(() => {
        State.clearCanvasSilent();
        State.set("frameWidth", 1440);
        State.set("frameHeight", 900);
        State.addElement({
          type: "rect",
          label: "Header",
          x: 0,
          y: 0,
          width: 1440,
          height: 72,
          fill: "#dcc3c3",
        });
        State.addElement({
          type: "rect",
          label: "Sign in",
          text: "Sign in",
          x: 1260,
          y: 12,
          width: 140,
          height: 46,
          fill: "#e6b3b3",
          textColor: "#ffffff",
          fontSize: 14,
          fontFamily: "Arial",
          textAlign: "center",
          borderRadius: 8,
        });
        State.addElement({
          type: "text",
          label: "Page copy",
          text: "Canvas copy",
          x: 40,
          y: 260,
          width: 400,
          height: 80,
          fontSize: 24,
          fontFamily: "Arial",
          textColor: "#111827",
          preserveTextColor: true,
        });
        State.addElement({
          type: "form-button",
          label: "Continue",
          x: 1140,
          y: 100,
          width: 260,
          height: 50,
          fill: "#173e30",
          color: "#ffffff",
          fontSize: 16,
          fontFamily: "Arial",
          cornerRadius: 8,
        });
        State.addElement({
          type: "rect",
          label: "Crossing right edge",
          x: 1420,
          y: 200,
          width: 80,
          height: 40,
          fill: "#227755",
        });
        State.addElement({
          type: "rect",
          label: "Crossing top left",
          x: -12,
          y: -8,
          width: 20,
          height: 20,
          fill: "#7788aa",
        });
        State.setSelectedIds([]);
        Canvas.renderAll();
        Canvas.setZoom(100);
        return State.getLayerOrder();
      });
      await page.locator("#canvas-zoom-shell").scrollIntoViewIfNeeded();
      await page.evaluate(() => {
        Canvas.suspendViewportCulling(5000);
        CanvasOverlay.render();
      });
      // A button's own ink must survive moving over differently coloured layers.
      const buttonId = await page.evaluate(() => Object.values(State.peekElements()).find(el => el.label === 'Sign in').id);
      for (const y of [300,12,250,12]) {
        await page.evaluate(({id,y}) => {State.updateElementSilent(id,{y});Canvas.renderAll();CanvasOverlay.render();}, {id:buttonId,y});
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        assert.equal(await page.evaluate(id => State.getElement(id).textColor, buttonId),'#ffffff','moving a button must preserve authored white text');
      }
      const canvasLayout = await page.evaluate((ids) => {
        const surface = document.querySelector("#canvas-surface").getBoundingClientRect();
        const zoom = Canvas.getZoom() / 100;
        return ids.map((id) => {
          const node = document.querySelector('[data-element-id="' + id + '"]');
          const bounds = node.getBoundingClientRect();
          const button = node.querySelector("button");
          const css = button && getComputedStyle(button);
          return {
            id,
            x: (bounds.x - surface.x) / zoom,
            y: (bounds.y - surface.y) / zoom,
            width: bounds.width / zoom,
            height: bounds.height / zoom,
            button: button
              ? {
                  text: button.textContent,
                  background: css.backgroundColor,
                  color: css.color,
                  fontSize: css.fontSize,
                  borderRadius: css.borderRadius,
                }
              : null,
          };
        });
      }, fixture);
      const surface = await page.locator("#canvas-surface").boundingBox();
      const canvasImage = await page.screenshot({
        clip: { x: surface.x, y: surface.y, width: 1440, height: 900 },
      });
      const popupPromise = page.waitForEvent("popup");
      await page.evaluate(() => CanvasPreview.openInTab());
      const preview = await popupPromise;
      await preview.waitForLoadState("load");
      for (const width of [1440, 1920]) {
        await preview.setViewportSize({ width, height: 1000 });
        await preview.evaluate(
          () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        );
        for (const expected of canvasLayout) {
          const actual = await preview.locator('[data-more-id="' + expected.id + '"]').boundingBox();
          const scale = width / 1440;
          for (const property of ["x", "y", "width", "height"])
            assert(
              Math.abs(actual[property] / scale - expected[property]) < 1,
              "canvas/preview " + property + " differs for " + expected.id,
            );
          if (expected.button) {
            const actualButton = await preview
              .locator('[data-more-id="' + expected.id + '"] button')
              .evaluate((button) => {
                const css = getComputedStyle(button);
                return {
                  text: button.textContent,
                  background: css.backgroundColor,
                  color: css.color,
                  fontSize: css.fontSize,
                  borderRadius: css.borderRadius,
                };
              });
            assert.deepEqual(actualButton, expected.button, "canvas and preview button appearance");
          }
        }
      }
      await preview.setViewportSize({ width: 1440, height: 900 });
      await preview.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      const previewImage = await preview.screenshot();
      // Sample real canvas-rendered fills as well as geometry. Antialiased text
      // is deliberately not compared byte-for-byte between Canvas2D and DOM.
      async function samplePixels(buffer) {
        return page.evaluate(
          async (source) => {
            const image = new Image();
            image.src = source;
            await image.decode();
            const canvas = document.createElement("canvas");
            canvas.width = image.width;
            canvas.height = image.height;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(image, 0, 0);
            return [
              [30, 30],
              [1000, 30],
              [1280, 22],
              [50, 80],
              [1430, 220],
            ].map(([x, y]) => Array.from(ctx.getImageData(x, y, 1, 1).data));
          },
          "data:image/png;base64," + buffer.toString("base64"),
        );
      }
      assert.deepEqual(
        await samplePixels(previewImage),
        await samplePixels(canvasImage),
        "real canvas and preview fill colours",
      );
      async function labelInkBounds(buffer, plain = false) {
        return page.evaluate(
          async ({ source, plain }) => {
            const image = new Image();
            image.src = source;
            await image.decode();
            const canvas = document.createElement("canvas");
            canvas.width = image.width;
            canvas.height = image.height;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(image, 0, 0);
            const [ox, oy, width, height] = plain ? [40, 260, 400, 80] : [1260, 12, 140, 46];
            const pixels = ctx.getImageData(ox, oy, width, height).data;
            let left = width,
              top = height,
              right = -1,
              bottom = -1;
            for (let y = 0; y < height; y++)
              for (let x = 0; x < width; x++) {
                const offset = (y * width + x) * 4;
                if (
                  plain
                    ? pixels[offset] < 60 && pixels[offset + 1] < 60 && pixels[offset + 2] < 60
                    : pixels[offset] > 245 && pixels[offset + 1] > 245 && pixels[offset + 2] > 245
                ) {
                  left = Math.min(left, x);
                  top = Math.min(top, y);
                  right = Math.max(right, x);
                  bottom = Math.max(bottom, y);
                }
              }
            return { left, top, right, bottom };
          },
          { source: "data:image/png;base64," + buffer.toString("base64"), plain },
        );
      }
      for (const plain of [false, true]) {
        const previewInk = await labelInkBounds(previewImage, plain),
          canvasInk = await labelInkBounds(canvasImage, plain);
        assert(previewInk.right > previewInk.left, "button label remains visible");
        for (const edge of ["left", "top", "right", "bottom"])
          assert(
            Math.abs(previewInk[edge] - canvasInk[edge]) <= 2,
            "canvas/preview label alignment " +
              edge +
              " " +
              JSON.stringify({ previewInk, canvasInk }),
          );
      }
      await preview.close();
      assert.deepEqual(errors, []);
      console.log(
        "Canvas/preview parity: actual canvas coordinates, full-width header, off-artboard layers, fills, form button copy/colours/type, and real browser-tab preview at 1440/1920 passed",
      );
      return;
    }
    if (process.env.WEBWORKS_REACT_EXPORT_ONLY) {
      const output=await page.evaluate(async()=>{
        State.clearCanvasSilent();
        const first=State.getActivePageId();
        State.addElement({type:'text',label:'Headline',text:'Clean React export',x:40,y:40,width:400,height:80,fontSize:36,fontFamily:'Arial',textColor:'#173e30'});
        State.addElement({type:'group',label:'Feature card',x:40,y:160,width:400,height:200,fill:'#e7eee8',children:[{id:'nested-group',type:'group',label:'Nested',x:20,y:20,width:300,height:100,children:[{id:'nested-copy',type:'text',label:'Nested copy',text:'Nested content preserved',x:0,y:0,width:260,height:40,fontSize:20}]}]});
        State.addElement({type:'image',label:'Color block',src:'data:image/svg+xml;base64,'+btoa('<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="red"/></svg>'),x:500,y:50,width:100,height:100});
        State.addElement({type:'arrow',label:'Arrow',x:500,y:200,width:120,height:20,fill:'#173e30'});
        State.addElement({type:'svg',label:'Vector',x:500,y:300,width:40,height:40,svgContent:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="blue"/></svg>'});
        const next=State.addPage('Second page');State.switchPage(next.id);
        State.addElement({type:'text',label:'Second heading',text:'Second page works',x:40,y:40,width:400,height:80,fontSize:36,fontFamily:'Arial'});
        const blank=State.addPage('Empty page');
        State.getPages().find(page=>page.id===blank.id).slug='page_1';
        State.switchPage(first);
        const link=State.addElement({type:'rect',label:'Next page',text:'Next page',x:40,y:400,width:180,height:60,fill:'#173e30',textColor:'#ffffff'});
        State.addProtoLink({sourceId:link.id,action:'navigate',targetPageId:next.id,trigger:'click'});
        for (const patch of [{type:'form-input'},{type:'video'},{type:'rect',textSpans:[{text:'Styled',props:{italic:true}}]},{type:'rect',textSpans:[],motion:{tracks:[{id:'test'}]}}]) {
          State.updateElementSilent(link.id,{type:'rect',textSpans:[],motion:null,...patch});
          let refused=false;try { CodeGen.generatePage('react',{strict:true}); } catch(error) { refused=!!error.userMessage; }
          if(!refused) throw Error('Unsupported React features must refuse export explicitly.');
        }
        State.updateElementSilent(link.id,{type:'rect',textSpans:[],motion:null});
        const reference=CodeGen.generatePage('html');
        const blob=await ExportZip.buildZipBlob('react',{scope:'full',flatRoot:true});
        const supplement=await ExportZip.buildZipBlob('html',{scope:'full',flatRoot:true,includeReact:true});
        return {zip:Array.from(new Uint8Array(await blob.arrayBuffer())),supplement:Array.from(new Uint8Array(await supplement.arrayBuffer())),html:reference};
      });
      fs.writeFileSync(process.env.WEBWORKS_REACT_ZIP_PATH,Buffer.from(output.zip));
      fs.writeFileSync(process.env.WEBWORKS_REACT_ZIP_PATH+'.html',output.html);
      fs.writeFileSync(process.env.WEBWORKS_REACT_ZIP_PATH+'.supplement.zip',Buffer.from(output.supplement));
      assert.deepEqual(errors,[]);console.log('React ZIP fixture exported from the actual editor');return;
    }
    if (process.env.WEBWORKS_CLEAN_EXPORT_ONLY) {
      const output = await page.evaluate(async () => {
        State.addElement({type:'rect',label:'Feature card',x:80,y:380,width:480,height:140,fill:'#e7eee8',borderRadius:20});
        State.addElement({type:'text',label:'Feature copy',text:'Design once. Export cleanly.',x:100,y:400,width:400,height:70,fontSize:26,fontFamily:'Arial',fill:'#173e30',responsive:{mobile:{fontSize:22,width:260}}});
        const validation=State.addElement({type:'form-validation',label:'Validation',text:'Check your details',validationVisible:false,x:80,y:600,width:300,height:50});
        const show=State.addElement({type:'rect',label:'Show validation',text:'Show validation',x:80,y:530,width:180,height:50});
        const hide=State.addElement({type:'rect',label:'Hide validation',text:'Hide validation',x:300,y:530,width:180,height:50});
        State.addProtoLink({sourceId:show.id,action:'show_validation',validationTargetId:validation.id,trigger:'click'});
        State.addProtoLink({sourceId:hide.id,action:'hide_validation',validationTargetId:validation.id,trigger:'click'});
        const html = CodeGen.generatePage('html');
        const zip = await ExportZip.buildZipBlob('html',{scope:'current',flatRoot:true});
        return {html,zip:Array.from(new Uint8Array(await zip.arrayBuffer()))};
      });
      const zip = new (require('adm-zip'))(Buffer.from(output.zip));
      for (const entry of zip.getEntries().filter(entry=>entry.entryName.endsWith('.html'))) {
        const html=zip.readAsText(entry);assert(!/<style\b|\sstyle\s*=|\son[a-z]+\s*=/i.test(html));
        for(const script of html.matchAll(/<script\b([^>]*)>/gi))assert(/\bsrc=/.test(script[1]));
      }
      await context.route(origin+'/reference.html',route=>route.fulfill({contentType:'text/html',body:output.html}));
      await context.route(origin+'/exported/**',route=>{
        const name=new URL(route.request().url()).pathname.slice('/exported/'.length),entry=zip.getEntry(name);
        return entry?route.fulfill({body:zip.readFile(entry),contentType:name.endsWith('.css')?'text/css':name.endsWith('.js')?'application/javascript':'text/html'}):route.fulfill({status:404,body:''});
      });
      const preview=await context.newPage();
      for(const width of [390,768,1440,1920]) {
        await preview.setViewportSize({width,height:1000});
        await preview.goto(origin+'/reference.html');await preview.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        const original=await preview.screenshot();
        await preview.goto(origin+'/exported/index.html');await preview.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        assert.equal(await preview.locator('[style]').count(),0,'runtime must not add inline styles');
        const artboard = await preview.locator('.more-freehand').boundingBox();
        assert(Math.abs(artboard.x) < 1 && Math.abs(artboard.y) < 1, 'page starts at the viewport origin');
        assert(Math.abs(artboard.width - width) < 1, 'artboard fills the viewport even above desktop width');
        assert(original.equals(await preview.screenshot()),'canvas compiler/export pixel mismatch at '+width);
        assert.equal(await preview.getByText('Check your details',{exact:true}).isVisible(),false);
        await preview.getByText('Show validation',{exact:true}).click();assert.equal(await preview.getByText('Check your details',{exact:true}).isVisible(),true);
        await preview.getByText('Hide validation',{exact:true}).click();assert.equal(await preview.getByText('Check your details',{exact:true}).isVisible(),false);
        assert.equal(await preview.locator('[style]').count(),0);
      }
      await preview.close();assert.deepEqual(errors,[]);
      console.log('Canvas export: real editor/compiler ZIP has separate HTML/CSS/JS and exact reference pixels at mobile/tablet/desktop');return;
    }
    if (process.env.WEBWORKS_ASSISTANT_JSON_ONLY) {
      await page.locator('.wa-header-trigger').click();
      await require('./test-webworks-assistant-json-browser')({page,errors,setReply:reply=>{assistantActionReply=reply;},setReview:reply=>{assistantReviewReply=reply;}});
      return;
    }
    if (process.env.WEBWORKS_ASSISTANT_ASSETS_ONLY) {
      await page.locator('.wa-header-trigger').click();
      await require('./test-webworks-assistant-assets-browser')({page,errors,setReply:reply=>{assistantActionReply=reply;},setReview:reply=>{assistantReviewReply=reply;},reviewRequests:assistantReviewRequests});
      return;
    }
    if (process.env.WEBWORKS_ASSISTANT_CHECK_ONLY) {
      await page.locator('.wa-header-trigger').click();
      await require('./test-webworks-assistant-check-browser')({page,errors,setReply:reply=>{assistantActionReply=reply;},setReview:reply=>{assistantReviewReply=reply;},reviewRequests:assistantReviewRequests,messageRequests:assistantRequests});
      return;
    }
    if (process.env.WEBWORKS_ASSISTANT_SCOPE_ONLY) {
      await page.locator('.wa-header-trigger').click();
      await require('./test-webworks-assistant-scope-browser')({page,errors,setReply:reply=>{assistantActionReply=reply;}});
      return;
    }
    if (process.env.WEBWORKS_ASSISTANT_ACTIONS_ONLY) {
      await require('./test-webworks-assistant-actions-browser')({page,errors,setReply:reply=>{assistantActionReply=reply;}});
      await require('./test-webworks-assistant-scope-browser')({page,errors,setReply:reply=>{assistantActionReply=reply;}});
      return;
    }
    if (process.env.WEBWORKS_ASSISTANT_ONLY) {
      const panel=page.locator('#webworks-assistant');
      await page.locator('.wa-header-trigger').click();await panel.waitFor();
      assert.equal(await page.locator('#panel-right').isVisible(),false);
      const canvas=await page.locator('#canvas-wrapper').boundingBox(),dock=await panel.boundingBox();
      assert.ok(canvas.x+canvas.width<=dock.x+1,'assistant is docked beside the canvas');
      assert.ok(dock.width>=360&&dock.width<=460);
      await page.evaluate(()=>State.selectElement(null));
      await page.waitForFunction(()=>document.querySelector('#webworks-assistant [data-connection]')?.textContent==='Configured');
      const visualFixture=await page.evaluate(()=>{
        const rect=State.addElement({type:'rect',label:'Visual context fixture',x:1200,y:750,width:180,height:100,fill:'#e02020'});
        Canvas.renderAll();
        return {id:rect.id,before:JSON.stringify(State.peekElements()),zoom:State.get('zoom')};
      });
      await page.screenshot({path:'/workspace/work/webworks-ai-desktop.png'});
      const prompt=panel.locator('#wa-prompt'),send=panel.locator('[data-send]');
      async function message(text){await prompt.fill(text);await send.click();await page.waitForFunction(()=>!document.querySelector('#wa-prompt').disabled);}
      await message('hi');assert.equal(assistantRequests.length,1);assert.match(await panel.textContent(),/What would you like to make/);
      assert.equal(assistantRequests[0].visual.status,'available','the request must include a real canvas image');
      assert.equal(require('../src/lib/webworksAssistantVisual').normalize(assistantRequests[0].visual).images.length,1,'server validation accepts the actual browser JPEG');
      assert(assistantRequests[0].visual.images[0].data.length>100);
      assert.equal(assistantRequests[0].context.scene.totalLayers,2);
      const pixel=await page.evaluate(async image=>{
        const img=new Image();img.src='data:'+image.mimeType+';base64,'+image.data;await img.decode();
        const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
        const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
        return Array.from(ctx.getImageData(Math.round(1250*image.width/image.bounds.width),Math.round(800*image.height/image.bounds.height),1,1).data);
      },assistantRequests[0].visual.images[0]);
      assert(pixel[0]>160&&pixel[1]<90&&pixel[2]<90,'the supplied image must contain the canvas paint at the correct coordinates');
      assert.equal(await page.evaluate(()=>JSON.stringify(State.peekElements())),visualFixture.before,'capture cannot modify the scene');
      assert.equal(await page.evaluate(()=>State.get('zoom')),visualFixture.zoom,'capture cannot change zoom');
      await page.evaluate(id=>{State.deleteElement(id);Canvas.renderAll();},visualFixture.id);
      await page.evaluate(id=>State.selectElement(id),id);
      await panel.locator('#wa-scope-select').selectOption('selection');
      const original=await page.evaluate(()=>JSON.stringify(State.peekElements()));
      await message('Make this heading stronger');
      assert.equal(assistantRequests.at(-1).context.selection[0].id,id);
      assert.equal(assistantRequests.at(-1).visual.images.length,2,'include a detailed view of the selection');
      await panel.locator('.wa-proposal').waitFor();
      assert.equal(await page.evaluate(()=>JSON.stringify(State.peekElements())),original,'preview preserves live canvas');
      assert.equal(await page.locator('.wa-preview').count(),1);
      await page.screenshot({path:'/workspace/work/webworks-ai-preview.png'});
      await panel.getByRole('button',{name:'Apply changes',exact:true}).click();
      assert.equal(await page.evaluate(id=>State.getElement(id).text,id),'A thoughtful new direction.');
      await page.locator('#btn-undo').click();
      assert.equal(await page.evaluate(()=>JSON.stringify(State.peekElements())),original,'one Undo restores the entire proposal');
      await message('Try another heading');
      await panel.getByRole('button',{name:'Discard',exact:true}).click();
      assert.equal(await page.evaluate(()=>JSON.stringify(State.peekElements())),original);
      await panel.locator('#wa-task').selectOption('review');await message('Review this section');
      assert.equal(assistantRequests.at(-1).context.scope.task,'review');
      assert.equal(await page.evaluate(()=>JSON.stringify(State.peekElements())),original);
      await panel.locator('#wa-task').selectOption('edit');await message('Try a new heading');
      await page.evaluate(id=>{State.updateElement(id,{text:'My manual edit'});Canvas.renderAll();},id);
      assert.ok(await panel.getByRole('button',{name:'Apply changes',exact:true}).isDisabled(),'stale preview cannot overwrite manual edits');
      await panel.getByRole('button',{name:'Discard',exact:true}).click();
      const beforeCreation=await page.evaluate(()=>JSON.stringify(State.peekElements()));
      await panel.locator('#wa-task').selectOption('create');await panel.locator('#wa-scope-select').selectOption('page');
      await message('Create an editable section');
      assert.equal(assistantRequests.at(-1).context.scope.replace,false);
      assert.equal(await page.evaluate(()=>JSON.stringify(State.peekElements())),beforeCreation);
      await panel.getByRole('button',{name:'Apply changes',exact:true}).click();
      assert.equal(await page.evaluate(()=>State.get('frameHeight')),1400);
      assert.ok(await page.evaluate(()=>CodeGen.generatePage('html').includes('An intentional new section')),'created native content exports');
      await page.locator('#btn-undo').click();assert.equal(await page.evaluate(()=>JSON.stringify(State.peekElements())),beforeCreation);
      await panel.locator('#wa-task').selectOption('edit');
      const deletionFixture=await page.evaluate(heroId=>{
        const label=State.addElement({type:'text',label:'Unused top label',text:'[REMOVE]',x:400,y:20,width:70,height:30});
        const frame=State.addElement({type:'frame',label:'Navigation fixture',x:0,y:0,width:1440,height:80,fill:'#ffdd00',children:[{id:'ai-delete-nested',type:'text',label:'Unused navigation label',text:'[REMOVE]',x:500,y:20,width:70,height:30},{id:'ai-delete-keep',type:'text',label:'Account link',text:'Accounts',x:600,y:20,width:90,height:30}]});
        const originalLinks=State.getProtoLinks();
        State.setProtoLinks([...originalLinks,{id:'delete-source',sourceId:label.id,targetFrameId:frame.id},{id:'delete-target',sourceId:heroId,scrollTargetId:'ai-delete-nested'},{id:'delete-keep-link',sourceId:heroId,targetFrameId:frame.id}]);
        State.setSelectedIds([label.id]);Canvas.renderAll();
        return {labelId:label.id,frameId:frame.id,originalLinks};
      },id);
      await panel.locator('#wa-scope-select').selectOption('page');
      async function deletionState(){return page.evaluate(()=>JSON.stringify({elements:State.peekElements(),order:State.getLayerOrder(),links:State.getProtoLinks(),selection:State.getSelectedIds(),height:State.get('frameHeight')}));}
      const beforeDelete=await deletionState();
      await message('Remove unused navigation labels');
      assert.equal(await deletionState(),beforeDelete,'deletion preview preserves all live state');
      assert.match(await panel.locator('.wa-proposal-note').last().textContent(),/removes 2 layers/);
      assert(!await page.locator('.wa-preview-page').textContent().then(text=>text.includes('[REMOVE]')),'the proposed view must remove labels rather than print deletion markers');
      await panel.getByRole('button',{name:'Discard',exact:true}).click();
      assert.equal(await deletionState(),beforeDelete,'discard cancels node deletion');
      await message('Remove unused navigation labels');
      await panel.getByRole('button',{name:'Apply changes',exact:true}).click();
      assert.equal(await page.evaluate(id=>!!State.getElement(id),deletionFixture.labelId),false);
      assert.deepEqual(await page.evaluate(id=>State.getElement(id).children.map(child=>child.id),deletionFixture.frameId),['ai-delete-keep']);
      assert.deepEqual(await page.evaluate(()=>State.getProtoLinks().map(link=>link.id)),[...deletionFixture.originalLinks.map(link=>link.id),'delete-keep-link']);
      assert.deepEqual(await page.evaluate(()=>State.getSelectedIds()),[],'clear deleted selections');
      assert.equal(await page.evaluate(()=>CodeGen.generatePage('html').includes('[REMOVE]')),false,'deleted labels must disappear from exported HTML');
      const afterDelete=await deletionState();
      await page.locator('#btn-undo').click();assert.equal(await deletionState(),beforeDelete,'one Undo restores nodes, links, order and selection');
      await page.evaluate(()=>State.redo());assert.equal(await deletionState(),afterDelete,'Redo reapplies the whole deletion');
      await page.locator('#btn-undo').click();
      await page.evaluate(fixture=>{State.deleteElement(fixture.labelId);State.deleteElement(fixture.frameId);State.setProtoLinks(fixture.originalLinks);State.selectElement(null);Canvas.renderAll();},deletionFixture);
      await message('fail');assert.match(await panel.textContent(),/not connected/);
      await panel.getByRole('button',{name:'Edit and try again'}).last().click();assert.equal(await prompt.inputValue(),'fail');
      await prompt.fill('slow');await send.click();await panel.locator('[data-stop]').click();
      await page.waitForFunction(()=>!document.querySelector('#wa-prompt').disabled);
      assert.match(await panel.textContent(),/Request stopped/);
      await page.reload();await page.waitForFunction(()=>typeof WebworksAssistant!=='undefined');
      await page.locator('.wa-header-trigger').click();assert.match(await panel.textContent(),/Make this heading stronger/,'conversation survives reload');
      for(const width of [1100,800,390]){
        await page.setViewportSize({width,height:900});
        const fits=await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1);assert.ok(fits,'panel fits at '+width);
        if(width<=800)assert.equal(await page.locator('#canvas-wrapper').isVisible(),false);
        else assert.equal(await page.locator('#canvas-wrapper').isVisible(),true);
      }
      await page.screenshot({path:'/workspace/work/webworks-ai-mobile.png'});
      await page.evaluate(()=>{const el=State.addElement({type:'text',text:'Mobile test',label:'Mobile heading',x:40,y:40,width:400,height:100});State.selectElement(el.id);Canvas.renderAll();});
      await panel.locator('#wa-task').selectOption('edit');await panel.locator('#wa-scope-select').selectOption('selection');
      await message('Refine the selected heading');
      assert(assistantRequests.at(-1).history.some(row=>row.content==='Request stopped. Your design is unchanged.'),'follow-ups retain the outcome of stopped requests');
      await page.locator('.wa-preview').waitFor();assert.equal(await panel.isVisible(),false,'phone preview has its own canvas view');
      await page.getByRole('button',{name:'Back to chat',exact:true}).click();assert.equal(await panel.isVisible(),true);
      await panel.getByRole('button',{name:'Discard',exact:true}).click();
      await panel.getByRole('button',{name:'Close AI panel'}).click();assert.equal(await panel.isVisible(),false);
      await page.setViewportSize({width:1440,height:1000});assert.equal(await page.locator('#canvas-wrapper').isVisible(),true);
      assert.deepEqual(errors,[]);
      console.log('Webworks AI browser: real canvas pixels, selection context, model conversation, immutable preview, apply/undo, discard, review, stale guards, honest errors, stop, persistence and responsive layouts passed');return;
    }
    if (process.env.WEBWORKS_RELIABILITY_ONLY) {
      const fixture = await page.evaluate(function createPageFixture() {
        const original = State.getActivePageId();
        const target = State.addElement({type:'rect',label:'Target',x:200,y:100,width:100,height:100});
        State.addProtoLink({sourceId:State.getLayerOrder()[0],action:'scroll',scrollTargetId:target.id});
        const copy = State.duplicatePage(original);
        State.switchPage(copy.id); Canvas.renderAll();
        return {original,copy:copy.id,first:copy.layerOrder[0],target:copy.layerOrder[1]};
      });
      assert.equal(await page.evaluate(() => State.undo()), false);
      assert.equal(await page.evaluate(id => State.getProtoLinksFrom(id)[0].scrollTargetId, fixture.first), fixture.target);
      await page.evaluate(id => { window.deletion = Pages.deletePage(id); }, fixture.original);
      const dialog = page.getByRole('alertdialog');
      await dialog.waitFor();
      await dialog.getByRole('button', {name:'Cancel',exact:true}).click();
      assert.equal(await page.evaluate(id => State.getPages().some(p=>p.id===id),fixture.original),true);
      await page.evaluate(id => { window.deletion = Pages.deletePage(id); }, fixture.original);
      await dialog.waitFor();
      await dialog.locator('.more-dialog-btn-primary').click();
      await page.evaluate(() => window.deletion);
      assert.equal(await page.evaluate(id => State.getPages().some(p=>p.id===id),fixture.original),false);
      assert.equal(await page.evaluate(() => State.undo()),true);
      assert.equal(await page.evaluate(id => State.getPages().some(p=>p.id===id),fixture.original),true);
      assert.equal(await page.evaluate(() => State.redo()),true);
      await page.evaluate(id => window.postMessage({type:'lcr:navigate-page',pageId:id},'*'),fixture.original);
      await page.waitForTimeout(100);
      assert.equal(await page.evaluate(() => State.getActivePageId()),fixture.copy);
      const output = await page.evaluate(function exportQuotedCopy() {
        State.clearCanvasSilent();
        State.addElement({type:'text',label:'Quoted heading',text:'First line\nSecond "quoted" line <>{value}',x:0,y:0,width:300,height:100});
        return CodeGen.generatePage('react');
      });
      require('@babel/parser').parse(output,{sourceType:'module',plugins:['typescript','jsx']});
      assert.equal(output.includes('aria-label={alt'),false);
      assert.deepEqual(errors,[]);
      console.log('Browser reliability: page-copy links/fresh history, deletion confirmation/cancellation/undo/redo, foreign preview messages and real TSX exports passed');
      return;
    }
    if(process.env.WEBWORKS_APPEARANCE_ONLY){
      const setup=await page.evaluate(/** Give a headline and leaf label tablet-only copy and appearance overrides. */ id=>{CanvasFeatures.setAutoFit(false);State.updateElementSilent(id,{text:'Base & clear',fontFamily:'Arial',fontSize:20,fontWeight:400,textColor:'#111827',opacity:100,textWrap:false,width:300,height:140,responsive:{tablet:{text:'Tablet <script>window.bad=1</script>',fontWeight:700,fontSize:24,textColor:'#123456',opacity:35,textWrap:true}}});const label=State.addElement({type:'rect',label:'Offer label',text:'Buy & save',x:80,y:360,width:240,height:80,fontSize:18,fontWeight:600,textColor:'#222222',fill:'#eeeeee'});State.updateElementSilent(label.id,{responsive:{tablet:{text:'Tablet offer',fontSize:15,fontWeight:400,textColor:'#225566',opacity:55,fill:'#ffcc00'}}});Canvas.renderAll();return {label:label.id,html:CodeGen.generatePage('html'),single:CodeGen.getRaw('html',id)};},id);
      const staticContext=await browser.newContext({javaScriptEnabled:false}),preview=await staticContext.newPage();await preview.setContent(setup.html);
      /** Inspect visible copy and the typography actually used by a text/label span. */
      async function appearance(layerId){return preview.locator('[data-more-id="'+layerId+'"]').evaluate(/** Read only the active CSS-switched variant and its effective styling. */ node=>{const active=[...node.querySelectorAll(':scope > [data-more-device-copy]')].find(/** Exclude hidden device variants. */ child=>getComputedStyle(child).display!=='none'),styled=active?.firstElementChild||node,css=getComputedStyle(styled);return {text:node.innerText.trim(),weight:css.fontWeight,size:parseFloat(css.fontSize),color:css.color,opacity:parseFloat(getComputedStyle(node).opacity),fill:getComputedStyle(node).backgroundColor,scripts:node.querySelectorAll('script').length};});}
      for(const width of [1440,768,390]){await preview.setViewportSize({width,height:1000});const headline=await appearance(id),label=await appearance(setup.label);assert.equal(headline.text,width===768?'Tablet <script>window.bad=1</script>':'Base & clear');assert.equal(headline.weight,width===768?'700':'400');assert.equal(headline.size,width===768?24:20);assert.equal(headline.color,width===768?'rgb(18, 52, 86)':'rgb(17, 24, 39)');assert.equal(headline.opacity,width===768?.35:1);assert.equal(headline.scripts,0);assert.equal(label.text,width===768?'Tablet offer':'Buy & save');assert.equal(label.weight,width===768?'400':'600');assert.equal(label.size,width===768?15:18);assert.equal(label.opacity,width===768?.55:1);assert.equal(label.fill,width===768?'rgb(255, 204, 0)':'rgb(238, 238, 238)');}
      const mobile=await page.evaluate(/** Explicit empty copy and zero opacity must not be replaced by defaults. */ id=>{const el=State.getElement(id);State.updateElementSilent(id,{responsive:{...el.responsive,mobile:{text:'',opacity:0,fontWeight:300,textWrap:false}}});State.notifyElements();return {html:CodeGen.generatePage('html'),single:CodeGen.getRaw('html',id),raw:structuredClone(State.getElement(id))};},id);await preview.setViewportSize({width:390,height:844});await preview.setContent(mobile.html);const empty=await appearance(id);assert.equal(empty.text,'');assert.equal(empty.opacity,0);assert.equal(empty.weight,'300');assert.equal(mobile.raw.text,'Base & clear');assert.equal(mobile.raw.opacity,100);
      await preview.setContent(mobile.single);const single=await appearance(id);assert.equal(single.text,'');assert.equal(single.opacity,0);await preview.setViewportSize({width:768,height:1000});assert.equal((await appearance(id)).text,'Tablet <script>window.bad=1</script>');await staticContext.close();
      assert.deepEqual(errors,[]);console.log('Responsive appearance export: CSS-only copy variants, inherited mobile/base values, opacity/weight/size/color/fill, leaf labels, escaped copy, empty/zero overrides and standalone HTML passed');return;
    }
    if(process.env.WEBWORKS_ROTATE_ONLY){
      const setup=await page.evaluate(/** Use distinct desktop/tablet angles and an independent mobile size/center. */ id=>{CanvasFeatures.setAutoFit(false);State.updateElementSilent(id,{x:100,y:150,width:240,height:100,rotation:10,responsive:{tablet:{rotation:25},mobile:{x:40,y:100,width:120,height:80,rotation:0}}});CanvasFeatures.setActiveBreakpoint('mobile');Canvas.renderAll();Canvas.selectElement(id);State.markSaved();return {history:State.get('history').past.length};},id);
      /** Move the real rotation handle around the element's screen-space center. */
      async function rotate(degrees,shift=false){const element=await page.locator('.canvas-element[data-element-id="'+id+'"]').boundingBox(),handle=await page.locator('#sv-sel-chrome [data-handle="rotate"]').boundingBox();assert.ok(element&&handle);const cx=element.x+element.width/2,cy=element.y+element.height/2,sx=handle.x+handle.width/2,sy=handle.y+handle.height/2,vx=sx-cx,vy=sy-cy,r=degrees*Math.PI/180;if(shift)await page.keyboard.down('Shift');await page.mouse.move(sx,sy);await page.mouse.down();await page.mouse.move(cx+vx*Math.cos(r)-vy*Math.sin(r),cy+vx*Math.sin(r)+vy*Math.cos(r),{steps:8});await page.mouse.up();if(shift)await page.keyboard.up('Shift');}
      await page.locator('#sv-sel-chrome [data-handle="rotate"]').click();const untouched=await page.evaluate(/** Clicking the handle without rotation is not an edit. */ ()=>({history:State.get('history').past.length,dirty:State.get('isDirty')}));assert.equal(untouched.history,setup.history);assert.equal(untouched.dirty,false);
      await rotate(35);const changed=await page.evaluate(/** The gesture must keep other device angles and mobile placement intact. */ id=>({raw:structuredClone(State.getElement(id)),history:State.get('history').past.length}),id);assert.ok(Math.abs(changed.raw.responsive.mobile.rotation-35)<=1);assert.equal(changed.raw.rotation,10);assert.equal(changed.raw.responsive.tablet.rotation,25);assert.equal(changed.raw.responsive.mobile.x,40);assert.equal(changed.raw.responsive.mobile.y,100);assert.equal(changed.history,setup.history+1);
      await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Undo must restore the pre-gesture angle rather than the already-rotated value. */ id=>State.getElement(id).responsive.mobile.rotation,id),0);await page.keyboard.press('Control+Shift+Z');assert.equal(await page.evaluate(/** Redo restores the released device angle. */ id=>State.getElement(id).responsive.mobile.rotation,id),changed.raw.responsive.mobile.rotation);await page.locator('#btn-undo').click();await rotate(42,true);assert.equal(await page.evaluate(/** Shift snaps rotation to 15-degree increments. */ id=>State.getElement(id).responsive.mobile.rotation,id),45);
      const preview=await context.newPage();
      /** Verify the actual exported CSS transform at a requested viewport. */
      async function exportedAngle(html,width){await preview.setViewportSize({width,height:1000});await preview.setContent(html);return preview.locator('[data-more-id="'+id+'"]').evaluate(/** Read a rotation angle from the rendered transform matrix. */ node=>{const matrix=new DOMMatrixReadOnly(getComputedStyle(node).transform);return (Math.atan2(matrix.b,matrix.a)*180/Math.PI+360)%360;});}
      let html=await page.evaluate(/** Export explicit device angles. */ ()=>CodeGen.generatePage('html'));for(const [width,expected] of [[1440,10],[768,25],[390,45]])assert.ok(Math.abs(await exportedAngle(html,width)-expected)<.1);
      await page.evaluate(/** Removing the mobile override should inherit the desktop angle, not tablet CSS. */ id=>CanvasFeatures.resetResponsiveProperties([id],['rotation']),id);html=await page.evaluate(/** Export the inherited mobile angle. */ ()=>CodeGen.generatePage('html'));assert.ok(Math.abs(await exportedAngle(html,390)-10)<.1);
      await page.locator('#prop-section-layout [data-prop="rotation"]').fill('0');await page.locator('#prop-section-layout [data-prop="rotation"]').press('Tab');assert.equal(await page.evaluate(/** The rotation field must write only the active mobile value. */ id=>State.getElement(id).responsive.mobile.rotation,id),0);assert.equal(await page.evaluate(/** Desktop rotation remains unchanged after editing the field. */ id=>State.getElement(id).rotation,id),10);html=await page.evaluate(/** An explicit zero angle must override the nonzero base in export. */ ()=>CodeGen.generatePage('html'));assert.ok(Math.abs(await exportedAngle(html,390))<.1);await preview.close();
      const locked=await page.evaluate(/** Lock before dispatching an old handle event. */ id=>{State.updateElementSilent(id,{locked:true});Canvas.renderAll();Canvas.selectElement(id);return {history:State.get('history').past.length,rotation:State.getElement(id).responsive.mobile.rotation};},id);await page.locator('#sv-sel-chrome [data-handle="rotate"]').dispatchEvent('mousedown',{button:0,clientX:10,clientY:10});await page.mouse.move(60,60);await page.mouse.up();assert.equal(await page.evaluate(/** Locked layers reject pointer rotation. */ id=>State.getElement(id).responsive.mobile.rotation,id),locked.rotation);assert.equal(await page.evaluate(/** Locked attempts do not add history. */ ()=>State.get('history').past.length),locked.history);
      assert.deepEqual(errors,[]);console.log('Responsive rotation: pointer offset/center, independent angles, click no-ops, atomic undo/redo, Shift snapping, numeric field, locked handles and exported inheritance/zero angles passed');return;
    }
    if(process.env.WEBWORKS_DRAG_ONLY){
      const setup=await page.evaluate(/** Create a mobile multi-selection whose source positions differ substantially. */ ()=>{State.set('elements',{});State.set('layerOrder',[]);CanvasFeatures.setAutoFit(false);State.set('snapEnabled',false);State.set('tool','select');const a=State.addElement({type:'rect',x:100,y:100,width:200,height:80}),b=State.addElement({type:'rect',x:500,y:240,width:150,height:100}),locked=State.addElement({type:'rect',x:900,y:60,width:60,height:50,locked:true});State.updateElementSilent(a.id,{responsive:{tablet:{x:80,y:90,width:150,height:70},mobile:{x:30,y:60,width:80,height:50}}});State.updateElementSilent(b.id,{responsive:{mobile:{x:170,y:60,width:70,height:50}}});State.updateElementSilent(locked.id,{responsive:{mobile:{x:280,y:60,width:60,height:50}}});CanvasFeatures.setActiveBreakpoint('mobile');Canvas.renderAll();State.setSelectedIds([a.id,b.id,locked.id]);State.markSaved();return {ids:[a.id,b.id,locked.id],history:State.get('history').past.length,tablet:structuredClone(State.getElement(a.id).responsive.tablet)};});
      /** Drag a real hit target using current-zoom screen coordinates. */
      async function drag(id,dx,dy){const node=page.locator('.canvas-element[data-element-id="'+id+'"]');await node.scrollIntoViewIfNeeded();const box=await node.boundingBox(),zoom=await page.evaluate(/** Convert design movement to screen units. */ ()=>Canvas.getZoom()/100);await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+dx*zoom,box.y+box.height/2+dy*zoom,{steps:5});const guides=await page.locator('.snap-guide').count();await page.mouse.up();return guides;}
      await page.locator('.canvas-element[data-element-id="'+setup.ids[0]+'"]').click();const click=await page.evaluate(/** Selecting without movement is not a document edit. */ ()=>({history:State.get('history').past.length,dirty:State.get('isDirty')}));assert.equal(click.history,setup.history);assert.equal(click.dirty,false);
      await drag(setup.ids[0],20,10);const moved=await page.evaluate(/** Read released source and target geometry. */ ids=>({layers:ids.map(/** Capture immutable state for comparison. */ id=>structuredClone(State.getElement(id))),history:State.get('history').past.length}),setup.ids);assert.ok(Math.abs(moved.layers[0].responsive.mobile.x-50)<1);assert.ok(Math.abs(moved.layers[0].responsive.mobile.y-70)<1);assert.ok(Math.abs(moved.layers[1].responsive.mobile.x-moved.layers[0].responsive.mobile.x-140)<.001);assert.equal(moved.layers[1].responsive.mobile.y,moved.layers[0].responsive.mobile.y);assert.equal(moved.layers[2].responsive.mobile.x,280);assert.equal(moved.layers[0].x,100);assert.equal(moved.layers[1].x,500);assert.deepEqual(moved.layers[0].responsive.tablet,setup.tablet);assert.equal(moved.history,setup.history+1);
      await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** One undo restores all moved mobile layers. */ id=>State.getElement(id).responsive.mobile.x,setup.ids[0]),30);assert.deepEqual(await page.evaluate(/** Keep multi-selection through the drag history. */ ()=>State.getSelectedIds()),setup.ids);await page.keyboard.press('Control+Shift+Z');assert.equal(await page.evaluate(/** Redo retains the released device position. */ id=>State.getElement(id).responsive.mobile.x,setup.ids[0]),moved.layers[0].responsive.mobile.x);
      await drag(setup.ids[0],500,0);const edge=await page.evaluate(/** The entire selection must stop together at the mobile boundary. */ ids=>ids.map(/** Read released device geometry. */ id=>State.getElement(id).responsive.mobile),setup.ids);assert.ok(Math.abs(edge[1].x+70-390)<.001);assert.ok(Math.abs(edge[1].x-edge[0].x-140)<.001);assert.equal(edge[2].x,280);
      const beforeBlocked=await page.evaluate(/** Record a clean boundary state. */ ()=>{State.markSaved();return State.get('history').past.length;});await drag(setup.ids[0],20,0);assert.equal(await page.evaluate(/** A boundary-blocked drag adds no undo step. */ ()=>State.get('history').past.length),beforeBlocked);assert.equal(await page.evaluate(/** A blocked drag does not dirty the document. */ ()=>State.get('isDirty')),false);
      await page.evaluate(/** Set a snap target that exists only at the mobile location. */ ids=>{State.set('snapEnabled',true);for(const [index,x] of [[0,40],[1,200]]){const el=State.getElement(ids[index]);State.updateElementSilent(el.id,{responsive:{...el.responsive,mobile:{...el.responsive.mobile,x,y:200}}});}State.notifyElements();Canvas.renderAll();Canvas.selectElement(ids[0]);},setup.ids);const guides=await drag(setup.ids[0],79,0);assert.ok(guides>0,'guides must use the mobile neighbor rather than its desktop coordinates');assert.equal(await page.evaluate(/** Mobile snap edges use the current layer width. */ id=>State.getElement(id).responsive.mobile.x,setup.ids[0]),120);assert.equal(await page.locator('.snap-guide').count(),0);
      assert.deepEqual(errors,[]);console.log('Responsive pointer drag: click/boundary no-ops, retained release positions, isolated devices, selection spacing, locks, one-step undo/redo and mobile snapping passed');return;
    }
    if(process.env.WEBWORKS_RESIZE_ONLY){
      const setup=await page.evaluate(/** Give the same layer three different device sizes and aspect ratios. */ id=>{CanvasFeatures.setAutoFit(false);State.set('snapEnabled',false);State.updateElementSilent(id,{x:100,y:150,width:240,height:80,responsive:{tablet:{x:50,y:70,width:180,height:90},mobile:{x:40,y:80,width:120,height:120}}});CanvasFeatures.setActiveBreakpoint('mobile');Canvas.renderAll();Canvas.setZoom(100);Canvas.selectElement(id);State.markSaved();return {history:State.get('history').past.length,raw:structuredClone(State.getElement(id))};},id);
      /** Drag a real selection handle using design-unit deltas at the current zoom. */
      async function resize(handle,dx,dy,shift=false){const scale=await page.evaluate(/** Convert design units to the current screen zoom. */ ()=>Canvas.getZoom()/100);const box=await page.locator('#sv-sel-chrome [data-handle="'+handle+'"]').boundingBox();assert.ok(box);if(shift)await page.keyboard.down('Shift');await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+dx*scale,box.y+box.height/2+dy*scale,{steps:5});await page.mouse.up();if(shift)await page.keyboard.up('Shift');}
      await page.locator('#sv-sel-chrome [data-handle="e"]').click();const noClick=await page.evaluate(/** A click without movement should not change geometry or history. */ id=>({history:State.get('history').past.length,raw:structuredClone(State.getElement(id)),dirty:State.get('isDirty')}),id);assert.equal(noClick.history,setup.history);assert.deepEqual(noClick.raw.responsive.mobile,setup.raw.responsive.mobile);assert.equal(noClick.dirty,false);
      await resize('e',40,0);const resized=await page.evaluate(/** Release must retain the effective device width rather than the desktop width. */ id=>({raw:structuredClone(State.getElement(id)),resolved:CanvasFeatures.resolveElement(State.getElement(id)),history:State.get('history').past.length}),id);assert.ok(Math.abs(resized.resolved.width-160)<1);assert.equal(resized.resolved.height,120);assert.equal(resized.raw.width,240);assert.equal(resized.raw.height,80);assert.deepEqual(resized.raw.responsive.tablet,setup.raw.responsive.tablet);assert.equal(resized.history,setup.history+1);
      await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** One undo restores the device size before the gesture. */ id=>State.getElement(id).responsive.mobile.width,id),120);await page.keyboard.press('Control+Shift+Z');assert.equal(await page.evaluate(/** Redo restores the released device width. */ id=>State.getElement(id).responsive.mobile.width,id),resized.resolved.width);await page.locator('#btn-undo').click();await resize('se',30,10,true);
      const aspect=await page.evaluate(/** Shift must keep the mobile square, not the desktop's 3:1 aspect ratio. */ id=>CanvasFeatures.resolveElement(State.getElement(id)),id);assert.ok(Math.abs(aspect.width-150)<1);assert.ok(Math.abs(aspect.height-aspect.width)<1);
      const grid=await page.evaluate(/** Create a fixed grid container whose mobile children should reflow during resize. */ ()=>{const parent=State.addElement({type:'frame',x:20,y:300,width:300,height:200});State.updateElementSilent(parent.id,{autoLayout:{enabled:true,direction:'grid',columns:2,gap:10,padding:{top:10,left:10,right:10,bottom:10}},children:[0,1].map(/** Create two fill cells. */ index=>({id:'resize-cell-'+index,type:'rect',x:0,y:0,width:100,height:60,alSizing:'fill'})),responsive:{mobile:{width:200,height:200}}});AutoLayout.syncLayout(parent.id);State.notifyElements();Canvas.renderAll();Canvas.selectElement(parent.id);return parent.id;});await resize('e',40,0);
      const gridState=await page.evaluate(/** Device resize must preserve base dimensions and refresh derived child positions. */ id=>({raw:structuredClone(State.getElement(id)),resolved:CanvasFeatures.resolveElement(State.getElement(id)),html:CodeGen.generatePage('html')}),grid);assert.equal(gridState.raw.width,300);assert.ok(Math.abs(gridState.resolved.width-240)<1);assert.ok(Math.abs(gridState.resolved.children[0].width-105)<1);
      const preview=await context.newPage();await preview.setViewportSize({width:390,height:844});await preview.setContent(gridState.html);const exported=await preview.locator('[data-more-id="'+grid+'"]').evaluate(/** Exported grid size must match the released canvas geometry. */ node=>({width:parseFloat(getComputedStyle(node).width),child:parseFloat(getComputedStyle(node.children[0]).width)}));assert.ok(Math.abs(exported.width-gridState.resolved.width)<1);assert.ok(Math.abs(exported.child-gridState.resolved.children[0].width)<1);await preview.close();
      const lockedBefore=await page.evaluate(/** Lock the selected grid before simulating a stale handle event. */ id=>{State.updateElementSilent(id,{locked:true});Canvas.renderAll();Canvas.selectElement(id);return {history:State.get('history').past.length,data:JSON.stringify(State.getElement(id))};},grid);await page.locator('#sv-sel-chrome [data-handle="e"]').dispatchEvent('mousedown',{button:0,clientX:10,clientY:10});await page.mouse.move(50,50);await page.mouse.up();assert.equal(await page.evaluate(/** Locked handle events must not resize the layer. */ id=>JSON.stringify(State.getElement(id)),grid),lockedBefore.data);assert.equal(await page.evaluate(/** Locked resize attempts must not add history. */ ()=>State.get('history').past.length),lockedBefore.history);
      assert.deepEqual(errors,[]);console.log('Responsive resize handles: click no-ops, release geometry, independent devices, aspect lock, atomic undo/redo, grid reflow/export and locked handle protection passed');return;
    }
    if(process.env.WEBWORKS_NUDGE_ONLY){
      const setup=await page.evaluate(/** Use different desktop/mobile coordinates with one locked selected layer. */ ()=>{
        State.set('elements',{});State.set('layerOrder',[]);CanvasFeatures.setAutoFit(false);
        const a=State.addElement({type:'rect',x:100,y:100,width:200,height:80}),b=State.addElement({type:'rect',x:300,y:200,width:100,height:100}),locked=State.addElement({type:'rect',x:500,y:100,width:80,height:80,locked:true});
        State.updateElementSilent(a.id,{responsive:{mobile:{x:20,y:40,width:60,height:40}}});State.updateElementSilent(b.id,{responsive:{mobile:{x:100,y:60,width:80,height:40}}});State.updateElementSilent(locked.id,{responsive:{mobile:{x:220,y:60,width:80,height:40}}});CanvasFeatures.setActiveBreakpoint('mobile');Canvas.renderAll();State.setSelectedIds([a.id,b.id,locked.id]);Settings.set('nudgeSmall',1);Settings.set('nudgeLarge',10);return {ids:[a.id,b.id,locked.id],history:State.get('history').past.length};
      });
      await page.keyboard.press('ArrowRight');let moved=await page.evaluate(/** Read device and source coordinates after a keyboard nudge. */ ids=>({layers:ids.map(/** Inspect raw base values and mobile overrides. */ id=>structuredClone(State.getElement(id))),history:State.get('history').past.length}),setup.ids);assert.equal(moved.layers[0].responsive.mobile.x,21);assert.equal(moved.layers[1].responsive.mobile.x,101);assert.equal(moved.layers[2].responsive.mobile.x,220);assert.equal(moved.layers[0].x,100);assert.equal(moved.layers[1].x,300);assert.equal(moved.history,setup.history+1);
      await page.keyboard.press('Shift+ArrowDown');assert.deepEqual(await page.evaluate(/** Shift should use the configured large step without moving locked layers. */ ids=>ids.map(/** Read the effective vertical overrides. */ id=>State.getElement(id).responsive.mobile.y),setup.ids),[50,70,60]);await page.locator('#btn-undo').click();assert.deepEqual(await page.evaluate(/** Undo should reverse the whole selection's movement at once. */ ids=>ids.map(/** Read restored mobile y. */ id=>State.getElement(id).responsive.mobile.y),setup.ids),[40,60,60]);assert.deepEqual(await page.evaluate(/** Undo preserves the original selection, including the locked member. */ ()=>State.getSelectedIds()),setup.ids);await page.keyboard.press('Control+Shift+Z');
      await page.evaluate(/** Put the second layer three pixels from the device edge. */ id=>{const el=State.getElement(id);State.updateElementSilent(id,{responsive:{...el.responsive,mobile:{...el.responsive.mobile,x:307}}});State.notifyElements();},setup.ids[1]);await page.keyboard.press('Shift+ArrowRight');const edge=await page.evaluate(/** Both editable layers should receive the same limited translation. */ ids=>ids.map(/** Read effective x values. */ id=>State.getElement(id).responsive.mobile.x),setup.ids);assert.deepEqual(edge,[24,310,220]);
      const blocked=await page.evaluate(/** A boundary-blocked request should add neither history nor dirty state. */ ()=>{State.markSaved();const before=State.get('history').past.length;return {changed:Canvas.nudgeSelection(1,0),before,after:State.get('history').past.length,dirty:State.get('isDirty')};});assert.equal(blocked.changed,false);assert.equal(blocked.after,blocked.before);assert.equal(blocked.dirty,false);
      const repeats=await page.evaluate(/** Rapid repeated nudges use one batch history key for the full selection. */ ()=>{const before=State.get('history').past.length;Canvas.nudgeSelection(-1,0,true);Canvas.nudgeSelection(-1,0,true);Canvas.nudgeSelection(-1,0,true);return {before,after:State.get('history').past.length};});assert.equal(repeats.after,repeats.before+1);await page.locator('#btn-undo').click();assert.deepEqual(await page.evaluate(/** One undo reverses the entire repeat burst for all editable layers. */ ids=>ids.map(/** Read x after burst undo. */ id=>State.getElement(id).responsive.mobile.x),setup.ids),edge);
      await page.locator('#ww-project-options > summary').click();const beforeMenu=await page.evaluate(/** Opening menus should retain geometry. */ ()=>JSON.stringify(State.peekElements()));await page.keyboard.press('ArrowRight');assert.equal(await page.evaluate(/** Menu arrow keys must not move canvas layers. */ ()=>JSON.stringify(State.peekElements())),beforeMenu);await page.keyboard.press('Escape');
      const locked=await page.evaluate(/** A locked-only nudge should remain a no-op. */ id=>{Canvas.selectElement(id);const before=State.get('history').past.length;return {changed:Canvas.nudgeSelection(1,0),before,after:State.get('history').past.length};},setup.ids[2]);assert.equal(locked.changed,false);assert.equal(locked.after,locked.before);
      await page.evaluate(/** Focus an editable layer's property field for the final shortcut guard. */ id=>Canvas.selectElement(id),setup.ids[0]);await page.locator('#prop-section-layout [data-prop="x"]').focus();const beforeInput=await page.evaluate(/** Preserve current geometry while typing in a field. */ ()=>JSON.stringify(State.peekElements()));await page.keyboard.press('ArrowRight');assert.equal(await page.evaluate(/** Text-field cursor movement should not nudge canvas layers. */ ()=>JSON.stringify(State.peekElements())),beforeInput);
      assert.deepEqual(errors,[]);console.log('Keyboard nudging: device coordinates, configured steps, locked layers, shared boundary translation, atomic/coalesced undo, selection retention and menu/input guards passed');return;
    }
    if(process.env.WEBWORKS_HISTORY_ONLY){
      const ids=await page.evaluate(/** Create a realistic multi-selection for precision and structural history actions. */ ()=>{State.set('elements',{});State.set('layerOrder',[]);const ids=[0,1,2].map(/** Place three independent layers. */ index=>State.addElement({type:'rect',x:100+index*140,y:80+index*30,width:80,height:60}).id);Canvas.renderAll();State.setSelectedIds(ids);return ids;});
      await page.locator('#ww-project-options > summary').click();await page.keyboard.press('Escape');assert.deepEqual(await page.evaluate(/** Closing a menu must preserve the current multi-selection. */ ()=>State.getSelectedIds()),ids);await page.keyboard.press('Escape');assert.deepEqual(await page.evaluate(/** Escape without an open menu still deselects normally. */ ()=>State.getSelectedIds()),[]);await page.evaluate(/** Restore the selection for the subsequent history actions. */ ids=>State.setSelectedIds(ids),ids);
      await page.evaluate(/** Apply one multi-layer alignment edit. */ ()=>Canvas.align('top'));await page.locator('#btn-undo').click();assert.deepEqual(await page.evaluate(/** Read the full selection after toolbar undo. */ ()=>State.getSelectedIds()),ids);assert.equal(await page.evaluate(/** The primary layer should be retained. */ ()=>State.get('selectedElementId')),ids.at(-1));
      await page.keyboard.press('Control+Shift+Z');assert.deepEqual(await page.evaluate(/** Keyboard redo must not collapse the multi-selection. */ ()=>State.getSelectedIds()),ids);
      await page.keyboard.press('Shift+A');const groupId=await page.evaluate(/** Read the newly created stack selection. */ ()=>State.get('selectedElementId'));assert.equal(await page.evaluate(/** A stack command selects its resulting container. */ ()=>State.getSelectedIds().length),1);assert.ok(!ids.includes(groupId));
      await page.keyboard.press('Control+z');assert.deepEqual(await page.evaluate(/** Undoing a stack should reselect the original layers. */ ()=>State.getSelectedIds()),ids);await page.keyboard.press('Control+Shift+Z');assert.deepEqual(await page.evaluate(/** Redo should select the restored stack container. */ ()=>State.getSelectedIds()),[groupId]);
      await page.keyboard.press('Delete');assert.equal(await page.evaluate(/** Delete removes the selected resulting container. */ id=>!!State.getElement(id),groupId),false);await page.locator('#btn-undo').click();assert.deepEqual(await page.evaluate(/** Undo deletion reselects the restored container. */ ()=>State.getSelectedIds()),[groupId]);await page.keyboard.press('Control+Shift+Z');assert.deepEqual(await page.evaluate(/** Redo deletion cannot retain missing layer IDs. */ ()=>State.getSelectedIds()),[]);
      assert.deepEqual(errors,[]);console.log('Browser history selection: toolbar and keyboard alignment undo/redo, original multi-selection after stacking, resulting container after redo and deletion restoration passed');return;
    }
    if(process.env.WEBWORKS_ALIGNMENT_ONLY){
      const setup=await page.evaluate(/** Build desktop layers whose mobile boxes have different sizes and positions. */ ()=>{
        State.set('elements',{});State.set('layerOrder',[]);CanvasFeatures.setAutoFit(false);
        const a=State.addElement({type:'rect',x:100,y:100,width:200,height:80}),b=State.addElement({type:'rect',x:500,y:200,width:100,height:120,rotation:90}),c=State.addElement({type:'rect',x:700,y:300,width:180,height:100}),locked=State.addElement({type:'rect',x:1000,y:100,width:100,height:100,locked:true});
        const overrides=[{x:20,y:60,width:60,height:40},{x:110,y:80,width:40,height:60},{x:280,y:100,width:80,height:80}];[a,b,c].forEach(/** Assign independent mobile geometry before entering the device. */ (el,index)=>State.updateElementSilent(el.id,{responsive:{mobile:overrides[index]}}));
        CanvasFeatures.setActiveBreakpoint('mobile');Canvas.renderAll();Canvas.selectElement(a.id);return {ids:[a.id,b.id,c.id],locked:locked.id,original:structuredClone(State.peekElements()),history:State.get('history').past.length};
      });
      await page.locator('#ww-project-options > summary').click();await page.locator('#ww-alignment summary').click();await page.locator('[data-ww-align="center-h"]').click();
      const centered=await page.evaluate(/** Single-layer centering must use its 60px mobile width, not the 200px desktop base. */ id=>({raw:structuredClone(State.getElement(id)),resolved:CanvasFeatures.resolveElement(State.getElement(id)),history:State.get('history').past.length}),setup.ids[0]);assert.equal(centered.resolved.x,165);assert.equal(centered.raw.x,100);assert.equal(centered.raw.responsive.mobile.y,60);assert.equal(centered.history,setup.history+1);
      await page.keyboard.press('Escape');await page.locator('#btn-undo').click();await page.evaluate(/** Select all editable layers plus one locked layer. */ setup=>State.setSelectedIds([...setup.ids,setup.locked]),setup);await page.locator('#ww-project-options > summary').click();await page.locator('#ww-alignment summary').evaluate(/** Keep the nested text action list open without toggling a remembered open state. */ node=>node.parentElement.open=true);await page.locator('#ww-align-reference').selectOption('artboard');await page.locator('[data-ww-align="left"]').click();
      const aligned=await page.evaluate(/** Compare effective rotated visual left edges and retained source coordinates. */ setup=>setup.ids.map(/** Read both device and base data. */ id=>{const raw=State.getElement(id),el=CanvasFeatures.resolveElement(raw),r=(el.rotation||0)*Math.PI/180,visual=Math.abs(el.width*Math.cos(r))+Math.abs(el.height*Math.sin(r));return {left:el.x+el.width/2-visual/2,baseX:raw.x,y:el.y};}),setup);assert.ok(aligned.every(/** Each mobile visual edge should touch the artboard. */ el=>Math.abs(el.left)<1));assert.deepEqual(aligned.map(/** Source desktop positions must remain untouched. */ el=>el.baseX),[100,500,700]);assert.deepEqual(aligned.map(/** Horizontal alignment must not pin or change vertical coordinates. */ el=>el.y),[60,80,100]);assert.equal(await page.evaluate(/** The locked layer must be untouched. */ id=>State.getElement(id).x,setup.locked),1000);
      const noOp=await page.evaluate(/** Already-aligned layers should not add an undo entry or dirty state. */ ()=>{State.markSaved();const before=State.get('history').past.length;return {changed:Canvas.align('left','artboard'),before,after:State.get('history').past.length,dirty:State.get('isDirty')};});assert.equal(noOp.changed,false);assert.equal(noOp.after,noOp.before);assert.equal(noOp.dirty,false);
      await page.keyboard.press('Escape');await page.locator('#btn-undo').click();await page.evaluate(/** Restore a mobile selection for distribution. */ setup=>State.setSelectedIds(setup.ids),setup);await page.locator('#ww-project-options > summary').click();await page.locator('#ww-alignment').evaluate(/** Reopen its preserved action column. */ node=>node.open=true);await page.locator('[data-ww-distribute="h"]').click();
      const gaps=await page.evaluate(/** Distribution must use mobile rotated widths and leave desktop positions alone. */ setup=>{const items=setup.ids.map(/** Compute visual edges from the effective device layer. */ id=>{const raw=State.getElement(id),el=CanvasFeatures.resolveElement(raw),r=(el.rotation||0)*Math.PI/180,w=Math.abs(el.width*Math.cos(r))+Math.abs(el.height*Math.sin(r));return {left:el.x+el.width/2-w/2,right:el.x+el.width/2+w/2,baseX:raw.x};}).sort(/** Sort the actual visual bounds. */ (a,b)=>a.left-b.left);return {gaps:[items[1].left-items[0].right,items[2].left-items[1].right],base:items.map(/** Read source x after device-only distribution. */ item=>item.baseX)};},setup);assert.ok(Math.abs(gaps.gaps[0]-gaps.gaps[1])<1.5);assert.deepEqual(gaps.base,[100,500,700]);
      await page.keyboard.press('Escape');await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** A single undo restores the intermediate layer's previous mobile x. */ id=>State.getElement(id).responsive.mobile.x,setup.ids[1]),110);await page.keyboard.press('Control+Shift+Z');assert.equal(await page.evaluate(/** Redo reapplies mobile distribution. */ id=>State.getElement(id).responsive.mobile.x,setup.ids[1]),160);
      assert.deepEqual(await page.evaluate(/** History must preserve the selection for repeated precision work. */ ()=>State.getSelectedIds()),setup.ids);
      await page.locator('#ww-project-options > summary').click();await page.locator('#ww-alignment').evaluate(/** Open the explicit selection-reference commands. */ node=>node.open=true);await page.locator('#ww-align-reference').selectOption('selection');await page.locator('[data-ww-align="right"]').click();
      const rightEdges=await page.evaluate(/** Selection-relative right alignment must use the mobile selection extent. */ ids=>ids.map(/** Calculate the resolved rotated right edge. */ id=>{const el=CanvasFeatures.resolveElement(State.getElement(id)),r=(el.rotation||0)*Math.PI/180,w=Math.abs(el.width*Math.cos(r))+Math.abs(el.height*Math.sin(r));return el.x+el.width/2+w/2;}),setup.ids);assert.ok(rightEdges.every(/** Preserve the original mobile selection's right boundary. */ right=>Math.abs(right-360)<1));
      assert.deepEqual(errors,[]);console.log('Responsive alignment: borderless action list, artboard reference, effective mobile sizing/rotation, preserved desktop and y values, locks, no-op history and distribution undo/redo passed');return;
    }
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
      await page.locator('#ww-responsive-options summary').click();
      const result=page.locator('[data-overflow-id="'+id+'"][data-overflow-breakpoint="mobile"]');await result.click();assert.equal(await page.evaluate(/** Navigation activates the affected device. */ ()=>State.get('activeBreakpointId')),'mobile');assert.equal(await page.evaluate(/** Navigation selects the offending layer. */ ()=>State.get('selectedElementId')),id);
      await page.locator('#ww-responsive-options summary').click();await result.waitFor();await page.evaluate(/** Fix the width on mobile while the review is open. */ id=>State.updateElement(id,{width:300}),id);await result.click();assert.match(await page.locator('#ww-overflow-status').textContent(),/result changed/);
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
      await page.locator('[data-inspector-group=interact]').click();const urlInput=page.locator('#interactions-list input[placeholder="https://example.com"]').last();await urlInput.fill('https://example.com/manual');await urlInput.press('Tab');assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get proto links from.find.url. */ id=>State.getProtoLinksFrom(id).find(/** Check link.trigger against click. */ link=>link.trigger==='click').url,setup.button),'https://example.com/manual');await page.locator('#btn-undo').click();assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get proto links from.find.url. */ id=>State.getProtoLinksFrom(id).find(/** Check link.trigger against click. */ link=>link.trigger==='click').url,setup.button),'https://example.com/path?a=1&b=2');assert.deepEqual(errors,[]);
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
