// molecole.js — LA CELLULA A SCALA MOLECOLARE (prototipo 22g, terza parte). Che cosa riempie una fibra muscolare tra
// le strutture del modello (istologia.js), e quanto: specie, masse, concentrazioni → raggi, frazioni di volume, diffusione.
// Le masse e le concentrazioni sono di letteratura, segnate [R] (da rileggere); le forme chiuse sono fisica.
// Il disegno (strumenti/molecole3d.mjs) dispone le molecole con serie con nome: qui solo i numeri e i conti.

/** Raggio minimo di una proteina globulare (nm) dalla massa (Da): sfera con densità 1,37 g/cm³ (volume parziale
 *  specifico 0,73 cm³/g). R = (3·M·v̄ / (4π·N_A))^(1/3) = 0,066·M^(1/3) nm (Erickson 2009, Biol. Proced. Online 11, 32) [R]. */
export const V_SPECIFICO = 0.73; // cm³/g [R]
export function raggioProteina(M) {
  const v = (M * V_SPECIFICO) / 6.02214076e23; // cm³
  return Math.cbrt((3 * v) / (4 * Math.PI)) * 1e7; // nm
}
/** Frazione di volume occupata da proteine a concentrazione c (g/L). */
export const frazioneVolume = (c) => (c * V_SPECIFICO) / 1000;
/** Diffusione di Stokes–Einstein (m²/s) di una sfera di raggio r (m) in un mezzo di viscosità η (Pa·s) a T (K). */
export const diffusione = (r, eta, T) => (1.380649e-23 * T) / (6 * Math.PI * eta * r);

// Proteine solubili del sarcoplasma. Nel muscolo scheletrico la gran parte delle proteine solubili sono gli enzimi
// della glicolisi (Scopes; Kraft et al.) [R]. Massa dell'oligomero (Da), numero di subunità, quota sul totale in massa
// delle proteine solubili [R: ordini di grandezza, da rileggere — LIBERO entro il fattore 2].
export const SARCOPLASMA = Object.freeze([
  { nome: 'mioglobina', M: 17e3, sub: 1, quota: 0.1, pdb: '1MBN', tinta: [0.85, 0.12, 0.16] },
  { nome: 'creatina chinasi', M: 86e3, sub: 2, quota: 0.15, pdb: '1I0E', tinta: [0.1, 0.62, 0.66] },
  { nome: 'gliceraldeide-3-fosfato deidrogenasi', M: 144e3, sub: 4, quota: 0.15, pdb: '1U8F', tinta: [0.25, 0.72, 0.25] },
  { nome: 'aldolasi', M: 157e3, sub: 4, quota: 0.1, pdb: '1ALD', tinta: [0.95, 0.55, 0.12] },
  { nome: 'enolasi', M: 94e3, sub: 2, quota: 0.08, pdb: '2PSN', tinta: [0.18, 0.42, 0.92] },
  { nome: 'piruvato chinasi', M: 232e3, sub: 4, quota: 0.1, pdb: '1PKN', tinta: [0.62, 0.28, 0.85] },
  { nome: 'lattato deidrogenasi', M: 140e3, sub: 4, quota: 0.07, pdb: '1I10', tinta: [0.92, 0.32, 0.6] },
  { nome: 'glicogeno fosforilasi', M: 194e3, sub: 2, quota: 0.05, pdb: '1GPB', tinta: [0.95, 0.82, 0.25] },
  { nome: 'parvalbumina', M: 12e3, sub: 1, quota: 0.05, pdb: '4CPV', tinta: [0.4, 0.85, 0.75] },
  { nome: 'altre', M: 50e3, sub: 1, quota: 0.15, tinta: [0.55, 0.55, 0.5] },
]);
// Matrice mitocondriale: complessi del ciclo di Krebs e della β-ossidazione, più densi [R].
export const MATRICE = Object.freeze([
  { nome: 'citrato sintasi', M: 98e3, sub: 2, quota: 0.25, pdb: '3ENJ', tinta: [0.78, 0.15, 0.55] },
  { nome: 'malato deidrogenasi', M: 70e3, sub: 2, quota: 0.25, pdb: '1MLD', tinta: [0.55, 0.2, 0.75] },
  { nome: 'aconitasi', M: 83e3, sub: 1, quota: 0.2, pdb: '7ACN', tinta: [0.95, 0.35, 0.55] },
  { nome: 'piruvato deidrogenasi (frammenti)', M: 250e3, sub: 4, quota: 0.3, tinta: [0.4, 0.22, 0.6] },
]);
export const CONCENTRAZIONE = Object.freeze({
  sarcoplasma: 200, // g/L di proteine solubili (citoplasma tipico 200–300 g/L, Ellis 2001) [R]
  matrice: 500, // g/L (fino a ≈500 g/L, Srere 1980) [R]
  viscositaCitosol: 3e-3, // Pa·s, ≈3× l'acqua per i soluti piccoli (Luby-Phelps 2000) [R]
});
// Strutture a scala nm (tutte [R]).
export const NANO = Object.freeze({
  d10: 37e-9, // distanza dei piani 1,0 del reticolo dei filamenti a riposo (raggi X, Millman 1998) → passo a = 2·d10/√3
  spessoRaggio: 6.5e-9, spessoCorona: 14.3e-9, spessoTeste: 3, spessoTorsione: 40, // miosina: fusto, corone ogni 14,3 nm, 3 teste ruotate di 40°
  actinaPasso: 2.75e-9, actinaRotazione: -166.15, actinaRaggio: 2.5e-9, actinaSub: 42e3, // elica genetica dell'actina F
  tropomiosinaRaggio: 1e-9,
  microtubuloRaggio: 12.5e-9, protofilamenti: 13, tubulina: 4e-9, // monomero ≈4 nm lungo l'asse
  doppioStrato: 4.5e-9, // spessore idrofobico + teste ≈ 4–5 nm
  caveola: 70e-9, // diametro 50–100 nm; molto numerose nel sarcolemma del muscolo
  glicogeno: 25e-9, // particella β 20–30 nm (Prats et al. 2018); 1–2% del peso umido
  cristaPasso: 40e-9, cristaLume: 15e-9, atpSintasi: 10e-9, // creste lamellari; testa F1 ≈10 nm
  reticoloRaggio: 30e-9, // tubuli longitudinali del reticolo sarcoplasmatico 30–60 nm
});
/** Riempimento a griglia: ogni cella di lato L (nm) ospita al più una molecola per ciascuna di `strati` griglie
 *  sfalsate. Probabilità per cella perché la frazione di volume media sia φ. Se supera 1, il disegno non riesce a
 *  raggiungere φ e lo dice (realizzata < attesa). */
export function riempimento(specie, c, L, strati = 2) {
  const tot = specie.reduce((s, x) => s + x.quota / x.M, 0); // numero relativo di molecole per unità di massa
  const specieN = specie.map((x) => ({ ...x, n: x.quota / x.M / tot, r: raggioProteina(x.M / x.sub), R: raggioProteina(x.M) }));
  const Vm = specieN.reduce((s, x) => s + x.n * (4 / 3) * Math.PI * x.R ** 3, 0);
  const phi = frazioneVolume(c), p = (phi * L ** 3) / (strati * Vm);
  return { specie: specieN, phi, p: Math.min(1, p), realizzata: Math.min(1, p) * strati * Vm / L ** 3, Vm };
}
