// test_vita_ossigeno_forme.mjs — l'ossigeno dentro gli organismi di P10 (forme.js, opzione ossigeno). Soglie nel dossier 15 (passo 7).
// node strumenti/nodo.cjs test/test_vita_ossigeno_forme.mjs
import { createHash } from 'node:crypto';
import { mondo, passo, carbonio, statistiche, scenaVita, anossiche, FISICA, RESA_ANAEROBICA } from '../src/vita/forme.js';
import { mantenimento } from '../src/vita/organismi.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const base = (ind, o = {}) => mondo({ indirizzo: ind, L: 2e-3, n: 10, C0: 1e-3, FC: 2e-12, T: 298.15, fondatori: 8, sigma: 0.1, ...o });

{ const W = base('cosmo 1/prova forme/esp 2'); for (let i = 0; i < 3000; i++) passo(W, 5);
  const h = createHash('sha256').update(JSON.stringify(statistiche(W)) + JSON.stringify(Array.from(scenaVita(W).punti.pos)) + carbonio(W)).digest('hex');
  prova('O1 senza opzione: identico', h === 'caeea38fa7291361b12fb7bed65ab3931f3265d288e59585de83a2634e8f6f73', h.slice(0, 12)); }
{ const W = base('cosmo 1/prova ossigeno/otto', { modulo: 8, ossigeno: true }), C0 = carbonio(W); for (let i = 0; i < 2000; i++) passo(W, 5);
  const d = Math.abs((carbonio(W) - C0 - W.ingresso) / (C0 + W.ingresso));
  prova('O2 carbonio conservato con l\'ossigeno', d <= 1e-9, `${d.toExponential(1)}; anossiche totali ${W.organismi.reduce((s, O) => s + (O.anossiche ?? 0), 0)}`); }
{ const W = base('cosmo 1/prova ossigeno/forme', { modulo: 1e6, ossigeno: true }), A = W.A, mant = (mantenimento(W.T) * W.qc) / (FISICA.kcat * 3600);
  const forma = (nx, ny, nz) => { const pos = []; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) pos.push([1e-3 + 2 * A * i, 1e-3 + 2 * A * j, 2 * A + 2 * A * k]); return { pos }; };
  const espo = (O) => O.pos.map((p) => { let v = 0; for (const q of O.pos) if (q !== p && Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 2.4 * A) v++; return Math.max(0, 1 - v / 12); });
  const palla = forma(3, 3, 3), lamina = forma(9, 3, 1), aP = anossiche(W, palla, espo(palla), mant), aL = anossiche(W, lamina, espo(lamina), mant);
  const spesa = (an, N) => (N + (RESA_ANAEROBICA - 1) * an) / N;
  prova('O3 la palla ha unità anossiche, la lamina no, e spende di più', aP > 0 && aL === 0 && spesa(aP, 27) > spesa(aL, 27), `A = ${(A * 1e3).toFixed(3)} mm; palla ${aP}/27 anossiche (spesa ×${spesa(aP, 27).toFixed(2)}), lamina ${aL}/27`); }
{ const W = base('cosmo 1/prova ossigeno/forme b', { modulo: 1e8, ossigeno: true }), A = W.A, mant = (mantenimento(W.T) * W.qc) / (FISICA.kcat * 3600);
  const forma = (nx, ny, nz) => { const pos = []; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) pos.push([1e-3 + 2 * A * i, 1e-3 + 2 * A * j, 2 * A + 2 * A * k]); return { pos }; };
  const espo = (O) => O.pos.map((p) => { let v = 0; for (const q of O.pos) if (q !== p && Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 2.4 * A) v++; return Math.max(0, 1 - v / 12); });
  const palla = forma(3, 3, 3), lamina = forma(9, 3, 1), aP = anossiche(W, palla, espo(palla), mant), aL = anossiche(W, lamina, espo(lamina), mant);
  const spesa = (an, N) => (N + (RESA_ANAEROBICA - 1) * an) / N;
  prova('O3b (modulo 10⁸) la palla ha unità anossiche, la lamina no, e spende di più', aP > 0 && aL === 0 && spesa(aP, 27) > spesa(aL, 27), `A = ${(A * 1e3).toFixed(3)} mm; palla ${aP}/27 anossiche (spesa ×${spesa(aP, 27).toFixed(2)}), lamina ${aL}/27`); }
console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
