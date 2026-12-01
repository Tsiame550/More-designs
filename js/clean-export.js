/** Export source separation. Preserve text whitespace and stylesheet/script order. */
(function exposeCleanExport(root) {
  'use strict';
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const vendor = 'js/vendor/export-formatter/';
  let loading;

  function loadScript(path) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = path;
      const failed=()=>{clearTimeout(timer);script.remove();reject(new Error('The export formatter could not load within 15 seconds. Check the server connection and retry.'));};
      const timer=setTimeout(failed,15000);
      script.onload=()=>{clearTimeout(timer);resolve();};
      script.onerror=failed;
      document.head.append(script);
    });
  }

  async function formatter() {
    if (typeof module !== 'undefined' && module.exports) {
      return {
        prettier: require('./vendor/export-formatter/standalone'),
        plugins: ['html', 'postcss', 'babel', 'estree'].map(name => require('./vendor/export-formatter/' + name)),
      };
    }
    if (!loading) loading = (async () => {
      await loadScript(vendor + 'standalone.js');
      for (const name of ['html', 'postcss', 'babel', 'estree']) await loadScript(vendor + name + '.js');
      return { prettier: root.prettier, plugins: Object.values(root.prettierPlugins) };
    })().catch(error => { loading = null; throw error; });
    return loading;
  }

  function decode(value) {
    return value.replace(/&(?:quot|apos|amp|lt|gt|#\d+|#x[\da-f]+);/gi, entity => {
      const names = { '&quot;': '"', '&apos;': "'", '&amp;': '&', '&lt;': '<', '&gt;': '>' };
      if (names[entity.toLowerCase()]) return names[entity.toLowerCase()];
      const number = entity.slice(2, -1);
      try { return String.fromCodePoint(number[0].toLowerCase() === 'x' ? parseInt(number.slice(1), 16) : Number(number)); } catch { return entity; }
    });
  }

  function attributes(tag) {
    const start = tag.match(/^<\s*[\w:-]+/)[0].length;
    const result = [];
    const pattern = /([^\s=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
    pattern.lastIndex = start;
    let match;
    while ((match = pattern.exec(tag)) && match.index < tag.length - 1) {
      result.push({ name: match[1].toLowerCase(), value: decode(match[2] ?? match[3] ?? match[4] ?? ''), start: match.index, end: pattern.lastIndex });
    }
    return result;
  }

  function escapeAttribute(value) {
    return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  function relative(from, to) {
    const left = from.split('/').slice(0, -1), right = to.split('/');
    while (left.length && right.length && left[0] === right[0]) { left.shift(); right.shift(); }
    return '../'.repeat(left.length) + right.join('/');
  }

  function resolvePath(page, value) {
    if (/^(?:[a-z][\w+.-]*:|\/|#)/i.test(value)) return null;
    const parts = page.split('/').slice(0, -1);
    for (const part of value.split('/')) {
      if (part === '..') parts.pop(); else if (part !== '.') parts.push(part);
    }
    return parts.join('/');
  }

  function rebaseCss(css, page, destination) {
    const rebase = value => { const path = resolvePath(page, value); return path === null ? value : relative(destination, path); };
    return css.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^\s)]*))\s*\)/gi, (_, double, single, bare) => 'url(' + JSON.stringify(rebase(double ?? single ?? bare)) + ')')
      .replace(/(@import\s+)(["'])([^"']+)\2/gi, (_, prefix, quote, value) => prefix + JSON.stringify(rebase(value)));
  }

  function separateHtml(html, page, files) {
    const stem = page.replace(/\.html?$/i, '').replace(/[^a-z0-9/_-]+/gi, '-');
    const cssBase = 'css/pages/' + stem, jsBase = 'js/pages/' + stem;
    const rules = [], handlers = [], used = new Set();
    for (const match of html.matchAll(/\bclass\s*=\s*["']([^"']*)["']/gi)) match[1].split(/\s+/).forEach(name => used.add(name));
    // Inline declarations outrank author selectors, while retaining !important semantics.
    // Distinct IDs in :not() can never match one element; they only preserve specificity.
    const styleSources = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(match => match[1]);
    for (const [path, content] of Object.entries(files)) if (/\.css$/i.test(path)) styleSources.push(decoder.decode(content));
    let idCount = 0;
    for (const css of styleSources) for (const selector of css.matchAll(/([^{}]+)\{/g)) idCount = Math.max(idCount, (selector[1].match(/#/g) || []).length);
    const priority = ':not(' + Array.from({ length: Math.max(2, idCount + 1) }, (_, i) => '#more-inline-priority-' + i).join('') + ')';
    const pattern = /<!--[\s\S]*?-->|<![^>]*>|<\/?[a-z][\w:-]*(?:[^<>"']|"[^"]*"|'[^']*')*>/gi;
    let output = '', cursor = 0, match, styleIndex = 0, scriptIndex = 0;
    while ((match = pattern.exec(html))) {
      output += html.slice(cursor, match.index);
      let tag = match[0];
      const name = tag.match(/^<([a-z][\w:-]*)\b/i)?.[1]?.toLowerCase();
      if (!name) { output += tag; cursor = pattern.lastIndex; continue; }
      const attrs = attributes(tag);
      if (attrs.some(attr => attr.name === 'data-sv-lottie')) throw Object.assign(new Error('Lottie playback writes inline styles.'), {userMessage:'Lottie playback is not available in stylesheet-only exports yet. Use a static image for this animation.'});
      let rawTail = '';
      if (['textarea', 'title'].includes(name)) {
        const close = new RegExp('</' + name + '\\s*>', 'gi'); close.lastIndex = pattern.lastIndex;
        const end = close.exec(html);
        if (!end) throw new Error('An HTML text element was not closed.');
        rawTail = html.slice(pattern.lastIndex, close.lastIndex);
        pattern.lastIndex = close.lastIndex;
      }
      if (['style', 'script'].includes(name)) {
        if (attrs.some(attr => /^on[a-z]+$/.test(attr.name) || attr.name === 'style')) throw new Error('A script or style tag contains attributes that need manual cleanup.');
        const close = new RegExp('</' + name + '\\s*>', 'gi'); close.lastIndex = pattern.lastIndex;
        const end = close.exec(html);
        if (!end) throw new Error('An HTML raw-text element was not closed.');
        const content = html.slice(pattern.lastIndex, end.index), whole = html.slice(match.index, close.lastIndex);
        if (name === 'style') {
          const runtime = attrs.some(attr => attr.name === 'data-more-style-runtime');
          const path = runtime ? 'css/runtime-styles.css' : cssBase + '-styles-' + (++styleIndex) + '.css';
          files[path] = encoder.encode(rebaseCss(content, page, path));
          const media = attrs.find(attr => attr.name === 'media');
          output += '<link rel="stylesheet" href="' + relative(page, path) + '"' + (media ? ' media="' + escapeAttribute(media.value) + '"' : '') + (runtime ? ' data-more-style-runtime' : '') + '>';
        } else if (name === 'script' && !attrs.some(attr => attr.name === 'src')) {
          const type = attrs.find(attr => attr.name === 'type')?.value || '';
          if (type && !/^(?:module|(?:text|application)\/(?:java|ecma)script)$/i.test(type)) output += whole;
          else {
            const path = attrs.some(attr => attr.name === 'data-more-style-runtime') ? 'js/runtime-styles.js' : jsBase + '-script-' + (++scriptIndex) + '.js';
            let code = content;
            if (type === 'module') code = code.replace(/(\bfrom\s*|\bimport\s*(?:\(\s*)?)(["'])(\.{1,2}\/[^"']+)\2/g, (_, prefix, quote, value) => prefix + JSON.stringify((() => { const result = relative(path, resolvePath(page, value)); return result.startsWith('.') ? result : './' + result; })()));
            files[path] = encoder.encode(code);
            output += tag.slice(0, -1) + ' src="' + relative(page, path) + '"></script>';
          }
        } else output += name === 'script' ? tag + '</script>' : whole;
        cursor = pattern.lastIndex = close.lastIndex;
        continue;
      }
      const inline = attrs.find(attr => attr.name === 'style');
      const events = attrs.filter(attr => /^on[a-z]+$/.test(attr.name));
      const jsHref = attrs.find(attr => attr.name === 'href' && /^javascript:/i.test(attr.value));
      if (inline || events.length || jsHref) {
        const label = attrs.find(attr => attr.name === 'id')?.value || attrs.find(attr => attr.name === 'class')?.value.split(/\s+/)[0] || name;
        const base = label.toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 50) || name;
        let index = 1, className = base + '-export-' + index;
        while (used.has(className)) className = base + '-export-' + (++index);
        used.add(className);
        const removals = new Set([inline, ...events, jsHref].filter(Boolean));
        const classes = attrs.find(attr => attr.name === 'class');
        for (const attr of [...attrs].reverse()) {
          if (removals.has(attr)) tag = tag.slice(0, attr.start) + tag.slice(attr.end);
          else if (attr === classes) tag = tag.slice(0, attr.start) + 'class="' + escapeAttribute(attr.value + ' ' + className) + '"' + tag.slice(attr.end);
        }
        if (!classes) tag = tag.replace(/\s*(\/?>)$/, ' class="' + className + '"$1');
        if (inline) rules.push('.' + className + priority + ':not(.more-export-style-owned) {\n' + inline.value + '\n}');
        if (jsHref) {
          tag = tag.replace(/\s*(\/?>)$/, ' href="#"$1');
          events.push({ name: 'onclick', value: 'event.preventDefault();' + jsHref.value.replace(/^javascript:/i, '') });
        }
        for (const event of events) handlers.push('document.querySelector(' + JSON.stringify('.' + className) + ').addEventListener(' + JSON.stringify(event.name.slice(2)) + ', function (event) {\n  const result = (function (event) {\n' + event.value + '\n  }).call(this, event);\n  if (result === false) event.preventDefault();\n});');
      }
      output += tag + rawTail; cursor = pattern.lastIndex;
    }
    output += html.slice(cursor);
    if (rules.length) {
      const path = cssBase + '-elements.css';
      files[path] = encoder.encode(rebaseCss('/* Element styles. The nonmatching ID guard preserves the original declaration priority without adding !important. */\n' + rules.join('\n\n'), page, path));
      const link = '<link rel="stylesheet" href="' + relative(page, path) + '">';
      output = /<\/head>/i.test(output) ? output.replace(/<\/head>/i, link + '\n</head>') : link + output;
    }
    if (handlers.length) {
      const path = jsBase + '-events.js'; files[path] = encoder.encode(handlers.join('\n\n'));
      const script = '<script src="' + relative(page, path) + '"></script>';
      output = /<\/body>/i.test(output) ? output.replace(/<\/body>/i, script + '\n</body>') : output + script;
    }
    return output;
  }

  function assertRuntimeStyles(code, path, parser, plugins) {
    // Only these owned adapters manipulate CSSStyleRule.style. Every other
    // emitted runtime must use the adapter instead of element.style.
    if (/(?:^|\/)(?:runtime-styles|useArtboardFit)\.js$/.test(path)) return;
    const babel = plugins.find(plugin => plugin.parsers?.babel);
    const ast = babel.parsers[parser].parse(code, {parser});
    const seen = new WeakSet();
    function visit(node) {
      if (!node || typeof node !== 'object' || seen.has(node)) return;
      seen.add(node);
      if (['MemberExpression','OptionalMemberExpression'].includes(node.type)) {
        const name = node.computed ? node.property.value : node.property.name;
        if (name === 'style' || name === 'attributeStyleMap') throw Object.assign(new Error('Inline style access in ' + path), {userMessage:'This design still needs inline styling at runtime. Its stylesheet-only export could not finish.'});
      }
      if (['CallExpression','OptionalCallExpression'].includes(node.type) && node.callee?.type === 'MemberExpression') {
        const method = node.callee.computed ? node.callee.property.value : node.callee.property.name;
        const attribute = node.arguments[method === 'setAttributeNS' ? 1 : 0]?.value;
        if (['setAttribute','setAttributeNS'].includes(method) && typeof attribute === 'string' && attribute.toLowerCase() === 'style') throw new Error('An emitted runtime sets a style attribute in ' + path);
      }
      for (const value of Object.values(node)) {
        if (Array.isArray(value)) value.forEach(visit);
        else if (value && typeof value === 'object') visit(value);
      }
    }
    visit(ast);
  }

  async function prepare(input) {
    const files = { ...input };
    for (const [path, bytes] of Object.entries(input)) {
      if (/\.html?$/i.test(path)) files[path] = encoder.encode(separateHtml(decoder.decode(bytes), path, files));
    }
    const { prettier, plugins } = await formatter();
    for (const [path, bytes] of Object.entries(files)) {
      const parser = /\.html?$/i.test(path) ? 'html' : /\.css$/i.test(path) ? 'css' : /\.tsx?$/i.test(path) ? 'babel-ts' : /\.(?:js|jsx)$/i.test(path) ? 'babel' : null;
      if (!parser) continue;
      if (['babel','babel-ts'].includes(parser)) assertRuntimeStyles(decoder.decode(bytes), path, parser, plugins);
      files[path] = encoder.encode(await prettier.format(decoder.decode(bytes), { parser, plugins, tabWidth: 2, printWidth: 100, htmlWhitespaceSensitivity: 'strict' }));
    }
    return files;
  }

  const api = { prepare };
  root.CleanExport = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
