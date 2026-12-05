// moto_acqua.js — GENERATO da strumenti/moto_acqua.mjs (non si scrive a mano): la gabbia e l'attrito di una molecola
// d'acqua liquida misurati dalla dinamica di mW (1000 molecole, 30 ps per temperatura, volume di 298 K).
//   Ω₀ = √(⟨F²⟩/(3mkT)), la frequenza di Einstein del liquido; D dallo spostamento quadratico medio (Molinero e Moore 2009:
//   6,5·10⁻⁵ cm²/s a 298 K); γ = kT/(mD); σ = v_termica/Ω₀ per asse. T è la temperatura misurata della corsa.
//   260.2 K: 131 cm⁻¹, D = 3.374e-5 cm²/s
//   278.0 K: 129 cm⁻¹, D = 4.730e-5 cm²/s
//   301.2 K: 127 cm⁻¹, D = 5.965e-5 cm²/s
//   318.0 K: 127 cm⁻¹, D = 7.301e-5 cm²/s
//   341.0 K: 126 cm⁻¹, D = 8.979e-5 cm²/s
//   358.6 K: 126 cm⁻¹, D = 1.059e-4 cm²/s
//   376.1 K: 125 cm⁻¹, D = 1.198e-4 cm²/s
import { esp } from './mate.js'; // (gli stessi bit su ogni motore)
export const TABELLA_ACQUA = [{"T":260.1935227331981,"Omega0":0.024623020779954752,"D":0.00033743890671788677},{"T":278.04234829848843,"Omega0":0.024314723806356884,"D":0.00047295405414981206},{"T":301.16452764876357,"Omega0":0.023989237623124982,"D":0.0005964929201155729},{"T":317.99157946593556,"Omega0":0.023873553950474285,"D":0.000730108330345204},{"T":340.95791645440204,"Omega0":0.023714617567744428,"D":0.0008979354390912859},{"T":358.59990598680935,"Omega0":0.023646212972356636,"D":0.0010587772232030683},{"T":376.0590371534647,"Omega0":0.02361599383602627,"D":0.0011983129792787256}];
export const MOTO_ACQUA = { T: 301.16452764876357, Omega0: 0.023989237623124982, D: 0.0005964929201155729, gamma: 0.023302279560154366, sigma: 0.1554123059698976 };
const KCAL = 0.0019872041, CONV = 4.184e-4, MASSA = 18.015;
/** Ω₀ e γ alla temperatura T, dalle LEGGI ADATTATE a tutte le misure (minimi quadrati): ln D = a − b/T (Arrhenius: una
 *  sola energia d'attivazione nell'intervallo) e Ω₀ = c + d·T. Le misure di una corsa sono rumorose (D di qualche per cento);
 *  l'adattamento le media. Fuori dalla griglia si estrapola la stessa legge entro 260–380 K e
 *  si tiene il capo oltre (DICHIARATO). */
export const LEGGE_ACQUA = {"a":-3.9307072382304318,"b":1048.892225585572,"c":0.026677572737278357,"d":-0.000008493315523146843,"Tmin":260,"Tmax":380};
export function motoAcqua(T) {
  const Tc = Math.min(LEGGE_ACQUA.Tmax, Math.max(LEGGE_ACQUA.Tmin, T)), Omega0 = LEGGE_ACQUA.c + LEGGE_ACQUA.d * Tc, D = esp(LEGGE_ACQUA.a - LEGGE_ACQUA.b / Tc);
  return { T, Omega0, D, gamma: (KCAL * T * CONV) / MASSA / D };
}
