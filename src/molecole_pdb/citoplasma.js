// citoplasma.js — IL CITOPLASMA DI UN BATTERIO A SCALA DI MOLECOLE: le piccole molecole che ci sono davvero, alle
// concentrazioni misurate. Quando la mira della scena micro (vita/micro3d.js) è dentro una cellula, il bagno è questo.
//
// I METABOLITI: Escherichia coli in crescita esponenziale su glucosio, concentrazioni assolute misurate per LC-MS con
//   standard marcati (Bennett, Kimball, Gao, Osterhout, Van Dien e Rabinowitz 2009, Nat. Chem. Biol. 5:593, tab. 1)
//   [a memoria, da rileggere]: i più abbondanti, che sono quasi tutta la massa del metaboloma (il glutammato da solo ~40%).
//   La carica è quella a pH 7,6 del citoplasma (Slonczewski e altri 2009, pH interno 7,4–7,8) [a memoria]: gli acidi
//   carbossilici e i fosfati come ioni, gli amminoacidi come zwitterioni.
// IL CATIONE: K⁺ è il catione principale del citoplasma, 0,2–0,6 M secondo l'osmolarità (Epstein 2003, Prog. Nucleic Acid
//   Res. 75:293) [a memoria]; qui è quanto chiude la carica degli anioni (ATP e gli altri nucleotidi sono in buona parte
//   legati al Mg²⁺, qui non separato: dichiarato).
// CHE COSA MANCA (dichiarato): le proteine (300 g/L, il 20% del volume: vita/molecole.js CITOPLASMA_BATTERIO, coi codici PDB)
//   e l'RNA; qui l'acqua occupa anche il loro posto.
export const METABOLITI = { // nome: [SMILES (carica a pH 7,6), mol/L]
  glutammato: ['[NH3+][C@@H](CCC(=O)[O-])C(=O)[O-]', 96e-3],
  glutatione: ['[NH3+][C@@H](CCC(=O)N[C@@H](CS)C(=O)NCC(=O)[O-])C(=O)[O-]', 17e-3],
  'fruttosio-1,6-bisfosfato': ['OC1(COP(=O)([O-])[O-])OC(COP(=O)([O-])[O-])C(O)C1O', 15e-3],
  ATP: ['Nc1ncnc2c1ncn2C1OC(COP(=O)([O-])OP(=O)([O-])OP(=O)([O-])[O-])C(O)C1O', 9.6e-3],
  'UDP-N-acetilglucosammina': ['CC(=O)NC1C(O)C(O)C(CO)OC1OP(=O)([O-])OP(=O)([O-])OCC1OC(n2ccc(=O)[nH]c2=O)C(O)C1O', 9.2e-3],
  UTP: ['O=c1ccn(C2OC(COP(=O)([O-])OP(=O)([O-])OP(=O)([O-])[O-])C(O)C2O)c(=O)[nH]1', 8.3e-3],
  'glucosio-6-fosfato': ['OC1OC(COP(=O)([O-])[O-])C(O)C(O)C1O', 7.9e-3],
  GTP: ['Nc1nc2n(C3OC(COP(=O)([O-])OP(=O)([O-])OP(=O)([O-])[O-])C(O)C3O)cnc2c(=O)[nH]1', 4.9e-3],
  aspartato: ['[NH3+][C@@H](CC(=O)[O-])C(=O)[O-]', 4.2e-3],
  valina: ['CC(C)[C@H]([NH3+])C(=O)[O-]', 4.0e-3],
  glutammina: ['NC(=O)CC[C@H]([NH3+])C(=O)[O-]', 3.8e-3],
  alanina: ['C[C@H]([NH3+])C(=O)[O-]', 2.6e-3],
};
export const SMILES_CITOPLASMA = Object.fromEntries(Object.entries(METABOLITI).map(([k, v]) => [k, v[0]]));
// la carica netta di un SMILES (le cariche scritte fra parentesi quadre)
export const caricaSmiles = (sm) => [...sm.matchAll(/\[[^\]]*?([+-])(\d?)\]/g)].reduce((a, m) => a + (m[1] === '+' ? 1 : -1) * (+m[2] || 1), 0);
/** il campione del citoplasma per bagno_luogo.js faseAcqua: { acquaPerM3, ioni, gas, T, densita } */
export function campioneCitoplasma({ T = 298 } = {}) {
  const NA = 6.02214076e23, ioni = {}, gas = {}; let eq = 0;
  for (const [nome, [sm, c]] of Object.entries(METABOLITI)) { const z = caricaSmiles(sm); (z ? ioni : gas)[nome] = { perM3: c * 1000 * NA }; eq -= z * c; }
  ioni['K+'] = { perM3: eq * 1000 * NA }; // (K⁺ chiude la carica: dichiarato sopra)
  return { acquaPerM3: (997 / 18.015e-3) * NA, ioni, gas, T, densita: 1030, salinita: 0, kPiu: eq, // (densità A MANO: acqua con ~0,3 M di soluti)
    legge: `metaboliti di E. coli (Bennett e altri 2009), K⁺ ${(eq * 1000).toFixed(0)} mM a chiudere la carica; senza le proteine` };
}
