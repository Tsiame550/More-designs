/**
 * ean13.js — EAN-13 / UPC-A bars for a newsstand cover.
 * Quiet zone is empty modules on both sides. The SVG background stays white.
 */
(/** Initialize the ean13 module in its private scope. */ function (global) {
  'use strict';

  const L = [
    '0001101', '0011001', '0010011', '0111101', '0100011',
    '0110001', '0101111', '0111011', '0110111', '0001011',
  ];
  const G = [
    '0100111', '0110011', '0011011', '0100001', '0011101',
    '0111001', '0000101', '0010001', '0001001', '0010111',
  ];
  const R = L.map(/** Replace the supplied value. */ function (code) {
    return code.replace(/0/g, 'x').replace(/1/g, '0').replace(/x/g, '1');
  });
  const PARITY = [
    'LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG',
    'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL',
  ];

  /** Compute digits only. Returns the transformed text. */
  function digitsOnly(value) {
    return String(value == null ? '' : value).replace(/\D/g, '');
  }

  /** Check digit. Returns the result of String. */
  function checkDigit(d12) {
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      const n = d12.charCodeAt(i) - 48;
      sum += (i % 2 === 0) ? n : n * 3;
    }
    return String((10 - (sum % 10)) % 10);
  }

  /** Compute pad12. Returns the result of slice. */
  function pad12(d) {
    return (d + '000000000000').slice(0, 12);
  }

  /** Normalize value and format. */
  function normalize(value, format) {
    let d = digitsOnly(value);
    if (format === 'upca') {
      if (d.length >= 12) d = d.slice(0, 12);
      else d = (d + '00000000000').slice(0, 11);
      const data = d.length === 12 ? d.slice(0, 11) : d;
      const body = pad12('0' + data);
      return body.slice(0, 12) + checkDigit(body.slice(0, 12));
    }
    if (d.length >= 13) {
      const body = d.slice(0, 12);
      const given = d.charAt(12);
      return body + (given === checkDigit(body) ? given : checkDigit(body));
    }
    const body = pad12(d);
    return body + checkDigit(body);
  }

  /** Encode d13. Returns bits. */
  function encode(d13) {
    const first = d13.charCodeAt(0) - 48;
    const parity = PARITY[first] || PARITY[0];
    let bits = '101';
    for (let i = 0; i < 6; i++) {
      const n = d13.charCodeAt(i + 1) - 48;
      bits += parity.charAt(i) === 'G' ? G[n] : L[n];
    }
    bits += '01010';
    for (let i = 0; i < 6; i++) {
      bits += R[d13.charCodeAt(i + 7) - 48];
    }
    bits += '101';
    return bits;
  }

  /** Render svg. */
  function renderSvg(value, opts) {
    opts = opts || {};
    const format = opts.format === 'upca' ? 'upca' : 'ean13';
    const code = normalize(value, format);
    const bits = encode(code);
    const quiet = 9;
    const modules = new Array(quiet + 1).join('0') + bits + new Array(quiet + 1).join('0');
    const barH = 52;
    const h = 68;
    const w = modules.length;
    let bars = '';
    for (let i = 0; i < modules.length; i++) {
      if (modules.charAt(i) !== '1') continue;
      const inBits = i - quiet;
      const guard = inBits < 3 || (inBits >= 45 && inBits < 50) || inBits >= 92;
      bars += '<rect x="' + i + '" y="0" width="1" height="' + (guard ? barH + 6 : barH) + '" fill="#111111"/>';
    }
    const label = format === 'upca' ? code.slice(1) : code;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Barcode ' + label + '">' +
      '<rect width="' + w + '" height="' + h + '" fill="#ffffff"/>' +
      bars +
      '<text x="' + (w / 2) + '" y="' + (h - 2) + '" text-anchor="middle" font-size="11" font-family="ui-sans-serif, sans-serif" fill="#111111">' + label + '</text>' +
      '</svg>';
  }

  global.MoreEan = {
    checkDigit: checkDigit,
    normalize: normalize,
    encode: encode,
    renderSvg: renderSvg,
  };
})(typeof window !== 'undefined' ? window : globalThis);

if (typeof module !== 'undefined' && module.exports) {
  module.exports = (typeof window !== 'undefined' ? window : globalThis).MoreEan;
}
