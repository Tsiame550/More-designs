/**
 * deployProviders.js — Netlify, FTP, Vercel, GitHub, Cloudflare deploy implementations
 */

'use strict';

const fs   = require('fs');
const path = require('path');
const os   = require('os');
const AdmZip = require('adm-zip');

/** Walk dir. Returns files. Accesses filesystem data. */
function walkDir(dir, base = '') {
  const files = [];
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${entry.name}` : entry.name;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walkDir(full, rel));
    else files.push({ rel: rel.replace(/\\/g, '/'), full });
  }
  return files;
}

/** Compute extract zip. Returns an object containing tmpDir, files. Accesses filesystem data. */
function extractZip(zipPath) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'more-deploy-'));
  const zip = new AdmZip(zipPath);
  zip.extractAllTo(tmpDir, true);
  return { tmpDir, files: walkDir(tmpDir) };
}

/** Clean up dir. Accesses filesystem data. */
function cleanupDir(dir) {
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
}

/** Compute deploy netlify. Returns an object containing url, message, detail. Performs a network request and accesses filesystem data. */
async function deployNetlify(cred, zipPath) {
  const siteName = cred.meta.site || cred.meta.siteName;
  let siteId = cred.meta.siteId;

  if (!siteId && siteName) {
    const createRes = await fetch('https://api.netlify.com/api/v1/sites', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cred.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: siteName }),
    });
    const siteData = await createRes.json();
    if (!createRes.ok) {
      throw new Error(siteData.message || siteData.error || 'Could not create Netlify site');
    }
    siteId = siteData.id;
  }

  if (!siteId) {
    const listRes = await fetch('https://api.netlify.com/api/v1/sites', {
      headers: { Authorization: `Bearer ${cred.token}` },
    });
    const sites = await listRes.json();
    if (Array.isArray(sites) && sites.length) siteId = sites[0].id;
  }

  if (!siteId) throw new Error('No Netlify site — set a site name in deploy settings');

  const zipBuf = fs.readFileSync(zipPath);
  const deployRes = await fetch(`https://api.netlify.com/api/v1/sites/${siteId}/deploys`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cred.token}`,
      'Content-Type': 'application/zip',
    },
    body: zipBuf,
  });
  const deployData = await deployRes.json();
  if (!deployRes.ok) {
    throw new Error(deployData.message || deployData.error || 'Netlify deploy failed');
  }

  const url = deployData.ssl_url || deployData.url || deployData.deploy_ssl_url || null;
  return { url, message: 'Deployed to Netlify', detail: JSON.stringify(deployData).slice(0, 4000) };
}

/** Compute deploy ftp. Returns an object containing url, message, detail. Accesses database state. */
async function deployFtp(cred, zipPath) {
  const { host, user, password, remotePath } = cred.meta;
  if (!host || !user || !password) {
    throw new Error('FTP host, user, and password required in credentials meta');
  }

  let Client;
  try {
    Client = require('basic-ftp').Client;
  } catch {
    throw new Error('FTP module not installed on server');
  }

  const client = new Client(60000);
  const remote = (remotePath || '/').replace(/\\/g, '/');
  const { tmpDir } = extractZip(zipPath);

  try {
    await client.access({
      host,
      user,
      password,
      secure: cred.meta.secure !== false,
    });
    await client.ensureDir(remote);
    await client.uploadFromDir(tmpDir, remote);
    return {
      url: `ftp://${host}${remote}`,
      message: 'Uploaded via FTP',
      detail: `Uploaded to ${host}:${remote}`,
    };
  } finally {
    client.close();
    cleanupDir(tmpDir);
  }
}

/** Compute deploy vercel. Returns an object containing url, message, detail. Performs a network request. */
async function deployVercel(cred, zipPath) {
  const project = cred.meta.project || cred.meta.projectName;
  if (!project) throw new Error('Vercel project name required in deploy settings');

  const { tmpDir, files } = extractZip(zipPath);
  try {
    if (!files.length) throw new Error('ZIP archive is empty');

    const vercelFiles = files.slice(0, 500).map(/** Build a result with file, data. Accesses filesystem data. */ f => ({
      file: f.rel,
      data: fs.readFileSync(f.full).toString('base64'),
    }));

    const deployRes = await fetch('https://api.vercel.com/v13/deployments', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cred.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: project,
        files: vercelFiles,
        projectSettings: { framework: null },
        target: 'production',
      }),
    });
    const deployData = await deployRes.json();
    if (!deployRes.ok) {
      throw new Error(deployData.error?.message || deployData.error || 'Vercel deploy failed');
    }

    const url = deployData.url ? `https://${deployData.url}` : deployData.alias?.[0] || null;
    return {
      url,
      message: 'Deployed to Vercel',
      detail: JSON.stringify(deployData).slice(0, 4000),
    };
  } finally {
    cleanupDir(tmpDir);
  }
}

/** Compute github put file. Returns put data. Performs a network request. */
async function githubPutFile(token, owner, repo, branch, filePath, contentBuf) {
  const apiPath = filePath.split('/').map(encodeURIComponent).join('/');
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${apiPath}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  const getRes = await fetch(`${url}?ref=${encodeURIComponent(branch)}`, { headers });
  let sha;
  if (getRes.ok) sha = (await getRes.json()).sha;

  const putRes = await fetch(url, {
    method: 'PUT',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'Deploy from more',
      content: contentBuf.toString('base64'),
      branch,
      ...(sha ? { sha } : {}),
    }),
  });
  const putData = await putRes.json();
  if (!putRes.ok) {
    throw new Error(putData.message || putData.error || `GitHub upload failed for ${filePath}`);
  }
  return putData;
}

/** Compute deploy git hub. Returns an object containing url, message, detail. Accesses filesystem data. */
async function deployGitHub(cred, zipPath) {
  const owner = cred.meta.user || cred.meta.owner;
  const repo = cred.meta.repo;
  const branch = cred.meta.branch || 'gh-pages';
  if (!owner || !repo) throw new Error('GitHub owner and repo required in deploy settings');

  const { tmpDir, files } = extractZip(zipPath);
  try {
    if (!files.length) throw new Error('ZIP archive is empty');
    for (const f of files.slice(0, 200)) {
      await githubPutFile(cred.token, owner, repo, branch, f.rel, fs.readFileSync(f.full));
    }
    const url = `https://${owner}.github.io/${repo}/`;
    return {
      url,
      message: `Pushed ${Math.min(files.length, 200)} file(s) to ${branch}`,
      detail: `Repository: ${owner}/${repo}, branch: ${branch}`,
    };
  } finally {
    cleanupDir(tmpDir);
  }
}

/** Compute deploy cloudflare. Returns an object containing url, message, detail. Performs a network request and accesses filesystem data. */
async function deployCloudflare(cred, zipPath) {
  const accountId = cred.meta.accountId || cred.meta.account_id;
  const project = cred.meta.project || cred.meta.projectName;
  if (!accountId || !project) {
    throw new Error('Cloudflare account ID and project name required in deploy settings');
  }

  const zipBuf = fs.readFileSync(zipPath);
  const boundary = `----moreDeploy${Date.now()}`;
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="site.zip"\r\nContent-Type: application/zip\r\n\r\n`),
    zipBuf,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);

  const deployRes = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/pages/projects/${encodeURIComponent(project)}/deployments`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cred.token}`,
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
      },
      body,
    }
  );
  const deployData = await deployRes.json();
  if (!deployRes.ok || !deployData.success) {
    const err = deployData.errors?.[0]?.message || deployData.error || 'Cloudflare deploy failed';
    throw new Error(err);
  }

  const result = deployData.result || {};
  const url = result.url || result.aliases?.[0] || null;
  return {
    url,
    message: 'Deployed to Cloudflare Pages',
    detail: JSON.stringify(result).slice(0, 4000),
  };
}

const PROVIDER_META = {
  netlify:    { name: 'Netlify',    automated: true,  status: 'live' },
  ftp:        { name: 'FTP/SFTP',   automated: true,  status: 'live' },
  vercel:     { name: 'Vercel',     automated: true,  status: 'live' },
  github:     { name: 'GitHub Pages', automated: true, status: 'live' },
  cloudflare: { name: 'Cloudflare Pages', automated: true, status: 'live' },
};

/** Compute run provider deploy. Returns the result of deployCloudflare. */
async function runProviderDeploy(provider, cred, zipPath) {
  switch (provider) {
    case 'netlify':    return deployNetlify(cred, zipPath);
    case 'ftp':        return deployFtp(cred, zipPath);
    case 'vercel':     return deployVercel(cred, zipPath);
    case 'github':     return deployGitHub(cred, zipPath);
    case 'cloudflare': return deployCloudflare(cred, zipPath);
    default:
      throw new Error(`Unknown provider: ${provider}`);
  }
}

/** Compute list provider status. Returns a derived array. */
function listProviderStatus() {
  return Object.entries(PROVIDER_META).map(/** Build a result with id. */ ([id, meta]) => ({ id, ...meta }));
}

/** Lightweight credential/API check without deploying */
async function verifyProvider(provider) {
  switch (provider) {
    case 'netlify': {
      const res = await fetch('https://api.netlify.com/api/v1/sites', {
        headers: { Authorization: 'Bearer ' + (process.env.NETLIFY_TOKEN || '') },
      });
      if (!process.env.NETLIFY_TOKEN) return { ok: false, message: 'Set NETLIFY_TOKEN env for server-side verify (users use own tokens on deploy)' };
      return { ok: res.ok, message: res.ok ? 'Netlify API reachable' : 'Netlify API error ' + res.status };
    }
    case 'vercel': {
      if (!process.env.VERCEL_TOKEN) return { ok: true, message: 'Vercel provider configured (user tokens validated on deploy)' };
      const res = await fetch('https://api.vercel.com/v2/user', {
        headers: { Authorization: 'Bearer ' + process.env.VERCEL_TOKEN },
      });
      return { ok: res.ok, message: res.ok ? 'Vercel API reachable' : 'Vercel API error ' + res.status };
    }
    case 'github': {
      return { ok: true, message: 'GitHub Pages deploy uses user OAuth token at deploy time' };
    }
    case 'cloudflare': {
      return { ok: true, message: 'Cloudflare Pages deploy uses user API token at deploy time' };
    }
    case 'ftp': {
      return { ok: true, message: 'FTP/SFTP uses user host credentials at deploy time' };
    }
    default:
      return { ok: false, message: 'Unknown provider: ' + provider };
  }
}

module.exports = {
  extractZip,
  cleanupDir,
  runProviderDeploy,
  listProviderStatus,
  verifyProvider,
  PROVIDER_META,
};
