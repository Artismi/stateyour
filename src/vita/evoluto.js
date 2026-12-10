// evoluto.js — IL CORPO EVOLUTO, CALCOLATO DIRETTAMENTE. Dossier: research_notes/Vita/23_corpo_evoluto.md.
//
// Non si simulano generazioni. Un corpo evoluto è un punto che nessuna piccola modifica migliora: si risolve, non si aspetta.
// Ogni punto dello spazio è acqua o cellula; ogni cellula divide il suo proteoma fra trasportatori (assorbono) ed enzimi (digeriscono fuori). NESSUN ORGANO NEL CODICE.
// LEGGI (stato stazionario, volumi finiti sopravento):
//   flusso    ∇·(κ∇P) = 0, u = −κ∇P, κ = acqua⁴·(acqua nei dintorni)² + tessuto quasi impermeabile   (Darcy; l'attrito delle pareti è nel filtro: LIMITE, non è Stokes)
//   ossigeno  ∇·(u o − D∇o) = −c·ρ·o
//   enzimi    ∇·(u e − D∇e) = σ·Z·o − λ·e
//   cibo in particelle  ∇·(φ u p − D∇p) = −k·e·p·w, φ = 0 nel tessuto: una particella non attraversa le cellule
//   cibo sciolto        ∇·(u s − D∇s) = k·e·p·w − a·T·o·s
// MERITO, non inventato: il cibo minimo con cui il corpo va in pari, R* = (mantenimento + enzimi spesi)/(assorbito per unità di cibo) (Tilman 1982 [R]): chi vive con meno esclude gli altri.
// Il gradiente è quello AGGIUNTO (esatto): una soluzione in più per campo dà la derivata rispetto a tutti i punti insieme.
// STORIA: il corpo di partenza è una palla con una minima irregolarità della stirpe, serie(indirizzo). Più soluzioni stabili = piani corporei diversi: quale, lo decide la stirpe.
import { serie } from '../camera/eredita.js';
import { mantenimento } from './organismi.js';

export const VITA = Object.freeze({
  Do: 2e-9, Ds: 8e-10, De: 1e-10, Dp: 2e-11, // m²/s in acqua: ossigeno, zuccheri e amminoacidi, enzimi, particelle (Stokes–Einstein, ordine di grandezza [R])
  tess: 0.4, tessE: 0.1, // quanto rallenta la diffusione nel tessuto
  carbonio: 1e4, O0: 0.25, // mol C/m³ di tessuto; mol O₂/m³ in acqua all'aria
  attivo: 3, // metabolismo in attività / mantenimento
  a: 0.1, sigma: 0.01, lambda: 1e-4, k: 0.01, // 1/s: assorbimento, secrezione, perdita degli enzimi, idrolisi a enzima 1 (scelte del modello)
  E1: 0.5, // mol C/m³ di un'unità d'enzima (scelta)
  kT: 1e-8, // permeabilità del tessuto rispetto all'acqua (10⁻¹⁸ contro ~10⁻⁹ m² di un canale da 0,1 mm: 10⁻⁹ [R]; 10⁻⁸ per la stabilità del calcolo)
});

/** corpo evoluto. o: { raggio [m] della palla con lo stesso volume, U [m/s] corrente relativa, cibo: 'particelle' | 'sciolto', O2: frazione di O0, T [K], giri, celle } */
export function evoluto(indirizzo, o = {}) {
  const V = { ...VITA, ...o.vita }, R0 = o.raggio ?? 1e-3, U = o.U ?? 1e-3, sciolto = o.cibo === 'sciolto', O0 = V.O0 * (o.O2 ?? 1), n = o.celle ?? 24, [nx, ny, nz] = [Math.round(n * 1.3), n, n], N = nx * ny * nz, h = (R0 * (o.largo ?? 3.6)) / n;
  const m0 = (mantenimento(o.T ?? 298.15) / (478 * 3600)) * V.carbonio * V.attivo, cons = m0 / O0, f64 = () => new Float64Array(N), ix = (i, j, k) => (k * ny + j) * nx + i;
  // ---- facce: interne (a, b) e di bordo (a, fuori). Assi 0, 1, 2
  const fa = [], fb = [], fx = [], ba = [], bs = []; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = ix(i, j, k); if (i < nx - 1) { fa.push(c); fb.push(c + 1); } if (j < ny - 1) { fa.push(c); fb.push(c + nx); } if (k < nz - 1) { fa.push(c); fb.push(c + nx * ny); } if (!i) { ba.push(c); bs.push(-1); } if (i === nx - 1) { ba.push(c); bs.push(1); } if (!j || j === ny - 1) { ba.push(c); bs.push(0); } if (!k || k === nz - 1) { ba.push(c); bs.push(0); } }
  const A = Int32Array.from(fa), B = Int32Array.from(fb), F = A.length, BA = Int32Array.from(ba), BS = Int8Array.from(bs), FB = BA.length;
  // ---- sistemi M: g = flusso+diffusione per faccia. F_ab = gp·q_a − gm·q_b, con gp = d + max(u,0), gm = d + max(−u,0); bordo: gp·q_a − gm·q_fuori
  const sist = () => ({ gp: new Float64Array(F), gm: new Float64Array(F), bp: new Float64Array(FB), bm: new Float64Array(FB), r: f64(), dia: f64() });
  const diag = (S) => { S.dia.set(S.r); for (let f = 0; f < F; f++) { S.dia[A[f]] += S.gp[f]; S.dia[B[f]] += S.gm[f]; } for (let f = 0; f < FB; f++) S.dia[BA[f]] += S.bp[f]; };
  const per = (S, x, y, t) => { const { gp, gm, dia } = S; for (let i = 0; i < N; i++) y[i] = dia[i] * x[i]; if (t) for (let f = 0; f < F; f++) { y[A[f]] -= gp[f] * x[B[f]]; y[B[f]] -= gm[f] * x[A[f]]; } else for (let f = 0; f < F; f++) { y[A[f]] -= gm[f] * x[B[f]]; y[B[f]] -= gp[f] * x[A[f]]; } };
  const w1 = f64(), r_ = f64(), rh = f64(), p_ = f64(), v_ = f64(), s_ = f64(), t_ = f64(), y_ = f64(), z_ = f64(), dot = (a, b) => { let s = 0; for (let i = 0; i < N; i++) s += a[i] * b[i]; return s; };
  let cicli = 0;
  function risolvi(S, b, x, t = false, tol = 1e-8) { // BiCGSTAB con precondizionatore diagonale, partenza da x
    const nb = Math.sqrt(dot(b, b)); if (!nb) { x.fill(0); return x; } for (let giro = 0; giro < 6; giro++) { per(S, x, w1, t); for (let i = 0; i < N; i++) rh[i] = r_[i] = b[i] - w1[i]; if (Math.sqrt(dot(r_, r_)) <= tol * nb) return x; let rho = 1, al = 1, om = 1; p_.fill(0); v_.fill(0);
      for (let it = 0; it < 600; it++) { cicli++; const r1 = dot(rh, r_), be = (r1 / rho) * (al / om); rho = r1; if (!Number.isFinite(be) || !r1) break; for (let i = 0; i < N; i++) { p_[i] = r_[i] + be * (p_[i] - om * v_[i]); y_[i] = p_[i] / S.dia[i]; } per(S, y_, v_, t); al = rho / dot(rh, v_); for (let i = 0; i < N; i++) { s_[i] = r_[i] - al * v_[i]; z_[i] = s_[i] / S.dia[i]; } per(S, z_, t_, t); const tt = dot(t_, t_); om = tt ? dot(t_, s_) / tt : 0; for (let i = 0; i < N; i++) { x[i] += al * y_[i] + om * z_[i]; r_[i] = s_[i] - om * t_[i]; } if (dot(r_, r_) <= (tol * nb) ** 2 || !om) break; } }
    return x; }
  // ---- filtro: la cellula non sta in mezzo punto; raggio 1,6 celle
  const filtro = (x, y) => { let a = x, b = w1; y.set(x); for (const [d, m, l] of [[1, nx, 0], [nx, ny, 1], [nx * ny, nz, 2]]) { const c = filtro.t; for (let q = 0; q < N; q++) { const p = l === 0 ? q % nx : l === 1 ? ((q / nx) | 0) % ny : (q / (nx * ny)) | 0; c[q] = 0.5 * y[q] + (p ? 0.25 * y[q - d] : 0) + (p < m - 1 ? 0.25 * y[q + d] : 0); } y.set(c); } return y; }; filtro.t = f64(); // simmetrico: è il proprio trasposto
  const SP = sist(), SO = sist(), SE = sist(), Sp = sist(), SS = sist(), X = { P: f64(), o: f64(), e: f64(), p: f64(), s: f64() }, L = { P: f64(), o: f64(), e: f64(), p: f64(), s: f64() }, rho = f64(), w = f64(), wf = f64(), kap = f64(), u = new Float64Array(F), ub = new Float64Array(FB), b1 = f64(), area = h * h, vol = h ** 3, g1 = 1 / h;
  const dP = U * nx * h; // κ = 1 ovunque → velocità U
  const dif = (D, tess) => { const t = f64(); for (let i = 0; i < N; i++) t[i] = D * (tess + (1 - tess) * w[i]); return t; };
  function monta(S, d, ferma) { for (let f = 0; f < F; f++) { const q = (0.5 * (d[A[f]] + d[B[f]]) * area) / h, v = ferma ? u[f] * (w[A[f]] * w[B[f]]) ** 2 : u[f]; S.gp[f] = q + (v > 0 ? v : 0); S.gm[f] = q + (v < 0 ? -v : 0); } for (let f = 0; f < FB; f++) { const q = (d[BA[f]] * area) / h; S.bp[f] = q + (ub[f] > 0 ? ub[f] : 0); S.bm[f] = q + (ub[f] < 0 ? -ub[f] : 0); } diag(S); }
  /** T, Z: proteoma per punto. Riempie i campi; con grad dà anche le derivate di ln R*. */
  function valuta(T, Z, grad) {
    for (let i = 0; i < N; i++) { rho[i] = T[i] + Z[i]; w[i] = 1 - rho[i]; } filtro(w, wf); for (let i = 0; i < N; i++) kap[i] = V.kT + w[i] ** 4 * wf[i] ** 2;
    for (let f = 0; f < F; f++) { const a = kap[A[f]], b = kap[B[f]]; SP.gp[f] = SP.gm[f] = ((2 * a * b) / (a + b)) * h; } b1.fill(0); for (let f = 0; f < FB; f++) { SP.bp[f] = BS[f] ? 2 * kap[BA[f]] * h : 0; SP.bm[f] = SP.bp[f]; if (BS[f] < 0) b1[BA[f]] += SP.bp[f] * dP; } SP.r.fill(0); diag(SP); risolvi(SP, b1, X.P, false, 1e-10);
    for (let f = 0; f < F; f++) u[f] = SP.gp[f] * (X.P[A[f]] - X.P[B[f]]); for (let f = 0; f < FB; f++) ub[f] = BS[f] ? SP.bp[f] * (X.P[BA[f]] - (BS[f] < 0 ? dP : 0)) : 0;
    const dO = dif(V.Do, V.tess), dE = dif(V.De, V.tessE), dp = dif(V.Dp, 0), dS = dif(V.Ds, V.tess), bordo = (S, b) => { for (let f = 0; f < FB; f++) b[BA[f]] += S.bm[f]; };
    for (let i = 0; i < N; i++) SO.r[i] = vol * cons * rho[i]; monta(SO, dO); b1.fill(0); bordo(SO, b1); risolvi(SO, b1, X.o);
    for (let i = 0; i < N; i++) { SE.r[i] = vol * V.lambda; b1[i] = vol * V.sigma * Z[i] * X.o[i]; } monta(SE, dE); risolvi(SE, b1, X.e);
    for (let i = 0; i < N; i++) Sp.r[i] = sciolto ? 0 : vol * V.k * X.e[i] * w[i]; monta(Sp, dp, true); b1.fill(0); bordo(Sp, b1); risolvi(Sp, b1, X.p);
    for (let i = 0; i < N; i++) { SS.r[i] = vol * V.a * T[i] * X.o[i]; b1[i] = sciolto ? 0 : Sp.r[i] * X.p[i]; } monta(SS, dS); if (sciolto) bordo(SS, b1); risolvi(SS, b1, X.s);
    let G = 0, E = 0, M = 0; for (let i = 0; i < N; i++) { G += SS.r[i] * X.s[i]; E += vol * V.sigma * Z[i] * X.o[i] * V.E1; M += vol * rho[i] * (m0 / V.attivo); } const C = E + M, out = { G, E, M, R: C / G, J: Math.log(C / G) }; if (!grad) return out;
    // ---- aggiunti, a ritroso. J = ln C − ln G
    const { gT, gZ } = grad, gw = f64(), gk = f64(), gu = new Float64Array(F), gub = new Float64Array(FB), gd = f64(); gT.fill(0); gZ.fill(0);
    const trasporto = (S, q, l, D, tess, ext, ferma) => { gd.fill(0); for (let f = 0; f < F; f++) { const a = A[f], b = B[f], dl = l[a] - l[b], z = (-dl * (q[a] - q[b]) * area) / h / 2; gd[a] += z; gd[b] += z; const qs = u[f] > 0 ? q[a] : q[b]; if (ferma) { const ww = w[a] * w[b]; gu[f] -= dl * qs * ww * ww; gw[a] -= 2 * dl * qs * u[f] * ww * w[b]; gw[b] -= 2 * dl * qs * u[f] * ww * w[a]; } else gu[f] -= dl * qs; } for (let f = 0; f < FB; f++) { const a = BA[f]; gd[a] -= (l[a] * (q[a] - ext) * area) / h; gub[f] -= l[a] * (ub[f] > 0 ? q[a] : ext); } for (let i = 0; i < N; i++) gw[i] += gd[i] * D * (1 - tess); };
    const go = f64(), ge = f64(), gp = f64(), gs = b1;
    for (let i = 0; i < N; i++) gs[i] = -SS.r[i] / G; risolvi(SS, gs, L.s, true); trasporto(SS, X.s, L.s, V.Ds, V.tess, sciolto ? 1 : 0);
    for (let i = 0; i < N; i++) { const q = -X.s[i] / G - L.s[i] * X.s[i]; gT[i] += q * vol * V.a * X.o[i]; go[i] += q * vol * V.a * T[i]; if (!sciolto) gp[i] = L.s[i] * Sp.r[i]; }
    if (!sciolto) { risolvi(Sp, gp, L.p, true); trasporto(Sp, X.p, L.p, V.Dp, 0, 1, true); for (let i = 0; i < N; i++) { const q = (L.s[i] - L.p[i]) * X.p[i] * vol * V.k; ge[i] += q * w[i]; gw[i] += q * X.e[i]; } risolvi(SE, ge, L.e, true); trasporto(SE, X.e, L.e, V.De, V.tessE, 0); } else L.e.fill(0);
    for (let i = 0; i < N; i++) { const q = vol * V.sigma * (L.e[i] + V.E1 / C); gZ[i] += q * X.o[i]; go[i] += q * Z[i]; gT[i] += (vol * m0) / V.attivo / C; gZ[i] += (vol * m0) / V.attivo / C; }
    risolvi(SO, go, L.o, true); trasporto(SO, X.o, L.o, V.Do, V.tess, 1); for (let i = 0; i < N; i++) { const q = -L.o[i] * X.o[i] * vol * cons; gT[i] += q; gZ[i] += q; }
    // flusso: u dipende da P e κ
    const gP = f64(); for (let f = 0; f < F; f++) { const q = gu[f] * SP.gp[f]; gP[A[f]] += q; gP[B[f]] -= q; } for (let f = 0; f < FB; f++) if (BS[f]) gP[BA[f]] += gub[f] * SP.bp[f]; risolvi(SP, gP, L.P, true);
    for (let f = 0; f < F; f++) { const a = A[f], b = B[f], q = (gu[f] - (L.P[a] - L.P[b])) * (X.P[a] - X.P[b]) * h * 2, s = (kap[a] + kap[b]) ** 2; gk[a] += (q * kap[b] ** 2) / s; gk[b] += (q * kap[a] ** 2) / s; } for (let f = 0; f < FB; f++) if (BS[f]) { const a = BA[f]; gk[a] += (gub[f] - L.P[a]) * (X.P[a] - (BS[f] < 0 ? dP : 0)) * 2 * h; }
    const c = f64(), cf = f64(); for (let i = 0; i < N; i++) { gw[i] += gk[i] * 4 * w[i] ** 3 * wf[i] ** 2; c[i] = gk[i] * 2 * w[i] ** 4 * wf[i]; } filtro(c, cf); for (let i = 0; i < N; i++) { gw[i] += cf[i]; gT[i] -= gw[i]; gZ[i] -= gw[i]; } return out; }
  // ---- ciò che si attacca alla massa principale resta; un pezzo staccato è un altro organismo e la corrente lo porta via
  const pila = new Int32Array(N), segno = new Int32Array(N);
  function principale(d) { segno.fill(0); let best = 0, qb = 0, c = 0; for (let s = 0; s < N; s++) { if (segno[s] || d[s] < 0.5) continue; let q = 0, t = 0; c++; pila[q++] = s; segno[s] = c; while (q) { const a = pila[--q], i = a % nx, j = ((a / nx) | 0) % ny, k = (a / (nx * ny)) | 0; t++; const v = (b) => { if (!segno[b] && d[b] >= 0.5) { segno[b] = c; pila[q++] = b; } }; if (i) v(a - 1); if (i < nx - 1) v(a + 1); if (j) v(a - nx); if (j < ny - 1) v(a + nx); if (k) v(a - nx * ny); if (k < nz - 1) v(a + nx * ny); } if (t > qb) { qb = t; best = c; } } return best; }
  // ---- variabili: a (cellula o acqua) e b (trasportatori o enzimi)
  const a = f64(), bz = f64(), T = f64(), Z = f64(), af = f64(), d = f64(), gT = f64(), gZ = f64(), um = serie(indirizzo, 'vita/corpo evoluto/stirpe'), bersaglio = ((4 / 3) * Math.PI * R0 ** 3) / vol, sig = (x) => 1 / (1 + Math.exp(-x));
  const onde = Array.from({ length: 24 }, (_, q) => ({ k: [0, 1, 2].map((z) => Math.round(-3.5 + 7 * um(8 * q + z))), f: 2 * Math.PI * um(8 * q + 3), A: um(8 * q + 4) - 0.5 }));
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = ix(i, j, k), x = (i + 0.5 - nx / 2) * h, y = (j + 0.5 - ny / 2) * h, z = (k + 0.5 - nz / 2) * h; let s = 0; for (const e of onde) s += e.A * Math.cos((2 * Math.PI * (e.k[0] * i / nx + e.k[1] * j / ny + e.k[2] * k / nz)) + e.f); a[c] = ((R0 - Math.hypot(x, y, z)) / h) * 1.2 + 0.25 * s; bz[c] = 1 + 0.25 * s; }
  let duro = 1; const margine = (i) => { const x = i % nx, y = ((i / nx) | 0) % ny, z = (i / (nx * ny)) | 0; return x < 1 || y < 1 || z < 1 || x > nx - 2 || y > ny - 2 || z > nz - 2; };
  function corpo() { filtro(a, af); let lo = -60, hi = 60; for (let q = 0; q < 50; q++) { const m = (lo + hi) / 2; let s = 0; for (let i = 0; i < N; i++) if (!margine(i)) s += sig(duro * (af[i] + m)); if (s > bersaglio) hi = m; else lo = m; } const m = (lo + hi) / 2; for (let i = 0; i < N; i++) { d[i] = margine(i) ? 0 : sig(duro * (af[i] + m)); const q = 0.02 + 0.96 * sig(bz[i]); T[i] = 0.999 * d[i] * q; Z[i] = 0.999 * d[i] * (1 - q); } return m; }
  const storia = [], giri = o.giri ?? 160, m1 = f64(), m2 = f64(), n1 = f64(), n2 = f64(), ga = f64(), gaf = f64(); let primo = null, ris = null, passoL = 0.35, fermo = 0; const migliore = { R: Infinity, a: null, b: null };
  for (let g = 0; g <= giri; g++) { duro = 1 + 2 * Math.min(1, (3 * g) / (giri || 1)); /* un punto può restare poroso: tessuto attraversato da canali più sottili della maglia */ corpo(); ris = valuta(T, Z, { gT, gZ }); primo ??= ris; storia.push(ris.R); if (3 * g >= giri && ris.R < migliore.R) { migliore.R = ris.R; migliore.a = a.slice(); migliore.b = bz.slice(); fermo = 0; } else if (3 * g >= giri && ++fermo > 8) { passoL *= 0.6; fermo = 0; a.set(migliore.a); bz.set(migliore.b); m1.fill(0); n1.fill(0); continue; } // non migliora più: torna al migliore e accorcia il passo
    if (g === giri) break;
    // derivata rispetto ad a (attraverso filtro, sigmoide e vincolo di volume) e b
    let su = 0, giu = 0; for (let i = 0; i < N; i++) { const q = 0.02 + 0.96 * sig(bz[i]), s = margine(i) ? 0 : duro * d[i] * (1 - d[i]); ga[i] = 0.999 * (gT[i] * q + gZ[i] * (1 - q)); su += ga[i] * s; giu += s; } const mu = su / giu; for (let i = 0; i < N; i++) ga[i] = (ga[i] - mu) * (margine(i) ? 0 : duro * d[i] * (1 - d[i])); filtro(ga, gaf);
    const l = passoL; let sc = 0, sb = 0; for (let i = 0; i < N; i++) { const gb = 0.999 * d[i] * (gT[i] - gZ[i]) * 0.96 * sig(bz[i]) * (1 - sig(bz[i])); m1[i] = 0.8 * m1[i] + 0.2 * gaf[i]; m2[i] = 0.95 * m2[i] + 0.05 * gaf[i] ** 2; n1[i] = 0.8 * n1[i] + 0.2 * gb; n2[i] = 0.95 * n2[i] + 0.05 * gb * gb; sc += m2[i]; sb += n2[i]; } sc = Math.sqrt(sc / N); sb = Math.sqrt(sb / N); // passo: in parte locale, in parte comune (altrimenti l'acqua lontana si muove come la pelle)
    for (let i = 0; i < N; i++) { a[i] = Math.max(-12, Math.min(12, a[i] - (l * m1[i]) / (Math.sqrt(m2[i]) + 0.3 * sc + 1e-30))); bz[i] = Math.max(-6, Math.min(6, bz[i] - (l * n1[i]) / (Math.sqrt(n2[i]) + 0.3 * sb + 1e-30))); }
    corpo(); const c = principale(d); for (let i = 0; i < N; i++) if (segno[i] && segno[i] !== c) a[i] -= 3; if (o.vedi && g % 20 === 0) o.vedi(g, ris, cicli); }
  if (migliore.a) { a.set(migliore.a); bz.set(migliore.b); duro = 3; corpo(); ris = valuta(T, Z, { gT, gZ }); } // il corpo è il migliore trovato
  return { passo: passoL, n: [nx, ny, nz], h, d, T, Z, campi: X, u, ...ris, primo, storia, valuta, cicli, ix, principale, segno, N };
}
