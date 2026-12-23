// Node-side file and window helpers that stand in for the Claude desktop app's API.
// Used by main.js (through IPC) and by the tests.
const fs = require('fs/promises');
const path = require('path');

async function readFile(p, enc) {
  if (enc === 'utf8' || enc === 'utf-8') return fs.readFile(p, 'utf8');
  const b = await fs.readFile(p);
  return new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
}
async function writeFile(p, data, enc) {
  if (typeof data === 'string') return fs.writeFile(p, data, enc || 'utf8');
  return fs.writeFile(p, Buffer.from(data));
}
async function stat(p) {
  const s = await fs.stat(p);
  return { size: s.size, isDirectory: s.isDirectory(), isFile: s.isFile(), mtimeMs: s.mtimeMs };
}
async function readdir(p) {
  const list = await fs.readdir(p, { withFileTypes: true });
  return list.map(e => ({ name: e.name, isDirectory: e.isDirectory(), isFile: e.isFile() }));
}
module.exports = { readFile, writeFile, stat, readdir, path };
