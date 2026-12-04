// mw_reversibile.js — DINAMICA MOLECOLARE dell'acqua mW, esattamente reversibile e riproducibile bit per bit.
//
// LA LEGGE: il potenziale mW (Molinero e Moore 2009, J. Phys. Chem. B 113, 4008), gli stessi parametri di
// strumenti/acqua_mw.mjs: due corpi e tre corpi di Stillinger e Weber (1985). Le forze sono il gradiente esatto.
// IL METODO: il «leapfrog a interi» di Levesque e Verlet (1993, J. Stat. Phys. 72, 519). Le posizioni sono interi
// (2³² unità per lato della scatola periodica), e così lo spostamento per passo v = x(n) − x(n−1):
//     v(n+1) = v(n) + arrotonda(a(x(n))·Δt²/u)        x(n+1) = x(n) + v(n+1)   (modulo il lato)
// e all'indietro, esattamente:
//     x(n) = x(n+1) − v(n+1)                          v(n) = v(n+1) − arrotonda(a(x(n))·Δt²/u)
// L'arrotondamento è lo stesso nei due versi perché a(x(n)) è la stessa funzione degli stessi interi: N passi avanti
// e N indietro ridanno lo stato di partenza bit per bit, senza perdere niente. Gli interi stanno in Float64 senza
// errore (< 2⁵³). Il passo Δt = 10 fs è quello usato da Molinero e Moore 2009 per mW.
// Lo stato iniziale: le posizioni d'equilibrio (Monte Carlo, src/camera/acqua_mw.js) e le velocità di Maxwell–Boltzmann
// alla T del luogo, dal suo nome di eventi. Così lo stato al passo n è una funzione pura di (luogo, T, n).
import { MW } from './mw_legge.js';

const KCAL = 0.0019872041;            // costante dei gas, kcal/mol/K
const CONV = 4.184e-4;                // (kcal/mol/Å)/(g/mol) → Å/fs²
export const MASSA = 18.015;          // g/mol (IUPAC)
export const DT = 10;                 // fs (Molinero e Moore 2009)
const U = 2 ** 32;                    // unità intere per lato
const rc = MW.a * MW.sigma;

/** Crea lo stato: posizioni in Å (Float64Array), lato L in Å, T in K, r() esiti in (0,1). */
export function creaStato(posAng, L, T, r) {
  const N = posAng.length / 3, u = L / U, X = new Float64Array(3 * N), V = new Float64Array(3 * N);
  for (let i = 0; i < 3 * N; i++) X[i] = ((Math.round(posAng[i] / u) % U) + U) % U;
  const sv = Math.sqrt((KCAL * T * CONV) / MASSA);           // Å/fs per asse
  const gauss = () => Math.sqrt(-2 * Math.log(r())) * Math.cos(2 * Math.PI * r());
  const vel = new Float64Array(3 * N);
  for (let i = 0; i < 3 * N; i++) vel[i] = sv * gauss();
  // quantità di moto totale nulla (la scatola non trasla)
  for (let e = 0; e < 3; e++) { let m = 0; for (let i = 0; i < N; i++) m += vel[3 * i + e]; m /= N; for (let i = 0; i < N; i++) vel[3 * i + e] -= m; }
  for (let i = 0; i < 3 * N; i++) V[i] = Math.round((vel[i] * DT) / u);
  return { N, L, u, X, V, n: 0, F: new Float64Array(3 * N), E: 0 };
}

// liste a celle, ricostruite a ogni passo (ordine fisso: le somme sono sempre nello stesso ordine)
function vicini(S, pos) {
  const { N, L } = S, nc = Math.max(3, Math.floor(L / rc)), cel = L / nc, testa = new Int32Array(nc ** 3).fill(-1), dopo = new Int32Array(N);
  const ci = (x) => Math.min(nc - 1, Math.floor(x / cel));
  for (let i = N - 1; i >= 0; i--) { const k = (ci(pos[3 * i + 2]) * nc + ci(pos[3 * i + 1])) * nc + ci(pos[3 * i]); dopo[i] = testa[k]; testa[k] = i; }
  const lista = new Array(N);
  for (let i = 0; i < N; i++) {
    const a = ci(pos[3 * i]), b = ci(pos[3 * i + 1]), c = ci(pos[3 * i + 2]), l = [], visti = new Set();
    for (let dc = -1; dc <= 1; dc++) for (let db = -1; db <= 1; db++) for (let da = -1; da <= 1; da++) {
      const k = ((((c + dc) % nc) + nc) % nc * nc + (((b + db) % nc) + nc) % nc) * nc + (((a + da) % nc) + nc) % nc;
      if (visti.has(k)) continue; visti.add(k);
      for (let j = testa[k]; j >= 0; j = dopo[j]) if (j !== i) l.push(j);
    }
    l.sort((p, q) => p - q); lista[i] = l;
  }
  return lista;
}

/** Forze (kcal/mol/Å) ed energia potenziale per molecola (kcal/mol) nelle posizioni intere attuali. */
export function forze(S) {
  const { N, L, u, X, F } = S, pos = new Float64Array(3 * N);
  for (let i = 0; i < 3 * N; i++) pos[i] = X[i] * u;
  F.fill(0);
  const lista = vicini(S, pos), { eps, sigma, A, B, lambda, gamma, cos0 } = MW;
  let E = 0;
  const vic = new Array(N);
  for (let i = 0; i < N; i++) {
    const vi = [];
    for (const j of lista[i]) {
      let x = pos[3 * j] - pos[3 * i], y = pos[3 * j + 1] - pos[3 * i + 1], z = pos[3 * j + 2] - pos[3 * i + 2];
      x -= L * Math.round(x / L); y -= L * Math.round(y / L); z -= L * Math.round(z / L);
      const r = Math.sqrt(x * x + y * y + z * z);
      if (r >= rc) continue;
      const d = r - rc, ex = Math.exp(sigma / d), e3 = Math.exp((gamma * sigma) / d);
      vi.push({ j, x, y, z, r, e3, de3: (e3 * -gamma * sigma) / (d * d) });
      if (j > i) {
        const s4 = (sigma / r) ** 4, phi = A * eps * (B * s4 - 1) * ex;
        const dphi = A * eps * ((-4 * B * s4) / r) * ex + phi * (-sigma / (d * d));
        E += phi;
        const f = -dphi / r;                                  // forza su j lungo (x,y,z)
        F[3 * j] += f * x; F[3 * j + 1] += f * y; F[3 * j + 2] += f * z;
        F[3 * i] -= f * x; F[3 * i + 1] -= f * y; F[3 * i + 2] -= f * z;
      }
    }
    vic[i] = vi;
  }
  const le = lambda * eps;
  for (let i = 0; i < N; i++) {
    const vi = vic[i];
    for (let p = 0; p < vi.length; p++) for (let q = p + 1; q < vi.length; q++) {
      const a = vi[p], b = vi[q], ab = a.r * b.r, c = (a.x * b.x + a.y * b.y + a.z * b.z) / ab, dc = c - cos0;
      const h = le * dc * dc * a.e3 * b.e3;
      E += h;
      const g = 2 * le * dc * a.e3 * b.e3;                   // ∂h/∂c
      const ga = (le * dc * dc * a.de3 * b.e3) / a.r, gb = (le * dc * dc * a.e3 * b.de3) / b.r;
      // ∂h/∂a e ∂h/∂b (a = r_j − r_i, b = r_k − r_i)
      const ax = g * (b.x / ab - (c * a.x) / (a.r * a.r)) + ga * a.x, ay = g * (b.y / ab - (c * a.y) / (a.r * a.r)) + ga * a.y, az = g * (b.z / ab - (c * a.z) / (a.r * a.r)) + ga * a.z;
      const bx = g * (a.x / ab - (c * b.x) / (b.r * b.r)) + gb * b.x, by = g * (a.y / ab - (c * b.y) / (b.r * b.r)) + gb * b.y, bz = g * (a.z / ab - (c * b.z) / (b.r * b.r)) + gb * b.z;
      F[3 * a.j] -= ax; F[3 * a.j + 1] -= ay; F[3 * a.j + 2] -= az;
      F[3 * b.j] -= bx; F[3 * b.j + 1] -= by; F[3 * b.j + 2] -= bz;
      F[3 * i] += ax + bx; F[3 * i + 1] += ay + by; F[3 * i + 2] += az + bz;
    }
  }
  S.E = E / N;
  return S;
}

const incremento = (S, k) => Math.round((S.F[k] * CONV * DT * DT) / (MASSA * S.u));

/** Un passo avanti. */
export function avanti(S) {
  forze(S);
  for (let k = 0; k < 3 * S.N; k++) { S.V[k] += incremento(S, k); S.X[k] = (((S.X[k] + S.V[k]) % U) + U) % U; }
  S.n++;
  return S;
}
/** Un passo indietro: l'inverso esatto di avanti(). */
export function indietro(S) {
  for (let k = 0; k < 3 * S.N; k++) S.X[k] = (((S.X[k] - S.V[k]) % U) + U) % U;
  forze(S);
  for (let k = 0; k < 3 * S.N; k++) S.V[k] -= incremento(S, k);
  S.n--;
  return S;
}

/** Temperatura cinetica (K) dalla velocità a metà passo, con 3N − 3 gradi di libertà. */
export function temperatura(S) {
  let s = 0; for (let k = 0; k < 3 * S.N; k++) { const v = (S.V[k] * S.u) / DT; s += v * v; }
  return (MASSA * s) / (CONV * KCAL * (3 * S.N - 3));
}
/** Energia cinetica per molecola (kcal/mol), stessa stima. */
export function cinetica(S) { return (1.5 * KCAL * temperatura(S) * (3 * S.N - 3)) / (3 * S.N); }

/** La scatola d'equilibrio di src/camera/acqua_mw.js: posizioni in Å e lato in Å. */
export function scatolaMW(T) {
  const L = T.latoNm * 10, b = typeof Buffer !== 'undefined' ? Uint8Array.from(Buffer.from(T.posizioni, 'base64')) : Uint8Array.from(atob(T.posizioni), (c) => c.charCodeAt(0));
  const q = new Int16Array(b.buffer);
  return { pos: Float64Array.from(q, (v) => ((v + 32768) / 65536) * L), L };
}
