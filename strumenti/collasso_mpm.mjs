// collasso_mpm.mjs — collasso di una colonna di sabbia contro una parete (quasi-2D, Lube et al. 2005; Staron e Hinch
// 2005) con MLS-MPM Drucker–Prager su WebGPU. Uso: node strumenti/collasso_mpm.mjs a [risoluzione=16] [phi=..] [E=..] [muI=1 (μ(I) di Dunatunga & Kamrin 2015, Tab. 1)]
// [permuta=0]. Stampa JSON: a, (L∞ − L0)/L0, H∞/L0, passi, tempo, saturazioni, impronta dello stato finale.
import { conGPU } from './gpu_banco.mjs';
const arg = Object.fromEntries(process.argv.slice(3).map((s) => s.split('=')).map(([k, v]) => [k, Number(v)]));
const a = Number(process.argv[2] ?? 1);
const r = await conGPU(async (o) => {
  const { creaMPM, parametriMPM } = await import('/src/dinamica/mpm_sabbia.js');
  const L0 = 0.1, n0 = o.ris ?? 16, dx = L0 / n0, ppc = 2, H0 = o.a * L0;
  const bordo = 3 * dx;
  // Lunghezza: la corsa attesa al più (Staron e Hinch, DEM) 3,25 a^(2/3) o 2,5 a, più margine ×1,5.
  const corsa = Math.max(2.5 * o.a, 3.25 * Math.cbrt(o.a * o.a)) * 1.5 + 1;
  const nx = Math.ceil((corsa * L0 + 2 * bordo) / dx) + 2, ny = Math.ceil((H0 + 2 * bordo) / dx) + 4;
  // E: il cedimento elastico sotto il proprio peso della colonna più alta della serie (a = 8), ρ g H²/(2E), è mezza
  // cella alla risoluzione 16: E = ρ g (8 L0)² / (L0/16). Più rigido allunga solo il passo (CFL elastico).
  const E = o.E ?? 1500 * 9.81 * (8 * L0) ** 2 / (L0 / 16);
  const par = parametriMPM({ dx, nx, ny, ppc, rho: 1500, E, nu: 0.3, phiGradi: o.phi, muI: o.muI ? { mus: 0.3819, mu2: 0.6435, xi: 1.1233 } : null });
  const pos = [];
  for (let j = 0; j < Math.round(H0 / dx) * ppc; j++) for (let i = 0; i < n0 * ppc; i++) pos.push(bordo + (i + 0.5) * dx / ppc, bordo + (j + 0.5) * dx / ppc);
  let P = Float32Array.from(pos), perm = null;
  const n = P.length / 2;
  if (o.permuta) { // ordine delle particelle mescolato (Fisher–Yates con mulberry32, seme o.permuta)
    let s = o.permuta >>> 0; const caso = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    perm = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(caso() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
    const Q = new Float32Array(2 * n); perm.forEach((k, i) => { Q[2 * i] = P[2 * k]; Q[2 * i + 1] = P[2 * k + 1]; }); P = Q;
  }
  const sim = creaMPM(window.gpu, par, P);
  // Durata fissa T = 40 √(max(H0, L0)/g) (il collasso finisce in pochi √(H0/g), Staron e Hinch 2005 §V); si controlla
  // poi che il fronte sia fermo nell'ultimo quarto (spostamento < ½ cella), e lo si riporta.
  const T = 40 * Math.sqrt(Math.max(H0, L0) / par.g), passiTot = Math.ceil(T / par.dt), blocco = 2000;
  let passi = 0, S, t0 = performance.now(), fronteTreQuarti = null;
  const fronte = (S) => { let xm = -1, ym = -1; for (let i = 0; i < n; i++) { xm = Math.max(xm, S[12 * i]); ym = Math.max(ym, S[12 * i + 1]); } return [xm, ym]; };
  while (passi < passiTot) {
    const k = Math.min(blocco, passiTot - passi); sim.passi(k); passi += k;
    if (fronteTreQuarti === null && passi >= 0.75 * passiTot) fronteTreQuarti = fronte(await sim.leggi())[0];
  }
  S = await sim.leggi();
  const [xmax, ymax] = fronte(S);
  // Profilo: per ogni colonna di larghezza dx la cima (y massima) delle particelle; fronti a spessore finito h_f·L0
  // (dossier §7): il bordo destro dell'ultima colonna con cima ≥ h_f·L0 sopra il fondo.
  const prof = new Array(nx).fill(0);
  for (let i = 0; i < n; i++) { const c = Math.floor(S[12 * i] / dx); prof[c] = Math.max(prof[c], S[12 * i + 1] - bordo); }
  const fronti = {};
  for (const hf of [8, 16, 32]) { let c = nx - 1; while (c > 0 && prof[c] < L0 / hf) c--; fronti[`1/${hf}`] = ((c + 1) * dx - bordo - L0) / L0; }
  if (perm) { const Q = new Float32Array(12 * n); perm.forEach((k, i) => Q.set(S.subarray(12 * i, 12 * i + 12), 12 * k)); S = Q; }
  const b = new Uint8Array(S.buffer); let h = 0x811c9dc5; for (let i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 0x01000193) >>> 0; }
  return { a: o.a, ris: n0, phi: o.phi, E, fermo: Math.abs(xmax - fronteTreQuarti) < dx / 2, n, nx, ny, dt: par.dt, passi, t: passi * par.dt, corsa: (xmax - bordo - L0) / L0, altezza: (ymax - bordo) / L0,
    fronti, profilo: prof.map((h) => +(h / L0).toFixed(4)), saturazioni: await sim.saturazioni(), impronta: h.toString(16).padStart(8, '0'), sec: +((performance.now() - t0) / 1000).toFixed(1), gpu: window.gpuInfo.architecture };
}, { a, ...arg });
console.log(JSON.stringify(r));
