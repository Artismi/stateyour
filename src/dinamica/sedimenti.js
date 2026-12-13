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

// ── TRASPORTO IN SOSPENSIONE (dossier 12 §2; Parker 2004, e-book, cap. 2 e 10) ──────────────────────────────────────
const DIETRICH = [2.891394, 0.95296, 0.056835, 0.002892, 0.000245];

/** Velocità di caduta di Dietrich 1982 per grani naturali (senza correzione di forma), m/s. */
export function velocitaCaduta(D, { R = 1.65, g = 9.81, nu = 1e-6 } = {}) {
  const Rep = (Math.sqrt(R * g * D) * D) / nu, l = Math.log(Rep), [b1, b2, b3, b4, b5] = DIETRICH;
  return Math.exp(-b1 + b2 * l - b3 * l * l - b4 * l ** 3 + b5 * l ** 4) * Math.sqrt(R * g * D);
}

/** Trascinamento al fondo di Garcia & Parker 1991 (o Wright & Parker 2004 se è data la pendenza S). */
export function trascinamento(uStar, D, { R = 1.65, g = 9.81, nu = 1e-6, S = null } = {}) {
  const vs = velocitaCaduta(D, { R, g, nu }), Rep = (Math.sqrt(R * g * D) * D) / nu;
  const A = S === null ? 1.3e-7 : 5.7e-7, Zu = (uStar / vs) * Math.pow(Rep, 0.6) * (S === null ? 1 : Math.pow(S, 0.07));
  const z5 = Zu ** 5; return (A * z5) / (1 + (A / 0.3) * z5);
}

// nodi e pesi di Gauss–Legendre a n punti (Golub–Welsch semplificato: Newton sulle radici di P_n)
function gauss(n) {
  const x = [], w = [];
  for (let i = 1; i <= n; i++) {
    let z = Math.cos((Math.PI * (i - 0.25)) / (n + 0.5)), dp = 0;
    for (let it = 0; it < 100; it++) { let p0 = 1, p1 = z; for (let k = 2; k <= n; k++) { const p2 = ((2 * k - 1) * z * p1 - (k - 1) * p0) / k; p0 = p1; p1 = p2; } dp = (n * (z * p1 - p0)) / (z * z - 1); const dz = p1 / dp; z -= dz; if (Math.abs(dz) < 1e-16) break; }
    x.push(z); w.push(2 / ((1 - z * z) * dp * dp));
  }
  return { x, w };
}

/** Portata in sospensione q_s = ∫_b^H u c dz [m²/s], profilo di Rouse–Vanoni con c_b = E, u logaritmica (k_s dato). */
export function portataSospesa({ H, uStar, D, ks, S = null, nodi = 64, R = 1.65, g = 9.81, nu = 1e-6 }) {
  const vs = velocitaCaduta(D, { R, g, nu }), E = trascinamento(uStar, D, { R, g, nu, S }), P = vs / (KAPPA * uStar);
  const b = 0.05 * H, zb = b / H, { x, w } = gauss(nodi);
  // cambio di variabile ζ = zb + (1 − zb)·t(s), t = s³(10 − 15s + 6s²): derivata nulla fino al secondo ordine a entrambi
  // gli estremi, perché il profilo è ripido al fondo e va come (1 − ζ)^P sotto la superficie (dossier 12 §2, SS2)
  let I = 0;
  for (let k = 0; k < nodi; k++) {
    const s = 0.5 * (x[k] + 1), t = s * s * s * (10 - 15 * s + 6 * s * s), z = zb + (1 - zb) * t, dz = (1 - zb) * 30 * s * s * (1 - s) * (1 - s) * 0.5;
    const c = E * Math.pow(((1 - z) / z) / ((1 - zb) / zb), P), u = (uStar / KAPPA) * Math.log((30 * z * H) / ks);
    I += w[k] * dz * u * c;
  }
  return I * H;
}

/** Trasporto totale di Engelund & Hansen 1967 (Parker 2004, cap. 12, diap. 3), solo fondi di sabbia:
 *  q_t* = (0,05/C_f)·τ*^(5/2), q_t = q_t*·√(R g D₅₀)·D₅₀ [m²/s]; τ* = u*²/(R g D₅₀), C_f = (u* ÷ U)². */
export function engelundHansen({ U, uStar, D50, R = 1.65, g = 9.81 }) {
  const Cf = (uStar / U) ** 2, ts = (uStar * uStar) / (R * g * D50);
  return (0.05 / Cf) * Math.pow(ts, 2.5) * Math.sqrt(R * g * D50) * D50;
}

/** Moto uniforme con la resistenza di Engelund & Hansen 1967 (Parker 2004, cap. 9, diap. 11 e 13): dalla profondità di
 *  attrito di pelle H_s → τ_s* = g H_s S/(R g D₅₀), τ* = √((τ_s* − 0,06)/0,4) (dune), H = R D₅₀ τ* ÷ S,
 *  U = u*s·C_fs^(−1/2) con C_fs^(−1/2) = (1/κ) ln(11 H_s/k_s), k_s = 2 D₆₅. Se τ_s* ≤ 0,06 il fondo è senza forme (τ* = τ_s*). */
export function motoUniformeEH(Hs, { S, D50, D65, R = 1.65, g = 9.81 }) {
  const usS = Math.sqrt(g * Hs * S), tsS = (usS * usS) / (R * g * D50);
  const ts = tsS > 0.06 ? Math.max(tsS, Math.sqrt((tsS - 0.06) / 0.4)) : tsS;
  const H = (R * D50 * ts) / S, U = usS * (Math.log((11 * Hs) / (2 * D65)) / KAPPA);
  return { H, U, qw: U * H, uStar: Math.sqrt(g * H * S), tauStar: ts };
}

/** Inversa: data la portata unitaria q_w, la profondità (bisezione su H_s, q_w cresce con H_s). Poi il trasporto totale. */
export function fiumeDiSabbia(qw, o) {
  let a = 2 * o.D65 / 11 * 1.0001, b = 1;
  while (motoUniformeEH(b, o).qw < qw) b *= 2;
  for (let k = 0; k < 200; k++) { const m = 0.5 * (a + b); if (motoUniformeEH(m, o).qw < qw) a = m; else b = m; if (b - a <= 4 * Number.EPSILON * b) break; }
  const st = motoUniformeEH(0.5 * (a + b), o);
  return { ...st, Hs: 0.5 * (a + b), qt: engelundHansen({ U: st.U, uStar: st.uStar, D50: o.D50, R: o.R ?? 1.65, g: o.g ?? 9.81 }) };
}
