// Build the single-file shareable VANESSA.html:
// bundles src/main.js + Three.js (esbuild) and inlines CSS + JS into one
// HTML file that works from a double-click (file://) — no server, no Node,
// no install for the friend who receives it. Progress/state still uses
// localStorage when the browser allows it on file:// (SaveSystem degrades
// gracefully where it doesn't).
//
//   npm install        # once (devDependencies: three, esbuild)
//   npm run build:share
//   → share/VANESSA.html   (~1.5 MB, send it anywhere)
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, unlinkSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmpJs = join(root, 'share', '.bundle.tmp.js');
mkdirSync(join(root, 'share'), { recursive: true });

await build({
  entryPoints: [join(root, 'src/main.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  outfile: tmpJs,
  logLevel: 'warning',
});

let bundle = readFileSync(tmpJs, 'utf8');
if (existsSync(tmpJs)) unlinkSync(tmpJs);
const scriptClosings = bundle.split('</script').length - 1;
if (scriptClosings > 0) bundle = bundle.replaceAll('</script', '<\\/script');

const css = readFileSync(join(root, 'styles.css'), 'utf8');
let html = readFileSync(join(root, 'index.html'), 'utf8');

const mustReplace = (htmlText, needle, replacement, label) => {
  if (!htmlText.includes(needle)) throw new Error(`build-share: anchor not found: ${label}`);
  return htmlText.replace(needle, replacement);
};

html = mustReplace(html, '<link rel="stylesheet" href="./styles.css">', `<style>\n${css}\n</style>`, 'stylesheet link');
html = html.replace(/<script type="importmap">[\s\S]*?<\/script>\s*/, '');
html = mustReplace(html, '<script type="module" src="./src/main.js"></script>', `<script>\n${bundle}\n</script>`, 'module script');

const out = join(root, 'share', 'VANESSA.html');
writeFileSync(out, html, 'utf8');
console.log(`share/VANESSA.html written (${(html.length / 1024).toFixed(0)} KiB, ${scriptClosings} escaped script-close sequences)`);
console.log('Send this single file to your friends — they double-click it and play. No install needed.');
