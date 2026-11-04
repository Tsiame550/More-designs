/**
 * writer/fonts.js — Font families Microsoft Word lists, and point sizes you can type.
 *
 * The menu is the Windows + Office set Word shows (Aptos, Calibri, Cambria,
 * Times New Roman, and the rest). Fonts installed on this computer are added
 * on the first open of the menu, which is the same set Word reads.
 */
const WriterFonts = (/** Initialize the fonts module in its private scope. */ () => {
  'use strict';

  const WORD_FONTS = [
    'Abadi MT', 'Agency FB', 'Algerian',
    'Aptos', 'Aptos Display', 'Aptos Narrow', 'Aptos Serif',
    'Arial', 'Arial Black', 'Arial Narrow', 'Arial Rounded MT Bold',
    'Bahnschrift', 'Baskerville Old Face', 'Bauhaus 93', 'Bell MT',
    'Berlin Sans FB', 'Bernard MT Condensed', 'Blackadder ITC',
    'Bodoni MT', 'Bodoni MT Black', 'Bodoni MT Condensed',
    'Book Antiqua', 'Bookman Old Style', 'Bradley Hand ITC',
    'Britannic Bold', 'Broadway', 'Brush Script MT',
    'Calibri', 'Calibri Light', 'Californian FB', 'Calisto MT',
    'Cambria', 'Cambria Math', 'Candara', 'Candara Light',
    'Castellar', 'Centaur', 'Century', 'Century Gothic', 'Century Schoolbook',
    'Chiller', 'Colonna MT', 'Comic Sans MS', 'Consolas', 'Constantia',
    'Cooper Black', 'Copperplate Gothic Bold', 'Copperplate Gothic Light',
    'Corbel', 'Corbel Light', 'Courier New', 'Curlz MT',
    'Dubai', 'Ebrima', 'Edwardian Script ITC', 'Elephant', 'Engravers MT',
    'Eras Bold ITC', 'Eras Demi ITC', 'Eras Light ITC', 'Eras Medium ITC',
    'Felix Titling', 'Footlight MT Light', 'Forte',
    'Franklin Gothic Book', 'Franklin Gothic Demi', 'Franklin Gothic Demi Cond',
    'Franklin Gothic Heavy', 'Franklin Gothic Medium',
    'Freestyle Script', 'French Script MT',
    'Gabriola', 'Gadugi', 'Garamond', 'Georgia', 'Gigi',
    'Gill Sans MT', 'Gill Sans MT Condensed', 'Gill Sans MT Ext Condensed Bold',
    'Gloucester MT Extra Condensed', 'Goudy Old Style', 'Goudy Stout',
    'Haettenschweiler', 'Harlow Solid Italic', 'Harrington', 'High Tower Text',
    'Impact', 'Imprint MT Shadow', 'Informal Roman', 'Ink Free',
    'Javanese Text', 'Jokerman', 'Juice ITC',
    'Kristen ITC', 'Kunstler Script',
    'Leelawadee UI',
    'Lucida Bright', 'Lucida Calligraphy', 'Lucida Console', 'Lucida Fax',
    'Lucida Handwriting', 'Lucida Sans', 'Lucida Sans Typewriter', 'Lucida Sans Unicode',
    'Magneto', 'Maiandra GD', 'Malgun Gothic', 'Matura MT Script Capitals',
    'Microsoft Himalaya', 'Microsoft JhengHei', 'Microsoft New Tai Lue',
    'Microsoft PhagsPa', 'Microsoft Sans Serif', 'Microsoft Tai Le',
    'Microsoft YaHei', 'Microsoft Yi Baiti',
    'Mistral', 'Modern No. 20', 'Mongolian Baiti', 'Monotype Corsiva',
    'MS Gothic', 'MS Reference Sans Serif', 'MT Extra', 'MV Boli', 'Myanmar Text',
    'Niagara Engraved', 'Niagara Solid', 'Nirmala UI',
    'OCR A Extended', 'Old English Text MT', 'Onyx',
    'Palace Script MT', 'Palatino Linotype', 'Papyrus', 'Parchment',
    'Perpetua', 'Perpetua Titling MT', 'Playbill', 'Poor Richard', 'Pristina',
    'Rage Italic', 'Ravie',
    'Rockwell', 'Rockwell Condensed', 'Rockwell Extra Bold',
    'Script MT Bold',
    'Segoe Print', 'Segoe Script', 'Segoe UI', 'Segoe UI Black', 'Segoe UI Emoji',
    'Segoe UI Historic', 'Segoe UI Light', 'Segoe UI Semibold', 'Segoe UI Semilight',
    'Segoe UI Symbol', 'Showcard Gothic',
    'Sitka Banner', 'Sitka Display', 'Sitka Heading', 'Sitka Small',
    'Sitka Subheading', 'Sitka Text',
    'Snap ITC', 'Stencil', 'Sylfaen', 'Symbol',
    'Tahoma', 'Tempus Sans ITC', 'Times New Roman', 'Trebuchet MS',
    'Tw Cen MT', 'Tw Cen MT Condensed',
    'Verdana', 'Viner Hand ITC', 'Vivaldi', 'Vladimir Script',
    'Webdings', 'Wide Latin', 'Wingdings', 'Wingdings 2', 'Wingdings 3',
    'Yu Gothic',
  ];

  /** The sizes Word offers in the box. Any other point size from 1 to 1638 can be typed. */
  const WORD_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];

  const SELECTS = ['font-select', 'st-font', 'tbl-font'];
  let installed = [];
  let installStarted = false;

  /** Compute css name. */
  function cssName(name) {
    if (/^[A-Za-z][A-Za-z0-9-]*$/.test(name)) return name;
    return '"' + String(name).replace(/"/g, '') + '"';
  }

  /** Compute generic. */
  function generic(name) {
    const n = String(name || '').toLowerCase();
    if (/courier|consolas|lucida console|typewriter|ocr a/.test(n)) return 'monospace';
    if (/script|vivaldi|vladimir|mistral|corsiva|calligraphy|handwriting|chiller|freestyle|kunstler|blackadder|pristina|rage|vivaldi|ink free|segoe print|brush|french script|edwardian|palace script|viner|tempus|kristen|juice|curlz|forte|harlow|magneto|matura|old english|parchment/.test(n)) return 'cursive';
    if (/times|georgia|cambria|garamond|palatino|constantia|antiqua|schoolbook|bodoni|perpetua|rockwell|sitka|baskerville|centaur|calisto|californian|elephant|footlight|high tower|poor richard|imprint|nirmala|sylfaen|aptos serif|bell mt|bookman|century$|cooper|castellar|colonna|felix|gloucester|goudy|haettenschweiler|onyx|playbill|showcard|wide latin|algerian|bernard/.test(n)) return 'serif';
    return 'sans-serif';
  }

  /** Compute stack. */
  function stack(name) {
    return cssName(name) + ', ' + generic(name);
  }

  /** Compute label of. */
  function labelOf(value) {
    const raw = String(value || '').split(',')[0].trim().replace(/^["']|["']$/g, '');
    return raw || 'Calibri';
  }

  /** Compute names. Returns out. */
  function names() {
    const seen = {};
    const out = [];
    WORD_FONTS.concat(installed).forEach(/** Update seen.name from WORD_FONTS.concat. */ function (name) {
      if (!name || seen[name]) return;
      seen[name] = 1;
      out.push(name);
    });
    out.sort(/** Compute locale compare. */ function (a, b) { return a.localeCompare(b); });
    return out;
  }

  /** Compute fill select. */
  function fillSelect(el) {
    if (!el) return;
    const current = el.value;
    const list = names();
    el.innerHTML = '';
    list.forEach(/** Update opt.value, opt.textContent, opt.style.fontFamily from list. */ function (name) {
      const opt = document.createElement('option');
      opt.value = stack(name);
      opt.textContent = name;
      opt.style.fontFamily = stack(name);
      el.appendChild(opt);
    });
    const preferred = current || stack('Calibri');
    el.value = preferred;
    if (el.value !== preferred) {
      const opt = document.createElement('option');
      opt.value = preferred;
      opt.textContent = labelOf(preferred);
      opt.style.fontFamily = preferred;
      el.appendChild(opt);
      el.value = preferred;
    }
  }

  /** Compute fill all. */
  function fillAll() {
    if (typeof document === 'undefined') return;
    SELECTS.forEach(/** Apply fillSelect and document.getElementById to this entry. */ function (id) { fillSelect(document.getElementById(id)); });
  }

  /** Add installed. Returns the result of window.queryLocalFonts.then.catch. */
  function addInstalled() {
    if (installStarted || typeof window === 'undefined' || !window.queryLocalFonts) {
      return Promise.resolve(installed);
    }
    installStarted = true;
    return window.queryLocalFonts().then(/** Reuse installed. */ function (fonts) {
      const extra = [];
      const seen = {};
      WORD_FONTS.forEach(/** Update seen.name from WORD_FONTS. */ function (name) { seen[name] = 1; });
      (fonts || []).forEach(/** Update seen.name from the current entry. */ function (font) {
        const name = font && font.family;
        if (!name || seen[name]) return;
        seen[name] = 1;
        extra.push(name);
      });
      installed = extra;
      fillAll();
      return installed;
    }).catch(/** Handle a rejected add installed operation. */ function () {
      installStarted = false;
      return installed;
    });
  }

  /** Word accepts 1–1638 points, including halves such as 10.5. */
  function parseSize(raw) {
    const n = parseFloat(String(raw == null ? '' : raw).trim().replace(',', '.'));
    if (!isFinite(n)) return null;
    const clamped = Math.min(1638, Math.max(1, n));
    return Math.round(clamped * 10) / 10;
  }

  /** Compute boot. */
  function boot() {
    fillAll();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }

  return {
    WORD_FONTS: WORD_FONTS,
    WORD_SIZES: WORD_SIZES,
    stack: stack,
    labelOf: labelOf,
    names: names,
    fillSelect: fillSelect,
    fillAll: fillAll,
    addInstalled: addInstalled,
    parseSize: parseSize,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterFonts = WriterFonts;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterFonts;
