// test_vita_fluido.mjs — fluido inerziale (DIAG.fluidoInerziale: massa aggiunta e portanza di Kutta; dossier 12, «Fluido
// inerziale»). Soglie fissate prima della misura:
//  1. massa aggiunta di una sfera = ½·ρ·V: l'accelerazione iniziale di una sfera ferma in acqua è (ρV − m)·g/(m + ½ρV)
//     entro 10⁻⁶ relativo (con dt = 10⁻⁹ s il termine viscoso implicito pesa ~10⁻⁷)
//  2. nel vuoto acceso e spento danno lo stesso moto bit per bit (scarto 0), e il baricentro di un corpo con muscoli non
//     si sposta (< 10⁻¹² m, la soglia di test_vita_corpi)
//  4. un corpo PASSIVO (muscoli spenti) che ruota e trasla in acqua senza peso, col fluido inerziale acceso, non guadagna
//     energia cinetica: a nessun passo supera quella iniziale (scarto 0: la forza giroscopica e la sua coppia non fanno lavoro,
//     la portanza è ⊥ v, il resto dissipa)
//  3. la portanza è perpendicolare alla velocità (|F·v| ≤ 10⁻¹² |F||v|) e nulla con C_K = 0 su una faccia che non ruota
// node strumenti/nodo.cjs test/test_vita_fluido.mjs
import { corpo, ambiente, passo, DIAG, baricentro, forzeInerzialiFaccia, fluido } from '../src/vita/corpi.js';

// tetraedro regolare di spigolo 2,2 mm (sfere di 1 mm non compenetrate)
const TETRA = (z, a = 2.2e-3) => [[0, 0, z], [a, 0, z], [a / 2, (a * Math.sqrt(3)) / 2, z], [a / 2, (a * Math.sqrt(3)) / 6, z + a * Math.sqrt(2 / 3)]];
let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const conDiag = (val, f) => { const prima = { ...DIAG }; Object.assign(DIAG, val); try { return f(); } finally { Object.assign(DIAG, prima); } };

// 1. sfera ferma
{
  const s = 1e-3, rho = 1050, A = ambiente({ fluido: 'acqua' }), dt = 1e-9;
  const B = corpo({ x: [[0, 0, 0.01]], s: [s], rho: [rho], legami: [] });
  conDiag({ fluidoInerziale: true }, () => passo(A, [B], dt));
  const V = (4 * Math.PI * s ** 3) / 3, m = rho * V, atteso = ((A.F.rho * V - m) * A.g) / (m + 0.5 * A.F.rho * V), a = B.v[2] / dt;
  prova('sfera: massa aggiunta ½ρV', Math.abs(a / atteso - 1) <= 1e-6, `a = ${a.toExponential(6)}, atteso ${atteso.toExponential(6)} m/s²`);
}
// 2. vuoto: un corpo con muscoli attivi
{
  const fai = () => corpo({ x: TETRA(0.05), s: [1e-3, 1e-3, 1e-3, 1e-3], rho: [1050, 1050, 1050, 1050],
    legami: [[0, 1], [0, 2], [1, 2], [0, 3], [1, 3], [2, 3]].map(([i, j], q) => ({ i, j, E: 1e4, muscolo: q % 2 === 0, att: q % 3 === 0 ? 1 : 0.5 })), facce: [[0, 1, 2], [0, 1, 3], [1, 2, 3], [0, 2, 3]] });
  const A = ambiente({ fluido: 'vuoto', g: 0, suolo: false }), corri = (B, on) => { const c0 = baricentro(B); conDiag({ fluidoInerziale: on }, () => { for (let k = 0; k < 5000; k++) { B.legami.forEach((l, q) => { l.att = 0.5 + 0.5 * Math.sin(k * 0.01 + q); }); passo(A, [B], 1e-4); } }); return c0; };
  const P = fai(), Q = fai(), c0 = corri(P, false); corri(Q, true);
  prova('vuoto: acceso e spento identici bit per bit', P.x.every((x, i) => Object.is(x, Q.x[i])) && P.v.every((v, i) => Object.is(v, Q.v[i])));
  const c1 = baricentro(Q), d = Math.hypot(c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]);
  prova('vuoto: il baricentro non si sposta', d < 1e-12, `${d.toExponential(1)} m`);
}
// 3. portanza
{
  const F = fluido('acqua'), nh = [0, 0, 1], v = [0.01, 0, 0.004], zero = [0, 0, 0];
  const f1 = forzeInerzialiFaccia(F, 3e-6, nh, v, zero).f, dot = f1[0] * v[0] + f1[1] * v[1] + f1[2] * v[2];
  prova('portanza perpendicolare alla velocità', Math.abs(dot) <= 1e-12 * Math.hypot(...f1) * Math.hypot(...v), `F = ${f1.map((x) => x.toExponential(2)).join(', ')} N`);
  const f0 = conDiag({ CK: 0 }, () => forzeInerzialiFaccia(F, 3e-6, nh, v, zero).f);
  prova('C_K = 0 e faccia ferma nell\'orientazione: forza nulla', f0.every((x) => x === 0 || Object.is(x, -0)));
}
// 4. corpo passivo
{
  const B = corpo({ x: TETRA(0.01), v: [[0.02, -0.01, 0.03], [-0.03, 0.02, 0], [0, 0.03, -0.02], [0.01, -0.04, 0.01]], s: [1e-3, 1e-3, 1e-3, 1e-3], rho: [1050, 1050, 1050, 1050],
    legami: [[0, 1], [0, 2], [1, 2], [0, 3], [1, 3], [2, 3]].map(([i, j]) => ({ i, j, E: 1e4, muscolo: false })), facce: [[0, 1, 2], [0, 1, 3], [1, 2, 3], [0, 2, 3]] });
  const A = ambiente({ fluido: 'acqua', g: 0, suolo: false }), Ec = () => { let E = 0; for (let i = 0; i < B.n; i++) E += 0.5 * B.m[i] * (B.v[3 * i] ** 2 + B.v[3 * i + 1] ** 2 + B.v[3 * i + 2] ** 2); return E; };
  const E0 = Ec(); let max = 0; conDiag({ fluidoInerziale: true, CK: 1 }, () => { for (let k = 0; k < 2000; k++) { passo(A, [B], 1e-4); max = Math.max(max, Ec()); } });
  prova('corpo passivo: nessuna energia creata', max <= E0, `max E/E0 = ${(max / E0).toFixed(6)}, finale ${(Ec() / E0).toExponential(2)}`);
}
console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
