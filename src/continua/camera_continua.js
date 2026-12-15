// camera_continua.js — LA DISCESA CONTINUA dal pianeta intero alla scala quantistica, con una camera sola.
//
// Lo stato è quello di stato.js (punto, direzione, s, t, ramo); qui c'è ciò che lo lega alla tela:
//  · LA ROTELLA (navigazione.js creaRotella e creaContatore, le stesse regole di tutte le viste): l'àncora è il punto del
//    raggio sotto il cursore alla profondità del punto guardato (al centro è il punto guardato stesso): così l'àncora non
//    dipende dai dati, e lo stato dopo n scatti è funzione pura di (stato0, àncora, n). Il fondo: d = D_MIN.
//  · IL SUOLO SOTTO IL PUNTO GUARDATO: la quota del punto guardato è quella delle tessere, ognuna pesata con pesoDiscreto della
//    grandezza della sua maglia rispetto alla distanza (si aggiunge la tessera L quando la sua maglia è sotto un centesimo
//    della distanza: allora la differenza con la più fine è sotto lo 0,4 % della distanza, ~4 pixel su mille; A MANO). Così il
//    punto guardato resta sul suolo disegnato a ogni scala, ed è funzione pura di (e, n, s) e dei dati del luogo.
//  · GLI STRATI E I LORO PESI (funzioni pure di d): la scena micro quando il campione è largo quanto lo schermo (la soglia di
//    laboratorio.js), il bagno quando lo schermo è alto meno di MICRO_ATOMI (laboratorio.js), i quanti da DIST_QUANTI a
//    DIST_QUANTI/F (laboratorio.js FUSIONE_QUANTI); ogni fusione con pesoDiscreto (eredita.js).
//  · I DATI: tessere.worker.js (tessere, campi, finestre del suolo coi granelli), micro.worker.js (la scena micro e il luogo
//    del bagno), bagno_pieno.worker.js (le celle di atomi); chiesti in anticipo da anticipo.js col tetto di memoria. La vista
//    non aspetta mai: uno strato senza dati non pesa (e il conto lo dice: `tardi`).
//  · LE MISURE (per la prova prove/camera_continua/discesa.mjs): il tempo di CPU di ogni fotogramma (la logica, e a parte le
//    chiamate alla scheda grafica), raccolto per decade di d; i compiti lunghi del filo principale.
import { PASSO, creaRotella, creaContatore } from '../camera/navigazione.js';
import { pesoDiscreto } from '../camera/eredita.js';
import { nelTrattoSuolo } from '../camera/suolo.js';
import { ELEMENTI } from '../camera/elementi.js';
import { gradinoVita } from '../vita/vita_mare.js';
import { statoIniziale, aScala, inizioGesto, nelTratto, distanza, assi, scartoLonLat, versoStellaLocale, bersaglioVisto } from './stato.js';
import { piano, creaMemoria, creaStime } from './anticipo.js';
import { creaResa } from './resa.js';

const RAD = Math.PI / 180;
// LE SOGLIE DEI PASSAGGI (le stesse di laboratorio.js, con la loro ragione là): MICRO_ATOMI 2·10⁻⁷ m di schermo; DIST_QUANTI
// 0,1 nm e la fusione dei quanti su un fattore 10^1,5. FOV: il mezzo angolo verticale di resa.js (fov = 0,9 rad intero).
export const MICRO_ATOMI = 2e-7, DIST_QUANTI = 1e-10, FUSIONE_QUANTI = 10 ** 1.5, FOV = 0.9;
// IL FONDO E LA CIMA: da 1 pm (sotto, solo la densità della promolecola: il nucleo è di src/tre/quanti.js) a 10⁸ m (il pianeta
// intero sta nello schermo)
export const D_MIN = 1e-12, D_MAX = 1e8;
// LE FINESTRE DEL SUOLO FINE: le stesse di pianeta.js (200 m, poi una per decade fino a 2 mm, granelli da 20 cm in giù)
export const FINESTRE = [200, 20, 2, 0.2, 0.02, 0.002];
export const LMAX = 7; // la tessera più fine di geologia.js (~10 m)
const Q_MICRO = 1e5; // il punto della scena micro si arrotonda come in laboratorio.js (la stessa scena per lo stesso punto)
// IL TAGLIO del bagno: 3 Å davanti al punto guardato (vista_pieno.js); la scena micro: il piano del punto guardato
const TAGLIO_BAGNO = 3e-10;
// i colori delle gilde (falsi colori della legenda di micro3d.js COL_GILDE, copiati)
const GILDE = ['#3dff8b', '#ffd23d', '#ff9a2a', '#2ad7ff', '#ff3d9a', '#a64dff', '#ff5a3d', '#5a7dff', '#ff3df0', '#1f9e6e'];
// LE STIME INIZIALI DEI COSTI (ms; poi la media dei tempi veri): tessera e finestra ~1 s (pianeta.js: «il campo fine costa
// ~1 s»), la scena micro da 1 a 10 s (micro3d.worker.js), il mezzo del bagno 2 s e una cella 50 ms (A MANO: misurate qui
// una volta, poi le misure le sostituiscono)
const STIME = { tessera: 1000, campi: 1000, fine: 1500, micro: 10000, bagno: 3000 };

const hex = (h) => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

export function creaCameraContinua(tela, { S, P, lon, lat, az = Math.PI / 6, el = -0.9, d = 2e7, t = 0, ramo = null, alCambio = () => {} }) {
  const R = P.raggioM, resa = creaResa(tela), stime = creaStime(STIME);
  let stato = statoIniziale({ lon, lat, az, el, d, t, ramo });
  // ---------- i fili
  const filoT = new Worker(new URL('../tre/tessere.worker.js', import.meta.url), { type: 'module' }), filoF = new Worker(new URL('../tre/tessere.worker.js', import.meta.url), { type: 'module' }); // (le tessere; i campi e le finestre del suolo)
  const filoM = new Worker(new URL('./micro.worker.js', import.meta.url), { type: 'module' });
  let filoB = null;
  for (const w of [filoT, filoF]) w.postMessage({ tipo: 'base', k: S.k, se: S.se, cl: S.cl, mare: S.mare, seme: S.seme, T: P.clima?.T ?? 288, raggioM: R });
  filoM.postMessage({ tipo: 'base', k: S.k, v: JSON.parse(S.k), mare: S.mare, se: S.se, cl: S.cl, seme: S.seme });
  // ---------- i dati
  const tessere = new Array(LMAX + 1).fill(null); // per livello: { L, tx, ty, alt (Float32Array 2·258·130), hmax }
  const campi = new Map(), finestre = new Map(); let micro = null, bagno = null; // (i prodotti pronti)
  const statoProdotti = new Map(), inizioProdotto = new Map(), conti = { tardi: [], arrivati: [] };
  const tetto = Math.min(512 * 2 ** 20, (performance.memory?.jsHeapSizeLimit ?? 2 ** 31) / 8); // un ottavo del mucchio del motore, al più 512 MiB (A MANO, dichiarato in prove/camera_continua/DOSSIER.md)
  const memoria = creaMemoria(tetto, { alLibera: (k) => { statoProdotti.delete(k); if (k.startsWith('m|') && micro?.chiave === k) { micro = null; resa.togli('micro'); } if (k.startsWith('b|') && bagno?.chiave === k) { liberaBagno(); } if (k.startsWith('f|')) finestre.delete(k); } });
  let hmax = 0;
  const misurato = (nome, f) => (e) => { const t0 = performance.now(); f(e); const ms = performance.now() - t0; if (ms > 4) misure.messaggi.push({ nome, ms, t: t0 }); };
  filoT.onmessage = filoF.onmessage = misurato('tessere', (e) => { const d = e.data;
    if (d.tipo === 'campi') { const k = `c|6|${d.n}`; arriva(k, 'campi'); if (!d.errore) { campi.set(d.n, d); memoria.metti(k, d, 4 * d.W * d.H * 7); } return; }
    if (d.tipo === 'fine') { const k = `f|${d.n}`; arriva(k, 'fine'); if (d.errore || d.acqua) { finestre.set(k, null); memoria.metti(k, null, 0); return; } { const m = [0, 0, 0], px = d.px; for (let i = 0; i < px.length; i += 4) for (let q = 0; q < 3; q++) m[q] += (px[i + q] / 255) ** 2.2; d.media = m.map((x) => x / (px.length / 4)); } // (la media lineare della tinta: nulla = tinta assente, la tessera resta com'è)
      finestre.set(k, d); memoria.metti(k, d, d.px.byteLength + (d.granelli?.byteLength ?? 0)); return; }
    if (d.altLiv) { const k = `t|${d.L}|${d.tx}|${d.ty}`; arriva(k, 'tessera');
      let m = -Infinity; for (let i = 0; i < d.altLiv.length; i += 2) if (d.altLiv[i] > m) m = d.altLiv[i]; hmax = Math.max(hmax, m);
      tessere[d.L] = { L: d.L, tx: d.tx, ty: d.ty, alt: d.altLiv, hmax: m }; resa.tessera(d.L, d); memoria.metti(k, true, d.altLiv.byteLength); }
    else if (d.errore) arriva(`t|${d.L}|${d.tx}|${d.ty}`, 'tessera', true);
  });
  filoM.onmessage = misurato('micro', (e) => { const d = e.data; arriva(d.id, 'micro', !!d.errore); if (d.errore) { console.warn('micro:', d.errore); return; }
    micro = { chiave: d.id, lato: d.lato, luogo: d.luogo, sopra: d.coloreSopra, loc: pendenteMicro?.loc ?? [stato.punto[0], stato.punto[1]], nome: d.nome, versione: 1 + (micro?.versione ?? 0) };
    // granelli: sfere; cellule: capsule fatte di sfere a passo r
    const g = d.grani, c = d.celle, out = []; for (let i = 0; i < g.length; i += 8) out.push(g[i], g[i + 1], g[i + 2], g[i + 3], 1, 1, 1, 0, 0, 1, g[i + 4], g[i + 5], g[i + 6]);
    for (let i = 0; i < c.length; i += 8) { const r = c[i + 6], L = Math.hypot(c[i + 3] - c[i], c[i + 4] - c[i + 1], c[i + 5] - c[i + 2]), n = Math.max(1, Math.ceil(L / r)), col = hex(GILDE[c[i + 7] | 0] || GILDE[0]);
      for (let k = 0; k <= n; k++) { const f = k / n; out.push(c[i] + (c[i + 3] - c[i]) * f, c[i + 1] + (c[i + 4] - c[i + 1]) * f, c[i + 2] + (c[i + 5] - c[i + 2]) * f, r, 1, 1, 1, 0, 0, 1, ...col); } }
    resa.metti('micro', new Float32Array(out), { unita: 1 }); memoria.metti(d.id, true, d.byte);
  });
  // ---------- il bagno (bagno_pieno.worker.js, il mezzo e le celle)
  function liberaBagno() { if (filoB) filoB.terminate(); filoB = null; bagno = null; resa.togli('bagno'); }
  function apriBagno(chiave) {
    liberaBagno(); filoB = new Worker(new URL('../molecole_pdb/bagno_pieno.worker.js', import.meta.url), { type: 'module' });
    bagno = { chiave, pronto: false, L: 0, tav: null, atomi: 0, celle: 0, atomo: null, versione: 0 };
    filoB.onmessage = misurato('bagno', (e) => { const d = e.data;
      if (d.tipo === 'pronto') { arriva(chiave, 'bagno'); bagno.pronto = true; bagno.L = d.descr.L; bagno.tav = d.tavolozza; resa.riserva('bagno', 250000, { origine: [0, 0, 0], unita: 1e-10 }); // (il tetto degli atomi di bagno_pieno.js IMPOSTAZIONI)
        const n = Math.ceil(Math.max(1, 30 / bagno.L)) + 1, lista = []; // (le celle entro 3 nm dal punto guardato, le più vicine prima: oltre, gli atomi sono sotto il pixel finché lo schermo è più alto di ~1 µm)
        for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) for (let k = -n; k < n; k++) lista.push([i, j, k]);
        const dc = (c) => Math.hypot(c[0] + 0.5, c[1] + 0.5, c[2] + 0.5); lista.sort((a, b) => dc(a) - dc(b) || a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
        filoB.postMessage({ tipo: 'celle', lista: lista.slice(0, 1200), gen: 1 });
        // IL LATO DEL CAMPIONE: le 1200 celle più vicine fanno una palla di raggio r = ∛(1200·3/4π) celle (o n, se è più piccola);
        // il cubo inscritto (lato 2r/√3) è ciò che riempie lo schermo: il bagno prende il posto del padre quando lo schermo ci sta dentro
        bagno.lato = (2 * Math.min(n, Math.cbrt((1200 * 3) / (4 * Math.PI))) / Math.sqrt(3)) * bagno.L * 1e-10; memoria.metti(chiave, true, 250000 * 52); return; } // (bagno_pieno.js IMPOSTAZIONI.celleMassime)
      if (d.tipo === 'cella' && bagno?.pronto) { const n = d.n, out = new Float32Array(13 * n), tav = bagno.tav?.colori || {};
        for (let a = 0; a < n; a++) { const x = d.pos[3 * a], y = d.pos[3 * a + 1], z = d.pos[3 * a + 2], c = tav[`${d.fase[a]}|${d.el[a]}`] || [190, 190, 190];
          out.set([x, y, z, d.raggio[a], 1, 1, 1, 0, 0, 1, c[0] / 255, c[1] / 255, c[2] / 255], 13 * a);
          const r = Math.hypot(x, y, z); if (!bagno.atomo || r < bagno.atomo.r) bagno.atomo = { r, p: [x * 1e-10, y * 1e-10, z * 1e-10], el: d.el[a], col: c }; }
        if (resa.metti('bagno', out, { unita: 1e-10, aggiungi: true })) { bagno.atomi += n; bagno.celle++; bagno.versione++; } }
    });
    filoB.postMessage({ tipo: 'luogo', luogo: micro.luogo, opz: {}, coloreSopra: micro.sopra || undefined });
  }
  function arriva(k, tipo, errore = false) { const t0 = inizioProdotto.get(k); if (t0 != null) stime.misura(tipo, performance.now() - t0); statoProdotti.set(k, errore ? 'errore' : 'pronto'); sporco = true; conti.arrivati.push({ k, ms: t0 != null ? performance.now() - t0 : null, s: stato.s }); alCambio(); }
  // ---------- dove sta il punto guardato
  const uv = (lonR, latR) => { let u = lonR / (2 * Math.PI) + 0.5; u -= Math.floor(u); return [u, Math.max(0, Math.min(0.999999, 0.5 - latR / Math.PI))]; };
  const maglia = (L) => (2 * Math.PI * R) / (256 * 4 ** L);
  function quotaTessera(T, u, v) { const n = 4 ** T.L, px = (u * n - T.tx) * 256 + 0.5, py = (v * n - T.ty) * 128 + 0.5; if (!(px >= 0.5 && px <= 256.5 && py >= 0.5 && py <= 128.5) && T.L > 0) return null;
    const x = T.L === 0 ? ((px - 0.5) % 256 + 256) % 256 + 0.5 : px, i = Math.min(256, Math.floor(x)), j = Math.min(128, Math.floor(py)), a = x - i, b = py - j, A = T.alt, q = (ii, jj) => A[2 * (jj * 258 + ii)];
    return q(i, j) * (1 - a) * (1 - b) + q(i + 1, j) * a * (1 - b) + q(i, j + 1) * (1 - a) * b + q(i + 1, j + 1) * a * b; }
  /** La quota del punto guardato: quella della tessera più fine arrivata che lo contiene (la stessa che il frammento disegna lì). */
  function quotaGuardata(lonR, latR) {
    const [u, v] = uv(lonR, latR); for (let L = LMAX; L >= 0; L--) { const T = tessere[L]; if (!T) continue; const q = quotaTessera(T, u, v); if (q != null) return q; } return 0;
  }
  // il punto guardato: (e, n) dello stato più la quota del suolo lì → { lonO, latO, hO, chiave }
  function puntoGuardato(st, loc = st.punto) { const t = nelTratto({ ...st, punto: loc }), dl = scartoLonLat([t[0], t[1], 0], R, st.lat), lonO = st.lon + dl[0], latO = st.lat + dl[1]; return { lonO, latO, hO: quotaGuardata(lonO, latO) }; }
  // ---------- i prodotti e le loro fasce (in s)
  const tanY = Math.tan(FOV / 2), asp = () => tela.width / Math.max(1, tela.height), H = () => tela.height;
  const sDiLargo = (larg) => Math.log(larg / (2 * tanY * asp())), sDiAlto = (alto) => Math.log(alto / (2 * tanY));
  function prodotti(st) {
    const { lonO, latO } = puntoGuardato(st), [u, v] = uv(lonO, latO), out = [];
    for (let L = 0; L <= LMAX; L++) { const n = 4 ** L, tx = Math.min(n - 1, Math.floor(u * n)), ty = Math.min(n - 1, Math.floor(v * n));
      out.push({ chiave: `t|${L}|${tx}|${ty}`, tipo: 'tessera', filo: 'T', sMin: -Infinity, sMax: L === 0 ? Infinity : sDiAlto(maglia(L) * H() * 4), costoMs: stime.di('tessera'), L, tx, ty }); } // (la tessera serve quando la sua maglia è più di un quarto di pixel)
    const n6 = 4 ** 6, tx6 = Math.min(n6 - 1, Math.floor(u * n6)), ty6 = Math.min(n6 - 1, Math.floor(v * n6)), kc = `c|6|${tx6},${ty6}`;
    out.push({ chiave: kc, tipo: 'campi', filo: 'F', sMin: -Infinity, sMax: sDiLargo(FINESTRE[0]), costoMs: stime.di('campi'), L: 6, tx: tx6, ty: ty6, n: `${tx6},${ty6}` });
    FINESTRE.forEach((lato, i) => { const q = lato / 4, cy = Math.round((latO * R) / q) * q / R, cx = Math.round((lonO * R * Math.cos(cy)) / q) * q / (R * Math.cos(cy)), n = `${lato}|${cx.toFixed(12)}|${cy.toFixed(12)}`;
      out.push({ chiave: `f|${n}`, tipo: 'fine', filo: 'F', sMin: i === FINESTRE.length - 1 ? -Infinity : sDiLargo(lato / 10), sMax: sDiLargo(lato), costoMs: stime.di('fine'), dipende: [kc], lato, lon: cx / RAD, lat: cy / RAD, n, kc: `${tx6},${ty6}` }); });
    const mu = (Math.floor(u * Q_MICRO) + 0.5) / Q_MICRO, mv = (Math.floor(v * Q_MICRO) + 0.5) / Q_MICRO, km = `m|${mu.toFixed(6)}|${mv.toFixed(6)}`;
    out.push({ chiave: km, tipo: 'micro', filo: 'M', sMin: -Infinity, sMax: sDiLargo(3e-3 * Math.SQRT2), costoMs: stime.di('micro'), lon: mu * 360 - 180, lat: 90 - mv * 180 });
    out.push({ chiave: `b|${km}`, tipo: 'bagno', filo: 'B', sMin: -Infinity, sMax: sDiAlto(MICRO_ATOMI * Math.SQRT2), costoMs: stime.di('bagno'), dipende: [km] });
    return out;
  }
  let ultimoPiano = 0, velocita = 0, sPrima = stato.s, tPrima = performance.now(), prodottiOra = [];
  function pianifica() {
    const now = performance.now(), dt = (now - tPrima) / 1000; if (dt > 0) { const v = (stato.s - sPrima) / dt; velocita += (v - velocita) * Math.min(1, dt / 0.25); sPrima = stato.s; tPrima = now; } // (la velocità: media mobile su 0,25 s)
    if (now - ultimoPiano < 50) return; ultimoPiano = now; // (il piano 20 volte al secondo basta: i costi sono di secondi)
    prodottiOra = prodotti(stato); const fasce = new Map(prodottiOra.map((p) => [p.chiave, p]));
    const coda = {}; for (const p of prodottiOra) if (statoProdotti.get(p.chiave) === 'chiesto') coda[p.filo] = (coda[p.filo] || 0) + p.costoMs;
    for (const k of piano(prodottiOra, stato.s, velocita, statoProdotti, { coda })) { const p = fasce.get(k); statoProdotti.set(k, 'chiesto'); inizioProdotto.set(k, performance.now());
      if (p.tipo === 'tessera') filoT.postMessage({ tipo: 'tessera', n: k, L: p.L, tx: p.tx, ty: p.ty });
      else if (p.tipo === 'campi') filoF.postMessage({ tipo: 'campi', n: p.n, L: p.L, tx: p.tx, ty: p.ty });
      else if (p.tipo === 'fine') { const c = campi.get(p.kc); if (!c) { statoProdotti.delete(k); continue; } filoF.postMessage({ tipo: 'fine', n: p.n, lon: p.lon, lat: p.lat, lato: p.lato, campi: c }); }
      else if (p.tipo === 'micro') { pendenteMicro = { loc: [stato.punto[0], stato.punto[1]] }; filoM.postMessage({ tipo: 'scena', id: k, lon: p.lon, lat: p.lat, gradino: gradinoVita() }); }
      else if (p.tipo === 'bagno') { if (!micro) { statoProdotti.delete(k); continue; } apriBagno(k); } }
    memoria.libera(stato.s, velocita, fasce);
  }
  let pendenteMicro = null;
  // l'origine di uno strato nel riferimento del tratto (e, n, quota): il punto del suolo dove il punto guardato era quando lo si è
  // chiesto (la quota è quella di adesso: la tessera più fine, la stessa del punto guardato)
  const origineDi = (loc, st) => { const { hO } = puntoGuardato(st, loc); return [loc[0], loc[1], hO]; };
  // ---------- la vista: funzione pura dello stato (e dei dati, deterministici per indirizzo)
  function vistaDi(st, { W = tela.width, Hh = tela.height, carica = true } = {}) {
    const d = distanza(st), { lonO, latO, hO } = puntoGuardato(st), A = assi(st), dir = A.avanti;
    // il punto guardato nel tratto, e (sotto 1 nm) verso l'atomo vicino
    const T0 = [st.punto[0], st.punto[1], hO], oM = micro ? origineDi(micro.loc, st) : null, atomoT = bagno?.atomo && oM ? [oM[0] + bagno.atomo.p[0], oM[1] + bagno.atomo.p[1], oM[2] + bagno.atomo.p[2]] : null;
    const Tv = bersaglioVisto({ ...st, punto: T0 }, atomoT), occT = [Tv[0] - d * dir[0], Tv[1] - d * dir[1], Tv[2] - d * dir[2]];
    const sole = versoStellaLocale(P, lonO, latO, st.t), tanX = tanY * (W / Hh);
    const base = { av: new Float32Array(dir), dx: new Float32Array(A.destra), su: new Float32Array(A.su), tan: [tanX, tanY], dist: d, sole: new Float32Array(sole), Hpx: Hh };
    // il paesaggio: nel riferimento di O (il punto guardato sul suolo); l'occhio da O in doppia, poi a 32 bit
    const occO = [occT[0] - T0[0], occT[1] - T0[1], occT[2] - T0[2]], [u, v] = uv(lonO, latO), liv = new Float32Array(40), livI = new Float32Array(20), giro = new Float32Array(10).fill(-1);
    for (let L = 0; L <= LMAX; L++) { const Tt = tessere[L]; if (!Tt) continue; const n = 4 ** Tt.L, px = (u * n - Tt.tx) * 256 + 0.5, py = (v * n - Tt.ty) * 128 + 0.5;
      livI[2 * L] = Math.floor(px); livI[2 * L + 1] = Math.floor(py); liv.set([px - Math.floor(px), py - Math.floor(py), (256 * n) / (2 * Math.PI), (128 * n) / Math.PI], 4 * L); giro[L] = L === 0 ? 1 : 0; }
    // la finestra del suolo fine: la più fine pronta che copre lo schermo (o, se nessuna lo copre, la più larga pronta)
    const larg = 2 * d * tanX; let scelta = null;
    for (const lato of FINESTRE) { const p = prodottiOra.find((x) => x.tipo === 'fine' && x.lato === lato), f = p && finestre.get(p.chiave); if (f && (lato >= larg || !scelta)) scelta = { p, f }; }
    let fine = [0, 0, 0, 0], fineMedia = [1, 1, 1], gran = null;
    if (scelta) { const { p, f } = scelta, [xO, yO] = nelTrattoSuolo(f.tratto, lonO / RAD, latO / RAD), cx = f.x0 + f.L / 2, cy = f.y0 + f.L / 2; fine = [xO - cx, yO - cy, f.L / 2, Math.min(...f.media) > 0 ? 1 : 0]; fineMedia = f.media;
      if (carica && tintaOra !== p.chiave) { resa.mettiTinta(f.px, f.m); tintaOra = p.chiave; }
      if (f.granelli) { if (carica && granOra !== p.chiave) { const g = f.granelli, gc = f.centroGranelli, out = new Float32Array(g.length); for (let i = 0; i < g.length; i += 13) { out.set(g.subarray(i, i + 13), i); out[i] = g[i] - gc[0]; out[i + 1] = g[i + 1] - gc[1]; out[i + 3] = g[i + 3] / 2; } resa.metti('granelli', out, { unita: 1 }); granOra = p.chiave; }
        gran = [f.centroGranelli[0] - xO, f.centroGranelli[1] - yO, 0]; } }
    const paesaggio = { ...base, strato: 'paesaggio', occhio: occO, fondo: [0, 0, 0],
      terreno: { occ: new Float32Array(occO), R0: R + hO, hO, hmax: Math.max(hmax, hO), cO: Math.cos(latO), sO: Math.sin(latO), livelli: tessere.filter(Boolean), liv, livI, giro, Rp: R, pres: (P.clima?.pressione ?? 101325) / 101325, sc: 1.25, roccia: [0.145, 0.129, 0.103], cielo: cieloDi(sole, P), fine, fineMedia }, // (Sc = 1,25 e la roccia: resa.js)
      insiemi: gran ? [['granelli', null, gran]] : [] };
    // gli strati sotto: le origini dal punto guardato (Tv), in doppia
    const rel = (o) => [o[0] - Tv[0], o[1] - Tv[1], o[2] - Tv[2]], occV = [-d * dir[0], -d * dir[1], -d * dir[2]];
    const microV = micro ? { ...base, strato: 'micro', occhio: occV, fondo: [0, 0, 0], insiemi: [['micro', 0, rel(oM)]] } : null;
    const bagnoV = bagno?.pronto && oM ? { ...base, strato: 'bagno', occhio: occV, fondo: [0, 0, 0], insiemi: [['bagno', TAGLIO_BAGNO, rel(oM)]] } : null;
    let quantiV = null; const q = atomoT ? quantiDi(bagno.atomo) : null;
    if (q) { const a = rel(atomoT); quantiV = { ...base, strato: 'quanti', occhio: occV, fondo: [0, 0, 0], quanti: { ...q, atomo: new Float32Array([(a[0] - occV[0]) / 1e-12, (a[1] - occV[1]) / 1e-12, (a[2] - occV[2]) / 1e-12]), unita: 1e-12 } }; }
    // i pesi (funzioni pure di d e della grandezza del campione)
    const alto = 2 * d * tanY, wM = microV ? pesoDiscreto(micro.lato / larg, 1) : 0, wB = bagnoV && bagno.lato ? pesoDiscreto(bagno.lato / alto, 1) : 0, wQ = quantiV ? pesoDiscreto(DIST_QUANTI / d / Math.sqrt(FUSIONE_QUANTI), Math.log2(FUSIONE_QUANTI)) : 0;
    const strati = [['paesaggio', paesaggio, 1], ['micro', microV, wM], ['bagno', bagnoV, wB], ['quanti', quantiV, wQ]].filter((x) => x[1] && x[2] > 0);
    return { strati, d, alto, larg, lonO, latO, hO, espo: cieloFatto?.espo ?? 1, pesi: { micro: wM, bagno: wB, quanti: wQ }, versioni: `${micro?.versione ?? 0}|${bagno?.versione ?? 0}|${tessere.filter(Boolean).length}` };
  }
  let tintaOra = null, granOra = null;
  // la luce del cielo su un piano orizzontale (W/m² nelle unità di resa.js: la stella fuori dall'aria vale 20): E = ∫ L cosθ dω,
  // con la quadratura a pesi uguali sulle direzioni distribuite come cosθ (μ = √u: 4 anelli × 8 azimut), ciascuna con la
  // stessa diffusione singola dello shader (24 passi, 12 verso la stella). La stella cambia di rado: si rifà solo allora.
  let cieloFatto = null;
  function cieloDi(sole, P) {
    if (cieloFatto && cieloFatto.P === P && cieloFatto.s[0] === sole[0] && cieloFatto.s[1] === sole[1] && cieloFatto.s[2] === sole[2]) return cieloFatto.c;
    const NM = 4, NA = 8, E = [0, 0, 0];
    for (let i = 0; i < NM; i++) for (let j = 0; j < NA; j++) { const mu = Math.sqrt((i + 0.5) / NM), st = Math.sqrt(1 - mu * mu), f = (2 * Math.PI * (j + 0.5)) / NA, L = radianzaCielo([st * Math.cos(f), st * Math.sin(f), mu], sole, P);
      for (let c = 0; c < 3; c++) E[c] += (Math.PI * L[c]) / (NM * NA); }
    // L'ESPOSIZIONE (la misura della luce incidente, come l'esposimetro a cupola): un piano bianco orizzontale in O vale 1 prima
    // della curva ACES. È la stessa per tutta la discesa (la luce è quella del suolo guardato), quindi nessun pompaggio fra le scale
    const mus = Math.max(sole[2], 0), BR = [5.8e-6, 13.5e-6, 33.1e-6], BM = 20e-6, ts = otticoCielo(0, sole, P), Es = BR.map((b) => 20 * mus * Math.exp(-(b * ts[0] + 1.1 * BM * ts[1])));
    const espo = Math.PI / Math.max(1e-6, (Es[0] + E[0]) * 0.2126 + (Es[1] + E[1]) * 0.7152 + (Es[2] + E[2]) * 0.0722); // (la luminanza Rec. 709)
    cieloFatto = { P, s: [sole[0], sole[1], sole[2]], c: E, espo }; return E;
  }
  function otticoCielo(z, d, P) { const pres = (P.clima?.pressione ?? 101325) / 101325, Rp = R, RA = R + 60000, o = [0, 0, Rp + Math.max(z, 0)];
    const sfera = (r) => { const b = o[2] * d[2], c = o[2] * o[2] - r * r, h = b * b - c; return h < 0 ? -1 : -b + Math.sqrt(h); }; const L = sfera(RA); if (L < 0) return [0, 0]; if (sfera(Rp) > 0 && d[2] < 0) return [1e9, 1e9];
    let a = 0, b = 0; for (let k = 0; k < 12; k++) { const t = (k + 0.5) * L / 12, h = Math.hypot(d[0] * t, d[1] * t, o[2] + d[2] * t) - Rp; a += Math.exp(-h / 8000) * L / 12; b += Math.exp(-h / 1200) * L / 12; } return [a * pres, b * pres]; }
  function radianzaCielo(dv, sole, P) {
    const BR = [5.8e-6, 13.5e-6, 33.1e-6], BM = 20e-6, HR = 8000, HM = 1200, GM = 0.76, pres = (P.clima?.pressione ?? 101325) / 101325, Rp = R, RA = R + 60000;
    const sfera = (o, d, r) => { const b = o[0] * d[0] + o[1] * d[1] + o[2] * d[2], c = o[0] ** 2 + o[1] ** 2 + o[2] ** 2 - r * r, h = b * b - c; return h < 0 ? -1 : -b + Math.sqrt(h); };
    const ottico = (z, d) => otticoCielo(z, d, P);
    const mu = dv[0] * sole[0] + dv[1] * sole[1] + dv[2] * sole[2], fr = 3 / (16 * Math.PI) * (1 + mu * mu), fm = 3 / (8 * Math.PI) * ((1 - GM * GM) * (1 + mu * mu)) / ((2 + GM * GM) * (1 + GM * GM - 2 * GM * mu) ** 1.5);
    const L = sfera([0, 0, Rp], dv, RA), r = [0, 0, 0], m = [0, 0, 0]; let tr = 0, tm = 0;
    for (let k = 0; k < 24; k++) { const t = (k + 0.5) * L / 24, px = dv[0] * t, py = dv[1] * t, pz = Rp + dv[2] * t, rr = Math.hypot(px, py, pz), h = rr - Rp, dr = Math.exp(-h / HR) * L / 24 * pres, dm = Math.exp(-h / HM) * L / 24 * pres; tr += dr; tm += dm;
      const ms = (px * sole[0] + py * sole[1] + pz * sole[2]) / rr, ts = ottico(h, [Math.sqrt(Math.max(0, 1 - ms * ms)), 0, ms]); if (ts[0] >= 1e8) continue;
      for (let c = 0; c < 3; c++) { const T = Math.exp(-(BR[c] * (tr + ts[0]) + 1.1 * BM * (tm + ts[1]))); r[c] += T * dr; m[c] += T * dm; } }
    return r.map((x, c) => 20 * (2.5 * x * BR[c] * fr + m[c] * BM * fm));
  }
  // la densità della promolecola dell'atomo guardato (quanti.js densitaAtomo), in una tabella di log₁₀ρ su ln r
  let quantiFatti = null; let moduloQ = null; import('../camera/quanti.js').then((m) => { moduloQ = m; });
  function quantiDi(at) {
    if (quantiFatti?.el === at.el) return quantiFatti.q; if (!moduloQ) return null; const s = at.el[0] + at.el.slice(1).toLowerCase(), Z = ELEMENTI[s]?.Z; if (!Z) return null;
    const a0 = moduloQ.AU.a0, D = moduloQ.densitaAtomo(Z, 0), N = 512, lr0 = Math.log(1e-13), lr1 = Math.log(2e-9), tab = new Float32Array(N);
    for (let i = 0; i < N; i++) { const r = Math.exp(lr0 + ((lr1 - lr0) * i) / (N - 1)); tab[i] = Math.log10(Math.max(1e-30, D.rho(r / a0) / a0 ** 3)); }
    resa.mettiRho(tab); const q = { logr: [lr0, lr1], colore: at.col.map((c) => c / 255), iso: Math.log10(0.001 / a0 ** 3), alto: Math.log10(0.16e45), basso: Math.log10(0.001 / a0 ** 3) };
    quantiFatti = { el: at.el, q }; return q;
  }
  // ---------- i guadagni (la luce conservata): misurati nello stato in cui il figlio prende il posto del padre
  const guadagniFatti = new Map();
  function dFine(nome) { if (nome === 'micro') return micro.lato / Math.SQRT2 / (2 * tanY * asp()); if (nome === 'bagno') return bagno.lato / Math.SQRT2 / (2 * tanY); return DIST_QUANTI / FUSIONE_QUANTI; }
  function guadagni(V) {
    const ordine = ['paesaggio', 'micro', 'bagno', 'quanti'];
    for (const [nome] of V.strati) { if (nome === 'paesaggio') continue;
      const chiave = `${nome}|${stato.punto.join(',')}|${stato.az}|${stato.el}|${V.versioni}`; if (guadagniFatti.get(nome) === chiave) continue;
      const sF = { ...stato, s: Math.log(dFine(nome)) }, V2 = vistaDi(sF, { carica: false }), presenti = V2.strati.map((x) => x[0]), i = ordine.indexOf(nome), padre = [...presenti].reverse().find((x) => ordine.indexOf(x) < i) || 'paesaggio';
      const vP = V2.strati.find((x) => x[0] === padre)?.[1], vF = V2.strati.find((x) => x[0] === nome)?.[1]; if (!vF || !vP) continue;
      resa.misuraGuadagno(nome, padre, vP, vF); guadagniFatti.set(nome, chiave); }
  }
  // ---------- il fotogramma
  const misure = { cpu: new Map(), gl: new Map(), fotogrammi: 0, lenti: [], messaggi: [] }; let giro = 0, vivo = true;
  function fotogramma(ms) {
    giro = 0; if (!vivo) return; const t0 = performance.now(); pianifica(); const tp = performance.now();
    if (!resa.pronti()) { giro = requestAnimationFrame(fotogramma); return; }
    if (!sporco && !continuo) { giro = requestAnimationFrame(fotogramma); return; } sporco = false;
    const V = vistaDi(stato), t1 = performance.now(); if (disegno) guadagni(V);
    const figlio = V.strati.length > 1 ? V.strati[V.strati.length - 1] : null, padre = V.strati.length > 1 ? V.strati[V.strati.length - 2] : V.strati[0];
    if (disegno) resa.disegna(figlio && figlio[2] >= 1 ? figlio[1] : padre[1], figlio && figlio[2] < 1 ? figlio[1] : null, figlio && figlio[2] < 1 ? figlio[2] : 0, V.espo);
    const t2 = performance.now(), dec = Math.floor(Math.log10(V.d)); misure.fotogrammi++;
    // I DATI ARRIVATI TARDI: un prodotto la cui fascia contiene già la scala di adesso e che non è pronto (la vista non l'aspetta)
    for (const p of prodottiOra) if (stato.s <= p.sMax && stato.s >= p.sMin && statoProdotti.get(p.chiave) !== 'pronto' && !tardiVisti.has(p.chiave)) { tardiVisti.add(p.chiave); conti.tardi.push({ k: p.chiave, d: V.d }); }
    (misure.cpu.get(dec) || misure.cpu.set(dec, []).get(dec)).push(t1 - t0); if (t2 - t0 > 8) misure.lenti.push({ d: V.d, piano: tp - t0, vista: t1 - tp, disegno: t2 - t1, t: t0 }); (misure.gl.get(dec) || misure.gl.set(dec, []).get(dec)).push(t2 - t1);
    ultimaVista = V; giro = requestAnimationFrame(fotogramma);
  }
  let continuo = false, disegno = true, sporco = true, ultimaVista = null; const tardiVisti = new Set(); giro = requestAnimationFrame(fotogramma);
  // ---------- la rotella
  const rotella = creaRotella({
    inizio: (x, y) => { const r = tela.getBoundingClientRect(), W = r.width, Hh = r.height, nx = ((x - r.left) / W) * 2 - 1, ny = 1 - ((y - r.top) / Hh) * 2, A = assi(stato), d = distanza(stato), tX = tanY * (W / Hh);
      const An = [stato.punto[0] + (nx * tX * A.destra[0] + ny * tanY * A.su[0]) * d, stato.punto[1] + (nx * tX * A.destra[1] + ny * tanY * A.su[1]) * d], g = inizioGesto(stato, An);
      if (pendenteMicro) pendenteMicro.loc = [pendenteMicro.loc[0] - g.B[0], pendenteMicro.loc[1] - g.B[1]]; if (micro) micro.loc = [micro.loc[0] - g.B[0], micro.loc[1] - g.B[1]]; // (le origini locali seguono l'origine)
      stato = g.stato0; return { stato0: g.stato0 }; },
    passo: (s, g) => { const sc = Math.max(Math.log(D_MIN) - g.stato0.s, Math.min(Math.log(D_MAX) - g.stato0.s, s)); stato = aScala(g.stato0, sc); sporco = true; alCambio(); return sc !== s ? sc : undefined; },
  });
  const conta = creaContatore();
  const allaRotella = (e) => { e.preventDefault(); const n = conta(e); if (n) rotella.scatto(n, e.clientX, e.clientY); };
  tela.addEventListener('wheel', allaRotella, { passive: false });
  return {
    get stato() { return stato; }, set stato(s) { rotella.chiudi(); stato = s; }, rotella, resa, misure, conti, memoria, stime,
    get vista() { return ultimaVista; }, set continuo(v) { continuo = !!v; }, set disegno(v) { disegno = !!v; }, azzeraConti() { conti.tardi.length = 0; tardiVisti.clear(); }, get velocita() { return velocita; }, vistaDi, prodotti: () => prodottiOra, statoProdotti,
    scatto: (n) => { const r = tela.getBoundingClientRect(); return rotella.scatto(n, r.left + r.width / 2, r.top + r.height / 2); },
    pronto: (k) => statoProdotti.get(k) === 'pronto',
    libera() { vivo = false; cancelAnimationFrame(giro); tela.removeEventListener('wheel', allaRotella); filoT.terminate(); filoF.terminate(); filoM.terminate(); liberaBagno(); },
  };
}
