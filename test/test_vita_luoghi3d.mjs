// test_vita_luoghi3d.mjs — i contesti degli altri luoghi (campione.js contestoLuogo) e i loro tassoni (specie.js). Regole, fissate prima:
//  1. sedimento, intestino e mare sono saturi d'acqua; 2. le cellule per «grammo» del contesto sono quelle di microbioma.js per
//  unità divise per la massa dell'unità; 3. nell'intestino niente aerobi e le specie dei fermentatori sono di generi del colon
//  (Bacteroides, Prevotella, Faecalibacterium…), non del suolo; 4. nel mare almeno una specie di Pelagibacter fra le 20 più
//  comuni degli aerobi, più piccola di 0,3 µm [R: Giovannoni 2017, 0,1–0,2 µm]; 5. il sedimento ha minerali e il mare nessun granello;
//  6. la neve marina ha 10⁸–10⁹ batteri per mL [R: Simon et al. 2002] e da 10 a 10⁴ volte quelli dell'acqua intorno; 7. il colon ha la
//  parete, col muco interno fra 20 e 200 µm [R: Johansson et al. 2008]; 8. ogni oggetto ha un nome, una taglia (d₁ < d₂) e un conto
//  (per grammo o quota di volume < 0,1); 9. i virus del sedimento sono fra 10⁸ e 10¹⁰ per cm³ [R: Danovaro et al. 2008].
import { contestoLuogo } from '../src/camera/campione.js';
import { microbiomaLuogo } from '../src/vita/microbioma.js';
import { specieDellaGilda, TASSONI_LUOGO } from '../src/vita/specie.js';
const err = [];
for (const n of ['sedimento', 'intestino', 'mare']) { const c = contestoLuogo(n), m = c.rete?.microbioma ?? microbiomaLuogo(n); // il mare prende il microbioma dalla rete (rete.js)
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
{ const nv = contestoLuogo('neve'), mm = contestoLuogo('mare'); const bn = nv.vita.mb.gilde.reduce((a, g) => a + g.perGrammo, 0), bm = mm.vita.mb.gilde.reduce((a, g) => a + g.perGrammo, 0);
  if (!(bn >= 1e8 && bn <= 1e9 * 1.0001)) err.push(`neve: ${bn.toExponential(1)} batteri/mL`); if (!(bn / bm >= 10 && bn / bm <= 1e4)) err.push(`neve/mare ${(bn / bm).toFixed(0)}`);
  const ci = contestoLuogo('intestino').parete; if (!ci || !(ci.muco >= 20e-6 && ci.muco <= 200e-6)) err.push('parete del colon');
  for (const n of ['sedimento', 'intestino', 'mare', 'neve']) for (const o of contestoLuogo(n).oggetti ?? []) if (!o.nome || !(o.d[0] < o.d[1]) || !((o.perGrammo > 0) || (o.volume > 0 && o.volume < 0.1))) err.push(`${n}: oggetto ${o.nome}`);
  const vs = contestoLuogo('sedimento').virus.perGrammo; if (!(vs >= 1e8 && vs <= 1e10)) err.push(`virus del sedimento ${vs.toExponential(1)}`);
  console.log(`neve: ${bn.toExponential(1)} batteri/mL (${(bn / bm).toFixed(0)}× il mare); muco del colon ${(ci.muco * 1e6).toFixed(0)} µm; virus del sedimento ${vs.toExponential(1)}/cm³`); }
if (err.length) { console.error('luoghi3d: FALLITO —', err.join('; ')); process.exit(1); }
console.log('luoghi3d: ok');
