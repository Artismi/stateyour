// organica_suolo.js — LA SOSTANZA ORGANICA LEGATA AI MINERALI (MAOM): le molecole organiche che nel suolo, a scala di
// nanometri, stanno sulle pareti dei grani e non sciolte nell'acqua (nell'acqua dei pori sono rare: vita/microbioma.js
// luogo.pori, glucosio a 1 µM). Il bagno (bagno_pieno.js) la mette in un guscio sulla parete dei pori, dalla parte del poro.
//
// QUANTA: il carico di carbonio per area di superficie minerale. Nei suoli e nei sedimenti si concentra attorno a
//   0,5–1 mg C/m² (l'«equivalente di un monostrato», Mayer 1994, Chem. Geol. 114:347; Keil e altri 1994) [a memoria];
//   qui il centro, 0,75 mg C/m² (CARICO_C). Lo spessore del guscio è la massa organica per m² diviso la densità della
//   sostanza organica, 1,4 g/cm³ (Rühlmann e altri 2006, Geoderma 130:272: 1,1–1,5) [a memoria]: ~1 nm. Il
//   rivestimento vero è a chiazze (Ransom e altri 1997; Kaiser e Guggenberger 2003, Eur. J. Soil Sci. 54:219): qui è
//   continuo, con lo stesso carico medio (dichiarato).
// CHE COSA: le classi del modello di miscela molecolare di Baldock e altri (2004, Mar. Chem. 92:39; Nelson e Baldock 2005)
//   ricavate dall'NMR del ¹³C nei suoli minerali, come frazioni del carbonio: carboidrati, proteine, lignina, lipidi,
//   carbone (pirogenico) [a memoria, valori indicativi di un suolo minerale coltivato o a prato; il carbonile, ~5%, è
//   distribuito sugli altri]. Ogni classe è rappresentata da molecole vere e note (i loro SMILES: openchemlib + MMFF94s),
//   a parti uguali di carbonio fra loro (A MANO, dichiarato: la scelta delle molecole rappresentative).
// Le molecole sono nella forma neutra (gli acidi carbossilici a pH del suolo sarebbero in parte ioni: dichiarato).
export const CARICO_C = 0.75e-6; // kg C per m² di superficie minerale [R a memoria: Mayer 1994]
export const RHO_ORGANICA = 1400; // kg/m³ [R a memoria: Rühlmann e altri 2006]
export const CLASSI = [
  { nome: 'carboidrati', fC: 0.35, molecole: { cellobiosio: 'OC[C@H]1O[C@@H](O[C@H]2[C@H](O)[C@@H](O)C(O)O[C@@H]2CO)[C@H](O)[C@@H](O)[C@@H]1O', xilobiosio: 'OC1COC(OC2COC(O)C(O)C2O)C(O)C1O', 'N-acetilglucosammina': 'CC(=O)NC1C(O)OC(CO)C(O)C1O', 'acido galatturonico': 'OC1OC(C(=O)O)C(O)C(O)C1O' } },
  { nome: 'proteine', fC: 0.2, molecole: { 'Ala-Gly-Ser': 'CC(N)C(=O)NCC(=O)NC(CO)C(=O)O', 'Leu-Asp-Lys': 'CC(C)CC(N)C(=O)NC(CC(=O)O)C(=O)NC(CCCCN)C(=O)O', 'Gly-Pro-Glu': 'NCC(=O)N1CCCC1C(=O)NC(CCC(=O)O)C(=O)O' } },
  { nome: 'lignina', fC: 0.17, molecole: { 'guaiacilglicerolo-β-guaiacil etere': 'COc1cc(ccc1O)C(O)C(CO)Oc1ccccc1OC', 'alcol coniferilico': 'COc1cc(/C=C/CO)ccc1O', 'acido vanillico': 'COc1cc(C(=O)O)ccc1O', 'acido siringico': 'COc1cc(C(=O)O)cc(OC)c1O' } },
  { nome: 'lipidi', fC: 0.17, molecole: { 'acido palmitico': 'CCCCCCCCCCCCCCCC(=O)O', 'acido stearico': 'CCCCCCCCCCCCCCCCCC(=O)O', 'n-nonacosano': 'C'.repeat(29) } },
  { nome: 'carbone pirogenico', fC: 0.11, molecole: { pirene: 'c1cc2ccc3cccc4ccc(c1)c2c34', coronene: 'c1cc2ccc3ccc4ccc5ccc6ccc1c7c2c3c4c5c67' } },
];
export const SMILES_ORGANICI = Object.fromEntries(CLASSI.flatMap((c) => Object.entries(c.molecole)));
const MASSA = { C: 12.011, H: 1.008, O: 15.999, N: 14.007 };
// gli atomi di un SMILES semplice (C, N, O, aromatici minuscoli; gli idrogeni dalla valenza): basta a contare C e massa
export function formulaSmiles(sm) {
  const at = [], leg = []; let prec = -1, ordine = 1; const pila = [], anelli = {};
  const t = sm.replace(/\[C@@?H?\]/g, 'C').replace(/\/|\\/g, '');
  for (let i = 0; i < t.length; i++) { const ch = t[i];
    if (ch === '(') { pila.push(prec); continue; } if (ch === ')') { prec = pila.pop(); continue; }
    if (ch === '=') { ordine = 2; continue; } if (ch === '#') { ordine = 3; continue; }
    if (/\d/.test(ch)) { if (anelli[ch] != null) { leg.push([anelli[ch], prec, at[prec].ar && at[anelli[ch]].ar ? 1.5 : ordine]); delete anelli[ch]; } else anelli[ch] = prec; ordine = 1; continue; }
    const ar = /[cno]/.test(ch), e = ch.toUpperCase(); at.push({ e, ar }); const k = at.length - 1; if (prec >= 0) leg.push([prec, k, ar && at[prec].ar ? 1.5 : ordine]); prec = k; ordine = 1; }
  const val = { C: 4, N: 3, O: 2 }, usa = at.map(() => 0); for (const [a, b, o] of leg) { usa[a] += o; usa[b] += o; }
  const f = { C: 0, H: 0, O: 0, N: 0 }; at.forEach((a, k) => { f[a.e]++; f.H += Math.max(0, Math.round(val[a.e] - usa[k] - (a.ar ? 0.5 : 0))); });
  return f;
}
/** la fase organica del guscio: { nome, stato: 'organico', specie: { nome: frazione molare }, densita, spessoreA, caricoC, legge } */
export function faseOrganica({ caricoC = CARICO_C } = {}) {
  const specie = {}; let massaPerC = 0, totN = 0;
  for (const c of CLASSI) { const k = Object.keys(c.molecole).length; for (const [nome, sm] of Object.entries(c.molecole)) { const f = formulaSmiles(sm), nC = f.C, m = Object.entries(f).reduce((a, [e, n]) => a + n * MASSA[e], 0);
    const moli = c.fC / k / nC; specie[nome] = moli; totN += moli; massaPerC += moli * m; } }
  for (const k in specie) specie[k] /= totN; massaPerC /= 12.011; // (kg di sostanza organica per kg di carbonio)
  const spessoreA = ((caricoC * massaPerC) / RHO_ORGANICA) * 1e10;
  return { nome: 'sostanza organica legata ai minerali', stato: 'organico', volume: 0, specie, densita: RHO_ORGANICA, spessoreA, caricoC,
    legge: `guscio di ${(spessoreA / 10).toFixed(2)} nm sulle pareti: ${(caricoC * 1e6).toFixed(2)} mg C/m² (Mayer 1994), ${massaPerC.toFixed(2)} g di sostanza per g di C, ${RHO_ORGANICA / 1000} g/cm³; classi di Baldock 2004` };
}
