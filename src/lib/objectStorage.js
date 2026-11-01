/**
 * Object storage adapter (Phase B).
 *
 * Drivers:
 *   local (default) — files under UPLOADS_DIR, served at /uploads/*
 *   s3              — optional; requires @aws-sdk/client-s3
 *
 * ENV:
 *   OBJECT_STORAGE=local|s3
 *   UPLOADS_DIR, ASSET_BASE_URL
 *   S3_BUCKET, S3_REGION, S3_ENDPOINT (optional, for R2/MinIO)
 *   S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY
 *   S3_PUBLIC_BASE_URL — CDN / public bucket URL (no trailing slash)
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { pipeline } = require('stream/promises');
const { createReadStream, createWriteStream } = require('fs');

function driverName() {
  return String(process.env.OBJECT_STORAGE || 'local').toLowerCase();
}

function uploadsDir() {
  const dir = path.resolve(process.env.UPLOADS_DIR || './uploads');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function localPublicUrl(key) {
  const base = (process.env.ASSET_BASE_URL || 'http://localhost:3001').replace(/\/$/, '');
  return `${base}/uploads/${key}`;
}

function s3PublicUrl(key) {
  const base = (process.env.S3_PUBLIC_BASE_URL || process.env.ASSET_BASE_URL || '').replace(/\/$/, '');
  if (base) return `${base}/${key.replace(/^\//, '')}`;
  return localPublicUrl(key);
}

let _s3Client = null;

async function getS3() {
  if (_s3Client) return _s3Client;
  let S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand;
  try {
    ({ S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3'));
  } catch {
    throw new Error(
      'OBJECT_STORAGE=s3 requires @aws-sdk/client-s3. Install it or set OBJECT_STORAGE=local.'
    );
  }
  const bucket = process.env.S3_BUCKET;
  if (!bucket) throw new Error('S3_BUCKET is required when OBJECT_STORAGE=s3');

  const client = new S3Client({
    region: process.env.S3_REGION || 'auto',
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: !!process.env.S3_ENDPOINT,
    credentials: process.env.S3_ACCESS_KEY_ID
      ? {
          accessKeyId: process.env.S3_ACCESS_KEY_ID,
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
        }
      : undefined,
  });

  _s3Client = { client, bucket, PutObjectCommand, DeleteObjectCommand, GetObjectCommand };
  return _s3Client;
}

/**
 * Persist a file already on disk (multer) under storage key (= filename).
 * Local driver: no-op if already in uploads dir; otherwise copy.
 * S3 driver: upload then optionally remove local temp.
 */
async function putFile(localPath, key, mimeType) {
  const driver = driverName();
  if (driver === 's3') {
    const { client, bucket, PutObjectCommand } = await getS3();
    const body = createReadStream(localPath);
    await client.send(new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: mimeType || 'application/octet-stream',
    }));
    try { fs.unlinkSync(localPath); } catch (_) { /* best effort */ }
    return { key, url: s3PublicUrl(key), driver: 's3' };
  }

  const dest = path.join(uploadsDir(), key);
  if (path.resolve(localPath) !== path.resolve(dest)) {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    await pipeline(createReadStream(localPath), createWriteStream(dest));
    try { fs.unlinkSync(localPath); } catch (_) { /* best effort */ }
  }
  return { key, url: localPublicUrl(key), driver: 'local' };
}

async function putBuffer(buf, key, mimeType) {
  const driver = driverName();
  if (driver === 's3') {
    const { client, bucket, PutObjectCommand } = await getS3();
    await client.send(new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buf,
      ContentType: mimeType || 'application/octet-stream',
    }));
    return { key, url: s3PublicUrl(key), driver: 's3' };
  }
  const dest = path.join(uploadsDir(), key);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
  return { key, url: localPublicUrl(key), driver: 'local' };
}

async function getBuffer(key) {
  if (!key) throw new Error('storage key required');
  const driver = driverName();
  if (driver === 's3') {
    const { client, bucket, GetObjectCommand } = await getS3();
    const out = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    const chunks = [];
    for await (const chunk of out.Body) chunks.push(chunk);
    return Buffer.concat(chunks);
  }
  const fp = path.join(uploadsDir(), key);
  if (!fs.existsSync(fp)) throw new Error('Object not found: ' + key);
  return fs.readFileSync(fp);
}

async function getToFile(key, destPath) {
  const buf = await getBuffer(key);
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, buf);
  return destPath;
}

async function remove(key) {
  if (!key) return;
  const driver = driverName();
  if (driver === 's3') {
    const { client, bucket, DeleteObjectCommand } = await getS3();
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    return;
  }
  const fp = path.join(uploadsDir(), key);
  if (fs.existsSync(fp)) fs.unlinkSync(fp);
}

function publicUrl(key) {
  return driverName() === 's3' ? s3PublicUrl(key) : localPublicUrl(key);
}

function getDriver() {
  return driverName();
}

module.exports = {
  putFile,
  putBuffer,
  getBuffer,
  getToFile,
  remove,
  publicUrl,
  getDriver,
  uploadsDir,
};
