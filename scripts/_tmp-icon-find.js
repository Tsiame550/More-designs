const fs = require('fs');
const s = fs.readFileSync('js/codegen.js', 'utf8');
const keys = ['clipContent', 'overflow', 'function _htmlInner', 'type === \'icon\'', 'icon', 'svg'];
keys.forEach(/** Apply s.indexOf to this entry. */ function (k) {
  let i = 0;
  let n = 0;
  while ((i = s.indexOf(k, i)) >= 0 && n < 6) {
    console.log(k, 'L' + s.slice(0, i).split(/\n/).length);
    i += k.length;
    n += 1;
  }
});
