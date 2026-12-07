// test_vita_corpi.mjs — prototipo 11: le leggi dei corpi nell'ambiente.
// Tolleranze fissate nel dossier 11_corpi_fisica.md prima della misura. node strumenti/nodo.cjs test/test_vita_corpi.mjs
import { ambiente, corpo, passo, baricentro, resistenzaSfera, fluido, LEGGI } from '../src/vita/corpi.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const sfera = (z, s, rho) => corpo({ x: [[0, 0, z]], s: [s], rho: [rho], legami: [] });

// 1. caduta libera
{ const A = ambiente({ fluido: 'vuoto', suolo: false }), B = sfera(100, 0.01, 1000), dt = 1e-3, N = 2000; for (let k = 0; k < N; k++) passo(A, [B], dt);
  const t = N * dt, att = 100 - 0.5 * 9.81 * t * t, err = Math.abs(B.x[2] - att); prova('caduta libera', err <= 0.5 * 9.81 * dt * t + 1e-12, `errore ${err.toExponential(3)} m (limite ${(0.5 * 9.81 * dt * t).toExponential(3)})`); }
// 2. velocità limite a Stokes
{ const A = ambiente({ fluido: 'acqua', suolo: false }), s = 1e-6, rho = 1100, B = sfera(0, s, rho), dt = 1e-4; for (let k = 0; k < 20000; k++) passo(A, [B], dt);
  const F = A.F, vS = (2 * (rho - F.rho) * 9.81 * s * s) / (9 * F.mu), v = -B.v[2]; prova('velocità limite di Stokes', Math.abs(v / vS - 1) <= 1e-3, `${(v * 1e6).toFixed(4)} µm/s contro ${(vS * 1e6).toFixed(4)}; Re = ${((F.rho * v * 2 * s) / F.mu).toExponential(1)}`); }
// 3. velocità limite quadratica (piombo in aria)
{ const A = ambiente({ fluido: 'aria', suolo: false }), s = 0.01, rho = 11340, B = sfera(0, s, rho), dt = 1e-3; for (let k = 0; k < 60000; k++) passo(A, [B], dt);
  const F = A.F, V = (4 * Math.PI * s ** 3) / 3, peso = (rho - F.rho) * V * 9.81; let lo = 0, hi = 1e3; for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (resistenzaSfera(F, s, m) * m < peso) lo = m; else hi = m; }
  const v = -B.v[2]; prova('velocità limite quadratica', Math.abs(v / lo - 1) <= 1e-3, `${v.toFixed(3)} m/s contro ${lo.toFixed(3)}`); }
// 4. galleggiamento neutro
{ const A = ambiente({ fluido: 'acqua', suolo: false }), B = sfera(0.5, 0.01, 997); for (let k = 0; k < 1000; k++) passo(A, [B], 1e-3); prova('galleggiamento neutro', Math.abs(B.x[2] - 0.5) < 1e-12, `${(B.x[2] - 0.5).toExponential(1)} m`); }
// 5. appoggio
{ const A = ambiente({ fluido: 'aria' }), B = sfera(0.05, 0.01, 1000); for (let k = 0; k < 5000; k++) passo(A, [B], 1e-3); prova('appoggio sul suolo', Math.abs(B.x[2] / 0.01 - 1) <= 1e-6, `z = ${B.x[2].toExponential(6)}`); }
// 6–7. muscoli: nel vuoto il baricentro sta fermo; capesante di Purcell
const manubrio = (s1, s2, rho) => corpo({ x: [[0, 0, 0], [2.5 * (s1 + s2), 0, 0]], s: [s1, s2], rho: [rho, rho], legami: [{ i: 0, j: 1, E: 1e6, muscolo: true }] });
const battito = (B, A, T, cicli, dt) => { const c0 = baricentro(B); for (let k = 0, N = Math.round((cicli * T) / dt); k < N; k++) { const f = ((k * dt) % T) / T; B.legami[0].att = f < 0.1 ? f / 0.1 : (1 - f) / 0.9; passo(A, [B], dt); } return baricentro(B).map((u, d) => u - c0[d]); };
{
  const B = manubrio(0.01, 0.005, 1000), d = battito(B, ambiente({ fluido: 'vuoto', suolo: false, g: 0 }), 0.2, 5, 1e-4); // (prima versione con g = 9,81: il baricentro cadeva, errore della prova)
  prova('nel vuoto i muscoli non spostano il baricentro', Math.hypot(...d) <= 1e-12, `${Math.hypot(...d).toExponential(1)} m`);
  const acqua = ambiente({ fluido: 'acqua', suolo: false });
  const micro = manubrio(1e-6, 0.5e-6, 997), dm = battito(micro, acqua, 0.01, 10, 1e-6), Lm = 2.5 * 1.5e-6;
  const macro = manubrio(0.01, 0.005, 997), dM = battito(macro, acqua, 0.2, 10, 1e-4), LM = 2.5 * 0.015;
  const r = (Math.abs(dm[0]) / Lm) / (Math.abs(dM[0]) / LM);
  prova('capesante: a basso Reynolds un battito reciproco non sposta', r < 1e-2, `micro ${(dm[0] / Lm).toExponential(2)} lunghezze, macro ${(dM[0] / LM).toExponential(2)}; rapporto ${r.toExponential(1)}`);
}
// 8. una faccia: la resistenza lungo la normale è maggiore che nel piano (anisotropia che rende possibili pinne e ali)
{
  const tri = (v) => corpo({ x: [[0, 0, 0], [0.02, 0, 0], [0, 0.02, 0]], v: [v, v, v], s: [0.002, 0.002, 0.002], rho: [997, 997, 997], legami: [{ i: 0, j: 1, E: 1e9 }, { i: 1, j: 2, E: 1e9 }, { i: 0, j: 2, E: 1e9 }], facce: [[0, 1, 2]] });
  const A = ambiente({ fluido: 'acqua', suolo: false }), N = tri([0, 0, 0.1]), P = tri([0.1, 0, 0]); passo(A, [N], 1e-4); passo(A, [P], 1e-4);
  const vn = N.v[2], vp = P.v[0]; prova('una faccia frena di più lungo la normale', 0.1 - vn > 2 * (0.1 - vp), `Δv normale ${(0.1 - vn).toExponential(2)}, nel piano ${(0.1 - vp).toExponential(2)} m/s`);
}

// 9. costo isometrico: un muscolo attivo per 1 s costa esattamente q·ρ·V·∫a dt (entro 10⁻¹² relativo), anche senza lavoro
{
  const B = manubrio(0.01, 0.005, 1000), A = ambiente({ fluido: 'vuoto', suolo: false, g: 0 }), dt = 1e-3; B.legami[0].att = 0.5;
  for (let k = 0; k < 1000; k++) passo(A, [B], dt);
  const l = B.legami[0], atteso = LEGGI.costoIsometrico * LEGGI.rhoMuscolo * Math.PI * 0.005 ** 2 * l.L0 * 0.5 * 1;
  prova('costo isometrico', Math.abs(B.costoIso / atteso - 1) <= 1e-12, `${B.costoIso.toExponential(4)} J contro ${atteso.toExponential(4)}`);
}
// 10. forza dei legami dal moltiplicatore: per un legame morbido (vincolo risolto) la deformazione da forza = quella da lunghezza
//     entro 10⁻⁶ relativo; è la grandezza che chi misura sforzi deve leggere (con legami rigidi la lunghezza ha un residuo)
{
  const B = corpo({ x: [[0, 0, 0], [0.03, 0, 0]], v: [[-0.01, 0, 0], [0.01, 0, 0]], s: [0.01, 0.01], rho: [1000, 1000], legami: [{ i: 0, j: 1, E: 1e5 }] }), A = ambiente({ fluido: 'vuoto', suolo: false, g: 0 });
  for (let k = 0; k < 50; k++) passo(A, [B], 1e-4);
  const l = B.legami[0], r = Math.hypot(B.x[3] - B.x[0], B.x[4] - B.x[1], B.x[5] - B.x[2]), eL = (r - l.L0) / l.L0;
  prova('deformazione dalla forza = dalla lunghezza (legame morbido)', Math.abs(l.deformazione / eL - 1) <= 1e-6, `${l.deformazione.toExponential(4)} contro ${eL.toExponential(4)}`);
}
// 11. faccia: a Re → 0 la forza è quella esatta di Stokes per un disco di piatto, 16·μ·a·U (Oberbeck; Lamb §339), entro 10⁻³;
//     ad alto Re tende al termine quadratico ½·ρ·Cn·A·U², entro il 2% a U = 10 m/s per A = 1 cm²
{
  const { forzaFaccia } = await import('../src/vita/corpi.js'), W = fluido('acqua'), A1 = 1e-6, a = Math.sqrt(A1 / Math.PI);
  const basso = -forzaFaccia(W, A1, 1e-7) / (16 * W.mu * a * 1e-7), alto = -forzaFaccia(W, 1e-4, 10) / (0.5 * W.rho * LEGGI.Cn * 1e-4 * 100);
  prova('faccia: Stokes a Re → 0, quadratica ad alto Re', Math.abs(basso - 1) <= 1e-3 && Math.abs(alto - 1) <= 0.02, `${basso.toFixed(6)}, ${alto.toFixed(4)}`);
}
// 12. curva di Hill: la potenza meccanica specifica del muscolo non supera il massimo della curva, max u(1−u)/(1+u/k)·σ·v_max/ρ,
//     più il 5% per la discretizzazione (tolleranza fissata prima); battito a pieno comando nel vuoto
{
  const B = manubrio(0.01, 0.005, 1000), A = ambiente({ fluido: 'vuoto', suolo: false, g: 0 }), dt = 1e-4;
  for (let k = 0; k < 20000; k++) { const f = ((k * dt) % 0.2) / 0.2; B.legami[0].att = f < 0.5 ? 1 : 0; passo(A, [B], dt); }
  let pm = 0; for (let u = 0; u <= 1; u += 1e-4) pm = Math.max(pm, (u * (1 - u)) / (1 + u / LEGGI.kHill));
  const lim = (pm * LEGGI.sigmaMuscolo * LEGGI.vMaxMuscolo) / LEGGI.rhoMuscolo;
  prova('potenza del muscolo entro la curva di Hill', B.potenzaSpecificaMax <= 1.05 * lim, `${B.potenzaSpecificaMax.toFixed(0)} W/kg, limite ${lim.toFixed(0)}`);
}
// 13. idrodinamica: doppietto di sfere uguali a contatto che sedimenta in regime di Stokes. Fattore di resistenza λ = F/(6πμaU):
//     lungo l'asse esatto 0,645 (Stimson e Jeffery 1926), entro il 5% (RPY dà 0,615); e meno della sfera isolata (λ = 1)
{
  const a = 1e-5, rho = 1100, W = fluido('acqua'), A = ambiente({ fluido: 'acqua', suolo: false, g: 9.81 });
  const B = corpo({ x: [[0, 0, 0], [0, 0, 2 * a]], s: [a, a], rho: [rho, rho], legami: [{ i: 0, j: 1, E: 1e3 }] });
  for (let k = 0; k < 4000; k++) passo(A, [B], 2e-5);
  const U = -(B.v[2] + B.v[5]) / 2, Fnet = (rho - W.rho) * (4 / 3) * Math.PI * a ** 3 * 9.81, lam = Fnet / (6 * Math.PI * W.mu * a * U);
  prova('idrodinamica: doppietto lungo l\'asse (Stimson e Jeffery 0,645)', Math.abs(lam / 0.645 - 1) <= 0.05, `λ = ${lam.toFixed(3)}`);
}
console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
