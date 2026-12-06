// tappeti.js — TAPPETI MICROBICI: luce, biomassa che regge e colore visto da sopra. Dossier: research_notes/Vita/6a_tappeti_luce_colore.md.
//
// Spettri molari misurati (PhotochemCAD 2.1a, omlc.org: Chl a in etere n. 123, Bchl a in toluene n. 135, β-carotene in esano
// n. 041), mediati sulle 21 bande di colore_acqua.js (400–700 nm ogni 15, ±7,5 nm), in M⁻¹ cm⁻¹ (×0,1 → m²/mol).
// τ(λ) = ln10·Σ εᵢσᵢ; fotoni assorbiti Φ = Σ E₀(1 − e^{−τ}); biomassa X* radice di e_γ·Φ(X) = m(T)·X (Φ concava: unica);
// colore: Kubelka–Munk a due flussi per uno strato finito sulla sabbia, K/S = a/b_b con b_b delle cellule (Vaillancourt et al.
// 2004: 4·10⁻⁶ m²/mg C a 510 nm, ±57%, preso costante in λ: dichiarato); nei tre colori con pesiStella(T) di colore_acqua.js (importato, non modificato).
// Rami: vita/abiogenesi (P3) e vita/fotosintesi_ossigenica, con peso ignoto (null). Funzione pura: niente numeri casuali.
import { BANDE, TRE_BANDE, pesiStella } from '../camera/colore_acqua.js';
import { mantenimento } from './organismi.js';

export const EPSILON = Object.freeze({ // M⁻¹ cm⁻¹ alle 21 bande
  chlA: [61113, 75212, 91868, 11424, 1385, 1045, 1662, 1867, 2923, 3532, 3012, 5652, 6457, 6940, 12530, 10368, 13811, 62373, 36371, 2090, 622],
  bchlA: [38034, 11033, 5699, 4226, 3023, 2365, 2165, 2167, 2616, 4289, 6084, 13782, 22567, 12374, 3989, 2753, 3147, 3636, 4427, 6646, 9984],
  caroteni: [58788, 84693, 108114, 130388, 121546, 109824, 75072, 20728, 4005, 1339, 884, 518, 818, 637, 883, 997, 1178, 781, 461, 321, 259],
});
export const MASSA_MOLARE = { chlA: 893.5, bchlA: 911.5 }; // g/mol
export const C_SU_CHL = [20, 200]; // g/g (Geider 1987), banda
export const E_FOTONE = [40, 60]; // kJ/mol di fotoni catturati (478 kJ/mol diviso 8–12 fotoni), banda
export const CAROTENI_SU_CHL = 0.3; // molare (dichiarato)
export const BB_CARBONIO = 4e-6 * 1000 * 12.011; // m²/C-mol (Vaillancourt et al. 2004: 4·10⁻⁶ m² per mg C)
const H = 6.62607015e-34, C = 299792458, NA = 6.02214076e23, C2 = 0.014388;

/** Fotoni per banda (mol m⁻² s⁻¹) da corpo nero a T con irradianza totale I (W/m²). */
export function fotoni(T, I) {
  const tot = (Math.PI ** 4 / 15) * (T / C2) ** 4; // ∫ λ⁻⁵/(e^{c₂/λT} − 1) dλ, λ in m
  return BANDE.map((l) => { const x = l * 1e-9, f = (15e-9 / (x ** 5 * (Math.exp(C2 / (x * T)) - 1))) / tot; return (I * f) / ((H * C) / x) / NA; });
}

const PIGMENTI = { ossigenico: ['chlA', MASSA_MOLARE.chlA], anossigenico: ['bchlA', MASSA_MOLARE.bchlA] };
/** τ(λ) per X C-mol/m² di tappeto del tipo dato. */
export function profonditaOttica(tipo, X, cSuChl = 63) {
  const [p, M] = PIGMENTI[tipo], s = (X * 12.011) / (cSuChl * M) * 0.1 * Math.LN10; // mol pigmento/m² × (m²/mol per M⁻¹cm⁻¹) × ln10
  return BANDE.map((_, i) => s * (EPSILON[p][i] + CAROTENI_SU_CHL * EPSILON.caroteni[i]));
}

/** Biomassa che regge (C-mol/m²): radice di e_γ·Φ(X) = m(T)·X; 0 se il tappeto non regge. */
export function biomassaTappeto({ tipo, T, Tstella, I, cSuChl = 63, eFotone = 50 }) {
  const E = fotoni(Tstella, I), m = mantenimento(T) / 3600; // kJ/(C-mol·s)
  const Phi = (X) => { const t = profonditaOttica(tipo, X, cSuChl); return E.reduce((s, e, i) => s + e * -Math.expm1(-t[i]), 0); };
  const t1 = profonditaOttica(tipo, 1, cSuChl), pendenza = eFotone * E.reduce((s, e, i) => s + e * t1[i], 0);
  if (!(pendenza > m)) return 0;
  let a = 0, b = (eFotone * E.reduce((s, e) => s + e, 0)) / m; // Φ ≤ tutti i fotoni
  for (let k = 0; k < 200; k++) { const x = (a + b) / 2; if (eFotone * Phi(x) > m * x) a = x; else b = x; }
  return (a + b) / 2;
}

// la sabbia di colore_acqua.js (sRGB a 8 bit a 650, 550, 450 nm → lineare), interpolata in linea retta e costante fuori
const SABBIA = TRE_BANDE.sabbia.map((c) => Math.pow(c / 255, 2.2));
const sabbia = (l) => (l <= 450 ? SABBIA[2] : l >= 650 ? SABBIA[0] : l < 550 ? SABBIA[2] + ((SABBIA[1] - SABBIA[2]) * (l - 450)) / 100 : SABBIA[1] + ((SABBIA[0] - SABBIA[1]) * (l - 550)) / 100);
export const RIFLETTANZA_SABBIA = BANDE.map(sabbia);

/** Kubelka (1948): strato con assorbimento aA e retrodiffusione bA per area (adimensionali) su un fondo di riflettanza Rs. */
export function kubelkaMunk(aA, bA, Rs) {
  const S = bA, q = aA / bA, A = 1 + q, B = Math.sqrt(q * (2 + q));
  if (B < 1e-8) return (S - Rs * S + Rs) / (S - Rs * S + 1); // limite senza assorbimento
  const ct = B / Math.tanh(B * S);
  return (1 - Rs * (A - ct)) / (A - Rs + ct);
}

/** Spettro → tre colori lineari sotto la stella a T. */
export function treColori(R, T) { const p = pesiStella(T), out = [0, 0, 0]; for (let i = 0; i < R.length; i++) for (let c = 0; c < 3; c++) out[c] += p[i][c] * R[i]; return out; }

/**
 * Il tappeto nel luogo. luogo: { indirizzo, T (K), Tstella, I (W/m² media sul giorno), riducente (bool: H₂S o Fe²⁺), copertura f }
 * → { tipo, X (C-mol/m²), riflettanza [21], rgb, eventi }
 */
export function tappeto(luogo, rami = null, parametri = {}) {
  const ev = (n) => `${luogo.indirizzo}/vita/${n}`, esito = (n) => (rami?.[ev(n)] ?? 0) | 0;
  const tipo = !esito('abiogenesi') ? null : esito('fotosintesi_ossigenica') ? 'ossigenico' : luogo.riducente ? 'anossigenico' : null;
  const X = tipo && luogo.I > 0 ? biomassaTappeto({ tipo, T: luogo.T, Tstella: luogo.Tstella, I: luogo.I, ...parametri }) : 0;
  const f = X > 0 ? (luogo.copertura ?? 1) : 0, t = X > 0 ? profonditaOttica(tipo, X, parametri.cSuChl) : null;
  const R = RIFLETTANZA_SABBIA.map((s, i) => (t ? f * kubelkaMunk(t[i], BB_CARBONIO * X, s) : 0) + (1 - f) * s);
  return { tipo: X > 0 ? tipo : null, X, riflettanza: R, rgb: treColori(R, luogo.Tstella), eventi: { abiogenesi: ev('abiogenesi'), fotosintesi_ossigenica: ev('fotosintesi_ossigenica') }, peso: null };
}
