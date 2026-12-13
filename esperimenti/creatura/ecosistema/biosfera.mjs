// node biosfera.mjs [catalogo.json]: il sistema intero in tre mari — fonti, gilde, specie, albero, tre specie a caso
import fs from 'node:fs'; import { biosfera } from '../../../src/vita/biosfera.js';
const cat = JSON.parse(fs.readFileSync(process.argv[2] ?? new URL('specie_larga12.json', import.meta.url), 'utf8'));
for (const [nome, K] of Object.entries({ povero: 0.005, costiero: 0.05, ricco: 0.3 })) {
  const b = biosfera(`cosmo 1/galassia 0/stella 21/pianeta 0/mare ${nome}`, cat, { mare: { K }, T: 3000 });
  console.log(`\nMARE ${nome}: ${b.quante} specie su 1 km²`); for (const f of b.fonti) console.log('  fonte', f.cibo.padEnd(8), f.perche);
  for (const g of b.gilde) console.log(`  gilda ${g.nome.padEnd(24)} ${String(g.specie).padStart(5)} specie, separata ${g.separata.toFixed(0)} Ma, corona ${g.corona.toFixed(0)} Ma — ${g.perche}`);
  for (const j of [0, Math.floor(b.quante / 2), b.quante - 1]) { const s = b.specie(j); console.log(`  specie ${j}: ${s.cibo} ${s.modo}, ${(s.massa * 1e3).toPrecision(2)} mg C, ${s.individui.toPrecision(2)} per m², sorella da ${s.sorella?.toPrecision(2) ?? '—'} Ma`); }
}
