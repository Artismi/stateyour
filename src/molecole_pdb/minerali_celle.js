// minerali_celle.js — LE CELLE VERE DEI MINERALI CHE LA CHIMICA DI QUESTO UNIVERSO FORMA (chimica.js minerali(), mare.js,
// suolo.js): parametri di cella, gruppo spaziale (con i generatori delle sue operazioni) e unità asimmetrica.
//
// FONTE: le strutture affinate pubblicate e raccolte nell'American Mineralogist Crystal Structure Database (AMCSD,
// rruff.geo.arizona.edu/AMS, Downs e Hall-Wallace 2003, Am. Mineral. 88:247) e nella Crystallography Open Database (COD,
// crystallography.net, CC0). Per ogni minerale qui sotto c'è l'articolo da cui la scheda AMCSD/COD viene. [a memoria]: i
// numeri sono trascritti dagli articoli citati senza scaricarne il CIF (da questa macchina crystallography.net e rruff non
// rispondevano); test/test_bagno.mjs li controlla con le distanze di legame (Si–O 1,61, Fe–O 1,9–2,1 Å…) e con la densità
// misurata (colonna «densita», g/cm³, dalle stesse schede), entro il 5 %.
//
// Le operazioni del gruppo si ottengono chiudendo i GENERATORI (le operazioni dell'International Tables, nell'origine degli
// articoli) con le traslazioni di centratura: chiudi() in bagno.js.
// Dove l'articolo dà le posizioni ma qui non sono state trascritte, «atomi» manca: la cella e Z restano vere, e gli atomi
// della composizione si dispongono alla densità vera senza sovrapposizioni (bagno.js amorfoInCella), con l'etichetta
// «cella vera, atomi dalla composizione».
const P = 'x,y,z';
const F = ['0,1/2,1/2', '1/2,0,1/2', '1/2,1/2,0'], I = ['1/2,1/2,1/2'], C = ['1/2,1/2,0'], R = ['2/3,1/3,1/3', '1/3,2/3,2/3'];
const M3M = ['-x,-y,z', 'z,x,y', 'y,x,-z', '-x,-y,-z']; // il gruppo puntuale m-3m (48 operazioni)

export const CELLE = {
  salgemma: { minerale: 'halite', formula: { Na: 1, Cl: 1 }, gruppo: 'Fm-3m', cella: [5.6402, 5.6402, 5.6402, 90, 90, 90], Z: 4, densita: 2.165,
    generatori: M3M, centratura: F, atomi: [['Na', 0, 0, 0], ['Cl', 0.5, 0.5, 0.5]], fonte: 'Walker e altri 2004, Am. Mineral. 89:204 (AMCSD)' },
  periclasio: { minerale: 'periclase', formula: { Mg: 1, O: 1 }, gruppo: 'Fm-3m', cella: [4.2117, 4.2117, 4.2117, 90, 90, 90], Z: 4, densita: 3.58,
    generatori: M3M, centratura: F, atomi: [['Mg', 0, 0, 0], ['O', 0.5, 0.5, 0.5]], fonte: 'Hazen 1976, Am. Mineral. 61:266 (AMCSD)' },
  'ferro metallico': { minerale: 'ferro α (kamacite)', formula: { Fe: 1 }, gruppo: 'Im-3m', cella: [2.8665, 2.8665, 2.8665, 90, 90, 90], Z: 2, densita: 7.874,
    generatori: M3M, centratura: I, atomi: [['Fe', 0, 0, 0]], fonte: 'Wilburn e Bassett 1978, Am. Mineral. 63:591 (AMCSD)' },
  quarzo: { minerale: 'quarzo α', formula: { Si: 1, O: 2 }, gruppo: 'P3₂21', cella: [4.9134, 4.9134, 5.4052, 90, 90, 120], Z: 3, densita: 2.648,
    generatori: ['-y,x-y,z+2/3', 'x-y,-y,-z'], centratura: [], atomi: [['Si', 0.4697, 0, 0], ['O', 0.4135, 0.2669, 0.1191]], fonte: 'Levien, Prewitt e Weidner 1980, Am. Mineral. 65:920 (AMCSD)' },
  olivina: { minerale: 'forsterite', formula: { Mg: 2, Si: 1, O: 4 }, gruppo: 'Pbnm', cella: [4.7535, 10.1943, 5.9807, 90, 90, 90], Z: 4, densita: 3.227,
    generatori: ['-x,-y,-z', 'x,y,-z+1/2', '-x+1/2,y+1/2,z'], centratura: [], sostituibile: { Mg: 'Fe' },
    atomi: [['Mg', 0, 0, 0], ['Mg', 0.9915, 0.27748, 0.25], ['Si', 0.4262, 0.09403, 0.25], ['O', 0.7657, 0.0915, 0.25], ['O', 0.2215, 0.447, 0.25], ['O', 0.2777, 0.1628, 0.0331]],
    fonte: 'Smyth e Hazen 1973, Am. Mineral. 58:588 (AMCSD)' },
  pirosseno: { minerale: 'diopside', formula: { Ca: 1, Mg: 1, Si: 2, O: 6 }, gruppo: 'C2/c', cella: [9.746, 8.899, 5.251, 90, 105.63, 90], Z: 4, densita: 3.278,
    generatori: ['-x,y,-z+1/2', '-x,-y,-z'], centratura: C, sostituibile: { Mg: 'Fe' },
    atomi: [['Ca', 0, 0.3015, 0.25], ['Mg', 0, 0.9082, 0.25], ['Si', 0.2862, 0.0933, 0.2293], ['O', 0.1156, 0.0873, 0.1422], ['O', 0.3611, 0.25, 0.318], ['O', 0.3505, 0.0176, 0.9953]],
    fonte: 'Cameron, Sueno, Prewitt e Papike 1973, Am. Mineral. 58:594 (AMCSD)' },
  magnetite: { minerale: 'magnetite', formula: { Fe: 3, O: 4 }, gruppo: 'Fd-3m (origine 1)', cella: [8.3941, 8.3941, 8.3941, 90, 90, 90], Z: 8, densita: 5.20,
    generatori: ['-x,-y,z', 'z,x,y', 'y,x,z', '-x+1/4,-y+1/4,-z+1/4'], centratura: F, atomi: [['Fe', 0, 0, 0], ['Fe', 0.625, 0.625, 0.625], ['O', 0.3799, 0.3799, 0.3799]],
    fonte: 'Fleet 1981, Acta Cryst. B37:917 (COD; u = 0,2549 nell\'origine 2)' },
  ematite: { minerale: 'ematite', formula: { Fe: 2, O: 3 }, gruppo: 'R-3c', cella: [5.0356, 5.0356, 13.7489, 90, 90, 120], Z: 6, densita: 5.27,
    generatori: ['-y,x-y,z', 'y,x,-z+1/2', '-x,-y,-z'], centratura: R, atomi: [['Fe', 0, 0, 0.3553], ['O', 0.3059, 0, 0.25]], fonte: 'Blake, Hessevick, Zoltai e Finger 1966, Am. Mineral. 51:123 (AMCSD)' },
  calcite: { minerale: 'calcite', formula: { Ca: 1, C: 1, O: 3 }, gruppo: 'R-3c', cella: [4.9896, 4.9896, 17.061, 90, 90, 120], Z: 6, densita: 2.711,
    generatori: ['-y,x-y,z', 'y,x,-z+1/2', '-x,-y,-z'], centratura: R, atomi: [['Ca', 0, 0, 0], ['C', 0, 0, 0.25], ['O', 0.2578, 0, 0.25]], fonte: 'Maslen, Streltsov, Streltsova e Ishizawa 1993, Acta Cryst. B49:636 (COD)' },
  siderite: { minerale: 'siderite', formula: { Fe: 1, C: 1, O: 3 }, gruppo: 'R-3c', cella: [4.6916, 4.6916, 15.3796, 90, 90, 120], Z: 6, densita: 3.94,
    generatori: ['-y,x-y,z', 'y,x,-z+1/2', '-x,-y,-z'], centratura: R, atomi: [['Fe', 0, 0, 0], ['C', 0, 0, 0.25], ['O', 0.2726, 0, 0.25]], fonte: 'Effenberger, Mereiter e Zemann 1981, Z. Kristallogr. 156:233 (AMCSD)' },
  dolomite: { minerale: 'dolomite', formula: { Ca: 1, Mg: 1, C: 2, O: 6 }, gruppo: 'R-3', cella: [4.8069, 4.8069, 16.0034, 90, 90, 120], Z: 3, densita: 2.86,
    generatori: ['-y,x-y,z', '-x,-y,-z'], centratura: R, atomi: [['Ca', 0, 0, 0], ['Mg', 0, 0, 0.5], ['C', 0, 0, 0.24287], ['O', 0.24796, -0.03528, 0.24402]], fonte: 'Reeder e Markgraf 1986, Am. Mineral. 71:795 (AMCSD)' },
  pirite: { minerale: 'pirite', formula: { Fe: 1, S: 2 }, gruppo: 'Pa-3', cella: [5.4166, 5.4166, 5.4166, 90, 90, 90], Z: 4, densita: 5.01,
    generatori: ['z,x,y', '-x+1/2,-y,z+1/2', '-x,-y,-z'], centratura: [], atomi: [['Fe', 0, 0, 0], ['S', 0.38504, 0.38504, 0.38504]], fonte: 'Brostigen e Kjekshus 1969, Acta Chem. Scand. 23:2186 (COD)' },
  // il ghiaccio Ih: gli ossigeni dalla cella; i protoni sono disordinati (occupazione ½ nei CIF) e si mettono con le regole
  // di Bernal e Fowler (1933): due vicini per ossigeno, uno per legame (bagno.js protoniDelGhiaccio)
  "ghiaccio d'acqua": { minerale: 'ghiaccio Ih', formula: { H: 2, O: 1 }, gruppo: 'P6₃/mmc', cella: [4.5181, 4.5181, 7.356, 90, 90, 120], Z: 4, densita: 0.917,
    generatori: ['-y,x-y,z', '-x,-y,z+1/2', 'y,x,-z', '-x,-y,-z'], centratura: [], atomi: [['O', 1 / 3, 2 / 3, 0.0625]], protoni: 'Bernal-Fowler',
    fonte: 'Röttger, Endriss, Ihringer, Doyle e Kuhs 1994, Acta Cryst. B50:644 (a 250 K) [a memoria]' },
  // cella vera, posizioni non trascritte: gli atomi dalla composizione (etichettati)
  plagioclasio: { minerale: 'albite (bassa)', formula: { Na: 1, Al: 1, Si: 3, O: 8 }, gruppo: 'C-1', cella: [8.137, 12.785, 7.159, 94.26, 116.61, 87.68], Z: 4, densita: 2.62,
    fonte: 'Armbruster, Bürgi, Kunz, Gnos, Brönnimann e Lienert 1990, Eur. J. Mineral. 2:519 (AMCSD)' },
  anortite: { minerale: 'anortite', formula: { Ca: 1, Al: 2, Si: 2, O: 8 }, gruppo: 'P-1', cella: [8.1768, 12.8768, 14.169, 93.17, 115.85, 91.22], Z: 8, densita: 2.76,
    fonte: 'Wainwright e Starkey 1971, Z. Kristallogr. 133:75 (AMCSD)' },
  'feldspato potassico': { minerale: 'ortoclasio', formula: { K: 1, Al: 1, Si: 3, O: 8 }, gruppo: 'C2/m', cella: [8.5632, 12.963, 7.2099, 90, 116.01, 90], Z: 4, densita: 2.56,
    fonte: 'Colville e Ribbe 1968, Am. Mineral. 53:25 (AMCSD)' },
  gesso: { minerale: 'gesso', formula: { Ca: 1, S: 1, O: 6, H: 4 }, gruppo: 'A2/a', cella: [5.679, 15.202, 6.522, 90, 118.43, 90], Z: 4, densita: 2.31,
    fonte: 'Pedersen e Semmingsen 1982, Acta Cryst. B38:1074 (AMCSD)' },
  anidrite: { minerale: 'anidrite', formula: { Ca: 1, S: 1, O: 4 }, gruppo: 'Amma', cella: [6.993, 6.995, 6.245, 90, 90, 90], Z: 4, densita: 2.97,
    fonte: 'Hawthorne e Ferguson 1975, Can. Mineral. 13:289 (AMCSD)' },
  caolinite: { minerale: 'caolinite', formula: { Al: 2, Si: 2, O: 9, H: 4 }, gruppo: 'C1', cella: [5.154, 8.942, 7.401, 91.69, 104.61, 89.82], Z: 2, densita: 2.63,
    fonte: 'Bish 1993, Clays Clay Miner. 41:738 (AMCSD)' },
};
// i nomi della chimica che non sono chiavi qui (sinonimi e varianti)
export const SINONIMI = { halite: 'salgemma', forsterite: 'olivina', fayalite: 'olivina', diopside: 'pirosseno', enstatite: 'pirosseno', albite: 'plagioclasio', ortoclasio: 'feldspato potassico', 'ghiaccio': "ghiaccio d'acqua", argilla: 'caolinite' };
// i minerali dei suoli e delle rocce che non hanno ancora la loro cella: il parente più vicino che ce l'ha (A MANO, dichiarato:
// stessa famiglia strutturale o chimica — feldspato generico → plagioclasio, il più comune; miche e illite → caolinite, un fillosilicato
// (1:1 invece di 2:1); anfiboli → pirosseno, catene; ossidrossidi di ferro → ematite; aragonite → calcite). Il bagno dice che è un parente.
export const VICINI = { feldspato: 'plagioclasio', mica: 'caolinite', biotite: 'caolinite', muscovite: 'caolinite', illite: 'caolinite', smectite: 'caolinite', clorite: 'caolinite', orneblenda: 'pirosseno', anfibolo: 'pirosseno', augite: 'pirosseno', goethite: 'ematite', limonite: 'ematite', ferridrite: 'ematite', aragonite: 'calcite', microclino: 'feldspato potassico', serpentino: 'olivina', 'frammenti di roccia': 'quarzo', 'vetro vulcanico': 'quarzo' };
export const cellaDi = (nome) => CELLE[nome] || CELLE[SINONIMI[nome]] || null;
