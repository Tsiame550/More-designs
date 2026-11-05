'use strict';
const assert=require('node:assert/strict');
const P=require('../js/codebridge-project');
/** Compute project. Returns an object containing html, css, js. */
function project(){return {html:'<a href="pages/about.html">About</a>',css:'',js:'',...P.normalize({})};}
const doc=project();
P.create(doc,'pages',true);P.create(doc,'pages/about.html');P.write(doc,'pages/about.html',P.starter('pages/about.html'));
assert.match(doc.files['pages/about.html'],/href="\.\.\/style.css"/);
P.create(doc,'assets/theme.css');P.write(doc,'assets/theme.css','body{background:url("icon.svg")}');P.create(doc,'assets/icon.svg');P.write(doc,'assets/icon.svg','<svg/>');
P.write(doc,'pages/about.html','<link rel="stylesheet" href="../assets/theme.css"><img src="../assets/icon.svg"><a href="../index.html#top">Home</a>');
P.move(doc,'assets','static');assert.match(doc.files['pages/about.html'],/\.\.\/static\/theme.css/);assert.match(doc.files['static/theme.css'],/url\("icon.svg"\)/);assert.ok(Object.hasOwn(doc.files,'static/icon.svg'));
P.move(doc,'pages/about.html','about.html');assert.match(doc.html,/href="about.html"/);assert.match(doc.files['about.html'],/href="index.html#top"/);assert.match(doc.files['about.html'],/src="static\/icon.svg"/);
assert.throws(/** Complete assert.throws; create the supplied value. */ ()=>P.create(doc,'../escape.js'));assert.throws(/** Complete assert.throws; create the supplied value. */ ()=>P.create(doc,'/absolute.js'));assert.throws(/** Complete assert.throws; create the supplied value. */ ()=>P.create(doc,'https://site/file'));assert.throws(/** Complete assert.throws; create the supplied value. */ ()=>P.create(doc,'style.css'));assert.throws(/** Complete assert.throws; create the supplied value. */ ()=>P.create(doc,'style.css/child'));assert.throws(/** Complete assert.throws; move the supplied value. */ ()=>P.move(doc,'static','static/sub'));assert.throws(/** Complete assert.throws; remove the supplied value. */ ()=>P.remove(doc,'index.html'));
P.remove(doc,'static');assert.equal(Object.keys(doc.files).some(/** Compute starts with. */ name=>name.startsWith('static/')),false);
P.create(doc,'constructor');P.write(doc,'constructor','safe text');assert.equal(P.read(doc,'constructor'),'safe text');P.create(doc,'__proto__');P.write(doc,'__proto__','also safe');assert.equal(P.read(doc,'__proto__'),'also safe');
assert.match(P.command(doc,'help').output,/not a system shell/);assert.throws(/** Complete assert.throws; compute command. */ ()=>P.command(doc,'npm install'),/separate runtime/);
P.command(doc,'mkdir scripts');P.command(doc,'touch scripts/test.js');let result=P.command(doc,'cd scripts');assert.equal(result.cwd,'scripts');assert.match(P.command(doc,'pwd',result.cwd).output,/\/project\/scripts/);assert.match(P.command(doc,'ls',result.cwd).output,/test.js/);P.command(doc,'mv test.js main.js',result.cwd);assert.equal(P.read(doc,'scripts/main.js'),'');P.command(doc,'rm main.js',result.cwd);assert.equal(Object.hasOwn(doc.files,'scripts/main.js'),false);assert.ok(P.command(doc,'clear').clear);
const normalized=P.normalize({files:{'../bad':'bad','index.html':'bad','ok.txt':'yes'},folders:['a','../bad']});assert.deepEqual(Object.keys(normalized.files),['ok.txt']);assert.deepEqual(normalized.folders,['a']);
console.log('Codebridge project: paths, files/folders, reference-aware moves, deletion, migration and real project file commands passed');

// File history reverses only filesystem actions, retaining later edits and unrelated files.
const historyDoc=project(),history=P.createHistory();
history.perform(historyDoc,{kind:'create',path:'about.html'},/** Create an initial file for the history workflow. */ ()=>P.create(historyDoc,'about.html'));
P.write(historyDoc,'about.html','New text after creation');P.write(historyDoc,'style.css','body { color: green; }');
history.apply(historyDoc);assert.equal(Object.hasOwn(historyDoc.files,'about.html'),false);assert.equal(historyDoc.css,'body { color: green; }');
history.apply(historyDoc,true);assert.equal(P.read(historyDoc,'about.html'),'New text after creation');
history.perform(historyDoc,{kind:'move',from:'about.html',to:'pages/about.html'},/** Move the file while recording its inverse. */ ()=>P.move(historyDoc,'about.html','pages/about.html'));
P.write(historyDoc,'pages/about.html','Edited after rename');history.apply(historyDoc);assert.equal(P.read(historyDoc,'about.html'),'Edited after rename');assert.match(historyDoc.html,/href="about.html"/);
history.apply(historyDoc,true);assert.equal(P.read(historyDoc,'pages/about.html'),'Edited after rename');assert.match(historyDoc.html,/href="pages\/about.html"/);
history.perform(historyDoc,{kind:'delete',path:'pages'},/** Capture and remove a complete folder subtree. */ ()=>P.remove(historyDoc,'pages'));
P.write(historyDoc,'script.js','console.log("unrelated edit");');history.apply(historyDoc);assert.equal(P.read(historyDoc,'pages/about.html'),'Edited after rename');assert.equal(historyDoc.js,'console.log("unrelated edit");');
P.write(historyDoc,'pages/about.html','Edited after restoring');history.apply(historyDoc,true);history.apply(historyDoc);assert.equal(P.read(historyDoc,'pages/about.html'),'Edited after restoring');
history.perform(historyDoc,{kind:'create',path:'branch.txt'},/** Begin a new branch that invalidates redo. */ ()=>P.create(historyDoc,'branch.txt'));assert.equal(history.state().redo,'');
const beforeFailure=history.state();assert.throws(/** Failed file operations must not create history entries. */ ()=>history.perform(historyDoc,{kind:'create',path:'branch.txt'},/** Attempt a conflicting create without changing history. */ ()=>P.create(historyDoc,'branch.txt')));assert.deepEqual(history.state(),beforeFailure);
const collisionDoc=project(),collision=P.createHistory();P.create(collisionDoc,'draft.txt');P.write(collisionDoc,'draft.txt','Original');collision.perform(collisionDoc,{kind:'delete',path:'draft.txt'},/** Capture the original contents before the collision scenario. */ ()=>P.remove(collisionDoc,'draft.txt'));P.create(collisionDoc,'draft.txt');P.write(collisionDoc,'draft.txt','New content');assert.throws(/** Restoration must refuse to overwrite newer content. */ ()=>collision.apply(collisionDoc),/now contains a file/);assert.equal(P.read(collisionDoc,'draft.txt'),'New content');assert.ok(collision.state().undo);
const bounded=P.createHistory(2);for(const name of ['one.txt','two.txt','three.txt'])bounded.perform(historyDoc,{kind:'create',path:name},/** Record another file to exercise the history limit. */ ()=>P.create(historyDoc,name));bounded.apply(historyDoc);bounded.apply(historyDoc);assert.equal(bounded.apply(historyDoc),null);assert.ok(Object.hasOwn(historyDoc.files,'one.txt'));bounded.clear();assert.deepEqual(bounded.state(),{undo:'',redo:''});
console.log('Codebridge file history: create/move/delete inverses, edited-content preservation, reference updates, unrelated edits, redo branches, collisions and limits passed');

// Duplicates rebase copied references while leaving all original files untouched.
const duplicateDoc=project();
P.create(duplicateDoc,'pages/about.html');P.write(duplicateDoc,'pages/about.html','<link href="../style.css"><a href="about.html#bio">Bio</a>');
const originalPage=P.read(duplicateDoc,'pages/about.html'),originalHome=duplicateDoc.html;
P.duplicate(duplicateDoc,'pages/about.html','about-copy.html');
assert.match(P.read(duplicateDoc,'about-copy.html'),/href="style.css"/);
assert.match(P.read(duplicateDoc,'about-copy.html'),/href="about-copy.html#bio"/);
assert.equal(P.read(duplicateDoc,'pages/about.html'),originalPage);assert.equal(duplicateDoc.html,originalHome);
P.create(duplicateDoc,'pages/empty',true);P.create(duplicateDoc,'pages/theme.css');P.write(duplicateDoc,'pages/theme.css','@import "../style.css";');
const duplicateHistory=P.createHistory();
duplicateHistory.perform(duplicateDoc,{kind:'create',path:'archive/pages'},/** Duplicate a folder as a single history entry. */ ()=>P.duplicate(duplicateDoc,'pages','archive/pages'));
assert.match(P.read(duplicateDoc,'archive/pages/about.html'),/href="..\/..\/style.css"/);
assert.match(P.read(duplicateDoc,'archive/pages/about.html'),/href="about.html#bio"/);
assert.ok(duplicateDoc.folders.includes('archive/pages/empty'));
assert.match(P.read(duplicateDoc,'archive/pages/theme.css'),/\.\.\/\.\.\/style.css/);
const beforeCopyFailure=JSON.stringify(duplicateDoc);
assert.throws(/** Reject occupied destinations without touching live files. */ ()=>P.duplicate(duplicateDoc,'pages','archive/pages'));
assert.throws(/** Reject recursive duplication. */ ()=>P.duplicate(duplicateDoc,'pages','pages/nested'));
assert.throws(/** Protect managed entry file semantics. */ ()=>P.duplicate(duplicateDoc,'index.html','home.html'));
assert.equal(JSON.stringify(duplicateDoc),beforeCopyFailure);
duplicateHistory.apply(duplicateDoc);assert.equal(Object.hasOwn(duplicateDoc.files,'archive/pages/about.html'),false);assert.equal(P.read(duplicateDoc,'pages/about.html'),originalPage);
duplicateHistory.apply(duplicateDoc,true);assert.ok(Object.hasOwn(duplicateDoc.files,'archive/pages/about.html'));
console.log('Codebridge duplication: page/folder rebasing, original preservation, empty folders, collision safety and undo/redo passed');

const searchDoc=project();searchDoc.head='<meta name="description" content="Needle">';searchDoc.files['notes.txt']='First line\nA NEEDLE in text\nLiteral [x].';
const searchBefore=JSON.stringify(searchDoc);
assert.deepEqual(P.search(searchDoc,'needle').results.map(/** Compare only navigation coordinates for the literal match. */ item=>[item.name,item.line,item.col]),[['<head>',1,35],['notes.txt',2,3]]);
assert.equal(P.search(searchDoc,'[x]').results[0].line,3);assert.equal(P.search(searchDoc,'   ').results.length,0);
assert.equal(P.search(searchDoc,'needle',1).truncated,true);assert.equal(P.search(searchDoc,'not found').results.length,0);assert.equal(JSON.stringify(searchDoc),searchBefore);
searchDoc.files['notes.txt']='Changed';assert.equal(P.search(searchDoc,'needle').results.length,1);
console.log('Codebridge project search: literal case-insensitive matching, head content, line/column coordinates, limits and current content passed');

const importDoc=project(),importHistory=P.createHistory();
importHistory.perform(importDoc,{kind:'create',path:'site'},/** Import sibling pages and assets as one operation. */ ()=>P.importFiles(importDoc,'site',[{name:'index.html',text:'<link href="theme.css"><a href="about.html">About</a>'},{name:'about.html',text:'<h1>Imported</h1>'},{name:'theme.css',text:'body{color:green}'}]));
assert.equal(P.read(importDoc,'site/index.html'),'<link href="theme.css"><a href="about.html">About</a>');assert.equal(importDoc.html,project().html);
const importBefore=JSON.stringify(importDoc);
for(const files of [[{name:'ok.txt',text:'Valid'},{name:'bad.png',text:'binary'}],[{name:'same.txt',text:'a'},{name:'same.txt',text:'b'}],[{name:'../escape.txt',text:'escape'}],[{name:'null.txt',text:'\0'}],[{name:'large.txt',text:'x'.repeat(2*1024*1024+1)}],[]]){
  assert.throws(/** Reject an entire malformed import without partial writes. */ ()=>P.importFiles(importDoc,'rejected',files));assert.equal(JSON.stringify(importDoc),importBefore);
}
assert.throws(/** Refuse replacing an existing destination. */ ()=>P.importFiles(importDoc,'site',[{name:'other.txt',text:'new'}]));
P.write(importDoc,'site/about.html','Edited import');importHistory.apply(importDoc);assert.equal(Object.hasOwn(importDoc.files,'site/about.html'),false);importHistory.apply(importDoc,true);assert.equal(P.read(importDoc,'site/about.html'),'Edited import');
console.log('Codebridge imports: text batches, entry preservation, atomic rejection, collisions, size limits and undo/redo passed');

const folderDoc=project(),folderHistory=P.createHistory();
folderHistory.perform(folderDoc,{kind:'create',path:'nested-site'},/** Preserve directory structure within the destination. */ ()=>P.importFiles(folderDoc,'nested-site',[{name:'pages/about.html',text:'<link href="../assets/theme.css">'},{name:'assets/theme.css',text:'body{color:green}'},{name:'pages/sub/about.html',text:'Nested page'}],true));
assert.match(P.read(folderDoc,'nested-site/pages/about.html'),/\.\.\/assets\/theme.css/);assert.equal(P.read(folderDoc,'nested-site/pages/sub/about.html'),'Nested page');
const beforeFolderFailure=JSON.stringify(folderDoc);
assert.throws(/** Prevent parent traversal even in directory mode. */ ()=>P.importFiles(folderDoc,'invalid',[{name:'../escape.txt',text:'x'}],true));
assert.throws(/** A file cannot simultaneously become a parent folder. */ ()=>P.importFiles(folderDoc,'invalid',[{name:'a.txt',text:'x'},{name:'a.txt/b.txt',text:'y'}],true));assert.equal(JSON.stringify(folderDoc),beforeFolderFailure);
folderHistory.apply(folderDoc);assert.equal(Object.keys(folderDoc.files).length,0);folderHistory.apply(folderDoc,true);assert.ok(Object.hasOwn(folderDoc.files,'nested-site/assets/theme.css'));
console.log('Codebridge folder imports: preserved nested paths, same-named pages, traversal/parent conflicts and undo/redo passed');

const linkDoc=project();linkDoc.html='<a href="pages/about.html?x=1#bio">About</a>\n<img src="missing.svg">\n<a href="https://example.com/x">External</a><!-- <img src="ignored.png"> --><script>const sample="<img src=\'ignored.png\'>";</script>';
linkDoc.head='<link href="missing.css" rel="stylesheet">';linkDoc.files['pages/about.html']='<a href="../index.html">Home</a><a href="../docs/">Docs</a>';linkDoc.files['docs/index.html']='<h1>Docs</h1>';
linkDoc.files['assets/theme.css']='/* url(ignored.png) */\n@import "missing.css";\nbody{background:url("missing.svg")}';linkDoc.files['assets/main.js']='import x from "./missing.js";\nimport y from "package-name";';
const linksBefore=JSON.stringify(linkDoc),linkResults=P.checkReferences(linkDoc).results;
assert.deepEqual(linkResults.map(/** Compare unresolved literal targets in stable source order. */ item=>item.target),['missing.css','./missing.js','missing.css','missing.svg','missing.svg']);
assert.equal(linkResults.find(/** Find the missing HTML image location. */ item=>item.name==='index.html').line,2);
assert.equal(P.checkReferences(linkDoc,2).truncated,true);assert.equal(JSON.stringify(linkDoc),linksBefore);
linkDoc.files['missing.svg']='<svg/>';assert.equal(P.checkReferences(linkDoc).results.some(/** Confirm a newly created target resolves the HTML reference. */ item=>item.name==='index.html'),false);
console.log('Codebridge local checks: HTML/head, CSS URLs/imports, JS modules, source lines, directories, comments, external links and limits passed');
