/**
 * export-zip.js — more Design Tool
 *
 * Single Export button → ZIP file the developer can unzip and run.
 *
 * HTML target  →  unzip, open index.html in browser. Done.
 * React target →  unzip, npm install, npm run dev. Done.
 *
 * No CDN dependencies. The ZIP is written in pure JS using the ZIP
 * specification (PKWARE .ZIP File Format Specification, section 4).
 * Files are stored uncompressed (method 0) — universally supported,
 * zero risk of decompressor edge-cases, and text files compress well
 * at the OS level anyway when the developer re-zips for deployment.
 *
 * Globals consumed:  State, CodeGen
 * Global exposed:    ExportZip  (ExportZip.downloadZip(target, options))
 */

var ExportZip = (/** Initialize the export zip module in its private scope. */ () => {

  // ─────────────────────────────────────────────
  // § 1  Pure-JS ZIP writer (store / method 0)
  // ─────────────────────────────────────────────

  const _enc = /** Compute enc. Returns the result of encode. */ str => new TextEncoder().encode(str);

  /** CRC-32 lookup table (IEEE 802.3 polynomial 0xEDB88320). */
  const _CRC_TABLE = (/** Initialize the export zip module in its private scope. */ () => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let j = 0; j < 8; j++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c;
    }
    return t;
  })();

  /** Compute crc32. */
  function _crc32(bytes) {
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) {
      crc = _CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  /** Write a little-endian 16-bit value into buf at offset. */
  function _u16(buf, off, val) {
    buf[off]     =  val        & 0xFF;
    buf[off + 1] = (val >>> 8) & 0xFF;
  }

  /** Write a little-endian 32-bit value into buf at offset. */
  function _u32(buf, off, val) {
    buf[off]     =  val         & 0xFF;
    buf[off + 1] = (val >>>  8) & 0xFF;
    buf[off + 2] = (val >>> 16) & 0xFF;
    buf[off + 3] = (val >>> 24) & 0xFF;
  }

  /**
   * Build a ZIP Uint8Array from a plain object mapping
   * filename strings → Uint8Array file data.
   *
   * @param {Object.<string, Uint8Array>} files
   * @returns {Uint8Array}
   */
  function buildZip(files) {
    const entries = Object.entries(files);

    // First pass — build local file records and collect central-dir info.
    const localBlocks = [];   // Uint8Array for each local file header + data
    const cdEntries   = [];   // { nameBytes, crc, size, offset }

    let offset = 0;

    for (const [name, data] of entries) {
      const nameBytes = _enc(name);
      const crc       = _crc32(data);
      const size      = data.length;

      // Local file header  (30 bytes + filename)
      const lhLen = 30 + nameBytes.length;
      const lh    = new Uint8Array(lhLen);

      _u32(lh,  0, 0x04034B50); // Local file header signature
      _u16(lh,  4, 20);         // Version needed: 2.0
      _u16(lh,  6, 0);          // General purpose bit flag
      _u16(lh,  8, 0);          // Compression method: store
      _u16(lh, 10, 0);          // Last mod time
      _u16(lh, 12, 0);          // Last mod date
      _u32(lh, 14, crc);        // CRC-32
      _u32(lh, 18, size);       // Compressed size
      _u32(lh, 22, size);       // Uncompressed size
      _u16(lh, 26, nameBytes.length); // File name length
      _u16(lh, 28, 0);          // Extra field length
      lh.set(nameBytes, 30);

      localBlocks.push(lh, data);
      cdEntries.push({ nameBytes, crc, size, offset });
      offset += lhLen + size;
    }

    // Second pass — central directory records (46 bytes + filename each).
    const cdBlocks = [];
    let cdSize = 0;
    const cdOffset = offset;

    for (const e of cdEntries) {
      const cdLen = 46 + e.nameBytes.length;
      const cd    = new Uint8Array(cdLen);

      _u32(cd,  0, 0x02014B50); // Central directory signature
      _u16(cd,  4, 20);         // Version made by
      _u16(cd,  6, 20);         // Version needed
      _u16(cd,  8, 0);          // General purpose bit flag
      _u16(cd, 10, 0);          // Compression method: store
      _u16(cd, 12, 0);          // Last mod time
      _u16(cd, 14, 0);          // Last mod date
      _u32(cd, 16, e.crc);      // CRC-32
      _u32(cd, 20, e.size);     // Compressed size
      _u32(cd, 24, e.size);     // Uncompressed size
      _u16(cd, 28, e.nameBytes.length); // File name length
      _u16(cd, 30, 0);          // Extra field length
      _u16(cd, 32, 0);          // File comment length
      _u16(cd, 34, 0);          // Disk number start
      _u16(cd, 36, 0);          // Internal file attributes
      _u32(cd, 38, 0);          // External file attributes
      _u32(cd, 42, e.offset);   // Relative offset of local header
      cd.set(e.nameBytes, 46);

      cdBlocks.push(cd);
      cdSize += cdLen;
    }

    // End of central directory record (22 bytes).
    const eocd = new Uint8Array(22);
    _u32(eocd,  0, 0x06054B50); // EOCD signature
    _u16(eocd,  4, 0);          // Disk number
    _u16(eocd,  6, 0);          // Disk with CD start
    _u16(eocd,  8, entries.length); // CD entries on this disk
    _u16(eocd, 10, entries.length); // Total CD entries
    _u32(eocd, 12, cdSize);     // Size of central directory
    _u32(eocd, 16, cdOffset);   // Offset of CD
    _u16(eocd, 20, 0);          // Comment length

    // Concatenate everything into one Uint8Array.
    const all    = [...localBlocks, ...cdBlocks, eocd];
    const total  = all.reduce(/** Combine n and b.length. */ (n, b) => n + b.length, 0);
    const result = new Uint8Array(total);
    let pos = 0;
    for (const b of all) { result.set(b, pos); pos += b.length; }
    return result;
  }

  // ─────────────────────────────────────────────
  // ─────────────────────────────────────────────
  // § 2  Design tokens — generated dynamically from State.get('tokens')
  // ─────────────────────────────────────────────

  const TOKEN_CATEGORIES_EXPORT = [
    'colors', 'spacing', 'typography', 'radius', 'shadow', 'opacity', 'duration'
  ];

  /** Build tokens.css from the live State.get('tokens') object. */
  function _buildTokensCSS() {
    const tokens = (typeof State !== 'undefined' && State.get('tokens')) || {};
    const lines = [
      '/* Design tokens — exported from more */',
      ':root {',
    ];
    const labels = {
      colors: 'Color', spacing: 'Spacing', typography: 'Typography',
      radius: 'Radius', shadow: 'Shadow', opacity: 'Opacity', duration: 'Duration',
    };
    TOKEN_CATEGORIES_EXPORT.forEach(/** Collect this entry in lines. */ cat => {
      const entries = Object.entries(tokens[cat] || {});
      if (!entries.length) return;
      lines.push('');
      lines.push(`  /* ── ${labels[cat]} ── */`);
      entries.forEach(/** Apply name.startsWith to this entry. */ ([name, val]) => {
        const cssName = name.startsWith('--') ? name : `--${name}`;
        lines.push(`  ${cssName}: ${val};`);
      });
    });
    lines.push('}');
    return lines.join('\n');
  }

  // § 3  Asset extraction helpers
  // ─────────────────────────────────────────────

  /** djb2 hash → 6-char base-36 string for stable filenames. */
  function _shortHash(str) {
    let h = 5381;
    const lim = Math.min(str.length, 8192);
    for (let i = 0; i < lim; i++) h = (((h << 5) + h) + str.charCodeAt(i)) >>> 0;
    return h.toString(36).padStart(6, '0').slice(-6);
  }

  /** Label → safe filename stem. */
  function _stem(label) {
    return (label || 'image')
      .toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
      .replace(/^-+|-+$/g, '') || 'image';
  }

  /** base64 string → Uint8Array. */
  function _b64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  /**
   * Walk all elements (including .children arrays) and pull every
   * data-URI image out into a separate asset file.
   * Mutates el.src on the CLONE to a relative `assets/<file>` path.
   * Returns array of { filename, bytes: Uint8Array }.
   */
  function _extractImages(elements) {
    const assets = [];
    const seen   = new Map(); // dataUri → 'assets/<filename>'

    /** Visit el. */
    function visit(el) {
      if (!el) return;
      if (el.type === 'image' && typeof el.src === 'string' && el.src.startsWith('data:')) {
        const uri = el.src;
        if (seen.has(uri)) {
          el.src = seen.get(uri);
        } else {
          const semi  = uri.indexOf(';');
          const comma = uri.indexOf(',');
          const mime  = uri.slice(5, semi);          // e.g. "image/png"
          const b64   = uri.slice(comma + 1);
          const ext   = mime === 'image/svg+xml' ? 'svg' : mime === 'image/jpeg' ? 'jpg' : (mime.split('/')[1] || 'png');
          const name  = `${_stem(el.label)}-${_shortHash(uri)}.${ext}`;
          const path  = `assets/${name}`;

          assets.push({ filename: name, bytes: _b64ToBytes(b64) });
          seen.set(uri, path);
          el.src = path;
        }
      }
      if (Array.isArray(el.children)) el.children.forEach(visit);
    }

    Object.values(elements).forEach(visit);
    return assets;
  }

  // ─────────────────────────────────────────────
  // § 4  Page snapshots & shared helpers
  // ─────────────────────────────────────────────

  const _FONT_LINKS = [
    '  <link rel="preconnect" href="https://fonts.googleapis.com">',
    '  <link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Fraunces:ital,opsz,wght@0,9..144,300;1,9..144,300&family=Geist:wght@300;400;500;600&display=swap" rel="stylesheet">',
  ].join('\n');

  /** Compute page slug. */
  function _pageSlug(name, id, index) {
    const base = String(name || 'page')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
    if (base) return base;
    return `page-${index != null ? index + 1 : String(id || '1').slice(-6)}`;
  }

  /** scope: 'current' | 'full' */
  function _collectPageSnapshots(scope, includeEmpty = false) {
    if (typeof State !== 'undefined' && State._flushActivePage) State._flushActivePage();

    const allPages = ((typeof State !== 'undefined' && State.get && State.get('pages')) || []).filter(p=>scope!=='full'||!p.cmsTemplate);
    if (!allPages.length) {
      const elements = (typeof State !== 'undefined' && State.getAllElements()) || {};
      if (!Object.keys(elements).length) return [];
      return [{
        id: 'page-1',
        name: 'Page 1',
        slug: 'page-1',
        elements: JSON.parse(JSON.stringify(elements)),
        layerOrder: (typeof State !== 'undefined' && State.getLayerOrder) ? [...State.getLayerOrder()] : Object.keys(elements),
        frameWidth: (typeof State !== 'undefined' && State.get('frameWidth')) || 1440,
        frameHeight: (typeof State !== 'undefined' && State.get('frameHeight')) || 900,
      }];
    }

    const list = scope === 'full'
      ? allPages
      : allPages.filter(/** Complete allPages.filter; run State.getActivePageId. */ p => p.id === (State.getActivePageId && State.getActivePageId()));

    return list.map(/** Build a result with id, name, slug, elements, layerOrder, frameWidth. */ (pg, i) => ({
      id: pg.id,
      name: pg.name || `Page ${i + 1}`,
      slug: globalThis.SitePages?.routes().find(p=>p.id===pg.id)?.slug || pg.slug || _pageSlug(pg.name, pg.id, i),
      elements: JSON.parse(JSON.stringify(pg.elements || {})),
      layerOrder: [...(pg.layerOrder || [])],
      frameWidth: pg.desktopFrameSize?.width || pg.frameWidth || 1440,
      frameHeight: pg.desktopFrameSize?.height || pg.frameHeight || 900,
    })).filter(/** Check object.keys.length against 0. */ pg => includeEmpty || Object.keys(pg.elements).length > 0);
  }

  /**
   * Live HTML pages for ship export (passthrough templates).
   * Prefers edited rawPageHtml over the original bundle seed.
   */
  function _collectLiveHtmlPages(scope) {
    if (typeof State === 'undefined') return [];
    if (typeof State._flushActivePage === 'function') State._flushActivePage();

    const allPages = (State.get('pages') || []).filter(p=>scope!=='full'||!p.cmsTemplate);
    const bundle = State.get('templateBundlePages') || [];
    const activeId = State.getActivePageId && State.getActivePageId();
    const list = !allPages.length
      ? []
      : (scope === 'full'
        ? allPages
        : allPages.filter(/** Match p.id to active id. */ function (p) { return p.id === activeId; }));

    const out = [];
    list.forEach(/** Update html from list. */ function (p, i) {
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
        var bp = bundle.find(/** Reuse b and match b.slug to p.slug. */ function (b) { return b && b.slug === p.slug; });
        if (bp) html = bp.html;
      }
      if (!html) return;
      out.push({
        id: p.id,
        name: p.name || ('Page ' + (i + 1)),
        slug: globalThis.SitePages?.routes().find(pg=>pg.id===p.id)?.slug || p.slug || _pageSlug(p.name, p.id, i),
        html: html,
        htmlResponsive: (p.id === activeId && typeof State.get === 'function')
          ? (State.get('htmlResponsive') || p.htmlResponsive || {})
          : (p.htmlResponsive || {}),
      });
    });

    // Single-page project with raw HTML but no pages[] entry
    if (!out.length && State.get('rawPageHtml')) {
      out.push({
        id: 'page-1',
        name: 'Page 1',
        slug: 'home',
        html: State.get('rawPageHtml'),
        htmlResponsive: State.get('htmlResponsive') || {},
      });
    }
    return out;
  }

  /** Compute href for export slug. */
  function _hrefForExportSlug(slug) {
    const s = String(slug || 'home').toLowerCase().trim();
    if (s === 'home' || s === 'index') return 'index.html';
    return s.replace(/[^a-z0-9-]+/g, '-') + '.html';
  }

  /** Compute extract data uris from html. Returns an object containing html, assets. */
  function _extractDataUrisFromHtml(html) {
    const assets = [];
    const seen = new Map();
    const next = String(html || '').replace(
      /src=(["'])(data:image\/[a-zA-Z0-9.+-]+;base64,[^"']+)\1/gi,
      /** Complete String.replace; reuse. */ function (_, q, uri) {
        if (seen.has(uri)) return 'src=' + q + seen.get(uri) + q;
        const mime = (uri.match(/^data:(image\/[a-zA-Z0-9.+-]+);/i) || [])[1] || 'image/png';
        const ext = (mime.split('/')[1] || 'png').replace('jpeg', 'jpg');
        const b64 = uri.slice(uri.indexOf(',') + 1);
        const name = 'img-' + _shortHash(uri) + '.' + ext;
        const path = 'assets/' + name;
        try {
          assets.push({ filename: name, bytes: _b64ToBytes(b64) });
          seen.set(uri, path);
          return 'src=' + q + path + q;
        } catch (_) {
          return _;
        }
      }
    );
    return { html: next, assets };
  }

  /** Compute rewrite live nav links. Returns the transformed text. */
  function _rewriteLiveNavLinks(html) {
    // Ensure <a data-more-nav> get real hrefs for unzip-and-open.
    return String(html || '').replace(/<a\b([^>]*)>/gi, /** Complete String.replace; run attrs.match and _hrefForExportSlug. */ function (tag, attrs) {
      const navM = attrs.match(/\bdata-more-nav\s*=\s*(["'])([^"']+)\1/i);
      if (!navM) return tag;
      const href = _hrefForExportSlug(navM[2]);
      let next = attrs;
      if (/\bhref\s*=/i.test(next)) {
        next = next.replace(/\bhref\s*=\s*(["'])[^"']*\1/i, 'href="' + href + '"');
      } else {
        next += ' href="' + href + '"';
      }
      return '<a' + next + '>';
    });
  }

  /** Compute live nav fallback script. */
  function _liveNavFallbackScript() {
    return '(function(){' +
      'document.addEventListener("click",function(e){' +
        'var el=e.target.closest("[data-more-nav]");' +
        'if(!el)return;' +
        'if(el.tagName==="A"){' +
          'var existing=(el.getAttribute("href")||"").trim();' +
          'if(existing&&existing!=="#"&&existing.indexOf("javascript:")!==0)return;' +
        '}' +
        'var slug=(el.getAttribute("data-more-nav")||"").toLowerCase();' +
        'if(!slug)return;' +
        'e.preventDefault();' +
        'var href=(slug==="home"||slug==="index")?"index.html":slug.replace(/[^a-z0-9-]+/g,"-")+".html";' +
        'location.href=href;' +
      '},true);' +
      'document.addEventListener("submit",function(e){' +
        'var form=e.target;' +
        'if(!form||form.tagName!=="FORM")return;' +
        'var action=(form.getAttribute("action")||"").trim();' +
        'if(!action||action==="#"||action.indexOf("javascript:")===0)e.preventDefault();' +
      '},true);' +
    '})();';
  }

  /** Normalize live document. Returns doc. */
  function _normalizeLiveDocument(html, pageName, htmlResponsive, generated = false) {
    var doc = html || '';
    // Publish keeps real links and form actions. The editor sanitizer
    // turns those into "#" so the canvas iframe cannot navigate away.
    doc = doc.replace(/<base\b[^>]*>/gi, '');
    doc = doc.replace(/\s+on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    if (!generated) doc = doc.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    doc = _rewriteLiveNavLinks(doc);

    var title = pageName || 'Page';
    if (!/<html[\s>]/i.test(doc)) {
      doc = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">' +
        '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
        '<title>' + title.replace(/</g, '') + '</title></head><body>' + doc + '</body></html>';
    } else if (doc.indexOf('<!DOCTYPE') !== 0) {
      doc = '<!DOCTYPE html>' + doc;
    }

    // Ensure a title
    if (!/<title[^>]*>[\s\S]*?<\/title>/i.test(doc)) {
      doc = doc.replace(/<\/head>/i, '<title>' + title.replace(/</g, '') + '</title></head>');
    }

    if (typeof HtmlResponsive !== 'undefined' && HtmlResponsive.injectIntoHtml) {
      doc = HtmlResponsive.injectIntoHtml(doc, htmlResponsive || {});
    }

    // Append nav fallback before </body>
    var navScript = '<script>' + _liveNavFallbackScript() + '<\/script>';
    if (/<\/body>/i.test(doc)) doc = doc.replace(/<\/body>/i, navScript + '\n</body>');
    else doc += navScript;

    return doc;
  }

  /**
   * Ship-quality multi-page ZIP from live template HTML (not CodeGen layers).
   * Flat files: index.html + {slug}.html — unzip and open.
   */
  function _buildLiveHTMLSite(projectName, livePages) {
    const files = {};
    const assetSeen = new Map();
    const pagesMeta = [];

    livePages.forEach(/** Update prepared, files.fileName, files from livePages. */ function (pg) {
      var prepared = _normalizeLiveDocument(pg.html, pg.name, pg.htmlResponsive, pg.generated);
      var extracted = _extractDataUrisFromHtml(prepared);
      prepared = extracted.html;
      extracted.assets.forEach(/** Update files from extracted.assets. */ function (a) {
        if (!assetSeen.has(a.filename)) {
          assetSeen.set(a.filename, true);
          files['assets/' + a.filename] = a.bytes;
        }
      });

      var fileName = _hrefForExportSlug(pg.slug);
      files[fileName] = _enc(prepared);
      pagesMeta.push({ id: pg.id, slug: pg.slug, name: pg.name, file: fileName });

      // Convenience: also write home.html when index is home
      if (fileName === 'index.html' && pg.slug && pg.slug !== 'index') {
        files[pg.slug.replace(/[^a-z0-9-]+/gi, '-') + '.html'] = _enc(prepared);
      }
    });

    // If no index yet, promote first page
    if (!files['index.html'] && livePages.length) {
      var first = livePages[0];
      var firstFile = _hrefForExportSlug(first.slug);
      if (files[firstFile]) {
        files['index.html'] = files[firstFile];
      }
    }

    files['js/nav.js'] = _enc('/* more multi-page navigation */\n' + _liveNavFallbackScript() + '\n');
    files['meta/project.json'] = _enc(JSON.stringify({
      name: projectName,
      exportedAt: new Date().toISOString(),
      target: 'html',
      mode: 'live-html',
      pages: pagesMeta,
    }, null, 2));

    return files;
  }

  /** Compute readme live html. */
  function _readmeLiveHtml(projectName, pageCount) {
    return `# ${projectName}

Exported from more — **live HTML site** (${pageCount} page${pageCount > 1 ? 's' : ''}).

## Quick start

Open \`index.html\` in a browser, or:

\`\`\`bash
npx serve .
\`\`\`

## Pages

Each page is a standalone HTML file in the zip root (\`index.html\` = home).
Navigation uses \`data-more-nav\` (rewritten to real \`.html\` links).
Keep the \`css\`, \`js\` and \`assets\` folders beside the HTML files.
HTML markup, CSS declarations and executable JavaScript are separated into readable files.

## Folder structure

\`\`\`
├── index.html       # Home (or first page)
├── *.html           # Other pages
├── assets/          # Images extracted from the site
├── css/pages/       # Page styles
├── js/pages/        # Page behavior
├── js/nav.js        # Navigation helper
└── meta/project.json
\`\`\`
`;
  }

  /** Compute run with page state. Returns the result of fn. */
  function _runWithPageState(pageSnap, fn) {
    if (typeof State === 'undefined') return fn();
    const orig = {
      getAllElements: State.getAllElements,
      getElement: State.getElement,
      getLayerOrder: State.getLayerOrder,
      get: State.get,
    };
    const cloned = pageSnap.elements;
    State.getAllElements = /** Compute state.get all elements. Returns cloned. */ () => cloned;
    State.getElement = /** Compute state.get element. */ id => cloned[id] || null;
    State.getLayerOrder = () => [...(pageSnap.layerOrder || [])];
    State.get = /** Compute state.get. Returns the result of orig.get.call. */ key => {
      if (key === 'exportPageId') return pageSnap.id;
      if (key === 'frameWidth') return pageSnap.frameWidth || 1440;
      if (key === 'frameHeight') return pageSnap.frameHeight || 900;
      return orig.get.call(State, key);
    };
    try {
      return fn();
    } finally {
      State.getAllElements = orig.getAllElements;
      State.getElement = orig.getElement;
      State.getLayerOrder = orig.getLayerOrder;
      State.get = orig.get;
    }
  }

  /** Parse generated html. Returns an object containing elementCSS, bodyHTML. */
  function _parseGeneratedHTML(fullHTML) {
    const allCSS = [];
    const styleRe = /<style[^>]*>([\s\S]*?)<\/style>/gi;
    let stm;
    while ((stm = styleRe.exec(fullHTML)) !== null) allCSS.push(stm[1].trim());
    const elementCSS = allCSS.filter(Boolean).join('\n\n');
    const bodyM = fullHTML.match(/<body[^>]*>([\s\S]*)<\/body>/i);
    let bodyHTML = bodyM ? bodyM[1].trim() : '';
    bodyHTML = bodyHTML.replace(/<script[\s\S]*?<\/script>/gi, '').trim();
    return { elementCSS, bodyHTML };
  }

  /** Compute sv cls. */
  function _svCls(el) {
    if (typeof CodeGen !== 'undefined' && CodeGen.elementClass) return CodeGen.elementClass(el);
    if (!el) return 'sv-element';
    const base = String(el.label || el.type || 'element')
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .replace(/^-+|-+$/g, '') || 'element';
    if (!el.id) return 'sv-' + base;
    const suffix = String(el.id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(-12);
    return 'sv-' + (suffix ? `${base}-${suffix}` : base);
  }

  /** Compute rewrite asset paths. Returns the transformed text. */
  function _rewriteAssetPaths(html, prefix) {
    return String(html || '')
      .replace(/src="assets\//g, `src="${prefix}assets/`)
      .replace(/href="assets\//g, `href="${prefix}assets/`);
  }

  /** Build router js. */
  function _buildRouterJs(pageSnapshots) {
    const meta = pageSnapshots.map(/** Build a result with id, slug, name. */ p => ({ id: p.id, slug: p.slug, name: p.name }));
    const first = pageSnapshots[0] ? pageSnapshots[0].slug : 'page-1';
    return `/**
 * more export — multi-page router
 * Shows one page section at a time; call moreNavigatePage(slugOrId)
 */
(function () {
  var PAGES = ${JSON.stringify(meta, null, 2)};

  function resolvePage(key) {
    if (!key) return PAGES[0];
    return PAGES.find(function (p) { return p.slug === key || p.id === key; }) || PAGES[0];
  }

  function showPage(key) {
    var pg = resolvePage(key);
    if (!pg) return;
    document.querySelectorAll('[data-more-page]').forEach(function (el) {
      var on = el.getAttribute('data-more-page') === pg.slug || el.id === 'page-' + pg.id;
      el.hidden = !on;
      MoreExportStyles.forElement(el).display = on ? '' : 'none';
    });
    document.title = pg.name + ' — more Export';
    if (location.hash !== '#page-' + pg.slug) {
      try { history.replaceState(null, '', '#page-' + pg.slug); } catch (_) {}
    }
  }

  window.moreNavigatePage = showPage;

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-nav-page]');
    if (!btn) return;
    e.preventDefault();
    showPage(btn.getAttribute('data-nav-page'));
  });

  window.addEventListener('hashchange', function () {
    var slug = (location.hash || '').replace(/^#page-/, '');
    if (slug) showPage(slug);
  });

  var initial = (location.hash || '').replace(/^#page-/, '') || '${first}';
  showPage(initial);
})();
`;
  }

  /** Compute project needs motion runtime. Returns the result of some. */
  function _projectNeedsMotionRuntime(pageSnapshots) {
    if (typeof MotionCompile === 'undefined' || !MotionCompile.pageNeedsRuntime) return false;
    return (pageSnapshots || []).some(/** Reuse pg and select pg.elements and compute page needs runtime. */ function (pg) {
      return pg && pg.elements && MotionCompile.pageNeedsRuntime(pg.elements);
    });
  }

  /** Build interactions js. Returns the result of parts.join. */
  function _buildInteractionsJs(pageSnapshots, assetPrefix, standalone = false) {
    if (typeof State === 'undefined') return '// No interactions\n';
    const links = (State.getProtoLinks && State.getProtoLinks()) || [];

    const slugById = {};
    pageSnapshots.forEach(/** Update slugById from pageSnapshots. */ p => { slugById[p.id] = p.slug; });

    const elementById = {};
    pageSnapshots.forEach(/** Visit each entry while preparing build interactions js. */ pg => {
      const visit=el=>{if(!el)return;elementById[el.id]=el;(el.children||[]).forEach(visit);Object.values(el.responsive||{}).forEach(v=>(v.children||[]).forEach(visit));};
      Object.values(pg.elements || {}).forEach(visit);
    });

    const hasForms = typeof Forms !== 'undefined' && pageSnapshots.some(/** Compute page has forms. */ pg => Forms.pageHasForms(pg.elements));
    const needsMotion = _projectNeedsMotionRuntime(pageSnapshots);
    const parts = [];

    if (!standalone && needsMotion && typeof MotionCompile !== 'undefined' && MotionCompile.runtimeScript) {
      parts.push('/** more export — element motion triggers (click / inView) */\n' + MotionCompile.runtimeScript());
    }

    if (!standalone && hasForms && typeof Forms !== 'undefined' && Forms.buildPageInitScript) {
      parts.push('/** more export — form bindings */\n' + Forms.buildPageInitScript(links, elementById));
    }

    if (!links.length && !hasForms && !needsMotion) {
      return parts.length ? parts.join('\n\n') : '// No proto link interactions defined\n';
    }

    if (!links.length) {
      return parts.length ? parts.join('\n\n') : '// No proto link interactions defined\n';
    }

    const evtMap = { click: 'click', hover: 'mouseenter', mouseenter: 'mouseenter', mouseleave: 'mouseleave', dblclick: 'dblclick', submit: 'submit', change: 'change', invalid: 'invalid' };
    const lines = [
      '/** more export — proto link interactions */',
      '(function () {',
      '  var protoIds='+JSON.stringify(Object.fromEntries(Object.values(elementById).map(el=>['.'+_svCls(el),el.id])))+';',
      `  function q(sel) { var id=protoIds[sel];return (id&&document.querySelector('[data-more-id='+JSON.stringify(id)+']'))||document.querySelector(sel); }`,
      PrototypeOverlays.source(),
    ];

    links.forEach(/** Update body from links. */ link => {
      const srcEl = elementById[link.sourceId];
      if (!srcEl) return;
      // The generated page already initializes native form submission handlers.
      if(standalone && link.trigger==='submit' && ['form-container','form-button'].includes(srcEl.type))return;
      const srcCls = _svCls(srcEl);
      const evt = evtMap[link.trigger] || 'click';
      let body = '';

      switch (link.action) {
        case 'navigate_page': {
          const slug = slugById[link.targetPageId] || link.targetPageId;
          body = `    if (window.moreNavigatePage) window.moreNavigatePage(${JSON.stringify(slug)});\n    else { window.location.href = ${JSON.stringify(standalone ? _hrefForExportSlug(slug) : (assetPrefix || '') + 'pages/' + slug + '.html')}; }`;
          break;
        }
        case 'navigate': {
          const tgt = link.targetFrameId ? elementById[link.targetFrameId] : null;
          if (tgt) body = `    var t=q(".${_svCls(tgt)}"); if(t) t.scrollIntoView({behavior:"smooth",block:"start"});`;
          break;
        }
        case 'overlay': {
          const tgt=elementById[link.targetFrameId];
          if(tgt)body=`    MorePrototypeOverlay.open(q(".${_svCls(tgt)}"),${JSON.stringify({position:link.overlayPosition,background:link.overlayBackground,label:tgt.label})});`;
          break;
        }
        case 'close_overlay':
          body='    MorePrototypeOverlay.close();';
          break;
        case 'url': {
          const url = CodeGen.safeLinkHref(link.url);
          if(url)body = `    window.open(${JSON.stringify(url)}, ${JSON.stringify(link.externalTarget || '_blank')},'noopener');`;
          break;
        }
        case 'scroll': {
          const scrollTgt = link.scrollTargetId ? elementById[link.scrollTargetId] : null;
          if (scrollTgt) {
            body = `    var a=q(".${_svCls(scrollTgt)}"); if(a) a.scrollIntoView({behavior:${JSON.stringify(link.scrollBehavior || 'smooth')},block:"start"});`;
          }
          break;
        }
        case 'show_validation': {
          const vel = link.validationTargetId ? elementById[link.validationTargetId] : null;
          if (vel) body = `    var v=q(".${_svCls(vel)}"); if(v) MoreExportStyles.forElement(v.querySelector(".sv-validation")||v).display="flex";`;
          break;
        }
        case 'hide_validation': {
          const vel = link.validationTargetId ? elementById[link.validationTargetId] : null;
          if (vel) body = `    var v=q(".${_svCls(vel)}"); if(v) MoreExportStyles.forElement(v.querySelector(".sv-validation")||v).display="none";`;
          break;
        }
        case 'set_variable': {
          const vname = link.variableName || srcEl.field || srcEl.name;
          if (vname) {
            body = `    var inp=el.querySelector("input,textarea,select")||el; var val=inp.type==="checkbox"?inp.checked:inp.value; if(window.moreFormRuntime) moreFormRuntime.setVar(${JSON.stringify(vname)}, val);`;
          }
          break;
        }
        case 'back':
          body = '    history.back();';
          break;
        default:
          return;
      }
      if (!body) return;

      if (link.trigger === 'submit') {
        lines.push(
          '  (function () {',
          `    var el = q(".${srcCls}");`,
          '    if (!el) return;',
          '    var form = el.tagName === "FORM" ? el : (el.querySelector("form") || el.closest("form"));',
          '    if (!form) return;',
          '    form.addEventListener("submit", function (e) {',
          '      e.preventDefault();',
          link.validate !== false ? '      if (!form.checkValidity()) { form.reportValidity(); return; }' : '',
          body,
          '    });',
          '  })();'
        );
        return;
      }

      lines.push(
        '  (function () {',
        `    var el = q(".${srcCls}");`,
        '    if (!el) return;',
        '    MoreExportStyles.forElement(el).cursor = "pointer";',
        '    if(!el.matches("button,a,input,select,textarea")){el.tabIndex=0;el.setAttribute("role","button");}',
        `    document.addEventListener(${JSON.stringify(evt)}, function (e) {`,
        `      var el=e.target.closest&&e.target.closest(${JSON.stringify("[data-more-id="+JSON.stringify(srcEl.id)+"]")}); if(!el)return;`,
        ['mouseenter','mouseleave'].includes(evt)?'      if(e.target!==el)return;':'',
        '      e.preventDefault();',
        body,
        `    },${['mouseenter','mouseleave','invalid'].includes(evt)});`,
        '  })();'
      );
    });

    links.filter(l=>l.action==='overlay').forEach(link=>{const target=elementById[link.targetFrameId];if(target)lines.push(`  var overlaySource=q(".${_svCls(target)}");if(overlaySource)MorePrototypeOverlay.hideSource(overlaySource);`);});
    lines.push('})();');
    parts.push(lines.join('\n'));
    return parts.join('\n\n');
  }

  /** Compute head block. */
  function _headBlock(cssHrefs, title) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
${_FONT_LINKS}
${cssHrefs.map(/** Build the formatted text. */ h => `  <link rel="stylesheet" href="${h}" />`).join('\n')}
</head>`;
  }

  /** Compute project has forms. */
  function _projectHasForms(pageSnapshots) {
    return typeof Forms !== 'undefined' && pageSnapshots.some(/** Compute page has forms. */ pg => Forms.pageHasForms(pg.elements));
  }

  /** Compute form script tags. Returns an array. */
  function _formScriptTags(prefix, pageSnapshots) {
    if (!_projectHasForms(pageSnapshots)) return [];
    return [`  <script src="${prefix}js/form-runtime.js"></script>`];
  }

  /** Build spa index. */
  function _buildSPAIndex(projectName, pageSnapshots, options) {
    const cssLinks = ['css/tokens.css'].concat(pageSnapshots.map(/** Build the formatted text. */ p => `css/pages/${p.slug}.css`));
    const sections = pageSnapshots.map(/** Build the formatted text. */ (pg, i) => {
      const parsed = pg._parsed;
      const hidden = i === 0 ? '' : ' hidden style="display:none"';
      return `  <section class="more-page" id="page-${pg.id}" data-more-page="${pg.slug}"${hidden}>\n${parsed.bodyHTML}\n  </section>`;
    }).join('\n\n');

    const scripts = ['  <script src="js/router.js"></script>'];
    if (options.includeJS) scripts.push('  <script src="js/main.js"></script>');
    scripts.push(..._formScriptTags('', pageSnapshots));
    scripts.push('  <script src="js/interactions.js"></script>');

    return `${_headBlock(cssLinks, projectName)}
<body>
  <div id="more-app">
${sections}
  </div>
${scripts.join('\n')}
</body>
</html>
`;
  }

  /** Build single index. */
  function _buildSingleIndex(projectName, pg, options) {
    const parsed = pg._parsed;
    const cssLinks = ['css/tokens.css', `css/pages/${pg.slug}.css`];
    const scripts = [];
    if (options.includeJS) scripts.push('  <script src="js/main.js"></script>');
    scripts.push(..._formScriptTags('', [pg]));
    scripts.push('  <script src="js/interactions.js"></script>');

    return `${_headBlock(cssLinks, pg.name || projectName)}
<body>
${parsed.bodyHTML}
${scripts.join('\n')}
</body>
</html>
`;
  }

  /** Build standalone page html. */
  function _buildStandalonePageHTML(pg, options) {
    const parsed = pg._parsed;
    const cssLinks = ['../css/tokens.css', `../css/pages/${pg.slug}.css`];
    const scripts = [];
    if ((options._pageCount || 1) > 1) scripts.push('  <script src="../js/router.js"></script>');
    if (options.includeJS) scripts.push(`  <script src="../js/pages/${pg.slug}.js"></script>`);
    scripts.push(..._formScriptTags('../', [pg]));
    scripts.push('  <script src="../js/interactions.js"></script>');

    const body = _rewriteAssetPaths(parsed.bodyHTML, '../');
    return `${_headBlock(cssLinks, pg.name)}
<body>
${body}
${scripts.join('\n')}
</body>
</html>
`;
  }

  /** Compute pascal from slug. */
  function _pascalFromSlug(slug) {
    const name = String(slug || 'Page').split(/[^a-zA-Z0-9]+/).filter(Boolean)
      .map(s => s.charAt(0).toUpperCase() + s.slice(1)).join('') || 'Page';
    return /^[a-zA-Z_$]/.test(name) ? name : 'Page' + name;
  }

  /** Generate page bundle. Returns an object containing cloned, imgAssets, parsed, jsRaw, reactRaw. */
  function _generatePageBundle(pageSnap) {
    const cloned = JSON.parse(JSON.stringify(pageSnap.elements));
    const imgAssets = _extractImages(cloned);
    let parsed = { elementCSS: '', bodyHTML: '' };
    let jsRaw = '';
    let reactRaw = '';
    let reactCSS = '';

    _runWithPageState({ ...pageSnap, elements: cloned }, /** Complete _runWithPageState; run CodeGen.generatePage and _parseGeneratedHTML. */ () => {
      const fullHTML = (typeof CodeGen !== 'undefined' && CodeGen.generatePage('html')) || '';
      parsed = _parseGeneratedHTML(fullHTML);
      parsed.bodyHTML = _rewriteAssetPaths(parsed.bodyHTML, '');
      if (typeof CodeGen !== 'undefined' && CodeGen.generatePage) {
        jsRaw = CodeGen.generatePage('js') || '';
        reactRaw = CodeGen.generatePage('react', {strict:true}) || '';
        reactCSS = CodeGen.getReactCSS?.() || '';
      }
    });

    return { cloned, imgAssets, parsed, jsRaw, reactRaw, reactCSS };
  }

  /** Build html project. Returns files. */
  function _buildHTMLProject(projectName, pageSnapshots, options) {
    const files = {};
    const assetSeen = new Map();
    const allAssets = [];

    pageSnapshots.forEach(/** Update pg._parsed, pg._jsRaw, pg._reactRaw from pageSnapshots. */ pg => {
      const bundle = _generatePageBundle(pg);
      pg._parsed = bundle.parsed;
      pg._jsRaw = bundle.jsRaw;
      pg._reactRaw = bundle.reactRaw;

      bundle.imgAssets.forEach(/** Collect this entry in assetSeen and allAssets. */ a => {
        if (!assetSeen.has(a.filename)) {
          assetSeen.set(a.filename, true);
          allAssets.push(a);
        }
      });

      files[`css/pages/${pg.slug}.css`] = _enc(`/* ${pg.name} — page styles */\n\n${bundle.parsed.elementCSS}\n`);
      files[`templates/${pg.slug}.html`] = _enc(`<!-- ${pg.name} — body template (paste into your layout) -->\n${bundle.parsed.bodyHTML}\n`);

      if (options.includeJS && bundle.jsRaw) {
        files[`js/pages/${pg.slug}.js`] = _enc(bundle.jsRaw);
      }
      if (options.includeReact && bundle.reactRaw) {
        const compName = pg.slug.split('-').map(/** Combine s.char at.to upper case and s.slice. */ s => s.charAt(0).toUpperCase() + s.slice(1)).join('');
        files[`react/${compName}.jsx`] = _enc(bundle.reactRaw);
      }
    });

    files['css/tokens.css'] = _enc(_buildTokensCSS());

    options._pageCount = pageSnapshots.length;

    if (pageSnapshots.length > 1) {
      files['index.html'] = _enc(_buildSPAIndex(projectName, pageSnapshots, options));
      files['js/router.js'] = _enc(_buildRouterJs(pageSnapshots));
    } else {
      files['index.html'] = _enc(_buildSingleIndex(projectName, pageSnapshots[0], options));
    }

    pageSnapshots.forEach(/** Update files from pageSnapshots. */ pg => {
      files[`pages/${pg.slug}.html`] = _enc(_buildStandalonePageHTML(pg, options));
    });

    const combinedJs = pageSnapshots.map(/** Select pg. js raw. */ pg => pg._jsRaw).filter(Boolean).join('\n\n');
    files['js/main.js'] = _enc(combinedJs || `// ${projectName} — generated by more\n`);
    files['js/interactions.js'] = _enc(_buildInteractionsJs(pageSnapshots, ''));

    allAssets.forEach(/** Update files from allAssets. */ a => {
      files[`assets/${a.filename}`] = a.bytes;
    });

    const protoLinks = (typeof State !== 'undefined' && State.getProtoLinks) ? State.getProtoLinks() : [];
    files['meta/project.json'] = _enc(JSON.stringify({
      name: projectName,
      exportedAt: new Date().toISOString(),
      scope: options.scope || 'current',
      target: 'html',
      pages: pageSnapshots.map(/** Build a result with id, slug, name. */ p => ({ id: p.id, slug: p.slug, name: p.name })),
      protoLinks,
    }, null, 2));

    return files;
  }

  /** @deprecated internal alias — single-page flat layout kept for compat */
  function _buildHTMLFiles(projectName) {
    const snaps = _collectPageSnapshots('current');
    if (!snaps.length) return {};
    return _buildHTMLProject(projectName, snaps, { includeJS: false, scope: 'current' });
  }

  /** Build js file. Returns the result of _enc. */
  function _buildJSFile(projectName) {
    let raw = (typeof CodeGen !== 'undefined' && CodeGen.generatePage && CodeGen.generatePage('js')) || '';
    if (!raw) raw = `// ${projectName} — generated by more\n`;
    return _enc(raw);
  }

  // ─────────────────────────────────────────────
  // § 5  React target
  // ─────────────────────────────────────────────

  /** Compute pkg json. Returns serialized JSON. */
  function _pkgJson(projectName) {
    const slug = projectName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') || 'my-design';
    return JSON.stringify({
      name: slug,
      version: '0.1.0',
      private: true,
      scripts: { dev: 'vite', build: 'tsc --noEmit && vite build', preview: 'vite preview' },
      dependencies: { react: '^18.3.1', 'react-dom': '^18.3.1' },
      devDependencies: {
        '@types/react': '^18.3.1',
        '@types/react-dom': '^18.3.1',
        '@vitejs/plugin-react': '^4.3.1',
        vite: '^6.3.5',
        typescript: '^5.7.3',
      },
    }, null, 2);
  }

  /** Compute vite config. */
  function _viteConfig() {
    return `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins: [react()] });
`;
  }

  /** Compute index html. */
  function _indexHtml(projectName) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${projectName}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Fraunces:ital,opsz,wght@0,9..144,300;1,9..144,300&family=Geist:wght@300;400;500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/src/css/tokens.css">
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.jsx"></script>
</body>
</html>
`;
  }

  /** Compute main jsx. */
  function _mainJsx() {
    return `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './css/tokens.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
`;
  }

  /** Compute react app jsx. */
  function _reactAppJsx(pageSnapshots) {
    if (pageSnapshots.length <= 1) {
      const pg = pageSnapshots[0];
      const comp = pg.reactComponentName || _pascalFromSlug(pg.slug);
      return `import React from 'react';
import ${comp} from './pages/${comp}.tsx';

export default function App() {
  return (
    <div className="more-app">
      <${comp} />
    </div>
  );
}
`;
    }

    const imports = pageSnapshots.map(/** Build the formatted text. */ pg => {
      const comp = pg.reactComponentName || _pascalFromSlug(pg.slug);
      return `import ${comp} from './pages/${comp}.tsx';`;
    }).join('\n');

    const mapEntries = pageSnapshots.map(/** Build the formatted text. */ pg => {
      const comp = pg.reactComponentName || _pascalFromSlug(pg.slug);
      return `  [${JSON.stringify(pg.slug)}]: ${comp},\n  [${JSON.stringify(pg.id)}]: ${comp},`;
    }).join('\n');

    const first = pageSnapshots[0].reactComponentName || _pascalFromSlug(pageSnapshots[0].slug);

    return `import React, { useState, useEffect } from 'react';
${imports}

const PAGES = {
${mapEntries}
};

export default function App() {
  const [page, setPage] = useState(${JSON.stringify(pageSnapshots[0].slug)});

  useEffect(() => {
    window.moreNavigatePage = (key) => { if (Object.hasOwn(PAGES, key)) window.location.hash = 'page-' + encodeURIComponent(key); };
    const onHash = () => {
      let slug;
      try { slug = decodeURIComponent((window.location.hash || '').replace(/^#page-/, '')); } catch { return; }
      if (!slug) setPage(${JSON.stringify(pageSnapshots[0].slug)});
      else if (Object.hasOwn(PAGES, slug)) setPage(slug);
    };
    window.addEventListener('hashchange', onHash);
    onHash();
    return () => { window.removeEventListener('hashchange', onHash); delete window.moreNavigatePage; };
  }, []);

  const Page = PAGES[page] || ${first};
  return (
    <div className="more-app">
      <Page />
    </div>
  );
}
`;
  }

  /** Normalize react component. Returns code. */
  function _normalizeReactComponent(raw, compName) {
    let code = raw || `import React from 'react';\n\nexport default function ${compName}() {\n  return <main className="more-empty-page" aria-label="Empty page" />;\n}\n`;
    code = code.replace(/export\s+default\s+function\s+\w+/g, `export default function ${compName}`);
    code = code.replace(
      /src=(['"`])assets\/([^'"`\s]+)\1/g,
      /** Complete code.replace; build the formatted text. */ (_, q, file) => `src={new URL('../../assets/${file}', import.meta.url).href}`
    );
    if (!code.includes('import React')) {
      code = `import React from 'react';\n\n${code}`;
    }
    return code;
  }

  /** Build react project. Returns files. */
  function _buildReactProject(projectName, pageSnapshots, options) {
    const componentNames = new Set();
    pageSnapshots = pageSnapshots.map(page => {
      const base = _pascalFromSlug(page.slug); let name = base, index = 2;
      while (componentNames.has(name)) name = base + index++;
      componentNames.add(name); return { ...page, reactComponentName: name };
    });
    const files = {};
    const assetSeen = new Map();
    const allAssets = [];

    pageSnapshots.forEach(/** Update files from pageSnapshots. */ pg => {
      const bundle = _generatePageBundle(pg);
      const compName = pg.reactComponentName || _pascalFromSlug(pg.slug);
      files[`src/pages/${compName}.tsx`] = _enc(`import '../css/pages/${compName}.css';\n` + _normalizeReactComponent(bundle.reactRaw, compName));
      bundle.imgAssets.forEach(/** Collect this entry in assetSeen and allAssets. */ a => {
        if (!assetSeen.has(a.filename)) {
          assetSeen.set(a.filename, true);
          allAssets.push(a);
        }
      });
      if (options.includeJS && bundle.jsRaw) {
        files[`src/js/${compName}.js`] = _enc(bundle.jsRaw);
      }
      files[`src/css/pages/${compName}.css`] = _enc(bundle.reactCSS);
      files[`templates/${compName}.html`] = _enc(`<!-- ${pg.name} HTML reference -->\n${bundle.parsed.bodyHTML}\n`);
    });

    files['index.html'] = _enc(_indexHtml(projectName));
    files['src/main.jsx'] = _enc(_mainJsx());
    files['src/useArtboardFit.js'] = _enc(ReactExportLayout.source());
    files['src/App.jsx'] = _enc(_reactAppJsx(pageSnapshots));
    files['src/css/tokens.css'] = _enc(_buildTokensCSS() + '\n*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }\nsvg, svg * { overflow: visible; }\nbody { margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; }\n.more-export-document { overflow: hidden; }\n.more-export-document.more-export-scroll { overflow-x: hidden; overflow-y: auto; }\n.more-app { min-height: 100vh; background: white; }\n.more-empty-page { padding: 40px; }\n');
    files['package.json'] = _enc(_pkgJson(projectName));
    files['vite.config.js'] = _enc(_viteConfig());
    files['src/vite-env.d.ts'] = _enc('/// <reference types="vite/client" />\ninterface Window { moreNavigatePage?: (key: string) => void; }\n');
    files['tsconfig.json'] = _enc(JSON.stringify({ compilerOptions: { target: 'ES2022', lib: ['ES2022','DOM','DOM.Iterable'], module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx', strict: true, allowJs: true, checkJs: false, skipLibCheck: true, noEmit: true }, include: ['src'] }, null, 2));

    allAssets.forEach(/** Update files from allAssets. */ a => {
      files[`assets/${a.filename}`] = a.bytes;
    });

    const protoLinks = (typeof State !== 'undefined' && State.getProtoLinks) ? State.getProtoLinks() : [];
    files['meta/project.json'] = _enc(JSON.stringify({
      name: projectName,
      exportedAt: new Date().toISOString(),
      scope: options.scope || 'current',
      target: 'react',
      pages: pageSnapshots.map(/** Build a result with id, slug, name, component. */ p => ({ id: p.id, slug: p.slug, name: p.name, component: p.reactComponentName })),
      protoLinks,
    }, null, 2));

    return files;
  }

  /** Build react files. Returns the result of _buildReactProject. */
  function _buildReactFiles(projectName) {
    const snaps = _collectPageSnapshots('current');
    if (!snaps.length) return {};
    return _buildReactProject(projectName, snaps, { scope: 'current' });
  }

  // ─────────────────────────────────────────────
  // § 6  README
  // ─────────────────────────────────────────────

  /** Compute readme. */
  function _readme(projectName, target, scope, pageCount) {
    const scopeLabel = scope === 'full' ? 'Full project (all pages)' : 'Current page only';
    if (target === 'react') return `# ${projectName}

Exported from more — **${scopeLabel}** (${pageCount} page${pageCount > 1 ? 's' : ''}).

## Quick start

\`\`\`bash
npm install
npm run dev
\`\`\`

Open http://localhost:5173

Run \`npm run build\` to type-check the components and produce a production site.
Edit components in \`src/pages/*.tsx\` and their styles in \`src/css/pages/*.css\`.
The \`useArtboardFit\` hook adjusts stylesheet rules on resize without adding inline style attributes.

## Folder structure

\`\`\`
├── index.html          # Vite entry
├── package.json
├── vite.config.js
├── tsconfig.json       # TypeScript checks
├── assets/             # Images extracted from canvas
├── templates/          # HTML body reference per page
├── meta/project.json   # Pages + proto links manifest
└── src/
    ├── main.jsx
    ├── App.jsx         # Page router (multi-page)
    ├── useArtboardFit.js # Stylesheet-based viewport fitting
    ├── css/
    │   ├── tokens.css
    │   └── pages/      # Per-page styles
    ├── js/             # Optional per-page vanilla JS
    └── pages/          # Typed React component per page
\`\`\`
`;

    return `# ${projectName}

Exported from more — **${scopeLabel}** (${pageCount} page${pageCount > 1 ? 's' : ''}).

## Quick start

Open \`index.html\` in a browser, or:

\`\`\`bash
npx serve .
\`\`\`

Multi-page: use hash links (\`#page-home\`) or open standalone files in \`pages/\`.

## Folder structure

\`\`\`
├── index.html          # SPA entry (all pages) or single page
├── pages/              # Standalone HTML per page
├── templates/          # Body fragments for your stack
├── css/
│   ├── tokens.css
│   └── pages/          # Per-page styles
├── js/
│   ├── main.js         # Generated element scripts
│   ├── interactions.js # Proto link wiring
│   ├── router.js       # Multi-page navigation
│   └── pages/          # Per-page JS (optional)
├── react/              # React components (when included)
├── assets/             # Images
└── meta/project.json   # Manifest
\`\`\`
`;
  }

  // ─────────────────────────────────────────────
  // § 7  Public API
  // ─────────────────────────────────────────────

  /** Compute toast. */
  function _toast(msg) {
    // Try the app's own toast, fall back to console
    if (typeof UI !== 'undefined' && typeof UI.showToast === 'function') {
      UI.showToast(msg);
    } else {
      console.info('[ExportZip]', msg);
    }
  }

  /** Normalize options. Returns an object containing scope, includeJS, includeReact. */
  function _normalizeOptions(options) {
    const o = options || {};
    return {
      scope: o.scope === 'full' ? 'full' : 'current',
      includeJS: !!o.includeJS,
      includeReact: !!o.includeReact,
    };
  }

  /** Read export options from the export modal DOM (when present). */
  function getOptionsFromModal() {
    const scopeEl = document.querySelector('input[name="export-scope"]:checked');
    return {
      scope: scopeEl && scopeEl.value === 'full' ? 'full' : 'current',
      includeJS: !!(document.getElementById('export-chk-js') && document.getElementById('export-chk-js').checked),
      includeReact: !!(document.getElementById('export-chk-react') && document.getElementById('export-chk-react').checked),
    };
  }

  /** Compute project meta. Returns an object containing projectName, folderName. */
  function _projectMeta() {
    const rawName = (typeof State !== 'undefined' && State.get('fileName')) || 'my-design';
    const projectName = rawName.replace(/\.sv$/i, '').replace(/[^a-zA-Z0-9 _-]/g, '').trim() || 'my-design';
    const folderName = projectName.toLowerCase().replace(/\s+/g, '-');
    return { projectName, folderName };
  }

  /**
   * buildZipBlob(target, options) → Promise<Blob|null>
   *   target  'html' | 'react'
   *   options { scope, includeJS, includeReact, flatRoot }
   *   flatRoot: true → files at zip root (required for /h/ hosting & static hosts)
   */
  function _includeImageSources(files,pageSnapshots) {
    const imageSources=new Map();
    for(const page of pageSnapshots) {
      const seen=new Set();
      function visit(raw) {
        const el=typeof raw==='string'?page.elements[raw]:raw;
        if(!el || seen.has(el.id))return;seen.add(el.id);
        if(el.type==='image' && el.assetSource?.id)imageSources.set(el.assetSource.id,el.assetSource);
        (el.children || []).forEach(visit);
      }
      Object.values(page.elements).forEach(visit);
    }
    if(imageSources.size)files['IMAGE-SOURCES.txt']=_enc([...imageSources.values()].map(source=>[
      source.name,source.credit,source.sourceUrl,source.license,source.licenseUrl,source.attribution,
    ].filter(Boolean).join('\n')).join('\n\n'));
  }

  async function buildZipBlob(target, options) {
    if(State.getActiveFrameEdit?.())State.exitGroupEdit();
    target = target || 'html';
    const opts = _normalizeOptions(options);
    const flatRoot = !!(options && options.flatRoot);
    const { projectName, folderName } = _projectMeta();
    const entryPrefix = flatRoot ? '' : `${folderName}/`;

    // HTML + live template pages → ship-quality multi-page site (not CodeGen layers)
    if (target === 'html') {
      const livePages = _collectLiveHtmlPages(opts.scope);
      const allPages = ((typeof State !== 'undefined' && State.get && State.get('pages')) || []).filter(p=>opts.scope!=='full'||!p.cmsTemplate);
      // Use full documents for both canvas and live pages so layout/runtime are
      // preserved before the shared source-separation step.
      try {
        const byId = new Map(livePages.map(page => [page.id, page]));
        const snapshots = _collectPageSnapshots(opts.scope);
        const bySnapshot = new Map(snapshots.map(page => [page.id, page]));
        const selected = allPages.length
          ? allPages.filter(page => opts.scope === 'full' || page.id === State.getActivePageId())
          : snapshots;
        if (selected.length) {
          const complete = selected.map((page, index) => {
            if (byId.has(page.id)) return byId.get(page.id);
            const snapshot = bySnapshot.get(page.id);
            let html = snapshot ? _runWithPageState(snapshot, () => CodeGen.generatePage('html')) : '';
            if(snapshot){const runtime=_buildInteractionsJs(snapshots,'',true).replace(/<\/script/gi,'<\\/script');html=html.replace(/<\/body>/i,'<script>'+runtime+'</script></body>');}
            if (snapshot && !html) throw new Error('A canvas page could not be generated');
            return { id: page.id, name: page.name || 'Page ' + (index + 1),
              slug: globalThis.SitePages?.routes().find(p=>p.id===page.id)?.slug || page.slug || _pageSlug(page.name, page.id, index), generated: true,
              html: html || '<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body></body></html>' };
          });
          livePages.splice(0, livePages.length, ...complete);
        }
      } catch (err) {
        console.error('[ExportZip] Page export failed:', err);
        return null;
      }
      const useLive = livePages.length > 0;
      if (useLive) {
        let files = {};
        try {
          files = _buildLiveHTMLSite(projectName, livePages);
          if (opts.includeReact) {
            const snapshots = _collectPageSnapshots(opts.scope, true);
            const project = _buildReactProject(projectName, snapshots, opts);
            project['README.md'] = _enc(_readme(projectName, 'react', opts.scope, snapshots.length));
            for (const [path, bytes] of Object.entries(project)) files['react/' + path] = bytes;
          }
        } catch (err) {
          console.error('[ExportZip] Live HTML export failed:', err);
          if (err.userMessage) throw err;
          return Promise.resolve(null);
        }
        if (Object.entries(files).some(([path, bytes]) => /\.html$/.test(path) && /data-more-form-runtime/.test(new TextDecoder().decode(bytes)))) {
          const response = await fetch('js/form-runtime.js');
          if (!response.ok) throw new Error('The form runtime could not load. Retry the export.');
          files['js/form-runtime.js'] = _enc(await response.text());
        }
        files['README.md'] = _enc(_readmeLiveHtml(projectName, livePages.length));
        _includeImageSources(files,_collectPageSnapshots(opts.scope,true));
        files = await CleanExport.prepare(files);
        const zipEntries = {};
        Object.entries(files).forEach(/** Update zipEntries from Object.entries. */ ([name, data]) => {
          zipEntries[`${entryPrefix}${name}`] = data;
        });
        try {
          const zipBytes = buildZip(zipEntries);
          return Promise.resolve(new Blob([zipBytes], { type: 'application/zip' }));
        } catch (err) {
          console.error('[ExportZip] ZIP build failed:', err);
          return Promise.resolve(null);
        }
      }
    }

    if (target === 'react' && _collectLiveHtmlPages(opts.scope).length) throw Object.assign(new Error('Live HTML pages require HTML export.'), { userMessage: 'Choose HTML export to preserve your live HTML pages.' });
    const pageSnapshots = _collectPageSnapshots(opts.scope, target === 'react');
    if (!pageSnapshots.length) return Promise.resolve(null);

    const hasForms = _projectHasForms(pageSnapshots);

    let files = {};
    try {
      files = target === 'react'
        ? _buildReactProject(projectName, pageSnapshots, opts)
        : _buildHTMLProject(projectName, pageSnapshots, opts);
    } catch (err) {
      console.error('[ExportZip] Code generation failed:', err);
      if (err.userMessage) throw err;
      return Promise.resolve(null);
    }

    files['README.md'] = _enc(_readme(projectName, target, opts.scope, pageSnapshots.length));
    _includeImageSources(files,pageSnapshots);

    const finalize = /** Finalize form runtime src. */ async (formRuntimeSrc) => {
      if (hasForms && !formRuntimeSrc) throw new Error('The form runtime could not load. Retry the export.');
      if (hasForms && formRuntimeSrc) {
        files['js/form-runtime.js'] = _enc(formRuntimeSrc);
      }
      files = await CleanExport.prepare(files);
      const zipEntries = {};
      Object.entries(files).forEach(/** Update zipEntries from Object.entries. */ ([name, data]) => {
        zipEntries[`${entryPrefix}${name}`] = data;
      });
      try {
        const zipBytes = buildZip(zipEntries);
        return new Blob([zipBytes], { type: 'application/zip' });
      } catch (err) {
        console.error('[ExportZip] ZIP build failed:', err);
        return null;
      }
    };

    if (hasForms && typeof fetch === 'function') {
      return fetch('js/form-runtime.js')
        .then(/** Read the response text or build the formatted text. */ r => (r.ok ? r.text() : ''))
        .then(finalize)
        .catch(/** Handle a rejected build zip blob operation; run finalize. */ () => finalize(''));
    }
    return Promise.resolve(finalize(''));
  }

  /**
   * downloadZip(target, options)
   *   target   'html' | 'react'
   *   options  { scope, includeJS, includeReact }
   */
  function downloadZip(target, options) {
    target = target || 'html';
    const opts = _normalizeOptions(options);

    const livePages = target === 'html' ? _collectLiveHtmlPages(opts.scope) : [];
    const pageSnapshots = _collectPageSnapshots(opts.scope);
    if (!livePages.length && !pageSnapshots.length) {
      _toast('Nothing to export — open a template or add elements first');
      return;
    }

    const runExport = /** Compute run export. */ () => {
      buildZipBlob(target, opts).then(/** Continue the download zip workflow after completion. */ blob => {
        if (!blob) {
          _toast('Export failed — see console for details');
          return;
        }
        const { folderName } = _projectMeta();
        const scopeSuffix = opts.scope === 'full' ? '-site' : '';
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${folderName}${scopeSuffix}.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        const pageN = livePages.length || pageSnapshots.length;
        const kind = livePages.length ? 'live HTML site' : 'project';
        _toast(`Exported ${pageN} page${pageN > 1 ? 's' : ''} (${kind}) → ${folderName}${scopeSuffix}.zip`);
      }).catch(error => { console.error('[ExportZip] Export preparation failed:', error); _toast(error.userMessage || 'Export could not finish. Please retry; no incomplete download was created.'); });
    };

    if (target === 'react' || opts.includeReact) {
      _assertReactExportAllowed().then(/** Continue the download zip workflow after completion. */ ok => { if (ok) runExport(); });
      return;
    }

    runExport();
  }

  /** Check react export allowed. Performs a network request. */
  async function _assertReactExportAllowed() {
    const token = localStorage.getItem('more_api_token');
    if (!token) {
      _toast('Sign in to export React components');
      return false;
    }
    const base = window._more_API_BASE
      || (location.hostname === 'localhost' || location.hostname === '127.0.0.1'
        ? 'http://localhost:3001' : location.origin);
    try {
      const r = await fetch(base + '/billing/export/react', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      });
      if (r.ok) return true;
      const err = await r.json().catch(/** Handle a rejected assert react export allowed operation. */ () => ({}));
      if (r.status === 403) {
        _toast(err.error || 'React export requires Pro or Team');
        if (err.upgrade_url) setTimeout(/** Defer assert react export allowed work until this scheduled callback. May navigate the current page. */ () => { window.location.href = err.upgrade_url; }, 1200);
      } else {
        _toast(err.error || 'Could not authorize React export');
      }
      return false;
    } catch (_) {
      _toast('Could not reach server to authorize React export');
      return false;
    }
  }

  return { downloadZip, buildZipBlob, getOptionsFromModal, collectLiveHtmlPages: _collectLiveHtmlPages };

})();
