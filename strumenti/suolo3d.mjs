// suolo3d.mjs — un campione di suolo all'indirizzo, alla scala dei micron: granelli di minerale (tessitura del luogo),
// rivestimenti d'argilla, acqua nei pori (capillarità al potenziale matrico del luogo), la radice più vicina con le sue
// cellule e i peli, frammenti di sostanza organica, batteri delle gilde in microcolonie, ife, protisti. Quanti e quali
// viene da src/vita/microbioma.js; dove, dalle regole qui sotto. Unità del visore: 1 = 0,1 µm. Colori illustrativi.
import { assembla } from './visore_comune.mjs';
import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as I from '../src/vita/istologia.js';
import { microbioma, GILDE } from '../src/vita/microbioma.js';
import { poisson } from '../src/vita/gillespie.js';

const ind = 'cosmo 1/terra/prato temperato/campione 1', U = 10; // unità per µm
const mb = microbioma(), L = mb.luogo;
const hex = (c) => '#' + c.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255);
let nC = 0; const S0 = I.seme(ind, 'vita/suolo'), v = () => I.hashU(S0, nC++, 7);
const BOX = [2000, 1200, 500]; // 200 × 120 × 50 µm; z ∈ [−500, 0], il taglio è z = 0
const Vcm3 = (BOX[0] * BOX[1] * BOX[2]) / U ** 3 * 1e-12, grammi = Vcm3 * L.densitaApparente;
const res = [];

// ---------------------------------------------------------------- la radice: la più vicina all'indirizzo
// cilindro lungo x; il campione è preso sul suo fianco (rizoplano), perché c'è sempre una radice entro ≈ distanzaMedia
const RR = (L.radice.diametro / 2) * 1e6 * U, RAD = [-RR + 180, -250]; // asse (y, z): la superficie arriva a y ≈ 180
const dRadice = (p) => Math.hypot(p[1] - RAD[0], p[2] - RAD[1]) - RR;
res.push(`radice Ø ${(L.radice.diametro * 1e6).toFixed(0)} µm (distanza media fra radici ${(mb.radici.distanzaMedia * 1e3).toFixed(1)} mm, ${mb.radici.densitaLunghezza.toFixed(1)} cm/cm³)`);

// ---------------------------------------------------------------- i granelli: tessitura → dimensioni, inserimento casuale
// classi USDA: sabbia 50–2000 µm, limo 2–50 µm; l'argilla (< 2 µm) è il rivestimento dei granelli. Diametri log-uniformi
// nella classe; si inseriscono dal più grande, senza sovrapporsi, finché il solido arriva a 1 − porosità [R: tessitura del luogo]
const MINERALI = [['quarzo', 0.6], ['feldspato', 0.25], ['mica', 0.15]]; // frazioni [R: limo e sabbia dei suoli temperati]
const grani = [], volSolido = (1 - L.porosita) * (1 - L.tessitura.argilla); // l'argilla sta nei rivestimenti
const estratti = []; const Vtot = BOX[0] * BOX[1] * BOX[2];
{ const masse = { sabbia: L.tessitura.sabbia, limo: L.tessitura.limo }, tot = masse.sabbia + masse.limo;
  for (const [cl, [a, b]] of [['sabbia', [50, 2000]], ['limo', [2, 50]]]) { let vol = 0; const obj = (masse[cl] / tot) * volSolido * Vtot * 3; // ×3: anche fuori dalla scatola
    while (vol < obj) { const d = a * Math.pow(b / a, v()) * U, V = (Math.PI / 6) * d ** 3; if (V > obj * 2) continue; estratti.push(d / 2); vol += V; } } }
estratti.sort((x, y) => y - x);
const G = 60, griglia = new Map(), chiave = (i, j, k) => `${i},${j},${k}`;
const vicini = (p, r) => { const out = []; const n = Math.ceil(r / G) + 1, [i0, j0, k0] = p.map((x) => Math.floor(x / G)); const visti = new Set();
  for (let i = i0 - n; i <= i0 + n; i++) for (let j = j0 - n; j <= j0 + n; j++) for (let k = k0 - n; k <= k0 + n; k++) for (const g of griglia.get(chiave(i, j, k)) ?? []) if (!visti.has(g)) { visti.add(g); out.push(g); } return out; };
const grandi = [];
const norma = (x) => { const n = Math.hypot(...x) || 1; return x.map((y) => y / n); };
const registra = (g) => { if (g.r > 300) { grandi.push(g); return; } const lo = g.c.map((x) => Math.floor((x - g.r) / G)), hi = g.c.map((x) => Math.floor((x + g.r) / G));
  for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const c = chiave(i, j, k); (griglia.get(c) ?? griglia.set(c, []).get(c)).push(g); } };
// MICROAGGREGATI: il limo e l'argilla stanno legati in grumi (53–250 µm [R: Six et al. 2004]) con porosità interna φᵢ;
// fra i grumi e i granelli di sabbia restano i macropori, che a −10 kPa drenano e si riempiono d'aria. Volume dei grumi =
// volume del limo / (1 − φᵢ). Prima la sabbia, poi i grumi (inserimento casuale senza sovrapporsi), poi il limo dentro.
const PHI_INTRA = 0.35; // [R: porosità dei microaggregati 0,3–0,4, Horn e Smucker 2005]
const aggregati = [];
const piazza = (r, centro) => { for (let t = 0; t < 200; t++) { const c = centro();
    if (dRadice(c) < r) continue; // non dentro la radice
    if (grandi.some((g) => Math.hypot(...c.map((x, i) => x - g.c[i])) < g.r + r) || vicini(c, r).some((g) => Math.hypot(...c.map((x, i) => x - g.c[i])) < g.r + r)) continue;
    const u = v(), min = u < 0.6 ? 0 : u < 0.85 ? 1 : 2, g = { c, r, min, a: min === 2 ? 0.3 : 0.75 + 0.25 * v(), s: v() };
    grani.push(g); registra(g); return true; } return false; };
const ovunque = (r) => () => [-r * 0.6 + (BOX[0] + 1.2 * r) * v(), -r * 0.6 + (BOX[1] + 1.2 * r) * v(), -BOX[2] - r * 0.6 + (BOX[2] + 1.2 * r) * v()];
const RLIMO = 25 * U;
for (const r of estratti) if (r > RLIMO) piazza(r, ovunque(r)); // sabbia
{ const volLimo = estratti.filter((r) => r <= RLIMO).reduce((a, r) => a + (4 / 3) * Math.PI * r ** 3, 0) / 3; // per la scatola (gli estratti sono ×3)
  let volAgg = 0; const obj = volLimo / (1 - PHI_INTRA);
  for (let t = 0; t < 5000 && volAgg < obj; t++) { const R = 265 * Math.pow(1250 / 265, v()), c = [BOX[0] * v(), BOX[1] * v(), -BOX[2] * v()];
    if (dRadice(c) < R * 0.8 || grani.some((g) => Math.hypot(...c.map((x, i) => x - g.c[i])) < g.r + R * 0.8) || aggregati.some((a) => Math.hypot(...c.map((x, i) => x - a.c[i])) < a.R + R * 0.8)) continue; // si toccano un poco
    aggregati.push({ c, R }); // volume dentro la scatola (stima con la sfera tagliata dai lati, Monte Carlo)
    let n = 0; for (let k = 0; k < 200; k++) { const d = norma([v() - 0.5, v() - 0.5, v() - 0.5]), q = c.map((x, i) => x + d[i] * R * Math.cbrt(v())); if (q[0] >= 0 && q[0] <= BOX[0] && q[1] >= 0 && q[1] <= BOX[1] && q[2] <= 0 && q[2] >= -BOX[2]) n++; }
    volAgg += (n / 200) * (4 / 3) * Math.PI * R ** 3; } }
const pesiAgg = aggregati.map((a) => a.R ** 3), sommaAgg = pesiAgg.reduce((a, b) => a + b, 0);
const dentroAggregato = (r) => () => { let u = v() * sommaAgg, k = 0; while (k < aggregati.length - 1 && u > pesiAgg[k]) { u -= pesiAgg[k]; k++; } const a = aggregati[k], d = norma([v() - 0.5, v() - 0.5, v() - 0.5]);
  return a.c.map((x, i) => x + d[i] * Math.max(0, a.R - r) * Math.cbrt(v())); };
for (const r of estratti) if (r <= RLIMO && aggregati.length) piazza(r, dentroAggregato(r));
res.push(`microaggregati ${aggregati.length} (Ø ${aggregati.map((a) => (2 * a.R / U).toFixed(0)).join(', ')} µm)`);
// solido dentro la scatola (Monte Carlo) e acqua: il menisco riempie i pori più stretti del raggio capillare 2σ/|ψ|
const rCap = (2 * 0.072) / Math.abs(L.potenzialeMatrico) * 1e6 * U; // unità
const dGrano = (p, g) => Math.hypot(...p.map((x, i) => x - g.c[i])) - g.r;
const smin = (a, b, k) => { const hh = Math.max(Math.min(0.5 + (0.5 * (b - a)) / k, 1), 0); return b * (1 - hh) + a * hh - k * hh * (1 - hh); };
const KM = rCap * 0.5; // ampiezza del raccordo dell'acqua: i menischi si toccano dove la fessura è più stretta del raggio capillare [L: forma]
const campo = (p) => { let s = dRadice(p), w = s; for (const g of [...grandi, ...vicini(p, 60)]) { const d = dGrano(p, g); s = Math.min(s, d); w = smin(w, d, KM); } return [s, w]; };
// l'acqua è dove l'aria non entra: a potenziale ψ drenano i pori in cui sta una sfera d'aria di raggio rCap (Young–Laplace),
// cioè l'apertura morfologica dello spazio dei pori (centri con distanza dal solido ≥ rCap, dilatati di rCap). Griglia di 1 µm.
const GW = U, NW = BOX.map((x) => Math.round(x / GW)), NWt = NW[0] * NW[1] * NW[2], dS = new Float32Array(NWt);
const iw = (i, j, k) => i + NW[0] * (j + NW[1] * k);
for (let k = 0; k < NW[2]; k++) for (let j = 0; j < NW[1]; j++) for (let i = 0; i < NW[0]; i++) dS[iw(i, j, k)] = campo([(i + 0.5) * GW, (j + 0.5) * GW, -(k + 0.5) * GW])[0];
// trasformata della distanza esatta (Felzenszwalb e Huttenlocher 2012) dai centri d'aria, in celle²
const INF = 1e12, D2 = new Float64Array(NWt); for (let n = 0; n < NWt; n++) D2[n] = dS[n] >= rCap ? 0 : INF;
const passa1 = (f, n) => { const d = new Float64Array(n), vv = new Int32Array(n), z = new Float64Array(n + 1); let k = 0; vv[0] = 0; z[0] = -INF; z[1] = INF;
  for (let q = 1; q < n; q++) { let s; while (true) { const p = vv[k]; s = ((f[q] + q * q) - (f[p] + p * p)) / (2 * q - 2 * p); if (s <= z[k]) { k--; if (k < 0) { k = 0; break; } } else break; }
    if (k === 0 && ((f[q] + q * q) - (f[vv[0]] + vv[0] * vv[0])) / (2 * q - 2 * vv[0]) <= z[0]) { vv[0] = q; z[0] = -INF; z[1] = INF; continue; } k++; vv[k] = q; z[k] = s; z[k + 1] = INF; }
  k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - vv[k]) ** 2 + f[vv[k]]; } return d; };
for (const ax of [0, 1, 2]) { const n = NW[ax], f = new Float64Array(n); const [a1, a2] = [0, 1, 2].filter((x) => x !== ax);
  for (let u2 = 0; u2 < NW[a2]; u2++) for (let u1 = 0; u1 < NW[a1]; u1++) { const id = (t) => { const c = [0, 0, 0]; c[ax] = t; c[a1] = u1; c[a2] = u2; return iw(c[0], c[1], c[2]); };
    for (let t = 0; t < n; t++) f[t] = D2[id(t)]; const d = passa1(f, n); for (let t = 0; t < n; t++) D2[id(t)] = d[t]; } }
const acqua = new Float32Array(NWt); let nS = 0, nW = 0; const rc2 = (rCap / GW) ** 2;
for (let n = 0; n < NWt; n++) { if (dS[n] < 0) { nS++; continue; } if (D2[n] > rc2) { acqua[n] = 1; nW++; } }
const fS = nS / NWt, fW = nW / NWt;
res.push(`granelli ${grani.length} (solido ${(fS * 100).toFixed(0)}%, porosità del luogo ${L.porosita * 100}%), acqua ${(fW * 100).toFixed(0)}% del volume (luogo ${L.acqua * 100}%; raggio capillare ${(rCap / U).toFixed(1)} µm)`);
// spessore del rivestimento d'argilla: volume d'argilla / superficie dei granelli
const areaGrani = grani.reduce((s, g) => s + 4 * Math.PI * g.r ** 2, 0), volGrani = grani.reduce((s, g) => s + (4 / 3) * Math.PI * g.r ** 3, 0);
const tArg = Math.min(30, ((L.tessitura.argilla / (1 - L.tessitura.argilla)) * volGrani) / areaGrani);
res.push(`rivestimento d'argilla ${(tArg / U).toFixed(2)} µm`);

// ---------------------------------------------------------------- frammenti di sostanza organica (punti caldi)
const pom = []; { const Vf = 300 * 300 * 100, n = poisson((L.puntiCaldi.volume * Vtot) / Vf, ind, 'vita/suolo/frammenti');
  for (let i = 0, t = 0; i < n && t < 500; t++) { const c = [BOX[0] * v(), 200 + (BOX[1] - 200) * v(), -BOX[2] * v()], dim = [150 + 100 * v(), 120 + 60 * v(), 40 + 20 * v()];
    if (campo(c)[0] < -40) continue; pom.push({ c, dim, s: v() }); i++; } }
res.push(`frammenti organici ${pom.length}`);
const dPom = (p) => Math.min(1e9, ...pom.map((f) => Math.hypot(...p.map((x, i) => x - f.c[i])) - Math.min(...f.dim)));
const solido = (p) => Math.min(campo(p)[0], dPom(p));
const grad = (f, p) => { const e = 1; return [0, 1, 2].map((i) => { const a = [...p], b = [...p]; a[i] += e; b[i] -= e; return (f(a) - f(b)) / 2; }); };

// ---------------------------------------------------------------- batteri: conteggi delle gilde, microcolonie in acqua sulle superfici
// cellule nel campione = (cellule per grammo sul rizoplano) × grammi; per gilda in proporzione; microcolonie di taglia
// geometrica con media 6 [R: Grundmann 2004; Raynaud e Nunan 2014: soprattutto cellule isolate e colonie < 10];
// gli aerobi dove l'acqua è sottile (vicino all'aria), gli anaerobi nelle sacche d'acqua più profonde e nei frammenti.
const fattoreRiz = mb.rizosfera.rapporto, cellule = [];
const HC = 10, posti = new Map(), kc = (p) => p.map((x) => Math.floor(x / HC)).join(',');
const segna = (c) => { const k = kc(c); (posti.get(k) ?? posti.set(k, []).get(k)).push(c); };
const occupato = (c, di) => { const b = c.map((x) => Math.floor(x / HC)); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++)
  for (const o of posti.get(`${b[0] + i},${b[1] + j},${b[2] + k}`) ?? []) if (Math.hypot(o[0] - c[0], o[1] - c[1], o[2] - c[2]) < di) return true; return false; };
const acquaDi = (p) => { const x = p[0] / GW - 0.5, y = p[1] / GW - 0.5, z = -p[2] / GW - 0.5, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let s = 0;
  for (let a = 0; a < 2; a++) for (let b2 = 0; b2 < 2; b2++) for (let c = 0; c < 2; c++) { const ii = Math.min(Math.max(i + a, 0), NW[0] - 1), jj = Math.min(Math.max(j + b2, 0), NW[1] - 1), kk = Math.min(Math.max(k + c, 0), NW[2] - 1);
    s += acqua[iw(ii, jj, kk)] * (a ? x - i : 1 - x + i) * (b2 ? y - j : 1 - y + j) * (c ? z - k : 1 - z + k); } return (0.5 - s) * 2 * GW; }; // < 0 in acqua, in unità
const distAria = (p) => { const i = Math.min(NW[0] - 1, Math.max(0, Math.floor(p[0] / GW))), j = Math.min(NW[1] - 1, Math.max(0, Math.floor(p[1] / GW))), k = Math.min(NW[2] - 1, Math.max(0, Math.floor(-p[2] / GW))); return Math.sqrt(D2[iw(i, j, k)]) - rCap / GW; };
const sullaSuperficie = (anaerobio) => { let best = null, bv = -1e9;
  for (let t = 0; t < (anaerobio ? 60 : 3); t++) { let p = [BOX[0] * v(), BOX[1] * v(), -BOX[2] * v()], s;
    if (pom.length && v() < L.puntiCaldi.respirazione) { const f = pom[Math.floor(v() * pom.length)]; p = f.c.map((x, i) => x + (v() - 0.5) * f.dim[i] * 2.4); }
    for (let k = 0; k < 30; k++) { s = solido(p); if (Math.abs(s) < 2) break; const n = norma(grad(solido, p)); p = p.map((x, i) => x - n[i] * s); }
    if (Math.abs(s) > 4 || p[2] > -8 || p[2] < -BOX[2]) continue; const w = acquaDi(p.map((x, i) => x + norma(grad(solido, p))[i] * 8)); if (w > -2) continue; // deve stare in acqua
    const val = anaerobio ? distAria(p) : -distAria(p); if (val > bv) { bv = val; best = p; } } return best; };
for (const [gi, g] of GILDE.entries()) { const gm = mb.gilde[gi], n = poisson(gm.perGrammo * fattoreRiz * grammi, ind, `vita/suolo/gilda ${gi}`);
  const [lu, di] = g.forma.map((x) => x * U), anaer = g.ambito === 'anossico'; let fatte = 0;
  let falliti = 0; while (fatte < n && falliti < 20000) { const p0 = sullaSuperficie(anaer); if (!p0) { falliti++; continue; } let q = p0, nCol = 1; while (v() > 1 / 6) nCol++; // geometrica, media 6
    let ultimo = null; // la colonia cresce di fianco all'ultima cellula; se il posto è preso prova un altro lato
    for (let c = 0, prove = 0; c < nCol && fatte < n && prove < 8; ) { const nn = norma(grad(solido, q)), a = norma([v() - 0.5, v() - 0.5, v() - 0.5]); const t = norma(a.map((x, i) => x - nn[i] * a.reduce((s, y, j) => s + y * nn[j], 0)));
      const cen = q.map((x, i) => x + nn[i] * (di / 2 + 0.5)), half = Math.max(lu - di, 0) / 2;
      const libero = !occupato(cen, di) && acquaDi(cen) < 0; // non si compenetrano e stanno in acqua
      if (libero) { cellule.push({ a: cen.map((x, i) => x - t[i] * half), b: cen.map((x, i) => x + t[i] * half), r: di / 2, g: gi }); segna(cen); fatte++; c++; prove = 0; ultimo = { q, t, nn }; }
      else { prove++; if (!ultimo) break; }
      const o = ultimo, side = norma([o.t[1] * o.nn[2] - o.t[2] * o.nn[1], o.t[2] * o.nn[0] - o.t[0] * o.nn[2], o.t[0] * o.nn[1] - o.t[1] * o.nn[0]]);
      let q2 = o.q.map((x, i) => x + side[i] * (di + 1) * (v() < 0.5 ? 1 : -1) + o.t[i] * (v() - 0.5) * 2 * lu);
      for (let k = 0; k < 20; k++) { const s = solido(q2); if (Math.abs(s) < 1) break; const n2 = norma(grad(solido, q2)); q2 = q2.map((x, i) => x - n2[i] * s); } q = q2; }
    if (!ultimo) falliti++; }
  g.nelCampione = fatte; }
res.push(`batteri ${cellule.length} (${GILDE.map((g) => `${g.nome.split(' ')[0]} ${g.nelCampione}`).join(', ')})`);

// ---------------------------------------------------------------- ife: lunghezza dalla densità, cammino persistente nei pori d'aria
const ife = []; { const Lif = mb.eucarioti.funghi.ifeMetriPerGrammo * grammi * 1e6 * U, P = 100 * U, passo = 20, ri = 15; let fatta = 0;
  while (fatta < Lif) { let p = pom.length ? pom[0].c.map((x, i) => x + (v() - 0.5) * pom[0].dim[i]) : [BOX[0] * v(), BOX[1] * v(), -BOX[2] * (0.2 + 0.6 * v())];
    let d = norma([v() - 0.5, v() - 0.5, (v() - 0.5) * 0.4]); const pezzi = [p];
    for (let k = 0; k < 2000 && fatta < Lif; k++) { const sig = Math.sqrt(passo / P); d = norma(d.map((x) => x + sig * (v() - 0.5) * 2)); let q = p.map((x, i) => x + d[i] * passo);
      const s = solido(q); if (s < ri + 2) { const n = norma(grad(solido, q)); q = q.map((x, i) => x + n[i] * (ri + 2 - s)); d = norma(d.map((x, i) => x - n[i] * d.reduce((a, y, j) => a + y * n[j], 0))); }
      if (q[0] < -100 || q[0] > BOX[0] + 100 || q[1] < -100 || q[1] > BOX[1] + 100 || q[2] < -BOX[2] - 100 || q[2] > 100) break;
      ife.push([p, q]); fatta += passo; p = q; } if (ife.length === 0) break; } }
res.push(`ife ${(ife.length * 20 / U).toFixed(0)} µm`);
// ---------------------------------------------------------------- peli radicali (Poisson sulla superficie della radice nel campione)
const peli = []; { const area = (BOX[0] / U) * (BOX[2] / U) * 1e-6, n = poisson(area * 60, ind, 'vita/suolo/peli'); // 60 peli/mm² [R: graminacee 20–100]
  for (let i = 0; i < n; i++) { const x = BOX[0] * v(), z = -BOX[2] * v(), th = Math.asin((z - RAD[1]) / RR), base = [x, RAD[0] + RR * Math.cos(th), z], dir = [0.15 * (v() - 0.5), Math.cos(th), Math.sin(th)];
    let p = base; for (let k = 0; k < 60; k++) { const q = p.map((y, j) => y + dir[j] * 25); if (solido(q) < 50 && k > 2) break; peli.push([p, q]); p = q; } } }
res.push(`peli radicali ${peli.length ? 'sì' : 'nessuno nel campione'}`);
// ---------------------------------------------------------------- protisti e nematodi: Poisson nel campione
const protisti = []; for (const [k, t] of mb.eucarioti.protisti.entries()) { const n = poisson(t.perGrammo * grammi, ind, `vita/suolo/protisti ${k}`);
  for (let i = 0; i < n; i++) { const r = (t.d / 2) * U; for (let tt = 0; tt < 400; tt++) { const p = [BOX[0] * v(), BOX[1] * v(), -BOX[2] * v()]; if (p[2] > -r || solido(p) < r || acquaDi(p) > -r * 0.5) continue; protisti.push({ p, r, k }); break; } } }
const nNem = poisson(mb.eucarioti.nematodi.perGrammo * grammi, ind, 'vita/suolo/nematodi');
res.push(`protisti ${protisti.length} (attesi ${(mb.eucarioti.protistiPerGrammo * grammi).toFixed(2)}), nematodi ${nNem} (attesi ${(mb.eucarioti.nematodi.perGrammo * grammi).toFixed(4)})`);

// ---------------------------------------------------------------- griglia del visore
const CL = 20, NG = BOX.map((x) => Math.ceil(x / CL)), NCEL = NG[0] * NG[1] * NG[2], liste = Array.from({ length: NCEL }, () => []);
const metti = (lo, hi, voce) => { const a = lo.map((x, i) => Math.max(0, Math.floor((i === 2 ? x + BOX[2] : x) / CL))), b = hi.map((x, i) => Math.min(NG[i] - 1, Math.floor((i === 2 ? x + BOX[2] : x) / CL)));
  for (let i = a[0]; i <= b[0]; i++) for (let j = a[1]; j <= b[1]; j++) for (let k = a[2]; k <= b[2]; k++) liste[i + NG[0] * (j + NG[1] * k)].push(voce); };
const M = 12; // l'acqua viene dalla tessitura uAq, non dal raccordo: basta il rivestimento e il rumore
for (const g of grani) { const e = g.r + tArg + M; if (g.c[0] + e < 0 || g.c[0] - e > BOX[0] || g.c[1] + e < 0 || g.c[1] - e > BOX[1] || g.c[2] - e > 0 || g.c[2] + e < -BOX[2]) continue;
  metti(g.c.map((x) => x - e), g.c.map((x) => x + e), [...g.c, 1, g.r, g.a, g.s, g.min]); }
for (const c of cellule) { const e = c.r + 4; metti(c.a.map((x, i) => Math.min(x, c.b[i]) - e), c.a.map((x, i) => Math.max(x, c.b[i]) + e), [...c.a, 2, ...c.b, c.g * 100 + c.r]); }
for (const [a, b] of ife) { const e = 20; metti(a.map((x, i) => Math.min(x, b[i]) - e), a.map((x, i) => Math.max(x, b[i]) + e), [...a, 3, ...b, 15]); }
for (const [a, b] of peli) { const e = 60; metti(a.map((x, i) => Math.min(x, b[i]) - e), a.map((x, i) => Math.max(x, b[i]) + e), [...a, 4, ...b, 50]); }
for (const f of pom) { const e = Math.hypot(...f.dim) + 10; metti(f.c.map((x) => x - e), f.c.map((x) => x + e), [...f.c, 5, ...f.dim, f.s]); }
for (const q of protisti) { const e = q.r * 1.6; metti(q.p.map((x) => x - e), q.p.map((x) => x + e), [...q.p, 6, q.r, q.k, v(), 0]); }
const testa = [], voci = []; let piuPiena = 0; liste.forEach((l) => { testa.push(voci.length, l.length, 0, 0); piuPiena = Math.max(piuPiena, l.length); for (const x of l) voci.push(x); });
if (piuPiena > 96) throw new Error(`cella con ${piuPiena} voci: il visore ne legge 96`);

// la vista sulle colonie guarda dove i batteri sono più fitti vicino al taglio
let fuoco = [1000, 600, -100], fv = -1; for (const c of cellule) { if (c.a[2] < -150) continue; const n = cellule.filter((d) => Math.hypot(...d.a.map((x, i) => x - c.a[i])) < 120).length; if (n > fv) { fv = n; fuoco = c.a; } }
const COL_GILDE = ['#3dff8b', '#ffd23d', '#ff9a2a', '#2ad7ff', '#ff3d9a', '#a64dff', '#ff5a3d', '#5a7dff', '#ff3df0'];
const STRUTTURE = [['quarzo', '#d9d3c4'], ['feldspato', '#e8b9a3'], ['mica', '#b9c9c2'], ['rivestimento d\'argilla e ossidi di ferro', '#b9773e'], ['sostanza organica (frammento vegetale)', '#5a3a22'],
  ['radice: pareti cellulari', '#e9f2c8'], ['radice: citoplasma e vacuolo', '#8fbf6a'], ['pelo radicale', '#cfe8a8'], ['ifa di fungo', '#f4f1ea'], ['flagellato', '#7fe0ff'], ['ameba', '#c79bff'], ['ciliato', '#ffb3d9']];
const dati = { K: [...STRUTTURE.map(([, c]) => h(c)), ...Array(5).fill([0.5, 0.5, 0.5])].slice(0, 17), C: [...COL_GILDE.map(h), ...Array(15).fill([0.5, 0.5, 0.5])], S: Array(24).fill([1, 1, 1, 0]),
  box: [...BOX, CL], ng: [...NG, 0], nw: [...NW, GW], acqua: Array.from(acqua), rad: [RAD[0], RAD[1], RR, 0], acq: [KM, tArg, 0, 0], seme: I.seme(ind, 'vita/suolo/visore'),
  testo: `Un campione di suolo di prato (franco, ${Math.round(L.T - 273.15)} °C di media) di ${BOX[0] / U}×${BOX[1] / U}×${BOX[2] / U} µm, preso sulla radice più vicina all'indirizzo e tagliato a z = 0. Granelli di limo e sabbia (quarzo, feldspato, mica) con il rivestimento d'argilla; i granelli di limo stanno nei microaggregati, fra questi e la sabbia i macropori pieni d'aria; l'acqua (azzurra, trasparente) riempie i pori più stretti di ${(rCap / U).toFixed(0)} µm; il resto è aria. ${cellule.length} batteri di ${GILDE.filter((g) => g.nelCampione).length} gilde: quanti ne regge l'energia del luogo (microbioma.js), in microcolonie sulle superfici bagnate. Colori illustrativi.`,
  leg: [...GILDE.map((g, i) => [`${g.nome} (${g.nelCampione})`, COL_GILDE[i]]), ...STRUTTURE], griglia: { testa, voci: voci.flat().map((x) => Math.round(x * 100) / 100) } };
writeFileSync(new URL('./vista_suolo.html', import.meta.url), assembla(readFileSync(new URL('./vista_suolo.modello.html', import.meta.url), 'utf8')).replace('__DATI__', JSON.stringify(dati))
  .replace('`campo ≈ ${largo.toFixed(0)} nm`', '`campo ≈ ${(largo/10).toFixed(0)} µm`')
  .replace('__CX__', fuoco[0].toFixed(0)).replace('__CY__', fuoco[1].toFixed(0)).replace('__CZ__', fuoco[2].toFixed(0)));
console.log(res.join(' | '), `| voci ${voci.length / 1}, cella più piena ${piuPiena}`);
if (!process.argv.includes('--niente-immagini')) {
  const require = createRequire(import.meta.url), { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const sole = process.argv.find((x) => x.startsWith('--vista='))?.slice(8);
  for (const [vista, nome] of [['paesaggio', '41_suolo_campione.png'], ['colonie', '42_suolo_colonie.png'], ['radice', '43_suolo_radice.png']]) {
    if (sole && sole !== vista) continue;
    const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
    pg.on('console', (m) => { if (!m.text().includes('GL Driver')) console.log('pagina:', m.text()); });
    await pg.goto('file://' + new URL('./vista_suolo.html', import.meta.url).pathname + '?t=0.3#' + vista, { timeout: 900000 });
    await pg.waitForFunction('window.__pronto === true', null, { timeout: 900000 });
    await pg.screenshot({ path: process.argv.find((x) => x.startsWith('--uscita='))?.slice(9) ?? `research_notes/Vita/immagini/${nome}` }); console.log(nome); await pg.close();
  }
  await b.close();
}
