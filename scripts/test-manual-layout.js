'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const box={console,globalThis:null};box.globalThis=box;vm.createContext(box);vm.runInContext(fs.readFileSync('js/layer-layout.js','utf8'),box);vm.runInContext(fs.readFileSync('js/autolayout.js','utf8'),box);const layout=box.AutoLayout.layoutChildren;
const container=/** Compute container. Returns an object containing width, height, children, autoLayout. */ (children,extra={})=>({width:500,height:200,children,autoLayout:{enabled:true,direction:'row',gap:20,padding:{left:10,right:10,top:10,bottom:10},...extra}});
const children=[{id:'a',width:100,height:40},{id:'b',width:100,height:60,alSizing:'fill'}];
const input=container(children);const original=JSON.stringify(input),row=layout(input);
assert.equal(row[0].x,10);assert.equal(row[1].x,130);assert.equal(row[1].width,360);assert.equal(JSON.stringify(input),original,'solver is pure');
const wrap=layout({...container([{id:'a',width:100,height:40},{id:'b',width:100,height:60},{id:'c',width:100,height:40}],{direction:'row-wrap'}),width:250});assert.equal(wrap[2].x,10);assert.equal(wrap[2].y,90);
const space=layout(container([{id:'a',width:100,height:40},{id:'b',width:100,height:40}],{spacingMode:'space-between'}));assert.equal(space[1].x,390);
const evenly=layout(container([{id:'a',width:100,height:40},{id:'b',width:100,height:40}],{justify:'space-evenly'}));assert.ok(Math.abs(evenly[0].x-(10+260/3))<0.01);
const column=layout(container([{id:'a',width:100,height:40},{id:'b',width:100,height:40,alSizing:'fill',alCounterSizing:'stretch'}],{direction:'column'}));assert.equal(column[1].y,70);assert.equal(column[1].height,120);assert.equal(column[1].width,480);
const hidden=layout(container([{id:'a',width:100,height:40,visible:false},{id:'b',width:100,height:40}]));assert.equal(hidden[1].x,10);
const grid=layout(container([{id:'a',width:100,height:40,alSizing:'fill'},{id:'b',width:100,height:60,alSizing:'fill'},{id:'c',width:100,height:40,alSizing:'fill'},{id:'d',width:100,height:50,alSizing:'fill'}],{direction:'grid',columns:3}));assert.ok(Math.abs(grid[0].width-440/3)<0.001);assert.equal(grid[3].x,10);assert.equal(grid[3].y,90);
const hiddenGrid=layout(container([{id:'a',visible:false,width:100,height:40},{id:'b',width:100,height:40,alSizing:'fill'}],{direction:'grid',columns:2}));assert.equal(hiddenGrid[1].x,10);assert.equal(hiddenGrid[1].width,230);
const spanning=layout(container([{id:'feature',width:100,height:80,alSizing:'fill',gridColumnSpan:2},{id:'small',width:100,height:40,alSizing:'fill'},{id:'next',width:100,height:40,alSizing:'fill',gridColumnSpan:2}],{direction:'grid',columns:3}));assert.ok(Math.abs(spanning[0].width-(440/3*2+20))<0.001);assert.ok(Math.abs(spanning[1].x-(10+(440/3+20)*2))<0.001);assert.equal(spanning[2].y,110);
const clamped=layout(container([{id:'wide',width:100,height:40,alSizing:'fill',gridColumnSpan:12}],{direction:'grid',columns:2}));assert.equal(clamped[0].width,480,'span cannot create implicit columns beyond configured tracks');
console.log('Manual layout solver: rows, columns, fill/stretch, wrapping, space-between and hidden children passed');
// Adaptive tracks use the same minimum width and split gaps as CSS grid.
const cards=Array.from({length:5},(_,i)=>({id:'card-'+i,width:200,height:80,alSizing:'fill'}));
for(const [width,columns] of [[1000,3],[700,2],[342,1]]) {
 const parent={...container(cards,{direction:'grid',columnMode:'auto',minColumnWidth:240,rowGap:32,columnGap:24}),width};
 const arranged=layout(parent);assert.equal(box.LayerLayout.gridColumns(parent),columns);
 assert.equal(arranged[columns]?.y,122);
 assert(arranged.every(c=>c.x+c.width<=width-10+.001));
}
const few={...container(cards.slice(0,2),{direction:'grid',columnMode:'auto',minColumnWidth:240}),width:1400};
assert.equal(box.LayerLayout.gridColumns(few),2,'empty auto-fit tracks collapse');
assert.equal(layout(few)[0].width,680);
const splitWrap=layout({...container(cards.map(c=>({...c,alSizing:'fixed'})),{direction:'row-wrap',rowGap:36,columnGap:12}),width:440});
assert.equal(splitWrap[1].x,222);assert.equal(splitWrap[2].y,126);
const imageGrid={...container([{id:'photo',type:'image',width:240,height:120,alSizing:'fill',layoutAspectRatio:2},{id:'card',width:240,height:120,alSizing:'fill'}],{direction:'grid',columnMode:'auto',minColumnWidth:240,rowGap:40,columnGap:24}),width:342};
const proportional=layout(imageGrid);assert.equal(proportional[0].width,322);assert.equal(proportional[0].height,161);assert.equal(proportional[1].y,211);
assert.equal(imageGrid.children[0].height,120,'image layout does not mutate saved proportions');
