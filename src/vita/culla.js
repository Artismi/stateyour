// culla.js — DAGLI UNICELLULARI AGLI ANIMALI, INSIEME ALL'AMBIENTE. Dossier: research_notes/Vita/22_culla.md.
//
// Regola dell'utente (10 dicembre 2026): niente pezzi messi assieme; tutto nasce dalla natura, da cellule singole, insieme all'ambiente.
// Qui NON esistono organi, tessuti, corpi, specie, né una funzione di merito. Esistono:
//  1. L'ACQUA: una griglia con carbonio inorganico I, organico F, scarti di fermentazione L, ossigeno O, detrito D, enzimi Z, ferro ridotto Fe; luce dall'alto.
//  2. LA CELLULA: carbonio strutturale B, riserva E, una polarità, un segnale elettrico, due morfogeni, i legami con le vicine.
//  3. IL GENOMA: una rete che legge lo stato della cellula e dell'acqua e decide quanto di ogni proteina produrre. Le proteine hanno un effetto fisico, non uno scopo.
// Una cellula che trova energia cresce e si divide; una che non ne trova si scioglie. Un «corpo» è solo ciò che resta attaccato.
// CONSERVATO: il carbonio (I + F + L + D + Z + cellule). L'ossigeno nasce solo dalla fotosintesi e lo consumano ferro e respirazione.
// LIMITI DICHIARATI: unità di cellula (lunghezza 1 = raggio della fondatrice ≈ 5 µm, carbonio 1 = il suo); i tempi di moto e di crescita sono avvicinati, altrimenti una
// generazione costerebbe milioni di passi; i coefficienti sono scelte del modello salvo dove c'è una fonte; i numeri casuali vengono da un generatore avviato da serie(indirizzo).
import { serie } from '../camera/eredita.js';

// PROTEINE: ciascuna è una quota del proteoma (la somma è fissa: fare più di una è fare meno delle altre; Scott et al. 2010 [R])
export const PROT = ['trasportatori', 'fotosistemi', 'mitocondri', 'ribosomi', 'adesina', 'ciglia', 'fagocitosi', 'enzimi', 'matrice', 'opsina', 'pigmento', 'chemorecettori', 'giunzioni', 'canali', 'actomiosina'];
export const K = PROT.length, [TRA, FOT, MIT, RIB, ADE, CIG, FAG, ENZ, MAT, OPS, PIG, CHE, GIU, CAN, ACT] = PROT.map((_, i) => i);
// DECISIONI della cellula (non costano proteoma): taglia alla divisione, asse di divisione, asimmetria, morte programmata, morfogeni a e b
export const DIV = K, ASS = K + 1, ASI = K + 2, MOR = K + 3, MA = K + 4, MB = K + 5, REG = K + 6, NREG = 4, N = REG + NREG;
// INGRESSI della rete: tutto lo stato + luce sentita, cibo, variazione del cibo, riserva, ossigeno, vicine, segnale, morfogeni a e b, 1
export const NIN = N + 10, NV = 14, NGEN = N * NIN + NV; // NV: pesi veloci (segnale elettrico, battito, virata)
const NL = 12; // legami al più: 12 sfere uguali ne toccano una

export const LEGGE = Object.freeze({
  W: 48, H: 32, h: 2, // scatola (periodica in x, y) e maglia
  luce: 1, kAcqua: 0.012, kFoto: 0.09, kPig: 0.35, // luce in alto, attenuazione dell'acqua, assorbimento di fotosistemi e pigmento per unità di carbonio
  foto: 0.075, trasporto: 0.11, respira: 0.06, fermenta: 0.05, cresce: 0.03, // velocità massime per unità di carbonio (o di superficie) e proteoma, per passo
  resaFerm: 1 / 15, // ATP per carbonio: 2 contro 30 per glucosio
  mant: 5e-4, sintesi: 0.35, costoCiglia: 1.5e-3, costoAct: 1e-3, costoCan: 5e-4, // ATP per passo; sintesi: ATP per carbonio costruito
  KF: 0.02, KI: 0.02, KO: 0.01, KD: 0.05,
  DF: 0.3, DO: 0.6, DZ: 0.12, cadeD: 0.05, marcisce: 2e-4, decadeZ: 0.01, sfogo: 5e-4, ossidaL: 5e-4, // diffusioni, caduta del detrito, decadimenti, sorgente sul fondo (I → F: regge circa 800 fermentanti; 2,5e-5 ne reggeva 39 e la selezione non agiva), scarti che tornano I senza vita (l'idrogeno sfugge: elettroni non contati)
  taglio: 0.25, enz: 0.03, // lisi per enzima, secrezione
  spinta: 0.5, cadeB: 4e-3, caso: 0.05, molla: 0.35, rottura: 1.55,
  muta: 0.3, passoGeni: 0.5, // alta: comprime il tempo dell'evoluzione (in natura ~0,003 per genoma e divisione, Drake 1991 [R])
  danno: 5e-4, // morte per virus e danni, per passo: senza, le affamate non morivano mai e il ricambio si fermava
});

export function culla(indirizzo, o = {}) {
  const P = { ...LEGGE, ...o }, { W, H, h } = P, nx = W / h, nz = H / h, NG = nx * nx * nz, MAX = o.max ?? 9000, senza = o.senza ?? []; // senza: proteine impossibili in questo mondo (controprove)
  // generatore veloce (sfc32) avviato dall'indirizzo
  const u0 = serie(indirizzo, 'vita/culla/seme'); let a0 = (u0(0) * 2 ** 32) >>> 0, b0 = (u0(1) * 2 ** 32) >>> 0, c0 = (u0(2) * 2 ** 32) >>> 0, d0 = 1;
  const rnd = () => { const t = (((a0 + b0) | 0) + d0) | 0; d0 = (d0 + 1) | 0; a0 = b0 ^ (b0 >>> 9); b0 = (c0 + (c0 << 3)) | 0; c0 = (c0 << 21) | (c0 >>> 11); c0 = (c0 + t) | 0; return (t >>> 0) / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const f32 = (n) => new Float32Array(n), f64 = (n) => new Float64Array(n);
  const Q = { I: f64(NG), F: f64(NG), L: f64(NG), O: f64(NG), D: f64(NG), Z: f64(NG) }, luce = f32(NG), om = f32(NG), tmp = f64(NG);
  const C = { n: 0, x: f32(MAX), y: f32(MAX), z: f32(MAX), B: f64(MAX), E: f64(MAX), r: f32(MAX), px: f32(MAX), py: f32(MAX), pz: f32(MAX), s: f32(MAX), rec: f32(MAX), ma: f32(MAX), mb: f32(MAX), cibo: f32(MAX), dc: f32(MAX), lv: f32(MAX), toc: f32(MAX), eta: f32(MAX), g: f32(MAX * N), f: f32(MAX * K), nl: new Uint8Array(MAX), leg: new Int32Array(MAX * NL), gen: new Array(MAX), id: new Float64Array(MAX), viva: new Uint8Array(MAX) };
  const S = { t: 0, Fe: 0, passo: 0, nati: 0, morti: { danno: 0, fame: 0, mangiate: 0, sciolte: 0, programma: 0 }, genomi: 0, fotoTot: 0, respTot: 0 };
  const V3 = h ** 3, cella = (x, y, z) => { const i = ((x / h) | 0) % nx, j = ((y / h) | 0) % nx, k = Math.min(nz - 1, Math.max(0, (z / h) | 0)); return (k * nx + j) * nx + i; };
  const C0 = (o.carbonio ?? 0.16) * W * W * H; Q.I.fill((0.75 * C0) / (NG * V3)); Q.F.fill((0.25 * C0) / (NG * V3)); S.Fe = (o.ferro ?? 0.12) * C0;

  // ---- la fondatrice: trasportatori e ribosomi, fermenta ciò che trova. Tutto il resto quasi spento, ma presente: la selezione può accenderlo
  const fondatore = () => { const w = f32(NGEN); for (let i = 0; i < NGEN; i++) w[i] = 0.05 * gauss(); const b = (i, v) => { w[i * NIN + NIN - 1] = v; }; for (let i = 0; i < K; i++) b(i, -5); b(TRA, 1.5); b(RIB, 1); b(MIT, -3); b(FOT, -4); b(DIV, 0); b(ASS, 0); b(ASI, -4); b(MOR, -6); b(MA, -4); b(MB, -4); return { w, id: ++S.genomi, padre: 0, nato: 0 }; };
  function muta(G) { const w = G.w.slice(), q = 1 + Math.floor(-Math.log(1 - rnd()) * 3);
    if (rnd() < 0.1) { const a = (rnd() * N) | 0, b = (rnd() * N) | 0, m = rnd(); for (let j = 0; j < NIN - 1; j++) w[b * NIN + j] += m * (w[a * NIN + j] - w[b * NIN + j]); } // un gene copia in parte la regolazione di un altro
    for (let i = 0; i < q; i++) { const k = rnd() < 0.25 ? ((rnd() * N) | 0) * NIN + NIN - 1 : (rnd() * NGEN) | 0; w[k] += P.passoGeni * gauss() * (rnd() < 0.1 ? 4 : 1); } return { w, id: ++S.genomi, padre: G.id, nato: S.t }; }
  function nasce(G, x, y, z, B, E) { const i = C.n++; C.x[i] = x; C.y[i] = y; C.z[i] = z; C.B[i] = B; C.E[i] = E; C.gen[i] = G; C.id[i] = ++S.nati; C.viva[i] = 1; C.nl[i] = 0; C.r[i] = Math.cbrt(B); C.s[i] = C.rec[i] = C.ma[i] = C.mb[i] = C.eta[i] = C.toc[i] = 0; C.cibo[i] = Q.F[cella(x, y, z)]; C.dc[i] = 0; C.lv[i] = 0;
    const a = 2 * Math.PI * rnd(), c = 2 * rnd() - 1, q = Math.sqrt(1 - c * c); C.px[i] = q * Math.cos(a); C.py[i] = q * Math.sin(a); C.pz[i] = c; return i; }
  const sig = (x) => 1 / (1 + Math.exp(-x));
  function geni(i, tutto = false) { // la rete: un aggiornamento (o l'equilibrio alla nascita della fondatrice)
    const w = C.gen[i].w, o = i * N, x = ingr; for (let k = 0; k < N; k++) x[k] = C.g[o + k]; const c = cella(C.x[i], C.y[i], C.z[i]);
    x[N] = 4 * C.f[i * K + OPS] * K * 0.3 * C.lv[i]; x[N + 1] = (C.cibo[i] / (C.cibo[i] + P.KF)) * Math.min(1, 10 * C.f[i * K + CHE]); x[N + 2] = C.dc[i]; x[N + 3] = C.E[i] / C.B[i]; x[N + 4] = Q.O[c] / (Q.O[c] + P.KO); x[N + 5] = C.nl[i] / 6; x[N + 6] = C.s[i]; x[N + 7] = C.ma[i]; x[N + 8] = C.mb[i]; x[N + 9] = 1;
    const a = tutto ? 1 : 0.25; let tot = 0; for (let k = 0; k < N; k++) { let t = 0; const r = k * NIN; for (let j = 0; j < NIN; j++) t += w[r + j] * x[j]; C.g[o + k] += a * (sig(t) - C.g[o + k]); }
    for (const k of senza) C.g[o + k] = 0; for (let k = 0; k < K; k++) tot += C.g[o + k]; tot += 0.6; for (let k = 0; k < K; k++) C.f[i * K + k] = C.g[o + k] / tot; } // 0,6: proteine di servizio
  const ingr = f32(NIN);
  const G0 = fondatore(); for (let i = 0; i < (o.fondatrici ?? 60); i++) { const c = (i * 7919) % NG, z = ((c / nx / nx) | 0) * h + 1, y = (((c / nx) | 0) % nx) * h + 1, x = (c % nx) * h + 1, d = 1.3 / NG / V3; for (let q = 0; q < NG; q++) Q.F[q] -= d; const k = nasce(i % 4 ? G0 : muta(G0), x, y, z, 1, 0.3); for (let q = 0; q < 4; q++) geni(k, true); }

  function diffonde(A, D) { const a = (D * 1) / (h * h), s = nx * nx; for (let k = 0; k < nz; k++) { const ku = k ? -s : 0, kd = k < nz - 1 ? s : 0; for (let j = 0; j < nx; j++) { const jm = j ? -nx : s - nx, jp = j < nx - 1 ? nx : nx - s, b = (k * nx + j) * nx; for (let i = 0; i < nx; i++) { const c = b + i, v = A[c]; tmp[c] = v + a * (A[c + (i ? -1 : nx - 1)] + A[c + (i < nx - 1 ? 1 : 1 - nx)] + A[c + jm] + A[c + jp] + A[c + ku] + A[c + kd] - 6 * v); } } } A.set(tmp); }
  // ---- griglia delle vicine
  const R = Math.ceil(W / 2.5), hc = W / R, Rz = Math.ceil(H / hc) + 1, testa = new Int32Array(R * R * Rz), succ = new Int32Array(MAX), fx = f32(MAX), fy = f32(MAX), fz = f32(MAX), dx0 = (d) => (d > W / 2 ? d - W : d < -W / 2 ? d + W : d);
  const legati = (i, j) => { for (let k = 0, b = i * NL; k < C.nl[i]; k++) if (C.leg[b + k] === j) return true; return false; };
  const lega = (i, j) => { if (C.nl[i] < NL && C.nl[j] < NL) { C.leg[i * NL + C.nl[i]++] = j; C.leg[j * NL + C.nl[j]++] = i; } };
  const toglie = (i, j) => { const b = i * NL; for (let k = 0; k < C.nl[i]; k++) if (C.leg[b + k] === j) { C.leg[b + k] = C.leg[b + --C.nl[i]]; return; } };
  const slega = (i, j) => { toglie(i, j); toglie(j, i); };
  function muore(i, come) { if (!C.viva[i]) return; C.viva[i] = 0; S.morti[come]++; while (C.nl[i]) slega(i, C.leg[i * NL]); const c = cella(C.x[i], C.y[i], C.z[i]); Q.D[c] += C.B[i] / V3; Q.F[c] += C.E[i] / V3; C.B[i] = C.E[i] = 0; }
  const mangiabile = (i, j) => C.B[j] * (1 + 6 * C.f[j * K + MAT]) * (1 + 1.5 * C.nl[j] * Math.min(1, 8 * C.f[j * K + ADE])) < 0.6 * C.B[i]; // fagocitosi: la preda deve starci; attaccata alle altre va strappata

  function contatti() { testa.fill(-1); const n = C.n; fx.fill(0, 0, n); fy.fill(0, 0, n); fz.fill(0, 0, n); C.toc.fill(0, 0, n);
    for (let i = 0; i < n; i++) { const c = ((Math.min(Rz - 1, (C.z[i] / hc) | 0) * R + Math.min(R - 1, (C.y[i] / hc) | 0)) * R + Math.min(R - 1, (C.x[i] / hc) | 0)) | 0; succ[i] = testa[c]; testa[c] = i; }
    for (let k = 0; k < Rz; k++) for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { const c = (k * R + j) * R + i; if (testa[c] < 0) continue;
      for (let q = 0; q < 14; q++) { let i2 = i, j2 = j, k2 = k; if (q) { const v = q + 13; i2 += (v % 3) - 1; j2 += (((v / 3) | 0) % 3) - 1; k2 += ((v / 9) | 0) - 1; if (k2 >= Rz) continue; i2 = (i2 + R) % R; j2 = (j2 + R) % R; } const d = (k2 * R + j2) * R + i2;
        for (let a = testa[c]; a >= 0; a = succ[a]) for (let b = q ? testa[d] : succ[a]; b >= 0; b = succ[b]) coppia(a, b); } } }
  function coppia(a, b) { const x = dx0(C.x[b] - C.x[a]), y = dx0(C.y[b] - C.y[a]), z = C.z[b] - C.z[a], s = C.r[a] + C.r[b], d2 = x * x + y * y + z * z; if (d2 >= s * s * 1.1 || d2 < 1e-9) return; const d = Math.sqrt(d2);
    if (legati(a, b)) return; C.toc[a]++; C.toc[b]++; if (d < s) { const k = (P.molla * (s - d)) / d; fx[a] -= k * x; fy[a] -= k * y; fz[a] -= k * z; fx[b] += k * x; fy[b] += k * y; fz[b] += k * z; }
    // adesione: due superfici con la stessa adesina si prendono (stesso ceppo recente: l'adesina riconosce sé stessa)
    const fa = C.f[a * K + ADE], fb = C.f[b * K + ADE]; if (fa > 0.02 && fb > 0.02 && Math.abs(C.gen[a].w[ADE * NIN] - C.gen[b].w[ADE * NIN]) < 0.02 && rnd() < 4 * Math.min(fa, fb)) { lega(a, b); return; }
    const pa = C.f[a * K + FAG], pb = C.f[b * K + FAG]; if (pa > 0.01 && rnd() < 2 * pa && mangiabile(a, b)) mangia(a, b); else if (pb > 0.01 && rnd() < 2 * pb && mangiabile(b, a)) mangia(b, a); }
  function mangia(i, j) { if (!C.viva[i] || !C.viva[j]) return; const c = C.B[j] + C.E[j], posto = Math.max(0, 3 * C.B[i] - C.E[i]), e = Math.min(c, posto); C.E[i] += e; Q.D[cella(C.x[i], C.y[i], C.z[i])] += (c - e) / V3; C.B[j] = C.E[j] = 0; while (C.nl[j]) slega(j, C.leg[j * NL]); C.viva[j] = 0; S.morti.mangiate++; }

  function ombra() { // luce per colonne: acqua, fotosistemi e pigmento di tutte le cellule
    om.fill(0); for (let i = 0; i < C.n; i++) om[cella(C.x[i], C.y[i], C.z[i])] += C.B[i] * (P.kFoto * 4 * C.f[i * K + FOT] + P.kPig * 4 * C.f[i * K + PIG] + 0.01); const s = nx * nx; for (let c = 0; c < s; c++) { let l = P.luce; for (let k = nz - 1; k >= 0; k--) { const q = k * s + c, a = P.kAcqua * h + om[q] / (h * h); luce[q] = l * Math.exp(-a / 2); l *= Math.exp(-a); } } }

  function passo() {
    S.t++; const n = C.n, s = nx * nx, t = S.t;
    if (t % 4 === 1) ombra();
    // acqua
    diffonde(Q.I, P.DF); diffonde(Q.F, P.DF); diffonde(Q.L, P.DF); diffonde(Q.O, P.DO); if (t % 2) diffonde(Q.Z, 2 * P.DZ);
    for (let c = 0; c < NG; c++) { let d = Q.D[c]; if (d > 0) { const m = d * P.marcisce + Math.min(0.2 * d, (P.taglio * Q.Z[c] * d) / (d + P.KD)); d -= m; Q.F[c] += m; Q.D[c] = d; } const z = Q.Z[c] * P.decadeZ; Q.Z[c] -= z; Q.F[c] += z; const l = Q.L[c] * P.ossidaL; Q.L[c] -= l; Q.I[c] += l; }
    for (let k = 1; k < nz; k++) for (let c = k * s; c < (k + 1) * s; c++) { const m = Q.D[c] * P.cadeD; Q.D[c] -= m; Q.D[c - s] += m; }
    for (let c = 0; c < s; c++) { const m = Math.min(Q.I[c], (P.sfogo * C0) / s / V3); Q.I[c] -= m; Q.F[c] += m; if (S.Fe > 0) { const q = Math.min(0.2 * Q.O[c], S.Fe / V3 / s); Q.O[c] -= q; S.Fe -= q * V3; } } // sorgente sul fondo; il ferro ridotto si ossida finché ce n'è
    contatti();
    // legami: molla, strappo, scambio di riserva, morfogeni, segnale, polarità
    for (let i = 0; i < n; i++) { if (!C.viva[i]) continue; const A = C.f[i * K + ADE]; let sx = 0, sy = 0, sz = 0, se = 0; for (let q = C.nl[i] - 1; q >= 0; q--) { const j = C.leg[i * NL + q]; sx += C.px[j]; sy += C.py[j]; sz += C.pz[j]; se += C.s[j] * Math.min(1, 10 * Math.min(C.f[j * K + CAN], C.f[i * K + CAN])); if (j < i) continue;
        const x = dx0(C.x[j] - C.x[i]), y = dx0(C.y[j] - C.y[i]), z = C.z[j] - C.z[i], d = Math.sqrt(x * x + y * y + z * z) || 1e-6, forza = Math.min(A, C.f[j * K + ADE]), m = 0.5 * (C.f[i * K + MAT] + C.f[j * K + MAT]), contr = 0.6 * Math.min(1, 4 * (C.f[i * K + ACT] * C.s[i] + C.f[j * K + ACT] * C.s[j])), l0 = (C.r[i] + C.r[j]) * 0.92 * (1 - contr);
        if (forza < 0.008 || d > (C.r[i] + C.r[j]) * (1 + (P.rottura - 1) * Math.min(1.5, 12 * forza + 4 * m))) { slega(i, j); continue; }
        const k = (P.molla * (1 + 3 * m) * (d - l0)) / d; fx[i] += k * x; fy[i] += k * y; fz[i] += k * z; fx[j] -= k * x; fy[j] -= k * y; fz[j] -= k * z;
        const G = Math.min(1, 8 * Math.min(C.f[i * K + GIU], C.f[j * K + GIU])); if (G > 0.02) { const e = 0.12 * G * (C.E[i] / C.B[i] - C.E[j] / C.B[j]) * Math.min(C.B[i], C.B[j]); C.E[i] -= e; C.E[j] += e; }
        const a = 0.08 * (C.ma[i] - C.ma[j]); C.ma[i] -= a; C.ma[j] += a; const b = 0.08 * (C.mb[i] - C.mb[j]); C.mb[i] -= b; C.mb[j] += b; }
      // segnale veloce: luce, cibo, tocco, vicine, memoria; recupero lento
      const w = C.gen[i].w, v = N * NIN, o = i * K, lu = Math.min(1, 10 * C.f[o + OPS]) * C.lv[i], x = w[v] - 2 + 3 * w[v + 1] * lu + 3 * w[v + 2] * C.dc[i] + w[v + 3] * Math.min(1, C.toc[i]) + (4 + w[v + 4]) * se + 2 * w[v + 5] * C.s[i] - 4 * C.rec[i]; C.s[i] += 0.5 * (sig(x) - C.s[i]); C.rec[i] += (0.05 + 0.05 * Math.abs(w[v + 6])) * (C.s[i] - C.rec[i]);
      const gi = Math.max(0, Math.min(1, sig(w[v + 7] - 2 + 3 * w[v + 8] * C.dc[i] + 3 * w[v + 9] * lu + 2 * w[v + 10] * C.s[i]))) * 0.5; let X = C.px[i], Y = C.py[i], Zp = C.pz[i]; if (C.nl[i]) { const a = 0.1; X += a * sx; Y += a * sy; Zp += a * sz; } X += gi * gauss(); Y += gi * gauss(); Zp += gi * gauss(); const l = Math.sqrt(X * X + Y * Y + Zp * Zp) || 1; C.px[i] = X / l; C.py[i] = Y / l; C.pz[i] = Zp / l; }
    // ogni cellula: moto, scambi, bilancio
    for (let i = 0; i < n; i++) { if (!C.viva[i]) continue; const o = i * K, f = C.f, B = C.B[i], c = cella(C.x[i], C.y[i], C.z[i]), esp = Math.max(0.05, 1 - C.nl[i] / 10), sup = B ** (2 / 3) * esp; C.eta[i]++;
      const w = C.gen[i].w, v = N * NIN, batte = sig(w[v + 11] + 1 + 2 * w[v + 12] * C.s[i] + 2 * w[v + 13] * C.dc[i]) * Math.min(1, 5 * f[o + CIG]), att = C.r[i] * (0.15 + 0.85 * esp), sp = P.spinta * batte * esp * C.r[i];
      let vx = (fx[i] + sp * C.px[i]) / att + P.caso * gauss(), vy = (fy[i] + sp * C.py[i]) / att + P.caso * gauss(), vz = (fz[i] + sp * C.pz[i]) / att + P.caso * gauss() - P.cadeB * B * (1 + 8 * f[o + MAT]) / att; const q = Math.sqrt(vx * vx + vy * vy + vz * vz); if (q > 0.8) { vx *= 0.8 / q; vy *= 0.8 / q; vz *= 0.8 / q; }
      C.x[i] = (C.x[i] + vx + W) % W; C.y[i] = (C.y[i] + vy + W) % W; C.z[i] = Math.max(C.r[i] * 0.8, Math.min(H - 0.01, C.z[i] + vz));
      // luce che arriva alla cellula: quella della sua maglia, meno l'ombra del pigmento delle vicine che le stanno sopra
      let lv = luce[c]; for (let q = 0; q < C.nl[i]; q++) { const j = C.leg[i * NL + q]; if (C.z[j] > C.z[i] + 0.5 * C.r[i]) lv *= 1 - Math.min(0.8, 5 * f[j * K + PIG]); } C.lv[i] = lv;
      const F = Q.F[c]; C.dc[i] += 0.3 * (Math.max(-1, Math.min(1, ((F - C.cibo[i]) / (F + C.cibo[i] + 1e-6)) * 20)) * Math.min(1, 10 * f[o + CHE]) - C.dc[i]); C.cibo[i] += 0.2 * (F - C.cibo[i]);
      // entra: organico, luce; la capienza della riserva è 3 volte il corpo
      const pieno = Math.max(0, 1 - C.E[i] / (3 * B)), ass = Math.min(0.15 * F * V3, P.trasporto * 4 * f[o + TRA] * sup * (F / (F + P.KF)) * pieno * 0.25); Q.F[c] -= ass / V3; let E = C.E[i] + ass;
      const I = Q.I[c], fo = Math.min(0.1 * I * V3, P.foto * f[o + FOT] * B * lv * (I / (I + P.KI)) * pieno); Q.I[c] -= fo / V3; Q.O[c] += fo / V3; E += fo; S.fotoTot += fo;
      if (f[o + FAG] > 0.01 && Q.D[c] > 0) { const m = Math.min(0.1 * Q.D[c] * V3, 0.05 * f[o + FAG] * sup * pieno); Q.D[c] -= m / V3; E += m; } // inghiotte anche detrito
      // esce: enzimi
      const ez = Math.min(0.05 * E, P.enz * f[o + ENZ] * B * 0.2); if (ez > 0) { E -= ez; Q.Z[c] += ez / V3; }
      // crescita e ATP
      const cre = Math.min(0.5 * E, P.cresce * 4 * f[o + RIB] * B * (E / (E + 0.2 * B)) * 0.5); let atp = P.mant * B + P.sintesi * cre * 0.2 + P.costoCiglia * batte * B + P.costoAct * f[o + ACT] * C.s[i] * 4 * B + P.costoCan * f[o + CAN] * 4 * B;
      const ox = Q.O[c], cap = Math.min(0.15 * ox * V3, P.respira * f[o + MIT] * B * (ox / (ox + P.KO)), atp); if (cap > 0) { const la = Math.min(cap, 0.15 * Q.L[c] * V3, P.trasporto * f[o + TRA] * sup); Q.L[c] -= la / V3; const de = Math.min(E, cap - la); E -= de; Q.O[c] -= (la + de) / V3; Q.I[c] += (la + de) / V3; atp -= la + de; S.respTot += la + de; }
      if (atp > 1e-12) { const fe = Math.min(E, atp / P.resaFerm, P.fermenta * B); E -= fe; Q.L[c] += (fe * (1 - P.resaFerm)) / V3; Q.I[c] += (fe * P.resaFerm) / V3; atp -= fe * P.resaFerm; }
      const cr = atp > 1e-9 ? 0 : Math.min(cre, E); E -= cr; let Bn = B + cr; if (atp > 1e-9) { const d = Math.min(0.02 * B, 4 * atp); Bn -= d; Q.F[c] += d / V3; } // senza energia la cellula si consuma
      const zz = Q.Z[c]; if (zz > 1e-5) { const d = Math.min(0.1 * Bn, (P.taglio * zz * sup) / (1 + 25 * f[o + MAT])); Bn -= d; Q.F[c] += d / V3; }
      C.E[i] = E; C.B[i] = Bn; C.r[i] = Math.cbrt(Bn); C.ma[i] += 0.1 * C.g[i * N + MA] - 0.03 * C.ma[i]; C.mb[i] += 0.1 * C.g[i * N + MB] - 0.03 * C.mb[i];
      if (Bn < 0.35) { muore(i, zz > 1e-3 ? 'sciolte' : 'fame'); continue; } if (rnd() < P.danno) { muore(i, 'danno'); continue; } if (C.g[i * N + MOR] > 0.8) { muore(i, 'programma'); continue; }
      if ((t + i) % 8 === 0) geni(i);
      if (Bn > Math.min(7, 0.75 / Math.max(0.05, C.g[i * N + DIV])) && Bn > 0.9 && C.n < MAX) divide(i); }
    compatta();
  }
  function divide(i) { // lungo la polarità (catene), di traverso (lamine) o a caso: lo decide ASS. ASI: la figlia riceve regolatori diversi (divisione asimmetrica)
    const a = C.g[i * N + ASS]; let x = gauss(), y = gauss(), z = gauss(); const p = x * C.px[i] + y * C.py[i] + z * C.pz[i], k = 4 * (a - 0.5); if (k > 0) { const s = p >= 0 ? 1 : -1; x += k * s * 2 * C.px[i]; y += k * s * 2 * C.py[i]; z += k * s * 2 * C.pz[i]; } else { const m = Math.min(1, -k) * p; x -= m * C.px[i]; y -= m * C.py[i]; z -= m * C.pz[i]; } const l = Math.sqrt(x * x + y * y + z * z) || 1, B = C.B[i] / 2, r = Math.cbrt(B), d = 0.9 * r / l; x *= d; y *= d; z *= d;
    const G = C.gen[i], j = nasce(rnd() < P.muta ? muta(G) : G, (C.x[i] + x + W) % W, (C.y[i] + y + W) % W, Math.max(0.3, Math.min(H - 0.01, C.z[i] + z)), B, C.E[i] / 2); C.B[i] = B; C.E[i] /= 2; C.r[i] = r; C.x[i] = (C.x[i] - x + W) % W; C.y[i] = (C.y[i] - y + W) % W; C.z[i] = Math.max(0.3, Math.min(H - 0.01, C.z[i] - z)); C.eta[i] = 0;
    const q = C.g[i * N + ASI]; for (let k = 0; k < N; k++) C.g[j * N + k] = C.g[i * N + k]; for (let k = 0; k < NREG; k += 2) { C.g[j * N + REG + k] *= 1 - q; C.g[i * N + REG + k] += q * (1 - C.g[i * N + REG + k]); } for (let k = 0; k < K; k++) C.f[j * K + k] = C.f[i * K + k];
    C.px[j] = C.px[i]; C.py[j] = C.py[i]; C.pz[j] = C.pz[i]; C.ma[j] = C.ma[i]; C.mb[j] = C.mb[i]; C.s[j] = C.s[i]; C.lv[j] = C.lv[i]; if (C.f[i * K + ADE] > 0.008) lega(i, j); }
  const campi = Object.values(C).filter((v) => ArrayBuffer.isView(v) && v.length === MAX);
  function compatta() { for (let i = 0; i < C.n; i++) if (!C.viva[i]) { let u = --C.n; while (u > i && !C.viva[u]) u = --C.n; if (u <= i) break; for (const A of campi) A[i] = A[u]; C.gen[i] = C.gen[u]; C.g.copyWithin(i * N, u * N, u * N + N); C.f.copyWithin(i * K, u * K, u * K + K); C.leg.copyWithin(i * NL, u * NL, u * NL + NL); for (let q = 0; q < C.nl[i]; q++) { const j = C.leg[i * NL + q], b = j * NL; for (let k = 0; k < C.nl[j]; k++) if (C.leg[b + k] === u) C.leg[b + k] = i; } C.viva[u] = 0; } }

  const somma = (A) => { let s = 0; for (let i = 0; i < NG; i++) s += A[i]; return s * V3; };
  const carbonio = () => { let s = somma(Q.I) + somma(Q.F) + somma(Q.L) + somma(Q.D) + somma(Q.Z); for (let i = 0; i < C.n; i++) s += C.B[i] + C.E[i]; return s; };
  /** Corpi: insiemi di cellule attaccate. Solo per guardare: nessuna legge li usa. */
  function corpi() { const c = new Int32Array(C.n).fill(-1), L = [], st = []; for (let i = 0; i < C.n; i++) { if (c[i] >= 0) continue; const m = []; st.push(i); c[i] = L.length; while (st.length) { const a = st.pop(); m.push(a); for (let q = 0; q < C.nl[a]; q++) { const b = C.leg[a * NL + q]; if (c[b] < 0) { c[b] = L.length; st.push(b); } } } L.push(m); } return { corpi: L, di: c }; }
  return { P, C, Q, S, luce, passo, carbonio, corpi, somma, rnd, C0, nx, nz, cella };
}
