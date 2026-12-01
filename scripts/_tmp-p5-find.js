const fs = require('fs');
const s = fs.readFileSync('js/writer.js', 'utf8');
const keys = ['Saved locally', 'scheduleSave', 'format-paint', 'formatPaint', 'paintFormat', 'insertCite', 'citation', 'data-cmd="paint"', 'paint style', 'Format'];
keys.forEach(/** Apply s.indexOf to this entry. */ function (k) {
  let i = 0;
  let n = 0;
  while ((i = s.indexOf(k, i)) >= 0 && n < 4) {
    console.log(k, '@', i, '::', JSON.stringify(s.slice(i, i + 100)));
    i += 1;
    n += 1;
  }
});
const html = fs.readFileSync('writer.html', 'utf8');
['paint', 'format', 'merge-batch', 'batch'].forEach(/** Apply html.indexOf to this entry. */ function (k) {
  let i = html.indexOf(k);
  if (i >= 0) console.log('html', k, '@', i, JSON.stringify(html.slice(Math.max(0, i - 40), i + 60)));
});
