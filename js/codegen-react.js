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

  /** Render a layer as a React component with safe TSX literals. */
  function generateReact(el, opts, forMultiExport = false) {
    el=_resolveExport(el);
    const name    = pascal(el);
    const exportKw = forMultiExport ? 'export function' : 'export default function';

    // Build inline style object lines
    const cssLines = _buildCSSProps(el, opts);
    // Convert CSS syntax to JS object syntax
    const styleLines = cssLines.map(line => {
      const m = line.match(/^\s*([\w-]+):\s*(.+?);\s*$/);
      if (!m) return null;
      const jsKey = m[1].replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      const jsVal = m[2];
      // Numbers that don't need units stay as numbers
      const numericOnly = /^\d+$/.test(jsVal);
      return `    ${jsKey}: ${numericOnly ? jsVal : JSON.stringify(jsVal)},`;
    }).filter(Boolean);

    // Props interface
    const propLines = [];
    const argLines  = [];
    if (el.type === 'image') {
      propLines.push(`  src?: string;`);
      propLines.push(`  alt?: string;`);
      argLines.push(`src = ${JSON.stringify(el.src || '')}`, `alt = ${JSON.stringify(el.label || '')}`);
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

    // JSX inner content
    let jsxContent = '';
    if (el.type === 'image') {
      jsxContent = `<img\n      src={src}\n      alt={alt}\n      style={styles.img}\n    />`;
    } else if (el.type === 'group' && el.children && el.children.length) {
      const groupAL = el.autoLayout && el.autoLayout.enabled ? el.autoLayout : null;
      const childLines = el.children.map(child => {
        const ctag  = child.type === 'text' ? 'span' : child.type === 'image' ? 'img' : 'div';
        let cStyle;
        if (groupAL) {
          const sizing = child.alSizing || 'fixed';
          const flexProp = sizing === 'fill' ? `flex: '1', minWidth: 0` : '';
          cStyle = `{{ width: ${sizing === 'fill' ? "'100%'" : child.width}, height: ${child.height}, background: ${JSON.stringify(fillCSS(child))}, boxSizing: 'border-box'${child.borderRadius ? `, borderRadius: ${child.borderRadius}` : ''}${child.type === 'ellipse' ? ", borderRadius: '50%'" : ''}${flexProp ? `, ${flexProp}` : ''} }}`;
        } else {
          cStyle = `{{ position: 'absolute', left: ${child.x}, top: ${child.y}, width: ${child.width}, height: ${child.height}, background: ${JSON.stringify(fillCSS(child))}, boxSizing: 'border-box'${child.borderRadius ? `, borderRadius: ${child.borderRadius}` : ''}${child.type === 'ellipse' ? ", borderRadius: '50%'" : ''} }}`;
        }
        if (ctag === 'img') return `      <img style=${cStyle} src={${JSON.stringify(child.src || '')}} alt={${JSON.stringify(child.label || '')}} />`;
        return `      <${ctag} style=${cStyle}>{${JSON.stringify(child.text || '')}}</${ctag}>`;
      }).join('\n');
      jsxContent = childLines;
    } else {
      const geoJsx = _geometryExportJsx(el);
      if (geoJsx) {
        jsxContent = geoJsx;
      } else if (el.type === 'pen' && el.points && el.points.length >= 2) {
        let d = '';
        el.points.forEach((p, i) => {
          if (i === 0) { d += `M${p.x} ${p.y}`; return; }
          const prev = el.points[i - 1];
          const cp1x = (prev.cpOut && prev.cpOut.x != null) ? prev.cpOut.x : prev.x;
          const cp1y = (prev.cpOut && prev.cpOut.y != null) ? prev.cpOut.y : prev.y;
          const cp2x = (p.cpIn  && p.cpIn.x  != null) ? p.cpIn.x  : p.x;
          const cp2y = (p.cpIn  && p.cpIn.y  != null) ? p.cpIn.y  : p.y;
          if (cp1x === prev.x && cp1y === prev.y && cp2x === p.x && cp2y === p.y) {
            d += ` L${p.x} ${p.y}`;
          } else {
            d += ` C${cp1x} ${cp1y} ${cp2x} ${cp2y} ${p.x} ${p.y}`;
          }
        });
        if (el.penClosed) d += ' Z';
        jsxContent = `<svg\n      viewBox="0 0 ${el.width} ${el.height}"\n      fill="none"\n      style={{ width: '100%', height: '100%' }}\n    >\n      <path\n        d="${d}"\n        stroke="${el.fill || '#111827'}"\n        strokeWidth={${el.borderWidth || 2}}\n        fill="${el.penClosed ? (el.penFill || 'none') : 'none'}"\n        strokeLinecap="round"\n        strokeLinejoin="round"\n      />\n    </svg>`;
      } else if (el.type === 'polygon' || el.type === 'star') {
        const w = el.width || 100;
        const h = el.height || 100;
        const cx = w / 2;
        const cy = h / 2;
        const r = Math.min(cx, cy) * 0.95;
        let d2 = '';
        if (el.polygonType === 'star' || el.type === 'star') {
          const pts = el.starPoints || 5;
          const inner_r = el.innerRadius != null ? (r * el.innerRadius / 100) : r * 0.4;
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
          const startAngle = ((-90) * Math.PI) / 180;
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
        const arrowEnd = el.arrowEnd === true || (el.arrowEnd === undefined && el.type === 'arrow');
        const pad = 12;
        let defs = '';
        if (arrowEnd || arrowStart) {
          defs = `<defs>`;
          if (arrowEnd) defs += `<marker id=\"arrow-end-${el.id}\" markerWidth=\"8\" markerHeight=\"8\" refX=\"6\" refY=\"4\" orient=\"auto\"><polygon points=\"2,1 2,7 8,4\" fill=\"${stroke}\"/></marker>`;
          if (arrowStart) defs += `<marker id=\"arrow-start-${el.id}\" markerWidth=\"8\" markerHeight=\"8\" refX=\"2\" refY=\"4\" orient=\"auto\"><polygon points=\"8,1 8,7 2,4\" fill=\"${stroke}\"/></marker>`;
          defs += `</defs>`;
        }
        const markerAttrs = `${arrowStart ? `markerStart=\\"url(#arrow-start-${el.id})\\"` : ''} ${arrowEnd ? `markerEnd=\\"url(#arrow-end-${el.id})\\"` : ''}`.trim();
        jsxContent = `<svg viewBox=\\"${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}\\" style={{ width: '100%', height: '100%' }}>\n      ${defs}\n      <line x1=\\"0\\" y1=\\"${h / 2}\\" x2=\\"${w}\\" y2=\\"${h / 2}\\" stroke=\\"${stroke}\\" strokeWidth={${strokeW}} strokeLinecap=\\"${el.lineCap || 'round'}\\" ${markerAttrs} />\n    </svg>`;
      } else if (el.type === 'svg' && el.svgContent) {
        jsxContent = _exportSvgMarkup(el);
      } else {
        jsxContent = `{children}`;
      }
    }

    const imgStyleBlock = el.type === 'image'
      ? `\n    img: {\n      width: '100%',\n      height: '100%',\n      objectFit: 'cover',\n      display: 'block',\n    },` : '';

    const ariaAttr = opts.a11y
      ? `\n      aria-label={${el.type === 'image' ? 'alt || ' : ''}${JSON.stringify(el.label || '')}}` : '';

    // ── Interaction / link codegen ──
    const _lp = _generateReactLinkProps(el);
    const reactLinkHandler = _lp.handlerCode || '';
    const reactLinkProps   = _lp.props       || '';

    return `import React from 'react';

interface ${name}Props {
${propLines.join('\n')}
}

${exportKw} ${name}({
  ${argsStr}
}: ${name}Props) {
  const styles = {
    root: {
${styleLines.join('\n')}
    },${imgStyleBlock}
  } as const;

${reactLinkHandler}
  return (
    <div
      style={styles.root}
      className={className}${reactLinkProps}${ariaAttr}
    >
      ${jsxContent}
    </div>
  );
}`;
  }

    return generateReact;
  }

  root.CodeGenReact = { create };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.CodeGenReact;
})(typeof globalThis !== 'undefined' ? globalThis : this);
