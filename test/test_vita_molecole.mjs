// test_vita_molecole.mjs — la cellula a scala molecolare (src/vita/molecole.js). Tolleranze fissate prima di girare.
import assert from 'node:assert/strict';
import * as M from '../src/vita/molecole.js';
// 1. raggio minimo di Erickson: 0,066·M^(1/3) nm (Erickson 2009); mioglobina ≈1,7 nm
for (const m of [1e4, 17e3, 1e5, 1e6]) assert.ok(Math.abs(M.raggioProteina(m) / (0.066 * Math.cbrt(m)) - 1) < 0.02, `Erickson ${m}`);
// 2. le quote in massa sommano a 1
for (const t of [M.SARCOPLASMA, M.MATRICE]) assert.ok(Math.abs(t.reduce((s, x) => s + x.quota, 0) - 1) < 1e-9);
// 3. frazione di volume: 200 g/L × 0,73 mL/g = 0,146
assert.ok(Math.abs(M.frazioneVolume(200) - 0.146) < 1e-12);
// 4. riempimento a 3 griglie col lato che non taglia le molecole: entro il 10% della φ attesa nel sarcoplasma, entro il 15% nella matrice
const lato = (sp) => 2 * Math.max(...sp.map((x) => M.raggioProteina(x.M / x.sub) * (x.sub === 1 ? 1 : x.sub === 2 ? 1.85 : 2)));
const s = M.riempimento(M.SARCOPLASMA, 200, lato(M.SARCOPLASMA), 3), m = M.riempimento(M.MATRICE, 500, lato(M.MATRICE), 3);
assert.ok(s.realizzata / s.phi > 0.9, `sarcoplasma ${s.realizzata}`); assert.ok(m.realizzata / m.phi > 0.85, `matrice ${m.realizzata}`);
// 5. Stokes–Einstein: mioglobina in acqua a 37 °C ≈ 1,6·10⁻¹⁰ m²/s (misurata ≈1,1–1,6 [R]) — ordine di grandezza
const D = M.diffusione(M.raggioProteina(17e3) * 1e-9, 0.69e-3, 310.15); assert.ok(D > 1e-10 && D < 3e-10, `D ${D}`);
console.log(`molecole: ok — R mioglobina ${M.raggioProteina(17e3).toFixed(2)} nm, φ ${s.realizzata.toFixed(3)}/${s.phi.toFixed(3)}, matrice ${m.realizzata.toFixed(3)}/${m.phi.toFixed(3)}, D ${D.toExponential(2)}`);
