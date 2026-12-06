// test_chimica_inorganica.mjs — la speciazione acquosa (src/chimica/speciazione.js) contro le uscite pubblicate di PHREEQC.
// Tolleranze fissate PRIMA nel dossier research_notes/Chimica/0_mappa.md §8 (1 e 2). node strumenti/nodo.cjs test/test_chimica_inorganica.mjs
// I numeri di riferimento sono copiati da examples/ex1.out ed ex2.out del repository usgs-coupled/phreeqc3 (ramo master,
// 6 dicembre 2026), calcolati da PHREEQC 3 con lo stesso phreeqc.dat che sta in src/chimica/dati/.
import { caricaBanca } from '../src/chimica/banca.js';
import { soluzione, dielettrica } from '../src/chimica/speciazione.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const B = await caricaBanca();
// (i blocchi che examples/ex1 aggiunge alla banca: l'uranio, tali e quali)
const URANIO = `SOLUTION_MASTER_SPECIES
        U       U+4     0.0     238.0290     238.0290
        U(4)    U+4     0.0     238.0290
        U(5)    UO2+    0.0     238.0290
        U(6)    UO2+2   0.0     238.0290
SOLUTION_SPECIES
U+4 = U+4
        log_k          0.0
U+4 + 4 H2O = U(OH)4 + 4 H+
        log_k          -8.538
        delta_h        24.760 kcal
U+4 + 5 H2O = U(OH)5- + 5 H+
        log_k          -13.147
        delta_h        27.580 kcal
U+4 + 2 H2O = UO2+ + 4 H+ + e-
        log_k          -6.432
        delta_h        31.130 kcal
U+4 + 2 H2O = UO2+2 + 4 H+ + 2 e-
        log_k          -9.217
        delta_h        34.430 kcal
UO2+2 + H2O = UO2OH+ + H+
        log_k          -5.782
        delta_h        11.015 kcal
2UO2+2 + 2H2O = (UO2)2(OH)2+2 + 2H+
        log_k          -5.626
        delta_h        -36.04 kcal
3UO2+2 + 5H2O = (UO2)3(OH)5+ + 5H+
        log_k          -15.641
        delta_h        -44.27 kcal
UO2+2 + CO3-2 = UO2CO3
        log_k          10.064
        delta_h        0.84 kcal
UO2+2 + 2CO3-2 = UO2(CO3)2-2
        log_k          16.977
        delta_h        3.48 kcal
UO2+2 + 3CO3-2 = UO2(CO3)3-4
        log_k          21.397
        delta_h        -8.78 kcal
PHASES
Uraninite
        UO2 + 4 H+ = U+4 + 2 H2O
        log_k          -3.490
        delta_h        -18.630 kcal
END
`;
const BU = await caricaBanca('phreeqc.dat', URANIO);

prova('ε dell\'acqua a 25 °C (Bradley–Pitzer) = 78,4 ± 0,1', Math.abs(dielettrica(298.15) - 78.4) <= 0.1, dielettrica(298.15).toFixed(3));

// 1. ESEMPIO 1: l'acqua di mare di Nordstrom et al. (1979), con l'uranio (l'ingresso di examples/ex1, tale e quale)
{
  const sol = soluzione(BU, { tC: 25, pH: 8.22, pe: 8.451, redox: 'O(0)/O(-2)', unita: 'ppm', densita: 1.023, totali: {
    Ca: 412.3, Mg: 1291.8, Na: 10768.0, K: 399.1, Fe: 0.002, Mn: [0.0002, { redox: 'pe' }], Si: 4.28, Cl: 19353.0,
    Alkalinity: [141.682, { as: 'HCO3' }], 'S(6)': 2712.0, 'N(5)': [0.29, { gfw: 62.0 }], 'N(-3)': [0.03, { as: 'NH4' }],
    U: [3.3, { unita: 'ppb', redox: 'N(5)/N(-3)' }], 'O(0)': [1.0, { fase: 'O2(g)', si: -0.7 }] } });
  // (ex1.out, «Distribution of species»: log molalità)
  const RIF = { 'OH-': -5.568, 'H+': -8.098, 'HCO3-': -2.793, 'MgHCO3+': -3.543, 'NaHCO3': -3.832, 'MgCO3': -4.009, 'CO3-2': -4.385, 'CaCO3': -4.515,
    'CO2': -4.862, 'KHCO3': -5.531, 'UO2(CO3)3-4': -7.897, 'UO2(CO3)2-2': -8.773, 'CaHCO3+': -9.461, 'MnCO3': -9.537, 'Ca+2': -2.004, 'CaSO4': -3.138,
    'CaOH+': -7.048, 'Cl-': -0.247, 'MnCl+': -8.963, 'HCl': -9.417, 'K+': -1.986, 'KSO4-': -3.613, 'Mg+2': -1.315, 'MgSO4': -2.218, 'Mg(SO4)2-2': -3.664,
    'MgOH+': -4.931, 'Mn+2': -8.664, 'NH4+': -5.798, 'NH3': -7.140, 'NH4SO4-': -7.221, 'NO3-': -5.314, 'Na+': -0.323, 'NaSO4-': -2.027, 'Na2SO4': -6.008,
    'O2': -3.660, 'SO4-2': -1.907, 'HSO4-': -8.752, 'H4SiO4': -4.151, 'H3SiO4-': -5.494, 'H2SiO4-2': -9.961, 'Fe(OH)3': -7.557, 'Fe(OH)4-': -8.148,
    'Fe(OH)2+': -8.641, 'UO2CO3': -11.194, 'UO2OH+': -13.567 };
  let peggio = 0, chi = '', mancano = [];
  for (const [n, v] of Object.entries(RIF)) { const s = sol.specie.find((x) => x.nome === n); if (!s) { mancano.push(n); continue; } const d = Math.abs(Math.log10(s.m) - v); if (d > peggio) { peggio = d; chi = n; } }
  prova('ex1: log molalità di 46 specie entro 0,02', peggio <= 0.02 && !mancano.length, `peggiore ${chi} ${peggio.toFixed(4)}${mancano.length ? ', mancano ' + mancano : ''}`);
  // (ex1.out, «Saturation indices»)
  const SI = { Anhydrite: -0.94, Aragonite: 0.66, Arcanite: -5.15, Calcite: 0.78, Chalcedony: -0.52, Chrysotile: 3.38, 'CO2(g)': -3.35, Dolomite: 2.49,
    Epsomite: -2.82, 'Fe(OH)3(a)': 0.18, Goethite: 6.08, Gypsum: -0.72, 'H2O(g)': -1.51, Halite: -2.48, Hausmannite: 1.59, Hematite: 14.17,
    Hexahydrite: -2.99, 'Jarosite-K': -7.70, Kieserite: -3.35, Manganite: 2.40, Melanterite: -19.44, Mirabilite: -2.96, 'NH3(g)': -8.87, 'O2(g)': -0.70,
    Pyrochroite: -8.08, Pyrolusite: 6.97, Quartz: -0.09, Rhodochrosite: -3.24, Sepiolite: 1.16, 'Sepiolite(d)': -1.74, Siderite: -13.12, 'SiO2(a)': -1.35,
    Sylvite: -3.54, Talc: 6.06, Thenardite: -4.23, Uraninite: -12.77 };
  let ps = 0, chiS = '', mS = [];
  for (const [n, v] of Object.entries(SI)) { const x = sol.si[n]; if (!x) { mS.push(n); continue; } const d = Math.abs(x.si - v); if (d > ps) { ps = d; chiS = n; } }
  // (le uscite hanno due decimali: lo scarto di arrotondamento, 0,005, sta dentro la tolleranza)
  prova('ex1: 36 indici di saturazione entro 0,02', ps <= 0.02 && !mS.length, `peggiore ${chiS} ${ps.toFixed(4)}${mS.length ? ', mancano ' + mS : ''}`);
  prova('ex1: forza ionica 0,6737 entro 1 %', Math.abs(sol.mu / 0.6737 - 1) <= 0.01, sol.mu.toFixed(4));
  prova('ex1: attività dell\'acqua 0,981 entro 0,001', Math.abs(sol.aw - 0.9806) <= 0.001, sol.aw.toFixed(4));
  prova('ex1: pe della coppia O(-2)/O(0) 12,4018 entro 0,02', Math.abs(sol.coppie['O(0)/O(-2)'] - 12.4018) <= 0.02, sol.coppie['O(0)/O(-2)']?.toFixed(4));
  prova('ex1: pe della coppia N(-3)/N(5) 4,6756 entro 0,02', Math.abs(sol.coppie['N(5)/N(-3)'] - 4.6756) <= 0.02, sol.coppie['N(5)/N(-3)']?.toFixed(4));
  const molali = { Ca: 1.066e-2, Cl: 5.657e-1, Na: 4.854e-1, 'S(6)': 2.926e-2, Alkalinity: 2.406e-3, U: 1.437e-8 }; let pm = 0;
  for (const [k, v] of Object.entries(molali)) pm = Math.max(pm, Math.abs(Math.log10(sol.totali[k] / v)));
  prova('ex1: le unità (ppm → mol/kgw) danno i totali di PHREEQC entro 0,02 in log', pm <= 0.02, pm.toFixed(4));
}

// 2. ESEMPIO 2: acqua pura con gesso e anidrite (1 mol ciascuno), a 25, 50 e 75 °C; il pH dalla carica
{
  const RIF = [ // (ex2.out: passi 1, 26 e 51) [°C, fase stabile, log m(Ca), acqua (kg), SI dell'altra fase]
    [25, 'Gypsum', Math.log10(1.493e-2), 0.9645, -0.23], [50, 'Anhydrite', Math.log10(1.443e-2), 1.036, -0.03], [75, 'Anhydrite', Math.log10(9.004e-3), 1.036, -0.23]];
  for (const [tC, stabile, lCa, W, siAltra] of RIF) {
    const sol = soluzione(B, { tC, pH: { carica: true, pH: 7 }, pe: 4, totali: {}, fasi: { Gypsum: [0, 1], Anhydrite: [0, 1] } });
    const altra = stabile === 'Gypsum' ? 'Anhydrite' : 'Gypsum', ca = sol.specie.filter((s) => s.porta['Ca()']).reduce((a, s) => a + s.m, 0);
    const ok = sol.fasi[stabile].presente && !sol.fasi[altra].presente && Math.abs(Math.log10(ca) - lCa) <= 0.02 && Math.abs(sol.acqua / W - 1) <= 0.005 && Math.abs(sol.fasi[altra].si - siAltra) <= 0.02;
    prova(`ex2 a ${tC} °C: resta ${stabile}, Ca, acqua e SI di ${altra}`, ok, `Ca ${(Math.log10(ca) - lCa).toFixed(4)} in log, acqua ${sol.acqua.toFixed(4)} kg, SI ${altra} ${sol.fasi[altra].si.toFixed(3)}, pH ${sol.pH.toFixed(3)}`);
  }
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
