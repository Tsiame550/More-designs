'use strict';
const assert=require('node:assert/strict');
module.exports=async(page,errors)=>{
  const id=await page.evaluate(()=>{
    State.clearCanvasSilent();CanvasFeatures.setAutoFit(false);State.set('frameWidth',1440);State.set('frameHeight',1200);
    const children=Array.from({length:6},(_,i)=>({id:'course-'+i,type:'frame',label:'Course '+(i+1),x:0,y:0,width:280,height:180,fill:['#e9edff','#f1eee7','#e6f3ed'][i%3],borderRadius:12,alSizing:'fill',children:[{id:'label-'+i,type:'text',text:['Design foundations','Visual storytelling','Creative practice'][i%3],textColor:'#172033',fontSize:20,fontWeight:600,x:20,y:24,width:220,height:60}]}));
    const root=State.addElement({type:'frame',label:'Course grid',x:24,y:80,width:1200,height:480,children,fill:'#ffffff',autoLayout:{enabled:true,direction:'grid',columns:3,gap:24,padding:{top:24,right:24,bottom:24,left:24}},responsive:{tablet:{x:24,y:80,width:720,height:720},mobile:{x:24,y:80,width:342,height:1450}}});
    Canvas.renderAll();Canvas.selectElement(root.id);return root.id;
  });
  await page.locator('#al-column-mode').selectOption('auto');
  await page.locator('#al-min-column-width').fill('280');await page.locator('#al-min-column-width').dispatchEvent('change');
  await page.locator('#al-row-gap').fill('32');await page.locator('#al-row-gap').dispatchEvent('change');
  await page.locator('#al-column-gap').fill('24');await page.locator('#al-column-gap').dispatchEvent('change');
  assert.equal(await page.evaluate(id=>State.getElement(id).autoLayout.columnMode,id),'auto');
  const poses={};
  for(const [bp,columns] of [['desktop',3],['tablet',2],['mobile',1]]) {
    poses[bp]=await page.evaluate(({id,bp})=>{CanvasFeatures.setActiveBreakpoint(bp,{silent:true});Canvas.renderAll();Canvas.selectElement(id);Canvas.zoomToSelection();const el=CanvasFeatures.resolveElement(State.getElement(id));const children=LayerLayout.layoutChildren(el);return {columns:LayerLayout.gridColumns(el),children,width:el.width};},{id,bp});
    assert.equal(poses[bp].columns,columns,bp+' columns');
    assert(poses[bp].children.every(c=>c.x+c.width<=poses[bp].width-24+.01));
    await page.screenshot({path:'/tmp/responsive-layout-'+bp+'.png'});
  }
  // Only the current device gets this gap adjustment; desktop and tablet retain theirs.
  await page.locator('#al-row-gap').fill('48');await page.locator('#al-row-gap').dispatchEvent('change');
  assert.equal(await page.evaluate(id=>State.getElement(id).autoLayout.rowGap,id),32);
  assert.equal(await page.evaluate(id=>State.getElement(id).responsive.mobile.autoLayout.rowGap,id),48);
  await page.locator('#btn-undo').click();
  assert.equal(await page.evaluate(id=>State.getElement(id).responsive.mobile.autoLayout?.rowGap,id),undefined);
  await page.locator('#btn-redo').click();
  const saved=await page.evaluate(()=>JSON.parse(JSON.stringify(State.captureDocument())));
  await page.evaluate(saved=>{State.loadSnapshot(saved);CanvasFeatures.setActiveBreakpoint('desktop',{silent:true});Canvas.renderAll();},saved);
  const html=await page.evaluate(()=>CodeGen.generatePage('html'));
  const exported=await page.context().newPage();
  try {
    for(const [bp,width,columns] of [['desktop',1440,3],['tablet',768,2],['mobile',390,1]]) {
      await exported.setViewportSize({width,height:1000});await exported.setContent(html);
      const pose=await exported.evaluate(()=>{const nodes=Array.from({length:6},(_,i)=>document.querySelector('[data-more-id="course-'+i+'"]'));return nodes.map(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,position:getComputedStyle(n).position};});});
      assert.equal(new Set(pose.map(n=>Math.round(n.x))).size,columns,'export '+bp);
      assert(pose.every(n=>n.position==='relative'),'adaptive children remain in grid flow');
      assert(Math.abs(pose[0].width-poses[bp].children[0].width)<1,'canvas/export width '+bp);
      const gap=pose[columns].y-pose[0].y-pose[0].height;
      assert(Math.abs(gap-(bp==='mobile'?48:32))<1,'export row gap '+bp);
      await exported.screenshot({path:'/tmp/responsive-export-'+bp+'.png',fullPage:true});
    }
  } finally {await exported.close();}
  const images=await page.evaluate(()=>{
    State.clearCanvasSilent();CanvasFeatures.setActiveBreakpoint('desktop',{silent:true});
    const src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120"><rect width="240" height="120" fill="#c9dcf0"/><circle cx="170" cy="60" r="42" fill="#3157d5"/></svg>');
    const image={id:'responsive-photo',type:'image',label:'Course photo',src,x:0,y:0,width:240,height:120,imageFit:'cover'};
    const root=State.addElement({type:'frame',label:'Photo grid',x:24,y:24,width:1000,height:500,children:[image,{...image,id:'second-photo',label:'Second photo'}],autoLayout:{enabled:true,direction:'grid',columnMode:'auto',minColumnWidth:240,gap:24,padding:{top:24,right:24,bottom:24,left:24}},responsive:{tablet:{width:720},mobile:{width:342}}});Canvas.renderAll();Canvas.selectElement(root.id);return root.id;
  });
  await page.locator('.al-image-proportions[data-child-id="responsive-photo"]').check();
  await page.locator('#al-fill-cards').click();
  assert(await page.evaluate(id=>State.getElement(id).children.every(child=>child.alSizing==='fill'),images));
  await page.locator('#btn-undo').click();
  assert(await page.evaluate(id=>State.getElement(id).children.every(child=>child.alSizing!=='fill'),images),'Fill all cards is one Undo step');
  await page.locator('#btn-redo').click();
  assert.equal(await page.evaluate(id=>State.getElement(id).children[0].layoutAspectRatio,images),2);
  const imageHTML=await page.evaluate(()=>CodeGen.generatePage('html'));
  const imagePreview=await page.context().newPage();
  try {
    for(const width of [1440,768,390]) {
      await imagePreview.setViewportSize({width,height:1000});await imagePreview.setContent(imageHTML);
      const size=await imagePreview.locator('[data-more-id="responsive-photo"]').boundingBox();
      assert(Math.abs(size.width/size.height-2)<.01,'image proportions at '+width);
    }
  }finally{await imagePreview.close();}
  assert.deepEqual(errors,[]);console.log('Responsive layout: auto columns, split gaps, device isolation, Undo/Redo, save/reload image ratio locks, and exported grid flow passed');
};
