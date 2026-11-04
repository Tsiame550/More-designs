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
