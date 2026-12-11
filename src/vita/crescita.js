// crescita.js — L'OSSO SI DEPOSITA NEL CORPO GIÀ FORMATO, DOVE GLI SFORZI LO CHIEDONO. Dossier: research_notes/Vita/24_creatura.md, passo 5.
//
// Parte dal corpo di creatura.js (forma, muscoli, nuotata). Nessun osso, vertebra, cranio o costola nel codice: solo tessuto, forze e una regola locale.
//  · ELASTICITÀ 3D: elementi finiti a 8 nodi sulle maglie piene di mezzo corpo. Carichi pari e dispari rispetto allo specchio si risolvono a parte.
//  · CARICHI: (a) lo scatto: ogni muscolo tira lungo x con la sua fase, e l'acqua risponde con la forza della trave di creatura.js; (b) la preda che si dibatte in gola; (c) il morso di un predatore, sui fianchi e dall'alto, in più punti.
//    Le forze non sono numeri messi a mano: la preda è fatta come chi la mangia, in scala (raggio rp); il predatore sta a lui come lui alla preda.
//  · REGOLA LOCALE (Huiskes et al. 2000 [R]; stessa idea di osso.js): ogni punto confronta l'energia per massa d'osso con quella di riferimento. Di più, aggiunge; di meno, toglie. Conta il carico più forte (Rubin e Lanyon 1984 [R]).
//  · L'OSSO NON DEVE FERMARE LA NUOTATA: un osso che si oppone alla piega laterale perde valore in proporzione all'energia che le ruba. Il prezzo λ, uno per tutto il corpo, sale finché resta almeno la quota `piega` del movimento.
import { mondo, VITA } from './creatura.js';

export const OSSO = Object.freeze({
  E: 17e9, rho: 2000, p: 3, // Pa, kg/m³ (Currey 2002, come corpi.js); rigidità ∝ densità³ (Carter e Hayes 1977)
  eps: 2.5e-3, // deformazione di picco a cui l'osso sta in equilibrio: 2.000–3.000 µε in tutti i vertebrati misurati (Rubin e Lanyon 1984 [R])
  nu: 0.4, // Poisson, uno per tutto: fra osso (0,3) e tessuto molle (~0,5) (scelta)
  piega: 0.8, // quota della piega laterale che deve restare rispetto al corpo senza osso (scelta)
  min: 0.01, avvio: 0.05, // densità relativa: residuo, partenza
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
export function solido({ nx, ny, nz, celle, h, nu = OSSO.nu }) {
  const { K, Gx } = cubo(nu), id = new Int32Array((nx + 1) * (ny + 1) * (nz + 1)).fill(-1), nodi = [], M = celle.length, con = new Int32Array(8 * M); let n = 0;
  celle.forEach(([i, j, k], e) => { for (let q = 0; q < 8; q++) { const a = i + (q & 1), b = j + ((q >> 1) & 1), c = k + (q >> 2), z = (c * (ny + 1) + b) * (nx + 1) + a; if (id[z] < 0) { id[z] = n++; nodi.push([a, b, c]); } con[8 * e + q] = id[z]; } });
  const D = 3 * n, f64 = () => new Float64Array(D), massa = new Float64Array(n); for (let q = 0; q < 8 * M; q++) massa[con[q]] += 0.125;
  const blocco = (pari) => { const b = new Uint8Array(D); nodi.forEach((p, q) => { if (p[1]) return; if (pari) b[3 * q + 1] = 1; else b[3 * q] = b[3 * q + 2] = 1; }); return b; }, BL = [blocco(false), blocco(true)]; // specchio: dispari (il corpo si piega di lato) e pari
  const ue = new Float64Array(24), fe = new Float64Array(24);
  const per = (E, u, y, bl) => { y.fill(0); for (let e = 0; e < M; e++) { for (let q = 0; q < 8; q++) { const a = 3 * con[8 * e + q]; ue[3 * q] = u[a]; ue[3 * q + 1] = u[a + 1]; ue[3 * q + 2] = u[a + 2]; } const s = E[e] * h; for (let r = 0; r < 24; r++) { let t = 0; const R = 24 * r; for (let c = 0; c < 24; c++) t += K[R + c] * ue[c]; fe[r] = t * s; } for (let q = 0; q < 8; q++) { const a = 3 * con[8 * e + q]; y[a] += fe[3 * q]; y[a + 1] += fe[3 * q + 1]; y[a + 2] += fe[3 * q + 2]; } } for (let i = 0; i < D; i++) if (bl[i]) y[i] = 0; };
  // corpo libero nell'acqua: ciò che resta di forza e momento lo prende l'inerzia
  const rigidi = [false, true].map((pari) => { const c = [0, 0, 0]; let t = 0; nodi.forEach((p, q) => { t += massa[q]; p.forEach((x, z) => (c[z] += massa[q] * x)); }); const V = [0, 1, 2, 3].slice(0, 3).map(() => f64()); nodi.forEach((p, q) => { const x = p[0] - c[0] / t, y = p[1], z = p[2] - c[2] / t; if (pari) { V[0][3 * q] = 1; V[1][3 * q + 2] = 1; V[2][3 * q] = z; V[2][3 * q + 2] = -x; } else { V[0][3 * q + 1] = 1; V[1][3 * q] = -y; V[1][3 * q + 1] = x; V[2][3 * q + 1] = -z; V[2][3 * q + 2] = y; } });
    const pm = (a, b) => { let s = 0; for (let q = 0; q < n; q++) s += massa[q] * (a[3 * q] * b[3 * q] + a[3 * q + 1] * b[3 * q + 1] + a[3 * q + 2] * b[3 * q + 2]); return s; }; V.forEach((v, i) => { for (let j = 0; j < i; j++) { const s = pm(v, V[j]); for (let q = 0; q < D; q++) v[q] -= s * V[j][q]; } const s = Math.sqrt(pm(v, v)); for (let q = 0; q < D; q++) v[q] /= s; }); return V; });
  const libero = (b, pari) => { for (const v of rigidi[+pari]) { let s = 0; for (let q = 0; q < D; q++) s += v[q] * b[q]; for (let q = 0; q < D; q++) b[q] -= s * massa[(q / 3) | 0] * v[q]; } const bl = BL[+pari]; for (let q = 0; q < D; q++) if (bl[q]) b[q] = 0; return b; };
  const dia = f64(), r = f64(), z = f64(), p = f64(), w = f64(); let giri = 0;
  function risolvi(E, b, pari, u = f64(), tol = 1e-5, max = 20000) { // gradiente coniugato, precondizionatore diagonale
    const bl = BL[+pari], dot = (a, c) => { let s = 0; for (let i = 0; i < D; i++) s += a[i] * c[i]; return s; }; dia.fill(0); for (let e = 0; e < M; e++) for (let q = 0; q < 8; q++) for (let d = 0; d < 3; d++) dia[3 * con[8 * e + q] + d] += E[e] * h * K[(3 * q + d) * 25];
    per(E, u, w, bl); for (let i = 0; i < D; i++) { r[i] = bl[i] ? 0 : b[i] - w[i]; z[i] = r[i] / dia[i]; p[i] = z[i]; } let rz = dot(r, z); const nb = Math.sqrt(dot(b, b)); let it = 0; for (; it < max && Math.sqrt(dot(r, r)) > tol * nb; it++) { per(E, p, w, bl); const a = rz / dot(p, w); for (let i = 0; i < D; i++) { u[i] += a * p[i]; r[i] -= a * w[i]; z[i] = r[i] / dia[i]; } const q = rz; rz = dot(r, z); const be = rz / q; for (let i = 0; i < D; i++) p[i] = z[i] + be * p[i]; } giri += it; u.residuo = Math.sqrt(dot(r, r)) / nb; return u; }
  /** e(u): per cella, uᵀK₁u / volume = 2 × energia di deformazione per unità di E. */
  const energia = (u, v = new Float64Array(M)) => { for (let e = 0; e < M; e++) { for (let q = 0; q < 8; q++) for (let d = 0; d < 3; d++) ue[3 * q + d] = u[3 * con[8 * e + q] + d]; let s = 0; for (let a = 0; a < 24; a++) { let t = 0; for (let c = 0; c < 24; c++) t += K[24 * a + c] * ue[c]; s += t * ue[a]; } v[e] = s / h / h; } return v; };
  /** forze nodali di una tensione attiva s[e] lungo x */
  const tira = (s, b = f64()) => { for (let e = 0; e < M; e++) for (let q = 0; q < 8; q++) b[3 * con[8 * e + q]] -= s[e] * Gx[q] * h * h; return b; };
  return { n, M, D, nodi, con, f64, per, libero, risolvi, energia, tira, BL, get giri() { return giri; } };
}

/** Riduce il corpo alle celle piene; con volte = 2 ogni maglia diventa 8, interpolando i campi. */
export function leggi(b, volte = 1) {
  const [X, Y, Z] = b.n, nx = X * volte, ny = Y * volte, nz = Z * volte, h = b.h / volte, N = nx * ny * nz, at = (A, i, j, k) => A[(Math.max(0, Math.min(Z - 1, k)) * Y + Math.max(0, Math.min(Y - 1, j < 0 ? -1 - j : j))) * X + Math.max(0, Math.min(X - 1, i))];
  const fino = (A, s) => { const o = new Float64Array(N); for (let c = 0; c < N; c++) { const p = [c % nx, ((c / nx) | 0) % ny, (c / (nx * ny)) | 0].map((x) => (x + 0.5) / volte - 0.5), f = p.map(Math.floor); let t = 0; for (let q = 0; q < 8; q++) { const e = [q & 1, (q >> 1) & 1, q >> 2]; t += e.reduce((w, x, z) => w * (x ? p[z] - f[z] : 1 - p[z] + f[z]), 1) * at(A, f[0] + e[0], f[1] + e[1], f[2] + e[2]); } o[c] = t / s; } return o; };
  const d = fino(b.d, 100), P = b.P.map((a) => fino(a, 100)), ac = b.fase.map((a) => fino(a, 30)), celle = [], cella = new Int32Array(N).fill(-1);
  // solo il pezzo principale
  const v = new Uint8Array(N); let migliore = []; for (let s = 0; s < N; s++) { if (v[s] || d[s] < 0.5) continue; const c = [s]; v[s] = 1; for (let a = 0; a < c.length; a++) { const q = c[a], i = q % nx, j = ((q / nx) | 0) % ny, k = (q / (nx * ny)) | 0; for (const [ok, w] of [[i > 0, q - 1], [i < nx - 1, q + 1], [j > 0, q - nx], [j < ny - 1, q + nx], [k > 0, q - nx * ny], [k < nz - 1, q + nx * ny]]) if (ok && !v[w] && d[w] >= 0.5) { v[w] = 1; c.push(w); } } if (c.length > migliore.length) migliore = c; }
  migliore.sort((a, c) => a - c).forEach((c, e) => { cella[c] = e; celle.push([c % nx, ((c / nx) | 0) % ny, (c / (nx * ny)) | 0]); });
  return { nx, ny, nz, h, d, P, ac, celle, cella, indici: migliore, R0: b.raggio ?? 3e-3, b };
}

/** I carichi: [{ nome, pari, b (forze nodali), nuoto }]. */
export function carichi(C, S, V = VITA) {
  const { nx, ny, nz, h, celle, indici, P, ac, d, R0, b, cella } = C, out = [], W = mondo({ nx: b.n[0], ny: b.n[1], nz: b.n[2], h: b.h, V, R0 }), F = b.P.map((a) => Float64Array.from(a, (x) => x / 100)), rho = W.f64(); for (const f of F) for (let i = 0; i < W.N; i++) rho[i] += f[i];
  const s = W.nuoto(rho, F[2], F[3], b.fase.map((a) => Float64Array.from(a, (x) => x / 30)), b.Hzf, 1), st = s.st, N0 = b.n[0], volte = nx / N0, per = new Float64Array(nx); for (const c of celle) per[c[0]]++;
  const att = (f) => Float64Array.from(indici, (q) => V.sigma0 * st.hill * d[q] ** 2 * P[2][q] * f(ac[0][q], ac[1][q]));
  for (let z = 0; z < 2; z++) { // due istanti del battito; metà del muscolo pari, metà dispari: tira un lato per volta
    const H = s.H[z], Ho = s.H[1 - z], g = z ? -1 : 1, mom = z ? st.Mi : st.Mr, K = (v, i) => (v[i - 1] - 2 * v[i] + v[i + 1]) / b.h ** 2, m = new Float64Array(N0); for (let i = 1; i < N0 - 1; i++) m[i] = st.EI[i] * (K(H, i) - V.delta * g * K(Ho, i)) - mom[i]; // momento interno meno quello dei muscoli
    const q = new Float64Array(N0); for (let i = 1; i < N0 - 1; i++) { q[i - 1] += m[i] / b.h; q[i] -= (2 * m[i]) / b.h; q[i + 1] += m[i] / b.h; } // forza dell'acqua e dell'inerzia su ogni fetta, corpo intero
    const a = S.tira(att((x, y) => (z ? y : x) / 2)), forza = S.f64(); for (let e = 0; e < S.M; e++) { const i = celle[e][0], f = q[(i / volte) | 0] / volte / 2 / per[i]; for (let n = 0; n < 8; n++) forza[3 * S.con[8 * e + n] + 1] += f / 8; }
    for (let i = 0; i < S.D; i++) a[i] = a[i] + forza[i] / 1; out.push({ nome: 'scatto ' + (z + 1), pari: false, nuoto: true, b: S.libero(a, false), H });
    out.push({ nome: 'schiaccia ' + (z + 1), pari: true, nuoto: true, b: S.libero(S.tira(att((x, y) => Math.abs(z ? y : x) / 2)), true) }); }
  // forza di tutta la muscolatura: la sezione più grande
  const sez = new Float64Array(nx); for (const q of indici) sez[q % nx] += 2 * h * h * d[q] ** 2 * P[2][q]; const Fm = V.sigma0 * Math.max(...sez), Fpreda = Fm * V.rp ** 2, Fmorso = Fm / V.rp ** 2;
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

/** Deposita l'osso. → { C, S, osso (densità per cella), storia, L (carichi), nuoto0 (deformazione del nuoto senza osso) } */
export function ossifica(b, o = {}) {
  const C = leggi(b, o.volte ?? 1), S = solido(C), L = carichi(C, S), { M } = S, ro = new Float64Array(M).fill(OSSO.avvio), E = new Float64Array(M), k = (OSSO.E * OSSO.eps ** 2) / 2 / OSSO.rho, e = new Float64Array(M), st = new Float64Array(M), fr = new Float64Array(M), U = L.lista.map(() => S.f64()), storia = [], giri = o.giri ?? 40;
  const lavoro = (b_, u) => { let s = 0; for (let i = 0; i < S.D; i++) s += b_[i] * u[i]; return s; }, nuoto0 = new Float64Array(M); let piega0 = 0, lam = o.lambda ?? 1;
  L.lista.forEach((c, q) => { if (!c.nuoto) return; S.risolvi(L.molle, c.b, c.pari, U[q]); if (!c.pari) piega0 += lavoro(c.b, U[q]); S.energia(U[q], e); for (let i = 0; i < M; i++) nuoto0[i] += e[i]; }); for (let i = 0; i < M; i++) nuoto0[i] = Math.sqrt(nuoto0[i]); // deformazione equivalente, i due istanti insieme
  const u0 = U.map((u) => u.slice());
  for (let t = 0; t < giri; t++) {
    for (let i = 0; i < M; i++) E[i] = L.molle[i] * (1 - ro[i]) + OSSO.E * ro[i] ** OSSO.p; st.fill(0); fr.fill(0); let res = 0, piega = 0;
    L.lista.forEach((c, q) => { S.risolvi(E, c.b, c.pari, U[q], o.tol ?? 1e-3, o.max ?? 8000); res = Math.max(res, U[q].residuo); S.energia(U[q], e); if (!c.pari) piega += lavoro(c.b, U[q]); for (let i = 0; i < M; i++) { const s = (OSSO.E * ro[i] ** (OSSO.p - 1) * e[i]) / 2 / OSSO.rho; if (c.pari) st[i] = Math.max(st[i], s); else fr[i] += s; } });
    const resta = piega / piega0; lam = Math.max(1e-3, Math.min(1e6, lam * Math.max(0.5, Math.min(2, (OSSO.piega / resta) ** 2))));
    let V = 0, dV = 0; const passo = t < 8 ? 2 : 1 + 1 / (1 + (t - 8) / 6); for (let i = 0; i < M; i++) { const g = Math.max(1e-9, (st[i] - lam * fr[i]) / k), n = Math.max(OSSO.min, Math.min(1, ro[i] * Math.max(1 / passo, Math.min(passo, g ** 0.25)))); dV += Math.abs(n - ro[i]); ro[i] = n; V += n; }
    storia.push({ V: 2 * V * C.h ** 3, d: dV / V, res, resta, lam }); o.vedi?.(t, storia.at(-1), S.giri); if (t > 12 && dV / V < 0.01 && resta > 0.95 * OSSO.piega) break; }
  return { C, S, L, osso: ro, storia, stimolo: st, freno: fr, k, nuoto0, u0, U, molle: L.molle };
}
