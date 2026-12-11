// test del microbioma del suolo: le bande dei conteggi sono della letteratura, fissate prima di confrontare
import { specieDellaGilda, cellulaDi } from '../src/vita/specie.js';
import { microbioma, microbiomaLuogo, LUOGHI, nucleoAnossico, K } from '../src/vita/microbioma.js';
const err = [], m = microbioma(), m2 = microbioma();
if (JSON.stringify(m) !== JSON.stringify(m2)) err.push('non deterministico');
const banda = (nome, v, a, b) => { if (!(v >= a && v <= b)) err.push(`${nome} ${v.toExponential(2)} fuori da [${a}, ${b}]`); };
banda('batteri per g', m.batteriPerGrammo, 1e8, 1e10); // Whitman et al. 1998; Raynaud e Nunan 2014 [R]
banda('ife (m/g)', m.eucarioti.funghi.ifeMetriPerGrammo, 1, 1000); // Bååth e Söderström; Leake et al. 2004 [R]
banda('protisti per g', m.eucarioti.protistiPerGrammo, 1e3, 1e6); // Adl e Gupta 2006 [R]
banda('nematodi per g', m.eucarioti.nematodi.perGrammo, 1, 300); // prati fino a 3·10⁷ m⁻² (Yeates 1979) [R]
banda('radici (cm/cm³)', m.radici.densitaLunghezza, 1, 30); // prati, strato superficiale [R]
banda('biomassa microbica (µg C/g)', m.biomassaMicrobica, 100, 2000); // Wardle 1992; Xu et al. 2013 [R]
banda('rizoplano/suolo', m.rizosfera.rapporto, 2, 20); // Foster 1988; Semenov et al. 1999 [R]
banda('virus per g', m.virus.perGrammo, 1e7, 1e10); // Williamson et al. 2017 [R]
banda('frazione dormiente', 1 - m.dormienza.attivi, 0.5, 0.95); // Lennon e Jones 2011 [R]
// altri luoghi: bande per unità del luogo, fissate prima [R]
const altri = {
  mare: [1e5, 1e7], // per mL, strato rimescolato (Whitman 1998; Kirchman 2008)
  sedimento: [1e8, 1e10], // per cm³, sedimento costiero superficiale (Kallmeyer et al. 2012)
  intestino: [1e10, 1e12], // per g di contenuto del colon (Sender, Fuchs e Milo 2016)
  foglia: [1e4, 1e7], // per cm² di foglia (Lindow e Brandl 2003)
};
const virusBande = { mare: [1e6, 1e8], sedimento: [1e8, 1e10], intestino: [1e8, 1e11], foglia: [1e3, 1e7] }; // Wigington 2016; Danovaro 2008; Shkoporov e Hill 2019 [R]
const righe = [];
for (const k of Object.keys(LUOGHI)) {
  const r = microbiomaLuogo(k);
  banda(`${k}: cellule per ${r.unita}`, r.cellule, ...altri[k]);
  banda(`${k}: virus per ${r.unita}`, r.virus, ...virusBande[k]);
  righe.push(`${k} ${r.cellule.toExponential(1)}/${r.unita} (virus ${r.virus.toExponential(1)}, prima gilda ${r.dominante})`);
}
const mare = microbiomaLuogo('mare'), sed = microbiomaLuogo('sedimento'), gut = microbiomaLuogo('intestino');
if (sed.dominante !== 'solfato-riduttori' && !sed.gilde.find((g) => g.nome === 'solfato-riduttori' && g.perUnita > sed.gilde.find((h) => h.nome === 'metanogeni (archei)').perUnita)) err.push('nel sedimento marino i solfato-riduttori non battono i metanogeni');
if (gut.dominante !== 'fermentatori') err.push(`nell'intestino domina ${gut.dominante}, non i fermentatori`);
if (mare.dominante !== 'aerobi eterotrofi') err.push(`nel mare domina ${mare.dominante}`);
// la scala redox: in un suolo ossico i respiratori anaerobi sono rari rispetto agli aerobi
const [aer] = m.gilde, met = m.gilde.find((g) => g.nome.startsWith('metanogeni'));
if (!(met.perGrammo < aer.perGrammo / 100)) err.push('metanogeni non rari in suolo ossico');
// suolo allagato (O₂ dell'aria del suolo 100 volte più basso): la frazione anossica deve crescere
const allagato = microbioma({ aria: { O2: 0.002, CO2: 0.05, CH4: 1.9e-6, N2: 0.78 } });
if (!(allagato.ossigeno.frazioneAnossica > 10 * m.ossigeno.frazioneAnossica)) err.push('allagare non crea anossia');
// sfera anossica: con M grande il nucleo esiste e sta dentro la sfera; con M piccolo non c'è
const r0 = nucleoAnossico(1e-3, 1e-1, 0.3, 4e-10); if (!(r0 > 0 && r0 < 1e-3)) err.push(`nucleo ${r0}`);
if (nucleoAnossico(1e-3, 1e-6, 0.3, 4e-10) !== 0) err.push('nucleo con consumo minimo');
// Bessel: K₀(1) = 0,4210, K₁(1) = 0,6019 (Abramowitz e Stegun, tav. 9.8), entro 1e-3
if (Math.abs(K(0, 1) - 0.42102) > 1e-3 || Math.abs(K(1, 1) - 0.60191) > 1e-3) err.push('Bessel');
// specie (specie.js): numero dalla serie di Fisher, forme e taglie dal seme, dormienti nane [bande fissate prima]
{ const e2 = [], p = specieDellaGilda('cosmo 1/terra/prato temperato/campione 1', 'aerobi', m.gilde[0].perGrammo);
  if (!(p.S >= 1000 && p.S <= 50000)) e2.push(`specie per g ${p.S}`); // 10³–10⁴·⁷ OTU per g di suolo [R: Roesch et al. 2007]
  const forme = new Set(p.specie.map((s) => s.forma)); if (forme.size < 5) e2.push(`solo ${forme.size} forme`);
  const top = p.specie[0].peso; if (!(top > 0.005 && top < 0.2)) e2.push(`specie più comune ${top}`); // 0,5–20% [R: Delgado-Baquerizo 2018, le dominanti]
  const nane = Array.from({ length: 200 }, (_, i) => cellulaDi(p.specie[i % 50], 0, 0.5, 0.5, 0.5)).filter((c) => c.forma !== 'spora');
  if (!nane.every((c) => c.d <= 0.6 && c.d >= 0.3)) e2.push('dormienti non nane'); // 0,3–0,6 µm [R: Bakken e Olsen 1987]
  err.push(...e2.map((x) => 'specie: ' + x));
  righe.push(`specie: ok — ${p.S} specie di aerobi per g, ${forme.size} forme, la più comune ${(top * 100).toFixed(1)}% (${p.specie[0].nome})`); }
if (err.length) { console.error('microbioma: FALLITO —', err.join('; ')); process.exit(1); }
console.log(`microbioma: ok — batteri ${m.batteriPerGrammo.toExponential(1)}/g, ife ${m.eucarioti.funghi.ifeMetriPerGrammo.toFixed(0)} m/g, protisti ${m.eucarioti.protistiPerGrammo.toExponential(1)}/g, nematodi ${m.eucarioti.nematodi.perGrammo.toFixed(0)}/g, radici ${m.radici.densitaLunghezza.toFixed(1)} cm/cm³, anossico ${(m.ossigeno.frazioneAnossica * 100).toFixed(2)}% (allagato ${(allagato.ossigeno.frazioneAnossica * 100).toFixed(1)}%), rizoplano/suolo ${m.rizosfera.rapporto.toFixed(2)}, biomassa ${m.biomassaMicrobica.toFixed(0)} µg C/g, virus ${m.virus.perGrammo.toExponential(1)}/g\n  ` + righe.join('\n  '));
