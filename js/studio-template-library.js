/* The user's template shelf is the published admin catalog, never a local seed. */
(function(g){
 'use strict';
 async function json(path){const response=await fetch(path,{cache:'no-store'}),data=await response.json();if(!response.ok)throw new Error(data.error||'Could not load published templates.');return data;}
 async function list(){const data=await json('/studio/templates');return Array.isArray(data.templates)?data.templates:[];}
 async function get(id){const data=await json('/studio/templates/'+encodeURIComponent(id)),t=data.template;if(!t?.document?.pages?.length)throw new Error('This published template has no editable design.');return t;}
 function instantiate(template){const doc=StudioData.createDocumentFromTemplate({document:template.document,images:template.images||{},text:template.text||{}});doc.product='studio';doc.templateSource={id:template.id,slug:template.slug,name:template.name};doc.pages.forEach(page=>page.templateSource=Object.assign({},doc.templateSource));return doc;}
 g.StudioTemplateLibrary={list,get,instantiate};
})(window);
