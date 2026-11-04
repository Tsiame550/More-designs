/* codebridge.js — Codebridge workspace: multi-file editing, live diagnostics,
 * a captured preview console, CDN libraries and exportable output. */
(function () {
  'use strict';

  const API = (typeof moreApiBase === 'function' && moreApiBase())
    || (location.hostname === 'localhost' || location.hostname === '127.0.0.1'
      ? 'http://localhost:3001'
      : (document.querySelector('meta[name="more-api"]') || {}).content || location.origin);
  const TOKEN = localStorage.getItem('more_api_token') || '';
  if (!TOKEN) { location.href = 'login.html'; return; }

  const FILES = [
    { lang: 'html', label: 'index.html' },
    { lang: 'css', label: 'style.css' },
    { lang: 'js', label: 'script.js' },
    { lang: 'head', label: '<head>' },
  ];

  const LIB_PRESETS = [
    { name: 'Tailwind CSS', url: 'https://cdn.tailwindcss.com', type: 'js' },
    { name: 'Bootstrap 5', url: 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css', type: 'css' },
    { name: 'Alpine.js', url: 'https://cdn.jsdelivr.net/npm/alpinejs@3.14.1/dist/cdn.min.js', type: 'js' },
    { name: 'htmx', url: 'https://unpkg.com/htmx.org@2.0.4', type: 'js' },
    { name: 'GSAP', url: 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js', type: 'js' },
    { name: 'Chart.js', url: 'https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js', type: 'js' },
    { name: 'Three.js', url: 'https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.min.js', type: 'js' },
    { name: 'D3', url: 'https://cdn.jsdelivr.net/npm/d3@7.9.0/dist/d3.min.js', type: 'js' },
    { name: 'Vue 3', url: 'https://unpkg.com/vue@3.4.27/dist/vue.global.prod.js', type: 'js' },
    { name: 'Google Fonts (Inter)', url: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap', type: 'css' },
  ];

  const REACT_LIBS = [
    { url: 'https://unpkg.com/react@18/umd/react.development.js', type: 'js' },
    { url: 'https://unpkg.com/react-dom@18/umd/react-dom.development.js', type: 'js' },
  ];

  const MODERN_RESET = [
    '*,*::before,*::after{box-sizing:border-box}',
    '*{margin:0}',
    'body{-webkit-font-smoothing:antialiased;line-height:1.5;font-family:system-ui,-apple-system,Segoe UI,sans-serif}',
    'img,picture,video,canvas,svg{display:block;max-width:100%}',
    'input,button,textarea,select{font:inherit}',
    'p,h1,h2,h3,h4,h5,h6{overflow-wrap:break-word}',
  ].join('\n');

  // ── State ──────────────────────────────────────────────────────────────────

  let fileId = null;
  let fileName = 'Untitled snippet';
  let doc = emptyDoc();
  let saveTimer = null;
  let savePromise = null;
  let editVersion = 0;
  let savedVersion = 0;
  let saveQueued = false;
  let saveFailed = false;
  let statusFlash = 0;
  let draftPrefix = '', draftKey = '', draftTimer = null, cloudBaseline = '';
  let recovery = null, restoredDraft = null;
  let lintTimer = null;
  let runTimer = null;
  let activeLang = 'html';
  let dockTab = 'problems';
  let lastProblemErrors = '';
  let diagnostics = { html: [], css: [], js: [] };
  let runtimeProblems = [];
  let logs = [];
  let jsLineOffset = 0;
  let previewPath = 'index.html', previewHash = '', previewHistory = [], selectedPath = 'index.html', terminalCwd = '';

  const editors = {};

  const el = {
    title: document.getElementById('doc-title'),
    status: document.getElementById('save-status'),
    stack: document.getElementById('editor-stack'),
    frame: document.getElementById('preview-frame'),
    stage: document.getElementById('preview-stage'),
    problems: document.getElementById('problems-list'),
    console: document.getElementById('console-list'),
    problemsCount: document.getElementById('problems-count'),
    consoleCount: document.getElementById('console-count'),
    statusLang: document.getElementById('status-lang'),
    statusPos: document.getElementById('status-pos'),
    statusLines: document.getElementById('status-lines'),
    statusErrors: document.getElementById('status-errors'),
    statusWarnings: document.getElementById('status-warnings'),
    libsPane: document.getElementById('libs-pane'),
    libList: document.getElementById('lib-list'),
    libPresets: document.getElementById('lib-presets'),
    libsCount: document.getElementById('libs-count'),
    findbar: document.getElementById('findbar'),
    findInput: document.getElementById('find-input'),
    replaceInput: document.getElementById('replace-input'),
    findCount: document.getElementById('find-count'),
    findCase: document.getElementById('find-case'),
    autorun: document.getElementById('opt-autorun'),
    jsMode: document.getElementById('js-mode'),
    cssReset: document.getElementById('css-reset'),
    previewSize: document.getElementById('preview-size'),
    dock: document.getElementById('dock'),
    templateModal: document.getElementById('template-modal'),
    templateGrid: document.getElementById('template-grid'),
    exportMenu: document.getElementById('export-menu'),
  };

  function emptyDoc() {
    return {
      product: 'codebridge',
      version: 3,
      files: Object.create(null),
      folders: [],
      html: '',
      css: '',
      js: '',
      head: '',
      libs: [],
      settings: { jsMode: 'classic', cssReset: 'none', autoRun: true },
    };
  }

  function normalize(data) {
    const next = emptyDoc();
    if (!data || typeof data !== 'object') return next;
    Object.assign(next, CodebridgeProject.normalize(data));
    next.html = typeof data.html === 'string' ? data.html : '';
    next.css = typeof data.css === 'string' ? data.css : '';
    next.js = typeof data.js === 'string' ? data.js : '';
    next.head = typeof data.head === 'string' ? data.head : '';
    next.libs = Array.isArray(data.libs)
      ? data.libs.filter(function (l) { return l && typeof l.url === 'string'; })
        .map(function (l) { return { url: l.url, type: l.type === 'css' ? 'css' : 'js' }; })
      : [];
    const s = data.settings || {};
    next.settings.jsMode = ['classic', 'module', 'jsx'].indexOf(s.jsMode) >= 0 ? s.jsMode : 'classic';
    next.settings.cssReset = s.cssReset === 'normalize' ? 'normalize' : 'none';
    next.settings.autoRun = s.autoRun !== false;
    return next;
  }

  // ── Preview ────────────────────────────────────────────────────────────────

  /** Injected first in the preview so it can catch parse errors of later scripts. */
  function bridgeScript() {
    return 'try{var __OFF=__JS_LINE_OFFSET__;var __seen;' +
      'function __fmt(v,d){d=d||0;try{' +
      'if(v===undefined)return "undefined";if(v===null)return "null";' +
      'var t=typeof v;' +
      'if(t==="string")return d?JSON.stringify(v):v;' +
      'if(t==="number"||t==="boolean"||t==="bigint")return String(v);' +
      'if(t==="symbol")return v.toString();' +
      'if(t==="function")return "\\u0192 "+(v.name||"anonymous")+"()";' +
      'if(v instanceof Error)return v.name+": "+v.message;' +
      'if(typeof Node!=="undefined"&&v instanceof Node){var h=v.outerHTML||v.nodeValue||String(v);return h.length>220?h.slice(0,220)+"\\u2026":h;}' +
      'if(v instanceof Map)return "Map("+v.size+") {"+Array.from(v).slice(0,8).map(function(p){return __fmt(p[0],d+1)+" => "+__fmt(p[1],d+1)}).join(", ")+"}";' +
      'if(v instanceof Set)return "Set("+v.size+") {"+Array.from(v).slice(0,8).map(function(x){return __fmt(x,d+1)}).join(", ")+"}";' +
      'if(d>2)return Array.isArray(v)?"[\\u2026]":"{\\u2026}";' +
      'if(Array.isArray(v))return "["+v.slice(0,30).map(function(x){return __fmt(x,d+1)}).join(", ")+(v.length>30?", \\u2026":"")+"]";' +
      'var ks=Object.keys(v);var body=ks.slice(0,20).map(function(k){return k+": "+__fmt(v[k],d+1)}).join(", ");' +
      'return "{"+body+(ks.length>20?", \\u2026":"")+"}";' +
      '}catch(e){return "[unserializable]"}}' +
      'function __send(level,args,line,col,stack,file){try{parent.postMessage({source:"cb-console",level:level,' +
      'text:Array.prototype.map.call(args,function(a){return __fmt(a,0)}).join(" "),line:line||0,col:col||0,stack:stack||"",file:file||""},"*")}catch(e){}}' +
      'var __c=window.console||{};["log","info","warn","error","debug"].forEach(function(k){var orig=__c[k];' +
      '__c[k]=function(){__send(k==="debug"?"debug":k,arguments);if(orig)try{orig.apply(__c,arguments)}catch(e){}}});' +
      'window.console=__c;' +
      'window.addEventListener("error",function(e){' +
      'if(e.target&&e.target.tagName&&(e.target.tagName==="SCRIPT"||e.target.tagName==="LINK"||e.target.tagName==="IMG")){' +
      '__send("error",["Failed to load "+e.target.tagName.toLowerCase()+": "+(e.target.src||e.target.href)],0,0,"");return}' +
      'var file=(String(e.filename||"").match(/codebridge\\/(.+)$/)||[])[1]||"";' +
      '__send("error",[e.message],file?(e.lineno||0):Math.max(0,(e.lineno||0)-__OFF),e.colno||0,e.error&&e.error.stack?String(e.error.stack).split("\\n").slice(1,3).join("\\n"):"",file)},true);' +
      'window.addEventListener("unhandledrejection",function(e){var r=e.reason;' +
      '__send("error",["Unhandled promise rejection: "+(r&&r.message?r.message:__fmt(r,0))],0,0,r&&r.stack?String(r.stack).split("\\n").slice(1,3).join("\\n"):"")});' +
      'try{window.localStorage.getItem("__probe")}catch(err){var __mk=function(){var m={};return{getItem:function(k){return k in m?m[k]:null},' +
      'setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]},clear:function(){m={}},key:function(i){return Object.keys(m)[i]||null},' +
      'get length(){return Object.keys(m).length}}};' +
      'try{Object.defineProperty(window,"localStorage",{value:__mk(),configurable:true});' +
      'Object.defineProperty(window,"sessionStorage",{value:__mk(),configurable:true})}catch(e2){}}' +
      '}catch(bootErr){}';
  }

  function libTags(libs, kind) {
    return libs.filter(function (l) { return l.type === kind; })
      .map(function (l) {
        return kind === 'css'
          ? '<link rel="stylesheet" href="' + escapeAttr(l.url) + '">'
          : '<script src="' + escapeAttr(l.url) + '"><\/script>';
      }).join('\n');
  }

  function escapeAttr(s) {
    return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  function activeLibs() {
    let libs = doc.libs.slice();
    if (doc.settings.jsMode === 'jsx') {
      libs = REACT_LIBS.concat(libs, [{ url: 'https://unpkg.com/@babel/standalone/babel.min.js', type: 'js' }]);
    }
    return libs;
  }

  /** Build the preview document; returns { html, offset } where offset is the
   *  number of lines before the user's JavaScript (used to map error lines). */
  function buildPreview(options) {
    options = options || {};
    const libs = options.standalone ? doc.libs.slice() : activeLibs();
    const reset = doc.settings.cssReset === 'normalize' ? MODERN_RESET + '\n' : '';
    const scriptType = doc.settings.jsMode === 'module' ? ' type="module"'
      : doc.settings.jsMode === 'jsx' ? ' type="text/babel" data-type="module"' : '';

    const head = [
      '<!DOCTYPE html>',
      '<html lang="en">',
      '<head>',
      '<meta charset="UTF-8">',
      '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
      '<title>' + escapeAttr(fileName) + '</title>',
    ];
    if (!options.standalone) head.push('<script>' + bridgeScript() + '<\/script>');
    if (doc.head.trim()) head.push(doc.head.trim());
    const cssLibs = libTags(libs, 'css');
    if (cssLibs) head.push(cssLibs);
    head.push('<style>');
    head.push(reset + (doc.css || ''));
    head.push('</style>', '</head>', '<body>');

    const bodyTop = head.join('\n') + '\n' + (doc.html || '') + '\n';
    const jsLibs = libTags(libs, 'js');
    const prefix = bodyTop + (jsLibs ? jsLibs + '\n' : '') + '<script' + scriptType + '>\n';
    const offset = prefix.split('\n').length - 1;
    const full = prefix + (doc.js || '') + '\n<\/script>\n</body>\n</html>';
    return { html: options.standalone ? full : full.replace('__JS_LINE_OFFSET__', String(offset)), offset: offset };
  }

  function run() {
    if (!Object.hasOwn(CodebridgeProject.entries(doc), previewPath)) previewPath = 'index.html';
    const multi = Object.keys(doc.files).length > 0;
    const built = multi ? { html: buildProjectPage(false), offset: 0 } : buildPreview();
    jsLineOffset = built.offset;
    runtimeProblems = [];
    logs = [];
    el.frame.srcdoc = built.html;
    renderConsole();
    renderProblems();
  }

  function scheduleRun() {
    if (!el.autorun.checked) return;
    clearTimeout(runTimer);
    runTimer = setTimeout(run, 550);
  }

  window.addEventListener('message', function (e) {
    const data = e.data;
    if (data && data.source === 'cb-navigate' && e.source === el.frame.contentWindow) {
      if (Object.hasOwn(CodebridgeProject.entries(doc), data.path) && /\.html?$/i.test(data.path)) navigatePreview(data.path, typeof data.hash === 'string' ? data.hash : '');
      return;
    }
    if (!data || data.source !== 'cb-console') return;
    if (e.source !== el.frame.contentWindow) return;
    const sourceFile = typeof data.file === 'string' && Object.hasOwn(CodebridgeProject.entries(doc),data.file) ? data.file : '';
    logs.push({ file: sourceFile, level: data.level, text: String(data.text || ''), line: data.line || 0, col: data.col || 0, stack: data.stack || '' });
    if (logs.length > 400) logs.shift();
    if (data.level === 'error') {
      runtimeProblems.push({
        line: data.line || 0,
        col: data.col || 0,
        severity: 'error',
        message: data.text,
        rule: 'runtime',
        file: sourceFile,
        source: 'js',
      });
      renderProblems();
    }
    renderConsole();
  });

  // ── Diagnostics ────────────────────────────────────────────────────────────

  function lintAll() {
    diagnostics.html = window.CodeLint.html(doc.html);
    diagnostics.css = window.CodeLint.css(doc.css);
    diagnostics.js = window.CodeLint.js(doc.js);
    Object.keys(diagnostics).filter(key => key.startsWith('file:')).forEach(key => delete diagnostics[key]);
    Object.entries(doc.files).forEach(([name,text]) => { const language = CodebridgeProject.language(name); diagnostics['file:' + name] = window.CodeLint[language] ? window.CodeLint[language](text) : []; });
    Object.keys(diagnostics).forEach(function (lang) {
      if (editors[lang]) editors[lang].setMarkers(diagnostics[lang]);
    });
    renderProblems();
  }

  function scheduleLint() {
    clearTimeout(lintTimer);
    lintTimer = setTimeout(lintAll, 320);
  }

  function labelFor(lang) {
    const f = FILES.filter(function (x) { return x.lang === lang; })[0];
    return f ? f.label : lang.startsWith('file:') ? lang.slice(5) : lang;
  }

  function allProblems() {
    const out = [];
    Object.keys(diagnostics).forEach(function (lang) {
      diagnostics[lang].forEach(function (d) { out.push({ lang: lang, d: d }); });
    });
    runtimeProblems.forEach(function (d) { out.push({ lang: d.file ? fileKey(d.file) : 'js', d: d, runtime: true }); });
    return out;
  }

  function renderProblems() {
    const items = allProblems();
    const errors = items.filter(function (p) { return p.d.severity === 'error'; }).length;
    const warnings = items.filter(function (p) { return p.d.severity === 'warning'; }).length;

    el.problems.innerHTML = items.length ? items.map(function (p, i) {
      const icon = p.d.severity === 'error' ? '✕' : p.d.severity === 'warning' ? '!' : 'i';
      const where = p.d.line ? labelFor(p.lang) + ':' + p.d.line : labelFor(p.lang);
      return '<li class="problem sev-' + p.d.severity + '" data-i="' + i + '">' +
        '<span class="problem-icon">' + icon + '</span>' +
        '<span class="problem-msg">' + escapeHtml(p.d.message) +
        (p.d.rule ? '<span class="problem-rule">' + escapeHtml(p.d.rule) + '</span>' : '') + '</span>' +
        '<span class="problem-where">' + escapeHtml(where) + '</span></li>';
    }).join('') : '<li class="dock-empty"><strong>No problems found.</strong> HTML, CSS and JavaScript all parse cleanly.</li>';

    el.problems.querySelectorAll('.problem').forEach(function (row) {
      row.addEventListener('click', function () {
        const p = items[parseInt(row.dataset.i, 10)];
        if (!p) return;
        setActive(p.lang);
        if (p.d.line && editors[p.lang]) editors[p.lang].revealLine(p.d.line, p.d.col);
      });
    });

    el.problemsCount.textContent = String(items.length);
    el.problemsCount.className = 'dock-count' + (errors ? ' has-error' : warnings ? ' has-warn' : '');
    el.statusErrors.textContent = errors + (errors === 1 ? ' error' : ' errors');
    el.statusWarnings.textContent = warnings + (warnings === 1 ? ' warning' : ' warnings');
    const signature = JSON.stringify(items.filter(p => p.d.severity === 'error').map(p => [p.lang,p.d.line,p.d.message]));
    if (errors && signature !== lastProblemErrors) {
      if (document.body.dataset.workspaceView === 'preview') setWorkspaceView('split');
      switchDock('problems');
    }
    lastProblemErrors = signature;
    el.statusErrors.classList.toggle('is-clean', errors === 0);
    el.statusWarnings.classList.toggle('is-clean', warnings === 0);

    FILES.forEach(function (f) {
      const tab = document.querySelector('.filetab[data-lang="' + f.lang + '"]');
      const badge = tab && tab.querySelector('.tab-badge');
      if (!badge) return;
      const list = (diagnostics[f.lang] || []).concat(f.lang === 'js' ? runtimeProblems.filter(problem => !problem.file || problem.file === 'script.js') : []);
      const e = list.filter(function (d) { return d.severity === 'error'; }).length;
      const w = list.filter(function (d) { return d.severity === 'warning'; }).length;
      badge.hidden = !(e || w);
      badge.textContent = String(e || w);
      badge.className = 'tab-badge' + (e ? '' : ' is-warn');
    });
  }

  function renderConsole() {
    el.console.innerHTML = logs.length ? logs.map(function (log, i) {
      const where = log.line ? (log.file || 'script.js') + ':' + log.line : '';
      return '<li class="logline level-' + (log.level === 'warn' ? 'warn' : log.level) + '" data-i="' + i + '">' +
        '<span class="log-badge">' + log.level + '</span>' +
        '<span class="log-body">' + escapeHtml(log.text) +
        (log.stack ? '<span class="log-stack">' + escapeHtml(log.stack) + '</span>' : '') + '</span>' +
        (where ? '<span class="log-where" data-file="' + escapeHtml(log.file || 'script.js') + '" data-line="' + log.line + '">' + escapeHtml(where) + '</span>' : '') + '</li>';
    }).join('') : '<li class="dock-empty">Nothing logged yet. <code>console.log()</code> from the preview shows up here.</li>';

    el.console.querySelectorAll('.log-where').forEach(function (link) {
      link.addEventListener('click', function () {
        const key=fileKey(link.dataset.file || 'script.js');setActive(key);
        if(editors[key])editors[key].revealLine(parseInt(link.dataset.line, 10) || 1, 1);
      });
    });

    const errorCount = logs.filter(function (l) { return l.level === 'error'; }).length;
    el.consoleCount.textContent = String(logs.length);
    el.consoleCount.className = 'dock-count' + (errorCount ? ' has-error' : '');
    if (el.console.lastElementChild) el.console.parentNode.scrollTop = el.console.parentNode.scrollHeight;
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // ── Editors ────────────────────────────────────────────────────────────────

  function setActive(lang) {
    if (lang.startsWith('file:')) ensureFileEditor(lang.slice(5));
    activeLang = lang;
    selectedPath = ({html:'index.html',css:'style.css',js:'script.js'})[lang] || (lang.startsWith('file:') ? lang.slice(5) : selectedPath);
    const extraTab = document.getElementById('extra-file-tab');
    extraTab.hidden = !lang.startsWith('file:'); extraTab.textContent = lang.startsWith('file:') ? lang.slice(5) : '';
    if (/\.html?$/i.test(selectedPath) && (lang === 'html' || lang.startsWith('file:')) && previewPath !== selectedPath) navigatePreview(selectedPath);
    renderProjectTree();
    el.libsPane.hidden = true;
    el.stack.hidden = false;
    Object.keys(editors).forEach(function (k) {
      editors[k].el.classList.toggle('is-active', k === lang);
    });
    document.querySelectorAll('.filetab').forEach(function (t) {
      t.classList.toggle('is-active', t.dataset.lang === lang);
    });
    el.statusLang.textContent = lang.startsWith('file:') ? CodebridgeProject.language(lang.slice(5)).toUpperCase() : lang === 'head' ? 'HEAD' : lang.toUpperCase();
    if (editors[lang]) {
      editors[lang].focus();
      el.statusLines.textContent = editors[lang].lineCount() + ' lines';
    }
  }

  function showLibs() {
    activeLang = 'libs';
    el.stack.hidden = true;
    el.libsPane.hidden = false;
    document.querySelectorAll('.filetab').forEach(function (t) {
      t.classList.toggle('is-active', t.dataset.pane === 'libs');
    });
    el.statusLang.textContent = 'LIBRARIES';
  }

  function fileKey(name) { return name==='index.html'?'html':name==='style.css'?'css':name==='script.js'?'js':'file:'+name; }

  function toggleExplorer(open) {
    document.getElementById('project-explorer').hidden = !open;
    document.getElementById('btn-files').setAttribute('aria-expanded', String(open));
  }

  function renderProjectTree() {
    const tree = document.getElementById('project-tree'); if (!tree) return;
    tree.replaceChildren();
    const entries = CodebridgeProject.entries(doc), folders = CodebridgeProject.directories(doc);
    [...new Set([...folders,...Object.keys(entries)])].sort().forEach(name => {
      const button = document.createElement('button'); button.type = 'button'; button.dataset.path = name;
      button.className = 'project-file' + (selectedPath === name ? ' is-active' : '');
      button.style.paddingLeft = (8 + name.split('/').length * 9) + 'px';
      button.textContent = (folders.has(name) ? '▸ ' : '') + name.split('/').pop(); button.title = name;
      button.setAttribute('aria-label', (folders.has(name) ? 'Folder ' : 'Open ') + name);
      button.addEventListener('click', () => {
        selectedPath = name; document.getElementById('project-path').value = name;
        if (!folders.has(name)) setActive(fileKey(name));
        else renderProjectTree();
      }); tree.appendChild(button);
    });
  }

  function ensureFileEditor(name) {
    const key = 'file:' + name; if (editors[key] || !Object.hasOwn(doc.files,name)) return;
    editors[key] = window.CodeEditor.create({ host:el.stack, language:CodebridgeProject.language(name), value:doc.files[name], onRun:run,
      onChange:value => { doc.files[name] = value; el.statusLines.textContent=editors[key].lineCount()+' lines'; scheduleLint(); scheduleRun(); scheduleSave(); },
      onCursor:cursor => { el.statusPos.textContent = 'Ln ' + cursor.line + ', Col ' + cursor.col; },
    });
    editors[key].setMarkers(diagnostics[key] || []);
  }

  function syncProjectEditors(mapping) {
    const prior = activeLang.startsWith('file:') ? activeLang.slice(5) : null;
    Object.keys(editors).filter(key => key.startsWith('file:')).forEach(key => {
      if (!Object.hasOwn(doc.files,key.slice(5))) { editors[key].el.remove(); delete editors[key]; }
      else editors[key].setValue(doc.files[key.slice(5)],true);
    });
    FILES.forEach(file => { if(editors[file.lang]) editors[file.lang].setValue(doc[file.lang],true); });
    if (prior && !Object.hasOwn(doc.files,prior)) setActive(mapping && mapping.has(prior) ? 'file:' + mapping.get(prior) : 'html');
    renderProjectTree(); renderPreviewPages();
  }

  function renderPreviewPages() {
    const select = document.getElementById('preview-page');
    const pages = Object.keys(CodebridgeProject.entries(doc)).filter(name => /\.html?$/i.test(name));
    if (!pages.includes(previewPath)) { previewPath = 'index.html'; previewHash = ''; }
    select.replaceChildren();pages.forEach(name => { const option=document.createElement('option');option.value=name;option.textContent=name;select.appendChild(option); });select.value=previewPath;
    document.getElementById('preview-page-back').disabled = !previewHistory.some(item=>pages.includes(item.path));
  }

  function navigatePreview(name,hash='',push=true) {
    if (!Object.hasOwn(CodebridgeProject.entries(doc),name) || !/\.html?$/i.test(name)) return;
    if (push && (name !== previewPath || hash !== previewHash)) previewHistory.push({path:previewPath,hash:previewHash});
    previewPath=name;previewHash=hash;renderPreviewPages();run();
  }

  function projectChanged(mapping) {
    syncProjectEditors(mapping);lintAll();scheduleSave();run();
    if(terminalCwd&&!CodebridgeProject.directories(doc).has(terminalCwd))terminalCwd='';
  }

  document.getElementById('btn-files').addEventListener('click',()=>toggleExplorer(document.getElementById('project-explorer').hidden));
  function projectAction(action) {
    try { action();document.getElementById('project-file-status').textContent=''; }
    catch(error){document.getElementById('project-file-status').textContent=error.message;}
  }
  ['page','file','folder'].forEach(kind=>document.getElementById('project-new-'+kind).addEventListener('click',()=>projectAction(()=>{
    let name=document.getElementById('project-path').value.trim();if(!name)throw new Error('Enter a file or folder path first.');if(kind==='page'&&!/\.html?$/i.test(name))name+='.html';
    name=CodebridgeProject.create(doc,name,kind==='folder');
    if(kind==='page')CodebridgeProject.write(doc,name,CodebridgeProject.starter(name));
    selectedPath=name;projectChanged();if(kind!=='folder')setActive('file:'+name);
  })));
  document.getElementById('project-rename').addEventListener('click',()=>projectAction(()=>{
    const destination=document.getElementById('project-path').value.trim(),mapping=CodebridgeProject.move(doc,selectedPath,destination);
    selectedPath=destination;if(mapping.has(previewPath))previewPath=mapping.get(previewPath);projectChanged(mapping);
  }));
  document.getElementById('project-delete').addEventListener('click',async()=>{
    const name=selectedPath;
    if(CodebridgeProject.CORE.includes(name)){document.getElementById('project-file-status').textContent='Keep the entry files; create another page or clear their contents.';return;}
    if(!await MoreDialog.confirm('Delete '+name+' and any files inside it?'))return;
    projectAction(()=>{CodebridgeProject.remove(doc,name);selectedPath='index.html';projectChanged();});
  });
  document.getElementById('preview-page').addEventListener('change',event=>navigatePreview(event.target.value));
  document.getElementById('preview-page-back').addEventListener('click',()=>{
    let item;do{item=previewHistory.pop();}while(item&&!Object.hasOwn(CodebridgeProject.entries(doc),item.path));
    if(item)navigatePreview(item.path,item.hash,false);
  });

  document.getElementById('btn-project-terminal').addEventListener('click',()=>{
    document.getElementById('project-terminal').hidden=false;document.getElementById('terminal-input').focus();
  });
  document.getElementById('terminal-close').addEventListener('click',()=>document.getElementById('project-terminal').hidden=true);
  document.getElementById('terminal-form').addEventListener('submit',event=>{
    event.preventDefault();const input=document.getElementById('terminal-input'),command=input.value.trim(),output=document.getElementById('terminal-output');if(!command)return;
    output.textContent+='\n/project'+(terminalCwd?'/'+terminalCwd:'')+' ❯ '+command+'\n';input.value='';
    try{const result=CodebridgeProject.command(doc,command,terminalCwd);terminalCwd=result.cwd;if(result.clear)output.textContent='';else output.textContent+=result.output+'\n';if(result.changed){toggleExplorer(true);projectChanged();}}
    catch(error){output.textContent+=error.message+'\n';}
    if(output.textContent.length>40000)output.textContent=output.textContent.slice(-40000);output.scrollTop=output.scrollHeight;
  });

  function buildEditors() {
    FILES.forEach(function (f) {
      editors[f.lang] = window.CodeEditor.create({
        host: el.stack,
        language: f.lang === 'head' ? 'html' : f.lang,
        value: doc[f.lang] || '',
        onRun: run,
        onChange: function (value) {
          doc[f.lang] = value;
          el.statusLines.textContent = editors[f.lang].lineCount() + ' lines';
          scheduleLint();
          scheduleRun();
          scheduleSave();
        },
        onCursor: async function (c) {
          el.statusPos.textContent = 'Ln ' + c.line + ', Col ' + c.col + (c.selection ? ' (' + c.selection + ' selected)' : '');
        },
      });
    });
    setActive('html');
  }

  // ── Libraries pane ─────────────────────────────────────────────────────────

  function renderLibs() {
    el.libPresets.innerHTML = LIB_PRESETS.map(function (p, i) {
      return '<button type="button" class="chip" data-preset="' + i + '">+ ' + escapeHtml(p.name) + '</button>';
    }).join('');
    el.libPresets.querySelectorAll('[data-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const preset = LIB_PRESETS[parseInt(btn.dataset.preset, 10)];
        addLib(preset.url, preset.type);
      });
    });

    el.libList.innerHTML = doc.libs.length ? doc.libs.map(function (lib, i) {
      return '<li><span class="lib-kind">' + lib.type + '</span>' +
        '<span class="lib-url" title="' + escapeAttr(lib.url) + '">' + escapeHtml(lib.url) + '</span>' +
        '<button type="button" class="icon-btn" data-remove="' + i + '" title="Remove">✕</button></li>';
    }).join('') : '<li class="lib-empty">No libraries yet — the preview runs plain HTML, CSS and JavaScript.</li>';

    el.libList.querySelectorAll('[data-remove]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        doc.libs.splice(parseInt(btn.dataset.remove, 10), 1);
        renderLibs();
        scheduleSave();
        run();
      });
    });

    el.libsCount.hidden = !doc.libs.length;
    el.libsCount.textContent = String(doc.libs.length);
    el.jsMode.value = doc.settings.jsMode;
    el.cssReset.value = doc.settings.cssReset;
  }

  async function addLib(url, type) {
    url = (url || '').trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) {
      await MoreDialog.alert('Library URLs must start with http:// or https://');
      return;
    }
    const kind = type || (/\.css(\?|$)/i.test(url) ? 'css' : 'js');
    if (doc.libs.some(function (l) { return l.url === url; })) return;
    doc.libs.push({ url: url, type: kind });
    renderLibs();
    scheduleSave();
    run();
  }

  // ── Templates ──────────────────────────────────────────────────────────────

  const TEMPLATES = window.CodebridgeTemplates || [];

  function renderTemplates() {
    el.templateGrid.innerHTML = TEMPLATES.map(function (t, i) {
      return '<button type="button" class="template-card" data-i="' + i + '">' +
        '<span class="template-name">' + escapeHtml(t.name) + '</span>' +
        '<span class="template-desc">' + escapeHtml(t.desc) + '</span>' +
        '<span class="template-tag">' + escapeHtml(t.tag) + '</span></button>';
    }).join('');
    el.templateGrid.querySelectorAll('.template-card').forEach(function (card) {
      card.addEventListener('click', function () {
        applyTemplate(TEMPLATES[parseInt(card.dataset.i, 10)]);
      });
    });
  }

  async function applyTemplate(tpl) {
    if (!tpl) return;
    const hasWork = (doc.html + doc.css + doc.js).trim().length > 40;
    if (hasWork && !await MoreDialog.confirm('Replace the current code with the "' + tpl.name + '" template?')) return;
    doc.html = tpl.html || '';
    doc.css = tpl.css || '';
    doc.js = tpl.js || '';
    doc.head = tpl.head || '';
    doc.libs = (tpl.libs || []).map(function (l) { return { url: l.url, type: l.type }; });
    doc.settings.jsMode = (tpl.settings && tpl.settings.jsMode) || 'classic';
    doc.settings.cssReset = (tpl.settings && tpl.settings.cssReset) || 'none';
    FILES.forEach(function (f) { editors[f.lang].setValue(doc[f.lang], true); });
    renderLibs();
    el.templateModal.hidden = true;
    setActive('html');
    lintAll();
    run();
    scheduleSave();
  }

  // ── Export ─────────────────────────────────────────────────────────────────

  function safeName() {
    return (fileName || 'snippet').trim().replace(/[^\w\-]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'snippet';
  }

  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  function standaloneHtml() {
    if (Object.keys(doc.files).length) return buildProjectPage(true);
    return buildPreview({ standalone: true }).html;
  }

  function coreProjectFiles() {
    const libs = doc.libs.slice();
    const head = [
      '<!DOCTYPE html>',
      '<html lang="en">',
      '<head>',
      '<meta charset="UTF-8">',
      '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
      '<title>' + escapeAttr(fileName) + '</title>',
    ];
    if (doc.head.trim()) head.push(doc.head.trim());
    const cssLibs = libTags(libs, 'css');
    if (cssLibs) head.push(cssLibs);
    head.push('<link rel="stylesheet" href="style.css">', '</head>', '<body>');
    const jsLibs = libTags(libs, 'js');
    const type = doc.settings.jsMode === 'module' ? ' type="module"' : '';
    const html = head.join('\n') + '\n' + (doc.html || '') + '\n' +
      (jsLibs ? jsLibs + '\n' : '') + '<script' + type + ' src="script.js"><\/script>\n</body>\n</html>\n';
    const css = (doc.settings.cssReset === 'normalize' ? MODERN_RESET + '\n\n' : '') + (doc.css || '') + '\n';
    return [
      { name: 'index.html', text: html },
      { name: 'style.css', text: css },
      { name: 'script.js', text: (doc.js || '') + '\n' },
    ];
  }

  function projectFiles() {
    return coreProjectFiles().concat(Object.entries(doc.files).map(([name,text]) => ({ name, text })));
  }

  function buildProjectPage(standalone) {
    const files = Object.fromEntries(projectFiles().map(file => [file.name,file.text]));
    return CodebridgeProject.compile(files[previewPath] || files['index.html'], files, previewPath, {
      bridge: standalone ? '' : bridgeScript().replace('__JS_LINE_OFFSET__', '0'),
      navigation: !standalone, hash: previewHash,
      libraries: previewPath === 'index.html' ? [] : standalone ? doc.libs : activeLibs(),
    });
  }

  // Minimal store-only ZIP writer so exports need no dependencies.
  const CRC_TABLE = (function () {
    const table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
    return table;
  })();

  function crc32(bytes) {
    let crc = -1;
    for (let i = 0; i < bytes.length; i++) crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ bytes[i]) & 0xFF];
    return (crc ^ -1) >>> 0;
  }

  function zipBlob(files) {
    const encoder = new TextEncoder();
    const chunks = [];
    const central = [];
    let offset = 0;

    files.forEach(function (file) {
      const nameBytes = encoder.encode(file.name);
      const data = encoder.encode(file.text);
      const sum = crc32(data);
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true);
      local.setUint16(8, 0, true);
      local.setUint16(10, 0, true);
      local.setUint16(12, 33, true);
      local.setUint32(14, sum, true);
      local.setUint32(18, data.length, true);
      local.setUint32(22, data.length, true);
      local.setUint16(26, nameBytes.length, true);
      local.setUint16(28, 0, true);
      chunks.push(new Uint8Array(local.buffer), nameBytes, data);

      const dir = new DataView(new ArrayBuffer(46));
      dir.setUint32(0, 0x02014b50, true);
      dir.setUint16(4, 20, true);
      dir.setUint16(6, 20, true);
      dir.setUint16(8, 0x0800, true);
      dir.setUint16(10, 0, true);
      dir.setUint16(12, 0, true);
      dir.setUint16(14, 33, true);
      dir.setUint32(16, sum, true);
      dir.setUint32(20, data.length, true);
      dir.setUint32(24, data.length, true);
      dir.setUint16(28, nameBytes.length, true);
      dir.setUint32(42, offset, true);
      central.push(new Uint8Array(dir.buffer), nameBytes);
      offset += 30 + nameBytes.length + data.length;
    });

    const centralSize = central.reduce(function (n, c) { return n + c.length; }, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, centralSize, true);
    end.setUint32(16, offset, true);
    return new Blob(chunks.concat(central, [new Uint8Array(end.buffer)]), { type: 'application/zip' });
  }

  function doExport(kind) {
    el.exportMenu.hidden = true;
    if (kind === 'html') {
      download(new Blob([standaloneHtml()], { type: 'text/html' }), safeName() + '.html');
    } else if (kind === 'zip') {
      download(zipBlob(projectFiles()), safeName() + '.zip');
    } else if (kind === 'copy') {
      navigator.clipboard.writeText(standaloneHtml()).then(function () {
        flashStatus('Copied');
      }, async function () {
        await MoreDialog.alert('Clipboard is blocked — use "Single HTML file" instead.');
      });
    } else if (kind === 'tab') {
      const blob = new Blob([standaloneHtml()], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
      setTimeout(function () { URL.revokeObjectURL(url); }, 20000);
    }
  }

  // ── Save ───────────────────────────────────────────────────────────────────

  function snapshot() { return JSON.stringify({ data: doc, name: fileName }); }

  function localBackupError() {
    document.getElementById('draft-local-status').textContent = 'Local backup unavailable';
  }

  function persistDraft() {
    clearTimeout(draftTimer);
    if (!draftKey || savedVersion === editVersion) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify({ version: 1, updatedAt: Date.now(), content: snapshot(), base: cloudBaseline }));
      document.getElementById('draft-local-status').textContent = '';
    } catch (_) { localBackupError(); }
  }

  function clearAcknowledgedDraft() {
    if (!draftKey || savedVersion !== editVersion) return;
    clearTimeout(draftTimer);
    try {
      localStorage.removeItem(draftKey);
      if (restoredDraft && localStorage.getItem(restoredDraft.key) === restoredDraft.raw) localStorage.removeItem(restoredDraft.key);
      restoredDraft = null;
    } catch (_) { localBackupError(); }
  }

  async function findDraft() {
    cloudBaseline = snapshot();
    try {
      let account = TOKEN;
      try {
        const part = TOKEN.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        const payload = JSON.parse(atob(part));
        if (payload.sub != null) account = 'user:' + String(payload.sub);
      } catch (_) {}
      const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(API + '\n' + account));
      const scope = Array.from(new Uint8Array(bytes)).map(b => b.toString(16).padStart(2, '0')).join('');
      draftPrefix = 'more.codebridge.draft.v1:' + scope + ':' + encodeURIComponent(fileId) + ':';
      draftKey = draftPrefix + crypto.randomUUID();
      const candidates = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i); if (!key || !key.startsWith(draftPrefix)) continue;
        try {
          const raw = localStorage.getItem(key), record = JSON.parse(raw), content = JSON.parse(record.content);
          if (record.version !== 1 || !content.data || typeof content.name !== 'string' || !Number.isFinite(record.updatedAt)) continue;
          if (record.content === cloudBaseline) continue;
          candidates.push({ key: key, raw: raw, record: record, content: content });
        } catch (_) {}
      }
      recovery = candidates.sort((a, b) => b.record.updatedAt - a.record.updatedAt)[0] || null;
      if (recovery) {
        const changed = recovery.record.base !== cloudBaseline;
        document.getElementById('draft-recovery-text').textContent = 'Unsaved local draft from ' + new Date(recovery.record.updatedAt).toLocaleString() + (changed ? '. The cloud version has changed since this draft.' : '.');
        document.getElementById('draft-recovery').hidden = false;
      }
    } catch (_) { localBackupError(); }
  }

  document.getElementById('btn-restore-draft').addEventListener('click', async function () {
    if (!recovery) return;
    if (editVersion !== savedVersion && !await MoreDialog.confirm('Replace your current unsaved edits with the recovered draft?')) return;
    if (editVersion !== savedVersion) { persistDraft(); draftKey = draftPrefix + crypto.randomUUID(); }
    restoredDraft = recovery;
    doc = normalize(recovery.content.data); syncProjectEditors(); fileName = recovery.content.name; el.title.value = fileName;
    FILES.forEach(function (file) { editors[file.lang].setValue(doc[file.lang], true); });
    renderLibs(); el.autorun.checked = doc.settings.autoRun; lintAll(); run();
    recovery = null; document.getElementById('draft-recovery').hidden = true;
    scheduleSave(); persistDraft();
  });
  document.getElementById('btn-discard-draft').addEventListener('click', function () {
    if (!recovery) return;
    try { if (localStorage.getItem(recovery.key) === recovery.raw) localStorage.removeItem(recovery.key); }
    catch (_) { localBackupError(); return; }
    recovery = null; document.getElementById('draft-recovery').hidden = true;
  });
  window.addEventListener('pagehide', persistDraft);

  function renderSaveStatus() {
    el.status.textContent = saveFailed ? 'Save failed' : savedVersion === editVersion ? 'Saved' : savePromise ? 'Saving…' : 'Unsaved changes';
    el.status.className = 'status' + (saveFailed ? ' error' : savedVersion !== editVersion ? ' saving' : '');
    document.getElementById('btn-retry-save').hidden = !saveFailed;
  }

  function flashStatus(text) {
    const flash = ++statusFlash;
    el.status.textContent = text;
    setTimeout(function () { if (flash === statusFlash) renderSaveStatus(); }, 1400);
  }

  function scheduleSave() {
    editVersion++;
    clearTimeout(draftTimer); draftTimer = setTimeout(persistDraft, 200);
    clearTimeout(saveTimer);
    renderSaveStatus();
    saveTimer = setTimeout(save, 900);
  }

  function save() {
    clearTimeout(saveTimer);
    if (!fileId || savedVersion === editVersion) return Promise.resolve(true);
    if (savePromise) { saveQueued = true; return savePromise; }
    saveFailed = false;
    savePromise = (async function () {
      do {
        saveQueued = false;
        const version = editVersion;
        const body = JSON.stringify({ data: doc, name: fileName });
        const controller = new AbortController();
        const timeout = setTimeout(function () { controller.abort(); }, 15000);
        try {
          const response = await fetch(API + '/files/' + fileId, {
            method: 'PUT',
            headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
            body: body, signal: controller.signal,
          });
          if (!response.ok) throw new Error('save failed');
          savedVersion = version;
          cloudBaseline = body;
          clearAcknowledgedDraft();
        } catch (_) {
          saveFailed = true;
          persistDraft();
          return false;
        } finally { clearTimeout(timeout); }
        renderSaveStatus();
      } while (savedVersion !== editVersion);
      harvestSpine();
      return true;
    })().finally(function () {
      savePromise = null;
      renderSaveStatus();
      if (saveQueued && savedVersion !== editVersion) saveTimer = setTimeout(save, 900);
    });
    renderSaveStatus();
    return savePromise;
  }

  document.getElementById('btn-retry-save').addEventListener('click', save);
  window.addEventListener('online', function () { if (savedVersion !== editVersion) save(); });
  window.addEventListener('beforeunload', function (event) {
    if (savedVersion === editVersion) return;
    persistDraft();
    event.preventDefault(); event.returnValue = '';
  });

  // ── Brand spine ────────────────────────────────────────────────────────────

  async function harvestSpine() {
    if (!window.moreSpine) return;
    if (moreSpine.recordColor && doc.css) {
      const seen = {};
      const re = /#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\b/g;
      let m;
      while ((m = re.exec(doc.css))) {
        let hex = '#' + m[1].toLowerCase();
        if (hex.length === 4) hex = '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
        if (!seen[hex]) { seen[hex] = 1; moreSpine.recordColor(hex); }
      }
    }
    if (moreSpine.recordFont && doc.css) {
      const seenFont = {};
      const re = /font-family\s*:\s*([^;{}]+)/gi;
      let m;
      while ((m = re.exec(doc.css))) {
        const stack = m[1].trim().replace(/['"]/g, '');
        if (stack && !seenFont[stack]) { seenFont[stack] = 1; moreSpine.recordFont(stack); }
      }
    }
    if (moreSpine.harvestAssetsFromText) {
      try { await moreSpine.harvestAssetsFromText((doc.html || '') + '\n' + (doc.css || '')); } catch (_) {}
    }
    mountSpine();
  }

  function mountSpine() {
    const host = document.getElementById('spine-cb-bar');
    if (!host || !window.moreSpine) return;
    // Keep the same slots. Clearing the bar on every save collapsed it and
    // shoved the editor up, then the chips came back and shoved it down.
    let colors = host.querySelector('[data-spine-slot="colors"]');
    let fonts = host.querySelector('[data-spine-slot="fonts"]');
    let assets = host.querySelector('[data-spine-slot="assets"]');
    if (!colors || !fonts || !assets) {
      host.innerHTML = '';
      colors = document.createElement('div');
      fonts = document.createElement('div');
      assets = document.createElement('div');
      colors.setAttribute('data-spine-slot', 'colors');
      fonts.setAttribute('data-spine-slot', 'fonts');
      assets.setAttribute('data-spine-slot', 'assets');
      host.appendChild(colors);
      host.appendChild(fonts);
      host.appendChild(assets);
    }
    if (moreSpine.mountFrequentColors) {
      moreSpine.mountFrequentColors(colors, function (hex) {
        setActive('css');
        editors.css.insert(hex);
      }, { label: 'Colors', limit: 10, margin: '0' });
    }
    if (moreSpine.mountFrequentFonts) {
      moreSpine.mountFrequentFonts(fonts, function (stack) {
        setActive('css');
        editors.css.insert('font-family: ' + stack + ';\n');
      }, { label: 'Fonts', limit: 6, margin: '0' });
    }
    if (moreSpine.mountFrequentAssets) {
      moreSpine.mountFrequentAssets(assets, function (item) {
        if (!item || !item.url) return;
        setActive('html');
        editors.html.insert('<img src="' + item.url + '" alt="' + String(item.name || '').replace(/"/g, '') + '">\n');
      }, { label: 'Assets', limit: 6, thumbSize: 32, margin: '0', quiet: true });
    }
  }

  // ── Wiring ─────────────────────────────────────────────────────────────────

  document.querySelectorAll('.filetab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      if (tab.dataset.pane === 'libs') showLibs();
      else setActive(tab.dataset.lang);
    });
  });

  document.getElementById('tab-problems').addEventListener('click', function () { switchDock('problems'); });
  document.getElementById('tab-console').addEventListener('click', function () { switchDock('console'); });
  document.getElementById('btn-clear-console').addEventListener('click', function () {
    logs = [];
    renderConsole();
  });
  document.getElementById('btn-dock-toggle').addEventListener('click', function () {
    setDockExpanded(el.dock.classList.contains('is-collapsed'));
  });

  function setDockExpanded(expanded) {
    el.dock.classList.toggle('is-collapsed', !expanded);
    const button = document.getElementById('btn-dock-toggle');
    button.textContent = expanded ? '▾' : '▴';
    button.setAttribute('aria-expanded', String(expanded));
    button.setAttribute('aria-label', expanded ? 'Hide diagnostics' : 'Show diagnostics');
    button.title = expanded ? 'Hide diagnostics' : 'Show diagnostics';
  }

  function switchDock(name) {
    dockTab = name;
    setDockExpanded(true);
    document.getElementById('btn-clear-console').hidden = name !== 'console';
    document.getElementById('tab-problems').classList.toggle('is-active', name === 'problems');
    document.getElementById('tab-console').classList.toggle('is-active', name === 'console');
    el.problems.hidden = name !== 'problems';
    el.console.hidden = name !== 'console';
  }

  const toolsMenu = document.getElementById('tools-menu');
  function setWorkspaceView(view) {
    document.body.dataset.workspaceView = view;
    document.getElementById('btn-return-split').hidden = view === 'split';
    toolsMenu.open = false;
    window.dispatchEvent(new Event('resize'));
    reportPreviewSize();
  }
  document.querySelectorAll('[data-workspace-view]').forEach(button => button.addEventListener('click', () => setWorkspaceView(button.dataset.workspaceView)));
  document.getElementById('btn-return-split').addEventListener('click', () => setWorkspaceView('split'));
  document.getElementById('btn-runtime-settings').addEventListener('click', showLibs);
  document.getElementById('btn-brand-tools').addEventListener('click', function () {
    const bar = document.getElementById('spine-cb-bar'); bar.hidden = !bar.hidden;
    this.setAttribute('aria-expanded', String(!bar.hidden));
  });
  toolsMenu.addEventListener('toggle', () => {
    if (toolsMenu.open) {
      el.exportMenu.hidden = true;
      toolsMenu.style.setProperty('--cb-tools-top', (document.querySelector('.topbar').getBoundingClientRect().bottom + 4) + 'px');
    }
  });
  toolsMenu.addEventListener('click', event => { if (event.target.closest('button')) toolsMenu.open = false; });
  document.addEventListener('click', event => { if (!toolsMenu.contains(event.target)) toolsMenu.open = false; });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (toolsMenu.open) { toolsMenu.open = false; toolsMenu.querySelector('summary').focus(); }
    if (!el.exportMenu.hidden) { el.exportMenu.hidden = true; document.getElementById('btn-export').focus(); }
  });

  document.getElementById('btn-run').addEventListener('click', run);
  document.getElementById('btn-reload').addEventListener('click', run);
  document.getElementById('btn-popout').addEventListener('click', function () { doExport('tab'); });
  document.getElementById('btn-back').addEventListener('click', async function () {
    if (await save()) location.href = 'dashboard.html#codebridge';
  });

  document.getElementById('btn-tidy').addEventListener('click', function () {
    const lang = activeLang.startsWith('file:') ? CodebridgeProject.language(activeLang.slice(5)) : activeLang === 'head' ? 'html' : activeLang;
    if (!editors[activeLang]) return;
    const tidy = window.CodeEditor.tidy(lang, editors[activeLang].getValue());
    editors[activeLang].setValue(tidy);
    if (activeLang.startsWith('file:')) CodebridgeProject.write(doc, activeLang.slice(5), tidy); else doc[activeLang] = tidy;
    lintAll();
    scheduleRun();
    scheduleSave();
  });

  const libraryBtn = document.getElementById('btn-library');
  if (libraryBtn) {
    libraryBtn.addEventListener('click', function () {
      if (!window.MoreLibrary) return;
      MoreLibrary.open({
        onPick: async function (item) {
          const ed = editors[activeLang];
          if (!ed) return;
          if (item.kind === 'video') {
            const src = String(item.src || '');
            const poster = String(item.poster || '');
            const tag = activeLang === 'css'
              ? '/* ' + src + ' */\n'
              : '<video src="' + src + '" poster="' + poster + '" controls playsinline></video>\n';
            ed.insert(tag);
            return;
          }
          let src = item.src;
          try {
            const data = await MoreLibrary.toDataUrl(item, 500000);
            if (data) src = data;
          } catch (_) {}
          const alt = String(item.name || 'Library').replace(/"/g, '');
          const tag = activeLang === 'css'
            ? 'background-image: url("' + src + '");\n'
            : '<img src="' + src + '" alt="' + alt + '">\n';
          ed.insert(tag);
        },
      });
    });
  }

  document.getElementById('btn-template').addEventListener('click', function () {
    el.templateModal.hidden = false;
  });
  document.getElementById('template-close').addEventListener('click', function () {
    el.templateModal.hidden = true;
  });
  el.templateModal.addEventListener('click', function (e) {
    if (e.target === el.templateModal) el.templateModal.hidden = true;
  });

  document.getElementById('btn-export').addEventListener('click', function (e) {
    e.stopPropagation();
    toolsMenu.open = false;
    el.exportMenu.hidden = !el.exportMenu.hidden;
  });
  el.exportMenu.querySelectorAll('[data-export]').forEach(function (btn) {
    btn.addEventListener('click', function () { doExport(btn.dataset.export); });
  });
  document.addEventListener('click', function (e) {
    if (!el.exportMenu.hidden && !e.target.closest('.menu-wrap')) el.exportMenu.hidden = true;
  });

  el.autorun.addEventListener('change', function () {
    doc.settings.autoRun = el.autorun.checked;
    if (el.autorun.checked) run();
    scheduleSave();
  });
  el.jsMode.addEventListener('change', function () {
    doc.settings.jsMode = el.jsMode.value;
    scheduleSave();
    run();
  });
  el.cssReset.addEventListener('change', function () {
    doc.settings.cssReset = el.cssReset.value;
    scheduleSave();
    run();
  });
  document.getElementById('lib-add-btn').addEventListener('click', function () {
    const input = document.getElementById('lib-url');
    addLib(input.value);
    input.value = '';
  });
  document.getElementById('lib-url').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') document.getElementById('lib-add-btn').click();
  });

  // Find and replace
  function openFind() {
    el.findbar.hidden = false;
    el.findInput.focus();
    el.findInput.select();
  }
  document.getElementById('btn-find').addEventListener('click', openFind);
  document.getElementById('find-close').addEventListener('click', function () {
    el.findbar.hidden = true;
    if (editors[activeLang]) editors[activeLang].focus();
  });
  function findOpts() { return { caseSensitive: el.findCase.checked }; }
  function updateFindCount(n) {
    el.findCount.textContent = n ? n + (n === 1 ? ' match' : ' matches') : 'No matches';
  }
  document.getElementById('find-next').addEventListener('click', function () {
    if (editors[activeLang]) updateFindCount(editors[activeLang].find(el.findInput.value, findOpts()));
  });
  el.findInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (editors[activeLang]) updateFindCount(editors[activeLang].find(el.findInput.value, findOpts()));
    }
    if (e.key === 'Escape') document.getElementById('find-close').click();
  });
  document.getElementById('find-replace').addEventListener('click', function () {
    if (!editors[activeLang]) return;
    updateFindCount(editors[activeLang].replaceCurrent(el.findInput.value, el.replaceInput.value, findOpts()));
  });
  document.getElementById('find-replace-all').addEventListener('click', function () {
    if (!editors[activeLang]) return;
    const n = editors[activeLang].replaceAll(el.findInput.value, el.replaceInput.value, findOpts());
    el.findCount.textContent = n + ' replaced';
  });

  // Preview device widths
  document.querySelectorAll('.device').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.device').forEach(function (b) { b.classList.remove('is-active'); });
      btn.classList.add('is-active');
      const width = parseInt(btn.dataset.width, 10);
      el.frame.style.width = width ? width + 'px' : '100%';
      el.frame.style.maxWidth = '100%';
      el.stage.classList.toggle('is-constrained', Boolean(width));
      reportPreviewSize();
    });
  });

  function reportPreviewSize() {
    const rect = el.frame.getBoundingClientRect();
    el.previewSize.textContent = Math.round(rect.width) + ' × ' + Math.round(rect.height);
  }
  window.addEventListener('resize', reportPreviewSize);

  // Splitter
  (function splitter() {
    const bar = document.getElementById('splitter');
    const col = document.getElementById('editor-col');
    let dragging = false;
    bar.addEventListener('mousedown', function (e) {
      dragging = true;
      bar.classList.add('is-dragging');
      document.body.style.cursor = 'col-resize';
      e.preventDefault();
    });
    window.addEventListener('mousemove', function (e) {
      if (!dragging) return;
      const total = document.getElementById('main').clientWidth;
      const pct = Math.min(80, Math.max(20, (e.clientX / total) * 100));
      col.style.width = pct + '%';
      reportPreviewSize();
    });
    window.addEventListener('mouseup', function () {
      if (!dragging) return;
      dragging = false;
      bar.classList.remove('is-dragging');
      document.body.style.cursor = '';
    });
  })();

  document.addEventListener('keydown', function (e) {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && (e.key === 'f' || e.key === 'F')) { e.preventDefault(); openFind(); }
    if (mod && (e.key === 's' || e.key === 'S')) { e.preventDefault(); clearTimeout(saveTimer); save(); }
    if (mod && e.key === 'Enter') { e.preventDefault(); run(); }
    if (e.key === 'Escape' && !el.templateModal.hidden) el.templateModal.hidden = true;
    if (mod && e.altKey && /^[1-4]$/.test(e.key)) {
      e.preventDefault();
      setActive(FILES[parseInt(e.key, 10) - 1].lang);
    }
  });

  el.title.addEventListener('change', function () {
    fileName = el.title.value.trim() || fileName;
    scheduleSave();
  });

  // ── Boot ───────────────────────────────────────────────────────────────────

  async function load(id) {
    const r = await fetch(API + '/files/' + id, { headers: { Authorization: 'Bearer ' + TOKEN } });
    if (!r.ok) throw new Error('load failed');
    const payload = await r.json();
    fileId = id;
    fileName = payload.file.name;
    if (window.moreSpine && moreSpine.rememberProject) moreSpine.rememberProject(fileId, 'codebridge');
    doc = normalize(payload.file.data);
    el.title.value = fileName;
  }

  async function openSnippet() {
    const match = location.hash.match(/file=([^&]+)/);
    if (!match) { location.href = 'dashboard.html#codebridge'; return; }
    if (window.moreLoad) moreLoad.boot(null, 'Opening snippet…');
    try {
      await load(match[1]);
    } catch (_) {
      if (window.moreLoad) {
        moreLoad.fail(null, {
          message: moreLoad.say('Couldn’t open this snippet'),
          home: 'dashboard.html#codebridge',
          retry: openSnippet,
        });
      } else {
        await MoreDialog.alert('Could not open project.');
        location.href = 'dashboard.html#codebridge';
      }
      return;
    }
    await findDraft();
    buildEditors();
    renderProjectTree();
    renderPreviewPages();
    if (Object.keys(doc.files).length || doc.folders.length) toggleExplorer(true);
    renderLibs();
    renderTemplates();
    el.autorun.checked = doc.settings.autoRun;
    switchDock('problems');
    setDockExpanded(false);
    lintAll();
    run();
    mountSpine();
    reportPreviewSize();
    if (window.moreLoad) moreLoad.done();
  }
  if (window.moreSpine) moreSpine.init({ tool: 'codebridge' });
  openSnippet();
})();
