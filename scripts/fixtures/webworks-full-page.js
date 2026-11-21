'use strict';
// Disposable full-page fixture, never a production template.
module.exports={kind:'proposal',operation:'insert',message:'Create the requested editable landing page.',height:1500,elements:[
  {type:'frame',props:{label:'Navigation',x:0,y:0,width:1440,height:90,fill:'#102a43'},children:[{type:'text',props:{label:'School name',text:'Our School',x:64,y:25,width:300,height:40,textColor:'#ffffff',fontSize:28,fontWeight:'bold'}}]},
  {type:'frame',props:{label:'Hero',x:0,y:90,width:1440,height:540,fill:'#f0f4f8'},children:[{type:'text',props:{label:'Headline',text:'A place to learn and grow',x:64,y:100,width:600,height:140,fontSize:64,fontWeight:'700'}},{type:'rect',props:{label:'Admissions action',text:'Explore admissions',x:64,y:320,width:220,height:56,fill:'#1652f0',textColor:'#ffffff'}}]},
  {type:'frame',props:{label:'Learning',x:0,y:630,width:1440,height:500,fill:'#ffffff'},children:[{type:'text',props:{label:'Section heading',text:'Learning together',x:64,y:64,width:600,height:80,fontSize:40,fontWeight:'600'}}]},
  {type:'frame',props:{label:'Footer',x:0,y:1130,width:1440,height:370,fill:'#102a43'},children:[{type:'text',props:{label:'Contact',text:'Contact the school to learn more.',x:64,y:64,width:600,height:80,textColor:'#ffffff',fontWeight:'normal'}}]},
]};
