'use strict';
/** Validate the selected native project form, including requests without browser validation. */
function validate(document,answers){
  const nodes=new Map();
  const visit=node=>{if(!node||typeof node!=='object')return;if(node.id)nodes.set(node.id,node);(node.children||[]).forEach(visit);};
  Object.values(document.elements||{}).forEach(visit);
  (document.pages||[]).forEach(page=>Object.values(page.elements||{}).forEach(visit));
  const all=[...nodes.values()],forms=all.filter(n=>n.type==='form-container'&&n.formDestination==='project'&&!n.formAction);
  if(!forms.length)return null;
  const form=forms.find(n=>n.formName===answers._more_form);
  if(!form)return 'Choose a valid form.';
  for(const field of all.filter(n=>n.formRef===form.formName&&['form-input','form-textarea','form-select','form-checkbox'].includes(n.type))){
    const key=field.name||field.field||(field.label||'field').toLowerCase().replace(/\s+/g,'_');
    const label=field.fieldLabel||field.label||key,value=answers[key];
    const text=typeof value==='string'?value.trim():'';
    if(field.required&&(field.type==='form-checkbox'?![true,'true','on','1'].includes(value):!text))return label+' is required.';
    if(value!=null&&typeof value!=='string'&&field.type!=='form-checkbox')return label+' must be text.';
    if(text&&field.inputType==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text))return 'Enter a valid email address.';
    if(field.maxLength!=null&&text.length>field.maxLength)return label+' is too long.';
    if(text&&field.minLength!=null&&text.length<field.minLength)return label+' is too short.';
  }
  return null;
}
module.exports={validate};
