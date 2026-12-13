// UNA GLACIAZIONE SU UN PAESAGGIO: ghiaccio, roccia che cade, detriti (dossier 17). Ogni legge con la sua fonte letta.
//
// 1. BILANCIO DI MASSA (Anderson e Anderson 2016, The Cryosphere 10, eq. 2): ḃ = min(γ·(z_ghiaccio − ELA), ḃ_max), con
//    γ = 0,0075 anno⁻¹ e ḃ_max = 2 m/anno (loro valori; Ward e altri 2009 usano 0,010; Holmlund e Schneider 1997 danno
//    0,015 marittimo e 0,005 continentale). Sotto i detriti la fusione cala: ḃ·h*/(h* + h_d), h* = 0,066 m (stessa fonte,
//    eq. 3, media di 15 studi; l'aumento di fusione sotto 2 cm è trascurato come da loro).
// 2. IL GHIACCIO SCORRE: ghiaccio.js (SIA, Glen n = 3, A di Cuffey e Paterson), scivolamento di Weertman (iSOSIA) e
//    passo semi-implicito (prove I5, I6) spezzato in sotto-passi adattivi.
// 3. IL GHIACCIO SCAVA: ė = K_G·u_s^l (Cook e altri 2020), u_s dallo scivolamento.
// 4. LE PARETI ARRETRANO: dove la roccia è nuda e più ripida di Sc (Roering: oltre, il suolo non sta) la parete arretra di
//    e = 1 mm/anno (Anderson e Anderson 2016: 0,5–2 mm/anno; Wetterauer e Scherler 2023: 0,6–10). Il volume che cade
//    (e · superficie della parete) va alla prima cella a valle meno ripida: se è ghiaccio diventa detrito sul ghiacciaio,
//    altrimenti ghiaione.
// 5. IL GHIAIONE sta all'angolo di riposo: 32° (Wegner e altri 2021: medie 29–36° su quattro coni, altri studi 33–35°);
//    il detrito oltre quell'angolo scivola a valle (come le frane di versanti.js, con Sc = tan 32°).
// 6. IL DETRITO SUL GHIACCIO viaggia con la superficie (velocità u = −(D/H)·∇s, sopravvento) e dove il ghiaccio finisce si
//    posa: le morene nascono da sé, al fronte e ai lati.
// Approssimazione dichiarata: il ghiaccio si evolve a passi di 1 anno per anniGhiaccio anni (quanto basta per tornare in
// equilibrio col letto nuovo, ~H/ḃ ≈ 10² anni), poi erosione, pareti e detriti avanzano di un ciclo intero con le velocità
// di fine tratto (quasi stazionario; anniGhiaccio = ciclo è il caso senza accelerazione).
import { passoGhiaccioAdattivo, fattoreGlen, SCIVOLA, erosioneGlaciale } from './ghiaccio.js';
import { ROERING } from './versanti.js';

export const BILANCIO = { gamma: 0.0075, bmax: 2, hStella: 0.066 };
export const PARETI = { e: 1e-3, riposo: Math.tan((32 * Math.PI) / 180) };

const VIC = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

// stato: { b (letto roccioso), H (ghiaccio), d (detrito: ghiaione su roccia o detrito sopra il ghiaccio, m) }
export function glaciazione(stato, nx, ny, dx, { ELA, anni, ciclo = 1000, anniGhiaccio = ciclo, dt = 1, Tghiaccio = -5, Cw = SCIVOLA.Cw, bilancio = BILANCIO, pareti = PARETI, log = null, pozzo = false, smax = Infinity, maxPassi = 0, uMax = Infinity }) {
  const { b, H, d } = stato, N = nx * ny, A = fattoreGlen(Tghiaccio) * 3.15576e7, rho = 910, g = 9.81;
  const M = new Float64Array(N), fisso = new Uint8Array(N);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (i === 0 || j === 0 || i === nx - 1 || j === ny - 1) fisso[j * nx + i] = 1;
  const z = (k) => b[k] + H[k] + d[k];
  for (let t = 0; t < anni; t += ciclo) {
    const tI = Date.now();
    // ghiaccio per un ciclo
    for (let s = 0; s < anniGhiaccio; s += dt) {
      for (let k = 0; k < N; k++) { const bz = Math.min(bilancio.gamma * (b[k] + H[k] - ELA), bilancio.bmax); M[k] = H[k] > 0 && d[k] > 0 && bz < 0 ? (bz * bilancio.hStella) / (bilancio.hStella + d[k]) : bz; }
      passoGhiaccioAdattivo(H, b, nx, ny, dx, dt, { A, M, Cw, fisso, smax, maxPassi });
    }
    const tA = Date.now();
    // velocità di superficie e di scivolamento al centro delle celle
    const ux = new Float64Array(N), uy = new Float64Array(N), us = new Float64Array(N);
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const k = j * nx + i; if (H[k] <= 0) continue;
      const sx = (b[k + 1] + H[k + 1] - b[k - 1] - H[k - 1]) / (2 * dx), sy = (b[k + nx] + H[k + nx] - b[k - nx] - H[k - nx]) / (2 * dx), m = Math.min(Math.hypot(sx, sy), smax);
      // superficie = scivolamento + deformazione di Glen, u_def = 2A(ρg|∇s|)ⁿHⁿ⁺¹/(n+1) con n = 3
      const tb = rho * g * H[k] * m, usl = Math.min(Cw * tb * tb, uMax); us[k] = usl;
      // uMax (dossier 23): tetto alla velocità (ghiacciai alpini veloci 100–300 m/anno [a memoria, DEBOLE]); sulla griglia grossa
      // il ghiaccio spesso su una parete dava 10⁵ m/anno, sotto-passi a milioni e scavi di 500 m in 20 ka
      const u = Math.min(uMax, usl + (2 * A * Math.pow(rho * g * m, 3) * Math.pow(H[k], 4)) / 4);
      if (m > 0) { ux[k] = (-u * sx) / m; uy[k] = (-u * sy) / m; }
    }
    // erosione glaciale del letto
    for (let k = 0; k < N; k++) if (H[k] > 0 && !fisso[k]) b[k] -= ciclo * erosioneGlaciale(us[k]);
    const tB = Date.now();
    // pareti che arretrano → detriti
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const k = j * nx + i; if (H[k] > 0 || d[k] > 0) continue;
      let best = -1, sm = 0;
      for (const [a, c] of VIC) { const q = (j + c) * nx + i + a, S = (z(k) - z(q)) / (Math.hypot(a, c) * dx); if (S > sm) { sm = S; best = q; } }
      if (sm <= ROERING.Sc || best < 0) continue;
      const vol = pareti.e * ciclo * dx * dx * sm; // arretramento e lungo la normale: volume ≈ e·(area inclinata), area ∝ dx²·√(1+S²) ≈ dx²·S
      b[k] -= vol / (dx * dx);
      // il detrito scende lungo la massima pendenza finché trova una cella meno ripida dell'angolo di riposo
      let q = best;
      for (let passi = 0; passi < 200; passi++) {
        const qi = q % nx, qj = (q - qi) / nx; let nb = -1, s2 = 0;
        for (const [a, c] of VIC) { const ii = qi + a, jj = qj + c; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; const w = jj * nx + ii, S = (z(q) - z(w)) / (Math.hypot(a, c) * dx); if (S > s2) { s2 = S; nb = w; } }
        if (s2 <= pareti.riposo || nb < 0) break; q = nb;
      }
      d[q] += vol / (dx * dx);
    }
    // il detrito sul ghiaccio viaggia con la superficie (sopravvento, Courant ≤ 1 con sotto-passi); dove il ghiaccio
    // manca si ferma (morena)
    const tC = Date.now();
    let umax = 0; for (let k = 0; k < N; k++) umax = Math.max(umax, Math.abs(ux[k]), Math.abs(uy[k]));
    const nsub = Math.max(1, Math.ceil((umax * ciclo) / dx)), h = ciclo / nsub;
    for (let s = 0; s < nsub; s++) {
      const nd = Float64Array.from(d);
      for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
        const k = j * nx + i; if (H[k] <= 0 || d[k] <= 0) continue;
        const fx = (Math.abs(ux[k]) * h) / dx, fy = (Math.abs(uy[k]) * h) / dx, out = Math.min(1, fx + fy), v = d[k] * out;
        nd[k] -= v; if (out > 0) { nd[k + (ux[k] > 0 ? 1 : -1)] += (v * fx) / (fx + fy); nd[k + (uy[k] > 0 ? nx : -nx)] += (v * fy) / (fx + fy); }
      }
      d.set(nd);
    }
    const tD = Date.now();
    // pozzo = true: il bordo (fisso) è uscita, il detrito che lo raggiunge esce dal dominio invece di accumularsi
    if (pozzo) for (let k = 0; k < N; k++) if (fisso[k]) d[k] = 0;
    // il ghiaione oltre l'angolo di riposo scivola (solo sulla roccia; sul ghiaccio il detrito è sottile e fermo)
    // fino a convergenza: si ferma quando nessuna faccia supera l'angolo di riposo di più di 1 mm (o dopo 10⁴ passate)
    // (dossier 23: lista di celle attive invece di passate intere; stesso punto fisso, soglia 1 mm)
    { const inC = new Uint8Array(N); let coda = [];
      const metti = (k) => { if (inC[k]) return; const i = k % nx, j = (k - i) / nx; if (i < 1 || j < 1 || i > nx - 2 || j > ny - 2) return; inC[k] = 1; coda.push(k); };
      for (let k = 0; k < N; k++) if (d[k] > 0 && H[k] <= 0) metti(k);
      for (let giro = 0; coda.length && giro < 1e4; giro++) {
        const ora = coda; coda = []; for (const k of ora) inC[k] = 0;
        for (const k of ora) { if (H[k] > 0 || d[k] <= 0) continue; const i = k % nx, j = (k - i) / nx; let mosso = false;
          for (const [a, c] of VIC) { const q = (j + c) * nx + i + a, l = Math.hypot(a, c) * dx, ecc = z(k) - z(q) - pareti.riposo * l; if (ecc > 0) { const m = Math.min(d[k], ecc / 2); d[k] -= m; d[q] += m; if (m > 1e-3) { mosso = true; metti(q); } } }
          if (mosso) { metti(k); for (const [a, c] of VIC) metti((j + c) * nx + i + a); } }
      } }
    if (pozzo) for (let k = 0; k < N; k++) if (fisso[k]) d[k] = 0;
    if (log) { let vi = 0, area = 0, dm = 0; for (let k = 0; k < N; k++) { vi += H[k]; if (H[k] > 1) area++; dm = Math.max(dm, d[k]); } log(`[ghiaccio ${tA - tI} ms, vel+eros ${tB - tA}, pareti ${tC - tB}, avvezione ${tD - tC} (nsub ${nsub}), ghiaione ${Date.now() - tD}] t ${t + ciclo} anni: ghiaccio ${(vi * dx * dx / 1e9).toFixed(3)} km³ su ${(area * dx * dx / 1e6).toFixed(1)} km², detrito max ${dm.toFixed(2)} m`); }
  }
  return stato;
}
