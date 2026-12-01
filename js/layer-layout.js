/* Pure layout geometry shared by the editor and AI previews. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LayerLayout = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  function gaps(al) {
    const common=Math.max(0,+al.gap||0);
    return {row:Math.max(0,Number.isFinite(+al.rowGap)&&al.rowGap!=null?+al.rowGap:common),column:Math.max(0,Number.isFinite(+al.columnGap)&&al.columnGap!=null?+al.columnGap:common)};
  }
  function gridColumns(parent) {
    const al=parent.autoLayout||{},pad=al.padding||{};
    if(al.columnMode!=='auto')return Math.max(1,Math.min(12,Math.round(+al.columns||3)));
    const width=Math.max(0,parent.width-(+pad.left||0)-(+pad.right||0)),gap=gaps(al).column;
    const min=Math.max(40,+al.minColumnWidth||240);
    const count=(parent.children||[]).filter(c=>c.visible!==false).length;
    return Math.max(1,Math.min(count||1,Math.floor((width+gap)/(min+gap))));
  }
  function layoutChildren(parent) {
    const al=parent.autoLayout;if(!al?.enabled)return parent.children||[];
    const row=al.direction!=='column',wrap=al.direction==='row-wrap';
    const pad=al.padding||{},left=+pad.left||0,top=+pad.top||0,right=+pad.right||0,bottom=+pad.bottom||0;
    const spacing=gaps(al),gap=row?spacing.column:spacing.row,crossGap=row?spacing.row:spacing.column;
    const available=Math.max(0,(row?parent.width-left-right:parent.height-top-bottom));
    const crossAvailable=Math.max(0,row?parent.height-top-bottom:parent.width-left-right);
    const children=(parent.children||[]).map(/** Build a result with. */ c=>({...c}));
    if(al.direction==='grid'){
      const columns=gridColumns(parent),cell=Math.max(0,(parent.width-left-right-gap*(columns-1))/columns);
      const visible=children.filter(/** Exclude child.visible against false. */ child=>child.visible!==false),rows=[];let items=[],used=0,y=top;
      for(const child of visible){
        const span=al.columnMode==='auto'?1:Math.max(1,Math.min(columns,Math.round(+child.gridColumnSpan||1)));
        if(items.length&&used+span>columns){rows.push(items);items=[];used=0;}
        items.push({child,column:used,span});used+=span;
      }
      if(items.length)rows.push(items);
      for(const rowItems of rows){
        // Proportional images derive their height from their arranged track width.
        for(const {child,span} of rowItems) {
          if(child.type==='image' && +child.layoutAspectRatio>0) {
            const width=child.alSizing==='fill'?cell*span+gap*(span-1):child.width;
            child.height=width/child.layoutAspectRatio;
          }
        }
        const height=Math.max(0,...rowItems.map(/** Complete rowItems.map. */ ({child})=>+child.height||0));
        rowItems.forEach(/** Update child.children from rowItems. */ ({child,column,span})=>{
          const area=cell*span+gap*(span-1),width=child.alSizing==='fill'?area:child.width;
          const justify=al.justify==='center'?(area-width)/2:al.justify==='flex-end'?area-width:0;
          const h=child.type==='image'&&+child.layoutAspectRatio>0?child.height:child.alCounterSizing==='stretch'?height:child.height;
          const offset=al.align==='center'?(height-h)/2:al.align==='flex-end'?height-h:0;
          Object.assign(child,{x:left+column*(cell+gap)+justify,y:y+offset,width,height:h});
          if(child.autoLayout?.enabled)child.children=layoutChildren(child);
        });y+=height+spacing.row;
      }
      return children;
    }
    const lines=[];let line=[],used=0;
    for(const child of children){
      if(child.visible===false)continue;
      const size=child.alSizing==='fill'?0:(row?child.width:child.height)||0;
      if(wrap&&line.length&&used+gap+size>available){lines.push(line);line=[];used=0;}
      if(line.length)used+=gap;line.push(child);used+=size;
    }
    if(line.length)lines.push(line);
    let crossCursor=row?top:left;
    for(const items of lines){
      const fixed=items.reduce(/** Accumulate the next layout children result. */ (sum,c)=>sum+(c.alSizing==='fill'?0:(row?c.width:c.height)||0),0);
      const fill=items.filter(/** Check c.al sizing against fill. */ c=>c.alSizing==='fill').length;
      const extra=Math.max(0,available-fixed-gap*Math.max(0,items.length-1));
      const lineCross=wrap?Math.max(0,...items.map(/** Complete items.map. */ c=>(row?c.height:c.width)||0)):crossAvailable;
      const distributed=al.spacingMode==='space-between'||al.justify==='space-between';
      const around=al.justify==='space-around',evenly=al.justify==='space-evenly';
      const actualGap=!fill?(distributed&&items.length>1?gap+extra/(items.length-1):around?gap+extra/items.length:evenly?gap+extra/(items.length+1):gap):gap;
      let cursor=(row?left:top)+(!fill&&!distributed?(around?extra/(2*items.length):evenly?extra/(items.length+1):al.justify==='center'?extra/2:al.justify==='flex-end'?extra:0):0);
      for(const child of items){
        const main=child.alSizing==='fill'?extra/Math.max(1,fill):(row?child.width:child.height)||0;
        const align=child.alCounterSizing==='stretch'?'stretch':al.align==='stretch'?'flex-start':al.align||'flex-start';
        const cross=align==='stretch'?lineCross:(row?child.height:child.width)||0;
        const offset=align==='center'?(lineCross-cross)/2:align==='flex-end'?lineCross-cross:0;
        Object.assign(child,row?{x:cursor,y:crossCursor+offset,width:main,height:cross}:{x:crossCursor+offset,y:cursor,width:cross,height:main});
        if(child.children?.length&&child.autoLayout?.enabled)child.children=layoutChildren(child);
        cursor+=main+actualGap;
      }
      crossCursor+=lineCross+crossGap;
    }
    return children;
  }
  return { layoutChildren, gaps, gridColumns };
});
