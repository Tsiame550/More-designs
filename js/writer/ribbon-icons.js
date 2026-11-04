/**
 * Writer ribbon — pink SVG icon for every tool under every category.
 */
(/** Initialize the ribbon icons module in its private scope. */ function () {
  'use strict';

  /** Compute svg. */
  function svg(inner) {
    return (
      '<svg class="wr-tico-svg" viewBox="0 0 24 24" width="16" height="16" fill="none" ' +
      'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      inner +
      '</svg>'
    );
  }

  var ICONS = {
    paste: svg('<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/>'),
    cut: svg('<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12"/>'),
    copy: svg('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
    'format-painter': svg('<path d="M18 3v4H6V3"/><path d="M6 7h12v3a2 2 0 0 1-2 2h-2v7a2 2 0 0 1-4 0v-7H8a2 2 0 0 1-2-2V7z"/>'),
    'select-all': svg('<path d="M3 5h2M3 9h2M3 13h2M3 17h2M8 3v2M12 3v2M16 3v2M20 3v2M19 8h2M19 12h2M19 16h2M8 19v2M12 19v2M16 19v2"/><rect x="7" y="7" width="10" height="10" rx="1"/>'),
    delete: svg('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>'),
    bold: svg('<path d="M6 4h8a4 4 0 0 1 0 8H6z"/><path d="M6 12h9a4 4 0 0 1 0 8H6z"/>'),
    italic: svg('<line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/>'),
    underline: svg('<path d="M6 4v6a6 6 0 0 0 12 0V4"/><line x1="4" y1="20" x2="20" y2="20"/>'),
    strike: svg('<path d="M16 4H9a3 3 0 0 0 0 6h6a3 3 0 0 1 0 6H8"/><line x1="4" y1="12" x2="20" y2="12"/>'),
    sub: svg('<path d="M4 5h6l-6 10h6"/><path d="M15 19h5l-2.5-3.5A2.5 2.5 0 1 0 15 14"/>'),
    sup: svg('<path d="M4 19h6l-6-10h6"/><path d="M15 10h5l-2.5-3.5A2.5 2.5 0 1 0 15 5"/>'),
    color: svg('<path d="M4 20h16"/><path d="m6.5 15 5-11 5 11"/><path d="M8 11h7"/>'),
    highlight: svg('<path d="m9 11-6 6v3h9l3-3"/><path d="M22 12 12 2l-3 3 10 10z"/>'),
    ul: svg('<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1.2" fill="currentColor" stroke="none"/>'),
    ol: svg('<line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><path d="M4 6h1v4M4 10h2M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>'),
    'indent-less': svg('<polyline points="7 8 3 12 7 16"/><line x1="21" y1="12" x2="3" y2="12"/><line x1="21" y1="6" x2="11" y2="6"/><line x1="21" y1="18" x2="11" y2="18"/>'),
    'indent-more': svg('<polyline points="17 8 21 12 17 16"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="13" y2="6"/><line x1="3" y1="18" x2="13" y2="18"/>'),
    left: svg('<line x1="17" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="17" y1="18" x2="3" y2="18"/>'),
    center: svg('<line x1="18" y1="10" x2="6" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="18" y1="18" x2="6" y2="18"/>'),
    right: svg('<line x1="21" y1="10" x2="7" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="21" y1="18" x2="7" y2="18"/>'),
    justify: svg('<line x1="21" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="21" y1="18" x2="3" y2="18"/>'),
    normal: svg('<path d="M4 6h16M4 12h16M4 18h10"/>'),
    h1: svg('<path d="M4 5v14M12 5v14M4 12h8"/><path d="M17 19V9l-2 2"/>'),
    h2: svg('<path d="M4 5v14M12 5v14M4 12h8"/><path d="M21 12h-4a2 2 0 0 1 0-4h1a2 2 0 0 1 2 2v6h-5"/>'),
    h3: svg('<path d="M4 5v14M12 5v14M4 12h8"/><path d="M18 9h3a2 2 0 1 1 0 4h-2a2 2 0 1 1 0 4h3"/>'),
    table: svg('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>'),
    chart: svg('<path d="M3 3v18h18"/><path d="M7 14v4M12 10v8M17 6v12"/>'),
    link: svg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'),
    code: svg('<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>'),
    image: svg('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>'),
    rewrite: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
    customize: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
    summarize: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>'),
    translate: svg('<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12M7 2v3"/><path d="M22 22l-5-10-5 10M14 18h6"/>'),
    templates: svg('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>'),
    commands: svg('<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>'),
    qr: svg('<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v6M14 20h3"/>'),
    barcode: svg('<path d="M3 5v14M6 5v14M8 5v14M12 5v14M14 5v14M18 5v14M21 5v14"/>'),
    stamp: svg('<path d="M12 3v8"/><circle cx="12" cy="14" r="2"/><path d="M5 21h14M7 17h10"/>'),
    sign: svg('<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>'),
    field: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h6M7 14h10"/>'),
    ocr: svg('<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>'),
    docx: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h4"/>'),
    markdown: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 16l2-4 2 4M14 12v4"/>'),
    'edit-photolab': svg('<path d="M12 3a6 6 0 0 0-6 6c0 4 6 10 6 10s6-6 6-10a6 6 0 0 0-6-6z"/><circle cx="12" cy="9" r="2"/>'),
    'cols-1': svg('<rect x="6" y="3" width="12" height="18" rx="1"/>'),
    'cols-2': svg('<rect x="3" y="3" width="8" height="18" rx="1"/><rect x="13" y="3" width="8" height="18" rx="1"/>'),
    'cols-3': svg('<rect x="2" y="3" width="5" height="18" rx="1"/><rect x="9.5" y="3" width="5" height="18" rx="1"/><rect x="17" y="3" width="5" height="18" rx="1"/>'),
    break: svg('<path d="M4 7h16M4 17h16M12 7v10"/>'),
    'column-break': svg('<path d="M8 3v18M16 3v18M4 12h16"/>'),
    'section-break': svg('<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="12" r="1.5" fill="currentColor" stroke="none"/>'),
    'diff-first': svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h2M8 17h8"/>'),
    toc: svg('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
    footnote: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M10 17v-4"/><circle cx="10" cy="11" r="1" fill="currentColor" stroke="none"/>'),
    xref: svg('<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>'),
    cite: svg('<path d="M3 21c3 0 7-1 7-8V5"/><path d="M14 21c3 0 7-1 7-8V5"/>'),
    'merge-field': svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 12h10M12 9v6"/>'),
    'merge-recipients': svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>'),
    'merge-preview': svg('<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>'),
    'merge-finish': svg('<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>'),
    find: svg('<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>'),
    'find-next': svg('<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><polyline points="11 8 14 11 11 14"/>'),
    'find-prev': svg('<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><polyline points="11 14 8 11 11 8"/>'),
    'comment-mode': svg('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'),
    'comment-prev': svg('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><polyline points="14 9 10 12 14 15"/>'),
    'comment-next': svg('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><polyline points="10 9 14 12 10 15"/>'),
    'comments-panel': svg('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 10h8M8 14h5"/>'),
    proof: svg('<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'),
    'proof-fix': svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/><path d="M9 11l2 2"/>'),
    'proof-clear': svg('<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>'),
    'track-mode': svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
    'lock-section': svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
    'suggest-delete': svg('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>'),
    'suggest-replace': svg('<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>'),
    'suggest-insert': svg('<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>'),
    'sug-prev': svg('<polyline points="15 18 9 12 15 6"/>'),
    'sug-next': svg('<polyline points="9 18 15 12 9 6"/>'),
    'sug-accept': svg('<polyline points="20 6 9 17 4 12"/>'),
    'sug-reject': svg('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'),
    'sug-accept-all': svg('<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>'),
    'sug-reject-all': svg('<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>'),
    shorten: svg('<path d="M4 12h16"/><path d="m8 8-4 4 4 4"/><path d="m16 8 4 4-4 4"/>'),
    expand: svg('<path d="M4 12h16"/><path d="m14 8 4 4-4 4"/><path d="m10 8-4 4 4 4"/>'),
    clean: svg('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>'),
    improve: svg('<polygon points="12 2 15 8.5 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 9 8.5"/>'),
    coach: svg('<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>'),
    research: svg('<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><path d="M11 8v6M8 11h6"/>'),
    brand: svg('<path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>'),
    'page-size': svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>'),
    'page-orient': svg('<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M9 18h6"/>'),
    margins: svg('<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="7" y="7" width="10" height="10" rx="1"/>'),
    'page-bg': svg('<circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 0 1 0 20z" fill="currentColor" stroke="none" opacity=".35"/>'),
    columns: svg('<rect x="3" y="3" width="7" height="18" rx="1"/><rect x="14" y="3" width="7" height="18" rx="1"/>'),
    header: svg('<path d="M4 4h16v4H4zM4 12h16M4 16h10"/>'),
    pagenum: svg('<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M9 18h6"/>'),
    focus: svg('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'),
    outline: svg('<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h1M3 12h1M3 18h1"/>'),
    ship: svg('<path d="M12 2v6l3 2-3 6 8-4-2-4"/><path d="M5 22h14M7 16l-2 6M17 16l2 6"/>'),
    font: svg('<path d="m4 20 8-16 8 16"/><path d="M8.5 12h7"/>'),
    size: svg('<path d="M4 20V4h4v16zM12 20V8h4v12z"/>'),
    generic: svg('<rect x="4" y="4" width="16" height="16" rx="2"/>'),
    undo: svg('<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6.36 2.64L3 13"/>'),
    redo: svg('<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6.36 2.64L21 13"/>'),
  };

  var ID_MAP = {
    'home-img-file': 'image',
    'img-file': 'image',
    'ocr-file': 'ocr',
    'docx-file': 'docx',
    'md-file': 'markdown',
    'home-translate': 'translate',
    'home-templates': 'templates',
    'home-commands': 'commands',
    'btn-edit-photolab': 'edit-photolab',
    'btn-research': 'research',
    'btn-translate': 'translate',
    'design-brand': 'brand',
    'view-focus': 'focus',
    'view-outline': 'outline',
    'view-ship': 'ship',
    'font-select': 'font',
    'size-select': 'size',
    'page-size': 'page-size',
    'page-orient': 'page-orient',
    'margin-in': 'margins',
    'page-bg': 'page-bg',
    'page-cols': 'columns',
    'chk-header': 'header',
    'chk-pagenum': 'pagenum',
    'chk-diff-first': 'diff-first',
  };

  /** Compute icon key. */
  function iconKey(el) {
    if (el.getAttribute('data-customize')) return 'customize';
    if (el.getAttribute('data-icon')) return el.getAttribute('data-icon');
    if (el.getAttribute('data-cmd')) return el.getAttribute('data-cmd');
    if (el.getAttribute('data-intel')) return el.getAttribute('data-intel');
    if (el.id && ID_MAP[el.id]) return ID_MAP[el.id];
    if (el.id) return el.id;
    var input = el.querySelector && el.querySelector('input[type="file"],input[type="checkbox"],select,input[type="color"]');
    if (input && input.id && ID_MAP[input.id]) return ID_MAP[input.id];
    return 'generic';
  }

  /** Compute icon html. */
  function iconHtml(key) {
    return ICONS[key] || ICONS.generic;
  }

  /** Compute label text. Returns the result of replace.trim. */
  function labelText(el) {
    if (el.getAttribute('title')) return el.getAttribute('title');
    var clone = el.cloneNode(true);
    clone.querySelectorAll('input,select,svg,.wr-tico,.wr-tico-svg,.wr-style-preview').forEach(/** Apply n.remove to this entry. */ function (n) {
      n.remove();
    });
    return (clone.textContent || '').replace(/\s+/g, ' ').trim();
  }

  /** Compute enhance button. */
  function enhanceButton(el) {
    if (!el || el.classList.contains('wr-iconized')) return;
    if (el.classList.contains('wr-sr')) return;
    if (el.classList.contains('wr-tool-pen') || el.getAttribute('data-customize')) {
      el.classList.add('wr-iconized', 'wr-ticon-btn');
      el.innerHTML = '<span class="wr-tico">' + iconHtml('customize') + '</span>';
      return;
    }
    if (el.closest && el.closest('.wr-tabs')) return;

    // Style cards: AaBbCc + name only — never wr-ticon-btn (it forces height:auto and overlaps).
    if (el.classList.contains('wr-style-card')) {
      el.classList.add('wr-iconized');
      return;
    }

    el.classList.add('wr-iconized', 'wr-ticon-btn');
    var key = iconKey(el);
    var ico = iconHtml(key);

    if (el.classList.contains('wr-rbig')) {
      var stackLabel = labelText(el) || 'Paste';
      if (stackLabel.toLowerCase() === 'paste') stackLabel = 'Paste';
      el.innerHTML = '<span class="wr-tico wr-tico-lg">' + ico + '</span><span class="wr-tlabel">' + stackLabel + '</span>';
      return;
    }

    var fileInput = el.tagName === 'LABEL' ? el.querySelector('input[type="file"]') : null;
    var text = labelText(el);
    if (!text && el.getAttribute('aria-label')) text = el.getAttribute('aria-label');
    if (!text) text = key;

    if (fileInput) {
      el.innerHTML = '';
      var tico = document.createElement('span');
      tico.className = 'wr-tico';
      tico.innerHTML = ico;
      var tlab = document.createElement('span');
      tlab.className = 'wr-tlabel';
      tlab.textContent = text || 'File';
      el.appendChild(tico);
      el.appendChild(tlab);
      el.appendChild(fileInput);
      return;
    }

    // Compact font / paragraph icon-only (title provides name)
    var iconOnly = el.closest('.wr-ricons, .wr-paragrid, .wr-rstack') && !el.classList.contains('wr-rbig');
    if (iconOnly && (el.closest('.wr-paragrid') || el.closest('.wr-ricons') && el.matches('[data-cmd="bold"],[data-cmd="italic"],[data-cmd="underline"],[data-cmd="strike"],[data-cmd="sub"],[data-cmd="sup"],[data-cmd="color"],[data-cmd="highlight"]'))) {
      el.innerHTML = '<span class="wr-tico">' + ico + '</span>';
      if (!el.getAttribute('aria-label') && el.getAttribute('title')) {
        el.setAttribute('aria-label', el.getAttribute('title'));
      }
      return;
    }

    if (iconOnly && el.closest('.wr-paragrid')) {
      el.innerHTML = '<span class="wr-tico">' + ico + '</span>';
      if (!el.getAttribute('aria-label') && el.getAttribute('title')) {
        el.setAttribute('aria-label', el.getAttribute('title'));
      }
      return;
    }

    if (el.closest('.wr-rstack')) {
      var short = text;
      if (/format\s*painter/i.test(short)) short = 'Paint';
      if (/select\s*all/i.test(short)) short = 'Select';
      el.innerHTML = '<span class="wr-tico">' + ico + '</span><span class="wr-tlabel">' + short + '</span>';
      return;
    }

    el.innerHTML = '<span class="wr-tico">' + ico + '</span><span class="wr-tlabel">' + text + '</span>';
  }

  /** Compute enhance field label. */
  function enhanceFieldLabel(lab) {
    if (!lab || lab.classList.contains('wr-iconized')) return;
    if (lab.classList.contains('file-btn')) return;
    lab.classList.add('wr-iconized', 'wr-ticon-field');
    var key = iconKey(lab);
    var ico = iconHtml(key);
    var tico = document.createElement('span');
    tico.className = 'wr-tico';
    tico.innerHTML = ico;
    lab.insertBefore(tico, lab.firstChild);
  }

  /** Compute enhance ribbon. */
  function enhanceRibbon() {
    var root = document.querySelector('.wr-ribbon');
    if (!root) return;

    root.querySelectorAll('.toolbar button, .toolbar .file-btn').forEach(enhanceButton);
    root.querySelectorAll('.toolbar label.field, .toolbar label.wr-check, .toolbar label.wr-inline').forEach(enhanceFieldLabel);

    // Font / size selects: wrap with icon chip if not already
    root.querySelectorAll('#font-select, #size-select').forEach(/** Update wrap.className, wrap.innerHTML from root.querySelectorAll. */ function (sel) {
      if (sel.parentElement && sel.parentElement.classList.contains('wr-ticon-select')) return;
      var wrap = document.createElement('span');
      wrap.className = 'wr-ticon-select';
      var key = iconKey(sel);
      wrap.innerHTML = '<span class="wr-tico">' + iconHtml(key) + '</span>';
      sel.parentNode.insertBefore(wrap, sel);
      wrap.appendChild(sel);
    });
  }

  /** Initialize the supplied value. */
  function init() {
    enhanceRibbon();
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ICONS: ICONS, iconKey: iconKey, enhanceRibbon: enhanceRibbon, init: init };
  }
  globalThis.WriterRibbonIcons = { ICONS: ICONS, enhanceRibbon: enhanceRibbon, init: init };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})();
