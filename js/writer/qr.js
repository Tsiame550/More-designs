/**
 * writer/qr.js — Byte-mode QR (ECC M, versions 1 to 8). No network.
 */
const WriterQR = (/** Initialize the qr module in its private scope. */ () => {
  'use strict';

  const EXP = new Array(512);
  const LOG = new Array(256);
  (/** Initialize the qr module in its private scope. */ function () {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();

  /** Compute mul. Returns from EXP. */
  function mul(a, b) {
    if (!a || !b) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  const ECC = [0, 10, 16, 26, 36, 48, 64, 72, 88];
  const BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4];
  const DATA = [0, 16, 28, 44, 64, 86, 108, 124, 154];
  const ALIGN = [
    [],
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
  ];

  /** Compute rs poly. Returns poly. */
  function rsPoly(ec) {
    let poly = [1];
    for (let i = 0; i < ec; i++) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= mul(poly[j], EXP[i]);
        next[j + 1] ^= poly[j];
      }
      poly = next;
    }
    return poly;
  }

  /** Compute rs encode. Returns the result of out.slice. */
  function rsEncode(data, ec) {
    const poly = rsPoly(ec);
    const out = data.slice().concat(new Array(ec).fill(0));
    for (let i = 0; i < data.length; i++) {
      const coef = out[i];
      if (!coef) continue;
      for (let j = 0; j < poly.length; j++) out[i + j] ^= mul(poly[j], coef);
    }
    return out.slice(data.length);
  }

  /** Compute bits push. */
  function bitsPush(arr, val, n) {
    for (let i = n - 1; i >= 0; i--) arr.push((val >> i) & 1);
  }

  /** Choose version. */
  function chooseVersion(len) {
    for (let v = 1; v <= 8; v++) {
      const cap = DATA[v] - 2;
      const need = 2 + 1 + (v >= 10 ? 2 : 1) + len + 1;
      if (need <= cap) return v;
    }
    return 8;
  }

  /** Encode data. Returns interleaved. */
  function encodeData(text, version) {
    const bytes = [];
    for (let i = 0; i < text.length; i++) bytes.push(text.charCodeAt(i) & 255);
    if (bytes.length > DATA[version] - 3) bytes.length = DATA[version] - 3;
    const bits = [];
    bitsPush(bits, 0x4, 4);
    bitsPush(bits, bytes.length, version >= 10 ? 16 : 8);
    bytes.forEach(/** Apply bitsPush to this entry. */ function (b) { bitsPush(bits, b, 8); });
    bitsPush(bits, 0, 4);
    while (bits.length % 8) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let v = 0;
      for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
      data.push(v);
    }
    const pad = DATA[version];
    let k = 0;
    while (data.length < pad) {
      data.push(k % 2 ? 0x11 : 0xec);
      k++;
    }
    data.length = pad;
    const nBlocks = BLOCKS[version];
    const ec = ECC[version];
    const shortLen = Math.floor(pad / nBlocks);
    const longCount = pad % nBlocks;
    const blocks = [];
    let offset = 0;
    for (let i = 0; i < nBlocks; i++) {
      const n = shortLen + (i >= nBlocks - longCount ? 1 : 0);
      const chunk = data.slice(offset, offset + n);
      offset += n;
      blocks.push({ data: chunk, ecc: rsEncode(chunk, ec) });
    }
    const interleaved = [];
    const maxD = Math.max.apply(null, blocks.map(/** Select b.data.length. */ function (b) { return b.data.length; }));
    for (let i = 0; i < maxD; i++) {
      blocks.forEach(/** Collect this entry in interleaved. */ function (b) { if (i < b.data.length) interleaved.push(b.data[i]); });
    }
    for (let i = 0; i < ec; i++) {
      blocks.forEach(/** Collect this entry in interleaved. */ function (b) { interleaved.push(b.ecc[i]); });
    }
    return interleaved;
  }

  /** Compute size of. */
  function sizeOf(v) { return 21 + 4 * (v - 1); }

  /** Compute place finders. */
  function placeFinders(mod, size) {
    /** Compute finder. */
    function finder(x, y) {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = y + r;
          const cc = x + c;
          if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
          const dark = (r >= 0 && r <= 6 && (c === 0 || c === 6))
            || (c >= 0 && c <= 6 && (r === 0 || r === 6))
            || (r >= 2 && r <= 4 && c >= 2 && c <= 4);
          mod[rr][cc] = dark ? 1 : 0;
        }
      }
    }
    finder(0, 0);
    finder(size - 7, 0);
    finder(0, size - 7);
  }

  /** Compute place timing. */
  function placeTiming(mod, size) {
    for (let i = 8; i < size - 8; i++) {
      mod[6][i] = i % 2 ? 0 : 1;
      mod[i][6] = i % 2 ? 0 : 1;
    }
  }

  /** Compute place align. */
  function placeAlign(mod, version) {
    const pos = ALIGN[version];
    for (let i = 0; i < pos.length; i++) {
      for (let j = 0; j < pos.length; j++) {
        const r = pos[i];
        const c = pos[j];
        if ((r < 10 && c < 10) || (r < 10 && c > sizeOf(version) - 11) || (r > sizeOf(version) - 11 && c < 10)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            mod[r + dr][c + dc] = dark ? 1 : 0;
          }
        }
      }
    }
  }

  /** Compute reserved. Returns r. */
  function reserved(size, version) {
    const r = [];
    for (let y = 0; y < size; y++) {
      r[y] = [];
      for (let x = 0; x < size; x++) r[y][x] = false;
    }
    /** Mark x0 and y0 and w and h. */
    function mark(x0, y0, w, h) {
      for (let y = y0; y < y0 + h; y++) {
        for (let x = x0; x < x0 + w; x++) {
          if (x >= 0 && y >= 0 && x < size && y < size) r[y][x] = true;
        }
      }
    }
    mark(0, 0, 9, 9);
    mark(size - 8, 0, 8, 9);
    mark(0, size - 8, 9, 8);
    mark(6, 0, 1, size);
    mark(0, 6, size, 1);
    ALIGN[version].forEach(/** Visit each entry while preparing reserved. */ function (ry) {
      ALIGN[version].forEach(/** Apply mark to this entry. */ function (cx) {
        if ((ry < 10 && cx < 10) || (ry < 10 && cx > size - 11) || (ry > size - 11 && cx < 10)) return;
        mark(cx - 2, ry - 2, 5, 5);
      });
    });
    if (version >= 7) {
      mark(0, size - 11, 6, 3);
      mark(size - 11, 0, 3, 6);
    }
    return r;
  }

  /** Compute mask fn. */
  function maskFn(id, x, y) {
    switch (id) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
      case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
      case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
      default: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
    }
  }

  /** Compute place data. */
  function placeData(mod, res, bytes) {
    const size = mod.length;
    const bits = [];
    bytes.forEach(/** Collect this entry in bits. */ function (b) {
      for (let i = 7; i >= 0; i--) bits.push((b >> i) & 1);
    });
    let bi = 0;
    let dir = -1;
    let x = size - 1;
    while (x > 0) {
      if (x === 6) x--;
      for (let i = 0; i < size; i++) {
        const y = dir < 0 ? size - 1 - i : i;
        for (let dx = 0; dx < 2; dx++) {
          const xx = x - dx;
          if (res[y][xx]) continue;
          mod[y][xx] = bi < bits.length ? bits[bi++] : 0;
        }
      }
      dir = -dir;
      x -= 2;
    }
  }

  /** Apply mask. Returns out. */
  function applyMask(mod, res, id) {
    const size = mod.length;
    const out = mod.map(/** Select a bounded part of row. */ function (row) { return row.slice(); });
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (!res[y][x] && maskFn(id, x, y)) out[y][x] ^= 1;
      }
    }
    return out;
  }

  /** Format bits. */
  function formatBits(mask) {
    const data = (0x00 << 3) | mask;
    let bits = data << 10;
    const gen = 0x537;
    for (let i = 14; i >= 10; i--) {
      if ((bits >> i) & 1) bits ^= gen << (i - 10);
    }
    return (data << 10 | bits) ^ 0x5412;
  }

  /** Draw format. */
  function drawFormat(mod, mask) {
    const bits = formatBits(mask);
    const size = mod.length;
    for (let i = 0; i < 15; i++) {
      const v = (bits >> i) & 1;
      if (i < 6) mod[i][8] = v;
      else if (i < 8) mod[i + 1][8] = v;
      else mod[size - 15 + i][8] = v;
      if (i < 8) mod[8][size - 1 - i] = v;
      else if (i === 8) mod[8][7] = v;
      else mod[8][14 - i] = v;
    }
    mod[size - 8][8] = 1;
  }

  /** Compute score. Returns s. */
  function score(mod) {
    const n = mod.length;
    let s = 0;
    for (let y = 0; y < n; y++) {
      let run = 1;
      for (let x = 1; x < n; x++) {
        if (mod[y][x] === mod[y][x - 1]) run++;
        else { if (run >= 5) s += run - 2; run = 1; }
      }
      if (run >= 5) s += run - 2;
    }
    for (let x = 0; x < n; x++) {
      let run = 1;
      for (let y = 1; y < n; y++) {
        if (mod[y][x] === mod[y - 1][x]) run++;
        else { if (run >= 5) s += run - 2; run = 1; }
      }
      if (run >= 5) s += run - 2;
    }
    let dark = 0;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) if (mod[y][x]) dark++;
    }
    s += Math.abs((dark * 100) / (n * n) - 50) / 5 * 10;
    return s;
  }

  /** Compute matrix. Returns an object containing modules, version, size, text. */
  function matrix(text) {
    const payload = String(text || '').slice(0, 140);
    const version = chooseVersion(payload.length);
    const size = sizeOf(version);
    const mod = [];
    for (let y = 0; y < size; y++) {
      mod[y] = [];
      for (let x = 0; x < size; x++) mod[y][x] = 0;
    }
    placeFinders(mod, size);
    placeTiming(mod, size);
    placeAlign(mod, version);
    const res = reserved(size, version);
    const bytes = encodeData(payload, version);
    placeData(mod, res, bytes);
    let best = null;
    let bestScore = 1e9;
    for (let m = 0; m < 8; m++) {
      const masked = applyMask(mod, res, m);
      drawFormat(masked, m);
      const sc = score(masked);
      if (sc < bestScore) {
        bestScore = sc;
        best = masked;
      }
    }
    return { modules: best, version: version, size: size, text: payload };
  }

  /** Convert to svg. Returns an object containing svg, version, size. */
  function toSvg(text, px) {
    const m = matrix(text);
    px = px || 120;
    const n = m.size;
    const quiet = 2;
    const dim = n + quiet * 2;
    let rects = '';
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (m.modules[y][x]) {
          rects += '<rect x="' + (x + quiet) + '" y="' + (y + quiet) + '" width="1" height="1"/>';
        }
      }
    }
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + dim + ' ' + dim + '" width="' + px + '" height="' + px + '"><rect width="100%" height="100%" fill="#fff"/>' +
      '<g fill="#111">' + rects + '</g></svg>';
    return { svg: svg, version: m.version, size: m.size };
  }

  return { matrix, toSvg };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterQR = WriterQR;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterQR;
