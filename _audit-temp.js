const fs = require('fs');
const path = require('path');

/** Compute strip root blocks. Returns the transformed text. */
function stripRootBlocks(css) {
  return css.replace(/:root\s*\{[^}]*\}/gs, '');
}

/** Compute extract colors. Returns colors. */
function extractColors(text) {
  const colors = [];
  const hexRe = /#(?:[0-9a-fA-F]{3,8})\b/g;
  const rgbRe = /rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+(?:\s*,\s*[\d.]+)?\s*\)/g;
  const hslRe = /hsla?\(\s*[\d.]+\s*,\s*[\d.]+%\s*,\s*[\d.]+%(?:\s*,\s*[\d.]+)?\s*\)/g;
  let m;
  while ((m = hexRe.exec(text)) !== null) colors.push(m[0].toLowerCase());
  while ((m = rgbRe.exec(text)) !== null) colors.push(m[0].replace(/\s+/g, ' '));
  while ((m = hslRe.exec(text)) !== null) colors.push(m[0].replace(/\s+/g, ' '));
  return colors;
}

/** Compute count colors. Returns the result of Object.entries.sort. */
function countColors(colors) {
  const map = {};
  for (const c of colors) map[c] = (map[c] || 0) + 1;
  return Object.entries(map).sort(/** Compare b with a. */ (a, b) => b[1] - a[1]);
}

// 1. Root HTML files
const files = fs.readdirSync('.').filter(/** Compute ends with. */ f => f.endsWith('.html')).sort();
const htmlReport = [];
for (const f of files) {
  const c = fs.readFileSync(f, 'utf8');
  const cssLinks = [...c.matchAll(/<link[^>]+href=["']([^"']+\.css[^"']*)["'][^>]*>/gi)].map(/** Select m. */ m => m[1]);
  const hasAccountJs = /account-pages\.js/.test(c);
  const hasAccountCss = /account-pages\.css/.test(c);
  const styleBlocks = [];
  const re = /<style[^>]*>([\s\S]*?)<\/style>/gi;
  let m;
  while ((m = re.exec(c)) !== null) styleBlocks.push(m[1].split('\n').length);
  const inlineTotal = styleBlocks.reduce(/** Combine a and b. */ (a, b) => a + b, 0);
  const rootBg = c.match(/--bg\s*:\s*([^;}\n]+)/);
  const bodyBg = c.match(/body\s*\{[^}]*background\s*:\s*([^;}\n]+)/i);
  const darkHex = (c.match(/#[0-9a-fA-F]{6}/g) || []).filter(/** Complete filter; run parseInt. */ h => {
    const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16);
    return (r + g + b) / 3 < 80;
  });
  const lightHex = (c.match(/#[0-9a-fA-F]{6}/g) || []).filter(/** Complete filter; run parseInt. */ h => {
    const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16);
    return (r + g + b) / 3 > 200;
  });
  let theme = 'LIGHT';
  if (/background:\s*#0[0-9a-f]{5}|background:\s*#1[0-2][0-9a-f]{4}|background:\s*#000/i.test(c) && !/#F5F4F0|var\(--bg\)/i.test(c)) theme = 'DARK';
  else if (rootBg && /#F5F4F0|#fff|#ffffff/i.test(rootBg[1])) theme = 'LIGHT';
  else if (bodyBg && /var\(--bg\)|#F5F4F0|#fff/i.test(bodyBg[1])) theme = 'LIGHT';
  else if (darkHex.length > lightHex.length + 3) theme = 'DARK';

  let shell = 'bespoke';
  if (hasAccountCss && hasAccountJs) shell = 'account shell (css+js)';
  else if (hasAccountCss) shell = 'account css only';
  else if (hasAccountJs) shell = 'account js only';

  htmlReport.push({ file: f, cssLinks, shell, theme, styleBlockCount: styleBlocks.length, inlineCssLines: inlineTotal, lines: c.split('\n').length, rootBg: rootBg ? rootBg[1].trim() : null, bodyBg: bodyBg ? bodyBg[1].trim() : null });
}

// Color audit root html (excluding :root in style blocks roughly)
const htmlColors = {};
for (const f of files) {
  let c = fs.readFileSync(f, 'utf8');
  c = c.replace(/:root\s*\{[^}]*\}/gs, '');
  const cols = extractColors(c);
  htmlColors[f] = countColors(cols);
}

// Color audit css
const cssDir = 'css';
const cssFiles = fs.readdirSync(cssDir).filter(/** Compute ends with. */ f => f.endsWith('.css'));
const cssColors = {};
for (const f of cssFiles) {
  let c = fs.readFileSync(path.join(cssDir, f), 'utf8');
  c = stripRootBlocks(c);
  cssColors[f] = countColors(extractColors(c));
}

// Aggregate
const allColors = {};
for (const [file, counts] of Object.entries({ ...Object.fromEntries(Object.entries(htmlColors).map(/** Build a result tuple. */ ([k,v]) => ['html/'+k, v])), ...Object.fromEntries(Object.entries(cssColors).map(/** Build a result tuple. */ ([k,v]) => ['css/'+k, v])) })) {
  for (const [color, count] of counts) {
    if (!allColors[color]) allColors[color] = { total: 0, files: {} };
    allColors[color].total += count;
    allColors[color].files[file] = count;
  }
}
const topColors = Object.entries(allColors).sort(/** Compare b.total with a.total. */ (a,b) => b[1].total - a[1].total).slice(0, 40);

console.log('=== HTML REPORT ===');
console.log(JSON.stringify(htmlReport, null, 2));
console.log('=== TOP COLORS ===');
for (const [color, data] of topColors) {
  const topFiles = Object.entries(data.files).sort(/** Compare b with a. */ (a,b)=>b[1]-a[1]).slice(0,5).map(/** Build the formatted text. */ ([f,c]) => `${f}:${c}`).join(', ');
  console.log(`${color} | total=${data.total} | ${topFiles}`);
}
