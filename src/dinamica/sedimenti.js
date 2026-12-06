// sedimenti.js — TRASPORTO AL FONDO ED EXNER (dossier research_notes/Ricerca e sviluppo/12_sedimenti.md). Shields;
// Meyer-Peter & Müller 1948 con la correzione di Wong & Parker 2006; attrito logaritmico di Keulegan 1938 con
// k_s = 2,5 D; Exner a volumi finiti sopravvento. Tutto in SI.

export const KAPPA = 0.41;
export const LEGGI = Object.freeze({ WongParker: { a: 3.97, tc: 0.0495 }, MPM: { a: 8, tc: 0.047 } });

/** Coefficiente d'attrito di Keulegan per profondità h e diametro D. */
export const attrito = (h, D) => { const l = Math.log((11 * h) / (2.5 * D)) / KAPPA; return 1 / (l * l); };

/** Portata solida per unità di larghezza [m²/s] data profondità h, portata liquida unitaria q, sedimento. */
export function portataSolida(h, q, s) {
  const { D, rhoS = 2650, rho = 1000, g = 9.81, legge = LEGGI.WongParker } = s, R = rhoS / rho - 1, u = q / h;
  const tau = rho * attrito(h, D) * u * u, ts = tau / ((rhoS - rho) * g * D);
  return ts > legge.tc ? legge.a * Math.pow(ts - legge.tc, 1.5) * Math.sqrt(R * g * D) * D : 0;
}

/** dq_s/dz con pelo libero fisso (h = H − z): derivata analitica per la catena h → τ_b → τ* → q*. */
export function derivataPortata(h, q, s) {
  const { D, rhoS = 2650, rho = 1000, g = 9.81, legge = LEGGI.WongParker } = s, R = rhoS / rho - 1, u = q / h;
  const L = Math.log((11 * h) / (2.5 * D)), tau = rho * attrito(h, D) * u * u, ts = tau / ((rhoS - rho) * g * D);
  if (ts <= legge.tc) return 0;
  const dTau_dh = tau * (-2 / (h * L) - 2 / h), dts_dh = dTau_dh / ((rhoS - rho) * g * D);
  const dq_dh = 1.5 * legge.a * Math.sqrt(ts - legge.tc) * dts_dh * Math.sqrt(R * g * D) * D;
  return -dq_dh;
}

/** Un passo di Exner su dominio periodico, flusso sopravvento (u > 0). z: Float64Array delle quote del fondo. */
export function passoExner(z, dx, dt, H, q, s, porosita) {
  const N = z.length, qs = new Float64Array(N), nz = new Float64Array(N);
  for (let i = 0; i < N; i++) qs[i] = portataSolida(H - z[i], q, s);
  for (let i = 0; i < N; i++) nz[i] = z[i] - (dt / ((1 - porosita) * dx)) * (qs[i] - qs[(i - 1 + N) % N]);
  return nz;
}
