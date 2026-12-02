// foto.mjs — le foto dell'atlante molecolare (Playwright, Chromium, deviceScaleFactor 2).
// Uso: NODE_PATH=… node strumenti/nodo.cjs prove/molecole_pdb/foto.mjs   (serve la pagina da sé, su una porta libera)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const radice = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), qui = path.dirname(fileURLToPath(import.meta.url));
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.cif': 'text/plain', '.pdb': 'text/plain', '.css': 'text/css' };
const server = http.createServer((q, r) => { const f = path.join(radice, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(radice) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TIPI[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => server.listen(0, ok));
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pagina = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
pagina.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); }); pagina.on('pageerror', (e) => console.log('errore:', e.message));
for (const [codice, attesa, colori] of [['1HHO', 1, 'catene'], ['1CRN', 1, 'struttura'], ['1BNA', 1, 'catene'], ['1BL8', 1, 'catene']]) {
  await pagina.goto(`http://localhost:${server.address().port}/prove/molecole_pdb/atlante.html?pdb=${codice}`);
  await pagina.waitForFunction(() => window.atlante?.stato?.modi, null, { timeout: 60000 });
  if (colori === 'struttura') await pagina.click('[data-a="colori"]');
  await pagina.waitForTimeout(attesa * 1000);
  const fps = await pagina.evaluate(() => new Promise((ok) => { let n = 0; const t0 = performance.now(); const f = () => { if (++n < 30) requestAnimationFrame(f); else ok(30000 / (performance.now() - t0)); }; requestAnimationFrame(f); }));
  const info = await pagina.textContent('.atlante .info');
  console.log(codice, info.replace(/\s+/g, ' ').slice(0, 200), `· ${fps.toFixed(1)} fps (swiftshader)`);
  await pagina.screenshot({ path: path.join(qui, `${codice.toLowerCase()}_${colori}.png`) });
}
await browser.close(); server.close();
