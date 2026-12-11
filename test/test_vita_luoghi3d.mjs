// test_vita_luoghi3d.mjs — i contesti degli altri luoghi (campione.js contestoLuogo) e i loro tassoni (specie.js). Regole, fissate prima:
//  1. sedimento, intestino e mare sono saturi d'acqua; 2. le cellule per «grammo» del contesto sono quelle di microbioma.js per
//  unità divise per la massa dell'unità; 3. nell'intestino niente aerobi e le specie dei fermentatori sono di generi del colon
//  (Bacteroides, Prevotella, Faecalibacterium…), non del suolo; 4. nel mare almeno una specie di Pelagibacter fra le 20 più
//  comuni degli aerobi, più piccola di 0,3 µm [R: Giovannoni 2017, 0,1–0,2 µm]; 5. il sedimento ha minerali e il mare nessun granello.
import { contestoLuogo } from '../src/camera/campione.js';
import { microbiomaLuogo } from '../src/vita/microbioma.js';
import { specieDellaGilda, TASSONI_LUOGO } from '../src/vita/specie.js';
const err = [];
for (const n of ['sedimento', 'intestino', 'mare']) { const c = contestoLuogo(n), m = microbiomaLuogo(n);
  if (c.acqua.theta !== 1 || c.acqua.rCap !== Infinity) err.push(`${n} non saturo`);
  const tot = c.vita.mb.gilde.reduce((s, g) => s + g.perGrammo, 0) * c.densita; if (Math.abs(tot / m.cellule - 1) > 1e-9) err.push(`${n}: ${tot} contro ${m.cellule}`);
  console.log(`${n}: ${c.descrizione}`); }
const gi = contestoLuogo('intestino').vita.mb.gilde, g = Object.fromEntries(gi.map((x) => [x.chiave, x.perGrammo]));
if (g.aerobi > 0) err.push('aerobi nel colon');
const generiColon = new Set(TASSONI_LUOGO.intestino.fermentatori.flatMap((t) => t.generi));
const fe = specieDellaGilda('cosmo 1/terra/intestino/campione 1', 'fermentatori', g.fermentatori, 4000, 'intestino').specie;
if (!fe.every((s) => generiColon.has(s.genere))) err.push('generi del suolo nel colon');
const ma = specieDellaGilda('cosmo 1/terra/mare/campione 1', 'aerobi', contestoLuogo('mare').vita.mb.gilde[0].perGrammo, 4000, 'mare').specie.slice(0, 20).filter((s) => s.genere.startsWith('Pelagibacter'));
if (!ma.length || !ma.every((s) => s.d < 0.3)) err.push(`Pelagibacter: ${ma.map((s) => s.d.toFixed(2))}`);
if (!contestoLuogo('sedimento').classi.length || contestoLuogo('mare').classi.length) err.push('granelli');
console.log(`colon: ${fe.slice(0, 4).map((s) => s.nome).join(', ')}; mare: ${ma.length} Pelagibacter fra i primi 20 aerobi (Ø ${ma.map((s) => s.d.toFixed(2)).join(', ')} µm)`);
if (err.length) { console.error('luoghi3d: FALLITO —', err.join('; ')); process.exit(1); }
console.log('luoghi3d: ok');
