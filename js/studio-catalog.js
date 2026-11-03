/* General design formats and editable starter layouts, shared with the server. */
(function (global) {
  'use strict';
  const FORMATS = {
    square: { label: 'Social post', width: 1080, height: 1080 },
    portrait: { label: 'Portrait post', width: 1080, height: 1350 },
    story: { label: 'Story', width: 1080, height: 1920 },
    flyer: { label: 'Flyer · A5', width: 559, height: 794 },
    a4: { label: 'Menu / price list · A4', width: 794, height: 1123 },
    poster: { label: 'Poster · A3', width: 1123, height: 1587 },
    banner: { label: 'Landscape banner', width: 1920, height: 1080 },
  };
  const TEMPLATES = [
    { id: 'blank', label: 'Blank canvas', desc: 'Your idea, your layout.', format: 'square', category: 'Blank', color: '#ece9e3' },
    { id: 'promotion', label: 'Make an announcement', desc: 'A bold offer, launch, or update.', format: 'square', category: 'Social', color: '#d9f362' },
    { id: 'event', label: 'Bring people together', desc: 'An editable event flyer.', format: 'flyer', category: 'Flyers', color: '#d9c8f5' },
    { id: 'menu', label: 'Put it on the menu', desc: 'Clear sections and easy-to-update items.', format: 'a4', category: 'Menus', color: '#f5e8d6' },
    { id: 'price-list', label: 'Show what you offer', desc: 'Services and prices, clearly presented.', format: 'a4', category: 'Price lists', color: '#dcebe4' },
    { id: 'story', label: 'Tell a quick story', desc: 'A full-height social story.', format: 'story', category: 'Social', color: '#f3ab8b' },
    { id: 'poster', label: 'Make a statement', desc: 'Large type for a big idea.', format: 'poster', category: 'Posters', color: '#bfcce9' },
  ];
  function create(id, format) {
    const template = TEMPLATES.find(t => t.id === id) || TEMPLATES[0];
    const formatId = FORMATS[format] ? format : template.format;
    const size = FORMATS[formatId];
    let sequence = 0;
    const page = { id: 'page-' + Date.now().toString(36), name: 'Design 1', width: size.width, height: size.height, margin: Math.round(size.width * .08), background: id === 'blank' ? '#ffffff' : template.color, blocks: [] };
    const scale = size.width / 1080;
    function text(value, x, y, w, h, fontSize, extra) {
      page.blocks.push(Object.assign({ id: 'block-' + (++sequence), type: 'headline', text: value, x: x * scale, y: y * scale, width: w * scale, height: h * scale, fontSize: fontSize * scale, fontFamily: 'Arial, sans-serif', fontWeight: 700, lineHeight: 1.08, color: '#20211e', opacity: 1, zIndex: sequence, rotation: 0, parentId: null, locked: false }, extra));
    }
    const bottom = size.height / scale;
    if (id === 'promotion') {
      text('YOUR BRAND', 80, 80, 800, 50, 28, { letterSpacing: 4 });
      text('Something\nworth sharing.', 80, 260, 920, 320, 110);
      text('Your offer, announcement, or next big idea goes here.', 80, 650, 850, 120, 36, { fontWeight: 400 });
      text('FIND OUT MORE  →', 80, bottom - 130, 850, 60, 28);
    } else if (id === 'event' || id === 'poster') {
      text('SAVE THE DATE', 80, 100, 800, 60, 30, { letterSpacing: 5 });
      text(id === 'event' ? 'GOOD\nTIMES\nAHEAD.' : 'YOUR\nNEXT\nBIG IDEA.', 80, 300, 940, 700, 170);
      text('Date · Time · Location', 80, bottom - 300, 900, 70, 38);
      text('Add your details and make it yours.', 80, bottom - 190, 900, 90, 30, { fontWeight: 400 });
    } else if (id === 'menu' || id === 'price-list') {
      text('YOUR BRAND', 80, 80, 800, 50, 26, { letterSpacing: 4 });
      text(id === 'menu' ? 'The menu.' : 'Made for you.', 80, 210, 900, 170, 110);
      text(id === 'menu' ? 'FRESH FAVOURITES' : 'OUR SERVICES', 80, 480, 800, 60, 26, { letterSpacing: 4 });
      for (let i = 0; i < 4; i++) {
        text(id === 'menu' ? ['Seasonal favourite', 'The house special', 'Something light', 'A sweet finish'][i] : ['Essential service', 'Signature experience', 'Something extra', 'The full package'][i], 80, 600 + i * 170, 700, 60, 38);
        text(['120', '180', '90', '75'][i], 850, 600 + i * 170, 150, 60, 38, { align: 'right' });
        text('A short description goes here.', 80, 670 + i * 170, 800, 50, 25, { fontWeight: 400 });
      }
      text('CONTACT · ADDRESS · WEBSITE', 80, bottom - 130, 920, 60, 24);
    } else if (id === 'story') {
      text('YOUR BRAND', 80, 100, 900, 60, 30, { letterSpacing: 5 });
      text('Stop.\nLook.\nDiscover.', 80, 500, 940, 650, 160);
      text('A little more about what you have to share.', 80, bottom - 470, 900, 160, 44, { fontWeight: 400 });
      text('EXPLORE MORE  ↑', 80, bottom - 170, 900, 70, 32);
    }
    return { product: 'studio', version: 1, format: formatId, designType: template.category, onboardingComplete: true, pages: [page], masters: [], textStyles: [], brand: {} };
  }
  const api = { FORMATS, TEMPLATES, create };
  global.StudioCatalog = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
