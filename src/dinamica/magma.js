// IL MAGMA: viscosità del fuso dalla composizione e dalla temperatura, reologia della lava con cristalli, soglia di
// Bingham, rottura della camera (fonti lette nel dossier 15 §9).
//
// 1) Giordano, Russell e Dingwell 2008 (EPSL 271, eq. 1–3, tab. 1): log10 η (Pa·s) = A + B/(T − C), T in K,
//    composizione in moli % di ossidi (tutto il ferro come FeO, F come F2O−1), A = −4,55; B e C dalle combinazioni:
//    V = H2O + F2O−1, TA = TiO2 + Al2O3, FM = FeO + MnO + MgO, NK = Na2O + K2O.
export const GRD = {
  A: -4.55,
  b: [159.6, -173.3, 72.1, 75.7, -39.0, -84.1, 141.5], b11: -2.43, b12: -0.91, b13: 17.6,
  c: [2.75, 15.7, 8.3, 10.2, -12.3, -99.5], c11: 0.3,
};
// m: { SiO2, TiO2, Al2O3, FeO, MnO, MgO, CaO, Na2O, K2O, P2O5, H2O, F2O } in moli %
export function grdBC(m) {
  const x = (k) => m[k] || 0, V = x('H2O') + x('F2O'), TA = x('TiO2') + x('Al2O3'), FM = x('FeO') + x('MnO') + x('MgO'), NK = x('Na2O') + x('K2O');
  const M = [x('SiO2') + x('TiO2'), x('Al2O3'), x('FeO') + x('MnO') + x('P2O5'), x('MgO'), x('CaO'), x('Na2O') + V, V + Math.log(1 + x('H2O'))];
  let B = 0; for (let i = 0; i < 7; i++) B += GRD.b[i] * M[i];
  B += GRD.b11 * (x('SiO2') + x('TiO2')) * FM + GRD.b12 * (x('SiO2') + TA + x('P2O5')) * (NK + x('H2O')) + GRD.b13 * x('Al2O3') * NK;
  const N = [x('SiO2'), TA, FM, x('CaO'), NK, Math.log(1 + V)];
  let C = 0; for (let i = 0; i < 6; i++) C += GRD.c[i] * N[i];
  C += GRD.c11 * (x('Al2O3') + FM + x('CaO') - x('P2O5')) * (NK + V);
  return { B, C };
}
export const log10Viscosita = (m, T) => { const { B, C } = grdBC(m); return GRD.A + B / (T - C); };

// 2) La lava con cristalli (Chevrel e altri 2018, PyFLOWGO, che riprende le leggi citate):
//    viscosità relativa di Einstein–Roscoe η_r = (1 − R·φ)^(−2,5), R = 1,51;
//    soglia di Bingham (Ryerson e altri 1988, Dragoni 1989; eq. A.28) τ0 = 0,01·(e^(0,08·(T_liq − T)) − 1) + 6500·φ^2,85 Pa.
export const viscositaRelativa = (phi) => Math.pow(1 - 1.51 * phi, -2.5);
export const sogliaBingham = (Tliq, T, phi) => 0.01 * (Math.exp(0.08 * (Tliq - T)) - 1) + 6500 * Math.pow(phi, 2.85);
// fattore di Jeffreys della velocità media di una lastra di Bingham (stessa fonte, eq. 7): 1 − (3/2)·r + (1/2)·r³,
// r = τ0/τ_b; zero (ferma) per r ≥ 1
export const fattoreBingham = (r) => (r >= 1 ? 0 : 1 - 1.5 * r + 0.5 * r * r * r);

// 3) La camera (Gudmundsson 2012, JVGR 237, eq. 11 e 14): si rompe quando la sovrappressione p_e raggiunge la resistenza
//    a trazione T0 della roccia (in sito 0,5–9 MPa, per lo più 1–6); il volume eruttato è V = f·p_e·(β_p + β_m)·V_c
//    (f la frazione di fuso, β le compressibilità della roccia e del magma, V_c il volume della camera).
//    Una camera che riceve una portata Q (m³/s di magma) sale di p_e = ΔV/((β_p + β_m)·V_c).
export function camera({ Vc, betaP, betaM, T0, f = 1 }) {
  const k = (betaP + betaM) * Vc;
  let pe = 0;
  return {
    get pe() { return pe; },
    // aggiunge dV di magma; ritorna il volume eruttato (0 se la camera tiene)
    riempi(dV) { pe += dV / k; if (pe < T0) return 0; const V = f * pe * k; pe = 0; return V; },
  };
}

// 4) Il raffreddamento della lava (Chevrel e altri 2018, PyFLOWGO, eq. 1–3 e A.1–A.12, letto; il modello «base» di
//    Harris e Rowland 2001). Per unità di area della superficie (i flussi di FLOWGO divisi per la larghezza w):
//      q_rad = σ·ε·T_eff⁴, T_eff = [f(Tc⁴ − Ta⁴) + (1 − f)(Th⁴ − Ta⁴)]^¼          (A.5–A.6)
//      q_conv = h_conv·(T_conv − Ta), h_conv = U·C_H·ρ_a·c_a, T_conv = [f Tc^1,33 + (1 − f) Th^1,33]^0,75   (A.7–A.9)
//      q_cond = k_lava·(T − T_base)/h_base, h_base = d·Hb/100                            (A.11–A.12)
//    Come in FLOWGO il calore perso va tutto in cristalli (la lava resta al suo punto di cristallizzazione):
//      ρ·L·d·∂φ/∂t = q_tot,  ∂φ/∂T = φ_cresce/(T_eruz − T_solido)  (A.1)  ⇒  ∂T/∂t = −q_tot/(ρ·L·d·∂φ/∂T).
//    Crosta: T_crosta = −140·log10(t/3600) + 303 + 273,15 K (Hon e altri 1994, A.31; t in s dall'uscita).
//    Costanti lette (tabella dei parametri): σ = 5,669e-8, ε = 0,98, C_H = 3,599e-3, ρ_a = 0,4411, c_a = 1099,
//    L = 350 000 J/kg. Senza valore nella fonte, ingressi di chi chiama: U (vento), Ta, T_base, k_lava, Hb, f (copertura
//    di crosta), φ_cresce, T_eruz, T_solido. T_hot = T (il «buffer» di FLOWGO non ha valore letto).
export const FLOWGO = { sigma: 5.669e-8, eps: 0.98, CH: 3.599e-3, rhoA: 0.4411, cA: 1099, L: 3.5e5 };
export const temperaturaCrosta = (t) => -140 * Math.log10(Math.max(t, 1) / 3600) + 303 + 273.15;
export function raffreddamento({ T, d, rho, Ta, U, Tbase, kLava, Hb, f, Tcrosta, phiCresce, Teruz, Tsolido }, c = FLOWGO) {
  const Teff4 = f * (Tcrosta ** 4 - Ta ** 4) + (1 - f) * (T ** 4 - Ta ** 4);
  const qRad = c.sigma * c.eps * Teff4;
  const Tconv = Math.pow(f * Math.pow(Tcrosta, 1.33) + (1 - f) * Math.pow(T, 1.33), 0.75), qConv = U * c.CH * c.rhoA * c.cA * (Tconv - Ta);
  const qCond = (kLava * (T - Tbase)) / ((d * Hb) / 100);
  const dphidT = phiCresce / (Teruz - Tsolido), q = qRad + qConv + qCond;
  return { qRad, qConv, qCond, dTdt: -q / (rho * c.L * d * dphidT), dphidt: q / (rho * c.L * d) };
}

// COMPRESSIBILITÀ per camera() (lette): magma β_m = 1e-10 Pa⁻¹ (Rivalta e Segall 2008, tab.; basalti degassati 0,4–2e-10,
// Spera 2000); roccia β = 1e-11 Pa⁻¹ (Turcotte e Schubert, sforzi termici). La camera elastica intera ha β_c = 3/(4μ)
// (Rivalta e Segall 2008), μ il modulo di taglio della roccia (3–25 GPa a Kilauea): scelta del chiamante quale usare.
export const COMPRIMIBILITA = { magma: 1e-10, roccia: 1e-11 };
