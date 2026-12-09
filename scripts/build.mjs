// Bundles src/ -> www/ (IIFE, ES2018/chrome61), converts CSS logical properties for old WebViews.
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const out = path.join(root, 'www');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'fonts'), { recursive: true });

await build({
  entryPoints: [path.join(root, 'src/js/main.js')], bundle: true, minify: true, format: 'iife', target: 'chrome61', outfile: path.join(out, 'game.js'),
  legalComments: 'none', logLevel: 'warning',
});
let js = fs.readFileSync(path.join(out, 'game.js'), 'utf8').replace('__VERSION__', pkg.version);
fs.writeFileSync(path.join(out, 'game.js'), js);
fs.copyFileSync(path.join(root, 'src/boot.js'), path.join(out, 'boot.js'));
for (const f of fs.readdirSync(path.join(root, 'src/fonts'))) fs.copyFileSync(path.join(root, 'src/fonts', f), path.join(out, 'fonts', f));

// html with inlined logo symbol
const logo = fs.readFileSync(path.join(root, 'assets/logo-symbol.svg'), 'utf8').trim();
fs.writeFileSync(path.join(out, 'index.html'), fs.readFileSync(path.join(root, 'src/index.html'), 'utf8').replace('<!--LOGO-->', logo));

// CSS: replace logical properties by direction-specific physical equivalents (Chrome < 69 has no *-inline-*)
let css = fs.readFileSync(path.join(root, 'src/style.css'), 'utf8');
const LOG = /(margin|padding|border)-inline-(start|end)\s*:\s*([^;}]+)/g;
css = css.replace(/([^{}@]+)\{([^{}]*)\}/g, (m, sel, body) => {
  if (!/-inline-(start|end)/.test(body)) return m;
  const keep = []; const ltr = []; const rtl = [];
  for (const d of body.split(';')) {
    const t = d.trim(); if (!t) continue;
    const mm = /^(margin|padding|border)-inline-(start|end)\s*:\s*(.+)$/.exec(t);
    if (!mm) { keep.push(t); continue; }
    const [, p, side, val] = mm;
    ltr.push(p + '-' + (side === 'start' ? 'left' : 'right') + ':' + val);
    rtl.push(p + '-' + (side === 'start' ? 'right' : 'left') + ':' + val);
  }
  const sels = sel.split(',').map((x) => x.trim());
  const pre = (d) => sels.map((x) => 'html[dir=' + d + '] ' + x).join(',');
  return (keep.length ? sels.join(',') + '{' + keep.join(';') + '}' : '') + pre('ltr') + '{' + ltr.join(';') + '}' + pre('rtl') + '{' + rtl.join(';') + '}';
});
if (/inline-(start|end)/.test(css)) throw new Error('logical properties left in CSS');
fs.writeFileSync(path.join(out, 'style.css'), css);
fs.writeFileSync(path.join(out, 'LICENSE-fonts.txt'), fs.readFileSync(path.join(root, 'src/fonts/OFL.txt')));

// ES check
try { execFileSync('node', [path.join(root, 'node_modules/es-check/lib/cli/index.js'), 'es2018', path.join(out, 'game.js'), path.join(out, 'boot.js')], { stdio: 'inherit' }); }
catch (e) { console.error('es-check failed'); process.exit(1); }
const size = fs.statSync(path.join(out, 'game.js')).size;
console.log('build ok: game.js ' + (size / 1024).toFixed(0) + ' KB, version ' + pkg.version);
