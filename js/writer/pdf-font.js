/* Minimal bounds-checked TrueType reader for licensed, non-variable outline fonts. */
const WriterPdfFont = (/** Initialize the pdf font module in its private scope. */ () => {
  'use strict';
  /** Parse input. Returns an object containing bytes, embeddable, postScript, unitsPerEm, numGlyphs, glyphId. */
  function parse(input) {
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input), view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const check = /** Check offset and length. */ (offset, length) => { if (offset < 0 || offset + length > bytes.length) throw Error('Invalid TrueType font table.'); };
    const u16 = /** Compute u16. Returns the result of view.getUint16. */ p => { check(p, 2); return view.getUint16(p); }, i16 = /** Compute i16. Returns the result of view.getInt16. */ p => { check(p, 2); return view.getInt16(p); }, u32 = /** Compute u32. Returns the result of view.getUint32. */ p => { check(p, 4); return view.getUint32(p); };
    if (u32(0) !== 0x00010000) throw Error('Use an outline TrueType font.');
    const tables = {}, count = u16(4); check(12, count * 16);
    for (let i = 0; i < count; i++) { const at = 12 + i * 16, tag = String.fromCharCode(...bytes.subarray(at, at + 4)), offset = u32(at + 8), length = u32(at + 12); check(offset, length); tables[tag] = { offset, length }; }
    const table = /** Compute table. Returns offset from tables.tag. */ tag => { if (!tables[tag]) throw Error('Missing font table: ' + tag); return tables[tag].offset; };
    const head = table('head'), hhea = table('hhea'), maxp = table('maxp'), hmtx = table('hmtx'), cmap = table('cmap'), name = table('name');
    const unitsPerEm = u16(head + 18), numGlyphs = u16(maxp + 4), metrics = u16(hhea + 34);
    if (!unitsPerEm || !numGlyphs || !metrics || metrics > numGlyphs) throw Error('Invalid font metrics.');
    const os2 = tables['OS/2']?.offset, fsType = os2 === undefined ? 0 : u16(os2 + 8);
    const embeddable = !(fsType & 2) && !(fsType & 512);
    const subtables = [];
    for (let i = 0; i < u16(cmap + 2); i++) { const record = cmap + 4 + i * 8, platform = u16(record), encoding = u16(record + 2), offset = cmap + u32(record + 4); if (platform === 0 || platform === 3 && [1, 10].includes(encoding)) subtables.push({ offset, format: u16(offset) }); }
    const chosen = subtables.find(/** Check s.format against 12. */ s => s.format === 12) || subtables.find(/** Check s.format against 4. */ s => s.format === 4); if (!chosen) throw Error('No Unicode character map in this font.');
    const at = chosen.offset;
    /** Compute glyph id. */
    function glyphId(cp) {
      if (chosen.format === 12) {
        let low = 0, high = u32(at + 12) - 1;
        while (low <= high) { const mid = (low + high) >>> 1, p = at + 16 + mid * 12, from = u32(p), to = u32(p + 4); if (cp < from) high = mid - 1; else if (cp > to) low = mid + 1; else return Math.min(numGlyphs - 1, u32(p + 8) + cp - from); } return 0;
      }
      if (cp > 65535) return 0;
      const n = u16(at + 6) / 2, ends = at + 14, starts = ends + n * 2 + 2, deltas = starts + n * 2, ranges = deltas + n * 2;
      for (let i = 0; i < n; i++) { if (cp > u16(ends + i * 2)) continue; if (cp < u16(starts + i * 2)) return 0; const delta = i16(deltas + i * 2), range = u16(ranges + i * 2); if (!range) return (cp + delta) & 65535; const gid = u16(ranges + i * 2 + range + (cp - u16(starts + i * 2)) * 2); return gid ? (gid + delta) & 65535 : 0; } return 0;
    }
    let postScript = 'BookFont';
    for (let i = 0; i < u16(name + 2); i++) { const p = name + 6 + i * 12; if (u16(p + 6) !== 6) continue; const start = name + u16(name + 4) + u16(p + 10), length = u16(p + 8); check(start, length); let value = ''; if ([0, 3].includes(u16(p))) { for (let j = 0; j < length; j += 2) value += String.fromCharCode(u16(start + j)); } else value = String.fromCharCode(...bytes.subarray(start, start + length)); postScript = value.replace(/[^a-zA-Z0-9_-]/g, '') || postScript; if (u16(p) === 3) break; }
    const scale = /** Scale value. Returns the result of Math.round. */ value => Math.round(value * 1000 / unitsPerEm);
    return { bytes, embeddable, postScript, unitsPerEm, numGlyphs, glyphId,
      advance: /** Compute advance. Returns the result of u16. */ gid => u16(hmtx + Math.min(Math.max(0, gid), metrics - 1) * 4),
      xMin: scale(i16(head + 36)), yMin: scale(i16(head + 38)), xMax: scale(i16(head + 40)), yMax: scale(i16(head + 42)),
      ascent: scale(i16(hhea + 4)), descent: scale(i16(hhea + 6)), capHeight: os2 !== undefined && u16(os2) >= 2 ? scale(i16(os2 + 88)) : 700 };
  }
  return { parse };
})();
if (typeof globalThis !== 'undefined') globalThis.WriterPdfFont = WriterPdfFont;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterPdfFont;
