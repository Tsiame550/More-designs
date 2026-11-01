const fs = require('fs');
const path = 'js/codegen.js';
let text = fs.readFileSync(path, 'utf8');
if (!text.includes('  .frame {')) {
  console.error('Old text not found');
  process.exit(1);
}
text = text.replace('  .frame {', '  .more-export-frame {');
fs.writeFileSync(path, text, 'utf8');
console.log('patched');
