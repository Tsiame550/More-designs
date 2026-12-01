'use strict';
// Accept bounded inline screenshots only. No server-side URL fetching.
const MAX_DATA = 1400000;
function invalid() {
  return Object.assign(new Error('The canvas image is invalid or too large. Refresh the editor and try again.'), {status:400});
}
function dimensions(bytes, mime) {
  if (mime === 'image/png') {
    if (bytes.length < 24 || bytes.subarray(0,8).toString('hex') !== '89504e470d0a1a0a' || bytes.toString('ascii',12,16) !== 'IHDR') throw invalid();
    return {width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)};
  }
  if (bytes.length < 4 || bytes[0] !== 255 || bytes[1] !== 216) throw invalid();
  let offset = 2;
  while (offset + 4 < bytes.length) {
    if (bytes[offset++] !== 255) throw invalid();
    while (bytes[offset] === 255) offset++;
    const marker = bytes[offset++];
    if (marker === 217 || marker === 218) break;
    if (marker === 1 || (marker >= 208 && marker <= 215)) continue;
    if (offset + 2 > bytes.length) break;
    const length = bytes.readUInt16BE(offset);
    if (length < 2 || offset + length > bytes.length) throw invalid();
    if ([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)) {
      if (length < 7) throw invalid();
      return {height:bytes.readUInt16BE(offset+3),width:bytes.readUInt16BE(offset+5)};
    }
    offset += length;
  }
  throw invalid();
}
function normalize(visual) {
  if (visual == null) return {status:'unavailable',reason:'not-captured',images:[]};
  if (!visual || !['available','partial','unavailable'].includes(visual.status) || !Array.isArray(visual.images) || visual.images.length > 2) throw invalid();
  const reason = ['not-captured','imported-html','renderer-unavailable','capture-failed','capture-incomplete','image-too-large','embedded-content','provider-text-only'].includes(visual.reason) ? visual.reason : undefined;
  const images = visual.images.map(image => {
    if (!image || !['image/png','image/jpeg'].includes(image.mimeType) || typeof image.data !== 'string' || image.data.length > MAX_DATA || !image.data.length || image.data.length % 4 || !/^[a-zA-Z0-9+/]*={0,2}$/.test(image.data)) throw invalid();
    const size = dimensions(Buffer.from(image.data,'base64'),image.mimeType);
    if (!size.width || !size.height || size.width > 2048 || size.height > 2048 || size.width !== image.width || size.height !== image.height) throw invalid();
    const bounds = image.bounds;
    if (!bounds || ['x','y','width','height'].some(key => typeof bounds[key] !== 'number' || !Number.isFinite(bounds[key]) || bounds[key] < 0 || bounds[key] > 20000) || !bounds.width || !bounds.height) throw invalid();
    return {mimeType:image.mimeType,data:image.data,...size,bounds:{x:bounds.x,y:bounds.y,width:bounds.width,height:bounds.height},label:String(image.label || 'Canvas').slice(0,80)};
  });
  if ((visual.status === 'unavailable') !== (images.length === 0)) throw invalid();
  return {status:visual.status,reason,images};
}
function metadata(visual) {
  return {...visual,images:visual.images.map(({data,mimeType,...image}) => ({...image,mimeType}))};
}
function content(text, visual, gemini) {
  if (!visual.images.length) return text;
  return gemini
    ? [{type:'text',text},...visual.images.map(image => ({type:'image',mime_type:image.mimeType,data:image.data}))]
    : [{type:'text',text},...visual.images.map(image => ({type:'image_url',image_url:{url:'data:'+image.mimeType+';base64,'+image.data,detail:'auto'}}))];
}
module.exports = {normalize,metadata,content};
