// Builds app/ from src/tracker.html: same page as the Claude artifact, with the fonts bundled so it works offline.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const out = path.join(root, 'app');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'fonts'), { recursive: true });
const fonts = [
  ['Bangers', 'bangers', [400]], ['Bebas Neue', 'bebas-neue', [400]], ['Anton', 'anton', [400]], ['Oswald', 'oswald', [400]],
  ['Russo One', 'russo-one', [400]], ['Black Ops One', 'black-ops-one', [400]], ['Orbitron', 'orbitron', [400]],
  ['Press Start 2P', 'press-start-2p', [400]], ['Permanent Marker', 'permanent-marker', [400]], ['Righteous', 'righteous', [400]],
  ['Cinzel', 'cinzel', [400]], ['Playfair Display', 'playfair-display', [400]],
  ['Inter', 'inter', [400, 600, 800]], ['Roboto', 'roboto', [400, 700, 900]], ['Nunito', 'nunito', [400, 600, 800]],
  ['Poppins', 'poppins', [400, 600, 800]], ['Merriweather', 'merriweather', [400, 700, 900]], ['Lora', 'lora', [400, 600, 700]],
  ['JetBrains Mono', 'jetbrains-mono', [400, 600, 800]],
];
let css = '';
for (const [fam, slug, weights] of fonts) {
  for (const w of weights) {
    const file = `${slug}-latin-${w}-normal`;
    const src = path.join(root, 'node_modules', '@fontsource', slug, 'files', file + '.woff2');
    fs.copyFileSync(src, path.join(out, 'fonts', file + '.woff2'));
    css += `@font-face{font-family:'${fam}';font-style:normal;font-weight:${w};font-display:swap;src:url(fonts/${file}.woff2) format('woff2')}\n`;
  }
}
fs.writeFileSync(path.join(out, 'fonts.css'), css);
let html = fs.readFileSync(path.join(root, 'src', 'tracker.html'), 'utf8');
const link = /<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/;
if (!link.test(html)) throw new Error('fonts link not found in tracker.html');
html = html.replace(link, '<link rel="stylesheet" href="fonts.css">');
// --lock: the shared release. Built-in profiles can't be edited. Without it you get the author build.
if (process.argv.includes('--lock')) {
  const mark = '/*@LOCKED*/false/*@END*/';
  if (!html.includes(mark)) throw new Error('lock marker not found in tracker.html');
  html = html.replace(mark, '/*@LOCKED*/true/*@END*/');
  console.log('Building the LOCKED release');
} else console.log('Building the AUTHOR version (profiles editable)');
fs.copyFileSync(path.join(root, 'bjus-tracker', 'bjus_logger.lua'), path.join(out, 'bjus_logger.lua'));
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.writeFileSync(path.join(out, 'channel.json'), JSON.stringify({ locked: process.argv.includes('--lock') }));
console.log('built app/index.html', html.length, 'bytes');
