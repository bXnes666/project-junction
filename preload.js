// Gives the tracker the same "window.claude" API it uses inside the Claude desktop app,
// backed by Electron instead. The tracker page itself does not change.
const { contextBridge, ipcRenderer } = require('electron');

const call = async (name, ...args) => {
  const r = await ipcRenderer.invoke('junction:call', name, args);
  if (r && r.error) { const e = new Error(r.error.message); e.code = r.error.code; throw e; }
  return r ? r.value : undefined;
};

const desktop = {
  fs: {
    readFile: (p, enc) => call('fs.readFile', p, enc),
    writeFile: (p, d, enc) => call('fs.writeFile', p, d, enc),
    stat: p => call('fs.stat', p),
    readdir: p => call('fs.readdir', p),
  },
  window: {
    place: o => call('window.place', o),
    getBounds: () => call('window.getBounds'),
    setBounds: b => call('window.setBounds', b),
  },
  permissions: {
    state: async () => 'granted',
    request: async () => ({ 'full-access': 'granted' }),
  },
  backups: {
    dir: () => call('backups.dir'),
    open: () => call('backups.open'),
    write: (filename, data) => call('backups.write', filename, data),
  },
  updates: {
    info: () => call('update.info'), check: () => call('update.check'), download: a => call('update.download', a),
    apply: () => call('update.apply'), pack: () => call('update.pack'),
  },
  logger: { status: g => call('logger.status', g), install: g => call('logger.install', g), remove: g => call('logger.remove', g) },
  dialog: { open: o => call('dialog.open', o) },
  app: { dock: { setIcon: u => call('app.setIcon', u) } },
};
const downloads = { save: o => call('downloads.save', o) };

contextBridge.exposeInMainWorld('claude', {
  use: async name => (name === 'desktop' ? desktop : name === 'downloads' ? downloads : null),
});
