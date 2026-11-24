'use strict';
const assert=require('node:assert/strict');
module.exports=async(page,errors,hooks)=>{
  await page.evaluate(()=>{ApiBridge.attachFile('native-interaction-test','Template interaction test');window._more_API_BASE=location.origin;});
  const docs=require('../src/lib/nativeTemplateCatalog').templates();
  for(const template of docs){
    const doc=JSON.parse(template.code);await page.evaluate(doc=>NativeLibrary.apply(doc),doc);
    const form=await page.evaluate(()=>Object.values(State.get('elements')).find(n=>n.type==='form-container'));
    assert.equal(form.formDestination,'project');
    const html=await page.evaluate(()=>CodeGen.generatePage('html'));
    const exported=await page.context().newPage();
    try{
      for(const width of [1440,768,390]){
        await exported.setViewportSize({width,height:900});await exported.goto(new URL('/__native-export-test',page.url()).href,{waitUntil:'domcontentloaded'});await exported.setContent(html);
        const cta=exported.getByRole('link',{name:doc.pages[0].name==='Moss Studio'?'Start a project':doc.pages[0].name==='Form / Practice'?'Work with us':'Talk to our team',exact:true});
        await cta.click();
        assert.equal(await cta.getAttribute('href'),'#'+form.formName);
        await exported.waitForFunction(()=>[...document.querySelectorAll('button[type=submit]')].some(b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}));
        assert(await exported.getByRole('button',{name:'Send message',exact:true}).isVisible());
        const nav=exported.getByRole('link',{name:template.id==='native-orbit'?'Benefits':'Studio',exact:true});await nav.click();
        assert((await nav.getAttribute('href')).startsWith('#more-'));
        await exported.waitForFunction(href=>{const r=document.getElementById(href.slice(1)).getBoundingClientRect();return r.top>=-2&&r.top<innerHeight;},await nav.getAttribute('href'));
        const broken=await exported.evaluate(()=>[...document.querySelectorAll('a[href^="#"]')].filter(a=>!document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)))).map(a=>a.textContent));assert.deepEqual(broken,[]);
        const overflow=await exported.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);assert.equal(overflow,false);
      }
      await exported.getByRole('link',{name:'Contact',exact:true}).click();
      const send=exported.getByRole('button',{name:'Send message',exact:true});const before=hooks.formSubmissions.length;
      await send.click();assert.equal(hooks.formSubmissions.length,before,'Invalid forms do not send');
      await exported.getByRole('textbox',{name:'Your name',exact:false}).fill('Template tester');
      await exported.getByRole('textbox',{name:'Email address',exact:false}).fill('tester@example.test');
      await exported.getByRole('textbox',{name:'Your message',exact:false}).fill('A real native form test.');
      await send.click();await exported.locator('.more-form-status[data-state=success]').waitFor();
      const body=new URLSearchParams(hooks.formSubmissions.at(-1));assert.equal(body.get('email'),'tester@example.test');assert.equal(body.get('_more_form'),form.formName);
      hooks.setStatus(503);await send.click();await exported.locator('.more-form-status[data-state=error]').waitFor();assert.equal(await exported.getByRole('textbox',{name:'Your message',exact:false}).inputValue(),'A real native form test.');assert(await send.isEnabled());hooks.setStatus(200);
    }finally{hooks.setStatus(200);await exported.close();}
  }
  // Actual editor preview uses the same links and project submission endpoint.
  await page.bringToFront();
  await page.locator('#btn-preview').click();const preview=page.frameLocator('#lcr-iframe');
  const sandbox=await page.locator('#lcr-iframe').getAttribute('sandbox');assert(!sandbox.includes('allow-same-origin'));assert(sandbox.includes('allow-forms'));
  const beforeRelay=hooks.formSubmissions.length;
  await page.evaluate(()=>window.postMessage({type:'lcr:project-form',requestId:'untrusted',formName:'orbit-contact',body:'_more_form=orbit-contact'},'*'));
  const rejected=await preview.locator('form').evaluate(()=>window.moreProjectFormSubmit('missing-form','_more_form=missing-form'));assert.equal(rejected.ok,false);assert.equal(hooks.formSubmissions.length,beforeRelay);
  await preview.getByRole('link',{name:'Contact',exact:true}).click();
  await preview.getByRole('textbox',{name:'Your name',exact:false}).fill('Preview tester');
  await preview.getByRole('textbox',{name:'Email address',exact:false}).fill('preview@example.test');
  await preview.getByRole('textbox',{name:'Your message',exact:false}).fill('Preview submission.');
  await preview.getByRole('button',{name:'Send message',exact:true}).focus();
  await page.keyboard.press('Enter');
  await preview.locator('.more-form-status[data-state=success]').waitFor();
  assert.equal(hooks.formSubmissions.length,beforeRelay+1,'Preview sends exactly one request');
  assert.equal(await page.locator('#lcr-iframe').evaluate(frame=>frame.getAttribute('srcdoc').includes('moreProjectFormSubmit')),true);
  const opened=page.waitForEvent('popup');await page.locator('#lcr-open-tab').click();const popup=await opened;
  try{
    await popup.getByRole('link',{name:'Contact',exact:true}).waitFor();
    await popup.waitForLoadState('domcontentloaded');
    assert.equal(await popup.evaluate(()=>typeof window.moreProjectFormSubmit),'undefined','A standalone browser tab submits directly');
    await popup.getByRole('link',{name:'Contact',exact:true}).click();
    await popup.getByRole('textbox',{name:'Your name',exact:false}).fill('Browser tab tester');
    await popup.getByRole('textbox',{name:'Email address',exact:false}).fill('tab@example.test');
    await popup.getByRole('textbox',{name:'Your message',exact:false}).fill('Standalone preview submission.');
    await popup.getByRole('button',{name:'Send message',exact:true}).click();await popup.locator('.more-form-status[data-state=success]').waitFor();
  }finally{await popup.close();}
  await page.bringToFront();
  await page.locator('#lcr-close-btn').click();
  const owner=await page.evaluate(()=>Object.values(State.get('elements')).find(n=>n.type==='form-container').id);
  await page.evaluate(id=>Canvas.selectElement(id),owner);await page.locator('#form-view-responses').click();await page.locator('#more-form-responses').getByText('email: preview@example.test',{exact:false}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('Native interactions: three templates at three widths; links, project endpoints, validation, real payloads, errors, preview and response inbox passed');
};
