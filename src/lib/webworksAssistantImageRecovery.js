'use strict';
const crypto=require('node:crypto');
const secret=crypto.createHash('sha256').update('webworks-image-recovery\0'+(process.env.WEBWORKS_ASSET_SIGNING_KEY || process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex'))).digest();
const hash=input=>crypto.createHash('sha256').update(JSON.stringify([input.message,input.history,input.context])).digest('hex');
const sign=(data,owner)=>crypto.createHmac('sha256',secret).update(JSON.stringify([String(owner || ''),data])).digest('hex');
function issue(proposal,catalog,searches,input,owner) {
  const data=JSON.parse(JSON.stringify({proposal,assetCatalog:catalog,searches:[...searches].map(([key,rows])=>[key,rows.map(row=>row.id)]),issuedAt:Date.now(),contextHash:hash(input)}));
  if(JSON.stringify(data).length>220000)return undefined;
  return {...data,proof:sign(data,owner)};
}
function verify(receipt,input,owner) {
  const {proof,...data}=receipt || {};
  if(JSON.stringify(data).length>220000 || typeof proof!=='string' || !/^[a-f0-9]{64}$/.test(proof) || !crypto.timingSafeEqual(Buffer.from(proof),Buffer.from(sign(data,owner))) || !Number.isFinite(data.issuedAt) || Date.now()-data.issuedAt>600000 || data.issuedAt>Date.now()+1000 || data.contextHash!==hash(input))throw Object.assign(Error('The saved image draft expired or no longer matches this request. Send a fresh design request. Your design is unchanged.'),{status:400,code:'IMAGE_DRAFT_EXPIRED'});
  return data;
}
module.exports={issue,verify};
