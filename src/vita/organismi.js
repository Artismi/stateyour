// organismi.js — I PRIMI ORGANISMI IN FORMA CHIUSA: quanta vita regge l'energia chimica del luogo, senza simulare una
// cellula. Dossier: research_notes/Vita/5_primi_organismi.md.
//
// 1. ENERGIA DEL LUOGO (Amend e Shock 2001, FEMS Microbiol. Rev. 25, 175, per il metodo): ΔG_r = ΔG°_r(T) + RT·Σ νᵢ ln aᵢ,
//    con le attività del luogo (gas in bar, soluti in mol/L, acqua 1). ΔG°_r(T) da Gibbs–Helmholtz con ΔH° costante:
//    ΔG°(T) = ΔG°(T₀)·T/T₀ + ΔH°(T₀)·(1 − T/T₀) (trascura ΔCp: errore che cresce con |T − T₀|, dichiarato).
//    ΔGf° e ΔHf° a 298,15 K: tavole NBS (Wagman et al. 1982, J. Phys. Chem. Ref. Data 11, suppl. 2) [R].
// 2. RESA E MANTENIMENTO (Heijnen e van Dijken 1992, Biotechnol. Bioeng. 39, 833; Tijhuis, van Loosdrecht e Heijnen
//    1993, ivi 42, 509; nella forma riportata da IOP Conf. Ser. Mater. Sci. Eng. 1143, 012016 (2021), eq. 3 [V2]):
//      dissipazione per C-mole di biomassa  D = 200 + 18·(6 − c)^1,8 + exp[((3,8 − γ)²)^0,16·(3,6 + 0,4·c)]  kJ/C-mol,
//      mantenimento  m = 4,5·exp[−(70000/R)·(1/T − 1/298)]  kJ/(C-mol·h),
//    con c gli atomi di carbonio e γ il grado di riduzione della fonte di carbonio (CO₂: c = 1, γ = 0). Biomassa
//    CH₁,₈O₀,₅N₀,₂ (una C-mole = 24,6 g secchi). Gli autotrofi che devono invertire il trasporto d'elettroni dissipano di
//    più (fino a ~3500 kJ/C-mol, Heijnen, van Loosdrecht e Tijhuis 1992, Biotechnol. Bioeng. 40, 1139 [R]): banda.
// 3. BIOMASSA STAZIONARIA (bilancio d'energia, regime A/B): la potenza catabolica P = J·(−ΔG) (J: moli di reazione per
//    litro e secondo che il luogo fornisce) paga crescita e mantenimento:
//      dX/dt = (P − m·X)/D − d·X   →   X* = P/(m + d·D),
//    d il ricambio (mortalità, lavaggio). Senza ricambio X* = P/m: il massimo che quell'energia regge.
// 4. LIMITE ENERGETICO: sotto un |ΔG| minimo nessuna cellula conserva energia (banda 10–20 kJ/mol: ~10 per i
//    metanogeni nei sedimenti, Hoehler et al., NASA 20010083361 [Va]; ~20, il «quanto biologico», Schink 1997 [Va]).
//    Sotto 10: X* = 0; sopra 20: X* pieno; in mezzo il risultato è dichiarato «incerto» (si danno entrambi).
// 5. CELLULE: X* (C-mol/L) → cellule/L con il carbonio per cellula, banda 20–150 fg C (procarioti marini, Lee e
//    Fuhrman 1987, Appl. Environ. Microbiol. 53, 1298; E. coli ~0,3 pg secchi, Neidhardt 1990) [R]. Sotto ~100 µm le
//    cellule sono oggetti: il loro numero nel volume è Poisson (poisson di gillespie.js, per indirizzo).
import { poisson, N_A } from './gillespie.js';

export const R = 8.314462618e-3; // kJ/(mol·K)
const T0 = 298.15;
// ΔGf°, ΔHf° (kJ/mol) a 298,15 K — Wagman et al. 1982 (NBS). (g) gas, (aq) soluto, (l) liquido.
export const FORMAZIONE = {
  'H2O(l)': [-237.13, -285.83], 'H2(g)': [0, 0], 'O2(g)': [0, 0], 'CO2(g)': [-394.36, -393.51], 'CH4(g)': [-50.72, -74.81],
  'H2(aq)': [17.72, -4.2], 'CO2(aq)': [-385.98, -413.8], 'CH4(aq)': [-34.33, -89.04], 'O2(aq)': [16.4, -11.7],
  'CH3COO-(aq)': [-369.31, -486.01], 'HS-(aq)': [12.08, -17.6], 'SO4(2-)(aq)': [-744.53, -909.27], 'H+(aq)': [0, 0],
  // per il microbioma del suolo (microbioma.js): stesse tavole NBS [R]; il glucosio in soluzione da Wagman 1982 [R, da rileggere]
  'HCO3-(aq)': [-586.77, -691.99], 'NH4+(aq)': [-79.31, -132.51], 'NO2-(aq)': [-32.2, -104.6], 'NO3-(aq)': [-108.74, -205.0],
  'N2(g)': [0, 0], 'Fe2+(aq)': [-78.9, -89.1], 'Fe(OH)3(s)': [-696.5, -823.0], 'C6H12O6(aq)': [-917.22, -1263.78],
};
// le reazioni catabolitiche (per mole di reazione), quelle dei primi metabolismi a idrogeno (Weiss et al. 2016) e la respirazione d'H₂
export const CATABOLISMI = {
  metanogenesi: { 'CO2(g)': -1, 'H2(g)': -4, 'CH4(g)': 1, 'H2O(l)': 2 },
  acetogenesi: { 'CO2(g)': -2, 'H2(g)': -4, 'CH3COO-(aq)': 1, 'H+(aq)': 1, 'H2O(l)': 2 },
  solfatoriduzione: { 'SO4(2-)(aq)': -1, 'H2(g)': -4, 'H+(aq)': -1, 'HS-(aq)': 1, 'H2O(l)': 4 },
  idrogenoOssidazione: { 'H2(g)': -1, 'O2(g)': -0.5, 'H2O(l)': 1 },
};

/** ΔG°_r(T) e ΔH°_r (kJ/mol) di una reazione { specie: ν }. */
export function standard(reazione, T = T0) {
  let G = 0, H = 0; for (const [s, nu] of Object.entries(reazione)) { const f = FORMAZIONE[s]; if (!f) throw new Error(`organismi: ${s} senza dati`); G += nu * f[0]; H += nu * f[1]; }
  return { G: (G * T) / T0 + H * (1 - T / T0), H };
}
/** ΔG_r (kJ/mol) nel luogo: attivita = { specie: a } (gas in bar, soluti in mol/L; H+ = 10^−pH; acqua e mancanti = 1). */
export function energiaLibera(reazione, T, attivita = {}) {
  let q = 0; for (const [s, nu] of Object.entries(reazione)) { const a = s === 'H2O(l)' ? 1 : attivita[s] ?? 1; q += nu * Math.log(a); }
  return standard(reazione, T).G + R * T * q;
}

/** Dissipazione per C-mole di biomassa (kJ/C-mol): c atomi di C, γ grado di riduzione della fonte di carbonio. */
export const dissipazione = (c, gamma) => 200 + 18 * Math.pow(6 - c, 1.8) + Math.exp(Math.pow((3.8 - gamma) ** 2, 0.16) * (3.6 + 0.4 * c));
/** Mantenimento (kJ per C-mole e per ora) a T (K). */
export const mantenimento = (T) => 4.5 * Math.exp((-70000 / (R * 1000)) * (1 / T - 1 / 298));
export const DG_MINIMO = [10, 20]; // kJ/mol (banda)
export const CARBONIO_CELLULA = [20e-15, 150e-15]; // g C per cellula (banda)

/**
 * La biomassa che il luogo regge. luogo: { J (mol/L/s), dG (kJ/mol, < 0), T, ricambio (1/s, di suo 0), c, gamma (di suo CO₂) }.
 * → { X: C-mol/L, P: kJ/(L·s), D, m (kJ/(C-mol·s)), stato: 'vivibile' | 'incerto' | 'no', cellule: [min, max] per L }
 */
export function biomassa({ J, dG, T, ricambio = 0, c = 1, gamma = 0 }) {
  const D = dissipazione(c, gamma), m = mantenimento(T) / 3600, P = J * Math.max(0, -dG), X = P / (m + ricambio * D);
  const stato = -dG >= DG_MINIMO[1] ? 'vivibile' : -dG >= DG_MINIMO[0] ? 'incerto' : 'no', Xv = stato === 'no' ? 0 : X;
  return { X: Xv, P, D, m, stato, cellule: CARBONIO_CELLULA.map((g) => (Xv * 12.011) / g).reverse() };
}

/** Le cellule nel volume V (L) del luogo che si guarda: un numero di Poisson per indirizzo. */
export const celluleNelLuogo = (X, V, carbonioCellula, indirizzo) => poisson((X * 12.011 * V) / carbonioCellula, indirizzo, 'vita/cellule');
export { N_A };
