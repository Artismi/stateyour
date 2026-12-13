// test_sedimenti.mjs — S1 conservazione, S2 celerità lineare (dossier 12, soglie fissate prima).
import { passoExner, derivataPortata, velocitaCaduta, portataSospesa } from '../src/dinamica/sedimenti.js';
let ok = true; const prova = (n, c, i = '') => { console.log(`${c ? 'ok ' : 'NO '} ${n} ${i}`); if (!c) ok = false; };
const s = { D: 0.002 }, H = 1, q = 2, por = 0.4, Lx = 100, eps = 1e-3;
const c = derivataPortata(H, q, s) / (1 - por);
const errori = [];
for (const N of [64, 128, 256]) {
  const dx = Lx / N, dt = (0.5 * dx) / c, passi = Math.round(Lx / c / dt); let z = Float64Array.from({ length: N }, (_, i) => eps * Math.sin((2 * Math.PI * (i + 0.5)) / N));
  const m0 = z.reduce((a, b) => a + b, 0) * dx, s0 = z.reduce((a, b) => a + Math.abs(b), 0) * dx;
  for (let k = 0; k < passi; k++) z = passoExner(z, dx, dt, H, q, s, por);
  const m1 = z.reduce((a, b) => a + b, 0) * dx; if (N === 256) prova('S1 conservazione', Math.abs(m1 - m0) <= N * 2 ** -53 * s0 * passi, `|Δ| = ${Math.abs(m1 - m0).toExponential(2)}`);
  let cs = 0, sn = 0; z.forEach((v, i) => { const t = (2 * Math.PI * (i + 0.5)) / N; cs += v * Math.cos(t); sn += v * Math.sin(t); });
  const fase = Math.atan2(cs, sn), T = passi * dt, cMis = c + (-fase * Lx) / (2 * Math.PI) / T; // fase residua dopo un transito
  errori.push(Math.abs(cMis - c) / c); console.log(`    N = ${N}: c misurata ${cMis.toExponential(4)}, esatta ${c.toExponential(4)}, errore ${errori.at(-1).toExponential(2)}`);
}
prova('S2 l\'errore su c cala a ogni raffinamento', errori[1] < errori[0] && errori[2] < errori[1]);
// SS1: Dietrich contro la tabella di Parker (cap. 2, diap. 23), alle cifre stampate
const tab = [[0.0625, '0.330'], [0.125, '1.08'], [0.25, '3.04'], [0.5, '7.40'], [1, '15.5'], [2, '28.3']];
const ss1 = tab.map(([Dmm, t]) => { const v = velocitaCaduta(Dmm / 1000) * 100, dec = (t.split('.')[1] || '').length; return [t, v.toFixed(dec), v]; });
prova('SS1 Dietrich = tabella di Parker (6 grani)', ss1.every(([t, r]) => t === r), ss1.map(([t, r, v]) => `${t}/${v.toFixed(4)}`).join(' '));
// SS2: quadratura
const caso = { H: 5, uStar: 0.08, D: 0.0002, ks: 0.0005 }, q64 = portataSospesa({ ...caso, nodi: 64 }), q128 = portataSospesa({ ...caso, nodi: 128 });
prova('SS2 quadratura stabile (64 → 128 nodi)', Math.abs(q128 - q64) / q128 < 1e-10, `q_s = ${q128.toExponential(4)} m²/s, Δ rel ${(Math.abs(q128 - q64) / q128).toExponential(1)}`);
process.exit(ok ? 0 : 1);
