// osso.js — L'OSSO DOVE SERVE: rimodellamento guidato dal carico (prototipo 15, passo 3). Dossier: research_notes/Vita/15_zone_trasporto_organi.md.
//
// Nessuna forma d'osso scritta. Un pezzo di tessuto (lamina 2D in sforzo piano, elementi finiti bilineari Q4) ha in ogni elemento
// una densità relativa ρ ∈ [ρmin, 1] e rigidità E = Emax·ρ³ (Carter e Hayes 1977). Regola locale (Huiskes et al. 2000):
// ogni elemento sente lo stimolo S = Σⱼ e^{−dᵢⱼ/D}·Uⱼ/ρⱼ (U = densità d'energia di deformazione; la somma è la rete degli osteociti
// di portata D) e cambia densità con dρ/dt = τ·(S − k)/k: si mineralizza dove lo stimolo supera il riferimento, si riassorbe dove è
// sotto. k = stimolo medio iniziale (il tessuto parte al suo punto di equilibrio medio: dichiarato).
// Costanti indicative [da leggere]: D, τ, esponente 3.

/** Matrice di rigidità 8×8 di un elemento quadrato di lato h, spessore 1, E = 1, ν (sforzo piano), 2×2 punti di Gauss. */
function rigiditaQ4(h, nu, deformazionePiana = false) {
  const K = Array.from({ length: 8 }, () => new Float64Array(8)), g = 1 / Math.sqrt(3);
  const Dm = deformazionePiana ? (() => { const c = 1 / ((1 + nu) * (1 - 2 * nu)); return [[c * (1 - nu), c * nu, 0], [c * nu, c * (1 - nu), 0], [0, 0, c * (1 - 2 * nu) / 2]]; })() : (() => { const c = 1 / (1 - nu * nu); return [[c, c * nu, 0], [c * nu, c, 0], [0, 0, c * (1 - nu) / 2]]; })();
  for (const xi of [-g, g]) for (const eta of [-g, g]) {
    const dN = [[-(1 - eta), -(1 - xi)], [1 - eta, -(1 + xi)], [1 + eta, 1 + xi], [-(1 + eta), 1 - xi]].map(([a, b]) => [a / 4 * 2 / h, b / 4 * 2 / h]);
    const B = [new Float64Array(8), new Float64Array(8), new Float64Array(8)];
    dN.forEach(([dx, dy], n) => { B[0][2 * n] = dx; B[1][2 * n + 1] = dy; B[2][2 * n] = dy; B[2][2 * n + 1] = dx; });
    const det = (h / 2) ** 2;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { let s = 0; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) s += B[a][i] * Dm[a][b] * B[b][j]; K[i][j] += s * det; }
  }
  return K;
}

/**
 * Lamina nx × ny elementi di lato h. carico: 'flessione' (mensola incastrata a sinistra, forza verticale F sul bordo destro) o
 * 'trazione' (bordo sinistro su carrelli, forza orizzontale F sul bordo destro). → { nx, ny, h, rho, ... }
 */
export function lamina({ nx = 40, ny = 10, h = 1e-4, carico = 'flessione', F = 1, Emax = 17e9, nu = 0.3, rho0 = 0.5, rhoMin = 0.01, D = 1e-4, tau = 0.2, ell = 0, tol }) {
  return { nx, ny, h, carico, F, Emax, nu, rhoMin, D, tau, ell, tol, rho: new Float64Array(nx * ny).fill(rho0), Ke: rigiditaQ4(h, nu) };
}

const nodo = (P, i, j) => j * (P.nx + 1) + i;
const nodiElem = (P, e) => { const i = e % P.nx, j = Math.floor(e / P.nx); return [nodo(P, i, j), nodo(P, i + 1, j), nodo(P, i + 1, j + 1), nodo(P, i, j + 1)]; };

/** Spostamenti per gradiente coniugato (vincoli per azzeramento dei gradi bloccati). → { u, U (energia per volume per elemento) } */
export function risolvi(P) {
  const nn = (P.nx + 1) * (P.ny + 1), N = 2 * nn, f = new Float64Array(N), fisso = new Uint8Array(N);
  for (let j = 0; j <= P.ny; j++) {
    const s = nodo(P, 0, j), d = nodo(P, P.nx, j), w = (j === 0 || j === P.ny ? 0.5 : 1) / P.ny;
    if (P.carico === 'flessione') { fisso[2 * s] = fisso[2 * s + 1] = 1; f[2 * d + 1] = -P.F * w; }
    else { fisso[2 * s] = 1; if (j === P.ny >> 1) fisso[2 * s + 1] = 1; f[2 * d] = P.F * w; }
  }
  const E = P.rho.map((r) => P.Emax * r ** 3), { u, U } = elastico({ nx: P.nx, ny: P.ny, h: P.h, Ke: P.Ke, E, fisso, f, u0: P.u, tol: P.tol });
  P.u = u; return { u, U };
}

/** Matrice di rigidità Q4 esportata per altri moduli (giunti.js). */
export const rigidita = rigiditaQ4;

/**
 * Solutore elastico generico su lamina nx × ny (Q4, sforzo piano): moduli E per elemento, gradi fissi, forze nodali.
 * Gradiente coniugato con precondizionatore diagonale, partenza da u0. → { u, U (energia per volume), sig ([σx, σy, τxy] per elemento, al centro) }
 */
export function elastico({ nx, ny, h, Ke, E, fisso, f, u0, tol = 1e-12, nu = 0.3, materiali = null, scelta = null, deformazionePiana = false }) {
  // materiali: [{ Ke, nu }] e scelta[e] = indice del materiale dell'elemento (facoltativi; senza, un solo Ke e un solo ν)
  const mats = materiali ?? [{ Ke, nu }], sc = scelta ?? new Uint8Array(nx * ny);
  const P = { nx, ny }, N = 2 * (nx + 1) * (ny + 1), ne = nx * ny, dof = new Int32Array(8 * ne), Kfs = mats.map((q) => Float64Array.from(q.Ke.flatMap((r) => Array.from(r))));
  for (let e = 0; e < ne; e++) nodiElem(P, e).forEach((n, a) => { dof[8 * e + 2 * a] = 2 * n; dof[8 * e + 2 * a + 1] = 2 * n + 1; });
  const A = (x, y) => { y.fill(0); for (let e = 0; e < ne; e++) { const o = 8 * e, Ee = E[e], Kf = Kfs[sc[e]]; for (let a = 0; a < 8; a++) { let s = 0; for (let b = 0; b < 8; b++) s += Kf[8 * a + b] * x[dof[o + b]]; y[dof[o + a]] += Ee * s; } } for (let i = 0; i < N; i++) if (fisso[i]) y[i] = x[i]; };
  // precondizionatore diagonale (Jacobi): la rigidità varia di molti ordini di grandezza, la matrice è mal condizionata
  const Md = new Float64Array(N); for (let e = 0; e < ne; e++) for (let a = 0; a < 8; a++) Md[dof[8 * e + a]] += E[e] * Kfs[sc[e]][9 * a]; for (let i = 0; i < N; i++) Md[i] = fisso[i] || !(Md[i] > 0) ? 1 : 1 / Md[i];
  // partenza calda (u0): stessa soluzione, molte meno iterazioni nei cicli di rimodellamento
  const u = u0?.length === N ? Float64Array.from(u0) : new Float64Array(N), Au = new Float64Array(N); A(u, Au);
  const r = Float64Array.from(f, (x, i) => (fisso[i] ? 0 : x - Au[i])), z = r.map((x, i) => x * Md[i]), d = z.slice(), Ad = new Float64Array(N);
  let rz = r.reduce((s, x, i) => s + x * z[i], 0), rr = r.reduce((s, x) => s + x * x, 0); const r0 = Math.sqrt(f.reduce((s, x, i) => s + (fisso[i] ? 0 : x * x), 0)) || 1;
  for (let it = 0; it < 20 * N && Math.sqrt(rr) > tol * r0; it++) {
    A(d, Ad); let dAd = 0; for (let i = 0; i < N; i++) dAd += d[i] * Ad[i]; const a = rz / dAd;
    rr = 0; let nz = 0; for (let i = 0; i < N; i++) { u[i] += a * d[i]; r[i] -= a * Ad[i]; z[i] = r[i] * Md[i]; rr += r[i] * r[i]; nz += r[i] * z[i]; }
    const b = nz / rz; rz = nz; for (let i = 0; i < N; i++) d[i] = z[i] + b * d[i];
  }
  const U = new Float64Array(ne), sig = new Float64Array(3 * ne), sz = new Float64Array(ne);
  for (let e = 0; e < ne; e++) {
    const o = 8 * e, Kf = Kfs[sc[e]], ve = mats[sc[e]].nu; let s = 0; for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) s += u[dof[o + a]] * Kf[8 * a + b] * u[dof[o + b]]; U[e] = (0.5 * E[e] * s) / h ** 2;
    // deformazioni al centro (ξ = η = 0): derivate delle funzioni di forma ±1/(2h)
    const dx = [-1, 1, 1, -1].map((x) => x / (2 * h)), dy = [-1, -1, 1, 1].map((x) => x / (2 * h)); let ex = 0, ey = 0, gxy = 0;
    for (let a = 0; a < 4; a++) { const ux = u[dof[o + 2 * a]], uy = u[dof[o + 2 * a + 1]]; ex += dx[a] * ux; ey += dy[a] * uy; gxy += dy[a] * ux + dx[a] * uy; }
    if (deformazionePiana) { const c = E[e] / ((1 + ve) * (1 - 2 * ve)); sig[3 * e] = c * ((1 - ve) * ex + ve * ey); sig[3 * e + 1] = c * ((1 - ve) * ey + ve * ex); sz[e] = ve * (sig[3 * e] + sig[3 * e + 1]); }
    else { const c = E[e] / (1 - ve * ve); sig[3 * e] = c * (ex + ve * ey); sig[3 * e + 1] = c * (ey + ve * ex); }
    sig[3 * e + 2] = (E[e] / (2 * (1 + ve))) * gxy;
  }
  return { u, U, sig, sz };
}

/** Stimolo sentito dagli osteociti: S_i = Σ_j e^{−d_ij/D}·U_j/ρ_j. */
function stimolo(P, U) {
  const n = P.nx * P.ny, S = new Float64Array(n), cen = (e) => [(e % P.nx) + 0.5, Math.floor(e / P.nx) + 0.5], R = Math.ceil((4 * P.D) / P.h);
  for (let e = 0; e < n; e++) { const [x, y] = cen(e);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const i = x - 0.5 + dx, j = y - 0.5 + dy; if (i < 0 || j < 0 || i >= P.nx || j >= P.ny) continue;
      const q = j * P.nx + i; S[e] += Math.exp((-Math.hypot(dx, dy) * P.h) / P.D) * (U[q] / P.rho[q]); } }
  return S;
}

/** Rimodellamento per `passi` iterazioni. → { storia: [cambiamento medio |Δρ| per passo] } */
export function rimodella(P, passi = 80) {
  let k = null; const storia = [];
  for (let t = 0; t < passi; t++) {
    const { U } = risolvi(P), S = stimolo(P, U); if (k === null) k = S.reduce((s, x) => s + x, 0) / S.length;
    // reclutamento di superficie (opzione ell, m): le cellule che depongono e riassorbono si reclutano dai vicini, un termine
    // diffusivo τ·(ℓ/h)²·∇²ρ (bordi senza flusso). ell = 0 è la regola di prima. [modello; ℓ LIBERO]
    const c = P.ell ? P.tau * (P.ell / P.h) ** 2 : 0, L = new Float64Array(S.length);
    if (c) for (let e = 0; e < S.length; e++) { const i = e % P.nx, j = (e / P.nx) | 0; let s = 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < P.nx && b < P.ny) s += P.rho[b * P.nx + a] - P.rho[e]; } L[e] = c * s; }
    let dm = 0; for (let e = 0; e < S.length; e++) { const nuovo = Math.min(1, Math.max(P.rhoMin, P.rho[e] + P.tau * (S[e] - k) / k + L[e])); dm += Math.abs(nuovo - P.rho[e]) / S.length; P.rho[e] = nuovo; }
    storia.push(dm);
  }
  return { storia, k };
}

/** Rapporto bordo/centro a metà campata: media delle due righe estreme / media delle due righe centrali. */
export function bordoCentro(P) {
  const i = P.nx >> 1, r = (j) => P.rho[j * P.nx + i], m = P.ny >> 1;
  return ((r(0) + r(P.ny - 1)) / 2) / ((r(m - 1) + r(m)) / 2);
}
