// crescita.js — L'OSSO SI DEPOSITA NEL CORPO GIÀ FORMATO, DOVE GLI SFORZI LO CHIEDONO. Dossier: research_notes/Vita/24_creatura.md, passo 5.
//
// Parte dal corpo di creatura.js (forma, muscoli, nuotata). Nessun osso, vertebra, cranio o costola nel codice: solo tessuto, forze e una regola locale.
//  · ELASTICITÀ 3D: elementi finiti a 8 nodi sulle maglie piene di mezzo corpo. Carichi pari e dispari rispetto allo specchio si risolvono a parte.
//  · CARICHI: (a) lo scatto: ogni muscolo tira lungo x con la sua fase, e l'acqua risponde con la forza della trave di creatura.js; (b) la preda che si dibatte in gola; (c) il morso di un predatore, sui fianchi e dall'alto, in più punti.
//    Le forze non sono numeri messi a mano: la preda è fatta come chi la mangia, in scala (raggio rp); il predatore sta a lui come lui alla preda.
//  · REGOLA LOCALE (Huiskes et al. 2000 [R]; stessa idea di osso.js): ogni punto confronta l'energia per massa d'osso con quella di riferimento. Di più, aggiunge; di meno, toglie. Conta il carico più forte (Rubin e Lanyon 1984 [R]).
//  · L'OSSO NON DEVE FERMARE LA NUOTATA: un osso che si oppone alla piega laterale perde valore in proporzione all'energia che le ruba. Il prezzo λ, uno per tutto il corpo, si regola finché il corpo 3D si piega quanto la nuotata di creatura.js prevede. Senza osso si piega troppo: la trave di creatura.js ignora che il tessuto molle scorre su sé stesso.
import { mondo, VITA } from './creatura.js';

export const OSSO = Object.freeze({
  E: 17e9, rho: 2000, p: 1, // Pa, kg/m³ (Currey 2002, come corpi.js); la quota d'osso di una maglia è una lamina compatta, sottile e allineata allo sforzo: rigidità ∝ quota. Limite superiore: l'osso spugnoso rende meno (∝ densità³, Carter e Hayes 1977)
  eps: 2.5e-3, // deformazione di picco a cui l'osso sta in equilibrio: 2.000–3.000 µε in tutti i vertebrati misurati (Rubin e Lanyon 1984 [R])
  nu: 0.4, // Poisson, uno per tutto: fra osso (0,3) e tessuto molle (~0,5) (scelta)
  min: 1e-7, avvio: 0.01, // quota d'osso: residuo (più molle di ogni tessuto, 1,7 kPa), partenza
  morsi: 5, // punti del corpo dove può arrivare il morso (scelta)
});

/** Rigidità 24×24 di un cubo di lato 1 con E = 1 (punti di Gauss 2×2×2), e integrale di ∂N/∂x. Nodi: n = i + 2j + 4k. */
export function cubo(nu) {
  const K = new Float64Array(576), Gx = new Float64Array(8), g = 0.5 / Math.sqrt(3), l = nu / ((1 + nu) * (1 - 2 * nu)), m = 1 / (2 * (1 + nu));
  for (const a of [-g, g]) for (const b of [-g, g]) for (const c of [-g, g]) { const p = [a + 0.5, b + 0.5, c + 0.5], d = []; for (let n = 0; n < 8; n++) { const s = [n & 1, (n >> 1) & 1, n >> 2], v = s.map((x, z) => (x ? p[z] : 1 - p[z])), q = s.map((x) => (x ? 1 : -1)); d.push([q[0] * v[1] * v[2], v[0] * q[1] * v[2], v[0] * v[1] * q[2]]); Gx[n] += d[n][0] / 8; }
    for (let n = 0; n < 8; n++) for (let o = 0; o < 8; o++) { const dd = d[n][0] * d[o][0] + d[n][1] * d[o][1] + d[n][2] * d[o][2]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) K[(3 * n + i) * 24 + 3 * o + j] += (l * d[n][i] * d[o][j] + m * d[n][j] * d[o][i] + (i === j ? m * dd : 0)) / 8; } }
  return { K, Gx };
}

/** Elasticità sulle celle piene. celle: [i, j, k]; h lato [m]. */
export function solido({ nx, ny, nz, celle, h, nu = OSSO.nu, intero = false, piede = 1 }) { // intero: chi sta fermo, corpo intero attaccato al fondo per il piede (creatura.js, PIEDE), senza specchio
  const { K, Gx } = cubo(nu), id = new Int32Array((nx + 1) * (ny + 1) * (nz + 1)).fill(-1), nodi = [], M = celle.length, con = new Int32Array(8 * M); let n = 0;
  celle.forEach(([i, j, k], e) => { for (let q = 0; q < 8; q++) { const a = i + (q & 1), b = j + ((q >> 1) & 1), c = k + (q >> 2), z = (c * (ny + 1) + b) * (nx + 1) + a; if (id[z] < 0) { id[z] = n++; nodi.push([a, b, c]); } con[8 * e + q] = id[z]; } });
  const D = 3 * n, f64 = () => new Float64Array(D), massa = new Float64Array(n); for (let q = 0; q < 8 * M; q++) massa[con[q]] += 0.125;
  const fondo = nodi.map((p) => !p[2] && Math.abs(p[0] - nx / 2) <= piede && Math.abs(p[1] - ny / 2) <= piede), presa = fondo.some(Boolean) ? fondo : nodi.map((p) => !p[2]);
  const blocco = (pari) => { const b = new Uint8Array(D); if (intero) { presa.forEach((s, q) => { if (s) b[3 * q] = b[3 * q + 1] = b[3 * q + 2] = 1; }); return b; } nodi.forEach((p, q) => { if (p[1]) return; if (pari) b[3 * q + 1] = 1; else b[3 * q] = b[3 * q + 2] = 1; }); return b; }, BL = [blocco(false), blocco(true)]; // specchio: dispari (il corpo si piega di lato) e pari
  const ue = new Float64Array(24), fe = new Float64Array(24);
  const per = (E, u, y, bl) => { y.fill(0); for (let e = 0; e < M; e++) { for (let q = 0; q < 8; q++) { const a = 3 * con[8 * e + q]; ue[3 * q] = u[a]; ue[3 * q + 1] = u[a + 1]; ue[3 * q + 2] = u[a + 2]; } const s = E[e] * h; for (let r = 0; r < 24; r++) { let t = 0; const R = 24 * r; for (let c = 0; c < 24; c++) t += K[R + c] * ue[c]; fe[r] = t * s; } for (let q = 0; q < 8; q++) { const a = 3 * con[8 * e + q]; y[a] += fe[3 * q]; y[a + 1] += fe[3 * q + 1]; y[a + 2] += fe[3 * q + 2]; } } for (let i = 0; i < D; i++) if (bl[i]) y[i] = 0; };
  // corpo libero nell'acqua: ciò che resta di forza e momento lo prende l'inerzia
  const rigidi = [false, true].map((pari) => { if (intero) return []; // attaccato: il fondo prende forza e momento
    const c = [0, 0, 0]; let t = 0; nodi.forEach((p, q) => { t += massa[q]; p.forEach((x, z) => (c[z] += massa[q] * x)); }); const V = [0, 1, 2, 3].slice(0, 3).map(() => f64()); nodi.forEach((p, q) => { const x = p[0] - c[0] / t, y = p[1], z = p[2] - c[2] / t; if (pari) { V[0][3 * q] = 1; V[1][3 * q + 2] = 1; V[2][3 * q] = z; V[2][3 * q + 2] = -x; } else { V[0][3 * q + 1] = 1; V[1][3 * q] = -y; V[1][3 * q + 1] = x; V[2][3 * q + 1] = -z; V[2][3 * q + 2] = y; } });
    const pm = (a, b) => { let s = 0; for (let q = 0; q < n; q++) s += massa[q] * (a[3 * q] * b[3 * q] + a[3 * q + 1] * b[3 * q + 1] + a[3 * q + 2] * b[3 * q + 2]); return s; }; V.forEach((v, i) => { for (let j = 0; j < i; j++) { const s = pm(v, V[j]); for (let q = 0; q < D; q++) v[q] -= s * V[j][q]; } const s = Math.sqrt(pm(v, v)); for (let q = 0; q < D; q++) v[q] /= s; }); return V; });
  const libero = (b, pari) => { for (const v of rigidi[+pari]) { let s = 0; for (let q = 0; q < D; q++) s += v[q] * b[q]; for (let q = 0; q < D; q++) b[q] -= s * massa[(q / 3) | 0] * v[q]; } const bl = BL[+pari]; for (let q = 0; q < D; q++) if (bl[q]) b[q] = 0; return b; };
  const dia = f64(), r = f64(), z = f64(), p = f64(), w = f64(); let giri = 0;
  function risolvi(E, b, pari, u = f64(), tol = 1e-5, max = 20000) { // gradiente coniugato, precondizionatore diagonale
    const bl = BL[+pari], dot = (a, c) => { let s = 0; for (let i = 0; i < D; i++) s += a[i] * c[i]; return s; }; dia.fill(0); for (let e = 0; e < M; e++) for (let q = 0; q < 8; q++) for (let d = 0; d < 3; d++) dia[3 * con[8 * e + q] + d] += E[e] * h * K[(3 * q + d) * 25];
    per(E, u, w, bl); for (let i = 0; i < D; i++) { r[i] = bl[i] ? 0 : b[i] - w[i]; z[i] = r[i] / dia[i]; p[i] = z[i]; } let rz = dot(r, z); const nb = Math.sqrt(dot(b, b)); let it = 0; for (; it < max && Math.sqrt(dot(r, r)) > tol * nb; it++) { per(E, p, w, bl); const a = rz / dot(p, w); for (let i = 0; i < D; i++) { u[i] += a * p[i]; r[i] -= a * w[i]; z[i] = r[i] / dia[i]; } const q = rz; rz = dot(r, z); const be = rz / q; for (let i = 0; i < D; i++) p[i] = z[i] + be * p[i]; } giri += it; u.residuo = Math.sqrt(dot(r, r)) / nb; return u; }
  /** Soluzione esatta: A = LLᵀ a profilo, una volta per tutti i carichi della stessa parità. Il corpo è libero: tre appoggi tolgono il moto rigido, che non dà sforzi se il carico è in equilibrio. → (b, u) */
  const ordine = [...nodi.keys()].sort((a, c) => nodi[a][0] - nodi[c][0] || nodi[a][2] - nodi[c][2] || nodi[a][1] - nodi[c][1]);
  const trova = (pari) => { const piano = intero ? [0] : [...nodi.keys()].filter((q) => !nodi[q][1]), lont = (f) => piano.reduce((a, c) => (f(nodi[c]) > f(nodi[a]) ? c : a)), a = piano[0], A = nodi[a], b = lont((p) => Math.hypot(p[0] - A[0], p[2] - A[2])), B = nodi[b], c = lont((p) => Math.abs((B[0] - A[0]) * (p[2] - A[2]) - (B[2] - A[2]) * (p[0] - A[0]))), perno = intero ? [] : pari ? [3 * a, 3 * a + 2, Math.abs(B[0] - A[0]) >= Math.abs(B[2] - A[2]) ? 3 * b + 2 : 3 * b] : [3 * a + 1, 3 * b + 1, 3 * c + 1], num = new Int32Array(D).fill(-1); let m = 0; for (const q of ordine) for (let d = 0; d < 3; d++) if (!BL[+pari][3 * q + d] && !perno.includes(3 * q + d)) num[3 * q + d] = m++;
    const primo = new Int32Array(m); for (let i = 0; i < m; i++) primo[i] = i; for (let e = 0; e < M; e++) { const g = []; for (let q = 0; q < 8; q++) for (let d = 0; d < 3; d++) g.push(num[3 * con[8 * e + q] + d]); const z = Math.min(...g.filter((x) => x >= 0)); for (const x of g) if (x >= 0) primo[x] = Math.min(primo[x], z); } const ini = new Int32Array(m + 1); for (let i = 0; i < m; i++) ini[i + 1] = ini[i] + i - primo[i] + 1; return { num, m, primo, ini, A: new Float64Array(ini[m]) }; }, profili = [];
  function fattorizza(E, pari) { const { num, m, primo, ini, A } = (profili[+pari] ??= trova(pari)), in_ = (i) => ini[i] - primo[i]; A.fill(0);
    for (let e = 0; e < M; e++) { const s = E[e] * h; for (let r = 0; r < 24; r++) { const i = num[3 * con[8 * e + ((r / 3) | 0)] + (r % 3)]; if (i < 0) continue; for (let c = 0; c < 24; c++) { const j = num[3 * con[8 * e + ((c / 3) | 0)] + (c % 3)]; if (j >= 0 && j <= i) A[in_(i) + j] += s * K[24 * r + c]; } } }
    for (let i = 0; i < m; i++) { const I = in_(i), pi = primo[i]; for (let j = pi; j <= i; j++) { const J = in_(j); let s = A[I + j]; for (let k = Math.max(pi, primo[j]); k < j; k++) s -= A[I + k] * A[J + k]; A[I + j] = j < i ? s / A[J + j] : Math.sqrt(s); } if (!(A[I + i] > 0)) throw Error('matrice non definita alla riga ' + i); }
    const x = new Float64Array(m); return (b, u = f64()) => { for (let q = 0; q < D; q++) if (num[q] >= 0) x[num[q]] = b[q]; for (let i = 0; i < m; i++) { const I = in_(i); let s = x[i]; for (let k = primo[i]; k < i; k++) s -= A[I + k] * x[k]; x[i] = s / A[I + i]; } for (let i = m - 1; i >= 0; i--) { const I = in_(i), s = (x[i] /= A[I + i]); for (let k = primo[i]; k < i; k++) x[k] -= A[I + k] * s; } for (let q = 0; q < D; q++) u[q] = num[q] < 0 ? 0 : x[num[q]]; per(E, u, w, BL[+pari]); let a = 0, c = 0; for (let i = 0; i < D; i++) if (!BL[+pari][i]) { a += (w[i] - b[i]) ** 2; c += b[i] ** 2; } u.residuo = Math.sqrt(a / c); return u; }; }
  /** e(u): per cella, uᵀK₁u / volume = 2 × energia di deformazione per unità di E. */
  const energia = (u, v = new Float64Array(M)) => { for (let e = 0; e < M; e++) { for (let q = 0; q < 8; q++) for (let d = 0; d < 3; d++) ue[3 * q + d] = u[3 * con[8 * e + q] + d]; let s = 0; for (let a = 0; a < 24; a++) { let t = 0; for (let c = 0; c < 24; c++) t += K[24 * a + c] * ue[c]; s += t * ue[a]; } v[e] = s / h / h; } return v; };
  /** forze nodali di una tensione attiva s[e] lungo x */
  const tira = (s, b = f64()) => { for (let e = 0; e < M; e++) for (let q = 0; q < 8; q++) b[3 * con[8 * e + q]] -= s[e] * Gx[q] * h * h; return b; };
  return { n, M, D, nodi, con, f64, per, libero, risolvi, fattorizza, energia, tira, BL, get giri() { return giri; } };
}

/** Riduce il corpo alle celle piene; con volte = 2 ogni maglia diventa 8, interpolando i campi. */
export function leggi(b, volte = 1) {
  const [X, Y, Z] = b.n, nx = X * volte, ny = Y * volte, nz = Z * volte, h = b.h / volte, N = nx * ny * nz, at = (A, i, j, k) => A[(Math.max(0, Math.min(Z - 1, k)) * Y + Math.max(0, Math.min(Y - 1, j < 0 ? -1 - j : j))) * X + Math.max(0, Math.min(X - 1, i))];
  const fino = (A, s) => { const o = new Float64Array(N); for (let c = 0; c < N; c++) { const p = [c % nx, ((c / nx) | 0) % ny, (c / (nx * ny)) | 0].map((x) => (x + 0.5) / volte - 0.5), f = p.map(Math.floor); let t = 0; for (let q = 0; q < 8; q++) { const e = [q & 1, (q >> 1) & 1, q >> 2]; t += e.reduce((w, x, z) => w * (x ? p[z] - f[z] : 1 - p[z] + f[z]), 1) * at(A, f[0] + e[0], f[1] + e[1], f[2] + e[2]); } o[c] = t / s; } return o; };
  const d = fino(b.d, 100), P = b.P.map((a) => fino(a, 100)), ac = b.fase.map((a) => fino(a, 30)), celle = [], cella = new Int32Array(N).fill(-1);
  // solo il pezzo principale
  const v = new Uint8Array(N); let migliore = []; for (let s = 0; s < N; s++) { if (v[s] || d[s] < 0.5) continue; const c = [s]; v[s] = 1; for (let a = 0; a < c.length; a++) { const q = c[a], i = q % nx, j = ((q / nx) | 0) % ny, k = (q / (nx * ny)) | 0; for (const [ok, w] of [[i > 0, q - 1], [i < nx - 1, q + 1], [j > 0, q - nx], [j < ny - 1, q + nx], [k > 0, q - nx * ny], [k < nz - 1, q + nx * ny]]) if (ok && !v[w] && d[w] >= 0.5) { v[w] = 1; c.push(w); } } if (c.length > migliore.length) migliore = c; }
  migliore.sort((a, c) => a - c).forEach((c, e) => { cella[c] = e; celle.push([c % nx, ((c / nx) | 0) % ny, (c / (nx * ny)) | 0]); });
  return { nx, ny, nz, h, d, P, ac, celle, cella, indici: migliore, R0: b.raggio ?? 3e-3, b, intero: !!b.intero, piede: volte, mezzo: b.intero ? 1 : 2 };
}

/** I carichi: [{ nome, pari, b (forze nodali), nuoto }]. */
export function carichi(C, S, V = VITA) {
  const { nx, ny, nz, h, celle, indici, P, ac, d, R0, b, cella } = C, out = [], W = mondo({ nx: b.n[0], ny: b.n[1], nz: b.n[2], h: b.h, V, R0 }), F = b.P.map((a) => Float64Array.from(a, (x) => x / 100)), rho = W.f64(); for (const f of F) for (let i = 0; i < W.N; i++) rho[i] += f[i];
  const s = W.nuoto(rho, F[2], F[3], b.fase.map((a) => Float64Array.from(a, (x) => x / 30)), b.Hzf, 1), st = s.st, N0 = b.n[0], volte = nx / N0, per = new Float64Array(nx); for (const c of celle) per[c[0]]++;
  const att = (f) => Float64Array.from(indici, (q) => V.sigma0 * st.hill * d[q] ** 2 * P[2][q] * f(ac[0][q], ac[1][q]));
  for (let z = 0; z < 2; z++) { // due istanti del battito; tira un lato per volta, fino a 2σ0: σ0 dispari (il momento della trave) più σ0 pari (lo schiacciamento)
    const H = s.H[z], Ho = s.H[1 - z], g = z ? -1 : 1, mom = z ? st.Mi : st.Mr, K = (v, i) => (v[i - 1] - 2 * v[i] + v[i + 1]) / b.h ** 2, m = new Float64Array(N0); for (let i = 1; i < N0 - 1; i++) m[i] = st.EI[i] * (K(H, i) - V.delta * g * K(Ho, i)) - mom[i]; // momento interno meno quello dei muscoli
    const q = new Float64Array(N0); for (let i = 1; i < N0 - 1; i++) { q[i - 1] += m[i] / b.h; q[i] -= (2 * m[i]) / b.h; q[i + 1] += m[i] / b.h; } // forza dell'acqua e dell'inerzia su ogni fetta, corpo intero
    const a = S.tira(att((x, y) => (z ? y : x))), forza = S.f64(); for (let e = 0; e < S.M; e++) { const i = celle[e][0], f = q[(i / volte) | 0] / volte / 2 / per[i]; for (let n = 0; n < 8; n++) forza[3 * S.con[8 * e + n] + 1] += f / 8; }
    for (let i = 0; i < S.D; i++) a[i] += forza[i]; out.push({ nome: 'scatto ' + (z + 1), pari: false, nuoto: true, b: S.libero(a, false), H });
    out.push({ nome: 'schiaccia ' + (z + 1), pari: true, nuoto: true, b: S.libero(S.tira(att((x, y) => Math.abs(z ? y : x))), true) }); }
  // forza di tutta la muscolatura: la sezione più grande
  const sez = new Float64Array(nx); for (const q of indici) sez[q % nx] += 2 * h * h * d[q] ** 2 * P[2][q]; const Fm = 2 * V.sigma0 * Math.max(...sez), Fpreda = Fm * V.rp ** 2, Fmorso = Fm / V.rp ** 2;
  // facce: di ogni cella verso l'acqua, in direzione a (0 x, 1 y, 2 z) e verso s
  const passo = [1, nx, nx * ny], dim = [nx, ny, nz], acqua = (c, a, s) => { const p = c[a] + s; if (p < 0 || p >= dim[a]) return a !== 1 || p > 0; const q = (c[2] * ny + c[1]) * nx + c[0] + s * passo[a]; return cella[q] < 0; }, chiusa = (c, a, s) => { const p = [...c]; for (p[a] += s; p[a] >= 0 && p[a] < dim[a]; p[a] += s) if (cella[(p[2] * ny + p[1]) * nx + p[0]] >= 0) return true; return a === 1 && s < 0; };
  const spingi = (facce, F) => { const t = S.f64(); for (const [e, a, s] of facce) for (let n = 0; n < 8; n++) if (((n >> a) & 1) === (s > 0 ? 1 : 0)) t[3 * S.con[8 * e + n] + a] += (-s * F) / facce.length / 4; return t; };
  // preda: spinge da dentro le pareti della gola, in alto e in basso e sui lati, dove la cavità è chiusa
  const dentro = (a) => { const o = []; celle.forEach((c, e) => { for (const s of [-1, 1]) if (acqua(c, a, s) && chiusa(c, a, s) && Math.hypot(c[1] + 0.5, c[2] + 0.5 - nz / 2) * h < 2 * V.rp * R0) o.push([e, a, s]); }); return o; };
  const dy = dentro(1), dz = dentro(2); if (dy.length) out.push({ nome: 'preda di lato', pari: true, b: S.libero(spingi(dy, Fpreda / 2), true) }); // mezzo corpo prende metà della forza in z, tutta quella sul suo fianco in y
  if (dz.length) { const su = dz.filter((f) => f[2] > 0), giu = dz.filter((f) => f[2] < 0), t = spingi(su, Fpreda / 2), u = spingi(giu, Fpreda / 2); for (let i = 0; i < S.D; i++) t[i] += u[i]; out.push({ nome: 'preda in alto e in basso', pari: true, b: S.libero(t, true) }); }
  // predatore: due denti opposti, larghi quanto la sua preda è... un decimo della sua bocca
  const x0 = Math.min(...celle.map((c) => c[0])), x1 = Math.max(...celle.map((c) => c[0])), largo = Math.max(1, (0.15 * R0) / h); for (let q = 0; q < OSSO.morsi; q++) { const x = x0 + ((q + 0.5) / OSSO.morsi) * (x1 - x0), vicino = celle.map((c, e) => [c, e]).filter(([c]) => Math.abs(c[0] - x) <= largo);
    const estremo = (a, s) => { const li = vicino.filter(([c]) => acqua(c, a, s) && !chiusa(c, a, s) && (a === 1 || c[1] < 2 * largo)); if (!li.length) return []; const m = Math.max(...li.map(([c]) => s * c[a])), z0 = li.filter(([c]) => s * c[a] === m).reduce((t, [c], _, l) => t + c[2] / l.length, 0); return li.filter(([c]) => s * c[a] >= m - 1 && (a === 2 || Math.abs(c[2] - z0) <= largo)).map(([, e]) => [e, a, s]); };
    const fy = estremo(1, 1), su = estremo(2, 1), giu = estremo(2, -1); if (fy.length) out.push({ nome: 'morso di lato ' + (q + 1), pari: true, b: S.libero(spingi(fy, Fmorso), true) });
    if (su.length && giu.length) { const t = spingi(su, Fmorso / 2), u = spingi(giu, Fmorso / 2); for (let i = 0; i < S.D; i++) t[i] += u[i]; out.push({ nome: "morso dall'alto " + (q + 1), pari: true, b: S.libero(t, true) }); } }
  return { lista: out, Fm, Fpreda, Fmorso, hill: st.hill, molle: Float64Array.from(indici, (q) => d[q] ** 2 * (V.Em * d[q] + (V.sigma0 / V.eps0) * P[2][q] + V.Es * P[3][q])) };
}

/** I carichi di chi sta fermo: la corrente da quattro lati (creatura.js: Uc sul corpo), ciascuna col peso in acqua. Il piede è fisso al fondo.
 *  Resistenza: ½ρU²·A·Cd(Re), Cd della sfera (Clift e Gauvin 1971 [R]), A la sezione vista dalla corrente; spinge sulle facce che la ricevono, in parti uguali (scelta).
 *  Peso: (ρ carne − ρ acqua)·g per cella, verso il fondo. I muscoli di chi sta fermo non sono un carico qui: pompano acqua, non tirano il corpo (scelta, da rivedere). */
export function carichiFermo(C, S, V = VITA) {
  const { nx, ny, nz, h, celle, cella, R0 } = C, rho = RHO.acqua, nu = 1e-6, U = V.Uc, Re = (U * 2 * R0) / nu, Cd = (24 / Re) * (1 + 0.15 * Re ** 0.687) + 0.42 / (1 + 42500 * Re ** -1.16), out = [], passo = [1, nx, nx * ny], dim = [nx, ny, nz];
  const acqua = (c, a, s) => { const p = c[a] + s; if (p < 0 || p >= dim[a]) return !(a === 2 && p < 0); return cella[(c[2] * ny + c[1]) * nx + c[0] + s * passo[a]] < 0; };
  const peso = S.f64(), w = (RHO.carne - rho) * 9.81 * h ** 3; for (let e = 0; e < S.M; e++) for (let n = 0; n < 8; n++) peso[3 * S.con[8 * e + n] + 2] -= w / 8;
  for (const [a, s, nome] of [[0, 1, 'corrente da davanti'], [0, -1, 'corrente da dietro'], [1, 1, 'corrente da destra'], [1, -1, 'corrente da sinistra']]) {
    const facce = [], ombra = new Set(); celle.forEach((c, e) => { if (acqua(c, a, -s)) facce.push([e, a, -s]); ombra.add(a ? c[0] + ',' + c[2] : c[1] + ',' + c[2]); });
    const F = 0.5 * rho * U * U * ombra.size * h * h * Cd, t = peso.slice(); for (const [e] of facce) for (let n = 0; n < 8; n++) if (((n >> a) & 1) === (s > 0 ? 0 : 1)) t[3 * S.con[8 * e + n] + a] += (s * F) / facce.length / 4;
    out.push({ nome, pari: true, b: S.libero(t, true), F }); }
  const { d, P, indici } = C; return { lista: out, Fm: 0, Fpreda: 0, Fmorso: 0, Re, Cd, Fcorrente: out[0].F, peso: w * S.M, molle: Float64Array.from(indici, (q) => d[q] ** 2 * (V.Em * d[q] + (V.sigma0 / V.eps0) * P[2][q] + V.Es * P[3][q])) };
}

/** Deposita l'osso. → { C, S, osso (densità per cella), storia, L (carichi), nuoto0 (deformazione del nuoto senza osso) } */
export function ossifica(b, o = {}) {
  const C = leggi(b, o.volte ?? 1), S = solido(C), L = C.intero ? carichiFermo(C, S) : carichi(C, S), { M } = S, ro = new Float64Array(M).fill(OSSO.avvio), E = new Float64Array(M), k = (OSSO.E * OSSO.eps ** 2) / 2 / OSSO.rho, e = new Float64Array(M), st = new Float64Array(M), fr = new Float64Array(M), U = L.lista.map(() => S.f64()), storia = [], giri = o.giri ?? 40;
  const lavoro = (b_, u) => { let s = 0; for (let i = 0; i < S.D; i++) s += b_[i] * u[i]; return s; }, nuoto0 = new Float64Array(M); let piega0 = 0, lam = o.lambda ?? 1e4, grasso = null; const giroGrasso = o.giroGrasso ?? 30, sforzo = new Float64Array(M);
  { const sol = [S.fattorizza(L.molle, false), S.fattorizza(L.molle, true)]; L.lista.forEach((c, q) => { if (!c.nuoto) return; sol[+c.pari](c.b, U[q]); if (!c.pari) piega0 += lavoro(c.b, U[q]); S.energia(U[q], e); for (let i = 0; i < M; i++) nuoto0[i] += e[i]; }); } for (let i = 0; i < M; i++) nuoto0[i] = Math.sqrt(nuoto0[i]); // deformazione equivalente, i due istanti insieme
  // quanto deve piegarsi: ampiezza laterale della trave di creatura.js / ampiezza 3D del corpo senza osso, tolta la parte rigida
  const lin = (A) => { const N = A.length, mx = (N - 1) / 2, my = A.reduce((s, x) => s + x, 0) / N; let p = 0, q = 0; A.forEach((y, i) => { p += (i - mx) * (y - my); q += (i - mx) ** 2; }); return A.reduce((s, y, i) => s + (y - my - (p / q) * (i - mx)) ** 2, 0); };
  let nt = 0, nf = 0; L.lista.forEach((c, q) => { if (c.pari) return; const a = new Float64Array(C.nx + 1), n = a.slice(), v = C.nx / b.n[0], X = [], Y = []; S.nodi.forEach((p, z) => { a[p[0]] += U[q][3 * z + 1]; n[p[0]]++; }); for (let i = 1; i < C.nx; i++) if (n[i]) { const x = i / v - 0.5, g = Math.max(0, Math.min(b.n[0] - 2, Math.floor(x))); X.push(a[i] / n[i]); Y.push(c.H[g] + (x - g) * (c.H[g + 1] - c.H[g])); } nf += lin(X); nt += lin(Y); });
  const serve = nf ? Math.min(1, Math.sqrt(nt / nf)) : 1, u0 = U.map((u) => u.slice());
  for (let t = 0; t < giri; t++) {
    for (let i = 0; i < M; i++) E[i] = L.molle[i] * (1 - ro[i]) + OSSO.E * ro[i] ** OSSO.p; st.fill(0); fr.fill(0); sforzo.fill(0); let res = 0, piega = 0;
    const sol = [S.fattorizza(E, false), S.fattorizza(E, true)]; L.lista.forEach((c, q) => { sol[+c.pari](c.b, U[q]); res = Math.max(res, U[q].residuo); S.energia(U[q], e); if (!c.pari) piega += lavoro(c.b, U[q]); for (let i = 0; i < M; i++) { const s = (OSSO.E * ro[i] ** (OSSO.p - 1) * e[i]) / 2 / OSSO.rho; if (c.pari) { st[i] = Math.max(st[i], s); sforzo[i] = Math.max(sforzo[i], L.molle[i] * e[i]); } else fr[i] += s; } });
    const resta = piega0 ? piega / piega0 : 1; lam = Math.max(1e-3, Math.min(1e9, lam * Math.max(0.6, Math.min(1.7, (serve / resta) ** (t < 25 ? 1 : 0.5)))));
    let V = 0, dV = 0; const passo = t < 38 ? 2 : 1 + 1 / (1 + (t - 38) / 6); for (let i = 0; i < M; i++) { const g = Math.max(1e-9, (st[i] - lam * fr[i]) / k), n = Math.max(OSSO.min, Math.min(1, ro[i] * Math.max(1 / passo, Math.min(passo, g ** 0.5)))); dV += Math.abs(n - ro[i]); ro[i] = n; V += n; }
    if (t === giroGrasso && !C.intero) { // galleggiare serve a chi nuota: chi è attaccato regge il peso col piede
      grasso = ingrassa(C, ro, sforzo); for (let i = 0; i < M; i++) L.molle[i] = (1 - grasso.grasso[i]) * L.molle[i] + grasso.grasso[i] * RHO.Egrasso; }
    storia.push({ V: C.mezzo * V * C.h ** 3, d: dV / V, res, resta, lam }); o.vedi?.(t, storia.at(-1), S.giri); if (t > giroGrasso + 8 && dV / V < 0.01 && Math.abs(resta / serve - 1) < 0.1) break; }
  return { C, S, L, osso: ro, grasso, storia, serve, stimolo: st, freno: fr, k, nuoto0, u0, U, molle: L.molle };
}

/** IL GRASSO DOVE IL SOSTEGNO NON SERVE: quanto basta perché il corpo pesi come l'acqua (Archimede), nelle celle di sostegno meno sforzate.
 *  ordine: sforzo del tessuto per cella. → { grasso: quota per cella, volume [m³], eccesso [kg] che resta } */
export const RHO = Object.freeze({ grasso: 900.7, carne: 1050, acqua: 1000, Egrasso: 3e4 }); // kg/m³ come anatomia.js; Pa, tessuto adiposo come il tessuto molle di creatura.js (scelta)
export function ingrassa(C, osso, ordine) {
  const v = (C.mezzo ?? 2) * C.h ** 3, M = C.celle.length, g = new Float64Array(M); let peso = 0; for (let e = 0; e < M; e++) peso += v * ((1 - osso[e]) * (RHO.carne - RHO.acqua) + osso[e] * (OSSO.rho - RHO.acqua)); const lista = [...g.keys()].sort((a, b) => ordine[a] - ordine[b]); let V = 0;
  for (const e of lista) { if (peso <= 0) break; const q = C.indici[e], s = Math.min(1 - osso[e], C.P[3][q] / Math.max(0.5, C.d[q])), m = v * (RHO.carne - RHO.grasso), x = Math.min(s, peso / m); g[e] = x; V += x * v; peso -= x * m; }
  return { grasso: g, volume: V, eccesso: peso };
}

/** I NERVI: portano il comando dal punto che vede la preda ai muscoli. → { vede (cella), rami: [[cella a, cella b, quota dei muscoli servita]], assone [m], raggio(q) [m], ritardo [s] }
 *  · Dove si vede: fra le celle di pelle con la preda in vista, quella da cui si arriva prima ai muscoli.
 *  · Il percorso si adatta: un tratto usato si ingrossa, uno inutile sparisce (Bohn e Magnasco 2007 [R]). Costo ∝ quota^g: fra il solo volume degli assoni (1) e la sola guaina (0,5) (scelta g = 0,75).
 *  · Lo spessore: il comando deve arrivare entro un decimo di battito dello scatto; velocità ≈ 1 m/s·√(d/µm) senza mielina [R]; un assone ogni 10 fibre da 50 µm × 1 mm (scelta). */
export const NERVO = Object.freeze({ g: 0.75, ritardo: 0.1, fibre: 10, fibra: PIq(50e-6) * 1e-3, vel: 1e3 }); // vel: m/s per √m
function PIq(d) { return (Math.PI * d * d) / 4; }
export function innerva(C, V = VITA) {
  const { nx, ny, nz, h, celle, cella, indici, P, d, R0, b } = C, M = celle.length, passo = [1, nx, nx * ny], dim = [nx, ny, nz], lati = [], vic = Array.from({ length: M }, () => []);
  celle.forEach((c, e) => { for (let a = 0; a < 3; a++) if (c[a] < dim[a] - 1) { const f = cella[indici[e] + passo[a]]; if (f >= 0) { vic[e].push([f, lati.length]); vic[f].push([e, lati.length]); lati.push([e, f]); } } });
  const mus = Float64Array.from(indici, (q) => d[q] * P[2][q]), tot = mus.reduce((a, x) => a + x, 0); // distanza media dai muscoli: somma di larghezze da ogni cella con muscolo, pesata
  const x0 = Math.min(...celle.map((c) => c[0])), preda = [x0 - (V.rd * R0) / h, 0, nz / 2], pieno = (x, y, z) => { const i = Math.floor(x), j = Math.floor(Math.abs(y)), k = Math.floor(z); return i >= 0 && i < nx && j < ny && k >= 0 && k < nz && cella[(k * ny + j) * nx + i] >= 0; };
  const pelle = []; celle.forEach((c, e) => { if (vic[e].length === 6 - (c[1] ? 0 : 1)) return; const p = [c[0] + 0.5, c[1] + 0.5, c[2] + 0.5], v = preda.map((x, i) => x - p[i]), l = Math.hypot(...v); for (let t = 1; t < Math.min(l, nx); t += 0.5) if (pieno(...p.map((x, i) => x + (v[i] / l) * t))) return; const libera = [[1, 1], [2, 1], [2, -1]].some(([z, s]) => { const g = [...c]; for (g[z] += s; g[z] >= 0 && g[z] < dim[z]; g[z] += s) if (cella[(g[2] * ny + g[1]) * nx + g[0]] >= 0) return false; return true; }); if (libera) pelle.push(e); }); // non in gola: lì il cibo copre la vista
  const dist = new Float64Array(M); for (let m = 0; m < M; m++) { if (mus[m] < 0.2) continue; const D = new Int32Array(M).fill(-1), coda = [m]; D[m] = 0; for (let a = 0; a < coda.length; a++) for (const [f] of vic[coda[a]]) if (D[f] < 0) { D[f] = D[coda[a]] + 1; coda.push(f); } for (const e of pelle) dist[e] += mus[m] * (D[e] < 0 ? 1e6 : D[e]); }
  let vede = pelle[0]; for (const e of pelle) if (dist[e] < dist[vede] - 1e-9) vede = e;
  // rete che si adatta
  const F = lati.length, q = Float64Array.from(mus, (x) => -x / tot), c = new Float64Array(F).fill(1), u = new Float64Array(M), Q = new Float64Array(F); q[vede] += 1; const r = new Float64Array(M), z = r.slice(), p = r.slice(), w = r.slice(), dia = r.slice(), per = (x, y) => { y.fill(0); for (let f = 0; f < F; f++) { const [a, e] = lati[f], t = c[f] * (x[a] - x[e]); y[a] += t; y[e] -= t; } };
  for (let giro = 0; giro < 120; giro++) { dia.fill(1e-30); for (let f = 0; f < F; f++) { dia[lati[f][0]] += c[f]; dia[lati[f][1]] += c[f]; } per(u, w); let rz = 0; for (let i = 0; i < M; i++) { r[i] = q[i] - w[i]; p[i] = z[i] = r[i] / dia[i]; rz += r[i] * z[i]; } for (let it = 0; it < 4000 && rz > 1e-16; it++) { per(p, w); let pw = 0; for (let i = 0; i < M; i++) pw += p[i] * w[i]; const a = rz / pw; let n = 0; for (let i = 0; i < M; i++) { u[i] += a * p[i]; r[i] -= a * w[i]; z[i] = r[i] / dia[i]; n += r[i] * z[i]; } const be = n / rz; rz = n; for (let i = 0; i < M; i++) p[i] = z[i] + be * p[i]; }
    let cam = 0; for (let f = 0; f < F; f++) { Q[f] = c[f] * (u[lati[f][0]] - u[lati[f][1]]); const n = Math.max(1e-9, 0.5 * c[f] + 0.5 * Math.abs(Q[f]) ** (2 - NERVO.g)); cam += Math.abs(n - c[f]); c[f] = n; } if (cam < 1e-6) break; }
  const rami = lati.map(([a, e], f) => [a, e, Math.abs(Q[f])]).filter((x) => x[2] > 2e-3); let lungo = 0; { const D = new Float64Array(M).fill(-1), coda = [vede], R = new Map(); for (const [a, e] of rami) { if (!R.has(a)) R.set(a, []); if (!R.has(e)) R.set(e, []); R.get(a).push(e); R.get(e).push(a); } D[vede] = 0; for (let i = 0; i < coda.length; i++) for (const f of R.get(coda[i]) ?? []) if (D[f] < 0) { D[f] = D[coda[i]] + h; lungo = Math.max(lungo, D[f]); coda.push(f); } }
  const tempo = NERVO.ritardo / b.Hzf, vel = lungo / tempo, assone = (vel / NERVO.vel) ** 2, numero = (tot * h ** 3) / NERVO.fibra / NERVO.fibre; // per lato
  return { vede, pelle, rami, lungo, velocita: vel, assone, numero, raggio: (x) => Math.sqrt((numero * x * PIq(assone)) / 0.6 / Math.PI), ritardo: tempo };
}

/** TENDINI E CARTILAGINE: il sostegno prende la forma degli sforzi che sente (Pauwels 1960, Carter 1988 [R]).
 *  · Tirato → fibre di collagene; compresso → cartilagine. Conta il carico più forte di ogni tipo, muscoli in azione compresi.
 *  · Un tendine parte da dove il muscolo finisce e segue la direzione in cui il tessuto è più tirato, finché trova osso o la trazione si perde.
 *  · Spessore: la forza di quelle fibre muscolari / lo sforzo a cui lavora un tendine.
 *  r: uscita di ossifica. → { trazione, pressione [Pa], cartilagine, fibroso (quote del sostegno), tendini: [{ punti (maglie), da (cella), ancora, forza [N], diametro [m] }] } */
export const TENDINE = Object.freeze({ sigma: 13e6, muscolo: 0.3, lamina: 4e-6, perde: 0.1 }); // Pa: sforzo tipico dei tendini (Ker et al. 1988 [R]); quota che fa di una maglia un muscolo, spessore d'osso che regge un attacco [m], quota di trazione sotto cui il tendine si sfrangia (scelte)
export function autovettore(s) { // asse della trazione più forte di [xx, yy, zz, yz, xz, xy] → [valore, asse]; Jacobi
  const a = [[s[0], s[5], s[4]], [s[5], s[1], s[3]], [s[4], s[3], s[2]]], v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let g = 0; g < 12; g++) for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) { if (Math.abs(a[p][q]) < 1e-300) continue; const t = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]), c = Math.cos(t), n = Math.sin(t); for (let k = 0; k < 3; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - n * y; a[k][q] = n * x + c * y; } for (let k = 0; k < 3; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - n * y; a[q][k] = n * x + c * y; } for (let k = 0; k < 3; k++) { const x = v[k][p], y = v[k][q]; v[k][p] = c * x - n * y; v[k][q] = n * x + c * y; } }
  const m = [0, 1, 2].reduce((x, y) => (a[y][y] > a[x][x] ? y : x)); return [a[m][m], [v[0][m], v[1][m], v[2][m]]];
}
export function tessuti(r, V = VITA) {
  const { C, S, L, osso, molle, U } = r, { nx, ny, nz, h, celle, cella, indici, P, ac, d } = C, M = celle.length, l = OSSO.nu / ((1 + OSSO.nu) * (1 - 2 * OSSO.nu)), m = 1 / (2 * (1 + OSSO.nu)), E = Float64Array.from(molle, (x, e) => x * (1 - osso[e]) + OSSO.E * osso[e] ** OSSO.p);
  const sforzo = (u) => { const T = new Float64Array(6 * M); for (let e = 0; e < M; e++) { const g = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let n = 0; n < 8; n++) { const a = 3 * S.con[8 * e + n], s = [n & 1 ? 1 : -1, (n >> 1) & 1 ? 1 : -1, n >> 2 ? 1 : -1]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g[i][j] += (u[a + i] * s[j]) / 4 / h; } const t = l * (g[0][0] + g[1][1] + g[2][2]), k = E[e]; T.set([k * (t + 2 * m * g[0][0]), k * (t + 2 * m * g[1][1]), k * (t + 2 * m * g[2][2]), k * m * (g[1][2] + g[2][1]), k * m * (g[0][2] + g[2][0]), k * m * (g[0][1] + g[1][0])], 6 * e); } return T; };
  const trazione = new Float64Array(M), pressione = new Float64Array(M), attivo = Float64Array.from(indici, (q) => V.sigma0 * L.hill * d[q] ** 2 * P[2][q]), forte = { v: new Float64Array(M), T: new Float64Array(6 * M) };
  const conta = (T) => { for (let e = 0; e < M; e++) { trazione[e] = Math.max(trazione[e], autovettore(T.subarray(6 * e, 6 * e + 6))[0]); pressione[e] = Math.max(pressione[e], -(T[6 * e] + T[6 * e + 1] + T[6 * e + 2]) / 3); } }, stati = [];
  for (let z = 0; z < 2; z++) { const a = sforzo(U[2 * z]), b = sforzo(U[2 * z + 1]); for (const s of [1, -1]) { const T = Float64Array.from(a, (x, i) => s * x + b[i]), f = ac[z]; for (let e = 0; e < M; e++) T[6 * e] += attivo[e] * (Math.abs(f[indici[e]]) + s * f[indici[e]]); conta(T); stati.push({ T, z, s }); } } // specchio: il fianco opposto è lo stesso fianco con la parte dispari cambiata di segno
  L.lista.forEach((c, q) => { if (!c.nuoto) conta(sforzo(U[q])); });
  const cartilagine = new Float64Array(M), fibroso = new Float64Array(M); for (let e = 0; e < M; e++) { const s = Math.max(0, Math.min(1, P[3][indici[e]] / Math.max(0.5, d[indici[e]])) - (r.grasso?.grasso[e] ?? 0)), t = trazione[e] / (trazione[e] + pressione[e] || 1); fibroso[e] = s * t; cartilagine[e] = s * (1 - t); }
  const muscolo = (i, j, k) => { const e = i < 0 || i >= nx ? -1 : cella[(k * ny + j) * nx + i]; return e >= 0 && P[2][indici[e]] >= TENDINE.muscolo; }, tendini = [];
  const in_ = (p) => { const i = Math.floor(p[0]), j = Math.floor(Math.abs(p[1])), k = Math.floor(p[2]); return i < 0 || i >= nx || j >= ny || k < 0 || k >= nz ? -1 : cella[(k * ny + j) * nx + i]; };
  const campo = (T, p) => { const o = [0, 0, 0, 0, 0, 0], f = p.map((x) => Math.floor(x - 0.5)); let t = 0; for (let n = 0; n < 8; n++) { const g = [n & 1, (n >> 1) & 1, n >> 2], c = f.map((x, z) => x + g[z] + 0.5), e = in_(c); if (e < 0) continue; const w = g.reduce((a, x, z) => a * (1 - Math.abs(p[z] - c[z])), 1), sp = c[1] < 0 ? -1 : 1; t += w; for (let z = 0; z < 6; z++) o[z] += w * T[6 * e + z] * (z === 3 || z === 5 ? sp : 1); } return o.map((x) => x / (t || 1)); };
  celle.forEach(([i, j, k], e) => { if (!muscolo(i, j, k)) return; const q = indici[e], st = stati.reduce((a, b) => { const f = (s) => Math.abs(ac[s.z][q]) + s.s * ac[s.z][q]; return f(b) > f(a) ? b : a; }); for (const verso of [-1, 1]) { if (muscolo(i + verso, j, k)) continue; let p = [i + 0.5 + 0.5 * verso, j + 0.5, k + 0.5], dir = [verso, 0, 0], ancora = 'tessuto'; const punti = [[i + 0.5, j + 0.5, k + 0.5], p]; if (in_([p[0] + 0.1 * verso, p[1], p[2]]) < 0) ancora = 'pelle'; let s0 = attivo[e];
      if (ancora !== 'pelle') for (let g = 0; g < 200; g++) { const [s1, v] = autovettore(campo(st.T, p)), w = v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2] < 0 ? -0.25 : 0.25; if (s1 < TENDINE.perde * s0) break; dir = v.map((x) => x * Math.sign(w)); p = p.map((x, z) => x + dir[z] * 0.25); const c = in_(p); if (c < 0) { ancora = 'pelle'; break; } punti.push(p); if (osso[c] * h > TENDINE.lamina) { ancora = 'osso'; break; } if (cartilagine[c] > 0.5) ancora = 'cartilagine'; else if (ancora === 'cartilagine') ancora = 'tessuto'; }
      const forza = 2 * V.sigma0 * L.hill * d[q] ** 2 * P[2][q] * h * h; tendini.push({ punti, da: e, ancora, forza, diametro: Math.sqrt((4 * forza) / TENDINE.sigma / Math.PI) }); } });
  return { trazione, pressione, cartilagine, fibroso, tendini };
}
