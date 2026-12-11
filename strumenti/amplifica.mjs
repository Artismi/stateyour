// amplifica.mjs: stato di canyon.mjs (o {n, dx, Z}) → terreno amplificato con dettaglio da LiDAR vero (src/dinamica/amplifica.js).
// Uso: node strumenti/amplifica.mjs stato.json esemplari.bin uscita.json [DX=5 SCALA=300 P=128 SEME=1]
import { readFileSync, writeFileSync } from 'node:fs';
import { amplifica } from '../src/dinamica/amplifica.js';
const [, , fs, fe, fo] = process.argv, DX = Number(process.env.DX || 5);
const V = JSON.parse(readFileSync(fs)), n0 = V.nx || V.n, d0 = V.dx, Z0 = V.b || V.Z;
// bersaglio al passo DX (bilineare)
const n = Math.round(n0 * d0 / DX), Z = new Float32Array(n * n), f = d0 / DX;
const at = (i, j) => Math.max(0, Z0[Math.min(n0 - 1, Math.max(0, j)) * n0 + Math.min(n0 - 1, Math.max(0, i))]);
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) / f - 0.5, y = (j + 0.5) / f - 0.5, i0 = Math.floor(x), j0 = Math.floor(y), fx = x - i0, fy = y - j0;
  Z[j * n + i] = (at(i0, j0) * (1 - fx) + at(i0 + 1, j0) * fx) * (1 - fy) + (at(i0, j0 + 1) * (1 - fx) + at(i0 + 1, j0 + 1) * fx) * fy; }
// frazione di pareti della simulazione (alla sua griglia), portata al passo DX: dice dove vanno le pareti vere
const tan60 = Math.tan(Math.PI / 3), parT = new Float32Array(n * n);
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const I = Math.min(n0 - 2, Math.max(1, Math.floor((i + 0.5) / f))), J = Math.min(n0 - 2, Math.max(1, Math.floor((j + 0.5) / f)));
  const sx = (at(I + 1, J) - at(I - 1, J)) / (2 * d0), sy = (at(I, J + 1) - at(I, J - 1)) / (2 * d0); parT[j * n + i] = Math.hypot(sx, sy) > tan60 ? 1 : 0; }
const B = readFileSync(fe); let o = 0; const quanti = B.readInt32LE(o); o += 4; const esemplari = [];
for (let q = 0; q < quanti; q++) { const m = B.readInt32LE(o); o += 4; const Ze = new Float32Array(B.buffer.slice(B.byteOffset + o, B.byteOffset + o + 4 * m * m)); o += 4 * m * m; const M = new Uint8Array(B.buffer.slice(B.byteOffset + o, B.byteOffset + o + m * m)); o += m * m; esemplari.push({ Z: Ze, M, n: m }); }
const t0 = Date.now();
const r = amplifica({ Z, n, dx: DX, esemplari, scalaBassa: Number(process.env.SCALA || 600), scalaMassiccio: Number(process.env.SCALA_M || 1500), P: Number(process.env.P || 256), seme: Number(process.env.SEME || 1), parT: process.env.PARETI === '0' ? null : parT });
console.error(`amplificato ${n}×${n} a ${DX} m in ${Date.now() - t0} ms; finestre ${r.scelte.length}; esempi usati`, [...new Set(r.scelte.map((s) => s.es))]);
writeFileSync(fo, JSON.stringify({ n, dx: DX, Z: Array.from(r.Z, (z) => Math.round(z * 100) / 100) }));
