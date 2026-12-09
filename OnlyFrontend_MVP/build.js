// =====================================================================
// BUILD DE ENTREGA · genera dist/bananos.html (un solo archivo, abre con doble clic)
// =====================================================================
// Uso (desde OnlyFrontend_MVP):  node build.js
// No modifica index.html, css/, js/ ni src/api/: solo lee y escribe en dist/.
// 1) esbuild junta js/app.js y sus imports (data.js, src/api/*.js) en un IIFE
//    sin import/export → dist/bundle.js
// 2) Se copia index.html, se cambia <link css/styles.css> por <style> y
//    <script type="module" src="js/app.js"> por <script> con el bundle.
// Única dependencia: esbuild, que se ejecuta con npx (sin package.json).

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');
const ESBUILD = 'esbuild@0.25.0';   // versión fija para que el build sea reproducible

const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const fail = m => { console.error('ERROR: ' + m); process.exit(1); };

// =====================================================================
// 1) BUNDLE JS CON ESBUILD (IIFE, modo estricto como los módulos)
// =====================================================================
fs.mkdirSync(DIST, { recursive: true });
execSync(
  `npx --yes ${ESBUILD} js/app.js --bundle --format=iife --charset=utf8 ` +
  `--banner:js="\\"use strict\\";" --outfile=dist/bundle.js --log-level=warning`,
  { cwd: ROOT, stdio: 'inherit' }
);
const js = rd('dist/bundle.js')
  .replace(/<\/script/gi, '<\\/script')   // que el JS no cierre la etiqueta <script>
  .replace(/<!--/g, '<\\!--');
if (/^\s*(import|export)\s/m.test(js)) fail('el bundle aún tiene import/export');

// =====================================================================
// 2) CSS INLINE (imágenes locales de url() pasan a base64)
// =====================================================================
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
  svg: 'image/svg+xml', webp: 'image/webp', ico: 'image/x-icon', woff2: 'font/woff2', woff: 'font/woff' };
const toData = (rel, baseDir) => {
  const f = path.join(ROOT, baseDir, rel), ext = path.extname(f).slice(1).toLowerCase();
  if (!fs.existsSync(f) || !MIME[ext]) fail('recurso local no encontrado o tipo desconocido: ' + rel);
  return `data:${MIME[ext]};base64,${fs.readFileSync(f).toString('base64')}`;
};
const esLocal = u => !/^(data:|https?:|\/\/|#)/i.test(u);

const css = rd('css/styles.css')
  .replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, u) => esLocal(u) ? `url("${toData(u, 'css')}")` : m)
  .replace(/<\/style/gi, '<\\/style');

// =====================================================================
// 3) ARMAR EL HTML
// =====================================================================
let html = rd('index.html');
const LINK = /<link\s+rel="stylesheet"\s+href="css\/styles\.css"\s*>/;
const SCRIPT = /<script\s+type="module"\s+src="js\/app\.js"\s*><\/script>/;
if (!LINK.test(html)) fail('no se encontró <link rel="stylesheet" href="css/styles.css"> en index.html');
if (!SCRIPT.test(html)) fail('no se encontró <script type="module" src="js/app.js"> en index.html');

html = html
  .replace(LINK, () => `<style>\n${css}\n</style>`)
  .replace(SCRIPT, () => `<script>\n${js}\n</script>`);

// Imágenes locales en <img src> / <link rel=icon href> → base64
html = html.replace(/(<(?:img|link)[^>]*\s(?:src|href)=")([^"]+)(")/gi,
  (m, a, u, b) => (esLocal(u) && !/fonts\.g/.test(u)) ? a + toData(u, '.') + b : m);

// =====================================================================
// 4) REVISIÓN: no deben quedar rutas locales a css/js/imágenes
// =====================================================================
const restos = [...html.matchAll(/\s(?:src|href)="([^"]+)"/gi)].map(m => m[1]).filter(esLocal);
if (restos.length) fail('quedan rutas locales: ' + restos.join(', '));

fs.writeFileSync(path.join(DIST, 'bananos.html'), html, 'utf8');
const kb = n => (n / 1024).toFixed(1) + ' KB';
console.log(`OK dist/bananos.html (${kb(Buffer.byteLength(html))}) · bundle ${kb(Buffer.byteLength(js))} · css ${kb(Buffer.byteLength(css))}`);
