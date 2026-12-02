// foto.mjs — l'Atlante con ATP e colesterolo (dal grafo), una specie della rete dell'universo, e la riapertura dalla memoria
// senza rete (Playwright, Chromium, deviceScaleFactor 2).
// Uso: NODE_PATH=/opt/node-tools/node_modules node strumenti/nodo.cjs prove/molecole_tutte/foto.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const radice = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), qui = path.dirname(fileURLToPath(import.meta.url));
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.cif': 'text/plain', '.pdb': 'text/plain' };
const server = http.createServer((q, r) => { const f = path.join(radice, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(radice) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TIPI[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => server.listen(0, ok));
const base = `http://localhost:${server.address().port}/prove/molecole_tutte/atlante.html`;
const { chromium } = createRequire(import.meta.url)('playwright');
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost' } : undefined;
const browser = await chromium.launch({ proxy, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, ignoreHTTPSErrors: true });
const pagina = await ctx.newPage();
pagina.on('pageerror', (e) => console.log('errore:', e.message));
const apri = async (testo, attesa = 90000) => { await pagina.evaluate((t) => window.atlante.carica(t), testo); await pagina.waitForFunction(() => !/si apre…/.test(document.querySelector('.atlante .info').textContent), null, { timeout: attesa }); await pagina.waitForTimeout(400); return (await pagina.textContent('.atlante .info')).replace(/\s+/g, ' '); };
await pagina.goto(base); await pagina.waitForFunction(() => window.atlante);
for (const [nome, smi] of [['atp', 'Nc1ncnc2c1ncn2[C@@H]1O[C@H](COP(=O)(O)OP(=O)(O)OP(=O)(O)O)[C@@H](O)[C@H]1O'], ['colesterolo', 'C[C@H](CCCC(C)C)[C@H]1CC[C@@H]2[C@@]1(CC[C@H]3[C@H]2CC=C4[C@@]3(CC[C@@H](C4)O)C)C']]) {
  const t0 = Date.now(), info = await apri(smi); console.log(`${nome} (${Date.now() - t0} ms): ${info.slice(0, 160)}`);
  await pagina.screenshot({ path: path.join(qui, `${nome}.png`) });
}
// una specie della rete dell'universo: l'elenco, poi un clic
await pagina.click('[data-a="universo"]'); await pagina.waitForSelector('[data-universo]', { timeout: 60000 });
const quante = await pagina.locator('[data-universo]').count(); await pagina.locator('[data-universo]').nth(Math.min(25, quante - 1)).click();
await pagina.waitForFunction(() => { const t = document.querySelector('.atlante .info').textContent; return /universo/.test(t) && !/si apre…/.test(t); }, null, { timeout: 90000 }); await pagina.waitForTimeout(400);
console.log(`universo: ${quante} bottoni; ${(await pagina.textContent('.atlante .info')).replace(/\s+/g, ' ').slice(0, 160)}`);
await pagina.screenshot({ path: path.join(qui, 'specie_universo.png') });
// dalla rete una volta (il ligando ATP del PDB), poi SENZA RETE: tutto ciò che non è localhost si interrompe
const ccd = await apri('ccd:ATP'); console.log(`ccd:ATP con la rete: ${ccd.slice(0, 120)}`);
await pagina.route((u) => !u.href.startsWith('http://localhost'), (r) => r.abort());
await pagina.reload(); await pagina.waitForFunction(() => window.atlante);
for (const t of ['ccd:ATP', 'Nc1ncnc2c1ncn2[C@@H]1O[C@H](COP(=O)(O)OP(=O)(O)OP(=O)(O)O)[C@@H](O)[C@H]1O']) {
  const info = await apri(t), st = await pagina.evaluate(() => ({ ...window.statistiche }));
  console.log(`senza rete, ${t.slice(0, 12)}: ${/errore/.test(await pagina.innerHTML('.atlante .info')) ? 'ERRORE' : 'aperta'} (letti dalla memoria ${st.letti}, calcolati ${st.calcolati}) — ${info.slice(0, 100)}`);
}
const nuova = await apri('ccd:GTP'); console.log(`senza rete, ccd:GTP mai vista: ${nuova.slice(0, 120)}`);
await browser.close(); server.close();
