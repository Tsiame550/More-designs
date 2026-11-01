const fs = require('fs');
const p = require('path').join(__dirname, '..', 'index.html');
let s = fs.readFileSync(p, 'utf8');
const start = s.indexOf('<style>');
const end = s.indexOf('</style>') + 8;
if (start < 0 || end < 8) {
  console.error('style not found', start, end);
  process.exit(1);
}
s = s.slice(0, start) + '<link rel="stylesheet" href="/css/landing.css">\n' + s.slice(end);
fs.writeFileSync(p, s);
console.log('replaced style', end - start, 'chars');
