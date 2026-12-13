import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createRequire } from 'node:module';
const RADICE = '/home/user/stateyour', TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm' };
const server = createServer((q, r) => { const f = join(RADICE, decodeURIComponent(q.url.split('?')[0])); try { const d = readFileSync(f); r.writeHead(200, { 'Content-Type': TIPI[extname(f)] || 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const { chromium } = createRequire('/home/user/stateyour/x.js')('playwright');
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 } }); p.setDefaultTimeout(900000);
p.on('pageerror', (e) => console.log('ERRORE', e.message.slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('console', m.text().slice(0, 300)); });
await p.goto(`http://127.0.0.1:${server.address().port}/index.html`);
await p.waitForFunction(() => window.__camera?.universo3d?.pronto?.(), null, { timeout: 600000, polling: 1000 });
const S = process.env.USCITA || '/tmp/';
for (const nm of [20, 6, 2.5]) {
  await p.evaluate(async (nm) => { const { luogoDelModello } = await import('/src/molecole_pdb/bagno_luogo.js'), { faseOrganica } = await import('/src/molecole_pdb/organica_suolo.js'), B = await import('/src/molecole_pdb/bagno_pieno.js');
    const l = luogoDelModello({ indirizzo: 'prova/micro/organica', lato: 0, mezzo: 'roccia', pianeta: { clima: { T: 290, pressione: 1e5 } }, minerali: [{ nome: 'quarzo', frazione: 1 }], porosita: 0.45, saturazione: 1, coloreSopra: [128, 104, 80], organico: faseOrganica() });
    const M = await B.preparaMezzo(l); let q = null; for (let x = 0; x < 4000 && !q; x += 2) if (B.faseIn(M, x, 0, 0) === M.organico) q = [x / 10, 0, 0];
    window.__camera.montaBagno(l, { distNm: nm }); window.__camera.vistaAtomi.camera.bersaglio = q; window.__camera.vistaAtomi.cambia(); window.__q = q; }, nm);
  await p.waitForFunction(() => { const v = window.__camera.vistaAtomi; return v && v.mezzo && v.inAttesa === 0 && v.statistiche().celle > 0; }, null, { timeout: 900000, polling: 500 });
  await p.waitForTimeout(3000); await p.waitForFunction(() => window.__camera.vistaAtomi.inAttesa === 0, null, { timeout: 900000, polling: 500 }); await p.waitForTimeout(1500);
  console.log(nm, 'nm', await p.evaluate(() => JSON.stringify(window.__q) + ' ' + document.getElementById('dove').textContent));
  await p.screenshot({ path: `${S}org_${nm}.png` });
}
await b.close(); server.close();
