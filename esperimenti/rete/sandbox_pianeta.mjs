// sandbox_pianeta.mjs — L'AMBIENTE COMPLETO DI UN SEME: un pianeta del catalogo con il suo mare, e un'isola.
// Fisica (pesante, qui): cosmo.js → geologia.js (superficie, clima, venti, erosione) → mare.js (temperatura, risalita, ghiaccio)
// → tessere fini di geologia.js sull'isola → suolo e vita di campione.js per ogni punto di terra, per ogni gradino dei rami.
// Biologia del mare (leggera, nella pagina): rete.js.
// IL SEME: il seme s è l's-esimo pianeta del catalogo (galassia 0 del cosmo 1, stelle in vita in ordine) roccioso, con acqua
// liquida, un mare fra il 15 e l'85% della superficie, il giorno che gira e l'aria che circola; l'isola è una delle sue terre
// piccole (4–20 celle della mappa, |lat| ≤ 60°), scelta con la serie «sandbox/isola» del pianeta. Nessun numero inventato.
import * as CO from '../../src/camera/cosmo.js';
import * as GE from '../../src/camera/geologia.js';
import * as MA from '../../src/camera/mare.js';
import { serie } from '../../src/camera/eredita.js';
import { contestoDelPianeta } from '../../src/camera/campione.js';
import { comunita } from '../../src/vita/fauna.js';
import { nppMare } from '../../src/vita/rete.js';
import { ossigenoDelPianeta, NOMINALI, TMOL_PER_BAR } from '../../src/vita/atmosfera.js';

const ANNO = 3.156e7, RAD = Math.PI / 180;
export const GRADINI = ['nessuna vita', 'abiogenesi', 'fotosintesi ossigenica', 'eucarioti', 'piante', 'animali'];
const RAMI = ['abiogenesi', 'fotosintesi_ossigenica', 'eucarioti', 'piante', 'animali'];
export const ramiDel = (pi, g) => Object.fromEntries(RAMI.slice(0, g).map((r) => [`${pi}/vita/${r}`, 1]));

const memo = new Map(); let elenco = null;
function candidati() { // le coppie (stella, pianeta) che passano il filtro senza calcolare il clima
  if (elenco) return elenco; elenco = [];
  for (let sid = 0; sid < 400; sid++) { const s0 = CO.galassia(1, 0).stelle[sid]; if (!s0 || s0.stato !== 'in vita') continue;
    for (const p of CO.sistema(1, 0, sid).pianeti) if (p.tipo === 'roccioso' && p.clima?.acqua === 'liquida' && p.clima.mare > 0.15 && p.clima.mare < 0.85 && p.interno?.acquaKg > 0 && !p.bloccato) elenco.push([sid, p.id]); }
  return elenco;
}
/** Il pianeta del seme s (1, 2, …): { via, pi, P, sf, cl, se, st, S }. */
export function pianetaDelSeme(s) {
  if (memo.has(s)) return memo.get(s); let n = 0;
  for (const [sid, pid] of candidati()) {
    const k = JSON.stringify({ cosmo: 1, galassia: 0, stella: sid, pianeta: pid }); let A = memo.get(k);
    if (A === undefined) { const P = CO.sistema(1, 0, sid).pianeti.find((q) => q.id === pid), sf = GE.superficiePianeta(k, P, P.interno, P.origine), cl = GE.climaSuperficie(k, P, sf);
      A = null; if (cl.meteo?.regime === 'aria') { const se = GE.erosione(k, sf, cl), st = MA.mare(P, se, cl, se, `${k}/mare`); if (st.esiste) A = { via: { stella: sid, pianeta: pid }, pi: `cosmo 1/galassia 0/stella ${sid}/pianeta ${pid}`, P, sf, cl, se, st, S: { k, P, se, cl, seme: P.origine } }; }
      memo.set(k, A); }
    if (A && ++n === s) { memo.set(s, A); return A; } }
  throw Error('nessun pianeta per il seme ' + s);
}
/** Luce assorbita media dell'anno alla latitudine (W/m²): L★/(16π a²) con la distribuzione di North 1975 [R], 1 − albedo. */
export const luceA = (P, lat) => (P.Lw / (16 * Math.PI * P.aM ** 2)) * (1 - 0.482 * (1.5 * Math.sin(lat * RAD) ** 2 - 0.5)) * (1 - (P.clima?.albedo ?? 0.3));
/** L'ossigeno dell'aria (bar) a un gradino dei rami: lo stazionario di atmosfera.js se c'è la fotosintesi ossigenica, se no quello del catalogo. */
export function pO2Del(A, g) { const gas = A.P.atmosfera?.gas ?? {}, pres = A.P.clima?.pressione ?? 1e5; return g >= 2 ? ossigenoDelPianeta(A.pi, NOMINALI, ramiDel(A.pi, g)).Ostar / TMOL_PER_BAR : ((gas.O2 ?? 0) * pres) / 1e5; }

/** La produzione del mare su tutto il pianeta (senza i fiumi): per la prova 12. */
export function mareDelSeme(s) {
  const A = pianetaDelSeme(s), st = A.st, n = st.W * st.H, npp = new Float64Array(n).fill(-1), w = new Float64Array(n); let luce = 0, m = 0;
  for (let c = 0; c < n; c++) { if (st.fine.tipo[c] !== 1) continue; const j = (c / st.W) | 0, lat = 90 - ((j + 0.5) * 180) / st.H;
    const r = nppMare({ w: st.risalita[c], termoclino: st.termoclino, T: st.temperatura[c], I: luceA(A.P, lat), ghiaccio: Math.min(1, st.ghiaccio[c] || 0) }); npp[c] = r.NPP; w[c] = st.risalita[c]; m++; if (r.limite === 'luce') luce++; }
  return { npp, w, luce: luce / m };
}

/** Gli animali di terra dell'isola (fauna.js): la comunità che energia e area reggono. T in K, npp in g C m⁻² a⁻¹. */
export function faunaIsola(ind, pi, areaKm2, T, g, npp) {
  return comunita({ indirizzo: ind, continente: ind, pianeta: pi, areaTerra: areaKm2, T, g, npp, ambiente: 'terra' }, { [`${ind}/vita/animali`]: 1 })
    .map((f) => ({ id: f.id, gruppo: f.dieta, termia: f.termia, massa: f.massa, densita: f.densita, vita: f.vita }));
}
/** L'isola del seme s: griglia G×G sull'isola e il mare intorno, con terra (per gradino) e mare. */
export function isolaDelSeme(s, { G = 48, L = 2, margine = 2 } = {}) {
  const A = pianetaDelSeme(s), { se, cl, st, P, S } = A, W = se.W, H = se.H;
  const lab = new Int32Array(W * H).fill(-1), terra = (c) => se.alt[c] >= se.mare, isole = [];
  for (let c = 0; c < W * H; c++) { if (lab[c] >= 0 || !terra(c)) continue; const q = [c], id = isole.length; lab[c] = id; let n = 0, i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1, giro = false;
    while (q.length) { const a = q.pop(), i = a % W, j = (a / W) | 0; n++; i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = (i + di + W) % W, jj = j + dj; if (jj < 0 || jj >= H) continue; if (Math.abs(ii - i) > 1) giro = true; const b = jj * W + ii; if (lab[b] < 0 && terra(b)) { lab[b] = id; q.push(b); } } }
    isole.push({ id, n, i0, i1, j0, j1, giro }); }
  const lat = (j) => 90 - ((j + 0.5) * 180) / H, piccole = isole.filter((x) => x.n >= 4 && x.n <= 20 && !x.giro && Math.abs(lat((x.j0 + x.j1) / 2)) <= 60);
  if (!piccole.length) throw Error('nessuna isola piccola sul pianeta del seme ' + s);
  const I = piccole[Math.floor(serie(A.pi, 'sandbox/isola')(0) * piccole.length)];
  // la finestra: il riquadro dell'isola più il margine, quadrato in km
  const latC = lat((I.j0 + I.j1) / 2), cosl = Math.cos(latC * RAD), dLon = 360 / W, dLat = 180 / H;
  const lon0 = ((I.i0 - margine) / W) * 360 - 180, lon1 = ((I.i1 + 1 + margine) / W) * 360 - 180, la1 = 90 - ((I.j0 - margine) / H) * 180, la0 = 90 - ((I.j1 + 1 + margine) / H) * 180;
  const kmLon = (lon1 - lon0) * 111.2 * cosl * (P.raggioM / 6.371e6), kmLat = (la1 - la0) * 111.2 * (P.raggioM / 6.371e6), lato = Math.max(kmLon, kmLat), passoKm = lato / G;
  const cLon = (lon0 + lon1) / 2, cLat = (la0 + la1) / 2, gLon = lato / G / (111.2 * cosl * (P.raggioM / 6.371e6)), gLat = lato / G / (111.2 * (P.raggioM / 6.371e6));
  const N = G * G, alt = new Float32Array(N), tipo = new Uint8Array(N), terre = []; // tipo: 0 mare, 1 terra, 2 lago
  const mare = { T: new Float32Array(N), w: new Float32Array(N), ghiaccio: new Float32Array(N), I: new Float32Array(N), fondo: new Float32Array(N) };
  const n4 = 4 ** L;
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
    const c = y * G + x, lon = cLon + (x + 0.5 - G / 2) * gLon, la = cLat - (y + 0.5 - G / 2) * gLat, u = (((lon + 180) / 360) % 1 + 1) % 1, v = (90 - la) / 180;
    const t = GE.tessera(S.k, se, cl, L, Math.floor(u * n4), Math.floor(v * n4), S.seme), [u0, v0, u1, v1] = t.rett, i = Math.min(t.W - 1, Math.floor(((u - u0) / (u1 - u0)) * t.W)), j = Math.min(t.H - 1, Math.floor(((v - v0) / (v1 - v0)) * t.H)), q = j * t.W + i;
    alt[c] = t.alt[q] - t.mare;
    if (alt[c] < 0) { tipo[c] = 0; const o = MA.luogo(st, lon, la); mare.T[c] = o.T ?? 288; mare.w[c] = o.w ?? 0; mare.ghiaccio[c] = Math.min(1, o.ghiaccio || 0); mare.I[c] = luceA(P, la); mare.fondo[c] = -alt[c]; continue; }
    if (t.lago && t.lago[q] > 0) { tipo[c] = 2; continue; }
    tipo[c] = 1; const g = [];
    for (let k = 1; k <= 4; k++) { const C = contestoDelPianeta(S, lon, la, { tessera: t, pianeta: A.pi, rami: ramiDel(A.pi, k) }); if (!C) { g.push(null); continue; } const V = C.vita, mb = V?.mb;
      const batteri = mb ? mb.gilde.reduce((a, b) => a + b.perGrammo, 0) : 0, gil = mb ? Object.fromEntries(mb.gilde.map((b) => [b.chiave, +b.perGrammo.toPrecision(3)])) : {};
      g.push({ T: +C.T.toFixed(1), suolo: C.nome, tipo: V?.tipo ?? null, veg: V?.vegetazione?.forma ?? null, chiaveVeg: V?.vegetazione?.chiave ?? null, NPP: V ? +((V.NPP ?? 0) * 12.011 * ANNO).toPrecision(3) : 0,
        batteri: +batteri.toPrecision(3), gilde: gil, protisti: mb ? +(mb.eucarioti?.protistiPerGrammo ?? 0).toPrecision(3) : 0, ife: mb ? +(mb.eucarioti?.funghi?.ifeMetriPerGrammo ?? 0).toPrecision(3) : 0, nematodi: mb ? +(mb.eucarioti?.nematodi?.perGrammo ?? 0).toPrecision(3) : 0,
        pioggia: Math.round((C.padre?.pioggia ?? 0) * 1000), pO2: V?.pO2 != null ? +V.pO2.toPrecision(3) : null }); }
    terre.push([c, g]); }
  // gli animali di terra dell'isola (fauna.js): la comunità che l'energia e l'area dell'isola reggono, al gradino «animali»
  const areaKm2 = terre.length * passoKm ** 2, Tm = terre.reduce((a, [, g]) => a + (g[3]?.T ?? 0), 0) / Math.max(1, terre.length), nppM = terre.reduce((a, [, g]) => a + (g[3]?.NPP ?? 0), 0) / Math.max(1, terre.length);
  const fauna = faunaIsola(`${A.pi}/isola ${I.id}`, A.pi, areaKm2, Tm, P.clima?.g ?? 9.81, nppM);
  return { seme: s, pianeta: A.pi, nome: `isola ${I.id} di ${A.pi}`, G, passoKm, lato, centro: [cLon, cLat], celleMappa: I.n, areaKm2, termoclino: st.termoclino, pO2: GRADINI.map((_, g) => pO2Del(A, g)),
    raggio: P.raggioM, g: P.clima?.g ?? 9.81, gas: P.atmosfera?.gas, pressione: P.clima?.pressione, alt: Array.from(alt, (a) => Math.round(a)), tipo: Array.from(tipo), mare: Object.fromEntries(Object.entries(mare).map(([k, a]) => [k, Array.from(a, (x) => +x.toPrecision(4))])), terre, fauna, nppTerra: nppM, Tterra: Tm };
}
