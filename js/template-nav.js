/**
 * template-nav.js — Multi-page navigation for raw HTML template passthrough.
 */
'use strict';

const TemplateNav = (/** Initialize the template nav module in its private scope. */ function () {

  var SLUG_ALIASES = {
    'sign up': 'signup', 'log in': 'login', 'sign in': 'login',
    'get started': 'signup', 'create workspace': 'dashboard',
    'contact us': 'contact', 'get in touch': 'contact',
    'view our work': 'work', 'read the docs': 'docs', 'view pricing': 'pricing',
    'join the waitlist': 'waitlist', 'book a table': 'reserve', 'view menu': 'menu',
    'schedule a call': 'contact', 'schedule call': 'contact', 'our services': 'services',
    'browse courses': 'courses', 'view projects': 'projects', 'view cart': 'cart',
    'shop collection': 'shop', 'read latest': 'article', 'subscribe': 'subscribe',
    'start free trial': 'signup', 'view product tour': 'product', 'get api key': 'login',
    'start learning': 'profile', 'enroll now': 'profile', 'proceed to checkout': 'checkout',
    'see features': 'features', 'features': 'features', 'pricing': 'pricing',
    'customers': 'product', 'docs': 'docs', 'status': 'docs', 'work': 'work',
    'about': 'about', 'contact': 'contact', 'menu': 'menu', 'reserve': 'reserve',
    'courses': 'courses', 'services': 'services', 'articles': 'article',
    'product': 'product', 'home': 'home', 'login': 'login', 'signup': 'signup',
    'dashboard': 'dashboard', 'waitlist': 'waitlist', 'checkout': 'checkout',
  };

  /** Compute pages. Returns the value selected by the condition. */
  function _pages() {
    return (typeof State !== 'undefined' && State.get) ? (State.get('pages') || []) : [];
  }

  /** Read current slug. */
  function getCurrentSlug() {
    const pg = typeof State !== 'undefined' && State.getActivePage && State.getActivePage();
    return (pg && pg.slug) || 'home';
  }

  /** Compute slug to page id map. Returns map. */
  function slugToPageIdMap() {
    const map = {};
    _pages().forEach(/** Update map from _pages. */ function (p) {
      if (p && p.slug) map[p.slug] = p.id;
    });
    return map;
  }

  /** Normalize slug. Returns the transformed text. */
  function _normalizeSlug(raw) {
    if (!raw) return '';
    var key = String(raw).toLowerCase().trim();
    if (SLUG_ALIASES[key]) return SLUG_ALIASES[key];
    return key.replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  }

  /** Resolve page. */
  function resolvePage(slugOrId) {
    if (!slugOrId) return null;
    var pages = _pages();
    var direct = pages.find(/** Match p.id to slug or id. */ function (p) { return p.id === slugOrId; });
    if (direct) return direct;

    var normalized = _normalizeSlug(slugOrId);
    var bySlug = pages.find(/** Match p.slug to slug or id or match p.slug to normalized. */ function (p) {
      return p.slug === slugOrId || p.slug === normalized;
    });
    if (bySlug) return bySlug;

    var routes = (typeof State !== 'undefined' && State.get)
      ? (State.get('templateNavigation') || []) : [];
    var from = getCurrentSlug();
    for (var i = 0; i < routes.length; i++) {
      var r = routes[i];
      if (r.from !== from) continue;
      if (r.to === slugOrId || r.to === normalized || r.match === slugOrId) {
        var routed = pages.find(/** Match p.slug to r.to. */ function (p) { return p.slug === r.to; });
        if (routed) return routed;
      }
    }

    var nameKey = normalized.replace(/-/g, ' ');
    return pages.find(/** Match to lower case to name key. */ function (p) {
      return (p.name || '').toLowerCase() === nameKey;
    }) || null;
  }

  /** Check whether passthrough html. */
  function _isPassthroughHtml() {
    if (typeof SiteTruth !== 'undefined' && SiteTruth.hasLiveHtml) {
      return SiteTruth.hasLiveHtml();
    }
    return typeof State !== 'undefined' && State.get
      && !!State.get('rawPageHtml');
  }

  /** Compute nav pages. Returns a derived array. */
  function _navPages() {
    return _pages().map(/** Build a result with slug, name. */ function (p) {
      if (!p) return null;
      var slug = p.slug || _normalizeSlug(p.name);
      if (!slug) return null;
      return { slug: slug, name: p.name || slug };
    }).filter(Boolean);
  }

  /** Map a button/link label to a real page slug, or ''. */
  function slugForLabel(text) {
    var key = String(text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
    if (!key || key.length > 80) return '';
    var pages = _navPages();
    var have = {};
    pages.forEach(/** Update have from pages. */ function (p) { have[p.slug] = p; });
    /** Compute ok. Returns the value selected by the condition. */
    function ok(slug) { return slug && have[slug] ? slug : ''; }
    if (SLUG_ALIASES[key]) {
      var aliased = ok(SLUG_ALIASES[key]);
      if (aliased) return aliased;
    }
    var slug = key.replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    var direct = ok(slug);
    if (direct) return direct;
    for (var i = 0; i < pages.length; i++) {
      if (String(pages[i].name || '').toLowerCase().trim() === key) return pages[i].slug;
    }
    return '';
  }

  /** Shared by preview bridge and open-in-tab so unlabeled links still change pages. */
  function _labelResolverPrelude() {
    return 'var NAV_PAGES=' + _safeJsonForScript(_navPages()) + ';' +
      'var ALIASES=' + _safeJsonForScript(SLUG_ALIASES) + ';' +
      'function pageHas(slug){if(!slug)return false;for(var i=0;i<NAV_PAGES.length;i++){if(NAV_PAGES[i].slug===slug)return true;}return false;}' +
      'function resolveLabel(text){' +
        'var key=String(text||"").replace(/\\s+/g," ").trim().toLowerCase();' +
        'if(!key||key.length>80)return"";' +
        'if(ALIASES[key]&&pageHas(ALIASES[key]))return ALIASES[key];' +
        'var slug=key.replace(/\\s+/g,"-").replace(/[^a-z0-9-]/g,"");' +
        'if(pageHas(slug))return slug;' +
        'for(var i=0;i<NAV_PAGES.length;i++){if(String(NAV_PAGES[i].name||"").toLowerCase().trim()===key)return NAV_PAGES[i].slug;}' +
        'return"";' +
      '}';
  }

  /** Check whether inject nav. */
  function shouldInjectNav(html) {
    if (html && /data-more-nav\s*=/i.test(html)) return true;
    if (_isPassthroughHtml()) return true;
    if (typeof State === 'undefined') return false;
    const routes = State.get('templateNavigation') || [];
    if (routes.length) return true;
    if (State.get('moreTemplate') >= 2) return true;
    if (Object.keys(slugToPageIdMap()).length >= 2) return true;
    if (_pages().length >= 2) return true;
    return false;
  }

  /** Prevent </script> in embedded JSON from breaking outer <script> tags. */
  function _safeJsonForScript(value) {
    return JSON.stringify(value).replace(/</g, '\\u003c');
  }

  /** Block stray navigation only — never intercept data-more-nav (bridge handles those). */
  function buildHardNavGuardScript() {
    return '(function(){' +
      'document.addEventListener("click",function(e){' +
        'if(e.defaultPrevented)return;' +
        'if(e.target.closest("[data-more-nav]"))return;' +
        'var a=e.target.closest("a[href]");' +
        'if(!a)return;' +
        'var h=(a.getAttribute("href")||"").trim();' +
        'if(!h||h==="#")return;' +
        'e.preventDefault();e.stopPropagation();' +
      '},true);' +
      'document.addEventListener("submit",function(e){' +
        'if(e.target.matches("form[data-more-form]"))return;' +
        'e.preventDefault();e.stopPropagation();' +
      '},true);' +
    '})();';
  }

  /**
   * In-canvas template editing for passthrough mode.
   * Click = select (inspector). Double-click text = inline edit.
   * Double-click image = replace. Ctrl/Cmd+click nav = open page.
   * Serializes without bridge scripts/styles so rawPageHtml stays clean.
   */
  function buildCanvasEditBridgeScript() {
    return '(function(){' +
      'if(window.__svEditBridge)return;window.__svEditBridge=1;' +
      'var st=document.createElement("style");st.setAttribute("data-sv-bridge","1");' +
      'st.textContent=' +
        '"[contenteditable=\\"true\\"]{outline:2px solid #1A56DB!important;outline-offset:2px;cursor:text!important;}" +' +
        '".sv-edit-hover{outline:1px dashed rgba(26,86,219,.45)!important;outline-offset:1px;}" +' +
        '".sv-edit-selected{outline:2px solid #1A56DB!important;outline-offset:2px;}" +' +
        '"img[data-more-image]{cursor:pointer;}" +' +
        '"[data-more-nav],button,a{cursor:pointer;}";' +
      'document.head.appendChild(st);' +
      'var selected=null;' +
      'function clearSelChrome(){' +
        'document.querySelectorAll(".sv-edit-selected").forEach(function(n){n.classList.remove("sv-edit-selected");});' +
        'selected=null;multi=[];' +
      '}' +
      'function markSelected(el){' +
        'clearSelChrome();' +
        'if(!el)return;' +
        'selected=el;el.classList.add("sv-edit-selected");' +
      '}' +
      'function isEditableText(el){' +
        'if(!el||el.nodeType!==1)return false;' +
        'var tag=(el.tagName||"").toLowerCase();' +
        'if(/^(html|body|script|style|svg|path|input|textarea|select|img|video|iframe|form|article|section|nav|header|footer|main)$/.test(tag))return false;' +
        'if(el.closest("input,textarea,select"))return false;' +
        'if(isCardLike(el))return false;' +
        'var t=(el.textContent||"").replace(/\\s+/g," ").trim();' +
        'if(!t||t.length>1200)return false;' +
        'if(el.children.length>4)return false;' +
        'return true;' +
      '}' +
      'function classNameOf(el){' +
        'if(!el)return"";' +
        'if(typeof el.className==="string")return el.className;' +
        'return(el.getAttribute&&el.getAttribute("class"))||"";' +
      '}' +
      'function isCardLike(el){' +
        'if(!el||el.nodeType!==1)return false;' +
        'var tag=(el.tagName||"").toLowerCase();' +
        'if(tag==="article")return true;' +
        'var cls=classNameOf(el);' +
        'return/(?:^|[\\s_-])(card|tile|panel|feat)(?:[\\s_-]|$)/i.test(cls)||/feat-card|pricing-card|info-card|product-card/i.test(cls);' +
      '}' +
      'function kindOf(el){' +
        'var tag=(el.tagName||"").toLowerCase();' +
        'if(tag==="img"||el.hasAttribute("data-more-image"))return "image";' +
        'if(tag==="input"||tag==="textarea"||tag==="select")return "form";' +
        'if(el.hasAttribute("data-more-nav")||tag==="a"||tag==="button"||/\\bbtn\\b/i.test(classNameOf(el)))return "link";' +
        'if(isCardLike(el))return "other";' +
        'if(isEditableText(el)||tag==="label")return "text";' +
        'return "other";' +
      '}' +
      'function cssColor(c){' +
        'if(!c||c==="transparent"||c==="rgba(0, 0, 0, 0)")return"";' +
        'var m=String(c).match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)/);' +
        'if(!m)return c;' +
        'return"#"+[m[1],m[2],m[3]].map(function(x){var h=(+x).toString(16);return h.length<2?"0"+h:h;}).join("");' +
      '}' +
      'function stylePayload(el){' +
        'try{' +
          'var cs=window.getComputedStyle(el);' +
          'var ff=(cs.fontFamily||"").split(",")[0].replace(/[\'\"]/g,"").trim();' +
          'var fs=parseFloat(cs.fontSize)||"";' +
          'return{fontFamily:ff,fontSize:fs,fontWeight:cs.fontWeight||"",' +
            'color:cssColor(cs.color),backgroundColor:cssColor(cs.backgroundColor)};' +
        '}catch(err){return{};}' +
      '}' +
      'function resolveTarget(t){' +
        'if(!t||t.nodeType!==1)return null;' +
        'if(t.closest&&t.closest("script,style"))return null;' +
        'var img=t.closest&&t.closest("img[data-more-image],img");' +
        'if(img)return img;' +
        'var field=t.closest&&t.closest("input,textarea,select");' +
        'if(field)return field;' +
        'var nav=t.closest&&t.closest("[data-more-nav],a,button,.btn");' +
        'if(nav)return nav;' +
        'var lab=t.closest&&t.closest("label");' +
        'if(lab)return lab;' +
        'var cur=t;' +
        'for(var i=0;i<5&&cur;i++){' +
          'if(cur.getAttribute&&cur.getAttribute("data-sv-edit")&&isEditableText(cur))return cur;' +
          'if(isEditableText(cur))return cur;' +
          'cur=cur.parentElement;' +
        '}' +
        'cur=t;' +
        'for(var j=0;j<8&&cur&&cur!==document.body;j++){' +
          'if(isCardLike(cur))return cur;' +
          'cur=cur.parentElement;' +
        '}' +
        'return(t.closest&&t.closest("[data-sv-edit]"))||null;' +
      '}' +
      'function labelTextFor(el){' +
        'if(!el)return"";' +
        'var id=el.getAttribute("id");' +
        'var lab=null;' +
        'if(id)lab=document.querySelector("label[for=\\""+id.replace(/"/g,"")+"\\"]");' +
        'if(!lab)lab=el.closest("label");' +
        'if(!lab)return"";' +
        'var clone=lab.cloneNode(true);' +
        'clone.querySelectorAll("input,textarea,select,button").forEach(function(n){n.remove();});' +
        'return(clone.textContent||"").replace(/\\s+/g," ").trim();' +
      '}' +
      'function serializeDoc(){' +
        'var root=document.documentElement;if(!root)return"";' +
        'var clone=root.cloneNode(true);' +
        'clone.querySelectorAll("script,[data-sv-bridge]").forEach(function(n){n.remove();});' +
        'clone.querySelectorAll(".sv-edit-hover,.sv-edit-selected").forEach(function(n){' +
          'n.classList.remove("sv-edit-hover","sv-edit-selected");' +
        '});' +
        'clone.querySelectorAll("[contenteditable]").forEach(function(n){n.removeAttribute("contenteditable");});' +
        'return"<!DOCTYPE html>"+clone.outerHTML;' +
      '}' +
      'function postHtml(){' +
        'try{parent.postMessage({type:"more:html-edit",html:serializeDoc()},"*");}catch(err){}' +
      '}' +
      'function postSelect(el){' +
        'if(!el)return;' +
        'if(!el.getAttribute("data-sv-edit")){' +
          'var max=0;' +
          'document.querySelectorAll("[data-sv-edit]").forEach(function(n){' +
            'var v=parseInt(n.getAttribute("data-sv-edit"),10);if(!isNaN(v)&&v>max)max=v;' +
          '});' +
          'el.setAttribute("data-sv-edit",String(max+1));' +
          'postHtml();' +
        '}' +
        'markSelected(el);' +
        'var tag=(el.tagName||"").toLowerCase();' +
        'var kind=kindOf(el);' +
        'var st=stylePayload(el);' +
        'var payload={type:"more:html-select",' +
          'editId:el.getAttribute("data-sv-edit")||"",' +
          'tag:tag,kind:kind,' +
          'text:(el.textContent||"").replace(/\\s+/g," ").trim().slice(0,500),' +
          'nav:el.getAttribute("data-more-nav")||"",' +
          'imageSlot:el.getAttribute("data-more-image")||"",' +
          'placeholder:el.getAttribute("placeholder")||"",' +
          'name:el.getAttribute("name")||"",' +
          'labelText:labelTextFor(el),' +
          'href:el.getAttribute("href")||"",' +
          'fontFamily:st.fontFamily||"",' +
          'fontSize:st.fontSize||"",' +
          'fontWeight:st.fontWeight||"",' +
          'color:st.color||"",' +
          'backgroundColor:st.backgroundColor||""};' +
        'try{parent.postMessage(payload,"*");}catch(err){}' +
      '}' +
      'document.addEventListener("mouseover",function(e){' +
        'var t=resolveTarget(e.target);' +
        'if(!t||t===selected||t.isContentEditable)return;' +
        't.classList.add("sv-edit-hover");' +
      '},true);' +
      'document.addEventListener("mouseout",function(e){' +
        'var t=e.target;if(t&&t.classList)t.classList.remove("sv-edit-hover");' +
      '},true);' +
      'document.addEventListener("click",function(e){' +
        'if(e.target&&e.target.isContentEditable)return;' +
        'var field=e.target.closest&&e.target.closest("input,textarea,select");' +
        'if(field){postSelect(field);e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();return;}' +
        'var el=resolveTarget(e.target);' +
        'if(!el)return;' +
        'e.preventDefault();e.stopPropagation();' +
        'if(e.stopImmediatePropagation)e.stopImmediatePropagation();' +
        'if((e.metaKey||e.ctrlKey)&&el.getAttribute("data-more-nav")){' +
          'try{parent.postMessage({type:"lcr:navigate-slug",slug:el.getAttribute("data-more-nav")},"*");}catch(err){}' +
          'return;' +
        '}' +
        'postSelect(el);' +
      '},true);' +
      'document.addEventListener("contextmenu",function(e){' +
        'e.preventDefault();' +
        'var el=resolveTarget(e.target);' +
        'if(el)markSelected(el);' +
        'var img=e.target&&e.target.closest?e.target.closest("img"):null;' +
        'var imageSrc=img?(img.getAttribute("src")||""):"";' +
        'var imageSlot=img?(img.getAttribute("data-more-image")||""):"";' +
        'try{parent.postMessage({type:"more:canvas-context",x:e.clientX,y:e.clientY,hasSelection:!!selected,imageSrc:imageSrc,imageSlot:imageSlot},"*");}catch(err){}' +
      '},true);' +
      'var multi=[];' +
      'function clearMulti(){' +
        'document.querySelectorAll(".sv-edit-selected").forEach(function(n){n.classList.remove("sv-edit-selected");});' +
        'multi=[];selected=null;' +
      '}' +
      'function selectAllHtml(){' +
        'clearMulti();' +
        'var nodes=document.body?document.body.querySelectorAll("*"):[];' +
        'var cand=[];' +
        'for(var i=0;i<nodes.length;i++){' +
          'var n=nodes[i];' +
          'var tag=(n.tagName||"").toLowerCase();' +
          'if(tag==="script"||tag==="style"||tag==="html"||tag==="body")continue;' +
          'if(isEditableText(n)||tag==="img"||tag==="button"||tag==="a"||n.hasAttribute("data-more-nav")||n.hasAttribute("data-more-image"))cand.push(n);' +
        '}' +
        'var kept=cand.filter(function(n){return !cand.some(function(o){return o!==n&&n.contains(o);});});' +
        'kept.forEach(function(n){n.classList.add("sv-edit-selected");});' +
        'multi=kept;selected=kept[0]||null;' +
        'try{parent.postMessage({type:"more:html-selected-count",count:kept.length},"*");}catch(err){}' +
      '}' +
      'window.addEventListener("message",function(e){' +
        'var d=e.data;if(!d)return;' +
        'if(d.type==="more:html-select-all"){selectAllHtml();return;}' +
        'if(d.type!=="more:html-delete-selected")return;' +
        'var list=multi.length?multi.slice():(selected?[selected]:[]);' +
        'list.forEach(function(n){' +
          'if(!n||!n.parentNode||n===document.body||n===document.documentElement)return;' +
          'n.remove();' +
        '});' +
        'clearMulti();postHtml();' +
      '});' +
      'document.addEventListener("dblclick",function(e){' +
        'var img=e.target.closest&&e.target.closest("img[data-more-image]");' +
        'if(img){' +
          'e.preventDefault();e.stopPropagation();' +
          'var slot=img.getAttribute("data-more-image");' +
          'if(slot){try{parent.postMessage({type:"more:pick-image",slot:slot},"*");}catch(err){}}' +
          'return;' +
        '}' +
        'var t=resolveTarget(e.target);' +
        'if(!t||!isEditableText(t))return;' +
        'e.preventDefault();e.stopPropagation();' +
        'postSelect(t);' +
        't.contentEditable="true";t.focus();' +
        'try{var r=document.createRange();r.selectNodeContents(t);var s=window.getSelection();s.removeAllRanges();s.addRange(r);}catch(err){}' +
      '},true);' +
      'document.addEventListener("focusout",function(e){' +
        'var t=e.target;if(!t||t.contentEditable!=="true")return;' +
        't.contentEditable="false";t.classList.remove("sv-edit-hover");' +
        'postHtml();' +
        'postSelect(t);' +
      '},true);' +
      'document.addEventListener("keydown",function(e){' +
        'var t=e.target;if(!t||t.contentEditable!=="true")return;' +
        'if(e.key==="Escape"){t.blur();e.preventDefault();}' +
        'if(e.key==="Enter"&&!e.shiftKey){t.blur();e.preventDefault();}' +
      '},true);' +
      'window.addEventListener("message",function(e){' +
        'if(!e.data)return;' +
        'if(e.data.type==="more:html-deselect")clearSelChrome();' +
        'if(e.data.type==="more:html-reselect"&&e.data.editId){' +
          'var el=document.querySelector("[data-sv-edit=\\""+String(e.data.editId).replace(/"/g,"")+"\\"]");' +
          'if(el)markSelected(el);' +
        '}' +
        'if(e.data.type==="more:html-preview-style"&&e.data.editId){' +
          'var tel=document.querySelector("[data-sv-edit=\\""+String(e.data.editId).replace(/"/g,"")+"\\"]");' +
          'if(!tel||!tel.style)return;' +
          'if(!e.data.value)tel.style.removeProperty(e.data.prop);' +
          'else tel.style.setProperty(e.data.prop,e.data.value);' +
        '}' +
      '});' +
    '})();';
  }

  /** In-editor iframe: postMessage to parent to switch State pages. */
  function buildBridgeScript(html) {
    if (!shouldInjectNav(html)) return '';
    const routes = (typeof State !== 'undefined' && State.get)
      ? (State.get('templateNavigation') || []) : [];
    const from = getCurrentSlug();

    return '(function(){' +
      'var ROUTES=' + _safeJsonForScript(routes) + ';' +
      'var FROM=' + _safeJsonForScript(from) + ';' +
      _labelResolverPrelude() +
      'function postSlug(s){if(s&&window.parent&&window.parent!==window)parent.postMessage({type:"lcr:navigate-slug",slug:s},"*");}' +
      'function onClick(e){' +
        'if(e.__svProtoHandled)return;' +
        // Canvas edit bridge owns plain clicks; only Ctrl/Cmd+click navigates there.
        'if(window.__svEditBridge&&!(e.metaKey||e.ctrlKey))return;' +
        'if(e.target.closest("input,textarea,select,label"))return;' +
        'var nav=e.target.closest("[data-more-nav]");' +
        'if(nav){e.preventDefault();e.stopPropagation();postSlug(nav.getAttribute("data-more-nav"));return;}' +
        'var btn=e.target.closest("a,.btn,button");' +
        'if(btn){' +
          'var t=(btn.textContent||"").replace(/\\s+/g," ").trim();' +
          'if(t){' +
            'for(var i=0;i<ROUTES.length;i++){' +
              'var r=ROUTES[i];' +
              'if(r.from!==FROM)continue;' +
              'if(t===r.match||t.indexOf(r.match)>=0||r.match.indexOf(t)>=0){' +
                'e.preventDefault();e.stopPropagation();postSlug(r.to);return;}' +
            '}' +
          '}' +
          'var guessed=resolveLabel(t);' +
          'if(guessed){e.preventDefault();e.stopPropagation();postSlug(guessed);return;}' +
        '}' +
        'var a=e.target.closest("a[href]");' +
        'if(!a)return;' +
        'e.preventDefault();e.stopPropagation();' +
        'var h=a.getAttribute("href")||"";' +
        'if(!h||h==="#"||h.indexOf("javascript:")===0)return;' +
        'if(/^https?:/i.test(h)||h.indexOf("\\u002f\\u002f")===0){parent.postMessage({type:"lcr:open-url",url:h},"*");return;}' +
        'var slug=h.replace(/^\\.?\\//,"").replace(/\\.html?$/i,"").split(/[?#]/)[0];' +
        'postSlug(slug);' +
      '}' +
      'document.addEventListener("click",onClick,true);' +
      'document.addEventListener("submit",function(e){if(e.target.matches("form[data-more-form]"))return;e.preventDefault();e.stopPropagation();},true);' +
    '})();';
  }

  /**
   * Preview-pane extras only (hover, resize, state inject, form reporting).
   * Navigation is exclusively buildBridgeScript — never duplicate click handlers here.
   */
  function buildPreviewTailScript() {
    return '(function(){' +
      'document.addEventListener("mouseover",function(e){' +
        'var el=e.target.closest("[class]");' +
        'if(el)parent.postMessage({type:"lcr:hover",cls:[].join.call(el.classList,".")},"*");' +
      '});' +
      'document.addEventListener("focusin",function(e){' +
        'if(e.target.className)parent.postMessage({type:"lcr:focus",cls:[].join.call(e.target.classList,".")},"*");' +
      '});' +
      'if(typeof ResizeObserver!=="undefined"){' +
        'var ro=new ResizeObserver(function(){' +
          'parent.postMessage({type:"lcr:resize",width:document.documentElement.clientWidth},"*");' +
        '});' +
        'ro.observe(document.documentElement);' +
      '}' +
      'document.addEventListener("submit",function(e){' +
        'if(e.target.matches("form[data-more-form]"))return;' +
        'e.preventDefault();e.stopPropagation();' +
        'var form=e.target;' +
        'parent.postMessage({type:"lcr:form-submit",id:form.id||form.className||"form"},"*");' +
      '},true);' +
      'window.__more_inject=function(selector,pseudo,enable){' +
        'var prev=document.getElementById("__sv_inject");if(prev)prev.remove();' +
        'if(!enable||!pseudo)return;' +
        'var css="";' +
        'if(pseudo==="hover")css=selector+"{filter:brightness(0.93);cursor:pointer;}";' +
        'if(pseudo==="focus")css=selector+"{outline:2px solid #1A56DB!important;outline-offset:2px!important;}";' +
        'if(pseudo==="active")css=selector+"{filter:brightness(0.85)!important;transform:scale(0.97)!important;}";' +
        'if(pseudo==="reduced-motion")css="*,*::before,*::after{animation-duration:0.001ms!important;transition-duration:0.001ms!important;}";' +
        'var s=document.createElement("style");s.id="__sv_inject";s.textContent=css;document.head.appendChild(s);' +
      '};' +
    '})();';
  }

  /** Join optional tail scripts (preview stamp, guards) into one block. */
  function composeTailScript(parts) {
    if (!parts) return '';
    var list = Array.isArray(parts) ? parts : [parts];
    return list.filter(/** Reuse p and trim the supplied value. */ function (p) { return p && String(p).trim(); }).join('\n');
  }

  /** Blob / open-in-tab: switch pages inside the tab without a parent editor. */
  function buildStandaloneNavScript(pageData, routes, initialSlug) {
    return '(function(){' +
      'var PAGES=' + _safeJsonForScript(pageData) + ';' +
      'var ROUTES=' + _safeJsonForScript(routes || []) + ';' +
      'var FROM=' + JSON.stringify(initialSlug || (pageData[0] && pageData[0].slug) || 'home') + ';' +
      _labelResolverPrelude() +
      'function norm(s){if(!s)return"";return String(s).toLowerCase().replace(/\\s+/g,"-").replace(/[^a-z0-9-]/g,"");}' +
      'function bodyHtml(full){var m=full.match(/<body[^>]*>([\\s\\S]*)<\\/body>/i);return m?m[1]:full;}' +
      'function headStyles(full){var out="",re=/<style[^>]*>([\\s\\S]*?)<\\/style>/gi,m;while((m=re.exec(full)))out+=m[1]+"\\n";return out;}' +
      'function pageTitle(full){var m=full.match(/<title[^>]*>([\\s\\S]*?)<\\/title>/i);return m?m[1].replace(/\\s+/g," ").trim():"";}' +
      'function showPage(slug){' +
        'var p=PAGES.find(function(x){return x.slug===slug||norm(x.slug)===norm(slug);});if(!p)return;' +
        'FROM=p.slug;' +
        'var st=document.getElementById("sv-pages-css");if(st)st.textContent=headStyles(p.html);' +
        'var root=document.getElementById("sv-page-root");' +
        'var inner=bodyHtml(p.html);' +
        'if(root){root.innerHTML=inner;}else{document.body.innerHTML=inner;}' +
        'var t=pageTitle(p.html);if(t)document.title=t;' +
        'wire();' +
      '}' +
      'function onClick(e){' +
        'if(e.__svProtoHandled)return;' +
        'if(e.target.closest("input,textarea,select,label"))return;' +
        'var nav=e.target.closest("[data-more-nav]");' +
        'if(nav){e.preventDefault();e.stopPropagation();showPage(nav.getAttribute("data-more-nav"));return;}' +
        'var btn=e.target.closest("a,.btn,button");' +
        'if(btn){' +
          'var t=(btn.textContent||"").replace(/\\s+/g," ").trim();' +
          'if(t){' +
            'for(var i=0;i<ROUTES.length;i++){' +
              'var r=ROUTES[i];' +
              'if(r.from!==FROM)continue;' +
              'if(t===r.match||t.indexOf(r.match)>=0||r.match.indexOf(t)>=0){' +
                'e.preventDefault();e.stopPropagation();showPage(r.to);return;}' +
            '}' +
            'var guessed=resolveLabel(t);' +
            'if(guessed){e.preventDefault();e.stopPropagation();showPage(guessed);return;}' +
          '}' +
        '}' +
        'var a=e.target.closest("a[href]");if(!a)return;' +
        'e.preventDefault();e.stopPropagation();' +
        'var h=a.getAttribute("href")||"";' +
        'if(!h||h==="#"||h.indexOf("javascript:")===0)return;' +
        'if(/^https?:/i.test(h)||h.indexOf("\\u002f\\u002f")===0){window.open(h,"_blank","noopener");return;}' +
        'var slug=h.replace(/^\\.?\\//,"").replace(/\\.html?$/i,"").split(/[?#]/)[0];' +
        'if(slug)showPage(slug);' +
      '}' +
      'function wire(){document.removeEventListener("click",onClick,true);document.addEventListener("click",onClick,true);}' +
      'wire();' +
      'document.addEventListener("submit",function(e){if(e.target.matches("form[data-more-form]"))return;e.preventDefault();e.stopPropagation();},true);' +
    '})();';
  }

  /** Compute strip inline scripts. Returns the transformed text. */
  function _stripInlineScripts(html) {
    if (!html) return html;
    return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  }

  /** Sanitize template html. Returns doc. */
  function sanitizeTemplateHtml(html) {
    if (!html) return html;
    var doc = html;
    doc = doc.replace(/<base\b[^>]*>/gi, '');
    doc = doc.replace(/\s+on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    doc = doc.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, /** Complete doc.replace; run test and slugForLabel. */ function (_, attrs, inner) {
      var cleaned = attrs
        .replace(/\s+href\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/\s+target\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
      if (!/role\s*=/i.test(cleaned)) cleaned += ' role="button"';
      if (!/data-more-nav\s*=/i.test(cleaned)) {
        var slug = slugForLabel(inner);
        if (slug) cleaned += ' data-more-nav="' + slug + '"';
      }
      return '<a' + cleaned + ' href="#">' + inner + '</a>';
    });
    doc = doc.replace(/<form\b([^>]*)>/gi, /** Complete doc.replace. */ function (_, attrs) {
      var cleaned = attrs
        .replace(/\s+action\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/\s+target\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
      return '<form' + cleaned + ' action="#">';
    });
    return doc;
  }

  /** Compute extract head inner. Returns the value selected by the condition. */
  function _extractHeadInner(html) {
    var m = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
    return m ? m[1] : '';
  }

  /** Compute extract body inner. Returns the value selected by the condition. */
  function _extractBodyInner(html) {
    var m = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    return m ? m[1] : html;
  }

  /** Compute inject script tag. Returns html. */
  function _injectScriptTag(html, script, position) {
    if (!script) return html;
    var tag = '<script>' + script + '<\/script>';
    if (position === 'end' || position === 'both') {
      if (/<\/body>/i.test(html)) html = html.replace(/<\/body>/i, tag + '\n</body>');
      else html = html + tag;
    }
    if (position === 'start' || position === 'both') {
      if (/<body[^>]*>/i.test(html)) {
        html = html.replace(/<body([^>]*)>/i, '<body$1>\n' + tag + '\n');
      } else if (position === 'start') {
        html = tag + html;
      }
    }
    return html;
  }

  /** Compute inject nav script. Returns the result of prepareEditorIframeHtml. */
  function injectNavScript(html) {
    if (!html) return html;
    return prepareEditorIframeHtml(html, '');
  }

  /** Prepare passthrough html. Returns the result of prepareEditorIframeHtml. */
  function preparePassthroughHtml(html) {
    if (!html) return html;
    return prepareEditorIframeHtml(html, '');
  }

  /**
   * Rebuild a clean srcdoc: page markup first, all scripts appended after body
   * so inline </script> in template HTML cannot break our bridge.
   * opts.prepend — scripts that must run before nav (e.g. canvas edit/select).
   */
  function prepareEditorIframeHtml(html, tailScript, opts) {
    if (!html) return html;
    html = sanitizeTemplateHtml(html);
    var bridge = buildBridgeScript(html);
    var headInner = _stripInlineScripts(_extractHeadInner(html));
    var bodyInner = _stripInlineScripts(_extractBodyInner(html));
    var prepend = (opts && opts.prepend) || '';
    var scripts = '';
    if (prepend) scripts += '<script>' + prepend + '<\/script>\n';
    if (bridge) scripts += '<script>' + bridge + '<\/script>\n';
    if (tailScript) scripts += '<script>' + tailScript + '<\/script>\n';
    if (!/<html[\s>]/i.test(html)) {
      return bodyInner + scripts;
    }
    return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">' + headInner +
      '</head><body>' + bodyInner + scripts + '</body></html>';
  }

  /**
   * Live HTML for a page: prefers edited rawPageHtml over the original bundle seed.
   * Used by canvas, preview, and open-in-tab so all surfaces share one truth.
   */
  function getLivePageHtml(pageOrSlug) {
    if (typeof State === 'undefined') return '';
    if (typeof State._flushActivePage === 'function') State._flushActivePage();

    var pages = _pages();
    var page = null;
    if (pageOrSlug && typeof pageOrSlug === 'object') {
      page = pageOrSlug;
    } else if (pageOrSlug) {
      page = pages.find(/** Reuse p and match p.slug to page or slug or match p.id to page or slug. */ function (p) {
        return p && (p.slug === pageOrSlug || p.id === pageOrSlug);
      }) || null;
    } else {
      page = (State.getActivePage && State.getActivePage()) || null;
    }
    if (!page) return '';

    if (page.rawPageHtmlDirty && !page.rawPageHtml) return '';

    if (page.id === State.getActivePageId() && State.get('rawPageHtml')) {
      return State.get('rawPageHtml');
    }
    if (page.rawPageHtml) return page.rawPageHtml;

    // Bundle seeds only apply to pages that still belong to a template import.
    // Blank / New-file pages must not resurrect HTML from a leftover seed.
    if (!page.templateBundle) return '';

    var bundle = State.get('templateBundlePages') || [];
    if (!bundle.length) return '';
    var bp = bundle.find(/** Reuse b and match b.slug to page.slug. */ function (b) { return b && b.slug === page.slug; });
    return (bp && bp.html) || '';
  }

  /** Keep templateBundlePages in sync when founders edit HTML in passthrough. */
  function syncBundlePageHtml(slug, html) {
    if (!slug || !html || typeof State === 'undefined' || !State.get) return;
    var bundle = (State.get('templateBundlePages') || []).slice();
    if (!bundle.length) return;
    var hit = false;
    for (var i = 0; i < bundle.length; i++) {
      if (bundle[i] && bundle[i].slug === slug) {
        bundle[i] = Object.assign({}, bundle[i], { html: html });
        hit = true;
        break;
      }
    }
    if (hit) State.set('templateBundlePages', bundle);
  }

  /** Collect page data. Returns page data. */
  function collectPageData() {
    if (typeof State !== 'undefined' && typeof State._flushActivePage === 'function') {
      State._flushActivePage();
    }
    var pages = _pages();
    var bundlePages = (typeof State !== 'undefined' && State.get)
      ? (State.get('templateBundlePages') || []) : [];
    var pageData = [];
    var activeId = (typeof State.getActivePageId === 'function') ? State.getActivePageId() : null;

    pages.forEach(/** Update html, clean from pages. */ function (p, i) {
      if (!p) return;
      var html = '';
      if (typeof SiteTruth !== 'undefined' && SiteTruth.getLiveHtml) {
        html = SiteTruth.getLiveHtml(p);
      } else if (p.id === activeId && State.get('rawPageHtml')) {
        html = State.get('rawPageHtml');
      } else if (p.rawPageHtml) {
        html = p.rawPageHtml;
      }
      if (!html && p.slug) {
        var bp = bundlePages.find(/** Reuse b and match b.slug to p.slug. */ function (b) { return b && b.slug === p.slug; });
        if (bp) html = bp.html;
      }
      if (!html && bundlePages[i]) html = bundlePages[i].html;
      if (!html) return;
      var clean = sanitizeTemplateHtml(html);
      if (typeof HtmlResponsive !== 'undefined' && HtmlResponsive.injectForPage) {
        clean = HtmlResponsive.injectForPage(clean, p);
      } else if (typeof HtmlResponsive !== 'undefined' && HtmlResponsive.injectIntoHtml) {
        var map = (p.id === activeId && State.get)
          ? (State.get('htmlResponsive') || p.htmlResponsive || {})
          : (p.htmlResponsive || {});
        clean = HtmlResponsive.injectIntoHtml(clean, map);
      }
      pageData.push({
        slug: p.slug || (bundlePages[i] && bundlePages[i].slug) || ('page-' + i),
        name: p.name || (bundlePages[i] && bundlePages[i].name) || ('Page ' + (i + 1)),
        html: clean,
      });
    });

    if (!pageData.length && bundlePages.length) {
      bundlePages.forEach(/** Apply sanitizeTemplateHtml to this entry. */ function (bp, i) {
        if (!bp || !bp.html) return;
        pageData.push({
          slug: bp.slug || ('page-' + i),
          name: bp.name || ('Page ' + (i + 1)),
          html: sanitizeTemplateHtml(bp.html),
        });
      });
    }
    return pageData;
  }

  /** Full HTML for Open in Tab — self-contained multi-page router (no parent editor). */
  function buildOpenTabHtml() {
    if (typeof State === 'undefined') return '';
    if (typeof State._flushActivePage === 'function') State._flushActivePage();
    var pageData = collectPageData();
    if (!pageData.length) {
      var single = State.get('rawPageHtml');
      if (!single) return '';
      single = sanitizeTemplateHtml(single);
      var script = buildStandaloneNavScript([{ slug: getCurrentSlug(), name: 'Page', html: single }], [], getCurrentSlug());
      return '<!DOCTYPE html><html lang="en"><head>' + _extractHeadInner(single) +
        '<style id="sv-pages-css"></style></head><body><div id="sv-page-root">' +
        _extractBodyInner(single) + '</div><script>' + script + '<\/script></body></html>';
    }
    var currentSlug = getCurrentSlug();
    var initial = pageData.find(/** Match p.slug to current slug. */ function (p) { return p.slug === currentSlug; }) || pageData[0];
    var routes = State.get('templateNavigation') || [];
    var script = buildStandaloneNavScript(pageData, routes, initial.slug);
    return '<!DOCTYPE html><html lang="en"><head>' + _extractHeadInner(initial.html) +
      '<style id="sv-pages-css"></style></head><body><div id="sv-page-root">' +
      _extractBodyInner(initial.html) + '</div><script>' + script + '<\/script></body></html>';
  }

  /** Compute navigate to slug. */
  function navigateToSlug(slug) {
    if (!slug || typeof State === 'undefined' || !State.switchPage) return false;
    const pg = resolvePage(slug);
    if (!pg) {
      if (typeof UI !== 'undefined' && UI.showToast) {
        UI.showToast('Page not found: ' + slug, true);
      }
      return false;
    }

    if (typeof State._flushActivePage === 'function') State._flushActivePage();
    State.switchPage(pg.id);
    if (typeof Pages !== 'undefined' && Pages.render) Pages.render();
    if (typeof Canvas !== 'undefined') {
      if (Canvas.invalidatePassthrough) Canvas.invalidatePassthrough();
      if (Canvas.renderAll) Canvas.renderAll();
    }
    if (typeof CanvasPreview !== 'undefined' && CanvasPreview.syncNow) CanvasPreview.syncNow();
    if (typeof UI !== 'undefined' && UI.showToast) {
      UI.showToast('Opened ' + (pg.name || slug));
    }
    return true;
  }

  /** Compute navigate to page id. */
  function navigateToPageId(pageId) {
    if (!pageId || typeof State === 'undefined' || !State.switchPage) return false;
    if (navigateToSlug(pageId)) return true;
    const pg = _pages().find(/** Match p.id to page id. */ function (p) { return p.id === pageId; });
    if (!pg) return false;
    if (typeof State._flushActivePage === 'function') State._flushActivePage();
    State.switchPage(pg.id);
    if (typeof Pages !== 'undefined') Pages.render();
    if (typeof Canvas !== 'undefined') {
      if (Canvas.invalidatePassthrough) Canvas.invalidatePassthrough();
      if (Canvas.renderAll) Canvas.renderAll();
    }
    if (typeof CanvasPreview !== 'undefined' && CanvasPreview.syncNow) CanvasPreview.syncNow();
    return true;
  }

  /** Initialize message listener. */
  function initMessageListener() {
    if (initMessageListener._done) return;
    initMessageListener._done = true;
    window.addEventListener('message', /** Handle message for window; run navigateToSlug and navigateToPageId. */ function (e) {
      if (!e.data || typeof e.data !== 'object') return;
      if (e.data.type === 'lcr:navigate-slug' && e.data.slug) {
        navigateToSlug(e.data.slug);
        return;
      }
      if (e.data.type === 'lcr:navigate-page' && e.data.pageId) {
        navigateToPageId(e.data.pageId);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMessageListener);
  } else {
    initMessageListener();
  }

  window.moreNavigatePage = navigateToSlug;

  return {
    getCurrentSlug,
    slugToPageIdMap,
    resolvePage,
    shouldInjectNav,
    buildBridgeScript,
    buildPreviewTailScript,
    composeTailScript,
    buildStandaloneNavScript,
    buildHardNavGuardScript,
    buildCanvasEditBridgeScript,
    injectNavScript,
    sanitizeTemplateHtml,
    preparePassthroughHtml,
    prepareEditorIframeHtml,
    buildOpenTabHtml,
    collectPageData,
    getLivePageHtml,
    syncBundlePageHtml,
    navigateToSlug,
    navigateToPageId,
    initMessageListener,
  };
})();

window.TemplateNav = TemplateNav;
