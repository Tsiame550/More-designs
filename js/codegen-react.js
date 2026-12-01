/** React component output. Canvas resolution and styling remain owned by CodeGen. */
(function exposeReactCodegen(root) {
  'use strict';

  /** Bind export helpers without coupling React output to editor globals. */
  function create(helpers) {
    const {
      resolveElement: _resolveExport,
      componentName: pascal,
      cssProperties: _buildCSSProps,
      geometryJsx: _geometryExportJsx,
      svgMarkup: _exportSvgMarkup,
      linkProps: _generateReactLinkProps,
      fillCss: fillCSS,
    } = helpers;
    const stylesheets = new Map();
    const safeClass = (value) => String(value).replace(/[^a-zA-Z0-9_-]/g, '-');

    /** Render a layer as a React component with safe TSX literals. */
    function generateReact(el, opts, forMultiExport = false, nestedName = null) {
      el = _resolveExport(el);
      if(el.interactive)throw Object.assign(new Error('Interactive components need HTML export.'),{userMessage:'Choose HTML export to preserve tabs and accordions.'});
      const name = nestedName || opts.reactName || pascal(el);
      const cssClass = opts.reactCSSClass || 'more-' + safeClass(name);
      const nestedComponents = [];
      const exportKw = forMultiExport ? 'export function' : 'export default function';

      const cssLines = opts.reactChild ? [] : [..._buildCSSProps(el, opts)];
      if (el.children?.length && !opts.reactPlacement) cssLines.push('position: relative;');
      if (el.visible === false) cssLines.push('display: none;');
      if (opts.reactPlacement) cssLines.push(...opts.reactPlacement);

      // Props interface
      const propLines = [];
      const argLines = [];
      if (el.type === 'image') {
        propLines.push(`  src?: string;`);
        propLines.push(`  alt?: string;`);
        argLines.push(
          `src = ${String(el.src || '').startsWith('assets/') ? `new URL(${JSON.stringify('../../' + el.src)}, import.meta.url).href` : JSON.stringify(el.src || '')}`,
          `alt = ${JSON.stringify(el.alt ?? el.label ?? '')}`,
        );
      } else if (el.text || el.type === 'text') {
        propLines.push(`  children?: React.ReactNode;`);
        argLines.push(`children = ${JSON.stringify(el.text || '')}`);
      } else {
        propLines.push(`  children?: React.ReactNode;`);
        argLines.push(`children`);
      }
      propLines.push(`  className?: string;`);
      argLines.push(`className = ''`);

      const argsStr = argLines.join(',\n  ');
      const rootTag = opts.reactChild && el.type === 'text' ? 'span' : 'div';

      // JSX inner content
      let jsxContent = '';
      if (el.type === 'image') {
        jsxContent = `<img\n      src={src}\n      alt={alt}\n      className="${cssClass}__image"\n    />`;
      } else if (el.children && el.children.length) {
        const groupAL = el.autoLayout && el.autoLayout.enabled ? el.autoLayout : null;
        const childLines = el.children
          .map((child, index) => {
            if (
              child.visible === false &&
              !Object.values(child.responsive || {}).some((value) => value.visible === true)
            )
              return '';
            child = _resolveExport(child);
            const childLabel = child.label
              ? pascal(child)
              : String(child.type || 'Layer').replace(/^./, (letter) => letter.toUpperCase());
            const childName = name + childLabel + (index + 1);
            const childClass = helpers.childClass
              ? helpers.childClass(cssClass, child, index)
              : cssClass + '__child-' + (index + 1);
            const placement = groupAL
              ? [
                  'position: relative;',
                  ...(child.alSizing === 'fill'
                    ? ['flex: 1;', 'min-width: 0;', 'width: 100%;']
                    : []),
                ]
              : [
                  'position: absolute;',
                  'left: ' + (child.x || 0) + 'px;',
                  'top: ' + (child.y || 0) + 'px;',
                ];
            nestedComponents.push(
              generateReact(
                child,
                { ...opts, reactChild: true, reactCSSClass: childClass, reactPlacement: placement },
                true,
                childName,
              )
                .replace(/^import React from 'react';\n\n/, '')
                .replace(/^export function /m, 'function '),
            );
            return `      <${childName} />`;
          })
          .filter(Boolean)
          .join('\n');
        jsxContent = childLines;
      } else if (el.text || el.type === 'text') {
        if (helpers.labelMarkup) {
          const markup = helpers.labelMarkup(el);
          const declarations = (markup.match(/style="([^"]*)"/) || [])[1] || '';
          stylesheets.set(
            cssClass + '__label',
            `.${cssClass}__label { ${declarations
              .replace(/&quot;/g, '"')
              .replace(/&amp;/g, '&')
              .replace(/&#39;/g, "'")} }`,
          );
          jsxContent = `<span className="${cssClass}__label">{children}</span>`;
        } else jsxContent = `{children}`;
      } else {
        const geoJsx = _geometryExportJsx(el);
        if (geoJsx) {
          jsxContent = geoJsx;
        } else if (el.type === 'pen' && el.points && el.points.length >= 2) {
          let d = '';
          el.points.forEach((p, i) => {
            if (i === 0) {
              d += `M${p.x} ${p.y}`;
              return;
            }
            const prev = el.points[i - 1];
            const cp1x = prev.cpOut && prev.cpOut.x != null ? prev.cpOut.x : prev.x;
            const cp1y = prev.cpOut && prev.cpOut.y != null ? prev.cpOut.y : prev.y;
            const cp2x = p.cpIn && p.cpIn.x != null ? p.cpIn.x : p.x;
            const cp2y = p.cpIn && p.cpIn.y != null ? p.cpIn.y : p.y;
            if (cp1x === prev.x && cp1y === prev.y && cp2x === p.x && cp2y === p.y) {
              d += ` L${p.x} ${p.y}`;
            } else {
              d += ` C${cp1x} ${cp1y} ${cp2x} ${cp2y} ${p.x} ${p.y}`;
            }
          });
          if (el.penClosed) d += ' Z';
          jsxContent = `<svg\n      viewBox="0 0 ${el.width} ${el.height}"\n      fill="none"\n      style={{ width: '100%', height: '100%' }}\n    >\n      <path\n        d="${d}"\n        stroke="${el.fill || '#111827'}"\n        strokeWidth={${el.borderWidth || 2}}\n        fill="${el.penClosed ? el.penFill || 'none' : 'none'}"\n        strokeLinecap="round"\n        strokeLinejoin="round"\n      />\n    </svg>`;
        } else if (el.type === 'polygon' || el.type === 'star') {
          const w = el.width || 100;
          const h = el.height || 100;
          const cx = w / 2;
          const cy = h / 2;
          const r = Math.min(cx, cy) * 0.95;
          let d2 = '';
          if (el.polygonType === 'star' || el.type === 'star') {
            const pts = el.starPoints || 5;
            const inner_r = el.innerRadius != null ? (r * el.innerRadius) / 100 : r * 0.4;
            const startAngle = -Math.PI / 2;
            for (let i = 0; i < pts * 2; i++) {
              const rr = i % 2 === 0 ? r : inner_r;
              const a = startAngle + (Math.PI * i) / pts;
              const x = cx + rr * Math.cos(a);
              const y = cy + rr * Math.sin(a);
              d2 += (i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2);
            }
            d2 += 'Z';
          } else {
            const sides = el.sides || 3;
            const startAngle = (-90 * Math.PI) / 180;
            for (let i = 0; i < sides; i++) {
              const a = startAngle + (2 * Math.PI * i) / sides;
              const x = cx + r * Math.cos(a);
              const y = cy + r * Math.sin(a);
              d2 += (i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2);
            }
            d2 += 'Z';
          }
          jsxContent = `<svg viewBox="0 0 ${w} ${h}" style={{ width: '100%', height: '100%' }}>\n      <path d="${d2}" fill="${el.fill || 'transparent'}" stroke={${el.borderWidth || 0} ? '${el.borderColor || el.fill || 'none'}' : 'none'} strokeWidth={${el.borderWidth || 0}} />\n    </svg>`;
        } else if (el.type === 'line' || el.type === 'arrow') {
          const w = el.width || 100;
          const h = el.height || 2;
          const stroke = el.fill || el.strokeColor || '#111827';
          const strokeW = el.strokeWidth || el.borderWidth || 2;
          const arrowStart = el.arrowStart || false;
          const arrowEnd =
            el.arrowEnd === true || (el.arrowEnd === undefined && el.type === 'arrow');
          const pad = 12;
          let defs = '';
          if (arrowEnd || arrowStart) {
            defs = `<defs>`;
            if (arrowEnd)
              defs += `<marker id=\"arrow-end-${el.id}\" markerWidth=\"8\" markerHeight=\"8\" refX=\"6\" refY=\"4\" orient=\"auto\"><polygon points=\"2,1 2,7 8,4\" fill=\"${stroke}\"/></marker>`;
            if (arrowStart)
              defs += `<marker id=\"arrow-start-${el.id}\" markerWidth=\"8\" markerHeight=\"8\" refX=\"2\" refY=\"4\" orient=\"auto\"><polygon points=\"8,1 8,7 2,4\" fill=\"${stroke}\"/></marker>`;
            defs += `</defs>`;
          }
          const markerAttrs =
            `${arrowStart ? `markerStart="url(#arrow-start-${el.id})"` : ''} ${arrowEnd ? `markerEnd="url(#arrow-end-${el.id})"` : ''}`.trim();
          jsxContent = `<svg viewBox="${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}" style={{ width: '100%', height: '100%' }}>\n      ${defs}\n      <line x1="0" y1="${h / 2}" x2="${w}" y2="${h / 2}" stroke="${stroke}" strokeWidth={${strokeW}} strokeLinecap="${el.lineCap || 'round'}" ${markerAttrs} />\n    </svg>`;
        } else if (el.type === 'svg' && el.svgContent) {
          jsxContent = _exportSvgMarkup(el);
        } else {
          jsxContent = `{children}`;
        }
      }

      if (el.type === 'image' && helpers.imageCSS)
        stylesheets.set(cssClass + '__image-fill', helpers.imageCSS(cssClass, el));
      if (el.type === 'image')
        stylesheets.set(
          cssClass + '__image',
          `.${cssClass}__image { width: 100%; height: 100%; object-fit: ${el.objectFit || 'cover'}; display: block; }`,
        );
      // Vector markup uses the same external CSS convention as normal layers.
      jsxContent = jsxContent.replace(/style=\{\{[^}]*\}\}/g, `className="${cssClass}__vector"`);
      if (jsxContent.includes(cssClass + '__vector'))
        stylesheets.set(
          cssClass + '__vector',
          `.${cssClass}__vector { width: 100%; height: 100%; }`,
        );
      let svgStyle = 0;
      jsxContent = jsxContent
        .replace(/\sstyle="([^"]*)"/g, (_, declarations) => {
          const className = cssClass + '__vector-part-' + ++svgStyle;
          stylesheets.set(className, `.${className} { ${declarations} }`);
          return ` data-more-export-class="${className}"`;
        })
        .replace(/\bclass=/g, 'className=')
        .replace(/\b([a-z]+)-([a-z-]+)=/g, (whole, first, rest) =>
          ['aria', 'data'].includes(first)
            ? whole
            : first + rest.replace(/(?:^|-)([a-z])/g, (_, letter) => letter.toUpperCase()) + '=',
        );
      jsxContent = jsxContent.replace(/<([a-z][\w:-]*)([^>]*?)>/gi, (tag, name, attrs) => {
        const marker = attrs.match(/\sdata-more-export-class="([^"]+)"/);
        if (!marker) return tag;
        let clean = attrs.replace(marker[0], '');
        const existing = clean.match(/\sclassName="([^"]*)"/);
        if (existing)
          clean = clean.replace(existing[0], ' className="' + existing[1] + ' ' + marker[1] + '"');
        else clean += ' className="' + marker[1] + '"';
        return '<' + name + clean + '>';
      });
      if (/<style\b/i.test(jsxContent))
        throw Object.assign(new Error('SVG style blocks require HTML export.'), {
          userMessage: 'Choose HTML export to preserve this SVG’s embedded stylesheet.',
        });
      if (/\bstyle\s*=/.test(jsxContent))
        throw new Error('This vector contains styling that cannot be exported as external CSS.');

      const ariaAttr = opts.a11y
        ? `\n      aria-label={${el.type === 'image' ? 'alt || ' : ''}${JSON.stringify(el.label || '')}}`
        : '';

      // ── Interaction / link codegen ──
      const _lp = _generateReactLinkProps(el);
      const reactLinkHandler = _lp.handlerCode || '';
      const reactLinkProps = _lp.props || '';
      if (reactLinkProps && !cssLines.some(line => /^\s*cursor:/.test(line))) cssLines.push('cursor: pointer;');
      stylesheets.set(cssClass, `.${cssClass} {\n  ${cssLines.join('\n  ')}\n}`);

      return `import React from 'react';

interface ${name}Props {
${propLines.join('\n')}
}

${exportKw} ${name}({
  ${argsStr}
}: ${name}Props) {
${reactLinkHandler}
  return (
    <${rootTag}
      data-more-id={${JSON.stringify(el.id || name)}}
      className={${JSON.stringify(cssClass)} + (className ? " " + className : "")}${reactLinkProps}${ariaAttr}
    >
      ${jsxContent}
    </${rootTag}>
  );
}

${nestedComponents.join('\n\n')}`;
    }

    generateReact.getCSS = () => [...stylesheets.values()].join('\n\n');
    generateReact.resetCSS = () => stylesheets.clear();
    return generateReact;
  }

  root.CodeGenReact = { create };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.CodeGenReact;
})(typeof globalThis !== 'undefined' ? globalThis : this);
