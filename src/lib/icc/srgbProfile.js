/**
 * Build a minimal valid ICC v2 monitor RGB profile (D65 / sRGB-like).
 * Suitable as DestOutputProfile for PDF OutputIntent; not a press FOGRA substitute.
 */
'use strict';

/** Compute u32. Returns b. */
function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0, 0);
  return b;
}

/** Compute tag. Returns an object containing sig, data. */
function tag(sig, data) {
  return { sig: sig, data: data };
}

/** Compute xyz number. Returns the result of Buffer.concat. */
function xyzNumber(x, y, z) {
  // s15Fixed16Number
  /** Compute fixed. Returns b. */
  function fixed(v) {
    const n = Math.round(v * 65536);
    const b = Buffer.alloc(4);
    b.writeInt32BE(n, 0);
    return b;
  }
  return Buffer.concat([fixed(x), fixed(y), fixed(z)]);
}

/** Compute text type. Returns the result of Buffer.concat. */
function textType(str) {
  const body = Buffer.from(String(str) + '\0', 'ascii');
  return Buffer.concat([Buffer.from('desc'), u32(0), u32(body.length), body, Buffer.alloc((4 - (body.length % 4)) % 4)]);
}

/** Compute curv identity. Returns the result of Buffer.concat. */
function curvIdentity() {
  // curCurveType with count 0 = identity
  return Buffer.concat([Buffer.from('curv'), u32(0), u32(0)]);
}

/** Build minimal srgb icc. Returns the result of Buffer.concat. */
function buildMinimalSrgbIcc() {
  const tags = [];
  // desc
  tags.push(tag('desc', textType('sRGB IEC61966-2.1 (Studio proxy)')));
  // rXYZ gXYZ bXYZ — sRGB primaries in PCS XYZ
  tags.push(tag('rXYZ', Buffer.concat([Buffer.from('XYZ '), u32(0), xyzNumber(0.4361, 0.2225, 0.0139)])));
  tags.push(tag('gXYZ', Buffer.concat([Buffer.from('XYZ '), u32(0), xyzNumber(0.3851, 0.7169, 0.0971)])));
  tags.push(tag('bXYZ', Buffer.concat([Buffer.from('XYZ '), u32(0), xyzNumber(0.1431, 0.0606, 0.7142)])));
  // wtpt D65
  tags.push(tag('wtpt', Buffer.concat([Buffer.from('XYZ '), u32(0), xyzNumber(0.9642, 1.0, 0.8249)])));
  // TRCs
  tags.push(tag('rTRC', curvIdentity()));
  tags.push(tag('gTRC', curvIdentity()));
  tags.push(tag('bTRC', curvIdentity()));
  // cprt
  tags.push(tag('cprt', Buffer.concat([
    Buffer.from('text'),
    u32(0),
    Buffer.from('Studio Phase 6\0', 'ascii'),
  ])));

  const tagCount = tags.length;
  const tagTableSize = 4 + tagCount * 12;
  let dataOffset = 128 + tagTableSize;
  // align data to 4
  const pad = /** Compute pad. */ (n) => (4 - (n % 4)) % 4;
  const tagEntries = [];
  const tagDataParts = [];
  tags.forEach(/** Update dataOffset from tags. */ function (t) {
    const data = t.data;
    const padding = Buffer.alloc(pad(data.length));
    tagEntries.push({ sig: t.sig, offset: dataOffset, size: data.length });
    tagDataParts.push(data, padding);
    dataOffset += data.length + padding.length;
  });

  const profileSize = dataOffset;
  const header = Buffer.alloc(128, 0);
  header.writeUInt32BE(profileSize, 0);
  header.write('mntr', 12, 4, 'ascii'); // device class
  header.write('RGB ', 16, 4, 'ascii');
  header.write('XYZ ', 20, 4, 'ascii');
  header.writeUInt32BE(0x02400000, 8); // version 2.4.0
  header.write('acsp', 36, 4, 'ascii');
  // rendering intent perceptual
  header.writeUInt32BE(0, 64);
  // illuminant D65 in header
  xyzNumber(0.9642, 1.0, 0.8249).copy(header, 68);

  const tagCountBuf = u32(tagCount);
  const tagTable = Buffer.concat(tagEntries.map(/** Reuse b. */ function (e) {
    const b = Buffer.alloc(12);
    b.write(e.sig, 0, 4, 'ascii');
    b.writeUInt32BE(e.offset, 4);
    b.writeUInt32BE(e.size, 8);
    return b;
  }));

  return Buffer.concat([header, tagCountBuf, tagTable].concat(tagDataParts));
}

/** Read srgb icc buffer. Returns the result of buildMinimalSrgbIcc. */
function getSrgbIccBuffer() {
  return buildMinimalSrgbIcc();
}

module.exports = { getSrgbIccBuffer, buildMinimalSrgbIcc };
