/* General design formats and editable starter layouts, shared with the server. */
(/** Initialize the studio catalog module in its private scope. */ function (global) {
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
  const Campaign = global.StudioCampaign || (typeof require === 'function' ? require('./studio-campaign') : null);
  const TEMPLATES = [
    { id: 'blank', label: 'Blank canvas', desc: 'Your idea, your layout.', format: 'square', category: 'Blank', color: '#ece9e3' },
    { id: 'product-campaign', label: 'Everyday essentials', desc: 'A layered product campaign with coordinated formats.', format: 'square', category: 'Campaigns', color: '#f0e7d8' },
    { id: 'event-campaign', label: 'After-hours campaign', desc: 'A complete event identity with editable artwork.', format: 'square', category: 'Campaigns', color: '#24254c' },
    { id: 'service-campaign', label: 'Time for yourself', desc: 'A calm, coordinated services campaign.', format: 'square', category: 'Campaigns', color: '#e9efe9' },
    { id: 'promotion', label: 'Make an announcement', desc: 'A bold offer, launch, or update.', format: 'square', category: 'Social', color: '#d9f362' },
    { id: 'event', label: 'Bring people together', desc: 'An editable event flyer.', format: 'flyer', category: 'Flyers', color: '#d9c8f5' },
    { id: 'menu', label: 'Put it on the menu', desc: 'Clear sections and easy-to-update items.', format: 'a4', category: 'Menus', color: '#f5e8d6' },
    { id: 'price-list', label: 'Show what you offer', desc: 'Services and prices, clearly presented.', format: 'a4', category: 'Price lists', color: '#dcebe4' },
    { id: 'story', label: 'Tell a quick story', desc: 'A full-height social story.', format: 'story', category: 'Social', color: '#f3ab8b' },
    { id: 'poster', label: 'Make a statement', desc: 'Large type for a big idea.', format: 'poster', category: 'Posters', color: '#bfcce9' },
    { id: 'sale', label: 'The big offer', desc: 'A high-impact retail campaign with a sale badge.', format: 'square', category: 'Retail', color: '#f15d3b' },
    { id: 'opening', label: 'Open for something good', desc: 'A launch announcement with an editable invitation.', format: 'square', category: 'Events', color: '#075446' },
    { id: 'jazz', label: 'After hours', desc: 'A refined event poster with contrasting type.', format: 'poster', category: 'Events', color: '#24204b' },
    { id: 'minimal-brand', label: 'Less noise. More you.', desc: 'A clean brand introduction with room to breathe.', format: 'square', category: 'Brand', color: '#f4f1e9' },
    { id: 'launch-story', label: 'Something is coming', desc: 'A bold story-format countdown or product launch.', format: 'story', category: 'Retail', color: '#f7c650' },
    { id: 'carousel', label: 'Share what you know', desc: 'Three matching, editable carousel cards.', format: 'square', category: 'Brand', color: '#e4d4f4' },
    { id: 'menu-rows', label: 'Fresh from the kitchen', desc: 'A polished menu with editable, aligned prices.', format: 'a4', category: 'Menus', color: '#f7efe2' },
    { id: 'service-list', label: 'Your services, clearly', desc: 'An elegant price list with structured service rows.', format: 'a4', category: 'Price lists', color: '#eef2ec' },
  ];
  /** Create id and format. Returns an object containing product, version, format, designType, onboardingComplete, pages. */
  function create(id, format) {
    if (Campaign && ['product-campaign','event-campaign','service-campaign'].includes(id)) return Campaign.createFamily(id, format || 'square');
    const template = TEMPLATES.find(/** Match t.id to id. */ t => t.id === id) || TEMPLATES[0];
    const formatId = FORMATS[format] ? format : template.format;
    const size = FORMATS[formatId];
    let sequence = 0;
    const page = { id: 'page-' + Date.now().toString(36), name: 'Design 1', width: size.width, height: size.height, margin: Math.round(size.width * .08), background: id === 'blank' ? '#ffffff' : template.color, blocks: [] };
    const scale = size.width / 1080;
    /** Compute text. */
    function text(value, x, y, w, h, fontSize, extra) {
      page.blocks.push(Object.assign({ id: 'block-' + (++sequence), type: 'headline', text: value, x: x * scale, y: y * scale, width: w * scale, height: h * scale, fontSize: fontSize * scale, fontFamily: 'Arial, sans-serif', fontWeight: 700, lineHeight: 1.08, color: '#20211e', opacity: 1, zIndex: sequence, rotation: 0, parentId: null, locked: false }, extra));
    }
    const bottom = size.height / scale;
    /** Compute shape. */
    function shape(kind, x, y, w, h, fill) {
      page.blocks.push({ id: 'block-' + (++sequence), type: 'shape', shapeKind: kind, x: x * scale, y: y * scale, width: w * scale, height: h * scale, fill, stroke: 'transparent', strokeWidth: 0, zIndex: sequence });
    }
    let extraPages = [];
    if (id === 'sale') {
      shape('ellipse', 580, -220, 750, 750, '#f9ca55');
      text('YOUR BRAND / SEASONAL EDIT', 74, 70, 850, 50, 25, { letterSpacing: 3 });
      text('MORE\nFOR LESS.', 70, 290, 950, 360, 145);
      shape('star', 770, 650, 220, 220, '#20211e');
      text('−40%', 788, 733, 180, 70, 48, { color: '#f9ca55', align: 'center' });
      text('A good reason to treat yourself.', 74, 760, 680, 80, 33, { fontWeight: 400 });
      shape('rect', 74, 920, 420, 80, '#20211e');
      text('SHOP THE COLLECTION', 100, 944, 380, 50, 24, { color: '#ffffff' });
    } else if (id === 'opening') {
      shape('ellipse', 190, 170, 700, 700, '#137b65');
      text('YOU ARE INVITED', 80, 70, 920, 55, 25, { color: '#e2c768', align: 'center', letterSpacing: 6 });
      text('Hello,\nneighbour.', 80, 350, 920, 250, 112, { fontFamily: 'Georgia, serif', color: '#fff8e9', align: 'center' });
      text('WE ARE OPEN', 120, 660, 840, 80, 36, { color: '#e2c768', align: 'center', letterSpacing: 7 });
      text('Saturday · 10am–4pm\nYour address goes here', 90, 910, 900, 105, 28, { color: '#fff8e9', align: 'center', fontWeight: 400, lineHeight: 1.5 });
    } else if (id === 'jazz') {
      text('LIVE AT THE STUDIO', 80, 100, 920, 70, 25, { color: '#e9c768', letterSpacing: 7, align: 'center' });
      text('After\nhours.', 70, 390, 940, 380, 158, { fontFamily: 'Georgia, serif', fontStyle: 'italic', color: '#fff6e2', align: 'center' });
      shape('rect', 420, 900, 240, 5, '#e9c768');
      text('FRIDAY / 8PM', 100, bottom - 400, 880, 100, 52, { color: '#ffffff', align: 'center' });
      text('Good music. Great company.\nTickets and details at yourwebsite.com', 100, bottom - 250, 880, 120, 28, { color: '#e9c768', align: 'center', fontWeight: 400, lineHeight: 1.5 });
    } else if (id === 'minimal-brand') {
      text('A NOTE FROM YOUR BRAND', 80, 80, 900, 60, 24, { letterSpacing: 4 });
      text('Less noise.\nMore you.', 80, 330, 920, 300, 130, { fontWeight: 700 });
      text('Considered essentials.\nMade for everyday life.', 80, 740, 800, 100, 31, { fontWeight: 400, lineHeight: 1.5 });
      shape('rect', 0, 960, 1080, 120, '#20211e');
      text('YOURBRAND.COM', 80, 1005, 900, 50, 24, { color: '#fff', letterSpacing: 3 });
    } else if (id === 'launch-story') {
      shape('ellipse', 500, 700, 900, 900, '#f48258');
      text('YOUR BRAND', 80, 100, 900, 55, 28, { letterSpacing: 5 });
      text('Worth\nthe wait.', 75, 470, 940, 450, 175);
      text('NEW THINGS.\nSAME GOOD FEELING.', 80, 1180, 900, 160, 52);
      text('Arriving soon. Be the first to know.', 80, bottom - 300, 920, 80, 32, { fontWeight: 400 });
      text('SIGN UP AT YOURBRAND.COM', 80, bottom - 150, 920, 60, 27);
    } else if (id === 'carousel') {
      text('A LITTLE KNOW-HOW', 80, 80, 900, 60, 26, { letterSpacing: 4 });
      text('Small ideas.\nBig difference.', 80, 300, 920, 340, 122);
      text('Three things worth sharing.\nSwipe to get started →', 80, 780, 920, 150, 34, { fontWeight: 400, lineHeight: 1.5 });
      extraPages = [1, 2].map(/** Reuse copy. */ index => { const copy = JSON.parse(JSON.stringify(page)); copy.id += '-' + index; copy.name = 'Card ' + (index + 1); copy.background = index === 1 ? '#e8f0c8' : '#f4d5bc'; copy.blocks.forEach(/** Update block.id, block.text from copy.blocks. */ (block, i) => { block.id += '-card-' + index; if (i === 0) block.text = '0' + index + ' / YOUR IDEA'; if (i === 1) block.text = index === 1 ? 'Start with\nsomething simple.' : 'Make it\nyour own.'; if (i === 2) block.text = 'Add a practical tip your audience can use.\nKeep it clear. Keep it useful.'; }); return copy; });
    } else if (id === 'menu-rows' || id === 'service-list') {
      text('YOUR BRAND', 80, 80, 920, 60, 25, { letterSpacing: 5 });
      text(id === 'menu-rows' ? 'Fresh &\nfamiliar.' : 'Good things,\nwell done.', 80, 230, 920, 250, 110, { fontFamily: 'Georgia, serif' });
      const rows = id === 'menu-rows' ? [['The seasonal favourite', 'Fresh ingredients, made with care', '120'], ['The house special', 'Our signature combination', '180'], ['Something light', 'A bright, simple option', '90'], ['A sweet finish', 'Save a little room', '75']] : [['Essential', 'A thoughtful introduction', '250'], ['Signature', 'Our most requested service', '450'], ['Complete', 'The full experience', '750'], ['Something extra', 'Make it even more yours', '150']];
      page.blocks.push({ id: 'block-' + (++sequence), type: 'table', menuTable: true, tableData: rows, x: 80 * scale, y: 650 * scale, width: 920 * scale, height: 600 * scale, menuRowHeight: 150 * scale, fontSize: 34 * scale, fontFamily: 'Arial, sans-serif', color: '#20211e', zIndex: sequence });
      text('CONTACT · ADDRESS · YOUR WEBSITE', 80, bottom - 130, 920, 60, 24);
    } else if (id === 'promotion') {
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
    return { product: 'studio', version: 1, format: formatId, designType: template.category, onboardingComplete: true, pages: [page].concat(extraPages), masters: [], textStyles: [], brand: {} };
  }
  const api = { FORMATS, TEMPLATES, create };
  global.StudioCatalog = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
