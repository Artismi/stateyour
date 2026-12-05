// debye_minerali.js — LA VIBRAZIONE DEGLI ATOMI DEI SOLIDI DALL'ELASTICITÀ MISURATA DEL MINERALE, al posto di θ_E = 0,8·500 K
// scritto a mano (bagno_pieno.worker.js).
//   · LE VELOCITÀ DEL SUONO dai moduli adiabatici dell'aggregato (K di compressione, G di taglio) e dalla densità:
//     v_s = √(G/ρ), v_p = √((K + 4G/3)/ρ); la velocità media v_m = [(2/v_s³ + 1/v_p³)/3]^(−1/3).
//   · LA TEMPERATURA DI DEBYE dall'elasticità (Anderson 1963, J. Phys. Chem. Solids 24, 909): θ_D = (h/k)·(3n/4π)^(1/3)·v_m,
//     n gli atomi per unità di volume (dalla cella vera del minerale).
//   · L'OSCILLATORE DI EINSTEIN EQUIVALENTE: lo spostamento quadratico classico di un atomo è kT/m·⟨ω⁻²⟩, e nello spettro di
//     Debye ⟨ω⁻²⟩ = 3/ω_D²; l'oscillatore unico che dà lo stesso spostamento ha ω_E = ω_D/√3, cioè θ_E = θ_D/√3.
//     (DICHIARATO: un atomo di massa m vibra come se il cristallo fosse fatto di atomi tutti come lui: gli atomi leggeri
//     vibrano di più, come nei dati di diffrazione, ma il modello non distingue i siti.)
// I MODULI (GPa) E LE DENSITÀ (g/cm³), con la fonte di ciascuno. I minerali che non sono qui tengono θ_E di prima (A MANO).
import { rad3 } from './mate.js'; // (gli stessi bit su ogni motore)
const H = 6.62607015e-34, KB = 1.380649e-23;
export const ELASTICITA = {
  // Duffy e Anderson 1989 (J. Geophys. Res. 94, 1895), tabella 18.2 di D. L. Anderson, New Theory of the Earth (2007): membri puri
  olivina: { K: 129, G: 82, rho: 3.222, fonte: 'Duffy e Anderson 1989 (forsterite)' },
  pirosseno: { K: 113, G: 67, rho: 3.277, fonte: 'Duffy e Anderson 1989 (diopside)' },
  periclasio: { K: 163, G: 131, rho: 3.583, fonte: 'Duffy e Anderson 1989 (MgO)' },
  // Mavko, Mukerji e Dvorkin, The Rock Physics Handbook (tabella dei moduli dei minerali), letta nella sintesi di una ricerca
  salgemma: { K: 24.8, G: 14.9, rho: 2.16, fonte: 'Mavko e altri, Rock Physics Handbook' },
  calcite: { K: 76.8, G: 32.0, rho: 2.71, fonte: 'Mavko e altri, Rock Physics Handbook' },
  anidrite: { K: 56.1, G: 29.1, rho: 2.98, fonte: 'Mavko e altri, Rock Physics Handbook' },
  pirite: { K: 147.4, G: 132.5, rho: 4.93, fonte: 'Mavko e altri, Rock Physics Handbook' },
};
/** θ_D (K) del minerale `nome` con `atomiPerA3` atomi per Å³; null se mancano i moduli. */
export function thetaDebye(nome, atomiPerA3) {
  const e = ELASTICITA[nome]; if (!e) return null;
  const rho = e.rho * 1000, vs = Math.sqrt((e.G * 1e9) / rho), vp = Math.sqrt(((e.K + (4 / 3) * e.G) * 1e9) / rho), vm = 1 / rad3((2 / (vs * vs * vs) + 1 / (vp * vp * vp)) / 3);
  return (H / KB) * rad3((3 * atomiPerA3 * 1e30) / (4 * Math.PI)) * vm;
}
export const thetaEinstein = (thetaD) => thetaD / Math.sqrt(3);
