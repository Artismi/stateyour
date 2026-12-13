// carsismo.js — CINETICA DI DISSOLUZIONE DELLA CALCITE di Plummer, Wigley & Parkhurst 1978, nella forma implementata da
// PHREEQC (Parkhurst & Appelo 2013, USGS TM 6-A43, parola chiave RATES, primo esempio; codice BASIC letto):
//   r_f = k1·a(H⁺) + k2·a(CO₂,aq) + k3·a(H₂O)   [mmol cm⁻² s⁻¹]
//   log k1 = 0,198 − 444/T;  log k2 = 2,84 − 2177/T;  log k3 = −5,86 − 317/T (t ≤ 25 °C), −1,1 − 1737/T (t > 25 °C)
//   r = r_f·(1 − Ω^(2/3)),  Ω = 10^SI (avvicinamento all'equilibrio come in PHREEQC).
// Dossier research_notes/Ricerca e sviluppo/13_carsismo.md. Il tempo d'innesco dei condotti (Dreybrodt) NON è qui:
// le fonti non sono state lette (prompt P9 nel dossier 7b).

/** Costanti di velocità [cm/s per k1, k2; mmol cm⁻² s⁻¹ per k3] alla temperatura T [K]. */
export function costantiPWP(T) {
  const tc = T - 273.15;
  return {
    k1: Math.pow(10, 0.198 - 444.0 / T),
    k2: Math.pow(10, 2.84 - 2177.0 / T),
    k3: tc <= 25 ? Math.pow(10, -5.86 - 317.0 / T) : Math.pow(10, -1.1 - 1737.0 / T),
  };
}

/** Velocità netta di dissoluzione [mol cm⁻² s⁻¹] (positiva = dissolve) dalle attività e dall'indice di saturazione. */
export function velocitaCalcite({ T, aH, aCO2, aH2O = 1, SI }) {
  const { k1, k2, k3 } = costantiPWP(T);
  return 1e-3 * (k1 * aH + k2 * aCO2 + k3 * aH2O) * (1 - Math.pow(10, (2 / 3) * SI));
}

/** Arretramento della parete [m/s] per una velocità r [mol cm⁻² s⁻¹]: volume molare della calcite V_m [m³/mol]. */
export const arretramento = (r, Vm = 36.93e-6) => r * 1e4 * Vm;
