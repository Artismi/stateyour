// node corri.mjs <specie.json> <uscita.json>: tutte le specie calcolate in tre mari, dal povero al ricco (dossier 24, passo 8)
import fs from 'node:fs'; import { ecosistema } from '../../../src/vita/ecosistema.js';
const [ing, out] = process.argv.slice(2), specie = JSON.parse(fs.readFileSync(ing, 'utf8'));
const MARI = { povero: 0.005, costiero: 0.05, ricco: 0.3 }; // mol C/m³ di alghe che i nutrienti permettono: clorofilla ~1, 10, 60 µg/L con C:Chl ~60 (Cloern 1995 [R]) [L]
const ris = {}; for (const [nome, K] of Object.entries(MARI)) {
  const e = ecosistema(specie, { mare: { K }, giorni: 1500 }); ris[nome] = { K, P: e.P, Z: e.Z, D: e.D, F: e.F, storia: e.storia.filter((_, i) => i % 5 === 0), specie: e.specie.map(({ nome, cibo, modo, R, N, biomassa, vive }) => ({ nome, cibo, modo, R, N, biomassa, vive })) };
  console.log(`\nMARE ${nome} (K ${K}): alghe ${e.P.toPrecision(3)} copepodi ${e.Z.toPrecision(3)} sciolto ${e.D.toPrecision(3)} mol C/m³, detrito ${e.F.toPrecision(3)} mol C/m²`);
  for (const s of e.specie.filter((s) => s.vive).sort((a, b) => b.biomassa - a.biomassa)) console.log('  vive', s.nome.padEnd(26), 'individui/m²', s.N.toPrecision(3), 'g C/m²', (s.biomassa * 12).toPrecision(3), 'R*', s.R.toPrecision(3));
  console.log('  estinte', e.specie.filter((s) => !s.vive).length, 'su', e.specie.length);
}
fs.writeFileSync(out, JSON.stringify(ris));
