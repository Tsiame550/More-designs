/* studio-data.js — Magazine document model, templates, presets */
(/** Initialize the studio data module in its private scope. */ function (global) {
  'use strict';

  const FORMATS = {
    letter:  { label: 'US Letter', width: 816, height: 1056 },
    a4:      { label: 'A4', width: 794, height: 1123 },
    a3:      { label: 'A3', width: 1123, height: 1587 },
    tabloid: { label: 'Tabloid spread', width: 1056, height: 816 },
    news:    { label: 'Newspaper tabloid', width: 768, height: 992 },
    custom:  { label: 'Custom', width: 816, height: 1056 },
  };

  const PAGE_PRESETS = [
    { id: null,      label: 'Blank' },
    { id: 'cover',   label: 'Cover' },
    { id: 'article', label: 'Article' },
    { id: 'photo',   label: 'Photo spread' },
    { id: 'toc',     label: 'Contents' },
    { id: 'interview', label: 'Interview Q&A' },
    { id: 'gallery', label: 'Photo grid' },
    { id: 'quote',   label: 'Quote spread' },
    { id: 'ad',      label: 'Full-page ad' },
    { id: 'profile', label: 'Profile / bio' },
    { id: 'newspaper-front', label: 'Newspaper front' },
    { id: 'classifieds', label: 'Classifieds' },
    { id: 'sports',  label: 'Sports page' },
    { id: 'opinion', label: 'Opinion / editorial' },
    { id: 'breaking', label: 'Breaking news' },
    { id: 'cover-aura', label: 'Title behind portrait' },
    { id: 'cover-wordmark', label: 'Wordmark behind the face' },
  ];

  const DEFAULT_TEXT_STYLES = [
    { id: 'ts-headline', name: 'Headline', fontSize: 42, fontFamily: 'Fraunces, Georgia, serif', fontWeight: 300, lineHeight: 1.15, color: '#111827', align: 'left' },
    { id: 'ts-subhead', name: 'Subhead', fontSize: 18, fontFamily: 'Geist, system-ui, sans-serif', fontWeight: 400, lineHeight: 1.35, color: '#6B7280', align: 'left' },
    { id: 'ts-body', name: 'Body', fontSize: 15, fontFamily: 'Geist, system-ui, sans-serif', fontWeight: 400, lineHeight: 1.55, color: '#374151', align: 'left' },
    { id: 'ts-caption', name: 'Caption', fontSize: 11, fontFamily: 'Geist, system-ui, sans-serif', fontWeight: 400, lineHeight: 1.4, color: '#6B7280', align: 'left' },
    { id: 'ts-kicker', name: 'Kicker', fontSize: 11, fontFamily: 'Geist, system-ui, sans-serif', fontWeight: 600, lineHeight: 1.2, color: '#000000', letterSpacing: 2, uppercase: true, align: 'left' },
    { id: 'ts-cover-rail', name: 'Cover rail', fontSize: 12, fontFamily: 'Geist, system-ui, sans-serif', fontWeight: 600, lineHeight: 1.3, color: '#ffffff', letterSpacing: 1.6, uppercase: false, openTypeFeatures: 'smcp', align: 'left' },
    { id: 'ts-cover-quote', name: 'Cover quote', fontSize: 26, fontFamily: 'Geist, system-ui, sans-serif', fontWeight: 600, lineHeight: 1.05, color: '#ffffff', letterSpacing: 1.2, uppercase: true, align: 'center' },
    { id: 'ts-cover-date', name: 'Cover date', fontSize: 12, fontFamily: 'Geist, system-ui, sans-serif', fontWeight: 500, lineHeight: 1.2, color: '#ffffff', letterSpacing: 0.8, uppercase: true, align: 'right' },
    { id: 'ts-cover-price', name: 'Cover price', fontSize: 11, fontFamily: 'Geist, system-ui, sans-serif', fontWeight: 600, lineHeight: 1.2, color: '#ffffff', letterSpacing: 1.2, uppercase: false, align: 'right' },
    { id: 'ts-cover-deck', name: 'Cover deck', fontSize: 13, fontFamily: 'Geist, system-ui, sans-serif', fontWeight: 400, lineHeight: 1.4, color: '#ffffff', letterSpacing: 0.2, uppercase: false, align: 'left', textScrim: 'dark' },
  ];

  const DEFAULT_MASTERS = [
    { id: 'master-folio', name: 'Folio footer', blocks: [
      { type: 'folio', x: 56, y: 1010, width: 704, height: 24, text: 'Publication · Page 01', align: 'center', color: '#9CA3AF', zIndex: 50 },
    ]},
  ];

  const THEMES = [
    { id: 'classic', label: 'Classic editorial', pageBg: '#ffffff', headline: '#111827', body: '#374151', accent: '#000000' },
    { id: 'noir',    label: 'Noir', pageBg: '#0f0f0f', headline: '#f9fafb', body: '#d1d5db', accent: '#a78bfa' },
    { id: 'warm',    label: 'Warm print', pageBg: '#faf7f2', headline: '#292524', body: '#57534e', accent: '#b45309' },
    { id: 'ocean',   label: 'Ocean', pageBg: '#f0f9ff', headline: '#0c4a6e', body: '#0369a1', accent: '#0284c7' },
    { id: 'neon',    label: 'Neon zine', pageBg: '#1a1a2e', headline: '#f472b6', body: '#e9d5ff', accent: '#22d3ee' },
  ];

  /** Compute uid. */
  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  /** Block type and props. Returns a merged object. */
  function block(type, props) {
    return Object.assign({
      id: uid('blk'),
      type,
      x: 48,
      y: 48,
      width: type === 'body' ? 320 : type === 'headline' ? 400 : type === 'image' ? 280 : type === 'table' ? 300 : type === 'chart' ? 280 : type === 'shape' ? 200 : type === 'group' ? 120 : type === 'barcode' ? 156 : 240,
      height: type === 'body' ? 120 : type === 'headline' ? 80 : type === 'image' ? 240 : type === 'table' ? 104 : type === 'chart' ? 160 : type === 'shape' ? 120 : type === 'group' ? 80 : type === 'divider' ? 4 : type === 'barcode' ? 72 : 40,
      text: type === 'headline' ? 'Headline' : type === 'subhead' ? 'Subheading' : type === 'body' ? 'Start writing your story…' : type === 'caption' ? 'Caption text' : type === 'pagenum' ? '01' : type === 'masthead' ? 'THE DAILY HERALD' : type === 'byline' ? 'By Author Name' : type === 'dateline' ? 'CITY — Date' : type === 'deck' ? 'Standfirst summary line…' : type === 'kicker' ? 'SECTION' : type === 'credit' ? 'Photo: Name' : type === 'folio' ? 'Publication · Page 01' : '',
      fontSize: type === 'headline' ? 48 : type === 'masthead' ? 40 : type === 'subhead' ? 22 : type === 'caption' ? 11 : type === 'pagenum' ? 12 : type === 'kicker' ? 11 : type === 'credit' ? 10 : type === 'folio' ? 10 : type === 'deck' ? 18 : type === 'byline' ? 13 : type === 'dateline' ? 12 : 15,
      fontFamily: type === 'headline' || type === 'pullquote' || type === 'masthead' ? 'Fraunces, Georgia, serif' : 'Geist, system-ui, sans-serif',
      fontWeight: type === 'headline' ? 300 : type === 'masthead' ? 700 : type === 'dateline' ? 600 : type === 'kicker' ? 600 : 400,
      fontStyle: 'normal',
      letterSpacing: 0,
      color: '#111827',
      align: 'left',
      lineHeight: type === 'body' ? 1.55 : 1.2,
      fill: type === 'image' ? '#E5E7EB' : type === 'shape' ? '#E5E7EB' : type === 'divider' ? '#D1D5DB' : type === 'sidebar' ? '#F9FAFB' : type === 'barcode' ? '#ffffff' : 'transparent',
      barcodeValue: '977123456789',
      barcodeFormat: 'ean13',
      textScrim: '',
      src: '',
      objectFit: 'cover',
      brightness: 100,
      contrast: 100,
      saturation: 100,
      blur: 0,
      imageFilter: '',
      imageMask: '',
      shadowX: 0,
      shadowY: 0,
      shadowBlur: 0,
      shadowColor: 'rgba(0,0,0,0.35)',
      smartFill: false,
      crop: null,
      layerName: '',
      layerHidden: false,
      blendMode: 'normal',
      layerLabel: '',
      parentId: null,
      layerCollapsed: false,
      layerVersions: [],
      autoLayout: '',
      anchorH: '',
      anchorV: '',
      constraintH: 'fixed',
      constraintV: 'fixed',
      componentId: null,
      autoPaginate: true,
      hasOverflow: false,
      opacity: 1,
      rotation: 0,
      zIndex: 1,
      locked: false,
      borderRadius: type === 'shape' ? 8 : 0,
      dropcap: false,
      uppercase: type === 'masthead' || type === 'kicker' || type === 'dateline',
      kerning: 0,
      columnCount: 1,
      paragraphSpacing: 0,
      hyphenate: false,
      textVertical: false,
      textOnPath: null,
      textWrap: false,
      wrapMargin: 12,
      openTypeFeatures: '',
      fontKerning: 'auto',
      spellCheck: true,
      textStrokeWidth: 0,
      textStrokeColor: '#ffffff',
      textShadowBlur: 0,
      textShadowX: 0,
      textShadowY: 0,
      textShadowColor: '#ffffff',
      fontStretch: 'normal',
      textNoWrap: false,
      textStyleId: null,
      threadId: null,
      threadNext: null,
      tocMarker: false,
      shapeKind: type === 'shape' ? 'rect' : null,
      stroke: 'transparent',
      strokeWidth: 0,
      sides: 6,
      starPoints: 5,
      pathData: null,
      tableData: type === 'table' ? [['Header A', 'Header B', 'Header C'], ['Row 1', '—', '—'], ['Row 2', '—', '—']] : null,
      tableHeader: type === 'table' ? true : null,
      chartType: type === 'chart' ? 'bar' : null,
      chartLabels: type === 'chart' ? ['Q1', 'Q2', 'Q3'] : null,
      chartValues: type === 'chart' ? [40, 64, 88] : null,
      chartTitle: type === 'chart' ? 'Chart' : null,
      chartColor: type === 'chart' ? '#000000' : null,
    }, props || {});
  }

  /** Compute page. Returns p. */
  function page(name, preset, fmt) {
    const f = FORMATS[fmt || 'letter'] || (global.StudioCatalog && StudioCatalog.FORMATS[fmt]) || FORMATS.letter;
    const p = {
      id: uid('page'),
      name: name || 'Page',
      width: f.width,
      height: f.height,
      background: '#ffffff',
      margin: 56,
      blocks: [],
      approvalStatus: 'draft',
      editLocked: false,
    };

    if (preset === 'cover') {
      p.background = '#0f172a';
      p.blocks = [
        block('image', { x: 64, y: 72, width: f.width - 128, height: 360, fill: '#1e293b', zIndex: 1, templateSlot: 'cover-hero', borderRadius: 2 }),
        block('headline', { x: 64, y: 468, width: f.width - 128, height: 96, text: 'Cover Story', fontSize: 50, fontWeight: 300, color: '#f8fafc', align: 'left', lineHeight: 1.08, zIndex: 2, templateSlot: 'cover-title' }),
        block('subhead', { x: 64, y: 576, width: f.width - 200, height: 36, text: 'Spring 2026 · Issue 01', fontSize: 14, color: '#94a3b8', align: 'left', zIndex: 2, templateSlot: 'cover-dek' }),
        block('credit', { x: 64, y: 416, width: f.width - 128, height: 18, text: 'Photo: Name', fontSize: 9, color: '#64748b', align: 'right', zIndex: 2, templateSlot: 'cover-credit' }),
      ];
    } else if (preset === 'article') {
      p.blocks = [
        block('kicker', { x: 64, y: 64, width: 200, height: 18, text: 'FEATURE', zIndex: 2, templateSlot: 'article-kicker' }),
        block('headline', { x: 64, y: 88, width: f.width - 128, height: 88, text: 'Article title', fontSize: 40, lineHeight: 1.12, zIndex: 2, templateSlot: 'article-title' }),
        block('byline', { x: 64, y: 184, width: f.width - 128, height: 24, text: 'By Author Name', fontSize: 13, color: '#6B7280', zIndex: 2, templateSlot: 'article-byline' }),
        block('body', { x: 64, y: 228, width: (f.width - 156) / 2, height: f.height - 300, fontSize: 14, lineHeight: 1.6, zIndex: 1, templateSlot: 'article-col-1' }),
        block('body', { x: 64 + (f.width - 156) / 2 + 28, y: 228, width: (f.width - 156) / 2, height: f.height - 300, fontSize: 14, lineHeight: 1.6, text: 'Second column. Add pull quotes, sidebars, and images anywhere on the spread.', zIndex: 1, templateSlot: 'article-col-2' }),
      ];
    } else if (preset === 'photo') {
      p.background = '#09090b';
      p.blocks = [
        block('image', { x: 0, y: 0, width: f.width, height: f.height - 96, fill: '#27272a', zIndex: 1, templateSlot: 'photo-hero' }),
        block('caption', { x: 64, y: f.height - 72, width: f.width - 128, height: 32, text: 'Caption · Photographer', color: '#a1a1aa', align: 'left', fontSize: 11, zIndex: 2, templateSlot: 'photo-caption' }),
      ];
    } else if (preset === 'toc') {
      p.blocks = [
        block('headline', { x: 64, y: 64, width: f.width - 128, height: 56, text: 'Contents', fontSize: 34, fontWeight: 300, zIndex: 2, templateSlot: 'toc-title' }),
        block('body', { x: 64, y: 140, width: f.width - 128, height: f.height - 200, fontSize: 13, lineHeight: 1.8, tocMarker: true, text: '01  Cover ·························  3\n02  Feature ·······················  12\n03  Interview ·····················  24\n04  Gallery ·······················  36', zIndex: 1, templateSlot: 'toc-body' }),
      ];
    } else if (preset === 'interview') {
      p.blocks = [
        block('headline', { x: 64, y: 64, width: f.width - 128, height: 64, text: 'In conversation', fontSize: 34, fontWeight: 300, zIndex: 2, templateSlot: 'interview-title' }),
        block('pullquote', { x: 64, y: 148, width: f.width - 128, height: 88, text: '"The best stories find you when you stop chasing them."', fontSize: 24, color: '#000000', lineHeight: 1.35, zIndex: 2, templateSlot: 'interview-quote' }),
        block('body', { x: 64, y: 252, width: f.width - 128, height: 160, fontSize: 14, lineHeight: 1.6, text: 'Q: How did you get started?\n\nA: It began with a notebook and a borrowed camera.', zIndex: 1, templateSlot: 'interview-body-1' }),
        block('image', { x: 64, y: 432, width: 260, height: 300, fill: '#e5e7eb', zIndex: 1, templateSlot: 'interview-photo' }),
        block('body', { x: 348, y: 432, width: f.width - 412, height: 300, fontSize: 14, lineHeight: 1.6, text: 'Q: What inspires your work?\n\nA: Light, texture, and the spaces between words.', zIndex: 1, templateSlot: 'interview-body-2' }),
      ];
    } else if (preset === 'gallery') {
      const gap = 20;
      const cols = 2;
      const cellW = (f.width - 128 - gap) / cols;
      const cellH = 220;
      p.blocks = [
        block('headline', { x: 64, y: 56, width: f.width - 128, height: 44, text: 'Gallery', fontSize: 30, fontWeight: 300, zIndex: 2, templateSlot: 'gallery-title' }),
        block('image', { x: 64, y: 116, width: cellW, height: cellH, zIndex: 1, templateSlot: 'gallery-1' }),
        block('image', { x: 64 + cellW + gap, y: 116, width: cellW, height: cellH, zIndex: 1, templateSlot: 'gallery-2' }),
        block('image', { x: 64, y: 116 + cellH + gap, width: cellW, height: cellH, zIndex: 1, templateSlot: 'gallery-3' }),
        block('image', { x: 64 + cellW + gap, y: 116 + cellH + gap, width: cellW, height: cellH, zIndex: 1, templateSlot: 'gallery-4' }),
        block('caption', { x: 64, y: f.height - 72, width: f.width - 128, height: 28, text: 'Series caption', align: 'left', color: '#6B7280', fontSize: 11, zIndex: 2, templateSlot: 'gallery-caption' }),
      ];
    } else if (preset === 'quote') {
      p.background = '#faf7f2';
      p.blocks = [
        block('pullquote', { x: 80, y: 200, width: f.width - 160, height: 200, text: 'Design is the silent ambassador of your brand.', fontSize: 42, align: 'center', color: '#292524', zIndex: 2 }),
        block('subhead', { x: 80, y: 440, width: f.width - 160, height: 40, text: '— Paul Rand', align: 'center', color: '#78716c', zIndex: 2 }),
        block('shape', { x: f.width / 2 - 40, y: 120, width: 80, height: 4, fill: '#b45309', zIndex: 1 }),
      ];
    } else if (preset === 'ad') {
      p.background = '#111827';
      p.blocks = [
        block('headline', { x: 56, y: f.height / 2 - 80, width: f.width - 112, height: 100, text: 'Your brand here', fontSize: 52, color: '#ffffff', align: 'center', zIndex: 2 }),
        block('subhead', { x: 56, y: f.height / 2 + 40, width: f.width - 112, height: 48, text: 'Full-page advertisement layout', fontSize: 18, color: '#9ca3af', align: 'center', zIndex: 2 }),
        block('shape', { x: 56, y: 56, width: f.width - 112, height: f.height - 112, fill: 'transparent', borderRadius: 0, zIndex: 1 }),
      ];
    } else if (preset === 'profile') {
      p.blocks = [
        block('image', { x: 64, y: 64, width: 180, height: 240, fill: '#E5E7EB', zIndex: 1, templateSlot: 'profile-photo' }),
        block('headline', { x: 268, y: 64, width: f.width - 332, height: 64, text: 'Contributor name', fontSize: 32, fontWeight: 300, zIndex: 2, templateSlot: 'profile-name' }),
        block('subhead', { x: 268, y: 132, width: f.width - 332, height: 28, text: 'Role · Location', fontSize: 13, color: '#6B7280', zIndex: 2, templateSlot: 'profile-role' }),
        block('divider', { x: 64, y: 324, width: f.width - 128, height: 1, fill: '#E5E7EB', zIndex: 1 }),
        block('body', { x: 64, y: 348, width: f.width - 128, height: f.height - 408, fontSize: 14, lineHeight: 1.65, text: 'Bio paragraph. Tell readers who this person is and why their perspective matters.', zIndex: 1, templateSlot: 'profile-bio' }),
      ];
    } else if (preset === 'newspaper-front') {
      p.background = '#fafafa';
      p.blocks = [
        block('masthead', { x: 40, y: 32, width: f.width - 80, height: 56, text: 'THE DAILY HERALD', align: 'center', fontSize: 36, zIndex: 3, templateSlot: 'news-masthead' }),
        block('divider', { x: 40, y: 92, width: f.width - 80, height: 2, fill: '#111827', zIndex: 2 }),
        block('kicker', { x: 48, y: 108, width: 200, height: 18, text: 'LEAD', zIndex: 3, templateSlot: 'news-kicker' }),
        block('headline', { x: 48, y: 128, width: f.width - 96, height: 96, text: 'Lead story headline', fontSize: 42, lineHeight: 1.08, zIndex: 3, templateSlot: 'news-headline' }),
        block('deck', { x: 48, y: 228, width: f.width - 96, height: 40, text: 'Standfirst summary in one compelling sentence.', zIndex: 3, templateSlot: 'news-deck' }),
        block('byline', { x: 48, y: 276, width: 300, height: 22, text: 'By Staff Writer', zIndex: 3, templateSlot: 'news-byline' }),
        block('image', { x: 48, y: 308, width: f.width - 96, height: 260, zIndex: 1, templateSlot: 'news-photo' }),
        block('body', { x: 48, y: 584, width: (f.width - 104) / 2, height: f.height - 648, fontSize: 12, lineHeight: 1.55, zIndex: 2, templateSlot: 'news-col-1' }),
        block('body', { x: 56 + (f.width - 104) / 2, y: 584, width: (f.width - 104) / 2, height: f.height - 648, fontSize: 12, lineHeight: 1.55, text: 'Secondary column with briefs and regional updates.', zIndex: 2, templateSlot: 'news-col-2' }),
      ];
    } else if (preset === 'classifieds') {
      p.blocks = [
        block('headline', { x: 40, y: 40, width: f.width - 80, height: 48, text: 'Classifieds', fontSize: 32, zIndex: 2 }),
        block('body', { x: 40, y: 100, width: (f.width - 104) / 3, height: f.height - 160, fontSize: 11, lineHeight: 1.6, text: 'FOR SALE\n2019 sedan, low miles…\n\nHELP WANTED\nPart-time clerk…\n\nSERVICES\nPlumbing & HVAC…', zIndex: 1 }),
        block('body', { x: 40 + (f.width - 104) / 3 + 12, y: 100, width: (f.width - 104) / 3, height: f.height - 160, fontSize: 11, lineHeight: 1.6, text: 'REAL ESTATE\n2BR apartment…\n\nANNOUNCEMENTS\nBirths & weddings…', zIndex: 1 }),
        block('body', { x: 40 + 2 * ((f.width - 104) / 3 + 12), y: 100, width: (f.width - 104) / 3, height: f.height - 160, fontSize: 11, lineHeight: 1.6, text: 'LEGAL NOTICES\nPublic hearing…\n\nGARAGE SALES\nSaturday 8am…', zIndex: 1 }),
      ];
    } else if (preset === 'sports') {
      p.blocks = [
        block('headline', { x: 48, y: 48, width: f.width - 96, height: 48, text: 'Sports', fontSize: 32, fontWeight: 300, zIndex: 2, templateSlot: 'sports-title' }),
        block('subhead', { x: 48, y: 96, width: f.width - 96, height: 24, text: 'Final scores · Friday', color: '#6B7280', fontSize: 12, zIndex: 2, templateSlot: 'sports-dek' }),
        block('body', { x: 48, y: 132, width: (f.width - 112) / 2, height: 180, fontSize: 13, lineHeight: 1.55, text: 'HOME 28 — AWAY 21\n\nTigers clinch playoff spot with fourth-quarter rally.', zIndex: 1, templateSlot: 'sports-col-1' }),
        block('body', { x: 64 + (f.width - 112) / 2, y: 132, width: (f.width - 112) / 2, height: 180, fontSize: 13, lineHeight: 1.55, text: 'HOME 14 — AWAY 17\n\nEagles fall short in rivalry match.', zIndex: 1, templateSlot: 'sports-col-2' }),
        block('image', { x: 48, y: 328, width: f.width - 96, height: 300, fill: '#E5E7EB', zIndex: 1, templateSlot: 'sports-photo' }),
        block('caption', { x: 48, y: 636, width: f.width - 96, height: 24, text: 'Action from Friday\'s game', align: 'left', fontSize: 10, zIndex: 2, templateSlot: 'sports-caption' }),
      ];
    } else if (preset === 'opinion') {
      p.blocks = [
        block('kicker', { x: 56, y: 48, width: 200, height: 20, text: 'EDITORIAL', zIndex: 2 }),
        block('headline', { x: 56, y: 72, width: f.width - 112, height: 80, text: 'Our view: Why this matters now', fontSize: 38, zIndex: 2 }),
        block('byline', { x: 56, y: 156, width: 400, height: 24, text: 'The Editorial Board', zIndex: 2 }),
        block('body', { x: 56, y: 196, width: f.width - 112, height: f.height - 280, fontSize: 16, lineHeight: 1.65, text: 'Write your editorial here. Opinion pages give your publication a voice on the issues readers care about most.', zIndex: 1 }),
        block('sidebar', { x: 56, y: f.height - 200, width: f.width - 112, height: 120, text: 'Letter to the editor\n\nWe welcome reader responses at letters@example.com', fontSize: 12, zIndex: 2 }),
      ];
    } else if (preset === 'breaking') {
      p.background = '#111827';
      p.blocks = [
        block('kicker', { x: 40, y: 48, width: 200, height: 24, text: 'BREAKING', color: '#FCA5A5', zIndex: 3 }),
        block('headline', { x: 40, y: 80, width: f.width - 80, height: 120, text: 'Developing story headline', fontSize: 48, color: '#ffffff', zIndex: 3 }),
        block('dateline', { x: 40, y: 210, width: 400, height: 24, text: 'LIVE — Updated 2m ago', color: '#9CA3AF', zIndex: 3 }),
        block('body', { x: 40, y: 250, width: f.width - 80, height: f.height - 320, color: '#E5E7EB', fontSize: 15, zIndex: 2 }),
      ];
    } else if (preset === 'cover-aura' || preset === 'cover-wordmark') {
      const aura = preset === 'cover-aura';
      const W = f.width;
      const H = f.height;
      const condensed = "'Bebas Neue', Impact, sans-serif";
      const sans = 'Geist, system-ui, sans-serif';
      p.background = aura ? '#B11226' : '#8B3A32';
      p.margin = 24;
      p.coverRecipe = 'cutout';
      const mastSize = aura ? Math.round(W * 0.28) : Math.round(W * 0.145);
      const mastH = Math.round(mastSize * (aura ? 0.92 : 1.05));
      p.blocks = [
        block('masthead', {
          x: 0, y: aura ? 8 : 4, width: W, height: mastH,
          text: aura ? 'AURA' : 'UNCLE WAFFLES',
          align: 'center', color: '#ffffff',
          fontFamily: condensed, fontSize: mastSize, fontWeight: 400,
          lineHeight: 0.86, letterSpacing: aura ? 4 : 1, uppercase: true, textNoWrap: true,
          fontStretch: 'condensed', fill: 'transparent', zIndex: 2,
          templateSlot: 'cover-masthead', layerName: 'Masthead',
        }),
        block('image', {
          x: aura ? Math.round(W * 0.08) : 0,
          y: Math.round(mastH * (aura ? 0.42 : 0.55)),
          width: aura ? Math.round(W * 0.84) : W,
          height: H - Math.round(mastH * (aura ? 0.42 : 0.55)),
          src: '', text: 'Drop a portrait', color: '#ffffff',
          fill: 'transparent', objectFit: 'contain', zIndex: 5,
          templateSlot: 'cover-subject', layerName: 'Portrait',
        }),
        block('dateline', {
          x: W - 196, y: 16, width: 168, height: 18,
          text: aura ? '17/12/2025' : '',
          align: 'right', color: '#ffffff',
          fontFamily: sans, fontSize: 11, fontWeight: 500,
          letterSpacing: 0.4, uppercase: false, fill: 'transparent', zIndex: 8,
          templateSlot: 'cover-date', layerName: 'Date',
        }),
        block('deck', {
          x: 28, y: aura ? Math.round(mastH * 0.72) : Math.round(H * 0.40),
          width: aura ? 196 : 168, height: aura ? 78 : 120,
          text: aura
            ? 'True influence moves in silence — and enters the room before you do'
            : "I DON'T WANT TO BE REMEMBERED AS THE GIRL FOR THE VIRAL VIDEOS...",
          align: 'left', color: '#ffffff',
          fontFamily: sans, fontSize: 11, fontWeight: 500,
          lineHeight: 1.35, letterSpacing: 0.2, fill: 'transparent', zIndex: 8,
          templateSlot: 'cover-whisper', layerName: aura ? 'Left note' : 'Left line',
        }),
        block('kicker', {
          x: aura ? 28 : W - 188,
          y: aura ? Math.round(H * 0.46) : Math.round(H * 0.38),
          width: aura ? 140 : 160, height: aura ? 64 : 88,
          text: aura ? 'IN AN ERA\nOF NOISE' : 'WHERE THE ART\nOF CREATING\nMUSIC STARTS.',
          align: aura ? 'left' : 'right', color: '#ffffff',
          fontFamily: sans, fontSize: aura ? 14 : 11, fontWeight: 700,
          lineHeight: 1.25, letterSpacing: aura ? 1.1 : 0.6, uppercase: true,
          fill: 'transparent', zIndex: 8,
          templateSlot: 'cover-rail', layerName: aura ? 'Left rail' : 'Right line',
        }),
        block('headline', {
          x: aura ? Math.round(W * 0.16) : 28,
          y: aura ? Math.round(H * 0.60) : Math.round(H * 0.46),
          width: aura ? Math.round(W * 0.68) : 150,
          height: aura ? 78 : 20,
          text: aura ? 'WE CAN CHANGE OUR REALITY\nBY CHANGING OUR MIND.' : '',
          align: 'center', color: '#ffffff',
          fontFamily: sans, fontSize: aura ? 20 : 11, fontWeight: 650,
          lineHeight: 1.15, letterSpacing: 0.8, uppercase: true, fill: 'transparent', zIndex: 8,
          templateSlot: 'cover-quote', layerName: 'Cover line',
        }),
        block('headline', {
          x: aura ? W - 188 : 28, y: aura ? Math.round(H * 0.62) : H - 118,
          width: 160, height: aura ? 72 : 36,
          text: aura ? '404' : 'TM',
          align: aura ? 'right' : 'left', color: '#ffffff',
          fontFamily: aura ? condensed : sans, fontSize: aura ? 68 : 18, fontWeight: 400,
          lineHeight: 0.9, fill: 'transparent', zIndex: 8,
          templateSlot: 'cover-mark', layerName: aura ? 'Issue number' : 'Mark',
        }),
        block('kicker', {
          x: W - 196, y: Math.round(H * 0.72), width: 168, height: 48,
          text: 'AUTHORITY\nIN SILENCE',
          align: 'right', color: '#ffffff',
          fontFamily: sans, fontSize: 12, fontWeight: 700,
          lineHeight: 1.25, letterSpacing: 1.2, uppercase: true,
          fill: 'transparent', zIndex: 8,
          templateSlot: 'cover-aside', layerName: 'Right rail',
        }),
        block('kicker', {
          x: aura ? 24 : Math.round(W * 0.12),
          y: H - 40,
          width: aura ? W - 48 : Math.round(W * 0.76),
          height: 22,
          text: aura ? 'FASHION MAGAZINE OF THE YEAR' : 'INTERNATIONAL PERFORMING ARTIST',
          align: 'center', color: '#ffffff',
          fontFamily: sans, fontSize: 11, fontWeight: 700,
          lineHeight: 1.2, letterSpacing: aura ? 2.4 : 1.6, uppercase: true,
          fill: 'transparent', zIndex: 8,
          templateSlot: 'cover-footer', layerName: 'Footer',
        }),
        block('body', {
          x: 28, y: H - 130, width: 88, height: 72,
          text: aura ? '●  ●  ●  ●  ●\n●  ●  ●  ●  ●\n●  ●  ●  ●  ●\n●  ●  ●  ●  ●' : '',
          color: '#ffffff', fontFamily: sans, fontSize: 8, lineHeight: 1.55,
          letterSpacing: 1, fill: 'transparent', zIndex: 8,
          templateSlot: 'cover-dots', layerName: 'Dot grid',
        }),
        block('barcode', {
          x: W - 176, y: H - 122, width: 148, height: 68,
          fill: '#ffffff', barcodeValue: '977123456789', barcodeFormat: 'ean13',
          zIndex: 9, templateSlot: 'cover-barcode', layerName: 'Barcode',
        }),
      ];
      if (!aura) {
        p.blocks = p.blocks.filter(/** Exclude b.template slot against cover-date and exclude b.template slot against cover-dots and exclude b.template slot against cover-quote and exclude b.template slot against cover-aside. */ function (b) {
          return b.templateSlot !== 'cover-date' && b.templateSlot !== 'cover-dots' && b.templateSlot !== 'cover-quote' && b.templateSlot !== 'cover-aside';
        });
      }
    }
    return p;
  }

  const TEMPLATES = [
    { id: 'blank', label: 'Blank magazine', desc: 'Single cover page', pages: [{ name: 'Cover', preset: null }] },
    { id: 'aura-cover', label: 'Title behind portrait', desc: 'Crimson cover. A short masthead sits behind a cut-out figure, with rails, a quote, and a barcode.', pages: [{ name: 'Cover', preset: 'cover-aura' }] },
    { id: 'wordmark-cover', label: 'Wordmark behind the face', desc: 'Rust cover. A wide name sits behind a close-up, with lines on either side.', pages: [{ name: 'Cover', preset: 'cover-wordmark' }] },
    { id: 'feature', label: 'Feature issue', desc: 'Cover + contents + feature + photo', pages: [
      { name: 'Cover', preset: 'cover' },
      { name: 'Contents', preset: 'toc' },
      { name: 'Feature', preset: 'article' },
      { name: 'Photo spread', preset: 'photo' },
    ]},
    { id: 'portfolio', label: 'Photo portfolio', desc: 'Visual-first layout', pages: [
      { name: 'Cover', preset: 'cover' },
      { name: 'Gallery', preset: 'gallery' },
      { name: 'Spread 1', preset: 'photo' },
      { name: 'Spread 2', preset: 'photo' },
    ]},
    { id: 'zine', label: 'Indie zine', desc: 'Bold quotes + interview', pages: [
      { name: 'Cover', preset: 'cover' },
      { name: 'Quote', preset: 'quote' },
      { name: 'Interview', preset: 'interview' },
      { name: 'Gallery', preset: 'gallery' },
    ]},
    { id: 'lookbook', label: 'Lookbook', desc: 'Fashion-style spreads', pages: [
      { name: 'Cover', preset: 'cover' },
      { name: 'Hero', preset: 'photo' },
      { name: 'Profile', preset: 'profile' },
      { name: 'Ad', preset: 'ad' },
    ]},
    { id: 'newsletter', label: 'Newsletter', desc: 'Short multi-page digest', pages: [
      { name: 'Cover', preset: 'cover' },
      { name: 'Contents', preset: 'toc' },
      { name: 'Lead story', preset: 'article' },
      { name: 'Profiles', preset: 'profile' },
    ]},
    { id: 'daily', label: 'Daily newspaper', desc: 'Front page + sections', format: 'news', pages: [
      { name: 'Front page', preset: 'newspaper-front' },
      { name: 'News', preset: 'article' },
      { name: 'Sports', preset: 'sports' },
      { name: 'Opinion', preset: 'opinion' },
      { name: 'Classifieds', preset: 'classifieds' },
    ]},
    { id: 'sunday', label: 'Sunday edition', desc: 'Magazine + news sections', pages: [
      { name: 'Cover', preset: 'cover' },
      { name: 'Front page', preset: 'newspaper-front' },
      { name: 'Feature', preset: 'article' },
      { name: 'Sports', preset: 'sports' },
      { name: 'Classifieds', preset: 'classifieds' },
    ]},
  ];

  const SLOT_LABELS = {
    'cover-hero': 'Cover photo',
    'cover-subject': 'Portrait',
    'cover-masthead': 'Masthead',
    'cover-whisper': 'Side note',
    'cover-rail': 'Cover rail',
    'cover-quote': 'Cover line',
    'cover-mark': 'Corner mark',
    'cover-aside': 'Right rail',
    'cover-footer': 'Footer',
    'cover-dots': 'Dot grid',
    'cover-date': 'Date',
    'cover-barcode': 'Barcode',
    'cover-title': 'Cover headline',
    'cover-dek': 'Cover line',
    'cover-credit': 'Photo credit',
    'article-kicker': 'Section kicker',
    'article-title': 'Article headline',
    'article-byline': 'Byline',
    'photo-hero': 'Full spread photo',
    'photo-caption': 'Caption',
    'gallery-1': 'Gallery image 1',
    'gallery-2': 'Gallery image 2',
    'gallery-3': 'Gallery image 3',
    'gallery-4': 'Gallery image 4',
    'profile-photo': 'Portrait',
    'interview-photo': 'Interview photo',
    'news-photo': 'Front page photo',
    'sports-photo': 'Sports photo',
  };

  /** Apply template content. Returns doc. */
  function applyTemplateContent(doc, content) {
    if (!doc || !content) return doc;
    const images = content.images || {};
    const text = content.text || {};
    (doc.pages || []).forEach(/** Apply forEach to this entry. */ function (pg) {
      (pg.blocks || []).forEach(/** Update b.src, b.assetCredit, b.sourceWidth from the current entry. */ function (b) {
        if (!b.templateSlot) return;
        const img = images[b.templateSlot];
        if (b.type === 'image' && img) {
          if (img.src && img.src!==b.src) {b.src=img.src;b.assetCredit={name:b.layerName||'Template photograph',provider:img.credit||'Admin-supplied image',meta:img.meta||{generation:img.generation||'Unspecified'}};}
          if(img.width)b.sourceWidth=img.width;if(img.height)b.sourceHeight=img.height;
          if (img.credit && b.type === 'image') {
            b.layerLabel = img.credit;
          }
        }
        if (text[b.templateSlot] && text[b.templateSlot].text != null && b.text != null) {
          b.text = text[b.templateSlot].text;
        }
        if (img && img.credit && b.type === 'credit') {
          b.text = img.credit.indexOf('Photo:') === 0 ? img.credit : ('Photo: ' + img.credit);
        }
      });
    });
    return doc;
  }

  /** Clone fresh document. Returns the result of normalizeDocument. */
  function cloneFreshDocument(src) {
    const doc=JSON.parse(JSON.stringify(src)),ids=new Map(),groups=new Map(),styles=new Map();doc.product='studio';
    (doc.textStyles||[]).forEach(/** Update style.id from the current entry. */ style=>{styles.set(style.id,uid('style'));style.id=styles.get(style.id);});
    const styleReferences = [['shapeStyles', 'shapeStyleId'], ['typographyStyles', 'typographyStyleId']];
    const linkedIds = new Map(styleReferences.map(([collection, reference]) => {
      const ids = new Map();
      if (Array.isArray(doc[collection])) for (const style of doc[collection]) {
        if (!style || typeof style.id !== 'string') continue;
        const oldId = style.id;
        style.id = uid('linked-style');
        ids.set(oldId, style.id);
      }
      return [reference, ids];
    }));
    const scopes=(doc.pages||[]).concat(doc.masters||[]);
    scopes.forEach(/** Apply uid and forEach to this entry. */ p=>{ids.set(p.id,uid('page'));(p.blocks||[]).forEach(/** Apply uid to this entry. */ b=>ids.set(b.id,uid('blk')));if(p.campaignGroup&&!groups.has(p.campaignGroup))groups.set(p.campaignGroup,uid('campaign'));});
    scopes.forEach(/** Update p.id, p.masterId, p.campaignGroup from scopes. */ p=>{p.id=ids.get(p.id);if(p.masterId&&ids.has(p.masterId))p.masterId=ids.get(p.masterId);if(p.campaignGroup)p.campaignGroup=groups.get(p.campaignGroup);(p.blocks||[]).forEach(/** Update b.id, b.photoLink.id, b.generatedText.sourceLayerId from the current entry. */ b=>{b.id=ids.get(b.id);for(const [reference,styleIds] of linkedIds){if(styleIds.has(b[reference]))b[reference]=styleIds.get(b[reference]);}if(b.photoLink?.id){const key='photo:'+b.photoLink.id;if(!groups.has(key))groups.set(key,uid('photo-link'));b.photoLink.id=groups.get(key);}if(b.generatedText?.sourceLayerId)b.generatedText.sourceLayerId=ids.get(b.generatedText.sourceLayerId)||null;if(b.adjustmentTargets)b.adjustmentTargets=b.adjustmentTargets.map(/** Read the supplied value or reuse id. */ id=>ids.get(id)||id);if(b.textStyleId&&styles.has(b.textStyleId))b.textStyleId=styles.get(b.textStyleId);['parentId','threadNext','threadPrev','clipTo'].forEach(/** Update b.key from the current entry. */ key=>{if(b[key]&&ids.has(b[key]))b[key]=ids.get(b[key]);});});});
    return normalizeDocument(doc);
  }

  /** Compute stamp publication. Returns doc. */
  function stampPublication(doc) {
    (doc.pages || []).forEach(/** Apply forEach to this entry. */ function (pg) {
      (pg.blocks || []).forEach(/** Update doc.mastheadText from the current entry. */ function (b) {
        if (b.type === 'masthead' && b.text && !doc.mastheadText) doc.mastheadText = b.text;
      });
    });
    if (doc.mastheadText && doc.issue && !doc.issue.publication) doc.issue.publication = doc.mastheadText;
    return doc;
  }

  /** Create document from template. Returns the result of stampPublication. */
  function createDocumentFromTemplate(def) {
    def = def || {};
    if (def.document && Array.isArray(def.document.pages) && def.document.pages.length) {
      const fromDoc = cloneFreshDocument(def.document);
      applyTemplateContent(fromDoc, { images: def.images || {}, text: def.text || {} });
      if (def.publicationMode) fromDoc.publicationMode = def.publicationMode;
      if (def.theme) fromDoc.theme = def.theme;
      if (def.format) fromDoc.format = def.format;
      return stampPublication(fromDoc);
    }
    const fmt = def.format || 'letter';
    const tplPages = def.pages && def.pages.length
      ? def.pages
      : [{ name: 'Cover', preset: null }];
    const doc = normalizeDocument({
      product: 'studio',
      version: 3,
      format: fmt,
      theme: def.theme || 'classic',
      masters: JSON.parse(JSON.stringify(DEFAULT_MASTERS)),
      textStyles: JSON.parse(JSON.stringify(DEFAULT_TEXT_STYLES)),
      issue: {
        volume: '1',
        number: '1',
        date: new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }),
        price: '$3.00',
        publication: def.publication || '',
        coverLine: def.coverLine || '',
      },
      proofNotes: [],
      comments: [],
      autoToc: true,
      onboardingComplete: false,
      pages: tplPages.map(/** Compute page. */ function (pg) { return page(pg.name, pg.preset, fmt); }),
    });
    applyTemplateContent(doc, { images: def.images || {}, text: def.text || {} });
    if (def.publicationMode) doc.publicationMode = def.publicationMode;
    return stampPublication(doc);
  }

  /** Compute enumerate template slots. Returns an object containing images, text. */
  function enumerateTemplateSlots(pages, format) {
    const doc = createDocumentFromTemplate({ pages: pages || [], format: format || 'letter' });
    const images = [];
    const textSlots = [];
    (doc.pages || []).forEach(/** Apply forEach to this entry. */ function (pg, pi) {
      (pg.blocks || []).forEach(/** Collect this entry in images and textSlots. */ function (b) {
        if (!b.templateSlot) return;
        const label = SLOT_LABELS[b.templateSlot] || b.templateSlot;
        const row = {
          slot: b.templateSlot,
          label: label,
          page: pg.name,
          pageIndex: pi,
          blockId: b.id,
          type: b.type,
        };
        if (b.type === 'image') images.push(row);
        else if (b.text != null) textSlots.push(Object.assign(row, { defaultText: b.text }));
      });
    });
    return { images: images, text: textSlots };
  }

  /** Compute enumerate slots from doc. Returns an object containing images, text. */
  function enumerateSlotsFromDoc(doc) {
    const images = [];
    const textSlots = [];
    (doc && doc.pages || []).forEach(/** Apply forEach to this entry. */ function (pg, pi) {
      (pg.blocks || []).forEach(/** Collect this entry in images and textSlots. */ function (b) {
        if (!b.templateSlot) return;
        const label = SLOT_LABELS[b.templateSlot] || b.templateSlot;
        const row = {
          slot: b.templateSlot,
          label: label,
          page: pg.name,
          pageIndex: pi,
          blockId: b.id,
          type: b.type,
        };
        if (b.type === 'image') images.push(row);
        else if (b.text != null) textSlots.push(Object.assign(row, { defaultText: b.text }));
      });
    });
    return { images: images, text: textSlots };
  }

  /** Create document. Returns the result of createDocumentFromTemplate. */
  function createDocument(templateId, format) {
    if (global.StudioCatalog && StudioCatalog.TEMPLATES.some(/** Match t.id to template id. */ t => t.id === templateId) || global.StudioCatalog && !templateId) return normalizeDocument(StudioCatalog.create(templateId, format));
    const tpl = TEMPLATES.find(/** Match t.id to template id. */ function (t) { return t.id === templateId; }) || TEMPLATES[0];
    return createDocumentFromTemplate({
      format: format || tpl.format || 'letter',
      theme: 'classic',
      pages: tpl.pages,
      publicationMode: tpl.format === 'news' ? 'newspaper' : (templateId === 'newsletter' ? 'newsletter' : 'magazine'),
    });
  }

  /** Apply template to document. Returns doc. */
  function applyTemplateToDocument(doc, templateId) {
    const tpl = TEMPLATES.find(/** Match t.id to template id. */ function (t) { return t.id === templateId; });
    if (!tpl || !doc) return doc;
    const fmt = tpl.format || doc.format || 'letter';
    doc.format = fmt;
    doc.pages = tpl.pages.map(/** Compute page. */ function (pg) { return page(pg.name, pg.preset, fmt); });
    assignSpreadRoles(doc);
    return doc;
  }

  /** Clone page. Returns p. */
  function clonePage(source) {
    const doc=cloneFreshDocument({product:'studio',version:1,pages:[source],masters:[],textStyles:[]});const p=doc.pages[0];p.name=(source.name||'Page')+' copy';if(source.campaignGroup)p.campaignGroup=source.campaignGroup;return p;
  }

  /** Clone block. Returns c. */
  function cloneBlock(source, offset) {
    const c = JSON.parse(JSON.stringify(source));
    c.id = uid('blk');
    delete c.photoLink;
    delete c._clipMask;
    c.x = (c.x || 0) + (offset && offset.x != null ? offset.x : 16);
    c.y = (c.y || 0) + (offset && offset.y != null ? offset.y : 16);
    return c;
  }

  /** Normalize block. Returns b. */
  function normalizeBlock(b, index) {
    if (b.zIndex == null) b.zIndex = index + 1;
    if (b.opacity == null) b.opacity = 1;
    if (b.rotation == null) b.rotation = 0;
    if (b.locked == null) b.locked = false;
    if (b.objectFit == null) b.objectFit = 'cover';
    if (b.brightness == null) b.brightness = 100;
    if (b.contrast == null) b.contrast = 100;
    if (b.saturation == null) b.saturation = 100;
    if (b.blur == null) b.blur = 0;
    if (b.imageFilter == null) b.imageFilter = '';
    if (b.imageMask == null) b.imageMask = '';
    if (b.shadowX == null) b.shadowX = 0;
    if (b.shadowY == null) b.shadowY = 0;
    if (b.shadowBlur == null) b.shadowBlur = 0;
    if (b.shadowColor == null) b.shadowColor = 'rgba(0,0,0,0.35)';
    if (b.smartFill == null) b.smartFill = false;
    if (b.crop == null) b.crop = null;
    if (b.layerName == null) b.layerName = '';
    if (b.layerHidden == null) b.layerHidden = false;
    if (b.blendMode == null) b.blendMode = 'normal';
    if (b.layerLabel == null) b.layerLabel = '';
    if (b.parentId == null) b.parentId = null;
    if (b.layerCollapsed == null) b.layerCollapsed = false;
    if (!Array.isArray(b.layerVersions)) b.layerVersions = [];
    if (b.autoLayout == null) b.autoLayout = '';
    if (b.anchorH == null) b.anchorH = '';
    if (b.anchorV == null) b.anchorV = '';
    if (b.constraintH == null) b.constraintH = 'fixed';
    if (b.constraintV == null) b.constraintV = 'fixed';
    if (b.componentId == null) b.componentId = null;
    if (b.autoPaginate == null) b.autoPaginate = true;
    if (b.hasOverflow == null) b.hasOverflow = false;
    if (b.fontStyle == null) b.fontStyle = 'normal';
    if (b.letterSpacing == null) b.letterSpacing = 0;
    if (b.borderRadius == null) b.borderRadius = b.type === 'shape' ? 8 : 0;
    if (b.dropcap == null) b.dropcap = false;
    if (b.uppercase == null) b.uppercase = b.type === 'masthead' || b.type === 'kicker';
    if (b.textStyleId == null) b.textStyleId = null;
    if (b.threadId == null) b.threadId = null;
    if (b.threadNext == null) b.threadNext = null;
    if (b.tocMarker == null) b.tocMarker = false;
    if (b.kerning == null) b.kerning = 0;
    if (b.columnCount == null) b.columnCount = 1;
    if (b.paragraphSpacing == null) b.paragraphSpacing = 0;
    if (b.hyphenate == null) b.hyphenate = false;
    if (b.textVertical == null) b.textVertical = false;
    if (b.textOnPath == null) b.textOnPath = null;
    if (b.textWrap == null) b.textWrap = false;
    if (b.wrapMargin == null) b.wrapMargin = 12;
    if (b.spreadSpan == null) b.spreadSpan = false;
    if (b.openTypeFeatures == null) b.openTypeFeatures = '';
    if (b.fontKerning == null) b.fontKerning = 'auto';
    if (b.spellCheck == null) b.spellCheck = true;
    if (b.textStrokeWidth == null) b.textStrokeWidth = 0;
    if (b.textStrokeColor == null) b.textStrokeColor = '#ffffff';
    if (b.textShadowBlur == null) b.textShadowBlur = 0;
    if (b.textShadowX == null) b.textShadowX = 0;
    if (b.textShadowY == null) b.textShadowY = 0;
    if (b.textShadowColor == null) b.textShadowColor = '#ffffff';
    if (b.fontStretch == null) b.fontStretch = 'normal';
    if (b.textNoWrap == null) b.textNoWrap = false;
    if (b.textScrim == null) b.textScrim = '';
    if (b.barcodeValue == null) b.barcodeValue = '977123456789';
    if (b.barcodeFormat == null) b.barcodeFormat = 'ean13';
    if (b.type === 'shape') {
      if (b.shapeKind == null) b.shapeKind = 'rect';
      if (b.stroke == null) b.stroke = 'transparent';
      if (b.strokeWidth == null) b.strokeWidth = 0;
      if (b.sides == null) b.sides = 6;
      if (b.starPoints == null) b.starPoints = 5;
    }
    if (b.groupId == null) b.groupId = null;
    if (b.adSlot == null) b.adSlot = false;
    if (b.jumpMarker == null) b.jumpMarker = null;
    if (b.headerRole == null) b.headerRole = false;
    if (b.columnFlow == null) b.columnFlow = false;
    if (b.articleStats == null) b.articleStats = false;
    if (b.tableHeader == null) b.tableHeader = b.type === 'table';
    if (!Array.isArray(b.tableData) && b.type === 'table') {
      b.tableData = [['Column A', 'Column B'], ['Row 1', '—'], ['Row 2', '—']];
    }
    if (b.type === 'chart') {
      if (!b.chartType) b.chartType = 'bar';
      if (!Array.isArray(b.chartLabels)) b.chartLabels = ['A', 'B', 'C'];
      if (!Array.isArray(b.chartValues)) b.chartValues = [40, 64, 88];
      if (b.chartTitle == null) b.chartTitle = '';
      if (!b.chartColor) b.chartColor = '#000000';
    }
    return b;
  }

  /** Normalize document. Returns doc. */
  function normalizeDocument(doc) {
    if (!doc) return doc;
    for (const collection of ['shapeStyles', 'typographyStyles']) {
      if (doc[collection] === undefined) continue;
      doc[collection] = Array.isArray(doc[collection]) ? doc[collection].filter(style =>
        style && typeof style.id === 'string' && typeof style.name === 'string' && style.values && typeof style.values === 'object') : [];
    }
    if (doc.designType) {
      doc.product = 'studio';
      if (!Array.isArray(doc.masters)) doc.masters = [];
      if (!Array.isArray(doc.textStyles)) doc.textStyles = [];
      if (!Array.isArray(doc.pages)) doc.pages = [];
      doc.pages.forEach(/** Update page.id, page.blocks from doc.pages. */ function (page) {
        if (!page.id) page.id = uid('page');
        if (!Array.isArray(page.blocks)) page.blocks = [];
        page.blocks.forEach(/** Apply normalizeBlock to this entry. */ function (block, index) { normalizeBlock(block, index); });
      });
      return doc;
    }
    if (doc.version == null) doc.version = 1;
    if (doc.theme == null) doc.theme = 'classic';
    if (doc.showBleed == null) doc.showBleed = false;
    if (doc.bleedSize == null) doc.bleedSize = 9;
    if (doc.customWidth == null) doc.customWidth = FORMATS.custom.width;
    if (doc.customHeight == null) doc.customHeight = FORMATS.custom.height;
    if (doc.showBaseline == null) doc.showBaseline = false;
    if (doc.showGutter == null) doc.showGutter = false;
    if (!doc.editorialGrid) {
      doc.editorialGrid = { columns: 12, gutter: 16, marginTop: 56, marginBottom: 56, marginInside: 64, marginOutside: 48, baseline: 8 };
    }
    if (!Array.isArray(doc.masters)) doc.masters = JSON.parse(JSON.stringify(DEFAULT_MASTERS));
    if (!Array.isArray(doc.textStyles)) doc.textStyles = JSON.parse(JSON.stringify(DEFAULT_TEXT_STYLES));
    DEFAULT_TEXT_STYLES.forEach(/** Apply doc.textStyles.some to this entry. */ function (style) {
      if (!doc.textStyles.some(/** Match s.id to style.id. */ function (s) { return s.id === style.id; })) {
        doc.textStyles.push(JSON.parse(JSON.stringify(style)));
      }
    });
    if (!doc.issue) doc.issue = { volume: '1', number: '1', date: '', price: '' };
    if (doc.issue.publication == null) doc.issue.publication = '';
    if (doc.issue.coverLine == null) doc.issue.coverLine = '';
    if (!Array.isArray(doc.adPlacements)) doc.adPlacements = [];
    if (doc.mastheadText == null) doc.mastheadText = '';
    if (doc.runningHeader == null) doc.runningHeader = true;
    if (!Array.isArray(doc.proofNotes)) doc.proofNotes = [];
    if (!Array.isArray(doc.comments)) doc.comments = [];
    if (!Array.isArray(doc.customFonts)) doc.customFonts = [];
    if (doc.autoPaginate == null) doc.autoPaginate = true;
    if (doc.responsiveScale == null) doc.responsiveScale = 1;
    if (!Array.isArray(doc.sections)) doc.sections = [];
    if (!Array.isArray(doc.components)) doc.components = [];
    if (global.StudioLayout) StudioLayout.normalizeLayoutDoc(doc);
    if (global.StudioMagazine) StudioMagazine.normalizeMagazineDoc(doc);
    if (global.StudioPrint) StudioPrint.normalizePrintDoc(doc);
    if (global.StudioWorkflow) StudioWorkflow.normalizeWorkflowDoc(doc);
    if (!Array.isArray(doc.pages)) doc.pages = [];
    if (doc.autoToc == null) doc.autoToc = true;
    if (!doc.publicationMode || ['magazine', 'newspaper', 'newsletter'].indexOf(doc.publicationMode) < 0) {
      doc.publicationMode = 'magazine';
    }
    doc.masters.forEach(/** Update m.id, m.blocks from doc.masters. */ function (m) {
      if (!m.id) m.id = uid('master');
      if (!Array.isArray(m.blocks)) m.blocks = [];
      m.blocks.forEach(/** Update b.id from m.blocks. */ function (b, i) {
        if (!b.id) b.id = uid('mblk');
        normalizeBlock(b, i);
      });
    });
    (doc.pages || []).forEach(/** Update p.id, p.margin, p.approvalStatus from the current entry. */ function (p, i) {
      if (!p.id) p.id = uid('page');
      if (p.margin == null) p.margin = 56;
      if (!p.approvalStatus) p.approvalStatus = 'draft';
      if (p.editLocked == null) p.editLocked = false;
      if (p.spreadRole == null) assignSpreadRole(p, i);
      (p.blocks || []).forEach(/** Apply normalizeBlock to this entry. */ function (b, j) { normalizeBlock(b, j); });
    });
    return doc;
  }

  /** Compute assign spread role. */
  function assignSpreadRole(page, index) {
    if (index === 0) page.spreadRole = 'single';
    else page.spreadRole = index % 2 === 1 ? 'left' : 'right';
  }

  /** Compute assign spread roles. */
  function assignSpreadRoles(doc) {
    (doc.pages || []).forEach(/** Apply assignSpreadRole to this entry. */ function (p, i) { assignSpreadRole(p, i); });
  }

  /** Read spread pair. Returns an array. */
  function getSpreadPair(doc, pageId) {
    const i = (doc.pages || []).findIndex(/** Match p.id to page id. */ function (p) { return p.id === pageId; });
    if (i < 0) return [];
    const page = doc.pages[i];
    if (page.spreadRole === 'single') return [page];
    if (page.spreadRole === 'right' && i > 0) {
      const left = doc.pages[i - 1];
      if (left && left.spreadRole !== 'single') return [left, page];
    }
    if (page.spreadRole === 'left') {
      const right = doc.pages[i + 1];
      if (right && right.spreadRole === 'right') return [page, right];
    }
    const right = doc.pages[i + 1];
    if (right && page.spreadRole !== 'single' && right.spreadRole !== 'single') return [page, right];
    return [page];
  }

  /** Add text style. Returns style. */
  function addTextStyle(doc, name) {
    if (!doc.textStyles) doc.textStyles = [];
    const style = {
      id: uid('ts'),
      name: name || 'New style',
      fontSize: 15,
      fontFamily: 'Geist, system-ui, sans-serif',
      fontWeight: 400,
      fontStyle: 'normal',
      lineHeight: 1.55,
      color: '#374151',
      align: 'left',
      letterSpacing: 0,
      uppercase: false,
    };
    doc.textStyles.push(style);
    return style;
  }

  /** Update text style. Returns style. */
  function updateTextStyle(doc, styleId, props) {
    const style = (doc.textStyles || []).find(/** Match s.id to style id. */ function (s) { return s.id === styleId; });
    if (!style || !props) return null;
    Object.assign(style, props);
    return style;
  }

  /** Delete text style. */
  function deleteTextStyle(doc, styleId) {
    if (!doc.textStyles) return;
    doc.textStyles = doc.textStyles.filter(/** Exclude matching s.id and style id. */ function (s) { return s.id !== styleId; });
    (doc.pages || []).forEach(/** Apply forEach to this entry. */ function (p) {
      (p.blocks || []).forEach(/** Update b.textStyleId from the current entry. */ function (b) {
        if (b.textStyleId === styleId) b.textStyleId = null;
      });
    });
  }

  /** Read master. */
  function getMaster(doc, masterId) {
    return (doc.masters || []).find(/** Match m.id to master id. */ function (m) { return m.id === masterId; }) || null;
  }

  /** Compute pages using master. Returns the result of filter. */
  function pagesUsingMaster(doc, masterId) {
    if (!doc || !masterId) return [];
    return (doc.pages || []).filter(/** Match p.master id to master id. */ function (p) { return p.masterId === masterId; });
  }

  /** Compute spread role label. */
  function spreadRoleLabel(role) {
    if (role === 'left') return 'Left';
    if (role === 'right') return 'Right';
    if (role === 'single') return 'Single';
    return 'Page';
  }

  /** Format spread nav label. */
  function formatSpreadNavLabel(doc, pageId, spreadOn) {
    const pages = doc && doc.pages ? doc.pages : [];
    const idx = pages.findIndex(/** Match p.id to page id. */ function (p) { return p.id === pageId; });
    if (idx < 0) return '';
    if (!spreadOn) return 'Page ' + (idx + 1) + ' of ' + pages.length;
    const pair = getSpreadPair(doc, pageId);
    if (pair.length > 1) {
      const a = pages.findIndex(/** Match p.id to pair.id. */ function (p) { return p.id === pair[0].id; }) + 1;
      const b = pages.findIndex(/** Match p.id to pair.id. */ function (p) { return p.id === pair[1].id; }) + 1;
      return 'Spread ' + a + '–' + b + ' · ' + pages.length + 'p';
    }
    return 'Page ' + (idx + 1) + ' of ' + pages.length + ' · single';
  }

  /** Find or create next frame. Returns an object containing page, block, pageIndex. */
  function findOrCreateNextFrame(doc, pageIndex, refBlock) {
    if (global.StudioLayout && StudioLayout.findOrCreateNextFrame) {
      return StudioLayout.findOrCreateNextFrame(doc, pageIndex, refBlock);
    }
    const nextPage = doc.pages[pageIndex + 1];
    if (!nextPage) return null;
    let target = (nextPage.blocks || []).find(/** Check b.type against body and match b.thread id to ref block.thread id. */ function (b) {
      return b.type === 'body' && b.threadId === refBlock.threadId;
    });
    if (target) return { page: nextPage, block: target, pageIndex: pageIndex + 1 };
    target = (nextPage.blocks || []).find(/** Check b.type against body and exclude b.thread next and exclude b.text. */ function (b) {
      return b.type === 'body' && !b.threadNext && !b.text;
    });
    if (target) {
      linkThread(refBlock, target);
      return { page: nextPage, block: target, pageIndex: pageIndex + 1 };
    }
    const nb = block('body', {
      x: refBlock.x,
      y: nextPage.margin || 56,
      width: refBlock.width,
      height: refBlock.height,
      zIndex: nextZIndex(nextPage),
    });
    linkThread(refBlock, nb);
    nextPage.blocks.push(nb);
    return { page: nextPage, block: nb, pageIndex: pageIndex + 1 };
  }

  /** Read thread chain. Returns chain. */
  function getThreadChain(doc, blockId) {
    const start = findBlockById(doc, blockId);
    if (!start) return [];
    const chain = [start.block];
    let cur = start.block;
    while (cur.threadNext) {
      const next = findBlockById(doc, cur.threadNext);
      if (!next) break;
      chain.push(next.block);
      cur = next.block;
    }
    return chain;
  }

  /** Resolve block props. Returns merged. */
  function resolveBlockProps(b, doc) {
    if (!b || !doc || !b.textStyleId || !doc.textStyles) return b;
    const style = doc.textStyles.find(/** Match s.id to b.text style id. */ function (s) { return s.id === b.textStyleId; });
    if (!style) return b;
    const merged = Object.assign({}, style, b);
    delete merged.name;
    return merged;
  }

  /** Read effective blocks. Returns the result of sortedBlocks. */
  function getEffectiveBlocks(page, doc) {
    const blocks = (page.blocks || []).slice();
    if (page.masterId && doc && doc.masters) {
      const master = doc.masters.find(/** Match m.id to page.master id. */ function (m) { return m.id === page.masterId; });
      if (master && master.blocks) {
        master.blocks.forEach(/** Apply map to this entry. */ function (mb) {
          blocks.push(Object.assign({}, mb, {
            id: 'master-' + mb.id,
            parentId: mb.parentId ? 'master-' + mb.parentId : null,
          clipTo:mb.clipTo?'master-'+mb.clipTo:null,adjustmentTargets:(mb.adjustmentTargets||[]).map(/** Complete map. */ id=>'master-'+id),
            fromMaster: true,
            locked: true,
            zIndex: (mb.zIndex || 1) - 100,
          }));
        });
      }
    }
    return sortedBlocks({ blocks: global.StudioLayers ? StudioLayers.effectiveBlocks(blocks) : blocks });
  }

  /** Apply text style. */
  function applyTextStyle(block, styleId, doc) {
    const style = (doc.textStyles || []).find(/** Match s.id to style id. */ function (s) { return s.id === styleId; });
    if (!style || !block) return;
    block.textStyleId = styleId;
    ['fontSize', 'fontFamily', 'fontWeight', 'fontStyle', 'lineHeight', 'color', 'align', 'letterSpacing', 'uppercase', 'kerning', 'hyphenate', 'openTypeFeatures', 'fontKerning', 'textScrim'].forEach(/** Update block.k from the current entry. */ function (k) {
      if (style[k] != null) block[k] = style[k];
    });
  }

  /** Create master. Returns an object containing id, name, blocks. */
  function createMaster(name, blocks) {
    return {
      id: uid('master'),
      name: name || 'Master',
      blocks: (blocks || []).map(/** Reuse c. */ function (b) {
        const c = JSON.parse(JSON.stringify(b));
        c.id = uid('mblk');
        return c;
      }),
    };
  }

  /** Find block by id. */
  function findBlockById(doc, blockId) {
    for (let pi = 0; pi < (doc.pages || []).length; pi++) {
      const page = doc.pages[pi];
      const b = (page.blocks || []).find(/** Match x.id to block id. */ function (x) { return x.id === blockId; });
      if (b) return { page: page, block: b, pageIndex: pi };
    }
    return null;
  }

  /** Compute link thread. */
  function linkThread(fromBlock, toBlock) {
    if (!fromBlock || !toBlock) return;
    const tid = fromBlock.threadId || uid('thread');
    fromBlock.threadId = tid;
    toBlock.threadId = tid;
    fromBlock.threadNext = toBlock.id;
  }

  /** Compute sorted blocks. Returns the result of slice.sort. */
  function sortedBlocks(pageObj) {
    return (pageObj.blocks || []).slice().sort(/** Complete slice.sort. */ function (a, b) {
      return (a.zIndex || 0) - (b.zIndex || 0);
    });
  }

  /** Compute next z index. */
  function nextZIndex(pageObj) {
    let max = 0;
    (pageObj.blocks || []).forEach(/** Update max from the current entry. */ function (b) { max = Math.max(max, b.zIndex || 0); });
    return max + 1;
  }

  /** Apply theme. */
  function applyTheme(doc, themeId) {
    const theme = THEMES.find(/** Match t.id to theme id. */ function (t) { return t.id === themeId; });
    if (!theme || !doc) return;
    doc.theme = themeId;
    doc.pages.forEach(/** Update p.background from doc.pages. */ function (p) {
      if (p.background === '#ffffff' || p.background === '#faf7f2' || p.background === '#f0f9ff' || p.background === '#1a1a2e' || p.background === '#0f0f0f') {
        p.background = theme.pageBg;
      }
      (p.blocks || []).forEach(/** Update b.color from the current entry. */ function (b) {
        if (b.type === 'headline' || b.type === 'subhead') b.color = theme.headline;
        else if (b.type === 'body' || b.type === 'caption') b.color = theme.body;
        else if (b.type === 'pullquote') b.color = theme.accent;
      });
    });
  }

  /** Block label. */
  function blockLabel(b) {
    if (!b) return 'Block';
    if (b.layerName && String(b.layerName).trim()) return String(b.layerName).trim();
    if (b.type === 'group') return 'Group';
    if (b.type === 'table') return 'Table';
    if (b.type === 'chart') return b.chartTitle || 'Chart';
    if (b.type === 'image') return b.src ? 'Image' : 'Image placeholder';
    if (b.type === 'barcode') return 'Barcode';
    const t = (b.text || '').trim().replace(/\s+/g, ' ');
    if (t) return t.length > 28 ? t.slice(0, 28) + '…' : t;
    return b.type.charAt(0).toUpperCase() + b.type.slice(1);
  }

  /** Synchronize page numbers. Returns doc. */
  function syncPageNumbers(doc) {
    if (!doc || !doc.pages) return doc;
    doc.pages.forEach(/** Apply String and forEach to this entry. */ function (page, i) {
      const num = String(i + 1).padStart(2, '0');
      (page.blocks || []).forEach(/** Update b.text from the current entry. */ function (b) {
        if (b.type === 'pagenum') b.text = num;
      });
    });
    return doc;
  }

  /** Generate toc text. Returns the result of map.join. */
  function generateTocText(doc) {
    return (doc.pages || []).map(/** Complete map; run String and slice. */ function (p, i) {
      const num = String(i + 1).padStart(2, '0');
      const label = (p.name || 'Page ' + (i + 1)).slice(0, 28);
      const dots = '.'.repeat(Math.max(4, 36 - label.length));
      return num + '  ' + label + ' ' + dots + '  ' + (i + 1);
    }).join('\n');
  }

  /** Check whether toc block. */
  function isTocBlock(b) {
    return b && b.type === 'body' && (b.tocMarker || (b.text && /Cover story ·/.test(b.text)));
  }

  /** Apply toc to document. */
  function applyTocToDocument(doc) {
    if (!doc || !doc.pages) return;
    const text = generateTocText(doc);
    doc.pages.forEach(/** Apply forEach to this entry. */ function (page) {
      (page.blocks || []).forEach(/** Update b.text from the current entry. */ function (b) {
        if (isTocBlock(b)) b.text = text;
      });
    });
  }

  /** Compute auto apply toc if enabled. */
  function autoApplyTocIfEnabled(doc) {
    if (!doc || !doc.autoToc) return false;
    const hasToc = (doc.pages || []).some(/** Compute some. */ function (p) {
      return (p.blocks || []).some(isTocBlock);
    });
    if (!hasToc) return false;
    applyTocToDocument(doc);
    return true;
  }

  /** Compute group blocks. Returns gid. */
  function groupBlocks(page, blockIds) {
    if (!page || !blockIds || blockIds.length < 2) return null;
    if (global.StudioLayers) {
      const g = StudioLayers.createGroupFromBlocks(page, blockIds, block, nextZIndex);
      return g ? g.id : null;
    }
    const gid = uid('grp');
    const set = {};
    blockIds.forEach(/** Update set.id from blockIds. */ function (id) { set[id] = true; });
    (page.blocks || []).forEach(/** Update b.groupId from the current entry. */ function (b) {
      if (set[b.id]) b.groupId = gid;
    });
    return gid;
  }

  /** Compute ungroup blocks. Returns result. */
  function ungroupBlocks(page, blockIds) {
    if (!page || !blockIds || !blockIds.length) return [];
    const selected = new Set(blockIds);
    const groups = (page.blocks || []).filter(/** Check b.type against group and check membership in selected and exclude. */ function (b) {
      return b.type === 'group' && selected.has(b.id) &&
        !(global.StudioLayers && StudioLayers.layerState(page, b).locked);
    });
    const removed = new Map(groups.map(/** Build a result tuple. */ function (b) { return [b.id, b]; }));
    const result = [];
    (page.blocks || []).forEach(/** Update parent, b.parentId, b.groupId from the current entry. */ function (b) {
      if (removed.has(b.id)) return;
      if (removed.has(b.parentId)) {
        let parent = b.parentId;
        const visited = new Set();
        while (removed.has(parent) && !visited.has(parent)) {
          visited.add(parent);
          parent = removed.get(parent).parentId;
        }
        b.parentId = parent || null;
        b.groupId = b.parentId;
        result.push(b.id);
      } else if (!groups.length && selected.has(b.id) && !b.locked) {
        b.groupId = null;
        b.parentId = null;
        result.push(b.id);
      }
    });
    page.blocks = (page.blocks || []).filter(/** Exclude removed.has. */ function (b) { return !removed.has(b.id); });
    if (global.StudioLayers) StudioLayers.reindexZ(page);
    return result;
  }

  /** Read bleed size. */
  function getBleedSize(doc) {
    if (!doc) return 9;
    if (doc.bleedSize != null) return doc.bleedSize;
    return 9;
  }

  /** Parse story paste. Returns blocks. */
  function parseStoryPaste(raw) {
    const lines = String(raw || '').split(/\r?\n/);
    const blocks = [];
    let body = [];
    /** Flush body. */
    function flushBody() {
      if (body.length) {
        blocks.push({ type: 'body', text: body.join('\n\n') });
        body = [];
      }
    }
    lines.forEach(/** Apply flushBody and test to this entry. */ function (line, i) {
      const t = line.trim();
      if (!t) return;
      if (i === 0 && t.length < 120) {
        flushBody();
        blocks.push({ type: 'headline', text: t, fontSize: 44 });
        return;
      }
      if (i === 1 && t.length < 200 && !/^by /i.test(t)) {
        flushBody();
        blocks.push({ type: 'deck', text: t });
        return;
      }
      if (/^by /i.test(t)) {
        flushBody();
        blocks.push({ type: 'byline', text: t });
        return;
      }
      body.push(t);
    });
    flushBody();
    return blocks;
  }

  /** Apply folios all. */
  function applyFoliosAll(doc, title) {
    if (!doc || !doc.pages) return;
    const pub = title || 'Publication';
    doc.pages.forEach(/** Update folio, folio.text, folio.align from doc.pages. */ function (page, i) {
      const num = String(i + 1).padStart(2, '0');
      let folio = (page.blocks || []).find(/** Check b.type against folio. */ function (b) { return b.type === 'folio'; });
      if (!folio) {
        folio = block('folio', {
          x: page.margin || 56,
          y: (page.height || 1056) - 40,
          width: (page.width || 816) - (page.margin || 56) * 2,
          height: 22,
          zIndex: 50,
        });
        page.blocks.push(folio);
      }
      folio.text = pub + '  ·  Page ' + num;
      folio.align = 'center';
    });
    syncPageNumbers(doc);
  }

  /** Check whether onboarding. */
  function needsOnboarding(doc) {
    if (!doc || doc.onboardingComplete) return false;
    const pages = doc.pages || [];
    if (pages.length > 2) return false;
    let content = 0;
    pages.forEach(/** Apply forEach to this entry. */ function (p) {
      (p.blocks || []).forEach(/** Update content from the current entry. */ function (b) {
        if (b.type === 'pagenum' || b.type === 'folio') return;
        if (b.text && String(b.text).trim()) content++;
        else if (b.src) content++;
      });
    });
    return content < 2;
  }

  /** Finalize new document. Returns doc. */
  function finalizeNewDocument(doc, options) {
    if (!doc) return doc;
    options = options || {};
    normalizeDocument(doc);
    if (options.publication) {
      doc.mastheadText = options.publication;
      if (doc.issue) doc.issue.publication = options.publication;
    }
    if (options.coverLine && doc.issue) doc.issue.coverLine = options.coverLine;
    if (options.theme) applyTheme(doc, options.theme);
    const pub = doc.mastheadText || (doc.issue && doc.issue.publication) || 'Publication';
    if (options.folios !== false) applyFoliosAll(doc, pub);
    const hasTocPage = (doc.pages || []).some(/** Check to lower case.index of against 0 or compute some. */ function (p) {
      return (p.name || '').toLowerCase().indexOf('content') >= 0 ||
        (p.blocks || []).some(isTocBlock);
    });
    if (options.generateToc !== false && doc.autoToc !== false) {
      if (global.StudioMagazine && options.generateToc) StudioMagazine.generateToc(doc);
      else if (hasTocPage) applyTocToDocument(doc);
    }
    if (global.StudioMagazine) {
      if (options.generateCover !== false) {
        StudioMagazine.generateCover(doc, {
          title: (doc.issue && doc.issue.coverLine) || options.coverLine || 'Cover Story',
          style: options.coverStyle || 'classic',
        });
      }
      if (options.folios !== false && doc.runningHeader) {
        StudioMagazine.manageHeadersFooters(doc, pub);
      }
      StudioMagazine.syncContinuationMarkers(doc);
    }
    assignSpreadRoles(doc);
    doc.onboardingComplete = true;
    return doc;
  }

  /** Compute document stats. Returns an object containing words, readMin, pages. */
  function documentStats(doc) {
    let words = 0;
    (doc.pages || []).forEach(/** Update words from the current entry. */ function (p) {
      words += pageStats(p, doc).words;
    });
    return {
      words: words,
      readMin: Math.max(1, Math.ceil(words / 200)),
      pages: (doc.pages || []).length,
    };
  }

  /** Compute page stats. Returns an object containing words, readMin. */
  function pageStats(page, doc) {
    let words = 0;
    (page && page.blocks || []).forEach(/** Update words from the current entry. */ function (b) {
      if (b.type === 'body' || b.type === 'sidebar' || b.type === 'pullquote') {
        if (b.text) words += String(b.text).trim().split(/\s+/).filter(Boolean).length;
      }
    });
    return {
      words: words,
      readMin: Math.max(1, Math.ceil(words / 200)),
    };
  }

  const SPREAD_SPINE = 18;

  /** Compute editorial grid. Returns an object containing columns, gutter, marginTop, marginBottom, marginInside, marginOutside. */
  function editorialGrid(doc) {
    const g = (doc && doc.editorialGrid) || {};
    return {
      columns: Math.max(1, Math.min(24, g.columns || 12)),
      gutter: g.gutter != null ? g.gutter : 16,
      marginTop: g.marginTop != null ? g.marginTop : 56,
      marginBottom: g.marginBottom != null ? g.marginBottom : 56,
      marginInside: g.marginInside != null ? g.marginInside : 64,
      marginOutside: g.marginOutside != null ? g.marginOutside : 48,
      baseline: Math.max(4, g.baseline || 8),
    };
  }

  /** Compute column edges. Returns an object containing edges, baselines, colW, baseline, marginTop, marginBottom. */
  function columnEdges(page, doc) {
    if (!page) return null;
    const g = editorialGrid(doc);
    const role = page.spreadRole || 'left';
    const insideOnRight = role !== 'right';
    const marginLeft = insideOnRight ? g.marginOutside : g.marginInside;
    const marginRight = insideOnRight ? g.marginInside : g.marginOutside;
    const cols = g.columns;
    const inner = Math.max(0, (page.width || 0) - marginLeft - marginRight);
    const colW = cols > 0 ? (inner - g.gutter * Math.max(0, cols - 1)) / cols : inner;
    const edges = [];
    let x = marginLeft;
    for (let i = 0; i < cols; i++) {
      edges.push(Math.round(x));
      edges.push(Math.round(x + colW));
      x += colW + g.gutter;
    }
    const baselines = [];
    for (let y = g.marginTop; y <= (page.height || 0) - g.marginBottom; y += g.baseline) {
      baselines.push(Math.round(y));
    }
    return {
      edges: edges,
      baselines: baselines,
      colW: colW,
      baseline: g.baseline,
      marginTop: g.marginTop,
      marginBottom: g.marginBottom,
      marginLeft: marginLeft,
      marginRight: marginRight,
    };
  }

  /** Compute visual spread box. Returns an object containing x, width. */
  function visualSpreadBox(block, pageWidth, spine) {
    const x = block && block.x || 0;
    const w = block && block.width || 0;
    const pw = pageWidth || 0;
    const gap = spine != null ? spine : SPREAD_SPINE;
    if (x >= pw) return { x: x + gap, width: w };
    if (x + w > pw) return { x: x, width: w + gap };
    return { x: x, width: w };
  }

  /** Compute spread span shift. Returns an object containing x, y, width, height. */
  function spreadSpanShift(block, pageWidth) {
    if (!block || !block.spreadSpan) return null;
    return {
      x: (block.x || 0) - (pageWidth || 0),
      y: block.y || 0,
      width: block.width || 0,
      height: block.height || 0,
    };
  }

  global.StudioData = {
    FORMATS: FORMATS,
    PAGE_PRESETS: PAGE_PRESETS,
    THEMES: THEMES,
    TEMPLATES: global.StudioCatalog ? StudioCatalog.TEMPLATES : TEMPLATES,
    SLOT_LABELS: SLOT_LABELS,
    DEFAULT_TEXT_STYLES: DEFAULT_TEXT_STYLES,
    DEFAULT_MASTERS: DEFAULT_MASTERS,
    createDocument: createDocument,
    createDocumentFromTemplate: createDocumentFromTemplate,
    applyTemplateContent: applyTemplateContent,
    enumerateTemplateSlots: enumerateTemplateSlots,
    enumerateSlotsFromDoc: enumerateSlotsFromDoc,
    applyTemplateToDocument: applyTemplateToDocument,
    finalizeNewDocument: finalizeNewDocument,
    needsOnboarding: needsOnboarding,
    createPage: page,
    createBlock: block,
    clonePage: clonePage,
    cloneBlock: cloneBlock,
    normalizeDocument: normalizeDocument,
    sortedBlocks: sortedBlocks,
    getEffectiveBlocks: getEffectiveBlocks,
    resolveBlockProps: resolveBlockProps,
    applyTextStyle: applyTextStyle,
    createMaster: createMaster,
    findBlockById: findBlockById,
    linkThread: linkThread,
    nextZIndex: nextZIndex,
    applyTheme: applyTheme,
    blockLabel: blockLabel,
    syncPageNumbers: syncPageNumbers,
    generateTocText: generateTocText,
    isTocBlock: isTocBlock,
    applyTocToDocument: applyTocToDocument,
    autoApplyTocIfEnabled: autoApplyTocIfEnabled,
    parseStoryPaste: parseStoryPaste,
    applyFoliosAll: applyFoliosAll,
    documentStats: documentStats,
    pageStats: pageStats,
    assignSpreadRole: assignSpreadRole,
    assignSpreadRoles: assignSpreadRoles,
    getSpreadPair: getSpreadPair,
    addTextStyle: addTextStyle,
    updateTextStyle: updateTextStyle,
    deleteTextStyle: deleteTextStyle,
    getMaster: getMaster,
    pagesUsingMaster: pagesUsingMaster,
    spreadRoleLabel: spreadRoleLabel,
    formatSpreadNavLabel: formatSpreadNavLabel,
    findOrCreateNextFrame: findOrCreateNextFrame,
    getThreadChain: getThreadChain,
    groupBlocks: groupBlocks,
    ungroupBlocks: ungroupBlocks,
    getBleedSize: getBleedSize,
    uid: uid,
    SPREAD_SPINE: SPREAD_SPINE,
    editorialGrid: editorialGrid,
    columnEdges: columnEdges,
    visualSpreadBox: visualSpreadBox,
    spreadSpanShift: spreadSpanShift,
  };
})(typeof window !== 'undefined' ? window : globalThis);
