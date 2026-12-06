// lenia_gpu.mjs — dossier 11: Le1 (un passo WGSL contro CPU) e traiettoria di Orbium (GPU e CPU). Uso:
// node strumenti/nodo.cjs strumenti/lenia_gpu.mjs [PASSI=1000]. Una riga JSON. Traiettoria solo GPU, toro 64×64
// (la doppia corsa CPU+GPU a 128² su SwiftShader durava oltre 30 minuti).
import { conGPU } from './gpu_banco.mjs';
import { ORBIUM, tocchi, mondo, passoCPU, misura } from '../src/dinamica/lenia.js';
const PASSI = Number(process.argv[2] ?? 1000), u = 2 ** -24, T = tocchi(ORBIUM.R), n = T.length;
const y = 1 / Math.sqrt(7), Gp = (16 * y * (1 - y * y) ** 3) / (3 * ORBIUM.s), gam = ((n + 1) * u) / (1 - (n + 1) * u);
const tol = (1 / ORBIUM.T) * (Gp * gam + 8 * u) + 2 * u;
const A64 = mondo(64), B64 = passoCPU(A64, 64, T);
const gpu = await conGPU(async ({ a64, passi }) => {
  const { creaLenia, misura } = await import('/src/dinamica/lenia.js');
  const L = creaLenia(window.gpu, 64, a64); L.passi(1); const uno = Array.from(await L.leggi());
  const M = creaLenia(window.gpu, 64, a64), traccia = [];
  for (let k = 0; k <= passi; k += 100) { if (k) M.passi(100); traccia.push({ k, ...misura(await M.leggi(), 64) }); }
  return { uno, traccia, info: window.gpuInfo?.description || window.gpuInfo?.vendor || '' };
}, { a64: Array.from(A64), passi: PASSI });
let peggio = 0; gpu.uno.forEach((v, i) => { peggio = Math.max(peggio, Math.abs(v - B64[i])); });
console.log(JSON.stringify({ Le1: { passa: peggio <= tol, scarto: peggio, soglia: tol, tocchi: n }, gpu: gpu.traccia, info: gpu.info }));
