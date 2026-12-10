// Soglie fissate prima di guardare i risultati.
import assert from 'node:assert'; import { rientra, rendeTubo, assorbe, pareggio, strada, tuboCorpo, NGEN_TUBO, DIGESTIONE as G } from '../src/vita/intestino.js'; import { sitiPelle } from '../src/vita/occhio.js'; import { sviluppa, genomaSviluppo } from '../src/vita/sviluppo.js';
const c = { avanti: [1, 0, 0], v: 0.01, R: 0.01 }, Cf = 1e4, b = { A: 1e-8, rm: 1e-3, ru: 1e-3, r: 1e-3, L: 0.03, F: 5, d: [0.03, 0, 0] };
// 1. la scia: la formula è la soluzione di U ∂c/∂x = D ∇²c (residuo numerico < 1%)
{ const D = 1e-5, U = 0.01, f = (x, y) => { const r = Math.hypot(x, y); return Math.exp((-U * (r - x)) / (2 * D)) / r; }, h = 1e-5, x = 4e-3, y = 1e-3, lap = (f(x + h, y) + f(x - h, y) + 2 * f(x, y + h) + 0 - 4 * f(x, y) + (f(x, y - h) - f(x, y + h))) / h ** 2 + (f(x, y + h) - f(x, y - h)) / (2 * h) / y, adv = (U * (f(x + h, y) - f(x - h, y))) / (2 * h); assert(Math.abs(D * lap - adv) < 0.01 * Math.abs(adv), 'scia ' + (D * lap) / adv); }
// 2. uscita a valle: gli scarti non rientrano; uscita a monte: rientrano
const giu = rientra(1e-8, [0.03, 0, 0], c.avanti, 0.01, 1e-5, 1e-3), su = rientra(1e-8, [-0.03, 0, 0], c.avanti, 0.01, 1e-5, 1e-3); assert(su > 100 * giu);
// 3. reattori: il tubo passante non rende mai meno del sacco cieco uguale; con poco cibo la differenza sparisce
for (const n of [1e-2, 1, 100]) { const t = rendeTubo(b, c, n, Cf), s = rendeTubo({ ...b, ru: 0 }, c, n, Cf), w = rendeTubo({ ...b, ru: 2e-3 }, c, n, Cf); assert(t.assorbito >= s.assorbito && w.assorbito >= t.assorbito); if (n === 100) assert(w.assorbito > 1.2 * s.assorbito, 'abbondanza'); } // 1,2 con uscita aperta (2 mm); con uscita = bocca esce 1,199, perché metà degli scarti torna indietro
// 4. non si assorbe più di quanto entra; 80% nel passaggio misurato se l'assorbimento non limita
for (const n of [1e-2, 1, 100, 1e4]) { const t = rendeTubo(b, c, n, Cf); assert(t.assorbito <= t.preso && t.preso <= n * b.A * 1.0001); }
assert(Math.abs(assorbe(Math.sqrt(1.2 * 6.3) * 3600, 1e-6, 30) - 0.8) < 0.01); assert(pareggio(b, c, 1e-12, Cf) < pareggio(b, c, 1e-11, Cf));
// 5. la strada nel corpo: simmetrica, e nulla o quasi dal sito a se stesso
{ const g = genomaSviluppo('cosmo 1/prova/3'), sv = sviluppa(g), s = sitiPelle(g, sv), A = strada(sv, s[0], s.at(-1)), B = strada(sv, s.at(-1), s[0]); assert(Math.abs(A.L - B.L) < 1e-12 && A.L > 0); const t = tuboCorpo(Float64Array.from({ length: NGEN_TUBO }, (_, i) => Math.sin(i * 7)), s, sv); assert(t.L >= t.dritto && t.r > 0); }
// 6. raccolta: cieco e con cibo scarso = acqua filtrata; con gli occhi di più, ma mai oltre ciò che la bocca mastica
{ const { raccolta } = await import('../src/vita/intestino.js'), s = [1e-3, 5e-3, 2.5e-2], B = { ...b, V: 1e-7 }, ci = raccolta(B, [0, 0, 0], s, 0.01, 2, Cf), ve = raccolta(B, [1e-2, 1e-2, 1e-2], s, 0.01, 2, Cf), bocca = ((2 * Math.PI) / 3) * 1e-9 * Cf * 2;
  const ci1 = raccolta(B, [0], [1e-3], 0.01, 2, Cf); assert(Math.abs(ci1(1e-6) / (1e-6 * b.A) - 1) < 1e-3); for (const n of [1e-4, 1, 1e4]) { assert(ve(n) > ci(n)); assert(ve(n) <= bocca * 1.0001); } assert(ci(2) > ci(1)); }
console.log('ok intestino');
