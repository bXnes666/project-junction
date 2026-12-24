const { app, BrowserWindow, ipcMain, dialog, Menu, nativeImage, shell } = require('electron');
const path = require('path');
const fs = require('fs/promises');
const api = require('./lib/api');
const { makeUpdater } = require('./lib/updater');
const { makeLogger } = require('./lib/logger');
const pkg = require('./package.json');
let loggerObj = null;
const logger = new Proxy({}, { get: (_t, k) => { if (!loggerObj) loggerObj = makeLogger(path.join(__dirname, 'app', 'bjus_logger.lua'), process.env.JUNCTION_TEST_STASH || path.join(app.getPath('userData'), 'logger-stash')); return loggerObj[k]; } });
let channel = { locked: false }; try { channel = require('./app/channel.json'); } catch (e) {}
const testBase = process.env.JUNCTION_TEST_BASE || ''; // tests only: point the updater at a local server
let updater = null;
function getUpdater() {
  if (updater) return updater;
  updater = makeUpdater({
    repo: process.env.JUNCTION_TEST_REPO || (pkg.junction && pkg.junction.repo) || '', version: app.getVersion(), locked: channel.locked, packaged: app.isPackaged || !!testBase,
    platform: process.env.JUNCTION_TEST_PLATFORM || process.platform, resourcesDir: testBase ? process.env.JUNCTION_TEST_RES : path.dirname(app.getAppPath()), userData: app.getPath('userData'), exe: process.execPath,
    apiBase: testBase || undefined, rawBase: testBase || undefined, extraHost: testBase ? new URL(testBase).host : '',
  });
  return updater;
}

let win = null;
if (!app.requestSingleInstanceLock()) { app.quit(); }
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

// Backups folder: next to the program (ProjectJunction-win32-x64\\backups). If that place is read-only, fall back to the user profile.
let backupDir = null;
async function getBackupDir() {
  if (backupDir) return backupDir;
  const tries = [path.join(path.dirname(process.execPath), 'backups'), path.join(app.getPath('userData'), 'backups')];
  for (const d of tries) {
    try { await fs.mkdir(d, { recursive: true }); await fs.access(d, require('fs').constants.W_OK); backupDir = d; return d; } catch (e) {}
  }
  throw new Error('No writable place for backups');
}
const KEEP_BACKUPS = 30;
const handlers = {
  'backups.dir': () => getBackupDir(),
  'backups.open': async () => { const d = await getBackupDir(); await shell.openPath(d); return d; },
  'backups.write': async (filename, data) => {
    const d = await getBackupDir();
    const name = String(filename).replace(/[^A-Za-z0-9._ -]/g, '-').slice(0, 80) || 'junction-backup.json';
    await fs.writeFile(path.join(d, name), String(data), 'utf8');
    const files = (await fs.readdir(d)).filter(f => /^junction-backup-.*\.json$/.test(f)).sort();
    for (const f of files.slice(0, Math.max(0, files.length - KEEP_BACKUPS))) { try { await fs.unlink(path.join(d, f)); } catch (e) {} }
    return { dir: d, name };
  },
  'update.info': () => getUpdater().info(),
  'update.check': () => getUpdater().check(),
  'update.download': a => getUpdater().download(a),
  'update.pack': () => getUpdater().pack(),
  'update.apply': async () => {
    const u = getUpdater(), i = await u.info();
    if (!i.programUpdates) throw new Error('This build does not update itself.');
    await fs.access(u.newPath);
    const cmd = path.join(require('os').tmpdir(), 'junction-update.cmd');
    await fs.writeFile(cmd, u.script());
    if (process.env.JUNCTION_TEST_BASE) return { script: u.script() };
    require('child_process').spawn('cmd.exe', ['/c', cmd], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
    setTimeout(() => app.quit(), 300);
    return { restarting: true };
  },
  'fs.readFile': (p, enc) => api.readFile(p, enc),
  'fs.writeFile': (p, d, enc) => api.writeFile(p, d, enc),
  'fs.stat': p => api.stat(p),
  'fs.readdir': p => api.readdir(p),
  'window.place': o => {
    if (!win) return;
    if (win.isMaximized()) win.unmaximize();
    if (win.isFullScreen()) win.setFullScreen(false);
    win.setSize(Math.round(o.width), Math.round(o.height));
  },
  'window.getBounds': () => win.getBounds(),
  'window.setBounds': b => { if (win) win.setBounds(b); },
  'app.setIcon': u => { try { if (win) win.setIcon(nativeImage.createFromDataURL(u)); } catch (e) {} return { written: false }; },
  'logger.status': g => logger.status(g),
  'logger.install': g => logger.install(g),
  'logger.remove': g => logger.remove(g),
  'dialog.open': async (o) => {
    o = o || {};
    if (process.env.JUNCTION_TEST_PICK) return process.env.JUNCTION_TEST_PICK;
    const dir = o.kind === 'dir';
    const r = await dialog.showOpenDialog(win, {
      title: String(o.title || (dir ? 'Choose a folder' : 'Choose a file')),
      defaultPath: o.defaultPath ? String(o.defaultPath) : undefined,
      properties: [dir ? 'openDirectory' : 'openFile'],
      filters: dir ? undefined : [{ name: 'Log files', extensions: ['jsonl', 'json', 'txt'] }, { name: 'All files', extensions: ['*'] }],
    });
    return (r.canceled || !r.filePaths[0]) ? null : r.filePaths[0];
  },
  'downloads.save': async ({ filename, data }) => {
    const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('downloads'), String(filename || 'save.json')) });
    if (r.canceled || !r.filePath) { const e = new Error('declined'); e.code = 'declined'; throw e; }
    await fs.writeFile(r.filePath, typeof data === 'string' ? data : Buffer.from(data));
    return { saved: true };
  },
};

ipcMain.handle('junction:call', async (_e, name, args) => {
  try {
    const h = handlers[name];
    if (!h) throw Object.assign(new Error('Unknown call: ' + name), { code: 'unknown' });
    return { value: await h(...(args || [])) };
  } catch (e) {
    return { error: { message: String(e && e.message || e), code: e && e.code || '' } };
  }
});

function create() {
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1100, height: 900, minWidth: 360, minHeight: 240,
    backgroundColor: '#0e0b22', title: 'Project Junction', autoHideMenuBar: true,
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: false },
  });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.webContents.on('page-title-updated', e => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  if (process.env.JUNCTION_TEST) {
    win.webContents.once('did-finish-load', async () => {
      await new Promise(r => setTimeout(r, +process.env.JUNCTION_TEST || 3000));
      if (process.env.JUNCTION_EVAL) {
        const code = await fs.readFile(process.env.JUNCTION_EVAL, 'utf8');
        const res = await win.webContents.executeJavaScript(code);
        await fs.writeFile(process.env.JUNCTION_EVAL + '.out', JSON.stringify(res, null, 1));
      }
      const img = await win.webContents.capturePage();
      await fs.writeFile(process.env.JUNCTION_SHOT || '/tmp/junction.png', img.toPNG());
      app.quit();
    });
  }
}
app.whenReady().then(create);
app.on('window-all-closed', () => app.quit());
