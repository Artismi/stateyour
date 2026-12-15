// discesa.mjs — LA DISCESA E LA RISALITA AUTOMATICHE della camera continua (src/continua), con le misure e le foto.
// Le soglie e il metodo sono fissati PRIMA di misurare in DOSSIER.md (qui accanto). Uso (dalla radice del repo):
//   node prove/camera_continua/discesa.mjs            (le misure e le foto, ~15 minuti col navigatore senza scheda grafica)
//   SOLO_MISURE=1 node prove/camera_continua/discesa.mjs
//   SONDA=/cartella [SONDA_E=7,4,1]: solo qualche fotogramma a esposizioni diverse, per guardarci dentro
//   TRACCIA=/percorso/traccia.json: la traccia di Chromium della discesa (compiti e raccolte della memoria)
// Il navigatore è Chromium di Playwright con swiftshader (la grafica emulata sulla CPU, come le altre prove nel navigatore).
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const QUI = dirname(fileURLToPath(import.meta.url)), RADICE = join(QUI, '..', '..');
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm' };
const server = createServer((q, r) => { const f = join(RADICE, decodeURIComponent(q.url.split('?')[0])); try { const d = readFileSync(f); r.writeHead(200, { 'Content-Type': TIPI[extname(f)] || 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || '/opt/node-tools/node_modules/playwright');
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
const p = await b.newPage({ viewport: { width: 640, height: 400 }, deviceScaleFactor: 2 }); p.setDefaultTimeout(1800000);
p.on('pageerror', (e) => console.log('ERRORE', e.message.slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('console', m.text().slice(0, 300)); });
const t0 = Date.now(), log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)} s]`, ...a);
await p.goto(`http://127.0.0.1:${server.address().port}/index.html`);
await p.waitForFunction(() => window.__camera?.universo3d?.pronto?.(), null, { timeout: 1200000, polling: 1000 });
for (let i = 0; i < 900; i++) { if (await p.evaluate(async () => { const m = await import('/src/camera/mappa.js'), v = window.__camera.universo3d.viaOra(); if (v.pianeta == null) return false; m.preparaSuperficie(v); return !!m.superficieDi(v) && !!window.__camera.mondo3d; })) break; await p.waitForTimeout(2000); }
log('il pianeta è pronto', await p.evaluate(() => JSON.stringify(window.__camera.universo3d.viaOra())));
// IL PUNTO (DOSSIER.md): la cella di terra della superficie (256×128) più vicina al punto che lo spazio 3D guarda all'avvio; L'ISTANTE:
// il primo, a passi di 1/96 di giorno, in cui la stella sta fra 35° e 45° sull'orizzonte del punto salendo
const scelta = await p.evaluate(async () => {
  const { superficieDi } = await import('/src/camera/mappa.js'), { versoStellaLocale } = await import('/src/continua/stato.js');
  const v = window.__camera.universo3d.viaOra(), S = superficieDi(v), se = S.se, dv = window.__camera.mondo3d.dove(), W = se.W, H = se.H;
  let best = null; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { if (!(se.alt[j * W + i] > se.mare)) continue; const lon = ((i + 0.5) / W) * 2 * Math.PI - Math.PI, lat = Math.PI / 2 - ((j + 0.5) / H) * Math.PI;
    const c = Math.sin(lat) * Math.sin(dv.lat) + Math.cos(lat) * Math.cos(dv.lat) * Math.cos(lon - dv.lon), a = Math.acos(Math.max(-1, Math.min(1, c))); if (!best || a < best.a) best = { lon, lat, a }; }
  const t0 = window.__camera.mondo3d.tempo.t, g = S.P.giorno || 86400; let t = t0;
  for (let k = 0; k < 96 * 2; k++) { const tt = t0 + (k * g) / 96, s1 = versoStellaLocale(S.P, best.lon, best.lat, tt)[2], s0 = versoStellaLocale(S.P, best.lon, best.lat, tt - g / 96)[2]; if (s1 > Math.sin(35 * Math.PI / 180) && s1 < Math.sin(45 * Math.PI / 180) && s1 > s0) { t = tt; break; } }
  return { lon: best.lon, lat: best.lat, t, giorno: g };
});
log('il punto', scelta);
await p.evaluate(async (sc) => { const c = await window.__camera.apriContinua({ lon: sc.lon, lat: sc.lat, d: 1e7, t: sc.t }); window.__cc = c; }, scelta);
// LA RISOLUZIONE DELLE MISURE: la tela a 320×200 pixel (il costo della CPU non dipende dai pixel; quello della scheda emulata sì)
const pronta = async (tetto = 600000) => p.waitForFunction(() => { const c = window.__cc, s = c.stato.s; return c.resa.pronti() && c.prodotti().length > 0 && c.prodotti().every((x) => !(s <= x.sMax && s >= x.sMin) || c.statoProdotti.get(x.chiave) === 'pronto' || c.statoProdotti.get(x.chiave) === 'errore'); }, null, { timeout: tetto, polling: 500 }).catch(() => log('(non tutto pronto entro il tetto)'));
await p.evaluate(() => { const c = window.__cc; c.tela.width = 320; c.tela.height = 200; });
await pronta();
// IL PROTOCOLLO (DOSSIER.md): fermi in cima, i fili preparano la colonna del punto (anticipo.js FERMO); si scende quando è tutta
// pronta (i tempi a freddo di ogni prodotto si scrivono a parte: `arrivati`). SENZA_DISEGNO=1: la prova di controllo, la stessa
// discesa senza disegnare (niente scheda grafica emulata): resta il costo della CPU del filo principale
await p.waitForFunction(() => { const c = window.__cc; return c.prodotti().length > 0 && c.prodotti().every((x) => ['pronto', 'errore'].includes(c.statoProdotti.get(x.chiave))) && (!c.vista || true); }, null, { timeout: 1200000, polling: 1000 }).catch(() => log('(la colonna non è pronta entro 20 minuti)'));
await p.waitForTimeout(3000); if (process.env.SENZA_DISEGNO) await p.evaluate(() => { window.__cc.disegno = false; });
log('la colonna è pronta; prodotti:', await p.evaluate(() => [...window.__cc.statoProdotti.entries()].map(([k, v]) => `${k.slice(0, 18)}=${v}`).join(' ')));
// LA DISCESA E LA RISALITA: 170 scatti giù (10⁷ → 10⁻¹⁰ m) e 170 su, a 10 scatti al secondo (una decade al secondo: DOSSIER.md)
if (process.env.SONDA) {
  for (const e of (process.env.SONDA_E || '7,4,1').split(',').map(Number)) { await p.evaluate((e) => { const c = window.__cc; const n = Math.round((Math.log(10 ** e) - c.stato.s) / (Math.LN10 / 10)); if (n) c.scatto(n); }, e); await p.waitForTimeout(3000);
    for (const x of (process.env.SONDA_DBG ? [1, 2, 3, 4, 5, 6, 7, 0] : [1, 0.1, 0.01])) { const dbg = process.env.SONDA_DBG ? x : 0, espo = process.env.SONDA_DBG ? 1 : x;
      const r = await p.evaluate(([espo, dbg]) => { globalThis.__dbg = dbg; const c = window.__cc, V = c.vistaDi(c.stato), v = V.strati[0][1]; c.resa.disegna(v, null, 0, espo); return { d: V.d }; }, [espo, dbg]);
      console.log('sonda', e, x, JSON.stringify(r)); await p.locator('canvas').last().screenshot({ path: `${process.env.SONDA}/s${e}_${x}.png` }); } }
  await b.close(); server.close(); process.exit(0); }
if (process.env.TRACCIA) await b.startTracing(p, { path: process.env.TRACCIA, categories: ['toplevel', 'devtools.timeline', 'blink.user_timing'] });
const misure = await p.evaluate(async () => {
  const c = window.__cc; c.continuo = true; const lunghi = [], buchi = [], dOra = () => Math.exp(c.stato.s);
  const po = new PerformanceObserver((l) => { for (const e of l.getEntries()) lunghi.push({ ms: e.duration, d: dOra() }); }); po.observe({ type: 'longtask', buffered: false });
  // IL MONITOR DEI BUCHI: un messaggio dopo l'altro sul filo principale; un buco fra due è un compito (o un aggiornamento della pagina) lungo tanto
  const ch = new MessageChannel(); let prima = performance.now(), via = true; ch.port1.onmessage = () => { const ora = performance.now(); if (ora - prima > 16) buchi.push({ ms: ora - prima, d: dOra(), t: ora }); prima = ora; if (via) ch.port2.postMessage(0); }; ch.port2.postMessage(0);
  const s0 = structuredClone(c.stato); c.azzeraConti(); c.misure.cpu.clear(); c.misure.gl.clear(); const intervalli = new Map(); let ultimo = 0;
  const f = (ms) => { if (ultimo) { const dec = Math.floor(Math.log10(dOra())); (intervalli.get(dec) || intervalli.set(dec, []).get(dec)).push(ms - ultimo); } ultimo = ms; if (via) requestAnimationFrame(f); }; requestAnimationFrame(f);
  const scatti = async (n, verso) => { for (let i = 0; i < n; i++) { c.scatto(verso); await new Promise((r) => setTimeout(r, 100)); } while (c.rotella.attivo) await new Promise((r) => setTimeout(r, 50)); };
  const tGiu = performance.now(); performance.mark('giu'); await scatti(170, -1); const fondo = { d: dOra(), ms: performance.now() - tGiu };
  const cpuGiu = Object.fromEntries([...c.misure.cpu].map(([k, v]) => [k, v.slice()])), glGiu = Object.fromEntries([...c.misure.gl].map(([k, v]) => [k, v.slice()]));
  await scatti(170, 1); const fine = structuredClone(c.stato); via = false; po.disconnect();
  const uguale = (a, b) => (typeof a === 'number' ? Object.is(a, b) : a && typeof a === 'object' ? Object.keys({ ...a, ...b }).every((k) => uguale(a[k], b[k])) : a === b);
  const stat = (v) => { v = v.slice().sort((a, b) => a - b); return { n: v.length, mediana: v[Math.floor(v.length / 2)], p95: v[Math.floor(v.length * 0.95)], max: v[v.length - 1] }; };
  const per = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, stat(v)]));
  return { fondo, reversibile: uguale(s0, fine), cpuGiu: per(cpuGiu), glGiu: per(glGiu), cpuTutto: per(Object.fromEntries(c.misure.cpu)), intervalli: per(Object.fromEntries(intervalli)),
    lunghi, buchi, lenti: c.misure.lenti.filter((x) => x.t > tGiu), messaggi: c.misure.messaggi.filter((x) => x.t > tGiu), tGiu, tardi: c.conti.tardi, arrivati: c.conti.arrivati.map((a) => ({ k: a.k.slice(0, 40), ms: a.ms && Math.round(a.ms), dDec: +(a.s / Math.LN10).toFixed(2) })), stime: c.stime.tutte(), memoria: { prodotti: c.memoria.totale, tetto: c.memoria.tetto, mucchio: performance.memory?.usedJSHeapSize } };
});
if (process.env.TRACCIA) await b.stopTracing();
mkdirSync(QUI, { recursive: true }); writeFileSync(join(QUI, process.env.SENZA_DISEGNO ? 'misure_senza_disegno.json' : 'misure.json'), JSON.stringify({ scelta, ...misure }, null, 1));
const sopra16 = misure.buchi.filter((x) => x.ms > 16);
log(`discesa fino a d = ${misure.fondo.d.toExponential(2)} m in ${(misure.fondo.ms / 1000).toFixed(1)} s; reversibile: ${misure.reversibile}`);
log(`buchi del filo principale oltre 16 ms: ${sopra16.length} (il più lungo ${Math.max(0, ...sopra16.map((x) => x.ms)).toFixed(0)} ms); compiti lunghi (≥ 50 ms, Long Tasks API): ${misure.lunghi.length}; in ritardo: ${misure.tardi.length}`);
for (const [k, v] of Object.entries(misure.cpuGiu).sort((a, b) => b[0] - a[0])) log(`  1e${k} m: CPU ${v.mediana.toFixed(2)} ms (p95 ${v.p95.toFixed(2)}, max ${v.max.toFixed(2)}), chiamate GL ${misure.glGiu[k]?.mediana.toFixed(2)} ms, intervallo ${misure.intervalli[k]?.mediana.toFixed(0)} ms`);
if (!process.env.SOLO_MISURE) {
  // LE FOTO: una per decade, a deviceScaleFactor 2 (1280×800 pixel), quando ciò che serve lì è pronto
  await p.evaluate(() => { const c = window.__cc; c.continuo = true; c.tela.width = 1280; c.tela.height = 800; }); // (sempre disegnata: il cambio di misura svuota la tela)
  for (let e = 7; e >= -10; e--) {
    await p.evaluate((e) => { const c = window.__cc; const n = Math.round((Math.log(10 ** e) - c.stato.s) / (Math.LN10 / 10)); if (n) c.scatto(n); }, e);
    await p.waitForFunction(() => !window.__cc.rotella.attivo, null, { polling: 100 }); await pronta(300000); await p.waitForTimeout(1500);
    const info = await p.evaluate(() => { const v = window.__cc.vista; return { d: v.d, pesi: v.pesi, strati: v.strati.map((x) => x[0]) }; });
    await p.screenshot({ path: join(QUI, `d_1e${e < 0 ? '-' : '+'}${String(Math.abs(e)).padStart(2, '0')}.png`) }); log('foto', e, JSON.stringify(info));
  }
}
await b.close(); server.close(); log('fatto');
