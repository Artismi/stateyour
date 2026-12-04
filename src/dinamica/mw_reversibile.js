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
import { MW, MASSE, COPPIE, TRIPLETTE, YUKAWA, RC_SW } from './mw_legge.js';

const KCAL = 0.0019872041;            // costante dei gas, kcal/mol/K
const CONV = 4.184e-4;                // (kcal/mol/Å)/(g/mol) → Å/fs²
export const MASSA = 18.015;          // g/mol (IUPAC)
export const DT = 10;                 // fs (Molinero e Moore 2009)
const U = 2 ** 32;                    // unità intere per lato
const rc = RC_SW;

const U_APERTO = 2 ** -24;            // Å per unità intera nello spazio aperto (interi esatti fino a ±5·10⁸ Å)

/** Crea lo stato: posizioni in Å (Float64Array), T in K, r() esiti in (0,1).
 *  L > 0: scatola periodica di lato L (Å). L = 0: spazio aperto; allora `mobili` (Uint8Array, 1 = si muove) dice chi è
 *  fermo: i fermi fanno da contorno (esercitano forze, non si muovono) e non hanno velocità. */
export function creaStato(posAng, L, T, r, { mobili = null, tipi = null } = {}) {
  const N = posAng.length / 3, u = L > 0 ? L / U : U_APERTO, X = new Float64Array(3 * N), V = new Float64Array(3 * N);
  const mob = mobili || new Uint8Array(N).fill(1), nMob = mob.reduce((a, b) => a + b, 0), tipo = tipi || new Uint8Array(N), massa = Float64Array.from(tipo, (t) => MASSE[t]);
  for (let i = 0; i < 3 * N; i++) X[i] = L > 0 ? ((Math.round(posAng[i] / u) % U) + U) % U : Math.round(posAng[i] / u);
  const gauss = () => Math.sqrt(-2 * Math.log(r())) * Math.cos(2 * Math.PI * r());
  const vel = new Float64Array(3 * N);
  for (let i = 0; i < 3 * N; i++) { const a = Math.floor(i / 3); vel[i] = mob[a] ? Math.sqrt((KCAL * T * CONV) / massa[a]) * gauss() : 0; } // Å/fs per asse
  // quantità di moto totale nulla (il gruppo non trasla)
  { let Mt = 0; for (let i = 0; i < N; i++) if (mob[i]) Mt += massa[i];
    for (let e = 0; e < 3; e++) { let p = 0; for (let i = 0; i < N; i++) p += massa[i] * vel[3 * i + e]; p /= Mt; for (let i = 0; i < N; i++) if (mob[i]) vel[3 * i + e] -= p; } }
  for (let i = 0; i < 3 * N; i++) V[i] = Math.round((vel[i] * DT) / u);
  return { N, L, u, X, V, mob, nMob, tipo, massa, ioni: Array.from(tipo.keys()).filter((i) => tipo[i] > 0), n: 0, F: new Float64Array(3 * N), E: 0 };
}

// LE LISTE DEI VICINI (Verlet 1967): chi sta entro rc + pelle. Si rifanno quando qualcuno si è spostato più di metà
// della pelle dall'ultima volta: fino ad allora la lista contiene di sicuro tutte le coppie entro rc. Le forze non
// dipendono dalla lista (ogni coppia è controllata con r < rc), quindi la pelle non cambia un bit del risultato: serve
// solo alla velocità, e avanti e indietro restano l'uno l'inverso dell'altro.
const PELLE = 1; // Å (solo velocità, nessun effetto sui risultati)
function vicini(S, pos) {
  if (S.liste && S.rif) {
    let m2 = 0; const L = S.L;
    for (let i = 0; i < S.N; i++) { let x = pos[3 * i] - S.rif[3 * i], y = pos[3 * i + 1] - S.rif[3 * i + 1], z = pos[3 * i + 2] - S.rif[3 * i + 2];
      if (L > 0) { x -= L * Math.round(x / L); y -= L * Math.round(y / L); z -= L * Math.round(z / L); } m2 = Math.max(m2, x * x + y * y + z * z); }
    if (Math.sqrt(m2) < PELLE / 2) return S.liste;
  }
  const { N } = S, R = rc + PELLE; let L = S.L, o = [0, 0, 0];
  const per = L > 0;
  if (!per) { // spazio aperto: una scatola che contiene tutti
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < N; i++) for (let e = 0; e < 3; e++) { lo[e] = Math.min(lo[e], pos[3 * i + e]); hi[e] = Math.max(hi[e], pos[3 * i + e]); }
    L = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) + 1e-6; o = lo;
  }
  const nc = Math.max(per ? 3 : 1, Math.floor(L / R)), cel = L / nc, testa = new Int32Array(nc ** 3).fill(-1), dopo = new Int32Array(N);
  const ci = (x, e) => Math.min(nc - 1, Math.max(0, Math.floor((x - o[e]) / cel)));
  for (let i = N - 1; i >= 0; i--) { const k = (ci(pos[3 * i + 2], 2) * nc + ci(pos[3 * i + 1], 1)) * nc + ci(pos[3 * i], 0); dopo[i] = testa[k]; testa[k] = i; }
  const lista = new Array(N), R2 = R * R;
  for (let i = 0; i < N; i++) {
    const a = ci(pos[3 * i], 0), b = ci(pos[3 * i + 1], 1), c = ci(pos[3 * i + 2], 2), l = [];
    for (let dc = -1; dc <= 1; dc++) for (let db = -1; db <= 1; db++) for (let da = -1; da <= 1; da++) {
      let A = a + da, B = b + db, C = c + dc;
      if (per) { A = (A + nc) % nc; B = (B + nc) % nc; C = (C + nc) % nc; } else if (A < 0 || B < 0 || C < 0 || A >= nc || B >= nc || C >= nc) continue;
      for (let j = testa[(C * nc + B) * nc + A]; j >= 0; j = dopo[j]) { if (j === i) continue;
        let x = pos[3 * j] - pos[3 * i], y = pos[3 * j + 1] - pos[3 * i + 1], z = pos[3 * j + 2] - pos[3 * i + 2];
        if (per) { x -= L * Math.round(x / L); y -= L * Math.round(y / L); z -= L * Math.round(z / L); }
        if (x * x + y * y + z * z < R2) l.push(j); }
    }
    lista[i] = l;
  }
  S.liste = lista; S.rif = Float64Array.from(pos);
  return lista;
}

/** Forze (kcal/mol/Å) ed energia potenziale per particella mobile (kcal/mol) nelle posizioni intere attuali.
 *  Stillinger–Weber per coppie e triplette con i parametri di mw_legge.js (acqua mW e ioni di DeMille e Molinero 2009),
 *  più la Yukawa fra ioni dello stesso segno. Solo i termini con almeno una particella mobile. */
export function forze(S) {
  const { N, L, u, X, F, mob, tipo } = S, pos = new Float64Array(3 * N);
  for (let i = 0; i < 3 * N; i++) pos[i] = X[i] * u;
  F.fill(0);
  const lista = vicini(S, pos), { A, B, a: aSW, gamma } = MW;
  let E = 0;
  const vic = new Array(N);
  for (let i = 0; i < N; i++) {
    const vi = [];
    vic[i] = vi;
    if (!mob[i] && !lista[i].some((j) => mob[j])) continue; // una ferma lontana dalle mobili non entra in nessun termine
    const ti = tipo[i];
    for (const j of lista[i]) {
      const P = COPPIE[ti][tipo[j]];
      if (!P) continue;
      let x = pos[3 * j] - pos[3 * i], y = pos[3 * j + 1] - pos[3 * i + 1], z = pos[3 * j + 2] - pos[3 * i + 2];
      if (L > 0) { x -= L * Math.round(x / L); y -= L * Math.round(y / L); z -= L * Math.round(z / L); }
      const r = Math.sqrt(x * x + y * y + z * z), rcij = aSW * P.sigma;
      if (r >= rcij) continue;
      const d = r - rcij, ex = Math.exp(P.sigma / d), e3 = Math.exp((gamma * P.sigma) / d);
      vi.push({ j, x, y, z, r, e3, de3: (e3 * -gamma * P.sigma) / (d * d) });
      if (j > i && (mob[i] || mob[j])) { // (fra due ferme non serve: nessuna delle due si muove)
        const s4 = (P.sigma / r) ** 4, phi = A * P.eps * (B * s4 - 1) * ex;
        const dphi = A * P.eps * ((-4 * B * s4) / r) * ex + phi * (-P.sigma / (d * d));
        E += phi;
        const f = -dphi / r;                                  // forza su j lungo (x,y,z)
        F[3 * j] += f * x; F[3 * j + 1] += f * y; F[3 * j + 2] += f * z;
        F[3 * i] -= f * x; F[3 * i + 1] -= f * y; F[3 * i + 2] -= f * z;
      }
    }
  }
  for (let i = 0; i < N; i++) {
    const vi = vic[i], Ti = TRIPLETTE[tipo[i]];
    for (let p = 0; p < vi.length; p++) for (let q = p + 1; q < vi.length; q++) {
      const a = vi[p], b = vi[q];
      if (!mob[i] && !mob[a.j] && !mob[b.j]) continue;
      const P3 = Ti[tipo[a.j]][tipo[b.j]];
      if (!P3) continue;
      const le = P3.lambda * P3.eps, ab = a.r * b.r, c = (a.x * b.x + a.y * b.y + a.z * b.z) / ab, dc = c - P3.cos0;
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
  // la Yukawa fra ioni dello stesso segno (pochi: tutte le coppie)
  const I = S.ioni;
  for (let p = 0; p < I.length; p++) for (let q = p + 1; q < I.length; q++) {
    const i = I[p], j = I[q], Y = YUKAWA[tipo[i]][tipo[j]];
    if (!Y || (!mob[i] && !mob[j])) continue;
    let x = pos[3 * j] - pos[3 * i], y = pos[3 * j + 1] - pos[3 * i + 1], z = pos[3 * j + 2] - pos[3 * i + 2];
    if (L > 0) { x -= L * Math.round(x / L); y -= L * Math.round(y / L); z -= L * Math.round(z / L); }
    const r = Math.sqrt(x * x + y * y + z * z);
    if (r >= Y.rc) continue;
    const e = (Y.A * Math.exp(-Y.k * r)) / r, f = (e * (Y.k + 1 / r)) / r; // −dE/dr / r
    E += e;
    F[3 * j] += f * x; F[3 * j + 1] += f * y; F[3 * j + 2] += f * z;
    F[3 * i] -= f * x; F[3 * i + 1] -= f * y; F[3 * i + 2] -= f * z;
  }
  S.E = E / S.nMob; // (nello spazio aperto conta anche l'energia coi fermi: è per particella mobile)
  return S;
}

const incremento = (S, k) => (S.mob[(k / 3) | 0] ? Math.round((S.F[k] * CONV * DT * DT) / (S.massa[(k / 3) | 0] * S.u)) : 0);
const giro = (S, x) => (S.L > 0 ? ((x % U) + U) % U : x);

/** Un passo avanti. */
export function avanti(S) {
  forze(S);
  for (let k = 0; k < 3 * S.N; k++) { S.V[k] += incremento(S, k); S.X[k] = giro(S, S.X[k] + S.V[k]); }
  S.n++;
  return S;
}
/** Un passo indietro: l'inverso esatto di avanti(). */
export function indietro(S) {
  for (let k = 0; k < 3 * S.N; k++) S.X[k] = giro(S, S.X[k] - S.V[k]);
  forze(S);
  for (let k = 0; k < 3 * S.N; k++) S.V[k] -= incremento(S, k);
  S.n--;
  return S;
}

const gradi = (S) => 3 * S.nMob - 3;
/** Temperatura cinetica (K) dalla velocità a metà passo, con 3N − 3 gradi di libertà (N le mobili). */
export function temperatura(S) {
  let s = 0; for (let k = 0; k < 3 * S.N; k++) { const v = (S.V[k] * S.u) / DT; s += S.massa[(k / 3) | 0] * v * v; }
  return s / (CONV * KCAL * gradi(S));
}
/** Energia cinetica per molecola mobile (kcal/mol), stessa stima. */
export function cinetica(S) { return (1.5 * KCAL * temperatura(S) * gradi(S)) / (3 * S.nMob); }
/** Le posizioni attuali in Å (nella scatola periodica: dentro [0, L)). */
export function posizioni(S) { return Float64Array.from(S.X, (x) => x * S.u); }

/** La scatola d'equilibrio di src/camera/acqua_mw.js: posizioni in Å e lato in Å. */
export function scatolaMW(T) {
  const L = T.latoNm * 10, b = typeof Buffer !== 'undefined' ? Uint8Array.from(Buffer.from(T.posizioni, 'base64')) : Uint8Array.from(atob(T.posizioni), (c) => c.charCodeAt(0));
  const q = new Int16Array(b.buffer);
  return { pos: Float64Array.from(q, (v) => ((v + 32768) / 65536) * L), L };
}

/** IL RILASSAMENTO (prima della dinamica reversibile): uno stato iniziale che non è all'equilibrio di mW (le molecole
 *  impacchettate di bagno_pieno.js) libera energia mentre si riordina nella rete tetraedrica, e si scalda: misurato nel mare
 *  della prova, ~1700 K senza rilassamento, ancora +30 K dopo 70 passi, all'equilibrio dopo ~1000 passi (10 ps). Si porta
 *  all'equilibrio a T col termostato isocinetico (Woodcock 1971: dopo ogni passo le velocità si riscalano alla T voluta),
 *  finché l'energia potenziale smette di scendere: la media di un blocco non è più bassa di quella del blocco prima oltre
 *  il suo errore (deviazione/√n). Il blocco è 1 ps (100 passi): il tempo di rilassamento della struttura dell'acqua liquida
 *  (Molinero e Moore 2009, la diffusione di mW: una molecola esce dalla gabbia delle vicine in ~1–3 ps).
 *  Si fa un passo alla volta (passoRilassamento) così chi disegna non si ferma: lo stato resta una funzione pura dei passi. */
export function nuovoRilassamento({ blocco = 100, massimo = 5000 } = {}) { return { blocco, massimo, E: [], prima: null, n: 0, finito: false }; }
export function passoRilassamento(S, T, R) {
  avanti(S); const Tk = temperatura(S), f = Tk > 0 ? Math.sqrt(T / Tk) : 1;
  for (let k = 0; k < 3 * S.N; k++) S.V[k] = Math.round(S.V[k] * f);
  R.E.push(S.E); R.n++;
  if (R.E.length === R.blocco) {
    const m = R.E.reduce((a, x) => a + x, 0) / R.blocco, d = Math.sqrt(R.E.reduce((a, x) => a + (x - m) ** 2, 0) / R.blocco) / Math.sqrt(R.blocco);
    if (R.prima !== null && m > R.prima - d) R.finito = true;
    R.prima = m; R.E = [];
  }
  if (R.n >= R.massimo) R.finito = true;
  return R.finito;
}
/** Tutto il rilassamento d'un fiato (per le prove). Restituisce i passi fatti. */
export function rilassa(S, T, opz) { const R = nuovoRilassamento(opz); while (!passoRilassamento(S, T, R)); S.n = 0; return R.n; }
