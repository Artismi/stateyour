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
for (const [nome, sopra, min] of [['nuovo', [148, 118, 86], 'mica'], ['vecchio', null, 'feldspato']]) for (const nm of [300, 20, 2]) {
  await p.evaluate(async ([sopra, min, nm]) => { const { luogoDelModello } = await import('/src/molecole_pdb/bagno_luogo.js');
    const l = luogoDelModello({ indirizzo: 'prova/micro/granello', lato: 0, mezzo: 'roccia', minerali: [{ nome: min, frazione: 1 }], pianeta: { clima: { T: 290, pressione: 1e5 } }, porosita: 0.45, saturazione: 1, coloreSopra: sopra }); if (sopra) l.granoM = 120e-6;
    window.__camera.montaBagno(l, { distNm: nm }); }, [sopra, min, nm]);
  await p.waitForFunction(() => { const v = window.__camera.vistaAtomi; return v && v.mezzo && v.inAttesa === 0 && v.statistiche().celle > 0; }, null, { timeout: 900000, polling: 500 });
  await p.waitForTimeout(1500);
  const m = await p.evaluate(() => { const v = window.__camera.vistaAtomi, c = document.createElement('canvas'); c.width = 64; c.height = 40; const x = c.getContext('2d'); x.drawImage(v.gl.canvas, 0, 0, 64, 40); const d = x.getImageData(0, 0, 64, 40).data; const s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += d[i + k]; return s.map((v) => Math.round(v / (d.length / 4))) + ' ' + document.getElementById('dove').textContent; });
  console.log(nome, nm, 'nm', m); await p.screenshot({ path: `${S}bm_${nome}_${nm}.png` });
}
await b.close(); server.close();
