// camera_continua.js — LA DISCESA CONTINUA dal pianeta intero alla scala quantistica, con una camera sola che pilota LE VISTE
// VERE del progetto (nessuna resa propria). Lo stato è quello di stato.js (punto, direzione, s, t, ramo); ogni vista riceve la
// sua camera dallo stato, a ogni fotogramma:
//  · IL PIANETA e IL SUOLO FINE: il nucleo dello spazio 3D dell'app (tre/nucleo.js con pianeta.js: tessere, suolo fine coi
//    granelli in volume fino al decimo di millimetro), con `vai` (longitudine, latitudine, quota dell'occhio, direzione).
//  · LA MONTAGNA (circa 3 km → 20 cm): lo shader di src/dinamica/resa.js (montagna.js) sul terreno della dinamica sotto il
//    punto (montagna.worker.js: le quote del pianeta incise da fiumi e versanti, poi il dettaglio spettrale, quattro livelli).
//  · LA SCENA MICRO (tre/vista_micro.js sulla scena di vita/micro3d.js scenaMicro: granelli, pori, cellule), il BAGNO
//    MOLECOLARE (molecole_pdb/vista_pieno.js, dalla soglia di laboratorio.js: 200 nm di schermo), I QUANTI (tre/quanti.js).
// LE FUSIONI: le tele stanno una sopra l'altra, in ordine di scala; l'opacità di ognuna è pesoDiscreto (eredita.js) della
// grandezza di ciò che mostra rispetto allo schermo; la luce media si conserva col guadagno del figlio (filtro di luminosità
// della sua tela), misurato fuori dal fotogramma quando il figlio entra: media(padre)/media(figlio), in luce lineare.
// I DATI (anticipo.js): le tessere (per la quota del punto guardato e il terreno), il terreno della montagna, la scena micro,
// il bagno, i moduli dei quanti; chiesti in anticipo sulla rotella col tetto di memoria. La vista non aspetta mai.
import { PASSO, creaRotella, creaContatore } from '../camera/navigazione.js';
import { pesoDiscreto } from '../camera/eredita.js';
import { gradinoVita } from '../vita/vita_mare.js';
import { creaVistaMicro } from '../tre/vista_micro.js';
import { creaVistaPieno } from '../molecole_pdb/vista_pieno.js';
import { statoIniziale, aScala, inizioGesto, nelTratto, distanza, assi, scartoLonLat, quotaSfera, versoStellaLocale, direzione } from './stato.js';
import { piano, creaMemoria, creaStime } from './anticipo.js';
import { creaMontagna, riduzione, RIDUCI, NC, DX0, LIVELLI } from './montagna.js';

// LE SOGLIE DEI PASSAGGI (laboratorio.js, con la loro ragione là): MICRO_ATOMI 2·10⁻⁷ m di schermo; DIST_QUANTI 0,1 nm e la
// fusione dei quanti su un fattore 10^1,5
export const MICRO_ATOMI = 2e-7, DIST_QUANTI = 1e-10, FUSIONE_QUANTI = 10 ** 1.5;
export const D_MIN = 1e-12, D_MAX = 1e8, LMAX = 7;
// LA MONTAGNA: l'impronta al suolo di una vista è IMPRONTA·d (con lo sguardo di −0,9 rad e il campo di 0,9 rad il bordo alto
// dello schermo tocca il suolo a ~1,8·d davanti; ×2 per i due lati; A MANO, dichiarato). La montagna lascia il posto al suolo
// fine del nucleo quando lo schermo è largo meno di FINE_SUOLO: la finestra di pianeta.js da cui i granelli sono in volume.
export const IMPRONTA = 4, FINE_SUOLO = 0.2, ANNI = 1e5;
const LATO0 = NC * DX0; // (12,8 km: il riquadro della dinamica)
const Q_MICRO = 1e5; // il punto della scena micro si arrotonda come in laboratorio.js
// LE STIME INIZIALI DEI COSTI (ms; poi la media dei tempi veri; A MANO, misurate qui una volta)
const STIME = { tessera: 1000, montagna: 20000, suolo: 2000, micro: 25000, bagno: 3000, quanti: 500 };
// IL SUOLO (livello 4 di mappa.js) tra la montagna e la scena micro: finestre da 1 m a 3 mm, una ogni mezza decade (si vede
// la più fine che copre lo schermo: lo schermo ne prende fra 1/√10 e tutto il lato, cioè almeno 81 dei suoi 256 punti), 256
// punti (la risoluzione di mappa.js a schermo)
const SUOLI = [0, 1, 2, 3, 4, 5].map((k) => 10 ** (-k / 2)), N_SUOLO = 256;
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };

export function creaCameraContinua(contenitore, { S, P, mondo, lon, lat, az = Math.PI / 6, el = -0.9, d = 2e7, t = 0, ramo = null, alCambio = () => {} }) {
  const MARE = S.se?.mare ?? 0, R = P.raggioM, stime = creaStime(STIME), FOV = mondo.camera.fov, tanY = Math.tan(FOV / 2);
  let stato = statoIniziale({ lon, lat, az, el, d, t, ramo });
  const dpr = devicePixelRatio || 1, Wc = () => contenitore.clientWidth || 1, Hc = () => contenitore.clientHeight || 1, asp = () => Wc() / Hc();
  const strato = (tag) => { const e = document.createElement(tag); e.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none'; contenitore.appendChild(e); return e; };
  // ---------- i fili e i dati
  const filoT = new Worker(new URL('../tre/tessere.worker.js', import.meta.url), { type: 'module' }), filoG = new Worker(new URL('./montagna.worker.js', import.meta.url), { type: 'module' }), filoM = new Worker(new URL('./micro.worker.js', import.meta.url), { type: 'module' });
  filoT.postMessage({ tipo: 'base', k: S.k, se: S.se, cl: S.cl, mare: S.mare, seme: S.seme, T: P.clima?.T ?? 288, raggioM: R });
  filoM.postMessage({ tipo: 'base', k: S.k, v: JSON.parse(S.k), mare: S.mare, se: S.se, cl: S.cl, seme: S.seme });
  const tessere = new Array(LMAX + 1).fill(null), statoProdotti = new Map(), inizioProdotto = new Map(), conti = { tardi: [], arrivati: [] };
  let terreno = null, micro = null, bagno = null, quanti = null, moduliQ = null; // (i prodotti pronti)
  const tetto = Math.min(512 * 2 ** 20, (performance.memory?.jsHeapSizeLimit ?? 2 ** 31) / 8); // (un ottavo del mucchio, al più 512 MiB: DOSSIER.md)
  const memoria = creaMemoria(tetto, { alLibera: (k) => { statoProdotti.delete(k); if (k.startsWith('g|') && terreno?.chiave === k) terreno = null; if (k.startsWith('m|') && micro?.chiave === k) liberaMicro(); if (k.startsWith('s|')) suoli.delete(k); if (k.startsWith('b|') && bagno?.chiave === k) liberaBagno(); } });
  const misure = { cpu: new Map(), gl: new Map(), fotogrammi: 0, lenti: [], messaggi: [] };
  const misurato = (nome, f) => (e) => { const t0 = performance.now(); f(e); const ms = performance.now() - t0; if (ms > 4) misure.messaggi.push({ nome, ms, t: t0 }); };
  function arriva(k, tipo, errore = false) { const t0 = inizioProdotto.get(k); if (t0 != null) stime.misura(tipo, performance.now() - t0); statoProdotti.set(k, errore ? 'errore' : 'pronto'); sporco = true; conti.arrivati.push({ k, ms: t0 != null ? performance.now() - t0 : null, s: stato.s }); alCambio(); }
  filoT.onmessage = misurato('tessere', (e) => { const d = e.data; if (!d.altLiv) { if (d.errore) arriva(`t|${d.L}|${d.tx}|${d.ty}`, 'tessera', true); return; }
    const k = `t|${d.L}|${d.tx}|${d.ty}`; arriva(k, 'tessera'); tessere[d.L] = { L: d.L, tx: d.tx, ty: d.ty, alt: d.altLiv }; memoria.metti(k, true, d.altLiv.byteLength); });
  filoG.onmessage = misurato('montagna', (e) => { const d = e.data; if (d.errore) { console.warn('montagna:', d.errore); arriva(d.id, 'montagna', true); return; }
    if (!terreno || terreno.chiave !== d.id) terreno = { chiave: d.id, ...richiestaG.get(d.id), livelli: [] };
    terreno.livelli[d.L] = { Z: d.Z, n: d.n, lato: d.lato, c: d.c || [0, 0] }; if (d.L === 0) arriva(d.id, 'montagna'); memoria.metti(d.id, true, terreno.livelli.reduce((a, l) => a + (l ? l.Z.byteLength : 0), 0)); sporco = true; });
  const richiestaG = new Map();
  filoM.onmessage = misurato('micro', (e) => { const d = e.data; if (d.tipo === 'suolo') { arriva(d.id, 'suolo', !!d.errore); if (!d.errore && !d.acqua) { suoli.set(d.id, d); memoria.metti(d.id, true, d.byte); } return; } arriva(d.id, 'micro', !!d.errore); if (d.errore) { console.warn('micro:', d.errore); return; } montaMicro(d); memoria.metti(d.id, true, d.byte); });
  // ---------- la quota del punto guardato: il terreno della montagna dove c'è (il suolo disegnato), altrimenti le tessere
  const uv = (lonR, latR) => { let u = lonR / (2 * Math.PI) + 0.5; u -= Math.floor(u); return [u, Math.max(0, Math.min(0.999999, 0.5 - latR / Math.PI))]; };
  const maglia = (L) => (2 * Math.PI * R) / (256 * 4 ** L);
  function quotaTessera(T, u, v) { const n = 4 ** T.L, px = (u * n - T.tx) * 256 + 0.5, py = (v * n - T.ty) * 128 + 0.5; if (!(px >= 0.5 && px <= 256.5 && py >= 0.5 && py <= 128.5) && T.L > 0) return null;
    const x = T.L === 0 ? ((px - 0.5) % 256 + 256) % 256 + 0.5 : px, i = Math.min(256, Math.floor(x)), j = Math.min(128, Math.floor(py)), a = x - i, b = py - j, A = T.alt, q = (ii, jj) => A[2 * (jj * 258 + ii)];
    return q(i, j) * (1 - a) * (1 - b) + q(i + 1, j) * a * (1 - b) + q(i, j + 1) * (1 - a) * b + q(i + 1, j + 1) * a * b; }
  function quotaTessere(lonR, latR) { const [u, v] = uv(lonR, latR); for (let L = LMAX; L >= 0; L--) { const T = tessere[L]; if (!T) continue; const q = quotaTessera(T, u, v); if (q != null) return q; } return 0; }
  const nelRiquadro = (lonO, latO) => (terreno ? [(lonO - terreno.lon) * R * Math.cos(terreno.lat), (latO - terreno.lat) * R] : null); // (m dal centro; riquadro ≤ 12,8 km: la curvatura vi sposta di x³/R², trascurabile)
  function quotaLivello(Lv, x, y) { const n = Lv.n, dx = Lv.lato / n, fx = (x - Lv.c[0] + Lv.lato / 2) / dx - 0.5, fy = (y - Lv.c[1] + Lv.lato / 2) / dx - 0.5; if (!(fx >= 0 && fy >= 0 && fx <= n - 1 && fy <= n - 1)) return null;
    const i = Math.min(n - 2, Math.floor(fx)), j = Math.min(n - 2, Math.floor(fy)), a = fx - i, b = fy - j, Z = Lv.Z; return MARE + Z[j * n + i] * (1 - a) * (1 - b) + Z[j * n + i + 1] * a * (1 - b) + Z[(j + 1) * n + i] * (1 - a) * b + Z[(j + 1) * n + i + 1] * a * b; }
  function quotaGuardata(lonO, latO) {
    const q = nelRiquadro(lonO, latO); if (q) for (let L = LIVELLI - 1; L >= 0; L--) { const Lv = terreno.livelli[L]; if (!Lv) continue; const h = quotaLivello(Lv, q[0], q[1]); if (h != null) return h; }
    return quotaTessere(lonO, latO); }
  function puntoGuardato(st) { const t = nelTratto(st), dl = scartoLonLat([t[0], t[1], 0], R, st.lat), lonO = st.lon + dl[0], latO = st.lat + dl[1]; return { lonO, latO, hO: quotaGuardata(lonO, latO) }; }
  // ---------- i prodotti e le loro fasce (in s)
  const sDiLargo = (larg) => Math.log(larg / (2 * tanY * asp())), sDiAlto = (alto) => Math.log(alto / (2 * tanY));
  function prodotti(st) {
    const { lonO, latO } = puntoGuardato(st), [u, v] = uv(lonO, latO), out = [];
    for (let L = 0; L <= LMAX; L++) { const n = 4 ** L, tx = Math.min(n - 1, Math.floor(u * n)), ty = Math.min(n - 1, Math.floor(v * n));
      out.push({ chiave: `t|${L}|${tx}|${ty}`, tipo: 'tessera', filo: 'T', sMin: -Infinity, sMax: L === 0 ? Infinity : sDiAlto(maglia(L) * Hc() * dpr * 4), costoMs: stime.di('tessera'), L, tx, ty }); }
    // il terreno della montagna: centrato sul punto arrotondato a un decimo del riquadro (lo stesso terreno per lo stesso luogo)
    const q = LATO0 / 10, cy = Math.round((latO * R) / q) * q / R, cx = Math.round((lonO * R * Math.cos(cy)) / q) * q / (R * Math.cos(cy)), kg = `g|${cx.toFixed(9)}|${cy.toFixed(9)}`;
    const n5 = 4 ** 5, d5 = [`t|5|${Math.min(n5 - 1, Math.floor(u * n5))}|${Math.min(n5 - 1, Math.floor(v * n5))}`];
    out.push({ chiave: kg, tipo: 'montagna', filo: 'G', sMin: -Infinity, sMax: Math.log((2 * LATO0) / IMPRONTA), costoMs: stime.di('montagna'), dipende: d5, lon: cx, lat: cy });
    const mu = (Math.floor(u * Q_MICRO) + 0.5) / Q_MICRO, mv = (Math.floor(v * Q_MICRO) + 0.5) / Q_MICRO, km = `m|${mu.toFixed(6)}|${mv.toFixed(6)}`;
    out.push({ chiave: km, tipo: 'micro', filo: 'M', sMin: -Infinity, sMax: sDiLargo(3e-3 * Math.SQRT2), costoMs: stime.di('micro'), lon: mu * 360 - 180, lat: 90 - mv * 180 });
    for (const Ls of SUOLI) { const Q = (2 * Math.PI * R * 10) / Ls, su_ = Math.round(u * Q) / Q, sv_ = (Math.round(v * Q / 2) * 2) / Q; /* (centro arrotondato a un decimo del lato) */
      out.push({ chiave: `s|${Ls}|${su_}|${sv_}`, tipo: 'suolo', filo: 'M', sMin: sDiLargo(Ls / 10 / 2), sMax: sDiLargo(Ls * 2), costoMs: stime.di('suolo'), lon: su_ * 360 - 180, lat: 90 - sv_ * 180, latoM: Ls }); }
    out.push({ chiave: `b|${km}`, tipo: 'bagno', filo: 'B', sMin: -Infinity, sMax: sDiAlto(MICRO_ATOMI * Math.SQRT2), costoMs: stime.di('bagno'), dipende: [km] });
    out.push({ chiave: `q|${km}`, tipo: 'quanti', filo: 'Q', sMin: -Infinity, sMax: Math.log(DIST_QUANTI * FUSIONE_QUANTI), costoMs: stime.di('quanti'), dipende: [`b|${km}`] });
    return out;
  }
  let ultimoPiano = 0, velocita = 0, sPrima = stato.s, tPrima = performance.now(), prodottiOra = [];
  function pianifica() {
    const now = performance.now(), dt = (now - tPrima) / 1000; if (dt > 0) { const v = (stato.s - sPrima) / dt; velocita += (v - velocita) * Math.min(1, dt / 0.25); sPrima = stato.s; tPrima = now; }
    if (now - ultimoPiano < 50) return; ultimoPiano = now;
    prodottiOra = prodotti(stato); const fasce = new Map(prodottiOra.map((p) => [p.chiave, p]));
    const coda = {}; for (const p of prodottiOra) if (statoProdotti.get(p.chiave) === 'chiesto') coda[p.filo] = (coda[p.filo] || 0) + p.costoMs;
    for (const k of piano(prodottiOra, stato.s, velocita, statoProdotti, { coda })) { const p = fasce.get(k); statoProdotti.set(k, 'chiesto'); inizioProdotto.set(k, performance.now());
      if (p.tipo === 'tessera') filoT.postMessage({ tipo: 'tessera', n: k, L: p.L, tx: p.tx, ty: p.ty });
      else if (p.tipo === 'montagna') chiediTerreno(k, p);
      else if (p.tipo === 'suolo') filoM.postMessage({ tipo: 'suolo', id: k, lon: p.lon, lat: p.lat, latoM: p.latoM, N: N_SUOLO });
      else if (p.tipo === 'micro') filoM.postMessage({ tipo: 'scena', id: k, lon: p.lon, lat: p.lat, gradino: gradinoVita() });
      else if (p.tipo === 'bagno') { if (!micro?.luogo) { statoProdotti.delete(k); continue; } montaBagno(k); }
      else if (p.tipo === 'quanti') { if (!bagno) { statoProdotti.delete(k); continue; } Promise.all([import('../tre/quanti.js'), import('../camera/quanti.js')]).then(([mod, Qc]) => { moduliQ = { mod, Qc }; arriva(k, 'quanti'); }, () => arriva(k, 'quanti', true)); } }
    memoria.libera(stato.s, velocita, fasce);
  }
  // il terreno: le quote del pianeta su 128² celle da 100 m (le tessere più fini che coprono), x verso est e y verso nord
  function chiediTerreno(k, p) {
    const h = new Float64Array(NC * NC); for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++) { const x = (i + 0.5) * DX0 - LATO0 / 2, y = (j + 0.5) * DX0 - LATO0 / 2; h[j * NC + i] = quotaTessere(p.lon + x / (R * Math.cos(p.lat)), p.lat + y / R) - MARE; } // (sul livello del mare: resa.js e paesaggio.js lo vogliono a quota 0)
    richiestaG.set(k, { lon: p.lon, lat: p.lat }); const seme = (S.seme ?? 0) * 1000 + Math.round(((p.lon + Math.PI) * 1e6) % 997); // (il seme: quello del pianeta e del luogo, in fila)
    const pg = puntoGuardato(stato), centro = [(pg.lonO - p.lon) * R * Math.cos(p.lat), (pg.latO - p.lat) * R]; /* (i livelli fini attorno al punto guardato) */
    filoG.postMessage({ tipo: 'terreno', id: k, h, anni: ANNI, seme, centro }, [h.buffer]);
  }
  // ---------- le viste vere
  let montagna = null, telaG = null; const montagnaPronta = (async () => { if (!navigator.gpu) return; telaG = strato('canvas'); montagna = await creaMontagna(telaG); })().catch((err) => console.warn('la montagna non si monta (WebGPU):', err));
  const suoli = new Map(), telaS = strato('canvas'); let suoloDisegnato = ''; // (il suolo: le immagini arrivate, per chiave; la tela sopra quella della montagna)
  function montaMicro(d) { liberaMicro(); const box = strato('div'); micro = { chiave: d.id, lato: d.lato, luogo: d.luogo, sopra: d.coloreSopra, box, U: d.U, zc: d.zc, vista: null };
    creaVistaMicro(box, d.dati, { mU: 1e-6 / d.U }).then((v) => { if (micro?.box !== box) { v.libera(); return; } micro.vista = v; v.sospendi(true); sporco = true; }, (err) => console.warn('la scena micro non si monta:', err)); }
  function liberaMicro() { micro?.vista?.libera(); micro?.box?.remove(); micro = null; }
  function montaBagno(k) { liberaBagno(); const tela = strato('canvas'); tela.width = Wc() * dpr; tela.height = Hc() * dpr;
    const v = creaVistaPieno(tela, { conserva: true, tempoMondo: () => stato.t }); v.carica(micro.luogo); v.avvia(); v.sospendi(true); bagno = { chiave: k, tela, vista: v }; arriva(k, 'bagno'); memoria.metti(k, true, 250000 * 52); }
  function liberaBagno() { liberaQuanti(); bagno?.vista.libera(); bagno?.tela.remove(); bagno = null; }
  function montaQuanti() {
    if (quanti || !moduliQ || !bagno) return; const sc = bagno.vista.scena?.(); if (!sc?.atomi?.pos?.length) return;
    const { mod, Qc } = moduliQ, b = bagno.vista.camera.bersaglio, Pp = sc.atomi.pos; let i0 = 0, d0 = Infinity;
    for (let i = 0; i < Pp.length / 3; i++) { const q = (Pp[3 * i] - b[0]) ** 2 + (Pp[3 * i + 1] - b[1]) ** 2 + (Pp[3 * i + 2] - b[2]) ** 2; if (q < d0) { d0 = q; i0 = i; } }
    const atomo = Qc.atomoDaScena(sc, i0, { indirizzo: `${bagno.chiave}/atomo ${i0}` }), tela = strato('canvas'); tela.width = Wc() * dpr; tela.height = Hc() * dpr;
    const prima = new Set(contenitore.children), nucleo = mondoNuovo(tela), vq = mod.creaQuanti(nucleo, { atomo, luogo: null, scala: atomo.scala }), extra = [...contenitore.children].filter((e) => e !== tela && !prima.has(e)); // (extra: la didascalia dei quanti, che segue l'opacità della loro tela)
    nucleo.attacca(vq.corpo, { distanza: distanza(stato) }); nucleo.sospendi(true); nucleo.avvia(); quanti = { tela, nucleo, vista: vq, extra };
  }
  let mondoNuovo = null; import('../tre/nucleo.js').then((m) => { mondoNuovo = (tela) => m.creaNucleo(tela, { conserva: true }); });
  function liberaQuanti() { if (!quanti) return; quanti.vista.libera?.(); quanti.nucleo.libera(); quanti.tela.remove(); quanti = null; }
  // ---------- la camera di ogni vista dallo stato
  const ecef = (lo, la) => { const cl = Math.cos(la), sl = Math.sin(la), co = Math.cos(lo), so = Math.sin(lo); return { su: [cl * co, cl * so, sl], est: [-so, co, 0], nord: [-sl * co, -sl * so, cl] }; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function vistaDi(st) {
    const d = distanza(st), { lonO, latO, hO } = puntoGuardato(st), dir = direzione(st.az, st.el), larg = 2 * d * tanY * asp(), alto = 2 * d * tanY;
    const occO = [-d * dir[0], -d * dir[1], -d * dir[2]]; // (l'occhio dal punto guardato, est-nord-su di O, metri)
    // il nucleo: l'occhio in longitudine, latitudine e quota sul suolo delle tessere; la direzione negli assi dell'occhio
    const dl = scartoLonLat(occO, R + hO, latO), lonE = lonO + dl[0], latE = latO + dl[1], hE = quotaSfera(occO, R + hO) + hO, BO = ecef(lonO, latO), BE = ecef(lonE, latE);
    const dE = [0, 1, 2].map((i) => dir[0] * BO.est[i] + dir[1] * BO.nord[i] + dir[2] * BO.su[i]);
    const nucleo = { lon: lonE, lat: latE, quota: Math.max(1e-5, hE - quotaTessere(lonE, latE) - (hO - quotaTessere(lonO, latO))), direzione: Math.atan2(dot(dE, BE.est), dot(dE, BE.nord)), alza: Math.asin(Math.max(-1, Math.min(1, dot(dE, BE.su)))) };
    // la montagna: il livello più fine che contiene l'impronta; l'occhio nel suo riquadro
    let mont = null; const q = nelRiquadro(lonO, latO);
    if (terreno && q) { let Lv = null; for (let L = LIVELLI - 1; L >= 0; L--) { const l = terreno.livelli[L]; if (l && (L === 0 || (l.lato >= IMPRONTA * d && Math.abs(q[0] - l.c[0]) <= l.lato / 2 - IMPRONTA * d / 2 && Math.abs(q[1] - l.c[1]) <= l.lato / 2 - IMPRONTA * d / 2))) { Lv = l; break; } /* (che contenga l'impronta attorno al punto) */ }
      if (Lv) { const o = [q[0] - Lv.c[0] + occO[0] + Lv.lato / 2, q[1] - Lv.c[1] + occO[1] + Lv.lato / 2, hO - MARE + occO[2]]; mont = { T: Lv, occhio: o, guarda: [o[0] + dir[0], o[1] + dir[1], o[2] + dir[2]], sole: versoStellaLocale(P, lonO, latO, st.t), fov: FOV }; } }
    const wG = mont ? pesoDiscreto(LATO0 / (IMPRONTA * d), 1) * (1 - pesoDiscreto(FINE_SUOLO / larg, 1)) : 0;
    // il suolo: la finestra più fine arrivata che copre lo schermo (lato ≥ larg); entra dove la montagna lascia (FINE_SUOLO)
    let suolo = null; for (const Ls of SUOLI) { if (Ls < larg) continue; for (const x of suoli.values()) if (x.latoM === Ls && Math.abs((x.lon - lonO * 180 / Math.PI) * Math.PI / 180 * R * Math.cos(latO)) < Ls / 4 && Math.abs((x.lat - latO * 180 / Math.PI) * Math.PI / 180 * R) < Ls / 4) suolo = x; }
    const wS = suolo ? pesoDiscreto(FINE_SUOLO / larg, 1) : 0;
    const wM = micro?.vista ? pesoDiscreto(micro.lato / larg, 1) : 0, wB = bagno ? pesoDiscreto(MICRO_ATOMI / alto, 1) : 0, wQ = quanti ? pesoDiscreto(DIST_QUANTI / d / Math.sqrt(FUSIONE_QUANTI), Math.log2(FUSIONE_QUANTI)) : 0;
    return { d, larg, alto, lonO, latO, hO, nucleo, mont, suolo, pesi: { montagna: wG, suolo: wS, micro: wM, bagno: wB, quanti: wQ } };
  }
  // ---------- la luce media conservata: il guadagno del figlio, misurato fuori dal fotogramma quando entra
  const guadagni = { montagna: 1, suolo: 1, micro: 1, bagno: 1, quanti: 1 }, misurati = new Map(), piccola = document.createElement('canvas'); piccola.width = piccola.height = 16; const c2 = piccola.getContext('2d', { willReadFrequently: true });
  const mediaDi = (tela) => { try { c2.clearRect(0, 0, 16, 16); c2.drawImage(tela, 0, 0, 16, 16); const px = c2.getImageData(0, 0, 16, 16).data; let m = 0; for (let i = 0; i < px.length; i += 4) m += 0.2126 * lin(px[i]) + 0.7152 * lin(px[i + 1]) + 0.0722 * lin(px[i + 2]); return m / 256; } catch { return null; } };
  const telaDi = (nome) => (nome === 'mondo' ? mondo.tela : nome === 'montagna' ? telaG : nome === 'suolo' ? telaS : nome === 'suolo' ? telaS : nome === 'micro' ? micro?.vista?.tela : nome === 'bagno' ? bagno?.tela : quanti?.tela);
  function misuraGuadagno(figlio, padre, chiave) { if (misurati.get(figlio) === chiave) return; misurati.set(figlio, chiave);
    setTimeout(() => { const a = telaDi(padre), b = telaDi(figlio); const mp = a && mediaDi(a), mf = b && mediaDi(b); if (mp > 0 && mf > 0) { guadagni[figlio] = (mp * (padre === 'mondo' ? 1 : guadagni[padre])) / mf; sporco = true; } else misurati.delete(figlio); }, 0); } // (una tela ancora vuota non si misura: si riprova al giro dopo)
  // ---------- il fotogramma
  let giro = 0, vivo = true, continuo = false, disegno = true, sporco = true, ultimaVista = null, resaG = 0, rFissa = 0, attesaG = false, ultimaG = '', fattiG = 0; /* (rFissa: la riduzione della montagna imposta da fuori, per le foto delle prove) */ const tardiVisti = new Set();
  function fotogramma() {
    giro = 0; if (!vivo) return; const t0 = performance.now(); pianifica(); if (quanti == null && moduliQ && bagno && mondoNuovo) montaQuanti();
    if (!sporco && !continuo && !(attesaG && montagna && !montagna.occupata) && !(montagna && montagna.fatti !== fattiG) && !(montagna && resaG && resaG > (rFissa || riduzione(montagna.costoPx, telaG.width, telaG.height)) && !rotella.attivo)) { giro = requestAnimationFrame(fotogramma); return; } sporco = false; if (montagna) fattiG = montagna.fatti; /* (un fotogramma della montagna finito: si ridisegna il resto, e se ne misura la luce) */
    const V = vistaDi(stato), t1 = performance.now(), dec = Math.floor(Math.log10(V.d)), fermo = !rotella.attivo && Math.abs(velocita) < 0.05;
    if (disegno) {
      mondo.tempo.t = stato.t; mondo.vai(V.nucleo);
      const op = (el, w, g) => { if (!el) return; el.style.opacity = w > 0 ? String(Math.min(1, w)) : '0'; el.style.filter = g !== 1 ? `brightness(${Math.pow(g, 1 / 2.2)})` : ''; /* (il guadagno è sulla luce lineare, brightness() moltiplica i valori codificati sRGB: l'esponente 1/2,2 della codifica) */ };
      // (la catena dei padri: il mondo sotto tutto, poi ognuno sopra il precedente)
      const P_ = V.pesi; if (P_.montagna > 0) misuraGuadagno('montagna', 'mondo', terreno?.chiave); if (P_.micro > 0) misuraGuadagno('micro', P_.suolo >= 1 ? 'suolo' : P_.montagna >= 1 ? 'montagna' : 'mondo', micro?.chiave); if (P_.bagno > 0) misuraGuadagno('bagno', 'micro', bagno?.chiave); if (P_.quanti > 0) misuraGuadagno('quanti', 'bagno', quanti && bagno?.chiave);
      if (montagna && V.mont && P_.montagna > 0 && P_.micro < 1) { montagna.metti(V.mont.T); if (telaG.width !== Wc() * dpr || telaG.height !== Hc() * dpr) { telaG.width = Wc() * dpr; telaG.height = Hc() * dpr; } /* (solo se cambia: ridimensionare svuota la tela) */ const r = rFissa || riduzione(montagna.costoPx, telaG.width, telaG.height, fermo ? 1 : RIDUCI); const kG = JSON.stringify([V.mont.occhio, V.mont.guarda, V.mont.sole, V.mont.fov, telaG.width, telaG.height, r, V.mont.T.lato, V.mont.T.Z.length]); /* (la montagna si ricalcola solo se la sua vista cambia) */ if (kG === ultimaG && V.mont.T === montagna.terreno) attesaG = false; else if (montagna.disegna({ ...V.mont, W: telaG.width / r, H: telaG.height / r, esposizione: 0.2, nuvole: P.clima?.nuvole ?? 0, foto: 1 })) { resaG = r; attesaG = false; ultimaG = kG; } else attesaG = true; } /* (la scheda è occupata: si riprova quando ha finito, senza ridisegnare il resto a ogni giro) */ // (esposizione 0,2: quella di strumenti/resa_dolomiti.mjs)
      op(telaG, P_.montagna, guadagni.montagna);
      if (V.suolo && P_.suolo > 0 && P_.micro < 1) { // (vista dall'alto come in mappa.js, girata perché lo sguardo vada in su; il centro sul punto guardato)
        const x = V.suolo, kS = JSON.stringify([x.id, V.larg, V.lonO, V.latO, stato.az, telaS.width]);
        if (kS !== suoloDisegnato) { suoloDisegnato = kS; if (telaS.width !== Wc() * dpr || telaS.height !== Hc() * dpr) { telaS.width = Wc() * dpr; telaS.height = Hc() * dpr; }
          const im = x.tela || (x.tela = (() => { const c = document.createElement('canvas'); c.width = c.height = x.N; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(x.px.buffer, x.px.byteOffset, x.px.byteLength), x.N, x.N), 0, 0); return c; })());
          const g = telaS.getContext('2d'), sc = telaS.width / V.larg / (x.N / x.latoM), dx = (V.lonO * 180 / Math.PI - x.lon) * Math.PI / 180 * R * Math.cos(V.latO) * x.N / x.latoM, dy = (V.latO * 180 / Math.PI - x.lat) * Math.PI / 180 * R * x.N / x.latoM;
          g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, telaS.width, telaS.height); g.translate(telaS.width / 2, telaS.height / 2); g.rotate(-stato.az); g.scale(sc, sc); g.imageSmoothingEnabled = true; g.drawImage(im, -x.N / 2 - dx, -x.N / 2 + dy); }
        if (P_.suolo > 0) misuraGuadagno('suolo', 'mondo', x.id); }
      op(telaS, P_.micro < 1 ? P_.suolo : 0, guadagni.suolo);
      if (micro?.vista) { const v = micro.vista; v.camera.ta = [v.box[0] / 2, v.box[1] / 2, micro.zc ?? v.camera.ta[2]]; v.camera.d = v.dDaMpp(V.alto / Hc()); v.sospendi(!(P_.micro > 0 && P_.bagno < 1)); op(micro.box, P_.micro, guadagni.micro); }
      if (bagno) { const c = bagno.vista.camera; c.yaw = 0; c.pitch = 0; c.dist = (V.alto / (2 * Math.tan((c.fov || 0.6) / 2))) * 1e9; bagno.vista.cambia(); bagno.vista.sospendi(true); op(bagno.tela, P_.bagno, guadagni.bagno); }
      if (quanti) { const c = quanti.nucleo.camera, l = Math.hypot(...c.pos) || 1; for (let i = 0; i < 3; i++) c.pos[i] *= V.d / l; quanti.nucleo.cambia?.(); op(quanti.tela, P_.quanti, guadagni.quanti); for (const e of quanti.extra) e.style.opacity = P_.quanti > 0 ? String(Math.min(1, P_.quanti)) : '0'; }
    }
    const t2 = performance.now(); misure.fotogrammi++;
    for (const p of prodottiOra) if (stato.s <= p.sMax && stato.s >= p.sMin && statoProdotti.get(p.chiave) !== 'pronto' && !tardiVisti.has(p.chiave)) { tardiVisti.add(p.chiave); conti.tardi.push({ k: p.chiave, d: V.d }); }
    (misure.cpu.get(dec) || misure.cpu.set(dec, []).get(dec)).push(t1 - t0); (misure.gl.get(dec) || misure.gl.set(dec, []).get(dec)).push(t2 - t1); if (t2 - t0 > 8) misure.lenti.push({ d: V.d, vista: t1 - t0, disegno: t2 - t1, t: t0 });
    ultimaVista = V; giro = requestAnimationFrame(fotogramma);
  }
  giro = requestAnimationFrame(fotogramma);
  // ---------- la rotella (l'àncora: il punto del raggio sotto il cursore alla profondità del punto guardato)
  const rotella = creaRotella({
    inizio: (x, y) => { const r = contenitore.getBoundingClientRect(), nx = ((x - r.left) / r.width) * 2 - 1, ny = 1 - ((y - r.top) / r.height) * 2, A = assi(stato), d = distanza(stato), tX = tanY * asp();
      const g = inizioGesto(stato, [stato.punto[0] + (nx * tX * A.destra[0] + ny * tanY * A.su[0]) * d, stato.punto[1] + (nx * tX * A.destra[1] + ny * tanY * A.su[1]) * d]); stato = g.stato0; return { stato0: g.stato0 }; },
    passo: (s, g) => { const sc = Math.max(Math.log(D_MIN) - g.stato0.s, Math.min(Math.log(D_MAX) - g.stato0.s, s)); stato = aScala(g.stato0, sc); sporco = true; alCambio(); return sc !== s ? sc : undefined; },
  });
  const conta = creaContatore(), allaRotella = (e) => { e.preventDefault(); const n = conta(e); if (n) rotella.scatto(n, e.clientX, e.clientY); };
  contenitore.addEventListener('wheel', allaRotella, { passive: false });
  return {
    get stato() { return stato; }, set stato(s) { rotella.chiudi(); stato = s; sporco = true; }, rotella, misure, conti, memoria, stime, montagnaPronta, guadagni, get montagnaPerduta() { return montagna?.perduta ?? null; }, get resaMontagna() { return [resaG, montagna?.costoPx, montagna?.occupata, montagna?.fatti ?? 0]; }, set riduzioneFissa(r) { rFissa = r; sporco = true; },
    get vista() { return ultimaVista; }, set continuo(v) { continuo = !!v; }, set disegno(v) { disegno = !!v; }, azzeraConti() { conti.tardi.length = 0; tardiVisti.clear(); }, get velocita() { return velocita; }, vistaDi, prodotti: () => prodottiOra, statoProdotti,
    get viste() { return { montagna: !!montagna, terreno: terreno?.livelli.filter(Boolean).length ?? 0, micro: !!micro?.vista, bagno: !!bagno, quanti: !!quanti }; },
    scatto: (n) => { const r = contenitore.getBoundingClientRect(); return rotella.scatto(n, r.left + r.width / 2, r.top + r.height / 2); },
    ridisegna() { sporco = true; },
    elementoDi: (nome) => (nome === 'montagna' ? telaG : nome === 'suolo' ? telaS : nome === 'micro' ? micro?.box : nome === 'bagno' ? bagno?.tela : nome === 'quanti' ? quanti?.tela : null),
    libera() { vivo = false; cancelAnimationFrame(giro); contenitore.removeEventListener('wheel', allaRotella); filoT.terminate(); filoG.terminate(); filoM.terminate(); liberaMicro(); liberaBagno(); montagna?.libera(); telaG?.remove(); },
  };
}
