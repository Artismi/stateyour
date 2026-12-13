// resa_canyon.mjs — dossier 18: rende uno stato di canyon.mjs con i colori delle formazioni (litologie.js) alla quota vera
// del punto colpito (z_roccia = z − sollevamento + scarto). Uso: node strumenti/resa_canyon.mjs t [vista=bordo|mappa|fiume] [W] [H]
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { conGPU } from './gpu_banco.mjs';
import { ROERING } from '../src/dinamica/versanti.js';
import { classifica, TIPI } from '../src/dinamica/suoli.js';
import { dettaglia, potenzaRadiale } from '../src/dinamica/dettaglio.js';
import { LITOLOGIE } from '../src/dinamica/litologie.js';
const t = process.argv[2], vista = process.argv[3] || 'bordo', W = Number(process.argv[4] || 960), Hh = Number(process.argv[5] || 540), pref = process.env.CANYON_OUT || 'canyon';
const V = JSON.parse(readFileSync(new URL(`misure/${pref}_${t}.json`, import.meta.url))), nc = V.nx, dxc = V.dx, r = 4, n = nc * r, dx = dxc / r, lato = n * dx;
// ricampionamento Catmull–Rom limitato tra i 4 valori vicini (dettaglia vuole lati potenza di 2: qui 160)
const cr = (p0, p1, p2, p3, u) => p1 + 0.5 * u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0)));
const qc = (i, j) => Math.max(0, V.b[Math.min(nc - 1, Math.max(0, j)) * nc + Math.min(nc - 1, Math.max(0, i))]), Bd = new Float64Array(n * n);
for (let J = 0; J < n; J++) for (let I = 0; I < n; I++) { const u = (I + 0.5) / r - 0.5, v = (J + 0.5) / r - 0.5, i = Math.floor(u), j = Math.floor(v), fx = u - i, fy = v - j, rr = [];
  for (let b = -1; b <= 2; b++) rr.push(cr(qc(i - 1, j + b), qc(i, j + b), qc(i + 1, j + b), qc(i + 2, j + b), fx));
  const lo = Math.min(qc(i, j), qc(i + 1, j), qc(i, j + 1), qc(i + 1, j + 1)), hi = Math.max(qc(i, j), qc(i + 1, j), qc(i, j + 1), qc(i + 1, j + 1)); Bd[J * n + I] = Math.min(hi, Math.max(lo, cr(rr[0], rr[1], rr[2], rr[3], fy))); }
// lato potenza di 2: dettaglio sotto la griglia con lo spettro misurato (dettaglio.js, β = 4,5 [letto: Perron e altri 2008],
// medie delle celle conservate); DETTAGLIO=0 lo spegne per il confronto
// SOLO dove la roccia non è a blocchi: lo spettro di Perron è misurato su versanti con suolo; sul tavolato di roccia dura il
// rumore isotropo faceva coni (dossier 16 §12, misurato: cima piatta nei dati, punte solo nella resa). Peso bilineare
// dell'indicatore «non a blocchi» delle celle grosse, così il passaggio è continuo.
if ((nc & (nc - 1)) === 0 && process.env.DETTAGLIO !== '0') { const Dt = dettaglia(Float64Array.from(V.b, (v) => Math.max(0, v)), nc, dxc, r, 4.5, 7), S0 = V.strati;
  const mol = (kc) => (V.u && S0.tipo && V.u[kc] >= 0 && S0.tipo[V.u[kc]] === 'blocchi' ? 0 : 1);
  for (let k = 0; k < n * n; k++) { const I = k % n, J = (k - I) / n, u = Math.min(nc - 1.001, Math.max(0, (I + 0.5) / r - 0.5)), v = Math.min(nc - 1.001, Math.max(0, (J + 0.5) / r - 0.5)), i0 = Math.floor(u), j0 = Math.floor(v), fx = u - i0, fy = v - j0;
    const w = (mol(j0 * nc + i0) * (1 - fx) + mol(j0 * nc + i0 + 1) * fx) * (1 - fy) + (mol((j0 + 1) * nc + i0) * (1 - fx) + mol((j0 + 1) * nc + i0 + 1) * fx) * fy; Bd[k] += w * (Dt[k] - Bd[k]); } }
const F = new Float64Array(n * n), gd = new Float32Array(2 * n * n), scost = new Float32Array(n * n);
// i colori si ricalcolano dai minerali (dossier 19) per nome della roccia: gli stati salvati portano i colori di allora
const S = V.strati; if (S.nomi) S.colori = S.nomi.map((nm, q) => LITOLOGIE[nm]?.colore ?? S.colori[q]);
const sol = V.U * V.t; let cum = 0; const pila = [];
for (let q = 0; q < S.spessori.length; q++) { cum += S.spessori[q]; pila.push(cum, ...S.colori[q]); }
for (let k = 0; k < n * n; k++) { const i = k % n, j = (k - i) / n, kc = Math.floor(j / r) * nc + Math.floor(i / r); F[k] = Math.max(0, Bd[k]); gd[2 * k + 1] = V.d[kc]; scost[k] = S.scarto - (i / r < nc - 1 ? sol : 0); }
// suoli (dossier 18 §3): tipo per cella grossa da spessore, deposito, roccia madre, pendenza e clima; copertura 1 − exp(−s/0,25)
let suoli = null; const conta = {};
if (V.s) { suoli = new Float32Array(4 * n * n); const tipoC = [];
  for (let k = 0; k < nc * nc; k++) { const i = k % nc, j = (k - i) / nc, z = (a, b) => V.b[Math.min(nc - 1, Math.max(0, b)) * nc + Math.min(nc - 1, Math.max(0, a))], pend = Math.hypot(z(i + 1, j) - z(i - 1, j), z(i, j + 1) - z(i, j - 1)) / (2 * dxc);
    const t = V.u[k] < 0 ? null : classifica(V.s[k], V.dep[k], S.famiglia[V.u[k]], pend, V.arido); tipoC.push(t); if (t) conta[t] = (conta[t] || 0) + 1; }
  // bilineare tra i centri delle celle grosse (colore pesato con la copertura): la cella più vicina dava una scacchiera da 100 m
  const cw = (kc) => { const t = tipoC[kc], c = t && TIPI[t]; return c ? [c[0], c[1], c[2], 1 - Math.exp(-V.s[kc] / 0.25)] : [0, 0, 0, 0]; }, CW = Array.from({ length: nc * nc }, (_, kc) => cw(kc));
  for (let k = 0; k < n * n; k++) { const i = k % n, j = (k - i) / n, u = Math.min(nc - 1.001, Math.max(0, (i + 0.5) / r - 0.5)), v = Math.min(nc - 1.001, Math.max(0, (j + 0.5) / r - 0.5)), i0 = Math.floor(u), j0 = Math.floor(v), fx = u - i0, fy = v - j0;
    let R = 0, G = 0, B = 0, Wt = 0, wsum = 0;
    for (const [a, b, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) { const c = CW[(j0 + b) * nc + i0 + a]; R += w * c[3] * c[0]; G += w * c[3] * c[1]; B += w * c[3] * c[2]; Wt += w * c[3]; wsum += w; }
    if (Wt > 0) { suoli[4 * k] = R / Wt; suoli[4 * k + 1] = G / Wt; suoli[4 * k + 2] = B / Wt; suoli[4 * k + 3] = Wt / wsum; } }
  console.error('suoli (celle):', JSON.stringify(conta)); }
// ghiaccio (glaciazione: H) e facies (colore della roccia in superficie per cella, bilineare): dossier 18 §5–6
const bil = (A, i, j) => { const u = Math.min(nc - 1.001, Math.max(0, (i + 0.5) / r - 0.5)), v = Math.min(nc - 1.001, Math.max(0, (j + 0.5) / r - 0.5)), i0 = Math.floor(u), j0 = Math.floor(v), fx = u - i0, fy = v - j0; return (A(j0 * nc + i0) * (1 - fx) + A(j0 * nc + i0 + 1) * fx) * (1 - fy) + (A((j0 + 1) * nc + i0) * (1 - fx) + A((j0 + 1) * nc + i0 + 1) * fx) * fy; };
if (V.H) for (let k = 0; k < n * n; k++) { const i = k % n, j = (k - i) / n, hh = bil((q) => V.H[q], i, j); gd[2 * k] = hh > 0.5 ? hh : 0; F[k] += gd[2 * k]; }
// banchi (dossier 18): sulle pareti la tinta di ogni banco ±10 % (resa.js, codifica di gradini.js: gd.x = −(1 + φ + 100·tb)),
// tb dallo spessore del banco dell'unità in superficie (litologie.js), φ fase alla quota vera della roccia (z + scost)
if (V.u && S.banco && process.env.BANCHI !== '0') for (let k = 0; k < n * n; k++) { if (gd[2 * k] > 0) continue; const i = k % n, j = (k - i) / n, u = V.u[Math.floor(j / r) * nc + Math.floor(i / r)], tb = u < 0 ? 0 : S.banco[u];
  if (tb > 0) { const fase = ((scost[k] % tb) + tb) % tb; gd[2 * k] = -(1 + fase + 100 * tb); } }
let rocce = null;
if (V.faciesUsata && V.u) { rocce = new Float32Array(4 * n * n); for (let k = 0; k < n * n; k++) { const i = k % n, j = (k - i) / n; for (let c = 0; c < 3; c++) rocce[4 * k + c] = bil((q) => (V.u[q] < 0 ? 0 : S.colori[V.u[q]][c]), i, j); rocce[4 * k + 3] = 1; } }
// microrilievo (dossier 16 §9): ampiezza dell'ultima ottava risolta dal campo fine (lunghezze d'onda 2dx–4dx), misurata
// su un riquadro potenza di 2; nello shader lo spettro continua sotto la cella con β roccia 3,5 [a memoria, DEBOLE] e β
// suolo 4,5 [letto, Perron 2008]. Blocchi delle rocce senza banchi: lato 2 m (spaziatura tipica dei giunti 1–3 m [a memoria, DEBOLE]).
// dMax: spostamento massimo (0,3 del blocco più grande + 3σ della rugosità). MICRO=0 lo spegne.
let micro = null;
if (process.env.MICRO !== '0') { let m = 1; while (m * 2 <= n) m *= 2; const Zc = new Float64Array(m * m); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) Zc[j * m + i] = F[j * n + i];
  const kN = Math.PI / dx, o = potenzaRadiale(Zc, m, dx, kN / 2, kN); const A = Math.sqrt(o.P * o.n), sOmog = 2, tbM = Math.max(sOmog, ...(S.banco || [0])); micro = { A, betaR: 3.5, betaS: 4.5, dir: S.direzione ?? 0.35, dMax: 0.3 * tbM + 3 * A, sOmog }; console.error(`microrilievo: ottava 2dx–4dx σ = ${micro.A.toFixed(2)} m`); }
let kz = 0; for (let k = 0; k < n * n; k++) if (F[k] > F[kz]) kz = k; const zmax = F[kz];
// il fiume a metà dominio: la quota minima sulla colonna centrale
const ic = Math.floor(n / 2); let jr = 0; jr = 8; for (let j = 8; j < n - 8; j++) if (F[j * n + ic] < F[jr * n + ic]) jr = j; // lontano dal bordo
const yr = (jr + 0.5) * dx, zr = F[jr * n + ic], q = (x, y) => F[Math.min(n - 1, Math.max(0, Math.floor(y / dx))) * n + Math.min(n - 1, Math.max(0, Math.floor(x / dx)))];
const viste = {
  mappa: () => ({ occhio: [-lato * 0.15, -lato * 0.2, zmax + 6000], guarda: [lato * 0.55, lato * 0.55, 0], fov: 0.75 }),
  bordo: () => { const sg = yr < lato / 2 ? 1 : -1, x = lato * 0.35, y = yr + sg * 4500; return { occhio: [x, y, Math.max(q(x, y) + 80, zmax * 0.95)], guarda: [x + 3000, yr - sg * 1500, zr + 200], fov: 0.95 }; },
  // parete: la cella fine più ripida con banchi (roccia a blocchi) lontano dal bordo; con spazio aperto davanti (terreno 150 m più basso a 600 m); camera lì, all'altezza della cella
  parete: () => { let best = -1, bs = 0; for (let j = n / 8; j < (7 * n) / 8; j++) for (let i = n / 8; i < (7 * n) / 8; i++) { const k = j * n + i; if (!(gd[2 * k] < -0.5)) continue; const sx = (F[k + 1] - F[k - 1]) / (2 * dx), sy = (F[k + n] - F[k - n]) / (2 * dx), sm = Math.hypot(sx, sy); if (sm <= bs) continue;
      const cx = (i + 0.5) * dx - (sx / sm) * 600, cy = (j + 0.5) * dx - (sy / sm) * 600; if (cx < 0 || cy < 0 || cx > lato || cy > lato || q(cx, cy) > F[k] - 150) continue; bs = sm; best = k; }
    const i = best % n, j = (best - i) / n, sx = F[best + 1] - F[best - 1], sy = F[best + n] - F[best - n], l = Math.hypot(sx, sy), ux = -sx / l, uy = -sy / l, x = (i + 0.5) * dx + ux * 600, y = (j + 0.5) * dx + uy * 600, zc = F[best];
    return { occhio: [x, y, Math.max(q(x, y) + 30, zc)], guarda: [(i + 0.5) * dx, (j + 0.5) * dx, zc], fov: 0.9 }; },
  // piattaforma: baricentro delle celle di roccia a blocchi in superficie (facies), camera a 2,5 km verso sud-ovest, 250 m
  // sopra il terreno, che guarda la parete a metà altezza
  piattaforma: () => { let sx = 0, sy = 0, c = 0, zt = 0; for (let k = 0; k < n * n; k++) if (gd[2 * k] < -0.5) { sx += k % n; sy += Math.floor(k / n); c++; zt = Math.max(zt, F[k]); }
    const cx = (sx / c + 0.5) * dx, cy = (sy / c + 0.5) * dx, x = cx - 1800, y = cy - 1800, zg = q(x, y);
    return { occhio: [x, y, zg + 250], guarda: [cx, cy, 0.5 * (zt + zg)], fov: 0.8 }; },
  fiume: () => { const x = lato * 0.3, y = yr; return { occhio: [x, y, zr + 120], guarda: [x + 3000, y, zr + 250], fov: 1.0 }; },
};
const cam = viste[vista]();
const ax = cam.guarda[0] - cam.occhio[0], ay = cam.guarda[1] - cam.occhio[1], al = Math.hypot(ax, ay), ca = Math.cos(0.7), sa = Math.sin(0.7), sx0 = -ax / al, sy0 = -ay / al, sole = [sx0 * ca - sy0 * sa, sx0 * sa + sy0 * ca, Math.tan(0.5)];
console.error(`zmax ${zmax.toFixed(0)} fiume ${zr.toFixed(0)} m a y ${yr.toFixed(0)}`);
const px = await conGPU(async (a) => { const { rendi } = await import('/src/dinamica/resa.js'); return Array.from(await rendi(window.gpu, a)); }, {
  Z: Array.from(F, (v) => Math.round(v * 100) / 100), n, lato, ...cam, sole, W, H: Hh, esposizione: Number(process.env.ESPOSIZIONE || 0.2), sc: ROERING.Sc,
  roccia: [0.214, 0.191, 0.158], scalaMat: dxc, gd: Array.from(gd, (v) => Math.round(v * 1000) / 1000), hstella: 0.066,
  pila, periodo: cum, scost: Array.from(scost), suolo: 0.85, ...(suoli ? { suoli: Array.from(suoli, (v) => Math.round(v * 1000) / 1000) } : {}), ...(rocce ? { rocce: Array.from(rocce, (v) => Math.round(v * 1000) / 1000) } : {}), ela: V.ELA ?? 1e9, ...(micro ? { micro } : {}),
});
const crc = (bb) => { let c, tt = []; for (let p = 0; p < 256; p++) { c = p; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; tt[p] = c >>> 0; } c = 0xffffffff; for (const x of bb) c = tt[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const blocco = (tipo, dati) => { const l = Buffer.alloc(4); l.writeUInt32BE(dati.length); const td = Buffer.concat([Buffer.from(tipo), dati]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(Hh, 4); ih[8] = 8; ih[9] = 6;
const raw = Buffer.alloc((W * 4 + 1) * Hh); for (let y = 0; y < Hh; y++) for (let i = 0; i < W * 4; i++) raw[y * (W * 4 + 1) + 1 + i] = px[y * W * 4 + i];
const out = new URL(`misure/${pref}_${t}_${vista}.png`, import.meta.url);
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), blocco('IHDR', ih), blocco('IDAT', deflateSync(raw)), blocco('IEND', Buffer.alloc(0))]));
console.error('scritto ' + out.pathname);
