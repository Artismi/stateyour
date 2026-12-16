// discesa.mjs — LA DISCESA E LA RISALITA AUTOMATICHE della camera continua (src/continua), con le misure e le foto.
// Le soglie e il metodo sono fissati PRIMA di misurare in DOSSIER.md (qui accanto). Uso (dalla radice del repo):
//   node prove/camera_continua/discesa.mjs            (le misure e le foto, ~15 minuti col navigatore senza scheda grafica)
//   SOLO_MISURE=1 node prove/camera_continua/discesa.mjs
//   SOLO_FOTO=1: solo le foto e i confronti (senza la discesa misurata)
//   TRACCIA=/percorso/traccia.json: la traccia di Chromium della discesa (compiti e raccolte della memoria)
// Il navigatore è Chromium di Playwright con swiftshader (la grafica emulata sulla CPU, come le altre prove nel navigatore).
// Il cane da guardia della GPU è spento (--disable-gpu-watchdog): sulla scheda emulata la prima esecuzione dello shader della
// montagna (compilato lì da SwiftShader) supera i suoi 10 s e il processo della GPU verrebbe ucciso; su una scheda vera no.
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
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--disable-gpu-watchdog'] });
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
  // (la cella più alta della superficie entro 60° dall'equatore — il riquadro del terreno è in longitudine e latitudine, e verso i poli
  // i meridiani si stringono —: lì la scala montana ha qualcosa da mostrare)
  let best = null; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const h = se.alt[j * W + i], la = Math.PI / 2 - ((j + 0.5) / H) * Math.PI; if (Math.cos(la) < 0.5 || !(h > se.mare) || (best && h <= best.h)) continue; best = { lon: ((i + 0.5) / W) * 2 * Math.PI - Math.PI, lat: Math.PI / 2 - ((j + 0.5) / H) * Math.PI, h }; }
  const t0 = window.__camera.mondo3d.tempo.t, g = S.P.giorno || 86400; let t = t0;
  for (let k = 0; k < 96 * 2; k++) { const tt = t0 + (k * g) / 96, s1 = versoStellaLocale(S.P, best.lon, best.lat, tt)[2], s0 = versoStellaLocale(S.P, best.lon, best.lat, tt - g / 96)[2]; if (s1 > Math.sin(35 * Math.PI / 180) && s1 < Math.sin(45 * Math.PI / 180) && s1 > s0) { t = tt; break; } }
  return { lon: best.lon, lat: best.lat, t, giorno: g };
});
log('il punto', scelta);
await p.evaluate(async (sc) => { const c = await window.__camera.apriContinua({ lon: sc.lon, lat: sc.lat, d: 1e7, t: sc.t }); window.__cc = c; }, scelta);
// LA RISOLUZIONE DELLE MISURE: la tela a 320×200 pixel (il costo della CPU non dipende dai pixel; quello della scheda emulata sì)
const pronta = async (tetto = 600000) => p.waitForFunction(() => { const c = window.__cc, s = c.stato.s; return c.prodotti().length > 0 && c.prodotti().every((x) => !(s <= x.sMax && s >= x.sMin) || c.statoProdotti.get(x.chiave) === 'pronto' || c.statoProdotti.get(x.chiave) === 'errore'); }, null, { timeout: tetto, polling: 500 }).catch(() => log('(non tutto pronto entro il tetto)'));
await p.evaluate(() => window.__cc.montagnaPronta);
await pronta();
// IL PROTOCOLLO (DOSSIER.md): fermi in cima, i fili preparano la colonna del punto (anticipo.js FERMO); si scende quando è tutta
// pronta (i tempi a freddo di ogni prodotto si scrivono a parte: `arrivati`). SENZA_DISEGNO=1: la prova di controllo, la stessa
// discesa senza disegnare (niente scheda grafica emulata): resta il costo della CPU del filo principale
await p.waitForFunction(() => { const c = window.__cc; return c.prodotti().length > 0 && c.prodotti().every((x) => ['pronto', 'errore'].includes(c.statoProdotti.get(x.chiave))) && (!c.vista || true); }, null, { timeout: 1200000, polling: 1000 }).catch(() => log('(la colonna non è pronta entro 20 minuti)'));
await p.waitForTimeout(3000); if (process.env.SENZA_DISEGNO) await p.evaluate(() => { window.__cc.disegno = false; });
log('la colonna è pronta; prodotti:', await p.evaluate(() => [...window.__cc.statoProdotti.entries()].map(([k, v]) => `${k.slice(0, 18)}=${v}`).join(' ')));
// LA DISCESA E LA RISALITA: 170 scatti giù (10⁷ → 10⁻¹⁰ m) e 170 su, a 10 scatti al secondo (una decade al secondo: DOSSIER.md)
// LA MONTAGNA NELLE FOTO: 320×200 pixel calcolati (riduzione 4 della tela di 1280×800, stirati): sulla scheda emulata un pixel
// costa ~1,7 ms, la tela intera mezz'ora. Si aspetta che il fotogramma a quella riduzione sia arrivato.
const RID_FOTO = 4, attendiMontagna = async () => { // (un fotogramma finito a quella riduzione dopo che lo stato è messo, e nessuno in corso: se ne parte uno, è della vista nuova)
  const f0 = await p.evaluate((r) => { const c = window.__cc; c.riduzioneFissa = r; c.continuo = false; return window.__f0 ?? c.resaMontagna[3]; }, RID_FOTO); // (i fotogrammi contati da quando lo stato è messo)
  return p.waitForFunction(([r, f0]) => { const c = window.__cc, [rg, , occ, f] = c.resaMontagna; return !(c.vista.pesi.montagna > 0 && c.vista.pesi.micro < 1) || c.montagnaPerduta || (rg === r && !occ && f >= f0 + 1); }, [RID_FOTO, f0], { polling: 1000, timeout: 600000 }); };
if (process.env.SONDA) { // (una scala sola, per guardarci dentro: SONDA=esponente, la foto in SONDA_DIR)
  for (const e of process.env.SONDA.split(',').map(Number)) {
  await p.evaluate((e) => { const c = window.__cc; window.__f0 = c.resaMontagna[3]; c.stato = { ...c.stato, s: Math.log(10 ** e) }; c.continuo = true; }, e); await p.waitForTimeout(5000); await attendiMontagna();
  console.log('sonda', await p.evaluate(() => { try { const c = window.__cc, V = c.vista; return JSON.stringify({ perduta: c.montagnaPerduta, resaG: c.resaMontagna, d: V.d, guadagni: c.guadagni, pesi: V.pesi, viste: c.viste, figli: [...c.tela.children].map((e) => `${e.tagName}:${e.style.opacity}:${e.style.visibility}:${getComputedStyle(e).backgroundColor}:${e.children.length}:${e.innerHTML.slice(0, 80)}`), img: document.querySelectorAll('img').length, sopra: document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.outerHTML.slice(0, 200) }); } catch (err) { return String(err.stack); } }));
  await p.screenshot({ path: `${process.env.SONDA_DIR}/sonda_${e}.png` }); 
    const url = await p.evaluate(async () => { const c = window.__cc, m = c.vista.mont; if (!m || !(c.vista.pesi.montagna > 0)) return null; const { rendi } = await import('/src/dinamica/resa.js'), a = await navigator.gpu.requestAdapter(), dev = await a.requestDevice(), W = 320, H = 200;
      const px = await rendi(dev, { Z: m.T.Z, n: m.T.n, lato: m.T.lato, occhio: m.occhio, guarda: m.guarda, sole: m.sole, fov: m.fov, W, H, esposizione: 0.2, foto: 1 }); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), W, H), 0, 0); dev.destroy(); return JSON.stringify({ occhio: m.occhio, lato: m.T.lato, url: cv.toDataURL() }); });
    if (url) { const u = JSON.parse(url); console.log('rendi', JSON.stringify({ occhio: u.occhio, lato: u.lato })); writeFileSync(`${process.env.SONDA_DIR}/rendi_${e}.png`, Buffer.from(u.url.split(',')[1], 'base64')); } }
  await b.close(); server.close(); process.exit(0); }
if (!process.env.SOLO_FOTO) {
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
}
if (!process.env.SOLO_MISURE) {
  // LE FOTO E I CONFRONTI: per decade la foto della camera e, accanto (e_*.png), la vista esistente alla stessa scala da sola: il
  // nucleo dello spazio senza gli strati sopra; per la montagna rendi() di src/dinamica/resa.js sullo stesso terreno e la stessa
  // camera; per micro, bagno e quanti la loro tela da sola
  await p.evaluate(() => { window.__cc.continuo = true; });
  for (let e = +(process.env.DA ?? 7); e >= -12; e--) { // (fino a 10⁻¹²: i quanti si vedono solo sotto ~10⁻¹¹ m)
    await p.evaluate((e) => { const c = window.__cc; window.__f0 = c.resaMontagna[3]; c.stato = { ...c.stato, s: Math.log(10 ** e) }; }, e); // (lo stato messo direttamente: la discesa coi suoi scatti è misurata sopra; qui solo la foto)
    await p.waitForFunction(() => !window.__cc.rotella.attivo, null, { polling: 100 }); log('fermo', e); await pronta(300000); log('pronto', e); await p.waitForTimeout(4000); await attendiMontagna().catch(async () => log('la montagna non arriva', await p.evaluate(() => JSON.stringify([window.__cc.resaMontagna, window.__cc.montagnaPerduta, window.__cc.vista.pesi]))));
    const nome = `1e${e < 0 ? '-' : '+'}${String(Math.abs(e)).padStart(2, '0')}`, info = await p.evaluate(() => { const v = window.__cc.vista; return { d: v.d, pesi: v.pesi }; });
    await p.screenshot({ path: join(QUI, `d_${nome}.png`) });
    const qui = info.pesi.quanti >= 1 ? 'quanti' : info.pesi.bagno >= 1 ? 'bagno' : info.pesi.micro >= 1 ? 'micro' : info.pesi.suolo >= 1 ? 'suolo' : info.pesi.montagna >= 1 ? 'montagna' : 'mondo';
    if (qui === 'montagna') {
      const url = await p.evaluate(async () => { const c = window.__cc, m = c.vista.mont, { rendi } = await import('/src/dinamica/resa.js'), a = await navigator.gpu.requestAdapter(), dev = await a.requestDevice(), W = 1280 / 4, H = 800 / 4; /* (RID_FOTO: come la camera) */
        const px = await rendi(dev, { Z: m.T.Z, n: m.T.n, lato: m.T.lato, occhio: m.occhio, guarda: m.guarda, sole: m.sole, fov: m.fov, W, H, esposizione: 0.2, foto: 1 });
        const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), W, H), 0, 0); dev.destroy(); return cv.toDataURL(); });
      writeFileSync(join(QUI, `e_${nome}.png`), Buffer.from(url.split(',')[1], 'base64'));
    } else {
      await p.evaluate((qui) => { const c = window.__cc; if (qui === 'mondo') c.tela.style.visibility = 'hidden'; else for (const el of c.tela.children) el.style.visibility = 'hidden'; const el = c.elementoDi(qui); if (el) { el.style.visibility = 'visible'; el.style.opacity = '1'; el.style.filter = ''; } }, qui);
      await p.waitForTimeout(1500); await p.screenshot({ path: join(QUI, `e_${nome}.png`) });
      await p.evaluate(() => { const c = window.__cc; c.tela.style.visibility = ''; for (const el of c.tela.children) el.style.visibility = ''; c.ridisegna(); });
    }
    log('foto', e, qui, JSON.stringify(info));
  }
}
await b.close(); server.close(); log('fatto');
