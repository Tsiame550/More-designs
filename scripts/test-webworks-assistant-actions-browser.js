'use strict';
const assert = require('node:assert/strict');

module.exports = async function checkActions({ page, errors, setReply }) {
  await page.locator('.wa-header-trigger').click();
  const panel = page.locator('#webworks-assistant');
  await panel.waitFor();
  await panel.locator('#wa-task').selectOption('edit');
  await panel.locator('#wa-scope-select').selectOption('page');

  async function setup(group = false) {
    const fixture = await page.evaluate(group => {
      State.set('elements', {}); State.set('layerOrder', []); State.setProtoLinks([]); State.selectElement(null);
      const a = State.addElement({ type:'rect', label:'Button', text:'Sign in', textColor:'#ffffff', fill:'#123abc', x:10, y:30, width:100, height:50, borderRadius:0 });
      const b = State.addElement({ type:'rect', label:'Card B', x:250, y:80, width:200, height:50 });
      const c = State.addElement({ type:'rect', label:'Card C', x:700, y:120, width:100, height:50 });
      const frame = State.addElement({ type:'frame', label:'Navigation', x:100, y:300, width:400, height:200, children:[
        { id:'action-title', type:'text', text:'Existing title', x:20, y:20, width:100, height:50, fontSize:24, textColor:'#ffffff' },
        { id:'action-image', type:'image', x:140, y:50, width:100, height:50, src:'/scripts/fixtures/studio-subject-astronaut.png' },
      ] });
      State.setProtoLinks([{ id:'action-link', sourceId:'action-title', targetFrameId:frame.id }]);
      const grouped = group ? State.groupElements([a.id,b.id]) : null;
      State.selectElement(null); Canvas.renderAll();
      return {a:a.id,b:b.id,c:c.id,frame:frame.id,group:grouped?.id};
    }, group);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    return fixture;
  }
  const snapshot = () => page.evaluate(() => JSON.stringify({ elements:State.peekElements(), order:State.getLayerOrder(), links:State.getProtoLinks(), selection:State.getSelectedIds(), height:State.get('frameHeight') }));
  async function request(operation, action) {
    setReply({ kind:'proposal', operation, action, title:'Preview '+operation, message:'Preview the requested action.' });
    await panel.locator('#wa-prompt').fill('Action fixture:'+operation);
    await panel.locator('[data-send]').click();
    await page.waitForFunction(() => !document.querySelector('#wa-prompt').disabled);
    await panel.getByRole('button', {name:'Apply changes',exact:true}).waitFor();
  }

  const cases = [
    ['move', f=>({ids:[f.a],dx:50,dy:10})],
    ['resize', f=>({ids:[f.a],width:300})],
    ['scale', f=>({ids:[f.frame],factor:2})],
    ['align', f=>({ids:[f.a,f.b],direction:'left',reference:'selection'})],
    ['distribute', f=>({ids:[f.a,f.b,f.c],axis:'h'})],
    ['duplicate', f=>({ids:[f.frame]})],
    ['group', f=>({ids:[f.a,f.b]})],
    ['ungroup', f=>({ids:[f.group]})],
    ['reorder', f=>({ids:[f.a],direction:'front'})],
    ['reparent', f=>({ids:[f.a],parentId:f.frame})],
  ];
  for (const [operation, options] of cases) {
    const fixture = await setup(operation === 'ungroup'), before = await snapshot();
    const history = await page.evaluate(() => State.get('history').past.length);
    await request(operation, options(fixture));
    assert.equal(await snapshot(), before, operation+' preview must preserve live data, links and selection');
    assert(await page.locator('.wa-preview-bitmap').isVisible(), 'preview uses the native canvas renderer');
    if (operation === 'move') {
      const pixel = await page.locator('.wa-preview-bitmap').evaluate(canvas=>Array.from(canvas.getContext('2d').getImageData(62,42,1,1).data));
      assert.deepEqual(pixel, [18,58,188,255], 'native preview paints the moved button at its proposed coordinates');
      await panel.getByRole('button', {name:'Discard',exact:true}).click();
      assert.equal(await snapshot(), before, 'discard leaves the scene intact');
      await request(operation, options(fixture));
    }
    await panel.getByRole('button', {name:'Apply changes',exact:true}).click();
    const after = await snapshot();
    assert.notEqual(after, before, operation+' Apply changes the scene');
    assert.equal(await page.evaluate(() => State.get('history').past.length), history+1, operation+' creates one Undo step');
    const result = JSON.parse(after);
    if (operation === 'move') assert.equal(result.elements[fixture.a].x,60);
    if (operation === 'resize') assert.equal(result.elements[fixture.a].width,300);
    if (operation === 'scale') assert.equal(result.elements[fixture.frame].children[0].fontSize,48);
    if (operation === 'align') assert.equal(result.elements[fixture.b].x,10);
    if (operation === 'distribute') assert.equal(result.elements[fixture.b].x,305);
    if (operation === 'duplicate') {
      const copied = result.elements[result.selection[0]];
      assert.equal(copied.children[1].src,'/scripts/fixtures/studio-subject-astronaut.png');
      assert.equal(result.links.length,2);
      assert.equal(result.links[1].sourceId,copied.children[0].id);
    }
    if (operation === 'group') assert.equal(result.elements[result.selection[0]].type,'group');
    if (operation === 'ungroup') assert(result.elements[fixture.a] && result.elements[fixture.b]);
    if (operation === 'reorder') assert.equal(result.order.at(-1),fixture.a);
    if (operation === 'reparent') {
      const child = result.elements[fixture.frame].children.at(-1);
      assert.equal(child.id,fixture.a); assert.equal(child.textColor,'#ffffff');
      assert.deepEqual(result.selection,[fixture.frame], 'nested result selects its editable root');
    }
    await page.locator('#btn-undo').click();
    assert.equal(await snapshot(),before,operation+' Undo restores nodes, links, order and selection');
    await page.evaluate(() => State.redo());
    assert.equal(await snapshot(),after,operation+' Redo restores the applied result');
    await page.locator('#btn-undo').click();
  }

  const fixture = await setup();
  await request('group',{ids:[fixture.a,fixture.b]});
  await page.evaluate(id=>State.updateElement(id,{text:'Manual edit'}),fixture.a);
  assert(await panel.getByRole('button',{name:'Apply changes',exact:true}).isDisabled(), 'stale structural preview cannot overwrite manual work');
  await panel.getByRole('button',{name:'Discard',exact:true}).click();
  assert.deepEqual(errors,[]);
  console.log('AI actions browser: all ten actions, native preview pixels, isolation/discard, full copies and links, root selection, stale protection and one-step Undo/Redo passed');
};
