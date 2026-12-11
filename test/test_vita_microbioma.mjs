// test del microbioma del suolo: le bande dei conteggi sono della letteratura, fissate prima di confrontare
import { microbioma, nucleoAnossico, K } from '../src/vita/microbioma.js';
const err = [], m = microbioma(), m2 = microbioma();
if (JSON.stringify(m) !== JSON.stringify(m2)) err.push('non deterministico');
const banda = (nome, v, a, b) => { if (!(v >= a && v <= b)) err.push(`${nome} ${v.toExponential(2)} fuori da [${a}, ${b}]`); };
banda('batteri per g', m.batteriPerGrammo, 1e8, 1e10); // Whitman et al. 1998; Raynaud e Nunan 2014 [R]
banda('ife (m/g)', m.eucarioti.funghi.ifeMetriPerGrammo, 1, 1000); // Bååth e Söderström; Leake et al. 2004 [R]
banda('protisti per g', m.eucarioti.protistiPerGrammo, 1e3, 1e6); // Adl e Gupta 2006 [R]
banda('nematodi per g', m.eucarioti.nematodi.perGrammo, 1, 300); // prati fino a 3·10⁷ m⁻² (Yeates 1979) [R]
banda('radici (cm/cm³)', m.radici.densitaLunghezza, 1, 30); // prati, strato superficiale [R]
if (!(m.rizosfera.rapporto > 1)) err.push('la rizosfera non è più popolata del suolo');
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
if (err.length) { console.error('microbioma: FALLITO —', err.join('; ')); process.exit(1); }
console.log(`microbioma: ok — batteri ${m.batteriPerGrammo.toExponential(1)}/g, ife ${m.eucarioti.funghi.ifeMetriPerGrammo.toFixed(0)} m/g, protisti ${m.eucarioti.protistiPerGrammo.toExponential(1)}/g, nematodi ${m.eucarioti.nematodi.perGrammo.toFixed(0)}/g, radici ${m.radici.densitaLunghezza.toFixed(1)} cm/cm³, anossico ${(m.ossigeno.frazioneAnossica * 100).toFixed(2)}% (allagato ${(allagato.ossigeno.frazioneAnossica * 100).toFixed(1)}%), rizoplano/suolo ${m.rizosfera.rapporto.toFixed(2)}`);
