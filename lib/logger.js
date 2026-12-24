// Installs / removes the optional logger mod (bjus_logger.lua) in the game's external/mods folder.
// Switching it OFF also moves the files the logger writes (bjus-log.jsonl, bjus-roster.jsonl) out of the game folder
// into Project Junction's own storage, so the game folder is left exactly as it was. Switching ON puts them back.
// It never deletes a log without first verifying a complete copy exists in the other place.
const fs = require('fs/promises');
const path = require('path');
const NAME = 'bjus_logger.lua';
const MARK = 'bjusLogger'; // the hook name inside our logger; used to recognise our own file
const LOG = 'bjus-log.jsonl', ROSTER = 'bjus-roster.jsonl';
const fail = (code, message) => Object.assign(new Error(message), { code });
const verOf = t => { const m = /bjus_logger version\s+(\d+)/.exec(t || ''); return m ? +m[1] : 0; };
const busy = e => e && (e.code === 'EBUSY' || e.code === 'EPERM' || e.code === 'EACCES');
const busyMsg = () => fail('busy', 'A file is in use. Close the game, then try again.');

function makeLogger(bundledPath, stashDir) {
  async function gameCheck(g) {
    if (!g || typeof g !== 'string' || !path.isAbsolute(g)) throw fail('no-game', 'Choose the log file or the chars folder first, so the app knows where the game is.');
    try { const s = await fs.stat(path.join(g, 'external')); if (!s.isDirectory()) throw 0; }
    catch (e) { throw fail('not-game', 'That does not look like the game folder: there is no "external" folder in it.'); }
  }
  const target = g => path.join(g, 'external', 'mods', NAME);
  const read = async p => { try { return await fs.readFile(p); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
  const exists = async p => (await read(p)) !== null;
  async function readInstalled(g) { const b = await read(target(g)); return b === null ? null : b.toString('utf8'); }

  // Write bytes to dst (via a temp file), check the size, only then remove src.
  async function put(dst, data, src) {
    await fs.mkdir(path.dirname(dst), { recursive: true });
    const tmp = dst + '.part';
    await fs.writeFile(tmp, data);
    if ((await fs.stat(tmp)).size !== data.length) { await fs.unlink(tmp).catch(() => {}); throw fail('verify', 'Could not copy a file safely. Nothing was removed.'); }
    await fs.rename(tmp, dst);
    if ((await fs.stat(dst)).size !== data.length) throw fail('verify', 'Could not copy a file safely. Nothing was removed.');
    if (src) await fs.unlink(src);
  }
  // game folder -> our storage
  async function stashOut(g) {
    const moved = [];
    for (const f of [LOG, ROSTER]) {
      const src = path.join(g, f), dst = path.join(stashDir, f);
      const cur = await read(src);
      if (cur === null) continue;
      if (f === LOG) {
        const old = await read(dst);
        await put(dst, old ? Buffer.concat([old, cur]) : cur, src); // chronological: older history first
        moved.push(f);
      } else { await put(dst, cur, src); moved.push(f); }
    }
    return moved;
  }
  // our storage -> game folder
  async function stashIn(g) {
    const moved = [];
    for (const f of [LOG, ROSTER]) {
      const src = path.join(stashDir, f), dst = path.join(g, f);
      const keep = await read(src);
      if (keep === null) continue;
      const cur = await read(dst);
      if (f === LOG) {
        await put(dst, cur && cur.length ? Buffer.concat([keep, cur]) : keep, src);
        moved.push(f);
      } else if (cur === null) { await put(dst, keep, src); moved.push(f); }
      else await fs.unlink(src); // the game already wrote a fresh roster: keep that one
    }
    return moved;
  }

  async function status(g) {
    await gameCheck(g);
    const bundled = verOf(await fs.readFile(bundledPath, 'utf8'));
    const cur = await readInstalled(g);
    const installed = cur !== null, ours = installed && cur.includes(MARK), v = installed ? verOf(cur) : 0;
    return { installed, ours, installedVersion: v, bundledVersion: bundled, outdated: installed && ours && v < bundled,
      dir: path.dirname(target(g)), kept: (await exists(path.join(stashDir, LOG))) || (await exists(path.join(stashDir, ROSTER))), stashDir };
  }
  async function install(g) {
    await gameCheck(g);
    const cur = await readInstalled(g);
    if (cur !== null && !cur.includes(MARK)) throw fail('foreign', 'A different file named ' + NAME + ' is already in the mods folder. It was left alone.');
    let restored = [];
    try {
      await fs.mkdir(path.dirname(target(g)), { recursive: true });
      await fs.writeFile(target(g), await fs.readFile(bundledPath, 'utf8'), 'utf8');
      restored = await stashIn(g);
    } catch (e) { if (busy(e)) throw busyMsg(); throw e; }
    return Object.assign(await status(g), { restored });
  }
  async function remove(g) {
    await gameCheck(g);
    const cur = await readInstalled(g);
    if (cur !== null && !cur.includes(MARK)) throw fail('foreign', 'A different file named ' + NAME + ' is in the mods folder. It was left alone.');
    let stashed = [];
    try {
      stashed = await stashOut(g); // history first: if this fails, the mod is still installed and nothing is lost
      if (cur !== null) await fs.unlink(target(g));
    } catch (e) { if (busy(e)) throw busyMsg(); throw e; }
    return Object.assign(await status(g), { stashed });
  }
  return { status, install, remove };
}
module.exports = { makeLogger, NAME };
