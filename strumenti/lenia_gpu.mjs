// lenia_gpu.mjs — dossier 11: Le1 (un passo WGSL contro CPU) e traiettoria di Orbium (GPU e CPU). Uso:
// node strumenti/nodo.cjs strumenti/lenia_gpu.mjs [PASSI=2000]. Una riga JSON.
import { conGPU } from './gpu_banco.mjs';
import { ORBIUM, tocchi, mondo, passoCPU, misura } from '../src/dinamica/lenia.js';
const PASSI = Number(process.argv[2] ?? 2000), u = 2 ** -24, T = tocchi(ORBIUM.R), n = T.length;
const y = 1 / Math.sqrt(7), Gp = (16 * y * (1 - y * y) ** 3) / (3 * ORBIUM.s), gam = ((n + 1) * u) / (1 - (n + 1) * u);
const tol = (1 / ORBIUM.T) * (Gp * gam + 8 * u) + 2 * u;
const A64 = mondo(64), B64 = passoCPU(A64, 64, T);
const A128 = mondo(128);
const gpu = await conGPU(async ({ a64, a128, passi }) => {
  const { creaLenia, misura } = await import('/src/dinamica/lenia.js');
  const L = creaLenia(window.gpu, 64, a64); L.passi(1); const uno = Array.from(await L.leggi());
  const M = creaLenia(window.gpu, 128, a128), traccia = [];
  for (let k = 0; k <= passi; k += 100) { if (k) M.passi(100); traccia.push({ k, ...misura(await M.leggi(), 128) }); }
  return { uno, traccia, info: window.gpuInfo?.description || window.gpuInfo?.vendor || '' };
}, { a64: Array.from(A64), a128: Array.from(A128), passi: PASSI });
let peggio = 0; gpu.uno.forEach((v, i) => { peggio = Math.max(peggio, Math.abs(v - B64[i])); });
let A = A128; const cpu = [{ k: 0, ...misura(A, 128) }];
for (let k = 1; k <= PASSI; k++) { A = passoCPU(A, 128, T); if (k % 100 === 0) cpu.push({ k, ...misura(A, 128) }); }
console.log(JSON.stringify({ Le1: { passa: peggio <= tol, scarto: peggio, soglia: tol, tocchi: n }, gpu: gpu.traccia, cpu, info: gpu.info }));
