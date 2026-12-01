const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const MARK =
  '<img class="more-logo-mark" src="/img/more-logo.svg?v=cube-1" alt="" draggable="false">';
const LOGO =
  '<span class="more-logo sv-logo" aria-label="More">' + MARK + '</span>';
const LOGO_SM =
  '<span class="more-logo sv-logo more-logo--sm" aria-label="More">' + MARK + '</span>';
const LOGO_DARK =
  '<span class="more-logo sv-logo more-logo--on-dark" aria-label="More">' + MARK + '</span>';
const LOGO_XL =
  '<span class="more-logo sv-logo more-logo--xl more-logo--pulse" aria-label="More">' + MARK + '</span>';

const moreSpan = /<span class="more-logo sv-logo[^"]*" aria-label="More"><svg class="more-logo-mark"[\s\S]*?<\/svg><\/span>/g;
const oldWord = /<span class="sv-logo sv-logo--xl sv-logo--draw"[^>]*>[\s\S]*?<\/span>/g;

const files = fs.readdirSync(root).filter(/** Compute ends with. */ (n) => n.endsWith('.html'));

for (const rel of files) {
  const fp = path.join(root, rel);
  let s = fs.readFileSync(fp, 'utf8');
  const before = s;
  s = s.replace(oldWord, LOGO_XL);
  s = s.replace(moreSpan, /** Complete s.replace; reuse logo. */ (m) => {
    if (m.includes('more-logo--sm') || m.includes('sv-logo--sm')) return LOGO_SM;
    if (m.includes('on-dark')) return LOGO_DARK;
    return LOGO;
  });
  if (s !== before) {
    fs.writeFileSync(fp, s);
    console.log('updated', rel);
  }
}
