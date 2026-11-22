const photoDiagnostics=require('./photoSourceDiagnostics');
/**
 * mediaLibrary.js — More Library catalog.
 *
 * Shared shelves for every tool. Photos and logos are fetched from public
 * CDNs when a file is requested. The other shelves are drawn here so the
 * library works without extra API keys.
 *
 * Shelves: photos, videos (Pixabay), logos, then icons, avatars, illustrations, patterns,
 * gradients, palettes, type, shapes, frames, dividers, ornaments, badges,
 * textures, flags, emoji, devices, charts, backgrounds, quotes, maps.
 */

'use strict';

const dns = require('dns');

const CATEGORIES = [
  { id: 'photos', label: 'Photos', blurb: 'Browse Picsum, or search Openverse by subject' },
  { id: 'videos', label: 'Videos', blurb: 'Stock clips from Pixabay' },
  { id: 'logos', label: 'Logos', blurb: 'Company marks from Simple Icons' },
  { id: 'icons', label: 'Icons', blurb: 'Interface icons from Lucide' },
  { id: 'avatars', label: 'Avatars', blurb: 'A new face from DiceBear on every page' },
  { id: 'illustrations', label: 'Illustrations', blurb: 'Editorial scenes' },
  { id: 'patterns', label: 'Patterns', blurb: 'Repeating fills' },
  { id: 'gradients', label: 'Gradients', blurb: 'Color washes' },
  { id: 'palettes', label: 'Palettes', blurb: 'Five-color sets' },
  { id: 'type', label: 'Type', blurb: 'Headline and body pairings' },
  { id: 'shapes', label: 'Shapes', blurb: 'Simple vector forms' },
  { id: 'frames', label: 'Frames', blurb: 'Borders for photos and pages' },
  { id: 'dividers', label: 'Dividers', blurb: 'Rules and breaks' },
  { id: 'ornaments', label: 'Ornaments', blurb: 'Editorial flourishes' },
  { id: 'badges', label: 'Badges', blurb: 'Labels for status and format' },
  { id: 'textures', label: 'Textures', blurb: 'Paper, grain, and halftone' },
  { id: 'flags', label: 'Flags', blurb: 'Country flags from Flagcdn' },
  { id: 'emoji', label: 'Emoji', blurb: 'Twemoji drawings' },
  { id: 'devices', label: 'Devices', blurb: 'Screen frames' },
  { id: 'charts', label: 'Charts', blurb: 'Starter charts' },
  { id: 'backgrounds', label: 'Backgrounds', blurb: 'Full-bleed fields' },
  { id: 'quotes', label: 'Quotes', blurb: 'Pull-quote cards' },
  { id: 'maps', label: 'Maps', blurb: 'Schematic places' },
];

const CREDITS = {
  photos: 'Lorem Picsum',
  videos: 'Pixabay',
  logos: 'Simple Icons',
  icons: 'Lucide',
  avatars: 'DiceBear',
  flags: 'Flagcdn',
  emoji: 'Twemoji',
};

const ALLOWED_HOSTS = new Set([
  'picsum.photos',
  'fastly.picsum.photos',
  'i.picsum.photos',
  'api.openverse.org',
  'cdn.simpleicons.org',
  'cdn.jsdelivr.net',
  'api.dicebear.com',
  'flagcdn.com',
  'cdn.pixabay.com',
]);

const LOGOS = [
  ['apple', 'Apple'], ['google', 'Google'], ['framer', 'Framer'], ['playstation', 'PlayStation'],
  ['meta', 'Meta'], ['netflix', 'Netflix'], ['spotify', 'Spotify'], ['stripe', 'Stripe'],
  ['shopify', 'Shopify'], ['airbnb', 'Airbnb'], ['uber', 'Uber'], ['steam', 'Steam'],
  ['notion', 'Notion'], ['figma', 'Figma'], ['wikipedia', 'Wikipedia'], ['github', 'GitHub'],
  ['gitlab', 'GitLab'], ['dropbox', 'Dropbox'], ['zoom', 'Zoom'], ['stackoverflow', 'Stack Overflow'],
  ['hubspot', 'HubSpot'], ['mailchimp', 'Mailchimp'], ['wordpress', 'WordPress'], ['webflow', 'Webflow'],
  ['paypal', 'PayPal'], ['visa', 'Visa'], ['mastercard', 'Mastercard'], ['nike', 'Nike'],
  ['adidas', 'Adidas'], ['tesla', 'Tesla'], ['bmw', 'BMW'], ['samsung', 'Samsung'],
  ['sony', 'Sony'], ['intel', 'Intel'], ['nvidia', 'NVIDIA'], ['tailwindcss', 'Tailwind CSS'],
  ['nextdotjs', 'Next.js'], ['docker', 'Docker'], ['react', 'React'], ['python', 'Python'],
  ['airtable', 'Airtable'], ['discord', 'Discord'], ['reddit', 'Reddit'], ['pinterest', 'Pinterest'],
  ['dribbble', 'Dribbble'], ['instagram', 'Instagram'], ['youtube', 'YouTube'], ['tiktok', 'TikTok'],
  ['whatsapp', 'WhatsApp'], ['telegram', 'Telegram'], ['cloudflare', 'Cloudflare'], ['vercel', 'Vercel'],
  ['netlify', 'Netlify'], ['safari', 'Safari'], ['asana', 'Asana'], ['trello', 'Trello'],
  ['sketch', 'Sketch'], ['miro', 'Miro'], ['linear', 'Linear'], ['medium', 'Medium'],
  ['newyorktimes', 'The New York Times'], ['theguardian', 'The Guardian'], ['firefox', 'Firefox'],
].map(/** Build a result with id, name, width, height. */ function (pair) { return { id: pair[0], name: pair[1], width: 256, height: 256 }; });

const ICONS = [
  'home', 'user', 'settings', 'search', 'bell', 'mail', 'phone', 'calendar', 'clock', 'heart',
  'star', 'bookmark', 'camera', 'image', 'map-pin', 'globe', 'link', 'lock', 'eye', 'pencil',
  'trash-2', 'plus', 'check', 'download', 'upload', 'sun', 'moon', 'cloud', 'zap', 'shield',
  'info', 'layers', 'code', 'terminal', 'credit-card', 'type', 'smile', 'coffee', 'gift', 'truck',
  'printer', 'book-open', 'palette', 'newspaper', 'file-text', 'share-2', 'monitor', 'smartphone',
].map(/** Build a result with id, name, width, height. */ function (id) {
  return { id: id, name: id.replace(/-/g, ' ').replace(/\b\w/g, /** Complete id.replace.replace; convert to upper case. */ function (c) { return c.toUpperCase(); }), width: 256, height: 256 };
});

const FLAGS = [
  ['us', 'United States'], ['gb', 'United Kingdom'], ['fr', 'France'], ['de', 'Germany'],
  ['jp', 'Japan'], ['ca', 'Canada'], ['au', 'Australia'], ['br', 'Brazil'],
  ['in', 'India'], ['kr', 'South Korea'], ['se', 'Sweden'], ['nl', 'Netherlands'],
  ['es', 'Spain'], ['it', 'Italy'], ['mx', 'Mexico'], ['za', 'South Africa'],
  ['ng', 'Nigeria'], ['ke', 'Kenya'], ['ae', 'United Arab Emirates'], ['sg', 'Singapore'],
  ['ch', 'Switzerland'], ['no', 'Norway'], ['pt', 'Portugal'], ['ie', 'Ireland'],
].map(/** Build a result with id, name, width, height. */ function (pair) { return { id: pair[0], name: pair[1], width: 640, height: 480 }; });

const EMOJI = [
  ['1f600', 'Grin'], ['1f44d', 'Thumbs up'], ['1f389', 'Party'], ['2705', 'Check'],
  ['1f4a1', 'Idea'], ['1f3e0', 'House'], ['1f30d', 'Earth'], ['1f4f7', 'Camera'],
  ['1f4dd', 'Memo'], ['2728', 'Sparkles'], ['1f525', 'Fire'], ['1f33f', 'Herb'],
  ['1f4da', 'Books'], ['1f3a8', 'Art'], ['1f4c8', 'Chart'], ['1f4e7', 'Mail'],
  ['1f512', 'Lock'], ['2b50', 'Star'], ['1f3af', 'Target'], ['1f4f0', 'Newspaper'],
].map(/** Build a result with id, name, width, height. */ function (pair) { return { id: pair[0], name: pair[1], width: 256, height: 256 }; });

const FALLBACK_PHOTOS = [
  ['1015', 'River'], ['1016', 'Canyon'], ['1025', 'Dog'], ['1035', 'Forest'],
  ['106', 'Coast'], ['119', 'Peaks'], ['137', 'Lake'], ['164', 'Bicycle'],
  ['174', 'Books'], ['201', 'Desk'], ['237', 'Portrait'], ['250', 'Camera'],
  ['292', 'Street'], ['306', 'Window'], ['342', 'Studio'], ['367', 'Market'],
  ['399', 'Harbor'], ['429', 'Field'], ['433', 'City'], ['445', 'Trail'],
  ['48', 'Door'], ['57', 'Bridge'], ['64', 'Alley'], ['65', 'Table'],
].map(/** Build a result with id, name, credit, width, height. */ function (pair) {
  return { id: pair[0], name: pair[1], credit: 'Lorem Picsum', width: 1200, height: 800 };
});

const ID_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;

const photoPageCache = new Map();
const PHOTO_SHUFFLE_PAGES = 20;

/** Compute category by id. */
function categoryById(id) {
  return CATEGORIES.find(/** Match c.id to id. */ function (c) { return c.id === id; }) || null;
}

/** Check id. Returns value. */
function assertId(id) {
  const value = String(id || '').toLowerCase();
  if (!ID_RE.test(value)) {
    const err = new Error('Unknown library item');
    err.status = 404;
    throw err;
  }
  return value;
}

/** Compute svg doc. */
function svgDoc(w, h, body) {
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
    body + '</svg>';
}

/** Compute esc xml. Returns the transformed text. */
function escXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Compute named. Returns an object containing id, name, width, height, svg, meta. */
function named(id, name, width, height, svg, meta) {
  return { id: id, name: name, width: width, height: height, svg: svg, meta: meta || null, credit: 'More Library' };
}

const ILLUSTRATIONS = [
  ['newsroom', 'Newsroom', '#f4efe6', '#1c1917', '#b45309'],
  ['press', 'Press', '#1c1917', '#faf7f2', '#f59e0b'],
  ['city', 'City desk', '#e7eef5', '#0f172a', '#0369a1'],
  ['studio', 'Studio', '#fce7f3', '#831843', '#be185d'],
  ['garden', 'Garden', '#ecfdf3', '#14532d', '#16a34a'],
  ['night', 'Night edition', '#0f172a', '#e2e8f0', '#38bdf8'],
  ['archive', 'Archive', '#fef3c7', '#78350f', '#d97706'],
  ['harbor', 'Harbor', '#e0f2fe', '#0c4a6e', '#0284c7'],
].map(/** Compute named. */ function (row, i) {
  const bg = row[2];
  const ink = row[3];
  const accent = row[4];
  let body = '<rect width="640" height="480" fill="' + bg + '"/>';
  if (i % 4 === 0) {
    body += '<rect x="48" y="56" width="200" height="300" rx="10" fill="' + ink + '" opacity="0.1"/>' +
      '<rect x="72" y="88" width="140" height="14" rx="7" fill="' + accent + '"/>' +
      '<rect x="72" y="120" width="110" height="8" rx="4" fill="' + ink + '" opacity="0.4"/>' +
      '<rect x="72" y="140" width="90" height="8" rx="4" fill="' + ink + '" opacity="0.25"/>' +
      '<circle cx="450" cy="210" r="90" fill="' + accent + '"/>' +
      '<rect x="300" y="340" width="260" height="18" rx="9" fill="' + ink + '" opacity="0.18"/>';
  } else if (i % 4 === 1) {
    body += '<rect x="70" y="80" width="500" height="28" rx="6" fill="' + ink + '"/>' +
      '<rect x="70" y="140" width="150" height="220" rx="8" fill="' + accent + '"/>' +
      '<rect x="244" y="140" width="150" height="100" rx="8" fill="' + ink + '" opacity="0.15"/>' +
      '<rect x="418" y="140" width="152" height="100" rx="8" fill="' + ink + '" opacity="0.08"/>' +
      '<rect x="244" y="260" width="326" height="100" rx="8" fill="' + ink + '" opacity="0.12"/>';
  } else if (i % 4 === 2) {
    body += '<rect x="80" y="70" width="300" height="200" rx="12" fill="' + ink + '" opacity="0.12"/>' +
      '<rect x="100" y="90" width="260" height="140" fill="' + accent + '" opacity="0.85"/>' +
      '<rect x="80" y="300" width="200" height="12" rx="6" fill="' + ink + '" opacity="0.5"/>' +
      '<rect x="80" y="324" width="140" height="8" rx="4" fill="' + ink + '" opacity="0.3"/>' +
      '<circle cx="490" cy="320" r="56" fill="' + accent + '"/>';
  } else {
    body += '<circle cx="180" cy="220" r="110" fill="' + accent + '" opacity="0.9"/>' +
      '<rect x="320" y="120" width="240" height="16" rx="8" fill="' + ink + '"/>' +
      '<rect x="320" y="156" width="180" height="10" rx="5" fill="' + ink + '" opacity="0.35"/>' +
      '<rect x="320" y="180" width="200" height="10" rx="5" fill="' + ink + '" opacity="0.2"/>' +
      '<rect x="320" y="240" width="220" height="120" rx="12" fill="' + ink + '" opacity="0.1"/>';
  }
  return named(row[0], row[1], 640, 480, svgDoc(640, 480, body));
});

const PATTERNS = [
  ['dots', 'Dots', '#1c1917', '#f5f5f4'],
  ['stripes', 'Stripes', '#1e3a5f', '#f8fafc'],
  ['grid', 'Grid', '#44403c', '#fafaf9'],
  ['cross', 'Cross', '#9a3412', '#fff7ed'],
  ['chevron', 'Chevron', '#14532d', '#f0fdf4'],
  ['waves', 'Waves', '#0c4a6e', '#f0f9ff'],
  ['confetti', 'Confetti', '#831843', '#fdf2f8'],
  ['linen', 'Linen', '#44403c', '#faf7f2'],
].map(/** Compute named. */ function (row) {
  const id = row[0];
  const fg = row[2];
  const bg = row[3];
  let marks = '';
  if (id === 'dots') {
    for (let y = 16; y < 240; y += 32) {
      for (let x = 16; x < 240; x += 32) marks += '<circle cx="' + x + '" cy="' + y + '" r="4" fill="' + fg + '"/>';
    }
  } else if (id === 'stripes') {
    for (let x = -40; x < 280; x += 24) marks += '<rect x="' + x + '" y="-20" width="10" height="300" transform="rotate(32 ' + x + ' 0)" fill="' + fg + '" opacity="0.85"/>';
  } else if (id === 'grid') {
    for (let p = 0; p <= 240; p += 24) {
      marks += '<rect x="' + p + '" y="0" width="1" height="240" fill="' + fg + '" opacity="0.45"/>';
      marks += '<rect x="0" y="' + p + '" width="240" height="1" fill="' + fg + '" opacity="0.45"/>';
    }
  } else if (id === 'cross') {
    for (let y = 20; y < 240; y += 40) {
      for (let x = 20; x < 240; x += 40) {
        marks += '<rect x="' + (x - 1) + '" y="' + (y - 8) + '" width="2" height="16" fill="' + fg + '"/>';
        marks += '<rect x="' + (x - 8) + '" y="' + (y - 1) + '" width="16" height="2" fill="' + fg + '"/>';
      }
    }
  } else if (id === 'chevron') {
    for (let y = 0; y < 260; y += 28) marks += '<path d="M0 ' + y + ' L40 ' + (y + 16) + ' L80 ' + y + ' L120 ' + (y + 16) + ' L160 ' + y + ' L200 ' + (y + 16) + ' L240 ' + y + '" fill="none" stroke="' + fg + '" stroke-width="3"/>';
  } else if (id === 'waves') {
    for (let y = 20; y < 240; y += 28) marks += '<path d="M0 ' + y + ' Q60 ' + (y - 16) + ' 120 ' + y + ' T240 ' + y + '" fill="none" stroke="' + fg + '" stroke-width="3"/>';
  } else if (id === 'confetti') {
    const bits = [[20, 30, 8], [70, 80, 6], [130, 24, 10], [190, 90, 7], [40, 150, 9], [110, 170, 5], [180, 160, 8], [210, 40, 6]];
    bits.forEach(/** Update marks from bits. */ function (b, i) {
      marks += '<rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="' + (b[2] + 4) + '" rx="2" fill="' + fg + '" opacity="' + (0.4 + (i % 3) * 0.2) + '" transform="rotate(' + (i * 18) + ' ' + b[0] + ' ' + b[1] + ')"/>';
    });
  } else {
    for (let y = 0; y < 240; y += 6) marks += '<rect x="0" y="' + y + '" width="240" height="1" fill="' + fg + '" opacity="0.18"/>';
  }
  return named(id, row[1], 240, 240, svgDoc(240, 240, '<rect width="240" height="240" fill="' + bg + '"/>' + marks));
});

const GRADIENTS = [
  ['dusk', 'Dusk', '#1e1b4b', '#fb7185'],
  ['ink', 'Ink', '#0c0a09', '#57534e'],
  ['paper', 'Paper', '#fffbeb', '#fed7aa'],
  ['sea', 'Sea', '#082f49', '#38bdf8'],
  ['grove', 'Grove', '#052e16', '#4ade80'],
  ['ember', 'Ember', '#7c2d12', '#fdba74'],
  ['lilac', 'Lilac', '#3b0764', '#e9d5ff'],
  ['noon', 'Noon', '#fef9c3', '#ffffff'],
].map(/** Compute named. */ function (row) {
  const body = '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + row[2] + '"/><stop offset="1" stop-color="' + row[3] + '"/></linearGradient></defs><rect width="800" height="480" fill="url(#g)"/>';
  return named(row[0], row[1], 800, 480, svgDoc(800, 480, body), { from: row[2], to: row[3] });
});

const PALETTES = [
  ['ink', 'Ink', ['#1c1917', '#44403c', '#a8a29e', '#e7e5e4', '#fafaf9']],
  ['press', 'Press', ['#1e3a5f', '#c2410c', '#fef3c7', '#fff7ed', '#111827']],
  ['forest', 'Forest', ['#14532d', '#166534', '#4ade80', '#dcfce7', '#f0fdf4']],
  ['dusk', 'Dusk', ['#312e81', '#7c3aed', '#f0abfc', '#fae8ff', '#0f172a']],
  ['coral', 'Coral', ['#9f1239', '#e11d48', '#fb7185', '#ffe4e6', '#fff1f2']],
  ['harbor', 'Harbor', ['#0c4a6e', '#0284c7', '#7dd3fc', '#e0f2fe', '#f8fafc']],
  ['sand', 'Sand', ['#78350f', '#d97706', '#fcd34d', '#fef3c7', '#fffbeb']],
  ['signal', 'Signal', ['#111827', '#2563eb', '#f8fafc', '#e2e8f0', '#f97316']],
].map(/** Compute named. */ function (row) {
  const colors = row[2];
  let body = '';
  colors.forEach(/** Update body from colors. */ function (color, i) {
    body += '<rect x="' + (i * 160) + '" y="0" width="160" height="200" fill="' + color + '"/>';
  });
  return named(row[0], row[1], 800, 200, svgDoc(800, 200, body), { colors: colors });
});

const TYPE_PAIRS = [
  ['fraunces-geist', 'Fraunces + Geist', 'Fraunces', 'Geist'],
  ['newsreader-inter', 'Newsreader + Inter', 'Newsreader', 'Inter'],
  ['source-pair', 'Source Serif + Source Sans', 'Source Serif', 'Source Sans'],
  ['playfair-lato', 'Playfair + Lato', 'Playfair Display', 'Lato'],
  ['baskerville-nunito', 'Baskerville + Nunito', 'Libre Baskerville', 'Nunito'],
  ['plex', 'Plex Serif + Plex Sans', 'IBM Plex Serif', 'IBM Plex Sans'],
  ['spectral-karla', 'Spectral + Karla', 'Spectral', 'Karla'],
  ['literata-figtree', 'Literata + Figtree', 'Literata', 'Figtree'],
].map(/** Compute named. */ function (row) {
  const body = '<rect width="800" height="420" fill="#faf7f2"/>' +
    '<text x="48" y="86" fill="#a8a29e" font-family="Georgia, serif" font-size="18">' + escXml(row[2]) + ' / ' + escXml(row[3]) + '</text>' +
    '<text x="48" y="190" fill="#1c1917" font-family="Georgia, serif" font-size="64">The edition</text>' +
    '<text x="48" y="250" fill="#44403c" font-family="Georgia, sans-serif" font-size="22">Body set for a page you can ship and keep.</text>';
  return named(row[0], row[1], 800, 420, svgDoc(800, 420, body), { headline: row[2], body: row[3] });
});

const SHAPES = [
  ['circle', 'Circle', '<circle cx="200" cy="200" r="140" fill="#1c1917"/>'],
  ['round-rect', 'Round rectangle', '<rect x="50" y="90" width="300" height="220" rx="36" fill="#1e3a5f"/>'],
  ['triangle', 'Triangle', '<polygon points="200,40 360,340 40,340" fill="#b45309"/>'],
  ['diamond', 'Diamond', '<polygon points="200,30 360,200 200,370 40,200" fill="#0f766e"/>'],
  ['hex', 'Hexagon', '<polygon points="200,36 332,112 332,288 200,364 68,288 68,112" fill="#6d28d9"/>'],
  ['pill', 'Pill', '<rect x="40" y="140" width="320" height="120" rx="60" fill="#be123c"/>'],
  ['star', 'Star', '<polygon points="200,28 244,148 372,148 268,220 308,344 200,268 92,344 132,220 28,148 156,148" fill="#ca8a04"/>'],
  ['blob', 'Blob', '<path d="M210 40c70 0 140 40 150 110 12 70-20 120-70 160-50 40-130 50-180 10-60-48-70-140-30-200 30-48 70-80 130-80z" fill="#0369a1"/>'],
].map(/** Compute named. */ function (row) {
  return named(row[0], row[1], 400, 400, svgDoc(400, 400, '<rect width="400" height="400" fill="#fafaf9"/>' + row[2]));
});

const FRAMES = [
  ['hairline', 'Hairline', 2, '#1c1917', 0],
  ['poster', 'Poster', 18, '#1c1917', 0],
  ['mat', 'Mat', 28, '#e7e5e4', 8],
  ['rule', 'Double rule', 8, '#1c1917', 0],
  ['ticket', 'Ticket', 10, '#9a3412', 16],
  ['night', 'Night', 16, '#0f172a', 0],
].map(/** Compute named. */ function (row) {
  const stroke = row[2];
  const color = row[3];
  const radius = row[4];
  let body = '<rect width="640" height="480" fill="#faf7f2"/>' +
    '<rect x="' + (stroke + 8) + '" y="' + (stroke + 8) + '" width="' + (624 - stroke * 2) + '" height="' + (464 - stroke * 2) + '" rx="' + radius + '" fill="none" stroke="' + color + '" stroke-width="' + stroke + '"/>';
  if (row[0] === 'rule') {
    body += '<rect x="28" y="28" width="584" height="424" fill="none" stroke="' + color + '" stroke-width="1"/>';
  }
  return named(row[0], row[1], 640, 480, svgDoc(640, 480, body));
});

const DIVIDERS = [
  ['rule', 'Rule', '<line x1="40" y1="40" x2="760" y2="40" stroke="#1c1917" stroke-width="2"/>'],
  ['fade', 'Fade', '<line x1="80" y1="40" x2="720" y2="40" stroke="#1c1917" stroke-width="1" stroke-linecap="round"/>'],
  ['dots', 'Dotted', '<line x1="40" y1="40" x2="760" y2="40" stroke="#1c1917" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round"/>'],
  ['double', 'Double', '<line x1="40" y1="32" x2="760" y2="32" stroke="#1c1917" stroke-width="2"/><line x1="40" y1="48" x2="760" y2="48" stroke="#1c1917" stroke-width="1"/>'],
  ['diamond', 'Diamond break', '<line x1="40" y1="40" x2="360" y2="40" stroke="#1c1917" stroke-width="1"/><polygon points="400,28 412,40 400,52 388,40" fill="#1c1917"/><line x1="440" y1="40" x2="760" y2="40" stroke="#1c1917" stroke-width="1"/>'],
  ['asterisk', 'Asterisk', '<line x1="40" y1="40" x2="340" y2="40" stroke="#1c1917" stroke-width="1"/><text x="400" y="48" text-anchor="middle" font-size="22" fill="#1c1917">*</text><line x1="460" y1="40" x2="760" y2="40" stroke="#1c1917" stroke-width="1"/>'],
].map(/** Compute named. */ function (row) {
  return named(row[0], row[1], 800, 80, svgDoc(800, 80, '<rect width="800" height="80" fill="#faf7f2"/>' + row[2]));
});

const ORNAMENTS = [
  ['flourish', 'Flourish', '<path d="M40 60 C140 60 160 20 200 20 C240 20 260 60 360 60" fill="none" stroke="#1c1917" stroke-width="2"/><circle cx="200" cy="20" r="4" fill="#b45309"/>'],
  ['leaves', 'Leaves', '<path d="M80 70 Q140 10 200 70 Q260 10 320 70" fill="none" stroke="#166534" stroke-width="3"/><circle cx="200" cy="70" r="5" fill="#166534"/>'],
  ['corners', 'Corners', '<path d="M24 70 V24 H70" fill="none" stroke="#1c1917" stroke-width="3"/><path d="M376 70 V24 H330" fill="none" stroke="#1c1917" stroke-width="3"/>'],
  ['stars', 'Stars', '<polygon points="80,40 88,60 110,60 92,74 98,96 80,82 62,96 68,74 50,60 72,60" fill="#ca8a04"/><polygon points="200,40 208,60 230,60 212,74 218,96 200,82 182,96 188,74 170,60 192,60" fill="#1c1917"/><polygon points="320,40 328,60 350,60 332,74 338,96 320,82 302,96 308,74 290,60 312,60" fill="#ca8a04"/>'],
  ['diamond-row', 'Diamond row', '<polygon points="70,60 90,40 110,60 90,80" fill="#1c1917"/><polygon points="170,60 190,40 210,60 190,80" fill="#b45309"/><polygon points="270,60 290,40 310,60 290,80" fill="#1c1917"/>'],
  ['swash', 'Swash', '<path d="M30 70 C80 10 140 110 200 50 C260 -10 320 110 370 40" fill="none" stroke="#1c1917" stroke-width="3"/>'],
].map(/** Compute named. */ function (row) {
  return named(row[0], row[1], 400, 120, svgDoc(400, 120, '<rect width="400" height="120" fill="#faf7f2"/>' + row[2]));
});

const BADGES = [
  ['new', 'New', '#1c1917', '#fafaf9'],
  ['live', 'Live', '#b91c1c', '#fff'],
  ['draft', 'Draft', '#e7e5e4', '#1c1917'],
  ['print', 'Print', '#1e3a5f', '#fff'],
  ['web', 'Web', '#0369a1', '#fff'],
  ['team', 'Team', '#166534', '#fff'],
  ['pdf', 'PDF', '#9a3412', '#fff'],
  ['edition', 'Edition', '#3b0764', '#fff'],
].map(/** Compute named. */ function (row) {
  const body = '<rect width="240" height="96" rx="48" fill="' + row[2] + '"/>' +
    '<text x="120" y="58" text-anchor="middle" font-family="Georgia, serif" font-size="28" fill="' + row[3] + '">' + escXml(row[1]) + '</text>';
  return named(row[0], row[1], 240, 96, svgDoc(240, 96, body), { label: row[1] });
});

const TEXTURES = [
  ['paper', 'Paper', '0.9', '#f6f1e7', '#d6d3d1'],
  ['grain', 'Grain', '0.65', '#ece7df', '#a8a29e'],
  ['linen-tex', 'Linen', '0.45', '#faf7f2', '#a8a29e'],
  ['halftone', 'Halftone', 'dots', '#fafaf9', '#1c1917'],
  ['concrete', 'Concrete', '0.35', '#e7e5e4', '#78716c'],
  ['newsprint', 'Newsprint', '1.1', '#f5f5f4', '#a8a29e'],
].map(/** Compute named. */ function (row) {
  let body = '<rect width="400" height="400" fill="' + row[3] + '"/>';
  if (row[2] === 'dots') {
    for (let y = 10; y < 400; y += 16) {
      for (let x = 10; x < 400; x += 16) body += '<circle cx="' + x + '" cy="' + y + '" r="2.2" fill="' + row[4] + '" opacity="0.55"/>';
    }
  } else {
    body += '<filter id="n"><feTurbulence type="fractalNoise" baseFrequency="' + row[2] + '" numOctaves="2" stitchTiles="stitch"/></filter>' +
      '<rect width="400" height="400" filter="url(#n)" opacity="0.35"/>';
  }
  return named(row[0], row[1], 400, 400, svgDoc(400, 400, body));
});

const DEVICES = [
  ['phone', 'Phone', '<rect x="220" y="40" width="200" height="400" rx="28" fill="#1c1917"/><rect x="236" y="72" width="168" height="320" rx="8" fill="#fafaf9"/><circle cx="320" cy="416" r="10" fill="#e7e5e4"/>'],
  ['tablet', 'Tablet', '<rect x="120" y="60" width="400" height="300" rx="24" fill="#1c1917"/><rect x="144" y="84" width="352" height="252" rx="8" fill="#fafaf9"/>'],
  ['laptop', 'Laptop', '<rect x="110" y="70" width="420" height="260" rx="12" fill="#1c1917"/><rect x="128" y="86" width="384" height="220" fill="#fafaf9"/><path d="M70 340 H570 L540 380 H100 Z" fill="#44403c"/>'],
  ['browser', 'Browser', '<rect x="70" y="70" width="500" height="320" rx="12" fill="#fff" stroke="#e7e5e4" stroke-width="2"/><rect x="70" y="70" width="500" height="40" rx="12" fill="#f5f5f4"/><circle cx="96" cy="90" r="6" fill="#fca5a5"/><circle cx="118" cy="90" r="6" fill="#fde68a"/><circle cx="140" cy="90" r="6" fill="#86efac"/>'],
  ['desktop', 'Desktop', '<rect x="90" y="50" width="460" height="280" rx="10" fill="#1c1917"/><rect x="106" y="66" width="428" height="248" fill="#fafaf9"/><rect x="270" y="340" width="100" height="28" fill="#44403c"/><rect x="210" y="368" width="220" height="12" rx="4" fill="#a8a29e"/>'],
  ['watch', 'Watch', '<rect x="230" y="80" width="180" height="220" rx="36" fill="#1c1917"/><rect x="248" y="108" width="144" height="164" rx="24" fill="#fafaf9"/><rect x="300" y="48" width="40" height="36" rx="8" fill="#44403c"/><rect x="300" y="296" width="40" height="36" rx="8" fill="#44403c"/>'],
].map(/** Compute named. */ function (row) {
  return named(row[0], row[1], 640, 480, svgDoc(640, 480, '<rect width="640" height="480" fill="#f5f5f4"/>' + row[2]));
});

const CHARTS = [
  ['bars', 'Bars', [40, 90, 60, 120, 80]],
  ['columns', 'Columns', [30, 70, 110, 50, 140]],
  ['line', 'Line', [20, 80, 50, 120, 90, 150]],
  ['area', 'Area', [30, 70, 40, 110, 80]],
  ['pie', 'Pie', [40, 25, 20, 15]],
  ['donut', 'Donut', [45, 30, 25]],
].map(/** Compute named. */ function (row) {
  const data = row[2];
  let body = '<rect width="640" height="400" fill="#fafaf9"/>';
  if (row[0] === 'pie' || row[0] === 'donut') {
    const colors = ['#1e3a5f', '#c2410c', '#0f766e', '#ca8a04'];
    let angle = -90;
    const total = data.reduce(/** Combine a and b. */ function (a, b) { return a + b; }, 0);
    data.forEach(/** Update body, angle from data. */ function (n, i) {
      const sweep = (n / total) * 360;
      const large = sweep > 180 ? 1 : 0;
      const a1 = (angle * Math.PI) / 180;
      const a2 = ((angle + sweep) * Math.PI) / 180;
      const x1 = 320 + Math.cos(a1) * 120;
      const y1 = 200 + Math.sin(a1) * 120;
      const x2 = 320 + Math.cos(a2) * 120;
      const y2 = 200 + Math.sin(a2) * 120;
      body += '<path d="M320 200 L' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' A120 120 0 ' + large + ' 1 ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + ' Z" fill="' + colors[i % colors.length] + '"/>';
      angle += sweep;
    });
    if (row[0] === 'donut') body += '<circle cx="320" cy="200" r="62" fill="#fafaf9"/>';
  } else if (row[0] === 'line' || row[0] === 'area') {
    const pts = data.map(/** Complete data.map. */ function (n, i) {
      const x = 80 + i * ((480) / (data.length - 1));
      const y = 320 - n;
      return x + ',' + y;
    }).join(' ');
    if (row[0] === 'area') {
      const last = 80 + (data.length - 1) * (480 / (data.length - 1));
      body += '<polygon points="80,320 ' + pts + ' ' + last + ',320" fill="#bae6fd"/>';
    }
    body += '<polyline points="' + pts + '" fill="none" stroke="#0369a1" stroke-width="4" stroke-linejoin="round"/>';
    body += '<line x1="70" y1="320" x2="580" y2="320" stroke="#d6d3d1"/>';
  } else {
    data.forEach(/** Update body from data. */ function (n, i) {
      const x = 90 + i * 100;
      body += '<rect x="' + x + '" y="' + (320 - n) + '" width="56" height="' + n + '" rx="6" fill="' + (i % 2 ? '#c2410c' : '#1e3a5f') + '"/>';
    });
  }
  return named(row[0], row[1], 640, 400, svgDoc(640, 400, body));
});

const BACKGROUNDS = [
  ['midnight', 'Midnight', '#020617', '#1e293b', '#38bdf8'],
  ['sunrise', 'Sunrise', '#ffedd5', '#fb7185', '#fde68a'],
  ['fog', 'Fog', '#f8fafc', '#cbd5e1', '#94a3b8'],
  ['canopy', 'Canopy', '#052e16', '#166534', '#bbf7d0'],
  ['press-room', 'Press room', '#1c1917', '#44403c', '#f59e0b'],
  ['glacier', 'Glacier', '#ecfeff', '#67e8f9', '#ffffff'],
  ['plum', 'Plum', '#2e1065', '#a21caf', '#fae8ff'],
  ['newsprint-bg', 'Newsprint field', '#f5f5f4', '#e7e5e4', '#a8a29e'],
].map(/** Compute named. */ function (row) {
  const body = '<defs><linearGradient id="g" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="' + row[2] + '"/><stop offset="0.55" stop-color="' + row[3] + '"/><stop offset="1" stop-color="' + row[4] + '"/></linearGradient>' +
    '<filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2"/></filter></defs>' +
    '<rect width="1200" height="800" fill="url(#g)"/><rect width="1200" height="800" filter="url(#n)" opacity="0.12"/>';
  return named(row[0], row[1], 1200, 800, svgDoc(1200, 800, body));
});

const QUOTES = [
  ['edition-dawn', 'Edition at dawn', 'The edition closed at dawn.'],
  ['headline-city', 'Headline, then the city', 'Set the headline, then the city.'],
  ['page-promise', 'A page is a promise', 'A page is a promise in ink.'],
  ['hold-press', 'Hold the press', 'Hold the press for the picture.'],
  ['margins', 'Margins', 'Margins are where the work breathes.'],
  ['keep-files', 'Keep the files', 'Ship the issue. Keep the files.'],
].map(/** Compute named. */ function (row) {
  const body = '<rect width="800" height="420" fill="#faf7f2"/>' +
    '<rect x="48" y="48" width="8" height="324" fill="#b45309"/>' +
    '<text x="84" y="200" fill="#1c1917" font-family="Georgia, serif" font-size="36">' + escXml(row[2]) + '</text>';
  return named(row[0], row[1], 800, 420, svgDoc(800, 420, body), { text: row[2] });
});

const MAPS = [
  ['grid', 'Downtown grid', '#f8fafc', '#1e3a5f', '#94a3b8'],
  ['coast', 'Coast', '#e0f2fe', '#0369a1', '#bae6fd'],
  ['campus', 'Campus', '#f0fdf4', '#166534', '#86efac'],
  ['subway', 'Subway', '#0f172a', '#f8fafc', '#fb7185'],
  ['region', 'Region', '#fffbeb', '#92400e', '#fcd34d'],
  ['island', 'Island', '#ecfeff', '#155e75', '#67e8f9'],
].map(/** Compute named. */ function (row) {
  const body = '<rect width="640" height="480" fill="' + row[2] + '"/>' +
    '<path d="M40 360 C160 300 220 420 340 340 C460 260 500 300 620 240" fill="none" stroke="' + row[3] + '" stroke-width="18" stroke-linecap="round" opacity="0.85"/>' +
    '<g stroke="' + row[4] + '" stroke-width="3">' +
    '<path d="M80 40 V440 M180 40 V440 M280 40 V440 M380 40 V440 M480 40 V440 M580 40 V440"/>' +
    '<path d="M40 80 H600 M40 180 H600 M40 280 H600 M40 380 H600"/>' +
    '</g>' +
    '<circle cx="280" cy="180" r="10" fill="' + row[3] + '"/>' +
    '<text x="298" y="176" font-family="Georgia, serif" font-size="16" fill="' + row[3] + '">' + escXml(row[1]) + '</text>';
  return named(row[0], row[1], 640, 480, svgDoc(640, 480, body));
});

const GENERATED = {
  illustrations: ILLUSTRATIONS,
  patterns: PATTERNS,
  gradients: GRADIENTS,
  palettes: PALETTES,
  type: TYPE_PAIRS,
  shapes: SHAPES,
  frames: FRAMES,
  dividers: DIVIDERS,
  ornaments: ORNAMENTS,
  badges: BADGES,
  textures: TEXTURES,
  devices: DEVICES,
  charts: CHARTS,
  backgrounds: BACKGROUNDS,
  quotes: QUOTES,
  maps: MAPS,
};

/** Compute generated rows. */
function generatedRows(category) {
  return GENERATED[category] || null;
}

/** Map photo. Returns an object containing id, name, credit, width, height. */
function mapPhoto(p) {
  if (!p || !ID_RE.test(String(p.id))) return null;
  const author = p.author ? String(p.author) : 'Picsum';
  return {
    id: String(p.id),
    name: author,
    credit: 'Lorem Picsum / ' + author,
    width: 1200,
    height: 800,
  };
}

/** Compute photo page. Returns an array. Performs a network request and writes the HTTP response. */
async function photoPage(page, limit) {
  const size = Math.min(60, Math.max(1, limit || 24));
  const key = page + ':' + size;
  const hit = photoPageCache.get(key);
  if (hit && Date.now() - hit.at < 10 * 60 * 1000) return hit.rows;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(/** Defer ctrl.abort until this scheduled callback. */ function () { ctrl.abort(); }, 4000);
    const res = await fetch(
      'https://picsum.photos/v2/list?page=' + page + '&limit=' + size,
      { signal: ctrl.signal }
    );
    clearTimeout(timer);
    if (!res.ok) throw new Error('picsum');
    const rows = await res.json();
    if (!Array.isArray(rows)) throw new Error('picsum');
    const mapped = rows.map(mapPhoto).filter(Boolean);
    photoPageCache.set(key, { at: Date.now(), rows: mapped });
    return mapped;
  } catch (_) {
    if (page === 1) return FALLBACK_PHOTOS.slice(0, size);
    return [];
  }
}

/** Check whether openverse id. Returns the result of test. */
function isOpenverseId(id) {
  return /^ov-[a-f0-9]{32}$/.test(String(id || ''));
}

/** Compute openverse uuid. */
function openverseUuid(id) {
  const hex = String(id || '').replace(/^ov-/, '');
  if (!/^[a-f0-9]{32}$/.test(hex)) return '';
  return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20);
}

/** Pack openverse id. */
function packOpenverseId(uuid) {
  const hex = String(uuid || '').toLowerCase().replace(/-/g, '');
  if (!/^[a-f0-9]{32}$/.test(hex)) return '';
  return 'ov-' + hex;
}

/** Compute subject label. Returns the value selected by the condition. */
function subjectLabel(title, query) {
  const text = String(title || '').replace(/\s+/g, ' ').trim();
  const label = text || String(query || '').trim();
  const shown = label.charAt(0).toUpperCase() + label.slice(1);
  return shown.length > 64 ? shown.slice(0, 61).trim() + '…' : shown;
}

/** Compute blocked image host. */
function blockedImageHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/\.+$/, '');
  if (!host || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) return true;
  const parts = host.split('.');
  if (parts.length === 4 && parts.every(/** Test the text against this pattern. */ function (part) { return /^\d{1,3}$/.test(part); })) {
    const n = parts.map(Number);
    if (n.some(/** Check octet against 255. */ function (octet) { return octet > 255; })) return true;
    if (n[0] === 0 || n[0] === 10 || n[0] === 127) return true;
    if (n[0] === 169 && n[1] === 254) return true;
    if (n[0] === 172 && n[1] >= 16 && n[1] <= 31) return true;
    if (n[0] === 192 && n[1] === 168) return true;
  }
  return false;
}

/** Compute openverse get. Returns the result of res.json. Performs a network request and writes the HTTP response. */
async function openverseGet(path, signal) {
  const ctrl = new AbortController();
  const cancel = () => ctrl.abort(signal.reason);
  signal?.throwIfAborted();
  signal?.addEventListener('abort', cancel, {once:true});
  const timer = setTimeout(/** Defer ctrl.abort until this scheduled callback. */ function () { ctrl.abort(); }, 8000);
  try {
    const res = await fetch('https://api.openverse.org' + path, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'MoreLibrary/1.0', Accept: 'application/json' },
    });
    if (!res.ok) {
      const err = new Error('Photo search failed');
      err.status = 502;err.providerStatus=res.status;
      throw err;
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort',cancel);
  }
}

const openverseSearchCache = new Map();

/** Compute openverse search. Returns packed. */
async function openverseSearch(query, page, limit, signal) {
  const size = Math.min(20, Math.max(1, limit || 20));
  const key = query + '\0' + page + '\0' + size;
  const hit = openverseSearchCache.get(key);
  if (hit && Date.now() - hit.at < 10 * 60 * 1000) return hit.data;
  const data = await openverseGet(
    '/v1/images/?q=' + encodeURIComponent(query) + '&page=' + page + '&page_size=' + size + '&license_type=commercial', signal
  );
  if (!Array.isArray(data?.results)) throw Object.assign(Error('Photo search returned an unreadable result list.'),{code:'PHOTO_RESULT_INVALID'});
  const photos = data.results;
  const rows = photos.map(/** Build a result with id, name, credit, meta, width, height. */ function (photo) {
    const id = packOpenverseId(photo && photo.id);
    if (!id) return null;
    return {
      id: id,
      name: subjectLabel(photo.title, query),
      credit: 'Openverse / ' + (photo.creator || 'Openverse'),
      meta: { sourceUrl: photo.foreign_landing_url || '', creator: photo.creator || '', creatorUrl: photo.creator_url || '', license: photo.license || '', licenseVersion: photo.license_version || '', licenseUrl: photo.license_url || '', attribution: photo.attribution || '' },
      width: photo.width || 1200,
      height: photo.height || 800,
    };
  }).filter(Boolean);
  const pageCount = Number(data.page_count) || 1;
  const packed = { rows: rows, hasMore: page < pageCount && rows.length > 0 };
  openverseSearchCache.set(key, { at: Date.now(), data: packed });
  if (openverseSearchCache.size > 200) openverseSearchCache.clear();
  return packed;
}

/** Compute openverse image url. */
async function openverseImageUrl(id) {
  const uuid = openverseUuid(id);
  if (!uuid) {
    const err = new Error('Library file was not found');
    err.status = 404;
    throw err;
  }
  const data = await openverseGet('/v1/images/' + uuid + '/');
  const original = data && data.url;
  let host = '';
  try { host = original ? new URL(original).hostname : ''; } catch (_) { host = ''; }
  if (original && new URL(original).protocol === 'https:' && !blockedImageHost(host)) return original;
  return 'https://api.openverse.org/v1/images/' + uuid + '/thumb/';
}

/** Compute avatar slug. Returns the result of String.toLowerCase.replace.replace.slice. */
function avatarSlug(term) {
  return String(term || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24);
}

/** Compute avatar rows. Returns rows. */
function avatarRows(count, salt) {
  const n = Math.min(60, Math.max(1, count || 24));
  const rows = [];
  const seen = Object.create(null);
  let guard = 0;
  while (rows.length < n && guard < n * 4) {
    guard += 1;
    const raw = (salt ? String(salt) + '-' : '') + Math.random().toString(36).slice(2, 10);
    const id = raw.replace(/[^a-z0-9-]/g, '').slice(0, 40);
    if (!ID_RE.test(id) || seen[id]) continue;
    seen[id] = 1;
    rows.push({
      id: id,
      name: 'Face ' + (rows.length + 1),
      credit: 'DiceBear',
      width: 256,
      height: 256,
    });
  }
  return rows;
}

/** Compute avatar search rows. Returns rows. */
function avatarSearchRows(term) {
  const slug = avatarSlug(term);
  if (!slug || !ID_RE.test(slug)) return [];
  const rows = [];
  for (let i = 0; i < 8; i++) {
    const id = i === 0 ? slug : (slug + '-' + i).slice(0, 40);
    if (!ID_RE.test(id)) continue;
    rows.push({
      id: id,
      name: slug.charAt(0).toUpperCase() + slug.slice(1),
      credit: 'DiceBear',
      width: 256,
      height: 256,
    });
  }
  return rows;
}

/** Compute rows for. Returns the result of generatedRows. */
async function rowsFor(category) {
  if (category === 'logos') return LOGOS;
  if (category === 'icons') return ICONS;
  if (category === 'flags') return FLAGS;
  if (category === 'emoji') return EMOJI;
  return generatedRows(category);
}

const VIDEO_BYTES = 12 * 1024 * 1024;
const PIXABAY_CACHE_MS = 24 * 60 * 60 * 1000;
const pixabayCache = new Map();
const videoById = new Map();
const pixabayPhotosById = new Map();

async function pixabayPhotos(query, page, limit, signal, id) {
  const key=pixabayKey();
  if(!key)throw Object.assign(Error('Photo search is not configured.'),{status:503});
  const url=new URL('https://pixabay.com/api/');url.searchParams.set('key',key);url.searchParams.set('safesearch','true');
  if(id)url.searchParams.set('id',id);
  else {url.searchParams.set('q',query);url.searchParams.set('page',String(page));url.searchParams.set('per_page',String(Math.max(3,Math.min(20,limit))));url.searchParams.set('image_type','photo');}
  const cacheKey='photos:'+JSON.stringify([query,page,limit,id || '']);
  const cached=pixabayCache.get(cacheKey);
  let data=cached && Date.now()-cached.at<PIXABAY_CACHE_MS?cached.data:null;
  if(!data) {
    const controller=new AbortController(),abort=()=>controller.abort(signal.reason);
    signal?.throwIfAborted();signal?.addEventListener('abort',abort,{once:true});
    const timer=setTimeout(()=>controller.abort(),8000);
    try {
      const response=await fetch(url.href,{signal:controller.signal,headers:{Accept:'application/json'}});
      if(!response.ok)throw Object.assign(Error('Photo search could not complete.'),{status:response.status===429?429:502,providerStatus:response.status});
      data=await response.json();
      if(!Array.isArray(data?.hits))throw Object.assign(Error('Photo search returned an unreadable result list.'),{code:'PHOTO_RESULT_INVALID'});
      pixabayCache.set(cacheKey,{at:Date.now(),data});
      if(pixabayCache.size>200)pixabayCache.clear();
    } finally {clearTimeout(timer);signal?.removeEventListener('abort',abort);}
  }
  const rows=(Array.isArray(data.hits)?data.hits:[]).filter(hit=>/^\d{1,12}$/.test(String(hit.id))).slice(0,limit).map(hit=>{
    const src=pixabayCdnUrl(hit.largeImageURL || hit.webformatURL);if(!src)return null;
    const row={id:'pxp-'+hit.id,name:subjectLabel(hit.tags,query),width:hit.webformatWidth || hit.imageWidth || 1200,height:hit.webformatHeight || hit.imageHeight || 800,credit:'Pixabay / '+String(hit.user || 'Pixabay'),meta:{sourceUrl:pixabayPageUrl(hit.pageURL),creator:hit.user || '',license:'Pixabay Content License',licenseUrl:'https://pixabay.com/service/license-summary/'}};
    pixabayPhotosById.set(row.id,{src,at:Date.now()});return row;
  }).filter(Boolean);
  while(pixabayPhotosById.size>1000)pixabayPhotosById.delete(pixabayPhotosById.keys().next().value);
  return {rows,hasMore:page*Math.max(3,limit)<Math.min(Number(data.totalHits) || 0,500)};
}

async function pixabayPhotoUrl(id) {
  const cached=pixabayPhotosById.get(id);
  if(cached && Date.now()-cached.at<PIXABAY_CACHE_MS)return cached.src;
  pixabayPhotosById.delete(id);
  await pixabayPhotos('',1,1,undefined,id.slice(4));
  const found=pixabayPhotosById.get(id);
  if(!found)throw Object.assign(Error('Photo was not found.'),{status:404});
  return found.src;
}

/** Compute pixabay key. Returns the result of String.trim. */
function pixabayKey() {
  return String(process.env.PIXABAY_API_KEY || '').trim();
}

/** Compute pixabay cdn url. */
function pixabayCdnUrl(url) {
  try {
    const parsed = new URL(String(url || ''));
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'cdn.pixabay.com') return '';
    if (parsed.username || parsed.password) return '';
    return parsed.href;
  } catch (_) {
    return '';
  }
}

/** Compute pixabay page url. */
function pixabayPageUrl(url) {
  try {
    const parsed = new URL(String(url || ''));
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'pixabay.com') return '';
    return parsed.href;
  } catch (_) {
    return '';
  }
}

/** Compute pick rendition. */
function pickRendition(videos) {
  const bag = videos || {};
  const order = ['small', 'tiny', 'medium'];
  for (let i = 0; i < order.length; i++) {
    const row = bag[order[i]];
    if (!row) continue;
    const url = pixabayCdnUrl(row.url);
    const thumbnail = pixabayCdnUrl(row.thumbnail);
    const size = Number(row.size) || 0;
    if (!url || !thumbnail || size < 1 || size > VIDEO_BYTES) continue;
    return {
      url: url,
      thumbnail: thumbnail,
      width: Number(row.width) || 640,
      height: Number(row.height) || 360,
    };
  }
  return null;
}

/** Map pixabay video. Returns an object containing id, name, credit, width, height, kind. */
function mapPixabayVideo(hit) {
  if (!hit) return null;
  const num = String(hit.id == null ? '' : hit.id);
  if (!/^\d{1,12}$/.test(num)) return null;
  const rendition = pickRendition(hit.videos);
  if (!rendition) return null;
  const id = 'pb-' + num;
  const first = String(hit.tags || '').split(',')[0].trim().replace(/\s+/g, ' ').slice(0, 48);
  const name = first ? first.charAt(0).toUpperCase() + first.slice(1) : ('Clip ' + num);
  const user = String(hit.user || 'Pixabay').replace(/[\r\n<>]/g, '').trim().slice(0, 40) || 'Pixabay';
  return {
    id: id,
    name: name,
    credit: 'Pixabay / ' + user,
    width: rendition.width,
    height: rendition.height,
    kind: 'video',
    duration: Math.max(0, Math.round(Number(hit.duration) || 0)),
    pageUrl: pixabayPageUrl(hit.pageURL),
    posterUrl: rendition.thumbnail,
    videoUrl: rendition.url,
  };
}

/** Compute remember video. */
function rememberVideo(row) {
  videoById.set(row.id, {
    at: Date.now(),
    videoUrl: row.videoUrl,
    posterUrl: row.posterUrl,
  });
}

/** Compute video item from hit. Returns the result of publicItem. */
function videoItemFromHit(hit) {
  const row = mapPixabayVideo(hit);
  if (!row) return null;
  rememberVideo(row);
  return publicItem('videos', row);
}

/** Compute pixabay search. Returns data. Performs a network request and writes the HTTP response. */
async function pixabaySearch(params) {
  const key = pixabayKey();
  if (!key) {
    const err = new Error('Add PIXABAY_API_KEY on the server to browse videos. A free key is on pixabay.com/api/docs after you log in.');
    err.status = 503;
    throw err;
  }
  const url = new URL('https://pixabay.com/api/videos/');
  url.searchParams.set('key', key);
  url.searchParams.set('safesearch', 'true');
  const names = Object.keys(params || {}).sort();
  for (let i = 0; i < names.length; i++) {
    const value = params[names[i]];
    if (value == null || value === '') continue;
    url.searchParams.set(names[i], String(value));
  }
  const cacheKey = url.search.replace(/([?&])key=[^&]*/, '$1key=');
  const cached = pixabayCache.get(cacheKey);
  if (cached && Date.now() - cached.at < PIXABAY_CACHE_MS) return cached.data;

  const ctrl = new AbortController();
  const timer = setTimeout(/** Defer ctrl.abort until this scheduled callback. */ function () { ctrl.abort(); }, 8000);
  let res;
  try {
    res = await fetch(url.href, {
      redirect: 'manual',
      signal: ctrl.signal,
      headers: { 'User-Agent': 'MoreLibrary/1.0', Accept: 'application/json' },
    });
  } catch (_) {
    const err = new Error('Pixabay video search failed');
    err.status = 502;
    throw err;
  } finally {
    clearTimeout(timer);
  }
  if (res.status >= 300 && res.status < 400) {
    const err = new Error('Pixabay video search failed');
    err.status = 502;
    throw err;
  }
  if (!res.ok) {
    const err = new Error(res.status === 429
      ? 'Pixabay is rate limiting. Try again in a minute.'
      : 'Pixabay video search failed');
    err.status = res.status === 429 ? 429 : 502;
    throw err;
  }
  const data = await res.json();
  pixabayCache.set(cacheKey, { at: Date.now(), data: data });
  if (pixabayCache.size > 200) pixabayCache.clear();
  return data;
}

/** Compute video urls. Returns the result of videoById.get. */
async function videoUrls(id) {
  const cached = videoById.get(id);
  if (cached && Date.now() - cached.at < PIXABAY_CACHE_MS) return cached;
  const data = await pixabaySearch({ id: id.slice(3) });
  const hits = data && data.hits ? data.hits : [];
  const row = mapPixabayVideo(hits[0]);
  if (!row || row.id !== id) {
    const err = new Error('Unknown library item');
    err.status = 404;
    throw err;
  }
  rememberVideo(row);
  return videoById.get(id);
}

/** Compute video page. Returns an object containing category, page, hasMore, items. */
async function videoPage(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(60, Math.max(1, parseInt(query.limit, 10) || 24));
  const pageNo = query.shuffle ? (1 + Math.floor(Math.random() * 8)) : page;
  const term = String(query.q || '').trim().slice(0, 100);
  const per = Math.min(60, Math.max(3, limit));
  const params = { page: String(pageNo), per_page: String(per), order: 'popular' };
  if (term) params.q = term;
  const data = await pixabaySearch(params);
  const rows = (data.hits || []).map(mapPixabayVideo).filter(Boolean).slice(0, limit);
  rows.forEach(rememberVideo);
  const total = Math.min(Number(data.totalHits) || 0, 500);
  return {
    category: 'videos',
    page: pageNo,
    hasMore: pageNo * per < total,
    items: rows.map(/** Compute public item. */ function (row) { return publicItem('videos', row); }),
  };
}

/** Compute public item. Returns item. */
function publicItem(category, row) {
  const item = {
    id: row.id,
    name: row.name,
    category: category,
    credit: row.credit || CREDITS[category] || 'More Library',
    width: row.width || 800,
    height: row.height || 600,
    src: '/media/file/' + category + '/' + encodeURIComponent(row.id),
    meta: row.meta || null,
  };
  if (row.kind === 'video') {
    item.kind = 'video';
    item.duration = row.duration || 0;
    item.poster = '/media/file/' + category + '/' + encodeURIComponent(row.id) + '?poster=1';
    item.pageUrl = row.pageUrl || '';
  }
  return item;
}

/** Compute shuffle. Returns copy. */
function shuffle(list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/** Compute items. Returns an object containing category, page, hasMore, items. */
async function items(query) {
  const q = query || {};
  const category = String(q.category || 'photos');
  if (!categoryById(category)) {
    const err = new Error('Unknown library shelf');
    err.status = 400;
    throw err;
  }
  const term = String(q.q || '').trim().toLowerCase();
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(60, Math.max(1, parseInt(q.limit, 10) || 24));

  if (category === 'videos') {
    return videoPage({ q: term, page: page, limit: limit, shuffle: q.shuffle });
  }

  if (category === 'photos') {
    if (term) {
      let found;
      const sources=[];
      if(q.provider==='pixabay' && pixabayKey()) {
        try {found=await pixabayPhotos(term,page,limit,q.signal);sources.push({provider:'Pixabay',state:found.rows.length?'ok':'empty'});}
        catch(error){q.signal?.throwIfAborted();sources.push(photoDiagnostics.failure('Pixabay',error));}
      } else sources.push({provider:'Pixabay',state:pixabayKey()?'not-selected':'not-configured'});
      if(!found || !found.rows.length) {
        try {found=await openverseSearch(term,page,limit,q.signal);sources.push({provider:'Openverse',state:found.rows.length?'ok':'empty'});}
        catch(error){q.signal?.throwIfAborted();sources.push(photoDiagnostics.failure('Openverse',error));throw photoDiagnostics.aggregate(sources);}
      }
      return {
        category: category,
        page: page,
        hasMore: found.hasMore,
        ...(q.diagnostics?{photoSources:sources}:{}),
        items: found.rows.map(/** Compute public item. */ function (row) { return publicItem(category, row); }),
      };
    }
    const photoPageNo = q.shuffle ? (1 + Math.floor(Math.random() * PHOTO_SHUFFLE_PAGES)) : page;
    const photos = await photoPage(photoPageNo, limit);
    return {
      category: category,
      page: photoPageNo,
      hasMore: photos.length >= limit,
      items: photos.map(/** Compute public item. */ function (row) { return publicItem(category, row); }),
    };
  }

  if (category === 'avatars') {
    const faces = term ? avatarSearchRows(term) : avatarRows(limit, q.shuffle ? 's' : ('p' + page));
    return {
      category: category,
      page: page,
      hasMore: !term,
      items: faces.map(/** Compute public item. */ function (row) { return publicItem(category, row); }),
    };
  }

  let rows = await rowsFor(category);
  if (!rows) {
    const err = new Error('Unknown library shelf');
    err.status = 400;
    throw err;
  }
  if (term) {
    rows = rows.filter(/** Check string.to lower case.index of against 0 or check string.index of against 0. */ function (row) {
      return String(row.name || '').toLowerCase().indexOf(term) >= 0 || String(row.id).indexOf(term) >= 0;
    });
  }
  if (q.shuffle) rows = shuffle(rows);
  const start = (page - 1) * limit;
  return {
    category: category,
    page: page,
    hasMore: start + limit < rows.length,
    items: rows.slice(start, start + limit).map(/** Compute public item. */ function (row) { return publicItem(category, row); }),
  };
}

/** Compute remote url. */
function remoteUrl(category, id) {
  const safe = assertId(id);
  if (category === 'photos') {
    if(/^pxp-\d{1,12}$/.test(safe))return null;
    if (isOpenverseId(safe)) return null;
    return 'https://picsum.photos/id/' + safe + '/1200/800';
  }
  if (category === 'logos') return 'https://cdn.simpleicons.org/' + safe;
  if (category === 'icons') return 'https://cdn.jsdelivr.net/npm/lucide-static@0.544.0/icons/' + safe + '.svg';
  if (category === 'avatars') return 'https://api.dicebear.com/9.x/notionists/svg?seed=' + encodeURIComponent(safe);
  if (category === 'flags') {
    if (!/^[a-z]{2}$/.test(safe)) {
      const err = new Error('Unknown library item');
      err.status = 404;
      throw err;
    }
    return 'https://flagcdn.com/w640/' + safe + '.png';
  }
  if (category === 'emoji') return 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/svg/' + safe + '.svg';
  return null;
}

/** Compute generated svg. Returns the value selected by the condition. */
function generatedSvg(category, id) {
  const rows = generatedRows(category);
  if (!rows) return null;
  const safe = assertId(id);
  const row = rows.find(/** Match item.id to safe. */ function (item) { return item.id === safe; });
  return row ? row.svg : null;
}

/** Check whether private address. */
function isPrivateAddress(address) {
  const host = String(address || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!host || blockedImageHost(host)) return true;
  if (host === '::1' || host === '::' || host === '0.0.0.0') return true;
  if (host.indexOf(':') >= 0) {
    if (host.indexOf('fe80:') === 0 || host.indexOf('fc') === 0 || host.indexOf('fd') === 0) return true;
    if (host.indexOf('::ffff:') === 0) return isPrivateAddress(host.slice('::ffff:'.length));
  }
  return false;
}

/** Check public host. */
async function assertPublicHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/\.+$/, '');
  if (!host || isPrivateAddress(host)) {
    const err = new Error('Library host is not allowed');
    err.status = 502;
    throw err;
  }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.indexOf(':') >= 0) return;
  let records = [];
  try {
    records = await dns.promises.lookup(host, { all: true, verbatim: true });
  } catch (_) {
    const err = new Error('Library host is not allowed');
    err.status = 502;
    throw err;
  }
  if (!records.length || records.some(/** Check whether private address. */ function (row) { return isPrivateAddress(row.address); })) {
    const err = new Error('Library host is not allowed');
    err.status = 502;
    throw err;
  }
}

/** Fetch public image. Returns res. Performs a network request. */
async function fetchPublicImage(url) {
  let current = url;
  for (let hop = 0; hop < 4; hop++) {
    const parsed = new URL(current);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      const err = new Error('Library host is not allowed');
      err.status = 502;
      throw err;
    }
    await assertPublicHost(parsed.hostname);
    const ctrl = new AbortController();
    const timer = setTimeout(/** Defer ctrl.abort until this scheduled callback. */ function () { ctrl.abort(); }, 8000);
    let res;
    try {
      res = await fetch(current, {
        redirect: 'manual',
        signal: ctrl.signal,
        headers: { 'User-Agent': 'MoreLibrary/1.0', Accept: 'image/*,*/*' },
      });
    } finally {
      clearTimeout(timer);
    }
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location');
      if (!loc) {
        const err = new Error('Library file could not be fetched');
        err.status = 502;
        throw err;
      }
      current = new URL(loc, current).href;
      continue;
    }
    return res;
  }
  const err = new Error('Library file could not be fetched');
  err.status = 502;
  throw err;
}

/** Fetch allowed. Returns res. Performs a network request. */
async function fetchAllowed(url, timeoutMs) {
  let current = url;
  for (let hop = 0; hop < 4; hop++) {
    const host = new URL(current).hostname;
    if (!ALLOWED_HOSTS.has(host)) {
      const err = new Error('Library host is not allowed');
      err.status = 502;
      throw err;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(/** Defer ctrl.abort until this scheduled callback. */ function () { ctrl.abort(); }, timeoutMs || 8000);
    let res;
    try {
      res = await fetch(current, {
        redirect: 'manual',
        signal: ctrl.signal,
        headers: { 'User-Agent': 'MoreLibrary/1.0' },
      });
    } finally {
      clearTimeout(timer);
    }
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location');
      if (!loc) {
        const err = new Error('Library file could not be fetched');
        err.status = 502;
        throw err;
      }
      current = new URL(loc, current).href;
      continue;
    }
    return res;
  }
  const err = new Error('Library file could not be fetched');
  err.status = 502;
  throw err;
}

/** Load video. Returns an object containing mime, body. */
async function loadVideo(id, opts) {
  if (!/^pb-\d{1,12}$/.test(id)) {
    const err = new Error('Unknown library item');
    err.status = 404;
    throw err;
  }
  const urls = await videoUrls(id);
  const poster = !!(opts && opts.poster);
  const target = poster ? urls.posterUrl : urls.videoUrl;
  if (!target) {
    const err = new Error('Unknown library item');
    err.status = 404;
    throw err;
  }
  const res = await fetchAllowed(target, poster ? 8000 : 25000);
  if (!res.ok) {
    const err = new Error('Library file was not found');
    err.status = res.status === 404 ? 404 : 502;
    throw err;
  }
  const cap = poster ? 4 * 1024 * 1024 : VIDEO_BYTES;
  const announced = Number(res.headers.get('content-length') || 0);
  if (announced > cap) {
    const err = new Error('Library file is too large');
    err.status = 413;
    throw err;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > cap) {
    const err = new Error('Library file is too large');
    err.status = 413;
    throw err;
  }
  const mime = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (poster) {
    if (mime.indexOf('image/') !== 0) {
      const err = new Error('Library file is not an image');
      err.status = 502;
      throw err;
    }
    return { mime: mime, body: buf };
  }
  if (mime.indexOf('video/') !== 0 && mime !== 'application/octet-stream') {
    const err = new Error('Library file is not a video');
    err.status = 502;
    throw err;
  }
  return { mime: 'video/mp4', body: buf };
}

/** Load category and id and opts. Returns an object containing mime, body. */
async function load(category, id, opts) {
  if (!categoryById(category)) {
    const err = new Error('Unknown library shelf');
    err.status = 404;
    throw err;
  }
  if (category === 'videos') return loadVideo(assertId(id), opts);
  const svg = generatedSvg(category, id);
  if (svg) return { mime: 'image/svg+xml', body: Buffer.from(svg, 'utf8') };

  const safeId = assertId(id);
  const searched = category === 'photos' && isOpenverseId(safeId);
  const url = category==='photos' && /^pxp-\d{1,12}$/.test(safeId) ? await pixabayPhotoUrl(safeId) : searched ? await openverseImageUrl(safeId) : remoteUrl(category, id);
  if (!url) {
    const err = new Error('Unknown library item');
    err.status = 404;
    throw err;
  }
  const start = new URL(url);
  if (searched) {
    if (start.protocol !== 'https:' || isPrivateAddress(start.hostname)) {
      const err = new Error('Library host is not allowed');
      err.status = 400;
      throw err;
    }
  } else if (!ALLOWED_HOSTS.has(start.hostname)) {
    const err = new Error('Library host is not allowed');
    err.status = 400;
    throw err;
  }

  let res;
  try {
    res = searched ? await fetchPublicImage(url) : await fetchAllowed(url);
  } catch (err) {
    if (searched) {
      try {
        res = await fetchAllowed('https://api.openverse.org/v1/images/' + openverseUuid(safeId) + '/thumb/');
      } catch (thumbErr) {
        if (thumbErr.status) throw thumbErr;
        const wrapped = new Error('Library file could not be fetched');
        wrapped.status = 502;
        throw wrapped;
      }
    } else if (err.status) throw err;
    else {
      const wrapped = new Error('Library file could not be fetched');
      wrapped.status = 502;
      throw wrapped;
    }
  }
  if (!res.ok) {
    const err = new Error('Library file was not found');
    err.status = res.status === 404 ? 404 : 502;
    throw err;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > 4 * 1024 * 1024) {
    const err = new Error('Library file is too large');
    err.status = 413;
    throw err;
  }
  const mime = (res.headers.get('content-type') || 'application/octet-stream').split(';')[0].trim();
  if (mime.indexOf('image/') !== 0 && mime !== 'application/octet-stream') {
    const err = new Error('Library file is not an image');
    err.status = 502;
    throw err;
  }
  return { mime: mime === 'application/octet-stream' ? 'image/svg+xml' : mime, body: buf };
}

module.exports = {
  CATEGORIES: CATEGORIES,
  ALLOWED_HOSTS: ALLOWED_HOSTS,
  items: items,
  load: load,
  remoteUrl: remoteUrl,
  generatedSvg: generatedSvg,
  mapPixabayVideo: mapPixabayVideo,
  videoItemFromHit: videoItemFromHit,
};
