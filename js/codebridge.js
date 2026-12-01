/* codebridge.js — Codebridge workspace: multi-file editing, live diagnostics,
 * a captured preview console, CDN libraries and exportable output. */
(/** Initialize the codebridge module in its private scope. May navigate the current page. */ function () {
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
  const fileHistory = CodebridgeProject.createHistory();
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

  /**
   * Create a fresh version 3 project record, including the legacy entry panes, additional files, folders and
   * runtime settings.
   */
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

  /**
   * Migrate saved or recovered data into the current project shape. Copy only supported fields so older
   * snippets remain editable.
   */
  function normalize(data) {
    const next = emptyDoc();
    if (!data || typeof data !== 'object') return next;
    Object.assign(next, CodebridgeProject.normalize(data));
    next.html = typeof data.html === 'string' ? data.html : '';
    next.css = typeof data.css === 'string' ? data.css : '';
    next.js = typeof data.js === 'string' ? data.js : '';
    next.head = typeof data.head === 'string' ? data.head : '';
    next.libs = Array.isArray(data.libs)
      ? data.libs.filter(/** Complete data.libs.filter. */ function (l) { return l && typeof l.url === 'string'; })
        .map(/** Build a result with url, type. */ function (l) { return { url: l.url, type: l.type === 'css' ? 'css' : 'js' }; })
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

  /**
   * Return escaped script or stylesheet tags for libraries of the requested kind; preserve their execution
   * order.
   */
  function libTags(libs, kind) {
    return libs.filter(/** Match l.type to kind. */ function (l) { return l.type === kind; })
      .map(/** Choose the value for the matching condition. */ function (l) {
        return kind === 'css'
          ? '<link rel="stylesheet" href="' + escapeAttr(l.url) + '">'
          : '<script src="' + escapeAttr(l.url) + '"><\/script>';
      }).join('\n');
  }

  /**
   * Escape a value before placing it in an HTML attribute or generated title.
   */
  function escapeAttr(s) {
    return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  /**
   * Return the effective preview libraries, adding the React and Babel runtime when JSX mode needs it without
   * changing the stored library list.
   */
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

  /**
   * Rebuild the selected preview page and replace the iframe document. Clear previous runtime findings and
   * logs so diagnostics describe this run.
   */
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

  /**
   * Debounce preview rebuilding while typing, but only when live preview is enabled.
   */
  function scheduleRun() {
    if (!el.autorun.checked) return;
    clearTimeout(runTimer);
    runTimer = setTimeout(run, 550);
  }

  window.addEventListener('message', /** Handle message for window; run CodebridgeProject.entries and test. */ function (e) {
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

  /**
   * Lint the core panes and every supported additional file, update editor markers, then refresh the combined
   * Problems display.
   */
  function lintAll() {
    diagnostics.html = window.CodeLint.html(doc.html);
    diagnostics.css = window.CodeLint.css(doc.css);
    diagnostics.js = window.CodeLint.js(doc.js);
    Object.keys(diagnostics).filter(/** Compute starts with. */ key => key.startsWith('file:')).forEach(/** Visit each entry while preparing lint all. */ key => delete diagnostics[key]);
    Object.entries(doc.files).forEach(/** Update diagnostics from Object.entries. */ ([name,text]) => { const language = CodebridgeProject.language(name); diagnostics['file:' + name] = window.CodeLint[language] ? window.CodeLint[language](text) : []; });
    Object.keys(diagnostics).forEach(/** Apply editors.lang.setMarkers to this entry. */ function (lang) {
      if (editors[lang]) editors[lang].setMarkers(diagnostics[lang]);
    });
    renderProblems();
  }

  /**
   * Debounce static analysis so a burst of keystrokes produces one diagnostics refresh.
   */
  function scheduleLint() {
    clearTimeout(lintTimer);
    lintTimer = setTimeout(lintAll, 320);
  }

  /**
   * Translate an editor key into the filename shown in diagnostics, including additional project files.
   */
  function labelFor(lang) {
    const f = FILES.filter(/** Match x.lang to lang. */ function (x) { return x.lang === lang; })[0];
    return f ? f.label : lang.startsWith('file:') ? lang.slice(5) : lang;
  }

  /**
   * Combine static diagnostics and runtime failures while preserving the editor key needed to open each
   * source file.
   */
  function allProblems() {
    const out = [];
    Object.keys(diagnostics).forEach(/** Visit each entry while preparing all problems. */ function (lang) {
      diagnostics[lang].forEach(/** Collect this entry in out. */ function (d) { out.push({ lang: lang, d: d }); });
    });
    runtimeProblems.forEach(/** Apply fileKey to this entry. */ function (d) { out.push({ lang: d.file ? fileKey(d.file) : 'js', d: d, runtime: true }); });
    return out;
  }

  /**
   * Render combined diagnostics, update counts and file badges, and surface newly encountered errors without
   * repeatedly reopening unchanged findings.
   */
  function renderProblems() {
    const items = allProblems();
    const errors = items.filter(/** Check p.d.severity against error. */ function (p) { return p.d.severity === 'error'; }).length;
    const warnings = items.filter(/** Check p.d.severity against warning. */ function (p) { return p.d.severity === 'warning'; }).length;

    el.problems.innerHTML = items.length ? items.map(/** Complete items.map; run labelFor and escapeHtml. */ function (p, i) {
      const icon = p.d.severity === 'error' ? '✕' : p.d.severity === 'warning' ? '!' : 'i';
      const where = p.d.line ? labelFor(p.lang) + ':' + p.d.line : labelFor(p.lang);
      return '<li class="problem sev-' + p.d.severity + '" data-i="' + i + '">' +
        '<span class="problem-icon">' + icon + '</span>' +
        '<span class="problem-msg">' + escapeHtml(p.d.message) +
        (p.d.rule ? '<span class="problem-rule">' + escapeHtml(p.d.rule) + '</span>' : '') + '</span>' +
        '<span class="problem-where">' + escapeHtml(where) + '</span></li>';
    }).join('') : '<li class="dock-empty"><strong>No problems found.</strong> HTML, CSS and JavaScript all parse cleanly.</li>';

    el.problems.querySelectorAll('.problem').forEach(/** Apply row.addEventListener to this entry. */ function (row) {
      row.addEventListener('click', /** Handle click for row; run parseInt and setActive. */ function () {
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
    const signature = JSON.stringify(items.filter(/** Check p.d.severity against error. */ p => p.d.severity === 'error').map(/** Build a result tuple. */ p => [p.lang,p.d.line,p.d.message]));
    if (errors && signature !== lastProblemErrors) {
      if (document.body.dataset.workspaceView === 'preview') setWorkspaceView('split');
      switchDock('problems');
    }
    lastProblemErrors = signature;
    el.statusErrors.classList.toggle('is-clean', errors === 0);
    el.statusWarnings.classList.toggle('is-clean', warnings === 0);

    FILES.forEach(/** Update badge.hidden, badge.textContent, badge.className from FILES. */ function (f) {
      const tab = document.querySelector('.filetab[data-lang="' + f.lang + '"]');
      const badge = tab && tab.querySelector('.tab-badge');
      if (!badge) return;
      const list = (diagnostics[f.lang] || []).concat(f.lang === 'js' ? runtimeProblems.filter(/** Exclude problem.file or check problem.file against script.js. */ problem => !problem.file || problem.file === 'script.js') : []);
      const e = list.filter(/** Check d.severity against error. */ function (d) { return d.severity === 'error'; }).length;
      const w = list.filter(/** Check d.severity against warning. */ function (d) { return d.severity === 'warning'; }).length;
      badge.hidden = !(e || w);
      badge.textContent = String(e || w);
      badge.className = 'tab-badge' + (e ? '' : ' is-warn');
    });
  }

  /**
   * Render captured preview messages and source links; keep counts current and escape user output before
   * inserting it into the editor DOM.
   */
  function renderConsole() {
    el.console.innerHTML = logs.length ? logs.map(/** Complete logs.map; run escapeHtml. */ function (log, i) {
      const where = log.line ? (log.file || 'script.js') + ':' + log.line : '';
      return '<li class="logline level-' + (log.level === 'warn' ? 'warn' : log.level) + '" data-i="' + i + '">' +
        '<span class="log-badge">' + log.level + '</span>' +
        '<span class="log-body">' + escapeHtml(log.text) +
        (log.stack ? '<span class="log-stack">' + escapeHtml(log.stack) + '</span>' : '') + '</span>' +
        (where ? '<span class="log-where" data-file="' + escapeHtml(log.file || 'script.js') + '" data-line="' + log.line + '">' + escapeHtml(where) + '</span>' : '') + '</li>';
    }).join('') : '<li class="dock-empty">Nothing logged yet. <code>console.log()</code> from the preview shows up here.</li>';

    el.console.querySelectorAll('.log-where').forEach(/** Apply link.addEventListener to this entry. */ function (link) {
      link.addEventListener('click', /** Handle click for link; run fileKey and setActive. */ function () {
        const key=fileKey(link.dataset.file || 'script.js');setActive(key);
        if(editors[key])editors[key].revealLine(parseInt(link.dataset.line, 10) || 1, 1);
      });
    });

    const errorCount = logs.filter(/** Check l.level against error. */ function (l) { return l.level === 'error'; }).length;
    el.consoleCount.textContent = String(logs.length);
    el.consoleCount.className = 'dock-count' + (errorCount ? ' has-error' : '');
    if (el.console.lastElementChild) el.console.parentNode.scrollTop = el.console.parentNode.scrollHeight;
  }

  /**
   * Encode user supplied text for insertion into generated HTML rather than interpreting it as markup.
   */
  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // ── Editors ────────────────────────────────────────────────────────────────

  /**
   * Select and focus a code pane, lazily creating an additional file editor when needed. Selecting an HTML
   * file also selects its preview page.
   */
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
    Object.keys(editors).forEach(/** Apply editors.k.el.classList.toggle to this entry. */ function (k) {
      editors[k].el.classList.toggle('is-active', k === lang);
    });
    document.querySelectorAll('.filetab').forEach(/** Apply t.classList.toggle to this entry. */ function (t) {
      t.classList.toggle('is-active', t.dataset.lang === lang);
    });
    el.statusLang.textContent = lang.startsWith('file:') ? CodebridgeProject.language(lang.slice(5)).toUpperCase() : lang === 'head' ? 'HEAD' : lang.toUpperCase();
    if (editors[lang]) {
      editors[lang].focus();
      el.statusLines.textContent = editors[lang].lineCount() + ' lines';
    }
  }

  /**
   * Show project libraries and runtime settings instead of the code stack, updating the active tab and status
   * label.
   */
  function showLibs() {
    activeLang = 'libs';
    el.stack.hidden = true;
    el.libsPane.hidden = false;
    document.querySelectorAll('.filetab').forEach(/** Apply t.classList.toggle to this entry. */ function (t) {
      t.classList.toggle('is-active', t.dataset.pane === 'libs');
    });
    el.statusLang.textContent = 'LIBRARIES';
  }

  /**
   * Map a project path to its legacy pane key or additional file editor key without consulting inherited
   * object properties.
   */
  function fileKey(name) { return name==='index.html'?'html':name==='style.css'?'css':name==='script.js'?'js':'file:'+name; }

  /**
   * Show or hide the file explorer and synchronize the Files button's expanded state.
   */
  function toggleExplorer(open) {
    document.getElementById('project-explorer').hidden = !open;
    document.getElementById('btn-files').setAttribute('aria-expanded', String(open));
  }

  const collapsedProjectFolders = new Set();

  /**
   * Rebuild the explorer from explicit and implied folders plus project files. Bind each entry to selecting a
   * folder or opening its editor.
   */
  function renderProjectTree() {
    const tree = document.getElementById('project-tree'); if (!tree) return;
    tree.replaceChildren();
    const entries = CodebridgeProject.entries(doc), folders = CodebridgeProject.directories(doc);
    const query=document.getElementById('project-filter').value.trim().toLowerCase();
    const paths=[...new Set([...folders,...Object.keys(entries)])].sort();
    const matches=paths.filter(/** Match literal path text without interpreting a search expression. */ name=>name.toLowerCase().includes(query));
    const visible=paths.filter(/** Show matching paths and parents, or hide descendants of collapsed folders. */ name=>query
      ? matches.some(/** Retain the ancestors that explain a matching file's location. */ match=>match===name||match.startsWith(name+'/'))
      : ![...collapsedProjectFolders].some(/** Hide only descendants, leaving the folder itself accessible. */ folder=>name.startsWith(folder+'/')));
    if(!visible.length){const empty=document.createElement('p');empty.textContent='No matching files.';tree.appendChild(empty);}
    visible.forEach(/** Update button.type, button.dataset.path, button.className from sort. */ name => {
      const button = document.createElement('button'); button.type = 'button'; button.dataset.path = name;
      button.className = 'project-file' + (selectedPath === name ? ' is-active' : '');
      button.style.paddingLeft = (8 + name.split('/').length * 9) + 'px';
      button.textContent = (folders.has(name) ? (!query&&collapsedProjectFolders.has(name)?'▸ ':'▾ ') : '') + name.split('/').pop(); button.title = name;
      button.setAttribute('aria-label', (folders.has(name) ? 'Folder ' : 'Open ') + name);
      if(folders.has(name))button.setAttribute('aria-expanded',String(!!query||!collapsedProjectFolders.has(name)));
      button.addEventListener('click', /** Handle click for button; run document.getElementById and setActive. */ () => {
        selectedPath = name; document.getElementById('project-path').value = name;
        if (!folders.has(name)) setActive(fileKey(name));
        else {if(collapsedProjectFolders.has(name))collapsedProjectFolders.delete(name);else collapsedProjectFolders.add(name);renderProjectTree();}
      }); tree.appendChild(button);
    });
  }

  /**
   * Create an editor for an additional file only once, wiring edits into linting, live preview and saving.
   */
  function ensureFileEditor(name) {
    const key = 'file:' + name; if (editors[key] || !Object.hasOwn(doc.files,name)) return;
    editors[key] = window.CodeEditor.create({ host:el.stack, language:CodebridgeProject.language(name), value:doc.files[name], onRun:run,
      onChange:/** Handle change. */ value => { doc.files[name] = value; el.statusLines.textContent=editors[key].lineCount()+' lines'; scheduleLint(); scheduleRun(); scheduleSave(); },
      onCursor:/** Handle cursor. */ cursor => { el.statusPos.textContent = 'Ln ' + cursor.line + ', Col ' + cursor.col; },
    });
    editors[key].setMarkers(diagnostics[key] || []);
  }

  /**
   * Reconcile open editors after filesystem changes or recovery. Remove deleted editors, refresh retained
   * content and follow renamed active files when a mapping is supplied.
   */
  function syncProjectEditors(mapping) {
    const prior = activeLang.startsWith('file:') ? activeLang.slice(5) : null;
    Object.keys(editors).filter(/** Compute starts with. */ key => key.startsWith('file:')).forEach(/** Apply editors.key.el.remove and editors.key.setValue to this entry. */ key => {
      if (!Object.hasOwn(doc.files,key.slice(5))) { editors[key].el.remove(); delete editors[key]; }
      else editors[key].setValue(doc.files[key.slice(5)],true);
    });
    FILES.forEach(/** Apply editors.setValue to this entry. */ file => { if(editors[file.lang]) editors[file.lang].setValue(doc[file.lang],true); });
    if (prior && !Object.hasOwn(doc.files,prior)) setActive(mapping && mapping.has(prior) ? 'file:' + mapping.get(prior) : 'html');
    renderProjectTree(); renderPreviewPages(); syncFileHistory();
  }

  /**
   * Rebuild the HTML page selector, fall back to index.html if its current page disappeared, and update
   * preview back navigation availability.
   */
  function renderPreviewPages() {
    const select = document.getElementById('preview-page');
    const pages = Object.keys(CodebridgeProject.entries(doc)).filter(/** Test the text against this pattern. */ name => /\.html?$/i.test(name));
    if (!pages.includes(previewPath)) { previewPath = 'index.html'; previewHash = ''; }
    select.replaceChildren();pages.forEach(/** Update option.value, option.textContent from pages. */ name => { const option=document.createElement('option');option.value=name;option.textContent=name;select.appendChild(option); });select.value=previewPath;
    document.getElementById('preview-page-back').disabled = !previewHistory.some(/** Check membership in pages. */ item=>pages.includes(item.path));
  }

  /**
   * Select an existing HTML page and optional anchor, optionally record the previous preview location, then
   * rebuild the iframe.
   */
  function navigatePreview(name,hash='',push=true) {
    if (!Object.hasOwn(CodebridgeProject.entries(doc),name) || !/\.html?$/i.test(name)) return;
    if (push && (name !== previewPath || hash !== previewHash)) previewHistory.push({path:previewPath,hash:previewHash});
    previewPath=name;previewHash=hash;renderPreviewPages();run();
  }

  /**
   * Refresh editors, diagnostics and preview after a filesystem mutation, queue persistence, and reset an
   * invalid terminal working directory.
   */
  function projectChanged(mapping) {
    syncProjectEditors(mapping);lintAll();scheduleSave();run();
    if(terminalCwd&&!CodebridgeProject.directories(doc).has(terminalCwd))terminalCwd='';
  }

  document.getElementById('btn-files').addEventListener('click',/** Handle click for document.getElementById; run toggleExplorer and document.getElementById. */ ()=>toggleExplorer(document.getElementById('project-explorer').hidden));
  /** Refresh file history controls while leaving native text undo within each editor. */
  function syncFileHistory() {
    const state=fileHistory.state();
    [['project-undo',state.undo,'Undo'],['project-redo',state.redo,'Redo']].forEach(/** Expose the next file action through the button's label and tooltip. */ ([id,label,verb])=>{
      const button=document.getElementById(id);button.disabled=!label;
      button.title=label?verb+' '+label:verb+' file action';
      button.setAttribute('aria-label',button.title);
    });
  }

  /** Reverse or reapply a filesystem action, retaining independent file edits and saving the result. */
  function applyFileHistory(redo=false) {
    const result=fileHistory.apply(doc,redo);if(!result)return false;
    if(result.mapping.has(previewPath))previewPath=result.mapping.get(previewPath);
    if(result.mapping.has(selectedPath))selectedPath=result.mapping.get(selectedPath);
    projectChanged(result.mapping);
    if(result.path&&Object.hasOwn(doc.files,result.path)&&result.kind!=='move')setActive(fileKey(result.path));
    document.getElementById('project-file-status').textContent=redo?'File action redone.':'File action undone.';
    return true;
  }

  /**
   * Run a filesystem UI action and report any validation error inline rather than losing the current editor
   * state.
   */
  function projectAction(action) {
    document.getElementById('project-file-status').textContent='';
    try { action(); }
    catch(error){document.getElementById('project-file-status').textContent=error.message;}
  }
  ['page','file','folder'].forEach(/** Apply document.getElementById.addEventListener and document.getElementById to this entry. */ kind=>document.getElementById('project-new-'+kind).addEventListener('click',/** Handle click for document.getElementById; run projectAction. */ ()=>projectAction(/** Complete projectAction; run document.getElementById and Error. */ ()=>{
    let name=document.getElementById('project-path').value.trim();if(!name)throw new Error('Enter a file or folder path first.');if(kind==='page'&&!/\.html?$/i.test(name))name+='.html';
    fileHistory.perform(doc,{kind:'create',path:CodebridgeProject.path(name)},/** Create the file/folder and initialize a page as a single file action. */ ()=>{
      name=CodebridgeProject.create(doc,name,kind==='folder');
      if(kind==='page')CodebridgeProject.write(doc,name,CodebridgeProject.starter(name));
    });
    selectedPath=name;projectChanged();if(kind!=='folder')setActive('file:'+name);
  })));
  ['project-import','project-import-folder'].forEach(/** Share destination validation for file and folder pickers. */ id=>{
  document.getElementById(id).addEventListener('click',/** Ask for a new destination folder before opening the text-file picker. */ ()=>projectAction(/** Preserve the requested destination while the browser file picker is open. */ ()=>{
    const requested=document.getElementById('project-path').value.trim();
    if(!requested)throw new Error('Enter a new destination folder above, then choose Import files.');
    const destination=CodebridgeProject.path(requested);
    const input=document.getElementById(id+'-input');input.dataset.destination=destination;input.value='';input.click();
  }));
  document.getElementById(id+'-input').addEventListener('change',/** Decode selected files before committing the entire import as one recoverable creation. */ async event=>{
    const input=event.target,files=Array.from(input.files||[]),destination=input.dataset.destination,project=doc;
    if(!files.length)return;
    const buttons=['project-import','project-import-folder'].map(/** Disable both entry points while a batch is decoding. */ key=>document.getElementById(key));buttons.forEach(/** Prevent overlapping picker requests. */ button=>button.disabled=true);
    const preservePaths=id==='project-import-folder';
    try{
      if(files.length>100||files.reduce(/** Bound file reads before allocating text buffers. */ (total,file)=>total+file.size,0)>2*1024*1024)throw new Error('Select up to 100 text files totaling at most 2 MB.');
      const decoded=[];
      const root=preservePaths?files[0].webkitRelativePath.split('/')[0]:'';
      for(const file of files){
        if(preservePaths&&(!root||!file.webkitRelativePath.startsWith(root+'/')))throw new Error('Choose one folder with valid relative file paths.');
        const name=preservePaths?file.webkitRelativePath.slice(root.length+1):file.name;
        decoded.push({name,text:new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())});
      }
      if(doc!==project)throw new Error('The project changed. Import into the current project again.');
      fileHistory.perform(doc,{kind:'create',path:destination},/** Validate and import against current contents to refuse new path conflicts. */ ()=>CodebridgeProject.importFiles(doc,destination,decoded,preservePaths));
      selectedPath=destination;document.getElementById('project-filter').value='';projectChanged();
      document.getElementById('project-file-status').textContent='Imported '+files.length+' file'+(files.length===1?'':'s')+' into '+destination+'.';
    }catch(error){document.getElementById('project-file-status').textContent=error instanceof TypeError?'A selected file is not valid UTF-8 text.':error.message;}
    finally{buttons.forEach(/** Reenable import controls after either validation or success. */ button=>button.disabled=false);input.value='';}
  });
  });
  document.getElementById('btn-check-project').addEventListener('click',/** Check supported local references on demand without mutating source or making network requests. */ ()=>{
    toggleExplorer(true);document.getElementById('tools-menu').open=false;
    const panel=document.getElementById('project-links');panel.hidden=false;panel.open=true;
    const {results,truncated}=CodebridgeProject.checkReferences(doc),host=document.getElementById('project-links-results');host.replaceChildren();
    document.getElementById('project-links-status').textContent=truncated?'First 100 unresolved references.':results.length?results.length+' unresolved local reference'+(results.length===1?'':'s')+'.':'No missing files found in supported static references.';
    results.forEach(/** Present each unresolved source location as an accessible navigation button. */ result=>{
      const button=document.createElement('button');button.type='button';button.className='project-file';button.textContent=result.name+':'+result.line+' → '+result.target;button.title=button.textContent;
      button.addEventListener('click',/** Revalidate old results before navigating to a source that may have changed. */ ()=>{
        const current=CodebridgeProject.checkReferences(doc).results.find(/** Match the original location and target in the latest check. */ item=>item.name===result.name&&item.line===result.line&&item.target===result.target);
        if(!current){document.getElementById('project-links-status').textContent='This result changed. Run Check local links again.';return;}
        const key=current.name==='<head>'?'head':fileKey(current.name);setActive(key);editors[key].revealLine(current.line,current.col);
      });host.appendChild(button);
    });
  });
  const filePicker = document.getElementById('project-file-picker');
  const pickerQuery = document.getElementById('project-picker-query');
  const pickerResults = document.getElementById('project-picker-results');

  function renderFilePicker() {
    const query = pickerQuery.value.trim();
    const location = query.match(/:(\d+)$/);
    const pathQuery = (location ? query.slice(0, location.index) : query).toLowerCase();
    const line = location ? Number(location[1]) : null;
    const files = Object.keys(CodebridgeProject.entries(doc));
    const matches = location && !pathQuery
      ? [activeLang === 'head' ? '<head>' : selectedPath]
      : files.filter(path => path.toLowerCase().includes(pathQuery)).sort((a, b) => {
        const rank = path => {
          const name = path.toLowerCase();
          return name === pathQuery ? 0 : name.split('/').at(-1).startsWith(pathQuery) ? 1 : 2;
        };
        return rank(a) - rank(b) || a.localeCompare(b);
      });
    pickerResults.replaceChildren(...matches.slice(0, 50).map(path => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'project-file';
      button.textContent = path + (line ? ':' + line : '');
      button.onclick = () => {
        if (path !== '<head>' && !Object.hasOwn(CodebridgeProject.entries(doc), path)) {
          renderFilePicker();
          return;
        }
        const key = path === '<head>' ? 'head' : fileKey(path);
        filePicker.close();
        setActive(key);
        if (line) editors[key].revealLine(line);
      };
      return button;
    }));
    document.getElementById('project-picker-status').textContent =
      matches.length ? (matches.length > 50 ? 'Showing the first 50 files' : matches.length + ' matching files') : 'No matching files';
  }

  function openFilePicker() {
    if (!doc || filePicker.open) return;
    pickerQuery.value = '';
    renderFilePicker();
    filePicker.showModal();
    pickerQuery.focus();
  }

  document.getElementById('project-quick-file').onclick = openFilePicker;
  pickerQuery.addEventListener('input', renderFilePicker);
  filePicker.addEventListener('keydown', event => {
    event.stopPropagation();
    const buttons = [...pickerResults.querySelectorAll('button')];
    const index = buttons.indexOf(document.activeElement);
    if (event.key === 'Enter' && event.target === pickerQuery) {
      event.preventDefault();
      buttons[0]?.click();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const next = event.key === 'ArrowDown' ? index + 1 : index < 0 ? buttons.length - 1 : index - 1;
      (buttons[next] || pickerQuery).focus();
    }
  });

  document.getElementById('project-search-form').addEventListener('submit',/** Search current in-memory code only when requested, without changing source or saving. */ event=>{
    event.preventDefault();
    const {results,truncated}=CodebridgeProject.search(doc,document.getElementById('project-search-query').value);
    const host=document.getElementById('project-search-results');host.replaceChildren();
    document.getElementById('project-search-status').textContent=truncated?'First 100 matching lines. Refine your search.':results.length+' matching line'+(results.length===1?'':'s')+'.';
    results.forEach(/** Render source text safely and open the current matching line on activation. */ result=>{
      const button=document.createElement('button');button.type='button';button.className='project-file';
      button.textContent=result.name+':'+result.line+' '+result.excerpt;button.title=button.textContent;
      button.addEventListener('click',/** Recheck the current file and search query before navigating a potentially stale result. */ ()=>{
        const current=CodebridgeProject.search(doc,document.getElementById('project-search-query').value).results.find(/** Locate the same matching line in current content. */ item=>item.name===result.name&&item.line===result.line);
        if(!current){document.getElementById('project-search-status').textContent='This result changed. Search again.';return;}
        const key=current.name==='<head>'?'head':fileKey(current.name);setActive(key);editors[key].revealLine(current.line,current.col);
      });host.appendChild(button);
    });
  });
  document.getElementById('project-filter').addEventListener('input',/** Filter the explorer without changing editors or project contents. */ ()=>renderProjectTree());
  document.getElementById('project-duplicate').addEventListener('click',/** Duplicate the selected subtree as one reversible file action. */ ()=>projectAction(/** Validate the requested destination before copying or refreshing editors. */ ()=>{
    const destination=CodebridgeProject.path(document.getElementById('project-path').value.trim());
    fileHistory.perform(doc,{kind:'create',path:destination},/** Capture creation history only after the copy succeeds. */ ()=>CodebridgeProject.duplicate(doc,selectedPath,destination));
    selectedPath=destination;projectChanged();
    if(Object.hasOwn(doc.files,destination))setActive(fileKey(destination));
    document.getElementById('project-file-status').textContent='Duplicated to '+destination+'.';
  }));
  document.getElementById('project-rename').addEventListener('click',/** Handle click for document.getElementById; run projectAction. */ ()=>projectAction(/** Complete projectAction; run document.getElementById and CodebridgeProject.move. */ ()=>{
    const destination=CodebridgeProject.path(document.getElementById('project-path').value.trim()),mapping=fileHistory.perform(doc,{kind:'move',from:selectedPath,to:destination},/** Move the selected subtree and rebase recognized references before recording history. */ ()=>CodebridgeProject.move(doc,selectedPath,destination));
    selectedPath=destination;if(mapping.has(previewPath))previewPath=mapping.get(previewPath);projectChanged(mapping);
  }));
  document.getElementById('project-delete').addEventListener('click',/** Handle click for document.getElementById; run document.getElementById and MoreDialog.confirm. */ async()=>{
    const name=selectedPath;
    if(CodebridgeProject.CORE.includes(name)){document.getElementById('project-file-status').textContent='Keep the entry files; create another page or clear their contents.';return;}
    if(!await MoreDialog.confirm('Delete '+name+' and any files inside it?'))return;
    projectAction(/** Complete projectAction; run CodebridgeProject.remove and projectChanged. */ ()=>{fileHistory.perform(doc,{kind:'delete',path:name},/** Delete only after its recoverable contents have been captured. */ ()=>CodebridgeProject.remove(doc,name));selectedPath='index.html';projectChanged();});
  });
  document.getElementById('project-undo').addEventListener('click',/** Keep filesystem undo errors inline without altering source text undo. */ ()=>projectAction(/** Undo the next file action without using native text undo. */ ()=>applyFileHistory(false)));
  document.getElementById('project-redo').addEventListener('click',/** Reapply the next filesystem action when available. */ ()=>projectAction(/** Reapply the next file action without changing native text undo. */ ()=>applyFileHistory(true)));
  document.getElementById('preview-page').addEventListener('change',/** Handle change for document.getElementById; run navigatePreview. */ event=>navigatePreview(event.target.value));
  document.getElementById('preview-page-back').addEventListener('click',/** Handle click for document.getElementById; run previewHistory.pop and CodebridgeProject.entries. */ ()=>{
    let item;do{item=previewHistory.pop();}while(item&&!Object.hasOwn(CodebridgeProject.entries(doc),item.path));
    if(item)navigatePreview(item.path,item.hash,false);
  });

  document.getElementById('btn-project-terminal').addEventListener('click',/** Handle click for document.getElementById; run document.getElementById and document.getElementById.focus. */ ()=>{
    document.getElementById('project-terminal').hidden=false;document.getElementById('terminal-input').focus();
  });
  document.getElementById('terminal-close').addEventListener('click',/** Handle click for document.getElementById; run document.getElementById. */ ()=>document.getElementById('project-terminal').hidden=true);
  document.getElementById('terminal-form').addEventListener('submit',/** Handle submit for document.getElementById; run event.preventDefault and document.getElementById. */ event=>{
    event.preventDefault();const input=document.getElementById('terminal-input'),command=input.value.trim(),output=document.getElementById('terminal-output');if(!command)return;
    output.textContent+='\n/project'+(terminalCwd?'/'+terminalCwd:'')+' ❯ '+command+'\n';input.value='';
    try{
      if(command==='undo'||command==='redo'){
        output.textContent+=(applyFileHistory(command==='redo')?'File action '+(command==='redo'?'redone.':'undone.'):'No file action available.')+'\n';
      }else{
        let prepared;
        const result=CodebridgeProject.command(doc,command,terminalCwd,/** Capture deletion content before a terminal mutation, but commit only on success. */ operation=>{prepared=fileHistory.prepare(doc,operation);});
        terminalCwd=result.cwd;if(result.clear)output.textContent='';else output.textContent+=result.output+'\n';
        if(result.changed){fileHistory.commit(prepared);toggleExplorer(true);projectChanged();}
        if(command==='help')output.textContent+='Use undo or redo for session file history.\n';
      }
    }
    catch(error){output.textContent+=error.message+'\n';}
    if(output.textContent.length>40000)output.textContent=output.textContent.slice(-40000);output.scrollTop=output.scrollHeight;input.focus();
  });

  /**
   * Create the four legacy code panes, connect edit and cursor callbacks, and select the initial HTML pane.
   */
  function buildEditors() {
    FILES.forEach(/** Update editors from FILES. */ function (f) {
      editors[f.lang] = window.CodeEditor.create({
        host: el.stack,
        language: f.lang === 'head' ? 'html' : f.lang,
        value: doc[f.lang] || '',
        onRun: run,
        onChange: /** Handle change. */ function (value) {
          doc[f.lang] = value;
          el.statusLines.textContent = editors[f.lang].lineCount() + ' lines';
          scheduleLint();
          scheduleRun();
          scheduleSave();
        },
        onCursor: /** Handle cursor. */ async function (c) {
          el.statusPos.textContent = 'Ln ' + c.line + ', Col ' + c.col + (c.selection ? ' (' + c.selection + ' selected)' : '');
        },
      });
    });
    setActive('html');
  }

  // ── Libraries pane ─────────────────────────────────────────────────────────

  /**
   * Render installed and suggested libraries, bind removal actions, and synchronize the runtime settings
   * controls.
   */
  function renderLibs() {
    el.libPresets.innerHTML = LIB_PRESETS.map(/** Complete LIB_PRESETS.map; run escapeHtml. */ function (p, i) {
      return '<button type="button" class="chip" data-preset="' + i + '">+ ' + escapeHtml(p.name) + '</button>';
    }).join('');
    el.libPresets.querySelectorAll('[data-preset]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run parseInt and addLib. */ function () {
        const preset = LIB_PRESETS[parseInt(btn.dataset.preset, 10)];
        addLib(preset.url, preset.type);
      });
    });

    el.libList.innerHTML = doc.libs.length ? doc.libs.map(/** Complete doc.libs.map; run escapeAttr and escapeHtml. */ function (lib, i) {
      return '<li><span class="lib-kind">' + lib.type + '</span>' +
        '<span class="lib-url" title="' + escapeAttr(lib.url) + '">' + escapeHtml(lib.url) + '</span>' +
        '<button type="button" class="icon-btn" data-remove="' + i + '" title="Remove">✕</button></li>';
    }).join('') : '<li class="lib-empty">No libraries yet — the preview runs plain HTML, CSS and JavaScript.</li>';

    el.libList.querySelectorAll('[data-remove]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run doc.libs.splice and parseInt. */ async function () {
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

  /**
   * Validate and deduplicate an HTTP(S) library URL, then update the project, queue saving and rerun the
   * preview.
   */
  async function addLib(url, type) {
    url = (url || '').trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) {
      await MoreDialog.alert('Library URLs must start with http:// or https://');
      return;
    }
    const kind = type || (/\.css(\?|$)/i.test(url) ? 'css' : 'js');
    if (doc.libs.some(/** Match l.url to url. */ function (l) { return l.url === url; })) return;
    doc.libs.push({ url: url, type: kind });
    renderLibs();
    scheduleSave();
    run();
  }

  // ── Templates ──────────────────────────────────────────────────────────────

  const TEMPLATES = window.CodebridgeTemplates || [];

  /**
   * Populate the vertical starter list and wire each template to the confirmed replacement workflow.
   */
  function renderTemplates() {
    el.templateGrid.innerHTML = TEMPLATES.map(/** Complete TEMPLATES.map; run escapeHtml. */ function (t, i) {
      return '<button type="button" class="template-card" data-i="' + i + '">' +
        '<span class="template-name">' + escapeHtml(t.name) + '</span>' +
        '<span class="template-desc">' + escapeHtml(t.desc) + '</span>' +
        '<span class="template-tag">' + escapeHtml(t.tag) + '</span></button>';
    }).join('');
    el.templateGrid.querySelectorAll('.template-card').forEach(/** Apply card.addEventListener to this entry. */ function (card) {
      card.addEventListener('click', /** Handle click for card; run applyTemplate and parseInt. */ function () {
        setTemplatePicker(false,true);
        applyTemplate(TEMPLATES[parseInt(card.dataset.i, 10)]);
      });
    });
  }

  /**
   * Ask before replacing existing code, apply the template's entry panes and runtime choices, and refresh
   * preview and saving. Additional project files remain intact.
   */
  async function applyTemplate(tpl) {
    if (!tpl) return;
    const hasWork = (doc.html + doc.css + doc.js).trim().length > 40;
    if (hasWork && !await MoreDialog.confirm('Replace the current code with the "' + tpl.name + '" template?')) return;
    doc.html = tpl.html || '';
    doc.css = tpl.css || '';
    doc.js = tpl.js || '';
    doc.head = tpl.head || '';
    doc.libs = (tpl.libs || []).map(/** Build a result with url, type. */ function (l) { return { url: l.url, type: l.type }; });
    doc.settings.jsMode = (tpl.settings && tpl.settings.jsMode) || 'classic';
    doc.settings.cssReset = (tpl.settings && tpl.settings.cssReset) || 'none';
    FILES.forEach(/** Apply editors.setValue to this entry. */ function (f) { editors[f.lang].setValue(doc[f.lang], true); });
    renderLibs();
    setTemplatePicker(false);
    setActive('html');
    lintAll();
    run();
    scheduleSave();
  }

  // ── Export ─────────────────────────────────────────────────────────────────

  /**
   * Derive a filesystem friendly download basename from the project title, with a fallback for empty names.
   */
  function safeName() {
    return (fileName || 'snippet').trim().replace(/[^\w\-]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'snippet';
  }

  /**
   * Trigger a Blob download through a temporary object URL and revoke that URL after the browser has consumed
   * it.
   */
  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(/** Defer URL.revokeObjectURL until this scheduled callback. */ function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  /**
   * Return the current page as standalone HTML, using the project compiler when additional files exist.
   */
  function standaloneHtml() {
    if (Object.keys(doc.files).length) return buildProjectPage(true);
    return buildPreview({ standalone: true }).html;
  }

  /**
   * Build the exported index.html, style.css and script.js entry files, including shared head content, resets
   * and configured libraries.
   */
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

  /**
   * Combine generated entry files with every additional text file for project compilation and ZIP export.
   */
  function projectFiles() {
    return coreProjectFiles().concat(Object.entries(doc.files).map(/** Build a result with name, text. */ ([name,text]) => ({ name, text })));
  }

  /**
   * Compile the chosen page against the virtual file map. Preview output includes console/navigation bridges;
   * standalone output omits those editor controls.
   *
   * @param {boolean} standalone Whether to omit editor bridges.
   * @returns {string} Compiled selected page HTML.
   */
  function buildProjectPage(standalone) {
    const files = Object.fromEntries(projectFiles().map(/** Build a result tuple. */ file => [file.name,file.text]));
    return CodebridgeProject.compile(files[previewPath] || files['index.html'], files, previewPath, {
      bridge: standalone ? '' : bridgeScript().replace('__JS_LINE_OFFSET__', '0'),
      navigation: !standalone, hash: previewHash,
      libraries: previewPath === 'index.html' ? [] : standalone ? doc.libs : activeLibs(),
    });
  }

  // Minimal store-only ZIP writer so exports need no dependencies.
  const CRC_TABLE = (/** Initialize the codebridge module in its private scope. */ function () {
    const table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
    return table;
  })();

  /**
   * Compute the unsigned CRC32 checksum required by ZIP entries from a byte sequence.
   */
  function crc32(bytes) {
    let crc = -1;
    for (let i = 0; i < bytes.length; i++) crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ bytes[i]) & 0xFF];
    return (crc ^ -1) >>> 0;
  }

  /**
   * Build a UTF8, uncompressed ZIP Blob from named text files, writing local headers, the central directory
   * and end record without an external ZIP dependency.
   *
   * @param {Array<{name:string,text:string}>} files Relative filenames and their text contents.
   * @returns {Blob} ZIP archive ready for download.
   */
  function zipBlob(files) {
    const encoder = new TextEncoder();
    const chunks = [];
    const central = [];
    let offset = 0;

    files.forEach(/** Update offset from files. */ function (file) {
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

    const centralSize = central.reduce(/** Combine n and c.length. */ function (n, c) { return n + c.length; }, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, centralSize, true);
    end.setUint32(16, offset, true);
    return new Blob(chunks.concat(central, [new Uint8Array(end.buffer)]), { type: 'application/zip' });
  }

  /**
   * Dispatch the selected export action: current page HTML, project ZIP, clipboard HTML or a new preview tab.
   */
  function doExport(kind) {
    el.exportMenu.hidden = true;
    if (kind === 'html') {
      download(new Blob([standaloneHtml()], { type: 'text/html' }), safeName() + '.html');
    } else if (kind === 'zip') {
      download(zipBlob(projectFiles()), safeName() + '.zip');
    } else if (kind === 'copy') {
      navigator.clipboard.writeText(standaloneHtml()).then(/** Continue the do export workflow after completion. */ function () {
        flashStatus('Copied');
      }, /** Continue the do export workflow after completion. */ async function () {
        await MoreDialog.alert('Clipboard is blocked — use "Single HTML file" instead.');
      });
    } else if (kind === 'tab') {
      const blob = new Blob([standaloneHtml()], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
      setTimeout(/** Defer URL.revokeObjectURL until this scheduled callback. */ function () { URL.revokeObjectURL(url); }, 20000);
    }
  }

  // ── Save ───────────────────────────────────────────────────────────────────

  /**
   * Serialize the exact project data and title shape sent to the cloud and stored in local recovery records.
   */
  function snapshot() { return JSON.stringify({ data: doc, name: fileName }); }

  /**
   * Show that browser storage could not preserve a local draft without disabling editing or cloud saving.
   */
  function localBackupError() {
    document.getElementById('draft-local-status').textContent = 'Local backup unavailable';
  }

  /**
   * Write the current unsaved snapshot into this session's scoped local backup. Storage failures are reported
   * without discarding editor content.
   */
  function persistDraft() {
    clearTimeout(draftTimer);
    if (!draftKey || savedVersion === editVersion) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify({ version: 1, updatedAt: Date.now(), content: snapshot(), base: cloudBaseline }));
      document.getElementById('draft-local-status').textContent = '';
    } catch (_) { localBackupError(); }
  }

  /**
   * Remove this session's backup only after the latest edit version is acknowledged. Remove a restored source
   * record only if another session has not changed it.
   */
  function clearAcknowledgedDraft() {
    if (!draftKey || savedVersion !== editVersion) return;
    clearTimeout(draftTimer);
    try {
      localStorage.removeItem(draftKey);
      if (restoredDraft && localStorage.getItem(restoredDraft.key) === restoredDraft.raw) localStorage.removeItem(restoredDraft.key);
      restoredDraft = null;
    } catch (_) { localBackupError(); }
  }

  /**
   * After authorized cloud loading, derive an account/API/project storage scope and offer the newest
   * differing draft. Never restore or save that draft automatically.
   */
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
      const scope = Array.from(new Uint8Array(bytes)).map(/** Compute pad start. */ b => b.toString(16).padStart(2, '0')).join('');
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
      recovery = candidates.sort(/** Compare b.record.updated at with a.record.updated at. */ (a, b) => b.record.updatedAt - a.record.updatedAt)[0] || null;
      if (recovery) {
        const changed = recovery.record.base !== cloudBaseline;
        document.getElementById('draft-recovery-text').textContent = 'Unsaved local draft from ' + new Date(recovery.record.updatedAt).toLocaleString() + (changed ? '. The cloud version has changed since this draft.' : '.');
        document.getElementById('draft-recovery').hidden = false;
      }
    } catch (_) { localBackupError(); }
  }

  document.getElementById('btn-restore-draft').addEventListener('click', /** Handle click for document.getElementById; run MoreDialog.confirm and persistDraft. */ async function () {
    if (!recovery) return;
    if (editVersion !== savedVersion && !await MoreDialog.confirm('Replace your current unsaved edits with the recovered draft?')) return;
    if (editVersion !== savedVersion) { persistDraft(); draftKey = draftPrefix + crypto.randomUUID(); }
    restoredDraft = recovery;
    doc = normalize(recovery.content.data); fileHistory.clear(); syncProjectEditors(); fileName = recovery.content.name; el.title.value = fileName;
    FILES.forEach(/** Apply editors.setValue to this entry. */ function (file) { editors[file.lang].setValue(doc[file.lang], true); });
    renderLibs(); el.autorun.checked = doc.settings.autoRun; lintAll(); run();
    recovery = null; document.getElementById('draft-recovery').hidden = true;
    scheduleSave(); persistDraft();
  });
  document.getElementById('btn-discard-draft').addEventListener('click', /** Handle click for document.getElementById; run localStorage.getItem and localStorage.removeItem. Updates browser storage. */ function () {
    if (!recovery) return;
    try { if (localStorage.getItem(recovery.key) === recovery.raw) localStorage.removeItem(recovery.key); }
    catch (_) { localBackupError(); return; }
    recovery = null; document.getElementById('draft-recovery').hidden = true;
  });
  window.addEventListener('pagehide', persistDraft);

  /**
   * Derive save text, styling and retry visibility from acknowledged edit versions and request state rather
   * than an older response.
   */
  function renderSaveStatus() {
    el.status.textContent = saveFailed ? 'Save failed' : savedVersion === editVersion ? 'Saved' : savePromise ? 'Saving…' : 'Unsaved changes';
    el.status.className = 'status' + (saveFailed ? ' error' : savedVersion !== editVersion ? ' saving' : '');
    document.getElementById('btn-retry-save').hidden = !saveFailed;
  }

  /**
   * Temporarily display export feedback, then restore the actual save state; superseded flashes cannot
   * overwrite newer feedback.
   */
  function flashStatus(text) {
    const flash = ++statusFlash;
    el.status.textContent = text;
    setTimeout(/** Defer renderSaveStatus until this scheduled callback. */ function () { if (flash === statusFlash) renderSaveStatus(); }, 1400);
  }

  /**
   * Advance the edit version and debounce both local backup and cloud persistence after a project change.
   */
  function scheduleSave() {
    editVersion++;
    clearTimeout(draftTimer); draftTimer = setTimeout(persistDraft, 200);
    clearTimeout(saveTimer);
    renderSaveStatus();
    saveTimer = setTimeout(save, 900);
  }

  /**
   * Serialize cloud writes so only one request is active. Capture each snapshot/version, follow with newer
   * edits, retain failed work for retry and report success only after the latest version is acknowledged.
   *
   * @returns {Promise<boolean>} Whether the save sequence completed successfully.
   */
  function save() {
    clearTimeout(saveTimer);
    if (!fileId || savedVersion === editVersion) return Promise.resolve(true);
    if (savePromise) { saveQueued = true; return savePromise; }
    saveFailed = false;
    savePromise = (/** Initialize the local save subtask immediately. */ async function () {
      do {
        saveQueued = false;
        const version = editVersion;
        const body = JSON.stringify({ data: doc, name: fileName });
        const controller = new AbortController();
        const timeout = setTimeout(/** Defer controller.abort until this scheduled callback. */ function () { controller.abort(); }, 15000);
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
    })().finally(/** Finish the save operation; reset savePromise and saveTimer. */ function () {
      savePromise = null;
      renderSaveStatus();
      if (saveQueued && savedVersion !== editVersion) saveTimer = setTimeout(save, 900);
    });
    renderSaveStatus();
    return savePromise;
  }

  document.getElementById('btn-retry-save').addEventListener('click', save);
  window.addEventListener('online', /** Handle online for window; run save. */ function () { if (savedVersion !== editVersion) save(); });
  window.addEventListener('beforeunload', /** Handle beforeunload for window; run persistDraft and event.preventDefault. */ function (event) {
    if (savedVersion === editVersion) return;
    persistDraft();
    event.preventDefault(); event.returnValue = '';
  });

  // ── Brand spine ────────────────────────────────────────────────────────────

  /**
   * Collect reusable colors, fonts and assets from saved project content and refresh the optional brand
   * suggestions.
   */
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

  /**
   * Create or reuse the optional color/font/asset slots so saving does not repeatedly collapse and rebuild
   * the editor's brand bar.
   */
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
      moreSpine.mountFrequentColors(colors, /** Complete moreSpine.mountFrequentColors; run setActive and editors.css.insert. */ function (hex) {
        setActive('css');
        editors.css.insert(hex);
      }, { label: 'Colors', limit: 10, margin: '0' });
    }
    if (moreSpine.mountFrequentFonts) {
      moreSpine.mountFrequentFonts(fonts, /** Complete moreSpine.mountFrequentFonts; run setActive and editors.css.insert. */ function (stack) {
        setActive('css');
        editors.css.insert('font-family: ' + stack + ';\n');
      }, { label: 'Fonts', limit: 6, margin: '0' });
    }
    if (moreSpine.mountFrequentAssets) {
      moreSpine.mountFrequentAssets(assets, /** Complete moreSpine.mountFrequentAssets; run setActive and editors.html.insert. */ function (item) {
        if (!item || !item.url) return;
        setActive('html');
        editors.html.insert('<img src="' + item.url + '" alt="' + String(item.name || '').replace(/"/g, '') + '">\n');
      }, { label: 'Assets', limit: 6, thumbSize: 32, margin: '0', quiet: true });
    }
  }

  // ── Wiring ─────────────────────────────────────────────────────────────────

  document.querySelectorAll('.filetab').forEach(/** Apply tab.addEventListener to this entry. */ function (tab) {
    tab.addEventListener('click', /** Handle click for tab; run showLibs and setActive. */ function () {
      if (tab.dataset.pane === 'libs') showLibs();
      else setActive(tab.dataset.lang);
    });
  });

  document.getElementById('tab-problems').addEventListener('click', /** Handle click for document.getElementById; run switchDock. */ function () { switchDock('problems'); });
  document.getElementById('tab-console').addEventListener('click', /** Handle click for document.getElementById; run switchDock. */ function () { switchDock('console'); });
  document.getElementById('btn-clear-console').addEventListener('click', /** Handle click for document.getElementById; run renderConsole. */ function () {
    logs = [];
    renderConsole();
  });
  document.getElementById('btn-dock-toggle').addEventListener('click', /** Handle click for document.getElementById; run setDockExpanded and el.dock.classList.contains. */ function () {
    setDockExpanded(el.dock.classList.contains('is-collapsed'));
  });

  /**
   * Set diagnostics visibility and synchronize the toggle's accessible name, expanded state and arrow.
   */
  function setDockExpanded(expanded) {
    el.dock.classList.toggle('is-collapsed', !expanded);
    const button = document.getElementById('btn-dock-toggle');
    button.textContent = expanded ? '▾' : '▴';
    button.setAttribute('aria-expanded', String(expanded));
    button.setAttribute('aria-label', expanded ? 'Hide diagnostics' : 'Show diagnostics');
    button.title = expanded ? 'Hide diagnostics' : 'Show diagnostics';
  }

  /**
   * Select Problems or Console, expand diagnostics, and show Clear only where it applies.
   */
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
  /**
   * Switch between code, preview and split layouts without changing project data, then refresh viewport
   * measurements.
   */
  function setWorkspaceView(view) {
    document.body.dataset.workspaceView = view;
    document.getElementById('btn-return-split').hidden = view === 'split';
    toolsMenu.open = false;
    window.dispatchEvent(new Event('resize'));
    reportPreviewSize();
  }
  document.querySelectorAll('[data-workspace-view]').forEach(/** Apply button.addEventListener to this entry. */ button => button.addEventListener('click', /** Handle click for button; run setWorkspaceView. */ () => setWorkspaceView(button.dataset.workspaceView)));
  document.getElementById('btn-return-split').addEventListener('click', /** Handle click for document.getElementById; run setWorkspaceView. */ () => setWorkspaceView('split'));
  document.getElementById('btn-runtime-settings').addEventListener('click', showLibs);
  document.getElementById('btn-brand-tools').addEventListener('click', /** Handle click for document.getElementById; run document.getElementById and this.setAttribute. */ function () {
    const bar = document.getElementById('spine-cb-bar'); bar.hidden = !bar.hidden;
    this.setAttribute('aria-expanded', String(!bar.hidden));
  });
  toolsMenu.addEventListener('toggle', /** Handle toggle for toolsMenu; run toolsMenu.style.setProperty and document.querySelector.getBoundingClientRect. */ () => {
    if (toolsMenu.open) {
      setTemplatePicker(false);
      el.exportMenu.hidden = true;
      toolsMenu.style.setProperty('--cb-tools-top', (document.querySelector('.topbar').getBoundingClientRect().bottom + 4) + 'px');
    }
  });
  toolsMenu.addEventListener('click', /** Handle click for toolsMenu; run event.target.closest. */ event => { if (event.target.closest('button')) toolsMenu.open = false; });
  document.addEventListener('click', /** Handle click for document; run toolsMenu.contains. */ event => { if (!toolsMenu.contains(event.target)) toolsMenu.open = false; });
  document.addEventListener('keydown', /** Handle keydown for document; run toolsMenu.querySelector.focus and toolsMenu.querySelector. */ event => {
    if (event.key !== 'Escape') return;
    if (toolsMenu.open) { toolsMenu.open = false; toolsMenu.querySelector('summary').focus(); }
    if (!el.exportMenu.hidden) { el.exportMenu.hidden = true; document.getElementById('btn-export').focus(); }
  });

  document.getElementById('btn-run').addEventListener('click', run);
  document.getElementById('btn-reload').addEventListener('click', run);
  document.getElementById('btn-popout').addEventListener('click', /** Handle click for document.getElementById; run doExport. */ function () { doExport('tab'); });
  document.getElementById('btn-back').addEventListener('click', /** Handle click for document.getElementById; run save. May navigate the current page. */ async function () {
    if (await save()) location.href = 'dashboard.html#codebridge';
  });

  document.getElementById('btn-tidy').addEventListener('click', /** Handle click for document.getElementById; run activeLang.startsWith and CodebridgeProject.language. */ function () {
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
    libraryBtn.addEventListener('click', /** Handle click for libraryBtn; run MoreLibrary.open. */ function () {
      if (!window.MoreLibrary) return;
      MoreLibrary.open({
        onPick: /** Handle pick. */ async function (item) {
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

  /** Toggle the starter dropdown, keep its accessible state current, and return focus when dismissed. */
  function setTemplatePicker(open,returnFocus=false){
    el.templateModal.hidden=!open;
    const trigger=document.getElementById('btn-template');trigger.setAttribute('aria-expanded',String(open));
    if(open){
      toolsMenu.open=false;el.exportMenu.hidden=true;
      document.getElementById('template-picker').style.setProperty('--cb-template-top',(document.querySelector('.topbar').getBoundingClientRect().bottom+4)+'px');
    }else if(returnFocus)trigger.focus();
  }
  document.getElementById('btn-template').addEventListener('click',/** Toggle the nonmodal template list without hiding the canvas. */ ()=>setTemplatePicker(el.templateModal.hidden));
  document.getElementById('template-close').addEventListener('click',/** Dismiss the template list and restore keyboard focus. */ ()=>setTemplatePicker(false,true));
  document.addEventListener('click',/** Dismiss templates when working elsewhere in the editor. */ event=>{
    if(!el.templateModal.hidden&&!document.getElementById('template-picker').contains(event.target))setTemplatePicker(false);
  });

  document.getElementById('btn-export').addEventListener('click', /** Handle click for document.getElementById; run e.stopPropagation. */ function (e) {
    e.stopPropagation();
    toolsMenu.open = false;
    setTemplatePicker(false);
    el.exportMenu.hidden = !el.exportMenu.hidden;
  });
  el.exportMenu.querySelectorAll('[data-export]').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
    btn.addEventListener('click', /** Handle click for btn; run doExport. */ function () { doExport(btn.dataset.export); });
  });
  document.addEventListener('click', /** Handle click for document; run e.target.closest. */ function (e) {
    if (!el.exportMenu.hidden && !e.target.closest('.menu-wrap')) el.exportMenu.hidden = true;
  });

  el.autorun.addEventListener('change', /** Handle change for el.autorun; run run and scheduleSave. */ function () {
    doc.settings.autoRun = el.autorun.checked;
    if (el.autorun.checked) run();
    scheduleSave();
  });
  el.jsMode.addEventListener('change', /** Handle change for el.jsMode; run scheduleSave and run. */ function () {
    doc.settings.jsMode = el.jsMode.value;
    scheduleSave();
    run();
  });
  el.cssReset.addEventListener('change', /** Handle change for el.cssReset; run scheduleSave and run. */ function () {
    doc.settings.cssReset = el.cssReset.value;
    scheduleSave();
    run();
  });
  document.getElementById('lib-add-btn').addEventListener('click', /** Handle click for document.getElementById; run document.getElementById and addLib. */ function () {
    const input = document.getElementById('lib-url');
    addLib(input.value);
    input.value = '';
  });
  document.getElementById('lib-url').addEventListener('keydown', /** Handle keydown for document.getElementById; run document.getElementById.click and document.getElementById. */ function (e) {
    if (e.key === 'Enter') document.getElementById('lib-add-btn').click();
  });

  // Find and replace
  /**
   * Reveal Find and replace and select its query so the next keystroke can replace the previous search.
   */
  function openFind() {
    el.findbar.hidden = false;
    el.findInput.focus();
    el.findInput.select();
  }
  document.getElementById('btn-find').addEventListener('click', openFind);
  document.getElementById('find-close').addEventListener('click', /** Handle click for document.getElementById; run editors.activeLang.focus. */ function () {
    el.findbar.hidden = true;
    if (editors[activeLang]) editors[activeLang].focus();
  });
  /**
   * Read case sensitivity from the search controls for the active editor's find/replace operations.
   */
  function findOpts() { return { caseSensitive: el.findCase.checked }; }
  /**
   * Display a grammatically correct search count or the no matches state.
   */
  function updateFindCount(n) {
    el.findCount.textContent = n ? n + (n === 1 ? ' match' : ' matches') : 'No matches';
  }
  document.getElementById('find-next').addEventListener('click', /** Handle click for document.getElementById; run updateFindCount and editors.activeLang.find. */ function () {
    if (editors[activeLang]) updateFindCount(editors[activeLang].find(el.findInput.value, findOpts()));
  });
  el.findInput.addEventListener('keydown', /** Handle keydown for el.findInput; run e.preventDefault and updateFindCount. */ function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (editors[activeLang]) updateFindCount(editors[activeLang].find(el.findInput.value, findOpts()));
    }
    if (e.key === 'Escape') document.getElementById('find-close').click();
  });
  document.getElementById('find-replace').addEventListener('click', /** Handle click for document.getElementById; run updateFindCount and editors.activeLang.replaceCurrent. */ function () {
    if (!editors[activeLang]) return;
    updateFindCount(editors[activeLang].replaceCurrent(el.findInput.value, el.replaceInput.value, findOpts()));
  });
  document.getElementById('find-replace-all').addEventListener('click', /** Handle click for document.getElementById; run editors.activeLang.replaceAll and findOpts. */ function () {
    if (!editors[activeLang]) return;
    const n = editors[activeLang].replaceAll(el.findInput.value, el.replaceInput.value, findOpts());
    el.findCount.textContent = n + ' replaced';
  });

  document.querySelectorAll('.workspace-jump [data-jump]').forEach(function (button) {
    button.addEventListener('click', function () {
      const section = document.getElementById(button.dataset.jump);
      if (!section.getClientRects().length) setWorkspaceView('split');
      section.scrollIntoView({ block: 'start' });
    });
  });

  // Preview device widths
  document.querySelectorAll('.device').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
    btn.addEventListener('click', /** Handle click for btn; run document.querySelectorAll and btn.classList.add. */ function () {
      document.querySelectorAll('.device').forEach(/** Apply b.classList.remove to this entry. */ function (b) { b.classList.remove('is-active'); });
      btn.classList.add('is-active');
      const width = parseInt(btn.dataset.width, 10);
      el.frame.style.width = width ? width + 'px' : '100%';
      el.stage.classList.toggle('is-constrained', Boolean(width));
      reportPreviewSize();
    });
  });

  /**
   * Measure and display the current preview dimensions after viewport or layout changes.
   */
  function reportPreviewSize() {
    const rect = el.frame.getBoundingClientRect();
    el.previewSize.textContent = Math.round(rect.width) + ' × ' + Math.round(rect.height);
  }
  if (typeof ResizeObserver === 'function') new ResizeObserver(reportPreviewSize).observe(el.frame);
  else window.addEventListener('resize', reportPreviewSize);

  // Splitter
  (/** Compute splitter. */ function splitter() {
    const bar = document.getElementById('splitter');
    const col = document.getElementById('editor-col');
    let dragging = false;
    bar.addEventListener('mousedown', /** Handle mousedown for bar; run bar.classList.add and e.preventDefault. */ function (e) {
      dragging = true;
      bar.classList.add('is-dragging');
      document.body.style.cursor = 'col-resize';
      e.preventDefault();
    });
    window.addEventListener('mousemove', /** Handle mousemove for window; run document.getElementById and reportPreviewSize. */ function (e) {
      if (!dragging) return;
      const total = document.getElementById('main').clientWidth;
      const pct = Math.min(80, Math.max(20, (e.clientX / total) * 100));
      col.style.width = pct + '%';
      reportPreviewSize();
    });
    window.addEventListener('mouseup', /** Handle mouseup for window; run bar.classList.remove. */ function () {
      if (!dragging) return;
      dragging = false;
      bar.classList.remove('is-dragging');
      document.body.style.cursor = '';
    });
  })();

  document.addEventListener('keydown', /** Handle keydown for document; run e.preventDefault and openFind. */ function (e) {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'p') {
      e.preventDefault();
      openFilePicker();
      return;
    }
    if (mod && (e.key === 'f' || e.key === 'F')) { e.preventDefault(); openFind(); }
    if (mod && (e.key === 's' || e.key === 'S')) { e.preventDefault(); clearTimeout(saveTimer); save(); }
    if (mod && e.key === 'Enter') { e.preventDefault(); run(); }
    if (e.key === 'Escape' && !el.templateModal.hidden) setTemplatePicker(false,true);
    if (mod && e.altKey && /^[1-4]$/.test(e.key)) {
      e.preventDefault();
      setActive(FILES[parseInt(e.key, 10) - 1].lang);
    }
  });

  el.title.addEventListener('change', /** Handle change for el.title; run scheduleSave. */ function () {
    fileName = el.title.value.trim() || fileName;
    scheduleSave();
  });

  // ── Boot ───────────────────────────────────────────────────────────────────

  /**
   * Fetch an authorized project, normalize its saved data and update its identity. Reject unsuccessful
   * responses before recovery or editing is initialized.
   *
   * @param {string} id Cloud file identifier.
   * @returns {Promise<void>} Resolves after authorized data is normalized into workspace state.
   */
  async function load(id) {
    const r = await fetch(API + '/files/' + id, { headers: { Authorization: 'Bearer ' + TOKEN } });
    if (!r.ok) throw new Error('load failed');
    const payload = await r.json();
    fileId = id;
    fileName = payload.file.name;
    if (window.moreSpine && moreSpine.rememberProject) moreSpine.rememberProject(fileId, 'codebridge');
    doc = normalize(payload.file.data); fileHistory.clear(); syncFileHistory();
    el.title.value = fileName;
  }

  /**
   * Boot the project named in the location hash, offer recovery after cloud loading, build the workspace and
   * render its initial preview; surface retry/navigation controls when loading fails.
   */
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
