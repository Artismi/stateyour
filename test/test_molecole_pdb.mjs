// test_molecole_pdb.mjs — il lettore del PDB legge gli esempi (gli atomi giusti) e la rete elastica ha 6 autovalori nulli.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { leggiStruttura, nodiRete } from '../src/molecole_pdb/pdb.js';
import { modiANM, hessiana } from '../src/molecole_pdb/anm.js';

const dir = new URL('../src/molecole_pdb/esempi/', import.meta.url);
// gli atomi attesi: le righe ATOM/HETATM del primo modello, una sola posizione alternativa per atomo
const ATTESI = { '1crn.cif': 327, '1hho.cif': 2396, '1bna.pdb': 566, '1bl8.pdb': 2824 };
for (const [f, n] of Object.entries(ATTESI)) {
  const t0 = performance.now(), s = leggiStruttura(fs.readFileSync(new URL(f, dir), 'utf8'));
  const cat = new Set(s.catene), ss = [0, 0, 0]; for (const v of s.ss) ss[v]++;
  console.log(`${f}: ${s.n} atomi, catene ${[...cat].join('')}, legami ${s.legami.length / 2}, elica ${ss[1]} foglietto ${ss[2]} (${(performance.now() - t0).toFixed(0)} ms)`);
  assert.equal(s.n, n, `${f}: atomi`);
  assert.ok(s.legami.length / 2 > s.n * 0.8, `${f}: troppi pochi legami`);
}
const crn = leggiStruttura(fs.readFileSync(new URL('1crn.cif', dir), 'utf8'));
assert.equal(crn.elementi.filter((e) => e === 'S').length, 6, 'la crambina ha 6 zolfi (3 ponti disolfuro)');
assert.ok(crn.ss.some((v) => v === 1) && crn.ss.some((v) => v === 2), 'la crambina ha eliche e foglietti');

// la rete elastica: 6 autovalori nulli (3 traslazioni + 3 rotazioni), il settimo no
for (const f of ['1crn.cif', '1hho.cif']) {
  const s = leggiStruttura(fs.readFileSync(new URL(f, dir), 'utf8')), r = nodiRete(s), t0 = performance.now();
  const { valori } = modiANM(r.posizioni, { rc: 15 * Math.cbrt(r.passo) });
  const max = valori[valori.length - 1], zeri = [...valori].filter((v) => Math.abs(v) < 1e-8 * max).length;
  console.log(`${f}: ANM ${r.nNodi} nodi (passo ${r.passo}), λ1..7 = ${[...valori.slice(0, 7)].map((v) => v.toExponential(1)).join(' ')}, ${(performance.now() - t0).toFixed(0)} ms`);
  assert.equal(zeri, 6, `${f}: autovalori nulli`);
  assert.ok(valori[6] > 1e-4 * max, `${f}: il settimo non è nullo`);
}
// e i modi sono davvero autovettori: ‖H v − λ v‖ piccolo
{ const r = nodiRete(crn), { H, n } = hessiana(r.posizioni, 15), { lambda, modi } = modiANM(r.posizioni, { rc: 15, quanti: 3 });
  for (let k = 0; k < 3; k++) { let err = 0; for (let i = 0; i < n; i++) { let hv = 0; for (let j = 0; j < n; j++) hv += H[i * n + j] * modi[k * n + j]; err = Math.max(err, Math.abs(hv - lambda[k] * modi[k * n + i])); } assert.ok(err < 1e-4, `modo ${k}: errore ${err}`); } }
console.log('test_molecole_pdb: tutto bene');
