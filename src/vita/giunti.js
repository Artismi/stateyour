// giunti.js — L'ARTICOLAZIONE DAL MOVIMENTO (prototipo 16a). Dossier: research_notes/Vita/16_moduli_funzionali.md.
//
// Due pezzi d'osso e una zona intermedia di cartilagine su una lamina (solutore di osso.js). Ogni ciclo di movimento (una forza dei
// muscoli a un angolo) dà in ogni elemento il taglio ottaedrico τ e la pressione idrostatica σ_h. Indice osteogenico di Carter e
// Beaupré: I = media(τ + k·σ_h). Il fronte d'ossificazione avanza dall'osso dove I è alto (taglio) e si ferma dove la compressione
// domina. Nessuna forma di giunto scritta: la superficie è quella che il carico lascia.
import { elastico, rigidita } from './osso.js';

export const E_CARTILAGINE = 10e6, E_OSSO = 17e9; // Pa [da leggere; banda della cartilagine 1–10 MPa]

export function articolazione({ nx = 60, ny = 24, h = 1e-4, iS = 27, iD = 33, k = 0.5, movimento = true, F = 1, angoli = [-60, -30, 0, 30, 60], ritmo = 0.1, nu = 0.3, variante = 'A', nuCart = 0.45 } = {}) {
  const m = new Float64Array(nx * ny); for (let e = 0; e < nx * ny; e++) { const i = e % nx; m[e] = i < iS || i >= iD ? 1 : 0; }
  const dp = variante === 'B'; // B: deformazione piana, cartilagine quasi incomprimibile (dossier 16b)
  return { nx, ny, h, iS, iD, k, movimento, F, angoli, ritmo, nu, m, Ke: rigidita(h, nu), u: {}, dp, materiali: dp ? [{ Ke: rigidita(h, nu, true), nu }, { Ke: rigidita(h, nuCart, true), nu: nuCart }] : null };
}

const E = (G) => G.m.map((x) => E_CARTILAGINE ** (1 - x) * E_OSSO ** x);

/** Indice osteogenico per elemento (media sui cicli). */
export function indice(G) {
  const ne = G.nx * G.ny, I = new Float64Array(ne); if (!G.movimento) return { I, tau: I };
  const N = 2 * (G.nx + 1) * (G.ny + 1), fisso = new Uint8Array(N), Ee = E(G), tau = new Float64Array(ne);
  for (let j = 0; j <= G.ny; j++) { const s = j * (G.nx + 1); fisso[2 * s] = fisso[2 * s + 1] = 1; }
  for (const th of G.angoli) {
    const f = new Float64Array(N), a = (th * Math.PI) / 180;
    for (let j = 0; j <= G.ny; j++) { const d = j * (G.nx + 1) + G.nx, w = (j === 0 || j === G.ny ? 0.5 : 1) / G.ny; f[2 * d] = -G.F * Math.cos(a) * w; f[2 * d + 1] = G.F * Math.sin(a) * w; }
    const scelta = G.dp ? Uint8Array.from(G.m, (x) => (x < 0.5 ? 1 : 0)) : null;
    const { u, sig, sz } = elastico({ nx: G.nx, ny: G.ny, h: G.h, Ke: G.Ke, E: Ee, fisso, f, u0: G.u[th], tol: 1e-9, nu: G.nu, materiali: G.materiali, scelta, deformazionePiana: G.dp }); G.u[th] = u;
    for (let e = 0; e < ne; e++) {
      const sx = sig[3 * e], sy = sig[3 * e + 1], s3 = sz[e], txy = sig[3 * e + 2], sh = (sx + sy + s3) / 3, to = Math.sqrt((sx - sy) ** 2 + (sy - s3) ** 2 + (s3 - sx) ** 2 + 6 * txy ** 2) / 3;
      I[e] += (to + G.k * sh) / G.angoli.length; tau[e] += to / G.angoli.length;
    }
  }
  return { I, tau };
}

/** Passi di ossificazione endocondrale dal fronte. → storia del m medio nella zona intermedia */
export function sviluppa(G, passi = 60) {
  let Iref = null; const storia = [], zona = (e) => { const i = e % G.nx; return i >= G.iS && i < G.iD; };
  for (let t = 0; t < passi; t++) {
    const { I, tau } = indice(G);
    if (Iref === null) { let s = 0, n = 0; for (let e = 0; e < I.length; e++) if (zona(e)) { s += Math.abs(tau[e]); n++; } Iref = s / n || 1; }
    const m0 = G.m.slice();
    for (let e = 0; e < I.length; e++) {
      if (!zona(e)) continue; const i = e % G.nx, j = (e / G.nx) | 0;
      const fronte = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const x = i + a, y = j + b; return x >= 0 && y >= 0 && x < G.nx && y < G.ny && m0[y * G.nx + x] >= 0.5; });
      if (fronte) G.m[e] = Math.min(1, Math.max(0, m0[e] + G.ritmo * (1 + I[e] / Iref)));
    }
    let s = 0, n = 0; for (let e = 0; e < I.length; e++) if (zona(e)) { s += G.m[e]; n++; } storia.push(s / n);
  }
  return storia;
}

/** Superfici ossee: per riga, l'ultima colonna con m ≥ 0,5 contigua da sinistra e la prima da destra. */
export function superfici(G) {
  const S = [], D = [];
  for (let j = 0; j < G.ny; j++) { let i = 0; while (i < G.nx && G.m[j * G.nx + i] >= 0.5) i++; S.push(i - 0.5); let q = G.nx - 1; while (q >= 0 && G.m[j * G.nx + q] >= 0.5) q--; D.push(q + 1.5); }
  return { S, D };
}

/** Parabola ai minimi quadrati x = a + b·t + c·t², t = j − (ny−1)/2. → c */
export function curvatura(x) {
  const n = x.length, t = x.map((_, j) => j - (n - 1) / 2), M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], v = [0, 0, 0];
  t.forEach((tt, j) => { const p = [1, tt, tt * tt]; for (let a = 0; a < 3; a++) { v[a] += p[a] * x[j]; for (let b = 0; b < 3; b++) M[a][b] += p[a] * p[b]; } });
  for (let a = 0; a < 3; a++) for (let r = a + 1; r < 3; r++) { const f = M[r][a] / M[a][a]; for (let b = a; b < 3; b++) M[r][b] -= f * M[a][b]; v[r] -= f * v[a]; }
  const c = v[2] / M[2][2]; return c;
}
