// cellula.js — DALLA CHIMICA ALLA CELLULA: il ponte fra la RAF del luogo (P1), la protocellula (P4) e il genoma (P10).
// Dossier: research_notes/Vita/10_forme_evolutive.md, § «Dalla chimica alla cellula».
//
// La prima cellula non si inventa: nasce dove
//   1. il ramo `<luogo>/vita/abiogenesi` è 1 (P3: si può aprire solo se le catene ci sono);
//   2. l'anfifilica del luogo fa un doppio strato con i sali e il pH del luogo, sopra la sua CMC (P4: anfifilica);
//   3. una vescicola di raggio R chiude dentro almeno una copia di ogni membro della RAF (P4: rafInVescicola, campione per indirizzo).
// Il suo GENOMA è la RAF stessa: i geni sono i catalizzatori della RAF che non sono cibo (al più G, in ordine fisso:
// più reazioni catalizzate prima, poi il nome); la regolazione W[i][j] è la catalisi: j catalizza una reazione che produce i
// (+s) o che consuma i (−s), con s = log10(g/fondo) quando la RAF viene dalla chimica del luogo (reteCatalizzata), 1 altrimenti.
// Il cibo entra come ingresso dei geni prodotti direttamente dal cibo. Le uscite dei geni (dividersi, spingere, emettere,
// staccarsi) sono le stesse posizioni per tutti: quale specie fa che cosa è una convenzione del modello (dichiarato).
// La taglia della cellula è il raggio della vescicola; il suo carbonio viene dal volume (densità dichiarata in forme.js).
import { anfifilica, ripartisci, vescicole, rafInVescicola } from './protocellule.js';
import { G, NIN, NGEN } from './forme.js';

/** Il genoma dalla RAF: { cibo, reazioni: [{ reagenti, prodotti, catalizzatori, g?, fondo? }] } → { genoma, geni } */
export function genomaDallaRAF({ cibo, reazioni }) {
  const C = new Set(cibo), conta = new Map();
  for (const r of reazioni) for (const c of r.catalizzatori) if (!C.has(c)) conta.set(c, (conta.get(c) ?? 0) + 1);
  const geni = [...conta.keys()].sort((a, b) => conta.get(b) - conta.get(a) || (a < b ? -1 : a > b ? 1 : 0)).slice(0, G), pos = new Map(geni.map((x, i) => [x, i]));
  const genoma = new Float64Array(NGEN);
  for (const r of reazioni) for (const c of r.catalizzatori) {
    const j = pos.get(c); if (j === undefined) continue;
    const s = r.g && r.fondo > 0 && r.g[c] > 0 ? Math.max(0, Math.log10(r.g[c] / r.fondo)) || 1 : 1;
    for (const p of r.prodotti) { const i = pos.get(p); if (i !== undefined) genoma[i * NIN + j] += s; }
    for (const p of r.reagenti) { const i = pos.get(p); if (i !== undefined) genoma[i * NIN + j] -= s; }
  }
  for (const r of reazioni) if (r.reagenti.every((x) => C.has(x))) for (const p of r.prodotti) { const i = pos.get(p); if (i !== undefined) genoma[i * NIN + G + 2] = 1; }
  return { genoma, geni };
}

/**
 * La protocellula del luogo. luogo: { indirizzo, T, pH, sale (mol/L 1:1), smiles (anfifilica), cAnf (mol/L), R (m, raggio della
 * vescicola, dalla banda di P4), membri ({ specie: mol/L } dei membri della RAF da chiudere dentro) }, raf: { cibo, reazioni }.
 * → { esiste, perche, a (m), genoma, geni, vescicola }
 */
export function protocellula(luogo, raf, rami = {}) {
  const ev = `${luogo.indirizzo}/vita/abiogenesi`;
  if (((rami[ev] ?? 0) | 0) !== 1) return { esiste: false, perche: `il ramo ${ev} non è aperto` };
  const anf = anfifilica(luogo.smiles, { T: luogo.T, pH: luogo.pH, sale: luogo.sale ?? 0 });
  if (!anf || anf.forma !== 'doppio strato') return { esiste: false, perche: `l'anfifilica non fa un doppio strato qui (${anf?.forma ?? 'non si aggrega'})` };
  const { agg } = ripartisci(luogo.cAnf, anf.cmc); if (!(agg > 0)) return { esiste: false, perche: `sotto la CMC (${anf.cmc.toExponential(2)} mol/L)` };
  const v = vescicole(anf, agg, luogo.R); if (!v) return { esiste: false, perche: 'vescicola più piccola del suo doppio strato' };
  const dentro = rafInVescicola(luogo.membri, v.volumeInterno, `${luogo.indirizzo}/protocellula`);
  if (!dentro.tutti) return { esiste: false, perche: 'la vescicola campionata non contiene tutta la RAF', P: dentro.P };
  const { genoma, geni } = genomaDallaRAF(raf);
  return { esiste: true, perche: 'doppio strato sopra la CMC, RAF chiusa dentro', a: luogo.R, genoma, geni, vescicola: v, anfifilica: anf };
}
