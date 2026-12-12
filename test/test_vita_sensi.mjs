// Olfatto e udito (sensi.js, dossier 26). SOGLIE FISSATE PRIMA DI CALCOLARE (11 dicembre 2026), scritte qui accanto a ogni prova; nessuna è stata cambiata dopo.
// A. derivate esatte contro differenze centrali: scarto relativo < 1e-4.
// B. olfatto: (1) E. coli a 3,2 nM (Mao, Cremer e Manson 2003, PNAS 100:5449 [Va, riassunto]): nel caso più favorevole delle bande il gradiente deve essere
//    rilevabile in un tratto di corsa (SNR ≥ 1), altrimenti la legge vieta ciò che la cellula fa; (2) in E. coli lo spazio del corpo informa meno del percorso
//    (Berg e Purcell 1977): rapporto < 1; (3) Sherwood: Pe → 0 dà 2 (esatto, 1e-12); E. coli che nuota guadagna < 5% (Berg e Purcell 1977); l'antennula di
//    aragosta che sbatte guadagna > 2 volte (Koehl et al. 2001 [R]); (4) controllo a posteriori: due toppe libere su una sfera, nel gradiente, si separano
//    di più di 150° lungo il gradiente.
// C. udito: (1) aria→acqua senza timpano: −29,5 ± 0,5 dB (esatto); (2) trasformatore ideale dell'orecchio umano ≥ guadagno misurato (20–25 dB, Aibara et al.
//    2001 [R]) e ≤ misurato + 10 dB; (3) spostamento dell'aria a 20 µPa e 1 kHz entro un fattore 3 da 1e-11 m (timpano alla soglia [R]); (4) il rumore termico
//    dell'aria in banda critica è sotto 20 µPa; (5) angolo minimo udibile umano 1° (Mills 1958 [R]) entro [min/1,5, max·1,5] del previsto con δt 10–20 µs;
//    (6) ITD massima umana (Woodworth, a = 8,75 cm) entro il 10% di 640–700 µs; (7) barbagianni, testa 45 mm: pendenza ITD entro [2,5/1,5, 4·1,5] µs/°
//    (Keller et al. 1998 via Krumm et al. 2019 [Va]); (8) barbagianni: angolo minimo 4,9° (Krumm et al. 2019 [Va]) entro [min/1,5, max·1,5] con δt 8–20 µs;
//    (9) passera di mare (Karlsen 1992, J Exp Biol 171:173 [Va, riassunto]): alla soglia misurata, 4·10⁻⁵ m/s² efficaci, nel caso più favorevole delle bande
//    d' ≥ 1 (la fisica non deve vietare ciò che il pesce sente); la risonanza vicina a 100 Hz deve stare nella banda calcolata;
//    (10) controllo a posteriori: due celle ciliate libere sulla testa del barbagianni finiscono a più di 0,95·2R e su un asse perpendicolare alla sorgente (|cos| < 0,2).
import { olfatto, udito, sentiCella, bergPurcell, sherwood, dispersione, trasmissione, trasformatore, woodworth, rumoreTermicoPressione, molecole, MEZZI, UDITO } from '../src/vita/sensi.js';
let rossi = 0; const ok = (c, t) => { console.log(`${c ? 'ok  ' : 'ROSSO'} ${t}`); if (!c) rossi++; };
const { PI, sqrt, hypot, log10, max, min, abs } = Math, gr = 180 / PI, f3 = (x) => x.toPrecision(3);
const rel = (a, b) => abs(a - b) / max(abs(a), abs(b), 1e-300);

// ---------------------------------------------------------------- A. derivate
{ const g = [0, 30, 0], c0 = molecole(1e-9), campo = (p) => { const c = c0 * Math.exp(g[0] * p[0] + g[1] * p[1] + g[2] * p[2]); return { c, dc: g.map((x) => x * c) }; };
  const base = [{ phi: 0.3, h: 2e-4, p: [3e-3, 1e-3, 0], U: 2e-3 }, { phi: 0.1, h: 2e-4, p: [2e-3, -2e-3, 1e-3], U: 0 }, { phi: 0.6, h: 1e-4, p: [-1e-3, 0.5e-3, -2e-3], U: 5e-3 }];
  const o = { g, T: 0.5, v: [5e-3, 0, 0], mezzo: 'acqua' }, giro = (cel) => olfatto(cel.map((q) => ({ ...q, ...campo(q.p) })), o), R = giro(base); let peggio = 0;
  base.forEach((q, i) => { const e = 1e-6, a = giro(base.map((x, j) => (j === i ? { ...x, phi: x.phi + e } : x))).s2, b = giro(base.map((x, j) => (j === i ? { ...x, phi: x.phi - e } : x))).s2; peggio = max(peggio, rel((a - b) / (2 * e), R.dphi[i]));
    for (let k = 0; k < 3; k++) { const d = 1e-7, sh = (s) => base.map((x, j) => (j === i ? { ...x, p: x.p.map((v, kk) => (kk === k ? v + s * d : v)) } : x)), A = giro(sh(1)).s2, B = giro(sh(-1)).s2; peggio = max(peggio, abs((A - B) / (2 * d) - R.dp[i][k]) / (max(...R.dp.flat().map(abs)) + 1e-300)); } });
  ok(peggio < 1e-4, `olfatto: derivate in φ e posizione (scarto ${peggio.toExponential(1)}; errore di direzione ${f3(sqrt(R.s2) * gr)}°)`); }
for (const mezzo of ['acqua', 'aria']) {
  const P0 = mezzo === 'acqua' ? 0.1 : 2e-3, dP = [5, -3, 1], s = [1, 0, 0], on = { f: 300, s }, o = { T: 0.2, mezzo };
  const base = [{ phi: 0.3, psiO: 0.4, psiM: 0, psiC: 0, h: 5e-4, p: [0, 4e-3, 0], n: [0, 1, 0] }, { phi: 0.2, psiO: 0.2, psiM: 0.5, psiC: 0.3, h: 5e-4, p: [1e-3, -4e-3, 1e-3], n: [1, 0, 0] }, { phi: 0, psiO: 0.3, psiM: 0.2, psiC: 0.2, h: 4e-4, p: [-2e-3, 0, 3e-3], n: [0, 0, 1] }];
  const giro = (cel) => udito(cel.map((q) => ({ ...q, P: P0 + dP.reduce((t, v, k) => t + v * q.p[k], 0), dP })), on, o), R = giro(base); let peggio = 0;
  for (const [campo, d] of [['phi', 'dphi'], ['psiO', 'dpsiO'], ['psiM', 'dpsiM']]) base.forEach((q, i) => { const dif = (e) => { const lo = q[campo] === 0 && campo === 'phi' ? 0 : -e, a = giro(base.map((x, j) => (j === i ? { ...x, [campo]: x[campo] + e } : x))).s2, b = giro(base.map((x, j) => (j === i ? { ...x, [campo]: x[campo] + lo } : x))).s2; return (a - b) / (e - lo); };
    // φ: passo 1e-7; ψ: le derivate sono piccole rispetto a s2 (dominato dal prior), quindi passo 1e-4 con estrapolazione di Richardson (errore O(ε⁴)) per non misurare l'arrotondamento
    const fd = campo === 'phi' ? dif(1e-7) : (4 * dif(1e-4) - dif(2e-4)) / 3, sc = max(...R[d].map(abs), 1e-300);
    peggio = max(peggio, abs(fd - R[d][i]) / sc / (q[campo] === 0 && campo === 'phi' ? 1e3 : 1)); }); // a φ = 0 la differenza è in avanti (n < 0 non ha senso): tolleranza 1e-1; ψO e ψM entrano in formule valide anche sotto zero: differenza centrale
  base.forEach((q, i) => { for (let k = 0; k < 3; k++) { const d = 1e-8, sh = (sg) => base.map((x, j) => (j === i ? { ...x, p: x.p.map((v, kk) => (kk === k ? v + sg * d : v)) } : x)), A = giro(sh(1)).s2, B = giro(sh(-1)).s2; peggio = max(peggio, abs((A - B) / (2 * d) - R.dp[i][k]) / max(...R.dp.flat().map(abs))); } });
  ok(peggio < 1e-4, `udito in ${mezzo}: derivate in φ, ψO, ψM e posizione (scarto ${peggio.toExponential(1)}; errore di direzione ${f3(sqrt(R.s2) * gr)}°)`); }

// aggiunta DOPO il primo giro (il rosso sopra in acqua resta): la derivata in ψM dell'errore in acqua è ~1e-9 su s2 ~1,8, sotto l'arrotondamento delle differenze finite.
// Si controlla allora il pezzo che la porta, d2 di una cella, dove le grandezze sono ben scalate. Stessa soglia, 1e-4.
for (const mezzo of ['acqua', 'aria']) { let peggio = 0; const q0 = { phi: 0.2, psiO: 0.2, psiM: 0.5, psiC: 0.3, h: 5e-4 }, o = { f: 300, P: mezzo === 'acqua' ? 0.1 : 2e-3, T: 0.2, mezzo }, r = sentiCella(q0, o);
  for (const k of ['phi', 'psiO', 'psiM', 'P']) { const D = (e) => { const t = (sg) => (k === 'P' ? sentiCella(q0, { ...o, P: o.P * (1 + sg * e) }).d2 : sentiCella({ ...q0, [k]: q0[k] + sg * e }, o).d2); return (t(1) - t(-1)) / (2 * e * (k === 'P' ? o.P : 1)); };
    peggio = max(peggio, rel((4 * D(1e-4) - D(2e-4)) / 3, r.dd[k])); }
  ok(peggio < 1e-4, `una cella ciliata in ${mezzo}: derivate di d2 in φ, ψO, ψM, P (scarto ${peggio.toExponential(1)}; d' = ${f3(sqrt(r.d2))})`); }

// ---------------------------------------------------------------- B. olfatto
{ const bp = bergPurcell({ a: 1e-6, D: 1e-9, c: 1, T: 1, N: 1e4 }); console.log(`      Berg e Purcell: metà del massimo con ${bp.mezzo.toFixed(0)} recettori su 1 µm; con 10⁴ (E. coli) quota ${f3(bp.quota)}`); }
// E. coli in Mao et al.: 3,2 nM all'ingresso, il fronte decade verso il tampone su ~0,15–1,5 mm (canale largo 3,18 mm, tampone 1,51 mm): ∇ln c in [1/1,5 mm, 1/0,15 mm] (banda dichiarata).
const ecoli = (cM, best) => { const D = best ? 1e-9 : 5e-10, v = best ? 30e-6 : 14e-6, T = best ? 2 : 0.5, fBP = best ? 1 : 2.4, g = best ? 1 / 0.15e-3 : 1 / 1.5e-3, bp = bergPurcell({ a: 1e-6, D, c: molecole(cM), T, N: 1e4, fBP: 1 });
  const I = (bp.nu * T * v * v * T * T) / 12 / fBP; return g * sqrt(I); }; // SNR del gradiente lungo il percorso
ok(ecoli(3.2e-9, true) >= 1, `E. coli a 3,2 nM: SNR del gradiente in una corsa ${f3(ecoli(3.2e-9, true))} nel caso favorevole, ${f3(ecoli(3.2e-9, false))} in quello sfavorevole (soglia ≥ 1 nel favorevole)`);
console.log(`      controprova senza soglia: a 3,2 pM SNR favorevole ${f3(ecoli(3.2e-12, true))}`);
{ const c = molecole(1e-6), g = [0, 100, 0], q = (y) => ({ phi: 1, h: 1e-6, p: [0, y, 0], c: c * Math.exp(100 * y), dc: [0, 100 * c * Math.exp(100 * y), 0] }), R = olfatto([q(-1e-6), q(1e-6)], { g, T: 1, v: [0, 20e-6, 0] });
  ok(R.spaziale / R.temporale < 1, `E. coli (2 µm, 20 µm/s, 1 s): informazione dallo spazio / dal percorso = ${f3(R.spaziale / R.temporale)} (soglia < 1)`); }
ok(abs(sherwood(0) - 2) < 1e-12, `Sherwood a Pe = 0: ${sherwood(0)}`);
{ const gE = sherwood((30e-6 * 2e-6) / 5e-10) / 2, gA = sherwood((0.03 * 15e-6) / 1e-9) / 2; ok(gE < 1.05, `E. coli che nuota a 30 µm/s: guadagno di cattura ${f3(gE)} (soglia < 1,05)`); ok(gA > 2, `antennula di aragosta, peli di 15 µm a 3 cm/s: guadagno ${f3(gA)} (soglia > 2)`); }
// controllo a posteriori: due toppe libere su una sfera di 5 mm, gradiente lungo y, il corpo avanza lungo x
const sfera = (punti, R, grad, passi = 600) => { let P = punti.map((p) => p.map((x) => (x * R) / hypot(...p))); for (let k = 0; k < passi; k++) { const d = grad(P), passo = 0.05 * 0.993 ** k;
    P = P.map((p, i) => { const n = p.map((x) => x / R), t = d[i].map((x, j) => x - n[j] * d[i].reduce((s, v, l) => s + v * n[l], 0)), l = hypot(...t) || 1, q = p.map((x, j) => x - (passo * R * t[j]) / l); return q.map((x) => (x * R) / hypot(...q)); }); } return P; };
{ const R0 = 5e-3, g = [0, 20, 0], c0 = molecole(1e-8), cel = (p) => ({ phi: 0.5, h: 5e-4, p, c: c0 * Math.exp(20 * p[1]), dc: [0, 20 * c0 * Math.exp(20 * p[1]), 0] }), o = { g, T: 0.5, v: [5e-3, 0, 0] };
  const P = sfera([[1, 0.1, 0.05], [1, 0.05, -0.1]], R0, (P) => olfatto(P.map(cel), o).dp), ang = Math.acos(P[0].reduce((s, v, i) => s + v * P[1][i], 0) / R0 ** 2) * gr, b = P[0].map((v, i) => v - P[1][i]), cy = abs(b[1]) / hypot(...b);
  ok(ang > 150, `due toppe libere nel gradiente: separazione ${f3(ang)}°, coseno della base col gradiente ${f3(cy)} (soglia > 150°)`); }

// ---------------------------------------------------------------- C. udito
const Za = MEZZI.aria.rho * MEZZI.aria.c, Zw = MEZZI.acqua.rho * MEZZI.acqua.c, dB = (x) => 10 * log10(x);
ok(abs(dB(trasmissione(Za, Zw)) + 29.5) < 0.5, `aria → acqua senza timpano: ${dB(trasmissione(Za, Zw)).toFixed(2)} dB`);
{ const G = 20 * log10(trasformatore(0.55e-4, 3.2e-6, 1.3)); ok(G >= 20 && G <= 35, `trasformatore ideale umano (0,55 cm² / 3,2 mm², leva 1,3): ${G.toFixed(1)} dB contro 20–25 misurati`); }
{ const xi = (20e-6 * sqrt(2)) / (Za * 2 * PI * 1000); ok(xi > 1e-11 / 3 && xi < 3e-11, `spostamento dell'aria a 20 µPa, 1 kHz: ${f3(xi)} m (timpano ~1e-11)`); }
{ const p = sqrt(rumoreTermicoPressione(1000, MEZZI.aria) * 160); ok(p < 20e-6, `rumore termico dell'aria in banda critica a 1 kHz: ${f3(p * 1e6)} µPa, ${(20 * log10(20e-6 / p)).toFixed(1)} dB sotto la soglia umana`); }
// angolo minimo udibile da due orecchie in ±a, sorgente davanti; σ di ogni orecchio = δt/√2 (δt è la soglia della differenza)
const angolo = (a, dt, c = MEZZI.aria.c) => { const w = 2 / (dt * dt), R = dispersione([{ w, x: [0, a / c, 0] }, { w, x: [0, -a / c, 0] }], { dir: [1, 0, 0], scala: 1 }); return sqrt(R.Sigma[2][2]) * gr; };
{ const lo = angolo(0.0875, 10e-6), hi = angolo(0.0875, 20e-6); ok(1 >= lo / 1.5 && 1 <= hi * 1.5, `uomo: angolo minimo previsto ${f3(lo)}–${f3(hi)}° contro 1° (Mills 1958)`); }
{ const t = woodworth(0.0875, PI / 2) * 1e6; ok(t >= 640 * 0.9 && t <= 700 * 1.1, `uomo: ITD massima ${t.toFixed(0)} µs contro 640–700`); }
{ const s = (0.045 / MEZZI.aria.c / gr) * 1e6; ok(s >= 2.5 / 1.5 && s <= 4 * 1.5, `barbagianni: pendenza ITD dalla testa di 45 mm ${f3(s)} µs/° contro 2,5–4`);
  const lo = angolo(0.0225, 8e-6), hi = angolo(0.0225, 20e-6); ok(4.9 >= lo / 1.5 && 4.9 <= hi * 1.5, `barbagianni: angolo minimo previsto ${f3(lo)}–${f3(hi)}° contro 4,9° (Krumm et al. 2019)`); }
// passera di mare: una cella = la macula con il suo otolite; massa dell'otolite e numero di cellule IGNOTI → bande [1, 20] mg e [10⁴, 10⁵]
{ const caso = (mo, N, best) => { const psiO = 0.5, V = mo / (UDITO.rhoO * psiO), h = Math.cbrt(V), vC = best ? UDITO.vCellula[0] : UDITO.vCellula[1], phi = (N * vC) / V, f = 100, a = 4e-5 * sqrt(2), P = (a * Zw) / (2 * PI * f);
    const band = best ? { fc: 800, z: 0.7e-12, Nch: 100, tauCh: 1e-4, rhoCorpo: 1030 } : { fc: 200, z: 0.2e-12, Nch: 20, tauCh: 1e-3, rhoCorpo: 1080 };
    return { ...sentiCella({ phi, psiO, h }, { f, P, T: 1, mezzo: 'acqua', vCellula: vC, ...band }), phi }; };
  const migliore = max(...[1e-6, 2e-5].flatMap((m) => [1e4, 1e5].map((N) => sqrt(caso(m, N, true).d2)))), f0 = [1e-6, 2e-5].flatMap((m) => [1e4, 1e5].map((N) => caso(m, N, true).f0));
  ok(migliore >= 1, `passera di mare alla soglia (4e-5 m/s², 100 Hz, 1 s): d' massimo ${f3(migliore)} (limite termico + canali)`);
  ok(100 >= min(...f0) && 100 <= max(...f0), `passera di mare: risonanza calcolata ${f3(min(...f0))}–${f3(max(...f0))} Hz contro ~100 (prova debole: bande larghe)`); }
// controllo a posteriori: due celle ciliate libere sulla testa del barbagianni, sorgente lontana davanti
{ const R0 = 0.0225, cel = (p) => ({ phi: 0.3, psiM: 0.5, psiC: 0.5, h: 2e-3, p, P: 0.02, dP: [0, 0, 0] }), o = { T: 0.1, mezzo: 'aria' }, on = { f: 5000, s: [1, 0, 0] };
  const P = sfera([[1, 0.1, 0.05], [1, -0.05, 0.1]], R0, (P) => udito(P.map(cel), on, o).dp), b = P[0].map((v, i) => v - P[1][i]), d = hypot(...b), cs = abs(b[0]) / d;
  ok(d > 0.95 * 2 * R0 && cs < 0.2, `due celle ciliate libere sulla testa: distanza ${f3(d * 1e3)} mm (testa ${2 * R0 * 1e3}), coseno con la sorgente ${f3(cs)}`); }
console.log(rossi ? `${rossi} ROSSI` : 'ok sensi'); process.exit(rossi ? 1 : 0);
