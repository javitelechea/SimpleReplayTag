#!/usr/bin/env node
/**
 * Versionado de la app para evitar módulos mezclados tras un deploy.
 *
 *   node tools/version.mjs check   → valida que todo use la misma versión (sale con error si no)
 *   node tools/version.mjs bump    → sube la versión en TODOS lados y regenera la lista de assets del SW
 *
 * Todo import relativo lleva ?v=N, igual que index.html y el service worker. Si una URL
 * cambia, el navegador y el CDN la piden de nuevo; si no, podrían servir un módulo viejo.
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const write = (p, s) => writeFileSync(join(root, p), s);

const jsFiles = readdirSync(join(root, 'js')).filter((f) => f.endsWith('.js')).sort();
const IMPORT_RE = /(from\s+['"])(\.\/[^'"?]+\.js)(\?v=\d+)?(['"])/g;

function currentVersion() {
  const m = read('sw.js').match(/const CACHE = 'srt-v(\d+)'/);
  if (!m) throw new Error("No encuentro CACHE = 'srt-vN' en sw.js");
  return Number(m[1]);
}

function buildAssets(v) {
  const list = [
    './', './index.html', `./css/index.css?v=${v}`,
    ...jsFiles.map((f) => `./js/${f}?v=${v}`),
    './manifest.webmanifest', './assets/icon.svg', './assets/favicon.svg', './assets/logo-arrow.svg',
  ];
  return `const ASSETS = [\n${list.map((u) => `  '${u}',`).join('\n')}\n];`;
}

function apply(v) {
  for (const f of jsFiles) {
    const src = read(`js/${f}`);
    const out = src.replace(IMPORT_RE, (_, a, path, _q, q) => `${a}${path}?v=${v}${q}`);
    if (out !== src) write(`js/${f}`, out);
  }
  let html = read('index.html');
  html = html.replace(/(css\/index\.css)\?v=\d+/, `$1?v=${v}`).replace(/(js\/main\.js)\?v=\d+/, `$1?v=${v}`);
  write('index.html', html);
  let sw = read('sw.js');
  sw = sw.replace(/const CACHE = 'srt-v\d+'/, `const CACHE = 'srt-v${v}'`);
  sw = sw.replace(/const ASSETS = \[[\s\S]*?\n\];/, buildAssets(v));
  write('sw.js', sw);
}

function check() {
  const v = currentVersion();
  const errors = [];
  for (const f of jsFiles) {
    const src = read(`js/${f}`);
    for (const m of src.matchAll(IMPORT_RE)) {
      if (m[3] !== `?v=${v}`) errors.push(`js/${f}: import "${m[2]}${m[3] || ''}" debería llevar ?v=${v}`);
    }
  }
  const html = read('index.html');
  for (const [name, re] of [['css/index.css', /css\/index\.css\?v=(\d+)/], ['js/main.js', /js\/main\.js\?v=(\d+)/]]) {
    const m = html.match(re);
    if (!m || Number(m[1]) !== v) errors.push(`index.html: ${name} debería llevar ?v=${v}`);
  }
  const sw = read('sw.js');
  const wanted = buildAssets(v);
  const got = (sw.match(/const ASSETS = \[[\s\S]*?\n\];/) || [''])[0];
  if (got !== wanted) errors.push('sw.js: la lista ASSETS no coincide con js/*.js y la versión actual (corré "bump")');
  return { v, errors };
}

const cmd = process.argv[2];
if (cmd === 'bump') {
  const next = currentVersion() + 1;
  apply(next);
  console.log(`Versión subida a ${next}`);
} else if (cmd === 'sync') {
  apply(currentVersion());
  console.log(`Sincronizado en la versión ${currentVersion()}`);
} else if (cmd === 'check') {
  const { v, errors } = check();
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log(`OK: todo en la versión ${v}`);
} else {
  console.log('Uso: node tools/version.mjs <check|bump|sync>');
  process.exit(2);
}
