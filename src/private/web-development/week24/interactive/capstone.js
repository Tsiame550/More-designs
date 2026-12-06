(function(root){
  'use strict';
  const features=[{id:'auth',name:'Session and ownership checks',cost:2,required:true},{id:'list',name:'List active loans',cost:2,required:true},{id:'return',name:'Return a loan',cost:2,required:true},{id:'persist',name:'Save and verify the result',cost:2,required:true},{id:'reminder',name:'Reminder preview',cost:2,required:false},{id:'feed',name:'Social feed',cost:3,required:false}];
  const budget=9;
  function scope(ids){if(!Array.isArray(ids)||ids.some(id=>!features.some(f=>f.id===id)))throw new Error('Invalid feature selection');const unique=new Set(ids); const cost=features.filter(f=>unique.has(f.id)).reduce((s,f)=>s+f.cost,0);const missing=features.filter(f=>f.required&&!unique.has(f.id)).map(f=>f.name);return {cost,remaining:budget-cost,missing,ready:cost<=budget&&missing.length===0};}
  const architecture=[
    {q:'Where must loan ownership be checked?',options:['Only in the browser','On the API using the session identity','In a label on the form'],correct:1,why:'The API must make permission decisions. Hiding a control does not enforce permission.'},
    {q:'Where must untrusted request input be validated?',options:['Only in React','Only in CSS','At the API boundary (also validate in the UI for feedback)'],correct:2,why:'The server must validate what it receives even if the browser already checked it.'},
    {q:'What must decide whether a return is still active?',options:['A conditional database update','The color of the button','A browser timer'],correct:0,why:'A conditional write protects the stored state when requests arrive close together.'},
    {q:'Where should a useful, accessible error message appear?',options:['Only in private server logs','In the user interface, tied to the failed operation','Only in the database'],correct:1,why:'Users need an understandable message and focus or status feedback; private details stay on the server.'}
  ];
  const cards=[
    {q:'Why does semantic HTML matter?',options:['It communicates the purpose of elements','It automatically creates an API','It stores database records'],correct:0,why:'Meaningful elements help browsers and assistive technologies understand content.'},
    {q:'What does the CSS box model describe?',options:['Session cookies','Content, padding, border and margin','SQL relationships'],correct:1,why:'These regions describe an element’s layout and spacing.'},
    {q:'What is a JavaScript event?',options:['A database table','A CSS unit','An occurrence code can respond to'],correct:2,why:'A click or input event can trigger a handler.'},
    {q:'What is React state?',options:['Data that can influence what a component renders','A server permission rule','A permanent database backup'],correct:0,why:'State updates can cause a component to render again; they do not guarantee persistence.'},
    {q:'What does HTTP do?',options:['Compiles CSS','Defines request and response communication','Creates foreign keys'],correct:1,why:'HTTP describes how clients and servers exchange messages.'},
    {q:'What does a foreign key help protect?',options:['Keyboard focus','Image size','Relationships between records'],correct:2,why:'A foreign key can prevent references to missing related records.'},
    {q:'A task returns after reload. What should you inspect first?',options:['The request, response and stored result','Change every CSS rule','Assume the database is correct'],correct:0,why:'Trace the operation across layers; choose a cause supported by evidence.'},
    {q:'What demonstrates a repaired regression?',options:['A new screenshot only','A failing test followed by a passing test and related checks','A different project name'],correct:1,why:'Reproduce the defect, repair it and verify the expected behavior.'}
  ];
  const gates=['Source version and build','API contract and permissions','Persistence after restart','Automated and journey tests','Accessibility observations','Release and recovery notes','Demo and known limitations'];
  function evidence(states){if(!Array.isArray(states)||states.length!==gates.length||states.some(x=>!['missing','model','actual'].includes(x)))throw new Error('Invalid evidence states');const actual=states.filter(x=>x==='actual').length;return {actual,model:states.filter(x=>x==='model').length,missing:states.filter(x=>x==='missing').length,readyForReview:actual===gates.length};}
  function feedback(items,i,choice){if(!Number.isInteger(i)||!items[i]||!Number.isInteger(choice)||choice<0||choice>=items[i].options.length)throw new Error('Invalid answer');return {correct:choice===items[i].correct,why:items[i].why};}
  const api={features,budget,scope,architecture,cards,gates,evidence,feedback}; if(typeof module!=='undefined')module.exports=api;else root.Capstone=api;
})(typeof globalThis!=='undefined'?globalThis:this);
