// specie.js — LE SPECIE DI UNA GILDA: quante, quanto abbondanti, di che forma e taglia. Dossier: research_notes/Vita/23_microbioma.md § 8.
//
// Una gilda non è una cellula ripetuta: è un insieme di specie. Il numero di specie in un grammo viene dal numero di
// cellule con la serie logaritmica di Fisher, S = α·ln(1 + N/α) [R: Fisher, Corbet e Williams 1943; per i suoli
// α ≈ 10²–10³, Curtis, Sloan e Scannell 2002]. Le abbondanze relative sono lognormali (σ in unità naturali) [R: Curtis
// 2002; Shoemaker et al. 2017]. Ogni specie ha un seme: dal seme il phylum (per le quote delle sequenze nei suoli), il
// genere, la forma (repertorio del phylum), la taglia (lognormale attorno alla forma), se fa spore. Le cellule dormienti
// si rimpiccioliscono e si arrotondano (cellule nane, 0,3–0,5 µm [R: Bakken e Olsen 1987; Morita 1997]); chi fa spore
// dorme da spora. Le cellule attive hanno lunghezze del ciclo cellulare: L = L₀·2^a, con a distribuito come 2^(−a)
// (popolazione in crescita esponenziale [R: Powell 1956]).
import { hashU, seme as semeDi } from './istologia.js';

export const ALFA_FISHER = 300; // [R: Curtis et al. 2002, ordini 10²–10³; L entro la banda]
export const SIGMA_ABBONDANZA = 2; // [R: 1,5–3]
// FORME: [lunghezza, diametro] µm tipici e spread lognormale [R: Young 2006 «The selective value of bacterial shape»]
export const FORME = {
  bastoncello: { L: 1.6, d: 0.6, s: 0.3 }, cocco: { L: 0.8, d: 0.8, s: 0.25 }, vibrione: { L: 1.8, d: 0.5, s: 0.2 },
  spirillo: { L: 5, d: 0.4, s: 0.35 }, filamento: { L: 2.5, d: 0.7, s: 0.25 }, peduncolato: { L: 1.5, d: 0.55, s: 0.2 },
  sarcina: { L: 1.2, d: 1.2, s: 0.2 }, lobato: { L: 1.2, d: 1.0, s: 0.2 },
};
export const CODICE_FORMA = { bastoncello: 0, cocco: 1, vibrione: 2, spirillo: 3, filamento: 4, peduncolato: 5, sarcina: 6, lobato: 7, spora: 8 };
// phyla dei suoli: quota delle sequenze [R: Delgado-Baquerizo et al. 2018; Fierer 2017], generi e forme
export const FILI = [
  { nome: 'Proteobacteria', q: 0.3, generi: ['Bradyrhizobium', 'Pseudomonas', 'Burkholderia', 'Sphingomonas', 'Caulobacter', 'Rhodoplanes', 'Variovorax', 'Massilia', 'Lysobacter', 'Myxococcus'], forme: { bastoncello: 0.72, vibrione: 0.1, spirillo: 0.05, peduncolato: 0.06, cocco: 0.07 } },
  { nome: 'Actinobacteria', q: 0.2, generi: ['Streptomyces', 'Arthrobacter', 'Mycobacterium', 'Nocardioides', 'Gaiella', 'Solirubrobacter', 'Micromonospora', 'Rhodococcus'], forme: { filamento: 0.35, bastoncello: 0.35, cocco: 0.3 }, spore: 0.4 },
  { nome: 'Acidobacteria', q: 0.2, generi: ['Candidatus Koribacter', 'Edaphobacter', 'Granulicella', 'Bryobacter', 'Candidatus Solibacter'], forme: { bastoncello: 0.85, cocco: 0.15 } },
  { nome: 'Verrucomicrobia', q: 0.07, generi: ['Candidatus Udaeobacter', 'Chthoniobacter', 'Opitutus'], forme: { cocco: 0.75, bastoncello: 0.25 } },
  { nome: 'Bacteroidetes', q: 0.05, generi: ['Flavobacterium', 'Chitinophaga', 'Pedobacter', 'Niastella'], forme: { bastoncello: 0.75, filamento: 0.25 } },
  { nome: 'Chloroflexi', q: 0.05, generi: ['Ktedonobacter', 'Thermosporothrix', 'Herpetosiphon'], forme: { filamento: 0.7, bastoncello: 0.3 } },
  { nome: 'Planctomycetes', q: 0.04, generi: ['Gemmata', 'Isosphaera', 'Singulisphaera'], forme: { cocco: 0.85, bastoncello: 0.15 } },
  { nome: 'Firmicutes', q: 0.03, generi: ['Bacillus', 'Paenibacillus', 'Brevibacillus'], forme: { bastoncello: 0.9, cocco: 0.1 }, spore: 0.9 },
  { nome: 'Gemmatimonadetes', q: 0.02, generi: ['Gemmatimonas'], forme: { bastoncello: 1 } },
  { nome: 'Armatimonadetes', q: 0.01, generi: ['Fimbriimonas'], forme: { bastoncello: 0.6, cocco: 0.4 } },
  { nome: 'Thaumarchaeota (archei)', q: 0.03, generi: ['Nitrososphaera'], forme: { cocco: 0.8, lobato: 0.2 } },
];
// le gilde specialiste hanno i loro tassoni [R: generi tipici]
export const TASSONI_GILDA = {
  nitrosanti: [{ nome: 'Proteobacteria', generi: ['Nitrosospira', 'Nitrosomonas'], forme: { spirillo: 0.4, lobato: 0.3, bastoncello: 0.3 }, q: 0.4 }, { nome: 'Thaumarchaeota (archei)', generi: ['Nitrososphaera', 'Nitrosocosmicus'], forme: { cocco: 0.8, lobato: 0.2 }, q: 0.6 }],
  nitratanti: [{ nome: 'Nitrospirae', generi: ['Nitrospira'], forme: { vibrione: 0.6, spirillo: 0.4 }, q: 0.7 }, { nome: 'Proteobacteria', generi: ['Nitrobacter'], forme: { bastoncello: 1 }, q: 0.3 }],
  metanotrofi: [{ nome: 'Proteobacteria', generi: ['Methylocystis', 'Methylocapsa', 'Methylosinus'], forme: { bastoncello: 0.5, vibrione: 0.3, cocco: 0.2 }, q: 1 }],
  fermentatori: [{ nome: 'Firmicutes', generi: ['Clostridium', 'Ruminococcus'], forme: { bastoncello: 0.85, cocco: 0.15 }, q: 0.7, spore: 0.9 }, { nome: 'Bacteroidetes', generi: ['Bacteroides', 'Prevotella'], forme: { bastoncello: 1 }, q: 0.3 }],
  denitrificanti: [{ nome: 'Proteobacteria', generi: ['Pseudomonas', 'Paracoccus', 'Bradyrhizobium', 'Achromobacter'], forme: { bastoncello: 0.7, cocco: 0.3 }, q: 1 }],
  ferro: [{ nome: 'Proteobacteria', generi: ['Geobacter', 'Anaeromyxobacter', 'Shewanella'], forme: { bastoncello: 0.8, vibrione: 0.2 }, q: 1 }],
  solfato: [{ nome: 'Proteobacteria', generi: ['Desulfovibrio', 'Desulfobulbus'], forme: { vibrione: 0.7, bastoncello: 0.3 }, q: 0.7 }, { nome: 'Firmicutes', generi: ['Desulfotomaculum'], forme: { bastoncello: 1 }, q: 0.3, spore: 0.9 }],
  fototrofi_ossigenici: [{ nome: 'Cyanobacteria', generi: ['Microcoleus', 'Nostoc', 'Scytonema', 'Chroococcidiopsis'], forme: { filamento: 0.7, cocco: 0.3 }, q: 1 }], // croste biologiche [R: Belnap e Lange 2003]
  fototrofi_anossigenici: [{ nome: 'Proteobacteria', generi: ['Rhodopseudomonas', 'Chromatium', 'Thiocapsa'], forme: { bastoncello: 0.6, cocco: 0.4 }, q: 0.7 }, { nome: 'Chloroflexi', generi: ['Chloroflexus'], forme: { filamento: 1 }, q: 0.3 }],
  metanogeni: [{ nome: 'Euryarchaeota (archei)', generi: ['Methanosarcina'], forme: { sarcina: 1 }, q: 0.4 }, { nome: 'Euryarchaeota (archei)', generi: ['Methanothrix'], forme: { filamento: 1 }, q: 0.3 }, { nome: 'Euryarchaeota (archei)', generi: ['Methanobacterium', 'Methanocella'], forme: { bastoncello: 1 }, q: 0.3 }],
};
const sceglie = (u, pesi) => { const k = Object.keys(pesi), tot = k.reduce((s, x) => s + pesi[x], 0); let a = u * tot; for (const x of k) { a -= pesi[x]; if (a <= 0) return x; } return k[k.length - 1]; };
const gauss = (u1, u2) => Math.sqrt(-2 * Math.log(Math.max(u1, 1e-12))) * Math.cos(2 * Math.PI * u2);
const BASE36 = (n) => (n >>> 0).toString(36).toUpperCase().slice(0, 4);

// GLI ALTRI LUOGHI hanno i loro tassoni, per gilda (dove manca, quelli del suolo); «taglia» scala la forma [R: generi tipici]
export const TASSONI_LUOGO = {
  intestino: { // colon umano [R: Qin et al. 2010; Arumugam et al. 2011; Sender et al. 2016]
    fermentatori: [{ nome: 'Bacteroidetes', generi: ['Bacteroides', 'Prevotella', 'Alistipes', 'Parabacteroides'], forme: { bastoncello: 1 }, q: 0.4 },
      { nome: 'Firmicutes', generi: ['Faecalibacterium', 'Roseburia', 'Eubacterium', 'Blautia', 'Ruminococcus', 'Clostridium', 'Coprococcus'], forme: { bastoncello: 0.75, cocco: 0.25 }, q: 0.45, spore: 0.3 },
      { nome: 'Actinobacteria', generi: ['Bifidobacterium', 'Collinsella'], forme: { bastoncello: 1 }, q: 0.08 }, { nome: 'Verrucomicrobia', generi: ['Akkermansia'], forme: { cocco: 1 }, q: 0.04 },
      { nome: 'Proteobacteria', generi: ['Escherichia', 'Sutterella'], forme: { bastoncello: 1 }, q: 0.03 }],
    solfato: [{ nome: 'Desulfobacterota', generi: ['Desulfovibrio', 'Bilophila'], forme: { vibrione: 0.6, bastoncello: 0.4 }, q: 1 }],
    metanogeni: [{ nome: 'Euryarchaeota (archei)', generi: ['Methanobrevibacter', 'Methanosphaera'], forme: { cocco: 0.6, bastoncello: 0.4 }, q: 1 }],
  },
  sedimento: { // sedimento costiero [R: Hoshino et al. 2020; Dyksma et al. 2016]
    aerobi: [{ nome: 'Gammaproteobacteria', generi: ['Woeseia', 'Sulfurovum', 'Marinobacter', 'Pseudoalteromonas'], forme: { bastoncello: 0.8, vibrione: 0.2 }, q: 0.5 },
      { nome: 'Bacteroidetes', generi: ['Lutibacter', 'Maribacter', 'Robiginitalea'], forme: { bastoncello: 0.8, filamento: 0.2 }, q: 0.3 }, { nome: 'Planctomycetes', generi: ['Rhodopirellula', 'Blastopirellula'], forme: { cocco: 1 }, q: 0.2 }],
    fermentatori: [{ nome: 'Bacteroidetes', generi: ['Marinilabilia', 'Prolixibacter'], forme: { bastoncello: 1 }, q: 0.4 }, { nome: 'Chloroflexi', generi: ['Dehalococcoides', 'Anaerolinea'], forme: { filamento: 0.6, cocco: 0.4 }, q: 0.35 },
      { nome: 'Firmicutes', generi: ['Clostridium', 'Fusibacter'], forme: { bastoncello: 1 }, q: 0.25, spore: 0.8 }],
    solfato: [{ nome: 'Desulfobacterota', generi: ['Desulfobulbus', 'Desulfosarcina', 'Desulfococcus', 'Desulfobacter'], forme: { cocco: 0.4, bastoncello: 0.4, vibrione: 0.2 }, q: 1 }],
    nitrosanti: [{ nome: 'Thaumarchaeota (archei)', generi: ['Nitrosopumilus'], forme: { bastoncello: 1 }, q: 0.8, taglia: 0.5 }, { nome: 'Proteobacteria', generi: ['Nitrosococcus'], forme: { cocco: 1 }, q: 0.2 }],
    metanogeni: [{ nome: 'Euryarchaeota (archei)', generi: ['Methanococcoides', 'Methanosarcina'], forme: { cocco: 0.5, sarcina: 0.5 }, q: 1 }],
  },
  mare: { // strato rimescolato [R: Giovannoni 2017; Sunagawa et al. 2015]
    aerobi: [{ nome: 'Alphaproteobacteria', generi: ['Pelagibacter (SAR11)'], forme: { vibrione: 1 }, q: 0.35, taglia: 0.35 }, { nome: 'Alphaproteobacteria', generi: ['Ruegeria', 'Roseobacter'], forme: { bastoncello: 1 }, q: 0.15 },
      { nome: 'Bacteroidetes', generi: ['Polaribacter', 'Flavobacterium'], forme: { bastoncello: 1 }, q: 0.2 }, { nome: 'Gammaproteobacteria', generi: ['SAR86', 'Alteromonas', 'Vibrio'], forme: { bastoncello: 0.6, vibrione: 0.4 }, q: 0.2 },
      { nome: 'Cyanobacteria', generi: ['Prochlorococcus', 'Synechococcus'], forme: { cocco: 1 }, q: 0.1, taglia: 0.7 }],
    nitrosanti: [{ nome: 'Thaumarchaeota (archei)', generi: ['Nitrosopumilus'], forme: { bastoncello: 1 }, q: 1, taglia: 0.5 }],
  },
};
/** Le specie di una gilda (chiave, cellule per grammo) all'indirizzo (e, se c'è, il luogo dei suoi tassoni). → { S, specie[] (peso normalizzato, tratti) }. */
export function specieDellaGilda(indirizzo, chiave, cellulePerGrammo, massimo = 4000, luogo = null) {
  const S = Math.max(1, Math.round(ALFA_FISHER * Math.log(1 + cellulePerGrammo / ALFA_FISHER)));
  const seme = semeDi(indirizzo, `specie/${chiave}`), tassoni = TASSONI_LUOGO[luogo]?.[chiave] ?? TASSONI_GILDA[chiave] ?? FILI, n = Math.min(S, massimo);
  const specie = [];
  for (let j = 0; j < n; j++) {
    const u = (k) => hashU(seme, j, k);
    const t = tassoni[Number(sceglie(u(1), Object.fromEntries(tassoni.map((x, i) => [i, x.q]))))];
    const genere = t.generi[Math.floor(u(2) * t.generi.length)], forma = sceglie(u(3), t.forme), f = FORME[forma];
    const scala = (t.taglia ?? 1) * Math.exp(f.s * gauss(u(4), u(5))), allung = Math.exp(0.2 * gauss(u(6), u(7)));
    specie.push({ indice: j, nome: `${genere} sp. ${BASE36(hashU(seme, j, 9) * 2 ** 32)}`, phylum: t.nome, genere, forma,
      L: Math.max(f.L * scala * allung, f.d * scala), d: f.d * scala, spora: u(8) < (t.spore ?? 0), peso: Math.exp(SIGMA_ABBONDANZA * gauss(u(10), u(11))), tinta: u(12) });
  }
  const tot = specie.reduce((s, x) => s + x.peso, 0); for (const x of specie) x.peso /= tot;
  specie.sort((a, b) => b.peso - a.peso);
  return { S, specie };
}
/** Una cellula di una specie: dormiente (nana o spora) o attiva (lunghezza del ciclo). u1..u3 numeri del seme. → { forma, L, d, dormiente } µm */
export function cellulaDi(sp, attivi, u1, u2, u3) {
  if (u1 >= attivi) { // dorme
    if (sp.spora) return { forma: 'spora', L: 1.1 * Math.min(sp.d / 0.6, 1.3), d: 0.75 * Math.min(sp.d / 0.6, 1.3), dormiente: true };
    const d = Math.max(0.3, sp.d * (0.55 + 0.15 * u3)); return { forma: sp.forma === 'sarcina' ? 'sarcina' : 'cocco', L: d * (1 + 0.3 * u2), d, dormiente: true }; // nana, arrotondata
  }
  const a = -Math.log2(1 - u2 / 2); // età nel ciclo: densità ∝ 2^(−a)
  const L = sp.forma === 'cocco' || sp.forma === 'sarcina' || sp.forma === 'lobato' ? sp.L * Math.cbrt(2 ** a) : sp.d + (sp.L - sp.d) * 2 ** a * 0.75;
  return { forma: sp.forma, L, d: sp.d, dormiente: false, eta: a };
}
