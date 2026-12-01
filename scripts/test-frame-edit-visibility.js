'use strict';
const assert=require('node:assert/strict');
module.exports=async function(page) {
  for(const bp of ['desktop','tablet','mobile']) {
    await page.evaluate(bp=>{
      if(State.getActiveGroupId())State.exitGroupEdit();
      CanvasFeatures.setActiveBreakpoint('desktop');State.clearCanvasSilent();CanvasFeatures.setAutoFit(true);
      State.set('elements',{
        page:{id:'page',type:'frame',x:0,y:0,width:1440,height:1200,fill:'#ffffff',children:[]},
        empty:{id:'empty',type:'frame',x:40,y:40,width:300,height:120,fill:'#1652f0',fillType:'linear',gradient:{angle:0,stops:[{color:'#1652f0',position:0},{color:'#14532d',position:100}]},children:[]},
        button:{id:'button',type:'rect',x:40,y:240,width:300,height:64,text:'Sign in',fontSize:24,textColor:'#ffffff',fill:'#1652f0',responsive:{mobile:{text:'Mobile sign in',fill:'#14532d'}}},
        nested:{id:'nested',type:'frame',x:400,y:40,width:600,height:400,fill:'#ddddee',children:[{id:'red',type:'rect',x:40,y:40,width:200,height:100,fill:'#cc1122'}]}
      });
      State.set('layerOrder',['page','empty','button','nested']);State.set('frameWidth',1440);State.set('frameHeight',1200);State.notifyElements();CanvasFeatures.setActiveBreakpoint(bp);Canvas.renderAll();
    },bp);
    const pixel=async id=>page.evaluate(id=>{
      const el=CanvasFeatures.resolveElement(State.getElement(id)),canvas=CanvasOverlay.capture({x:0,y:0,width:State.get('frameWidth'),height:4000},4000);
      return [...canvas.getContext('2d').getImageData(Math.round(el.x+8),Math.round(el.y+8),1,1).data];
    },id);
    const original=await page.evaluate(()=>JSON.stringify(State.peekElements()));
    const empty=page.locator('.canvas-element[data-element-id="empty"]'),color=await pixel('empty');
    await empty.click({force:true});assert.deepEqual(await pixel('empty'),color,'selection retains frame paint on '+bp);
    await empty.dblclick({force:true});
    assert.equal(await page.evaluate(()=>Canvas.isEditing()),false,'empty frames do not enter blank inline editing');
    assert.deepEqual(await pixel('empty'),color);assert.equal(await page.evaluate(()=>JSON.stringify(State.peekElements())),original);
    const button=page.locator('.canvas-element[data-element-id="button"]');
    await button.dblclick({force:true});
    const editor=button.locator('[contenteditable="true"]');await editor.waitFor();
    assert.equal(await editor.textContent(),bp==='mobile'?'Mobile sign in':'Sign in','inline editing starts with the visible device copy');
    assert(await button.evaluate(dom=>Number(getComputedStyle(dom).zIndex)>Number(getComputedStyle(document.getElementById('canvas-overlay')).zIndex)),'the editor appears above the canvas');
    const painted=await page.evaluate(()=>{
      CanvasOverlay.render();const el=CanvasFeatures.resolveElement(State.getElement('button')),dpr=window.devicePixelRatio || 1;
      return [...document.getElementById('canvas-overlay').getContext('2d').getImageData(Math.round((el.x+8)*dpr),Math.round((el.y+8)*dpr),1,1).data];
    });
    assert.deepEqual(painted,bp==='mobile'?[20,83,45,255]:[22,82,240,255],'the live canvas retains the button fill while text is edited');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(()=>JSON.stringify(State.peekElements())),original,'cancelling inline editing preserves the scene');
    await button.dblclick({force:true});await editor.fill('Edited '+bp);await editor.press('Enter');
    assert.equal(await page.evaluate(()=>CanvasFeatures.resolveElement(State.getElement('button')).text),'Edited '+bp);
    await page.locator('#btn-undo').click();
    assert.equal(await page.evaluate(()=>CanvasFeatures.resolveElement(State.getElement('button')).text),bp==='mobile'?'Mobile sign in':'Sign in');
    await page.locator('#btn-redo').click();assert.equal(await page.evaluate(()=>CanvasFeatures.resolveElement(State.getElement('button')).text),'Edited '+bp);
    const nested=page.locator('.canvas-element[data-element-id="nested"]');
    const samples=await page.evaluate(()=>{
      const el=CanvasFeatures.resolveElement(State.getElement('nested')),child=el.children[0];
      const point={x:Math.round(el.x+child.x+child.width/2),y:Math.round(el.y+child.y+child.height/2)};
      const canvas=CanvasOverlay.capture({x:0,y:0,width:State.get('frameWidth'),height:4000},4000);
      return {point,color:[...canvas.getContext('2d').getImageData(point.x,point.y,1,1).data]};
    });
    await nested.dblclick({force:true});
    const during=await page.evaluate(point=>[...CanvasOverlay.capture({x:0,y:0,width:State.get('frameWidth'),height:4000},4000).getContext('2d').getImageData(point.x,point.y,1,1).data],samples.point);
    assert.deepEqual(during,samples.color,'frame contents remain painted during selection on '+bp);
    await page.keyboard.press('Escape');
  }
  console.log('Frame visibility: selecting empty/gradient frames, device inline copy and editor stacking, cancellation, and painted contents during frame editing passed');
};
