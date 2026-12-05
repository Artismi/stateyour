// banco_forze.mjs — QUANTE MOLECOLE A 60 Hz (compito 3; dossier 3_forze_wasm.md): il passo intero della dinamica mW
// (avanti: liste, forze, aggiornamento) con il nucleo in JS, in WebAssembly scalare e SIMD, sul motore dell'app (V8 di
// Electron). Sistemi: la scatola d'equilibrio periodica ripetuta k×k×k (N = 1000·k³) e sfere aperte tagliate dalla scatola.
// Misura: R blocchi da B passi dopo un riscaldamento; tempo per passo = mediana dei blocchi, intervallo al 95% della mediana
// dai ranghi binomiali (senza supporre una distribuzione). Il bilancio di un fotogramma: 6 passi (passiPerFotogramma) in
// 16,7 ms ⇒ 2,78 ms per passo; N₆₀ = N·2,78/t_passo. Il costo per coppia: t_passo / (coppie nella lista + triplette contate).
// L'effetto delle liste: la pelle (1, 1,5, 2, 3 Å; non cambia i bit, test_forze_wasm (4)) scambia il costo di rifarle con
// coppie in più da controllare.
// Lanciare: node strumenti/nodo.cjs strumenti/banco_forze.mjs [R=15] [B=10]
import { readFileSync } from 'node:fs';
import { TEMPLATE_MW } from '../src/camera/acqua_mw.js';
import { creaStato, avanti, scatolaMW, usaNucleo } from '../src/dinamica/mw_reversibile.js';
import { caricaForzeWasm } from '../src/dinamica/forze_wasm.js';
import { serie } from '../src/camera/eredita.js';
const R = Number(process.argv[2] || 15), B = Number(process.argv[3] || 10), T = 298.15, { pos, L } = scatolaMW(TEMPLATE_MW), N0 = pos.length / 3;
const r = () => { const s = serie('banco', 'v'); let q = 0; return () => Math.min(1 - 1e-12, Math.max(1e-12, s(q++))); };
const nuclei = { js: null }; for (const v of ['scalare', 'simd']) nuclei['wasm ' + v] = await caricaForzeWasm(readFileSync(new URL(`../src/dinamica/wasm/forze_mw_${v}.wasm`, import.meta.url)));
const tessera = (k) => { const p = new Float64Array(3 * N0 * k ** 3); let q = 0; for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) for (let c = 0; c < k; c++) for (let i = 0; i < N0; i++) { p[q++] = pos[3 * i] + a * L; p[q++] = pos[3 * i + 1] + b * L; p[q++] = pos[3 * i + 2] + c * L; } return () => creaStato(p, k * L, T, r()); };
const sfera = (R0) => { const c = L / 2, tieni = []; for (let i = 0; i < N0; i++) if (Math.hypot(pos[3 * i] - c, pos[3 * i + 1] - c, pos[3 * i + 2] - c) < R0) tieni.push(i); const p = new Float64Array(3 * tieni.length); tieni.forEach((i, q) => p.set(pos.subarray(3 * i, 3 * i + 3), 3 * q)); return () => creaStato(p, 0, T, r()); };
const sistemi = { 'sfera 8 Å': sfera(8), 'sfera 12 Å': sfera(12), 'scatola 1×': tessera(1), 'scatola 2×': tessera(2) };
const PELLI = [1, 1.5, 2, 3];
const ic = (t) => { const s = [...t].sort((a, b) => a - b), n = s.length, lo = Math.max(0, Math.floor(n / 2 - 0.98 * Math.sqrt(n))), hi = Math.min(n - 1, Math.ceil(n / 2 + 0.98 * Math.sqrt(n))); return [s[Math.floor(n / 2)], s[lo], s[hi]]; };
// le coppie (voci delle liste entro rc) e le triplette contate dal nucleo, da uno stato in JS (con il nucleo WASM gli esiti
// delle coppie vivono nella memoria del modulo)
const conta = (S) => { let c = 0, t = 0; for (let ii = 0; ii < S._att.length; ii++) { const a = S._off[ii], b = S._off[ii + 1]; let m = 0; for (let k = a; k < b; k++) if (S._ok[k]) m++; c += m; t += (m * (m - 1)) / 2; } return [c, t]; };
console.log('sistema | N | nucleo | pelle Å | t_passo ms [IC 95% della mediana] | ×JS (pelle 1) | N₆₀ | liste rifatte ogni … passi | ns per (coppia + tripletta)');
for (const [nome, fa] of Object.entries(sistemi)) {
  usaNucleo(null); const C = fa(); for (let k = 0; k < 20; k++) avanti(C); const [cop, tri] = conta(C); let base = null;
  for (const [nn, nu] of Object.entries(nuclei)) for (const pel of PELLI) {
    usaNucleo(nu); const S = fa(); S.pelle = pel; for (let k = 0; k < 20; k++) avanti(S);
    let rif = 0, l0 = S.liste; const t = [];
    for (let b = 0; b < R; b++) { const t0 = performance.now(); for (let k = 0; k < B; k++) { avanti(S); if (S.liste !== l0) { rif++; l0 = S.liste; } } t.push((performance.now() - t0) / B); }
    const [m, lo, hi] = ic(t); if (nn === 'js' && pel === 1) base = m;
    console.log(`${nome} | ${S.N} | ${nn} | ${pel} | ${m.toFixed(3)} [${lo.toFixed(3)}, ${hi.toFixed(3)}] | ${(base / m).toFixed(2)} | ${Math.floor((S.N * 2.78) / m)} | ${rif ? ((R * B) / rif).toFixed(1) : '>' + R * B} | ${((m * 1e6) / (cop + tri)).toFixed(1)}`);
  }
}
usaNucleo(null);
