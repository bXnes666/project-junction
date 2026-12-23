// Update checks for Project Junction. Two separate things:
//   1. The program itself: a new release on GitHub carries a new app.asar. We download it and swap it in after the program quits.
//   2. The content pack: junction-content.json in the repo (profiles and new fighters). Fetched at launch, cached on disk.
// Nothing here runs unless package.json has junction.repo set. Everything is plain https to GitHub.
const fsp = require('fs/promises');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const cmpVer = (a, b) => {
  const p = s => String(s || '').replace(/^v/i, '').split('-')[0].split('.').map(n => parseInt(n, 10) || 0);
  const x = p(a), y = p(b);
  for (let i = 0; i < Math.max(x.length, y.length, 3); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d < 0 ? -1 : 1; }
  return 0;
};
const REPO_RE = /^[A-Za-z0-9._-]{1,100}\/[A-Za-z0-9._-]{1,100}$/;
const HOSTS = ['github.com', 'api.github.com', 'objects.githubusercontent.com', 'release-assets.githubusercontent.com', 'raw.githubusercontent.com'];

function makeUpdater(o) {
  const repo = REPO_RE.test(o.repo || '') ? o.repo : '';
  const apiBase = o.apiBase || 'https://api.github.com';
  const rawBase = o.rawBase || 'https://raw.githubusercontent.com';
  const extraHost = o.extraHost || '';
  const fetchFn = o.fetch || fetch;
  const hostOk = u => { try { const h = new URL(u); return (h.protocol === 'https:' && HOSTS.includes(h.hostname)) || (extraHost && h.host === extraHost); } catch (e) { return false; } };
  const get = async (url, opt = {}, ms = 20000) => {
    if (!hostOk(url)) throw new Error('That address is not allowed.');
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms);
    try { return await fetchFn(url, { ...opt, signal: ac.signal, headers: { 'User-Agent': 'ProjectJunction/' + o.version, Accept: 'application/vnd.github+json', ...(opt.headers || {}) } }); }
    finally { clearTimeout(t); }
  };
  const resDir = o.resourcesDir, asarPath = resDir ? path.join(resDir, 'app.asar') : '';
  const newPath = asarPath + '.new';

  async function canWrite() {
    if (!resDir) return false;
    try { await fsp.access(resDir, fs.constants.W_OK); return true; } catch (e) { return false; }
  }
  async function info() {
    return {
      version: o.version, repo, configured: !!repo, locked: !!o.locked, packaged: !!o.packaged,
      programUpdates: !!repo && !!o.locked && !!o.packaged && o.platform === 'win32',
      writable: await canWrite(),
    };
  }
  async function check() {
    if (!repo) throw Object.assign(new Error('Updates are not set up in this build.'), { code: 'unconfigured' });
    const r = await get(`${apiBase}/repos/${repo}/releases/latest`);
    if (r.status === 404) return { upToDate: true, version: o.version, none: true };
    if (!r.ok) throw new Error('GitHub answered ' + r.status);
    const rel = await r.json();
    const version = String(rel.tag_name || '').replace(/^v/i, '');
    if (!/^\d+\.\d+\.\d+/.test(version)) throw new Error('The latest release has no version number.');
    const asset = (rel.assets || []).find(a => a.name === 'app.asar');
    const out = { upToDate: cmpVer(version, o.version) <= 0, version, current: o.version, notes: String(rel.body || '').slice(0, 4000), published: rel.published_at || '' };
    if (asset) {
      out.asset = { url: asset.browser_download_url, size: asset.size, sha256: /^sha256:([0-9a-f]{64})$/i.test(asset.digest || '') ? asset.digest.slice(7).toLowerCase() : '' };
    }
    return out;
  }
  async function download(a) {
    if (!a || !hostOk(a.url)) throw new Error('That download address is not allowed.');
    if (!(await canWrite())) throw Object.assign(new Error('The program folder is read-only. Move Project Junction to a folder you own (like Documents) and try again.'), { code: 'readonly' });
    const r = await get(a.url, { headers: { Accept: 'application/octet-stream' } }, 120000);
    if (!r.ok) throw new Error('Download failed (' + r.status + ').');
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 1000 || buf.length > 200 * 1024 * 1024) throw new Error('The downloaded file is the wrong size.');
    if (a.size && buf.length !== a.size) throw new Error('The downloaded file is incomplete. Try again.');
    const sha = crypto.createHash('sha256').update(buf).digest('hex');
    if (a.sha256 && sha !== a.sha256) throw new Error('The downloaded file did not match its checksum, so it was thrown away.');
    // an asar starts with a small pickle header; this just rules out an HTML error page
    if (buf.slice(0, 4).readUInt32LE(0) !== 4) throw new Error('The downloaded file is not a Project Junction update.');
    await fsp.writeFile(newPath, buf);
    return { bytes: buf.length, sha256: sha };
  }
  function script() {
    const q = s => '"' + String(s).replace(/"/g, '') + '"';
    return ['@echo off', 'set n=0', ':retry', 'timeout /t 1 /nobreak >nul', 'copy /y ' + q(asarPath) + ' ' + q(asarPath + '.bak') + ' >nul 2>&1',
      'move /y ' + q(newPath) + ' ' + q(asarPath) + ' >nul 2>&1', 'if not errorlevel 1 goto done', 'set /a n+=1', 'if %n% lss 30 goto retry', 'exit',
      ':done', 'start "" ' + q(o.exe), 'exit', ''].join('\r\n');
  }
  async function pack() {
    if (!repo) throw Object.assign(new Error('Updates are not set up in this build.'), { code: 'unconfigured' });
    const file = path.join(o.userData, 'content-pack.json'), tag = file + '.etag';
    let etag = ''; try { etag = await fsp.readFile(tag, 'utf8'); await fsp.access(file); } catch (e) { etag = ''; }
    const cached = async fromCache => { try { return { text: await fsp.readFile(file, 'utf8'), fromCache, fresh: false }; } catch (e) { return null; } };
    try {
      const r = await get(`${rawBase}/${repo}/main/content/junction-content.json`, { headers: etag ? { 'If-None-Match': etag } : {} });
      if (r.status === 304) return (await cached(true)) || { text: '', fromCache: true };
      if (r.status === 404) return (await cached(true)) || { text: '', none: true };
      if (!r.ok) throw new Error('status ' + r.status);
      const text = await r.text();
      if (text.length > 25 * 1024 * 1024) throw new Error('too big');
      JSON.parse(text);
      await fsp.mkdir(o.userData, { recursive: true });
      await fsp.writeFile(file, text); await fsp.writeFile(tag, r.headers.get('etag') || '');
      return { text, fromCache: false, fresh: true };
    } catch (e) {
      const c = await cached(true); if (c) return { ...c, offline: true };
      throw e;
    }
  }
  return { info, check, download, script, pack, newPath, asarPath, cmpVer };
}
module.exports = { makeUpdater, cmpVer, REPO_RE };
