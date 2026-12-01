/**
 * writer/barcode.js — Code 128B SVG barcodes. No network.
 */
const WriterBarcode = (/** Initialize the barcode module in its private scope. */ () => {
  'use strict';

  /* 0–102 data, 103 StartA, 104 StartB, 105 StartC, 106 Stop (13 modules) */
  const PAT = [
    '11011001100', '11001101100', '11001100110', '10010011000', '10010001100',
    '10001001100', '10011001000', '10011000100', '10001100100', '11001001000',
    '11001000100', '11000100100', '10110011100', '10011011100', '10011001110',
    '10111001100', '10011101100', '10011100110', '11001110010', '11001011100',
    '11001001110', '11011100100', '11001110100', '11101101110', '11101001100',
    '11100101100', '11100100110', '11101100100', '11100110100', '11100110010',
    '11011011000', '11011000110', '11000110110', '10100011000', '10001011000',
    '10001000110', '10110001000', '10001101000', '10001100010', '11010001000',
    '11000101000', '11000100010', '10110111000', '10110001110', '10001101110',
    '10111011000', '10111000110', '10001110110', '11101110110', '11010001110',
    '11000101110', '11011101000', '11011100010', '11011101110', '11101011000',
    '11101000110', '11100010110', '11101101000', '11101100010', '11100011010',
    '11101111010', '11001000010', '11110001010', '10100110000', '10100001100',
    '10010110000', '10010000110', '10000101100', '10000100110', '10110010000',
    '10110000100', '10011010000', '10011000010', '10000110100', '10000110010',
    '11000010010', '11001010000', '11110111010', '11000010100', '10001111010',
    '10100111100', '10010111100', '10010011110', '10111100100', '10011110100',
    '10011110010', '11110100100', '11110010100', '11110010010', '11011011110',
    '11011110110', '11110110110', '10101111000', '10100011110', '10001011110',
    '10111101000', '10111100010', '11110101000', '11110100010', '10111011110',
    '10111101110', '11101011110', '11110101110', '11010000100', '11010010000',
    '11010011100', '11000111010',
  ];

  const START_B = 104;
  const STOP = 106;
  const MAX_LEN = 48;

  /** Compute code of. */
  function codeOf(ch) {
    const c = ch.charCodeAt(0);
    if (c >= 32 && c <= 127) return c - 32;
    return -1;
  }

  /** Sanitize text. */
  function sanitize(text) {
    let s = String(text || '').slice(0, MAX_LEN);
    let out = '';
    for (let i = 0; i < s.length; i++) {
      if (codeOf(s[i]) >= 0) out += s[i];
      else out += '?';
    }
    return out || '0';
  }

  /** Encode text. Returns an object containing value, codes, bits. */
  function encode(text) {
    const value = sanitize(text);
    const codes = [START_B];
    for (let i = 0; i < value.length; i++) codes.push(codeOf(value[i]));
    let sum = START_B;
    for (let i = 1; i < codes.length; i++) sum += codes[i] * i;
    codes.push(sum % 103);
    codes.push(STOP);
    let bits = '';
    codes.forEach(/** Update bits from codes. */ function (c) { bits += PAT[c]; });
    bits += '11';
    return { value: value, codes: codes, bits: bits };
  }

  /** Convert to svg. Returns an object containing svg, value, width, height, format. */
  function toSvg(text, opts) {
    opts = opts || {};
    const enc = encode(text);
    const barW = Math.max(1, Math.min(4, Number(opts.barWidth) || 2));
    const height = Math.max(24, Math.min(120, Number(opts.height) || 64));
    const quiet = barW * 10;
    const width = quiet * 2 + enc.bits.length * barW;
    const showText = opts.showText !== false;
    const textH = showText ? 14 : 0;
    const svgH = height + textH + 4;
    let bars = '';
    let x = quiet;
    for (let i = 0; i < enc.bits.length; i++) {
      if (enc.bits[i] === '1') {
        bars += '<rect x="' + x + '" y="0" width="' + barW + '" height="' + height + '" fill="#111827"/>';
      }
      x += barW;
    }
    const label = showText
      ? '<text x="' + (width / 2) + '" y="' + (height + 12) +
        '" text-anchor="middle" font-family="Inter,monospace" font-size="11" fill="#374151">' +
        esc(enc.value) + '</text>'
      : '';
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + svgH +
      '" viewBox="0 0 ' + width + ' ' + svgH + '" role="img" aria-label="Barcode ' + esc(enc.value) + '">' +
      '<rect width="100%" height="100%" fill="#fff"/>' + bars + label + '</svg>';
    return { svg: svg, value: enc.value, width: width, height: svgH, format: 'code128' };
  }

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  return { encode: encode, toSvg: toSvg, sanitize: sanitize, MAX_LEN: MAX_LEN };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterBarcode = WriterBarcode;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterBarcode;
