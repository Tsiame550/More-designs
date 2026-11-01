const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const LOGO = '<span class="sv-logo" aria-label="more"><span class="sv-logo-word">more</span><svg class="sv-logo-line" viewBox="0 0 120 10" aria-hidden="true"><path d="M4 5.5C32 9 88 9 116 3.5"/></svg></span>';
const FAV = '/img/more-favicon.svg';
const BRAND_LINK = '<link rel="stylesheet" href="/css/brand-logo.css">';

const files = [
  'index.html', 'login.html', 'verify.html', 'dashboard.html', 'team.html',
  'admin.html', 'notifications.html', 'privacy.html', 'terms.html',
  'onboarding.html', 'writer.html', 'app.html', 'profile.html', 'megstudio.html',
  'shared.html', 'reader.html', 'release-notes.html', 'pricing.html',
  'settings.html', 'error.html', 'forgot-password.html', 'invite.html',
  'reset-password.html',
];

const favRe = /href="data:image\/svg\+xml,%3Csvg xmlns='http:\/\/www\.w3\.org\/2000\/svg' viewBox='0 0 24 24'%3E%3Cpath d='M3 21L12 3L21 12L12 21L10 16L5 14L3 21Z' fill='%23[A-Fa-f0-9]+'\/%3E%3C\/svg%3E"/g;

for (const rel of files) {
  const fp = path.join(root, rel);
  if (!fs.existsSync(fp)) continue;
  let s = fs.readFileSync(fp, 'utf8');
  const before = s;

  s = s.replace(/<img src="data:image\/png;base64,[^"]+"[^>]*>/g, LOGO);
  s = s.replace(/<img src="\/img\/more-logo\.png"[^>]*>/g, LOGO);
  s = s.replace(favRe, 'href="' + FAV + '"');

  if (!s.includes('brand-logo.css') && s.includes('</head>')) {
    s = s.replace('</head>', BRAND_LINK + '\n</head>');
  }

  if (s !== before) {
    fs.writeFileSync(fp, s);
    console.log('updated', rel);
  }
}
