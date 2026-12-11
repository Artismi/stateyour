// impronta_dinamica.mjs — l'IMPRONTA (sha1) dello stato della dinamica dopo passi noti: la cella di mare con acqua e ioni
// è la scatola d'equilibrio di mW con 18 Na⁺ e 18 Cl⁻: periodica (300 passi) e, nello spazio aperto, con le molecole del
// centro mobili e le altre ferme (rilassamento e 300 passi reversibili); poi il volo dei gas e il moto in forma chiusa.
// Non genera il mondo (la generazione è del ramo principale): misura solo la dinamica. Stampa una riga JSON.
// Serve a test_stessi_bit.mjs, che la fa calcolare a due motori diversi (il V8 di Electron e quello di node) e le confronta.
import { createHash } from 'node:crypto';
import { TEMPLATE_MW } from '../src/camera/acqua_mw.js';
import { creaStato, avanti, scatolaMW, nuovoRilassamento, passoRilassamento } from '../src/dinamica/mw_reversibile.js';
import { urtoGas, voloGas, valoreVolo } from '../src/dinamica/volo_gas.js';
import { caso, gabbia, valore } from '../src/dinamica/moto_chiuso.js';
import { serie } from '../src/camera/eredita.js';
const h = (...a) => { const x = createHash('sha1'); for (const v of a) x.update(Buffer.from(v.buffer, v.byteOffset, v.byteLength)); return x.digest('hex'); };
const { pos, L } = scatolaMW(TEMPLATE_MW), N = pos.length / 3, tipi = new Uint8Array(N), sc = serie('impronta', 'ioni');
for (let k = 0, q = 0; k < 36; q++) { const i = Math.floor(sc(q) * N); if (!tipi[i]) { tipi[i] = k < 18 ? 1 : 2; k++; } }
const r = (nome) => { const s = serie('impronta', nome); let q = 0; return () => Math.min(1 - 1e-12, Math.max(1e-12, s(q++))); };
const A = creaStato(pos, L, 298.15, r('velocità periodica'), { tipi });
for (let k = 0; k < 300; k++) avanti(A);
const c0 = L / 2, mobili = Uint8Array.from({ length: N }, (_, i) => ((pos[3 * i] - c0) * (pos[3 * i] - c0) + (pos[3 * i + 1] - c0) * (pos[3 * i + 1] - c0) + (pos[3 * i + 2] - c0) * (pos[3 * i + 2] - c0) < (L / 4) * (L / 4) ? 1 : 0));
const B = creaStato(pos, 0, 298.15, r('velocità aperta'), { tipi, mobili }), R = nuovoRilassamento();
let nr = 0; while (!passoRilassamento(B, 298.15, R)) nr++; for (let k = 0; k < 300; k++) avanti(B);
const V = voloGas(urtoGas({ specie: [{ nome: 'N2', y: 1, m: 28.014 }] }, { N2: [126.2, 33.98, 0.037] }), 28.014, 2.4e-3, 298.15), g = new Float64Array(300);
for (let k = 0; k < 100; k++) g.set(valoreVolo(V, (q) => serie('impronta', `volo ${q}`), 0, 20000, k * 777), 3 * k);
const P = gabbia(caso(serie('impronta', 'gabbia'), 0), 0.15, 0.024, 0.023), c = new Float64Array(300);
for (let k = 0; k < 100; k++) c.set(valore(P, k * 1234.5), 3 * k);
console.log(JSON.stringify({ motore: process.versions.electron ? `electron ${process.versions.electron}` : `node ${process.versions.node}`, periodica: h(A.X, A.V), aperta: h(B.X, B.V), rilassamento: nr, volo: h(g), gabbia: h(c) }));
