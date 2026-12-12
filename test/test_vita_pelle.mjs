// test_vita_pelle.mjs — le necessità della superficie come leggi locali (pelle.js). Soglie nel dossier 29, fissate prima.
// node strumenti/nodo.cjs test/test_vita_pelle.mjs
// Le forme chiuse (spessore critico del pelo, lastra contro il morso, sfera di grasso in acqua) sono CONTROLLI: la legge locale
// ottimizzata su una colonna di celle deve ritrovarle; le misure (Scholander 1950, Lillywhite 2006, Liwanag 2012) le giudicano.
import { ambiente, bilancio, ottimizza, cella, faccia, NT, MATERIALI, ALLOMETRIA_MORSO, morsoPredatore, sigmaCheratina, LEGGI_PELLE } from '../src/vita/pelle.js';
import { LEGGI, massaMinimaEndotermo, scambio } from '../src/vita/fauna.js';

let rossi = 0; const ok = (c, t) => { console.log(`${c ? 'ok  ' : 'ROSSO'} ${t}`); if (!c) rossi++; };
const riporta = (t) => console.log(`      ${t}`);
const mm = (x) => `${(x * 1e3).toPrecision(3)} mm`, um = (x) => `${(x * 1e6).toPrecision(3)} µm`;
const CW = LEGGI_PELLE.costoAcquaMetabolica;

// ---------- G: derivate esatte
{ let peggio = 0;
  const casi = [{ mezzo: 'aria', T: 233.15, massa: 4.6, umidita: 0.8, costoAcqua: CW, predatore: { massa: 30, tasso: 1e-7 }, abrasione: 1e-10, geometria: 'sfera' },
    { mezzo: 'acqua', T: 277.15, massa: 0.5, ariaNelPelo: 0.5, profondita: 10, abrasione: 1e-9, predatore: { massa: 8, tasso: 1e-6 } },
    { mezzo: 'aria', T: 300.15, massa: 0.03, termia: 'ectotermo', umidita: 0.2, costoAcqua: CW }];
  for (const o of casi) { const A = ambiente(o), N = 6, h = 0.004, x = new Float64Array(N * NT);
    for (let i = 0; i < x.length; i++) x[i] = 0.1 + 0.05 * ((i * 7) % 5);
    for (let i = 0; i < N; i++) { let s = 0; for (let j = 0; j < NT; j++) s += x[i * NT + j]; for (let j = 0; j < NT; j++) x[i * NT + j] /= s; }
    const r = bilancio(x, A, h);
    for (let k = 0; k < x.length; k++) { const v = x[k], d = 1e-6; x[k] = v + d; const a = bilancio(x, A, h).costo; x[k] = v - d; const b = bilancio(x, A, h).costo; x[k] = v;
      peggio = Math.max(peggio, Math.abs((a - b) / (2 * d) - r.grad[k]) / (Math.abs(r.grad[k]) + 1e-3 * Math.abs(r.costo) + 1e-12)); } }
  ok(peggio < 1e-5, `G1 gradiente del bilancio = differenze centrali (3 ambienti, scarto relativo massimo ${peggio.toExponential(1)})`); }
{ const A = ambiente({ mezzo: 'aria', T: 260 }), fa = [0.3, 0.2, 0.3, 0.1, 0.1], fb = [0.1, 0.5, 0.1, 0.2, 0.1], h = 1e-3, F = faccia(fa, fb, h, A); let e = 0;
  for (let j = 0; j < NT; j++) { const d = 1e-7, p = fa.slice(), q = fa.slice(); p[j] += d; q[j] -= d; e = Math.max(e, Math.abs((faccia(p, fb, h, A).G - faccia(q, fb, h, A).G) / (2 * d) - F.da[j]) / Math.abs(F.da[j] || 1)); }
  const c = cella(fa, A); let e2 = 0; for (const [v, dv] of [['r', 'dr'], ['c', 'dc'], ['rv', 'drv'], ['s', 'ds']]) { let s = 0; for (let j = 0; j < NT; j++) s += fa[j] * c[dv][j]; e2 = Math.max(e2, Math.abs(s / c[v] - 1)); }
  ok(e < 1e-6 && e2 < 1e-12, `G2 leggi locali di cella e faccia: derivate esatte (faccia ${e.toExponential(1)}, cella lineare ${e2.toExponential(1)})`); }

// ---------- V: costanti misurate, coerenza fra fonti
{ const burton = 1 / ((3.7 * 0.155) / 0.0254); // 3,7 clo per pollice (Burton, nota di Scholander 1950), 1 clo = 0,155 K·m²/W
  const k = MATERIALI.pelo.kAria; ok(Math.abs(burton - k) <= 0.006, `V1 pelo all'aria: 3,7 clo/pollice di Scholander e Burton = ${burton.toFixed(4)} W/m/K, canidi ${k} ± 0,006 (Liwanag 2012)`);
  riporta(`morso (Wroe 2005): F = ${ALLOMETRIA_MORSO.c.toFixed(1)}·M^${ALLOMETRIA_MORSO.b.toFixed(3)} N, scarto ${ALLOMETRIA_MORSO.s.toFixed(2)} in ln; cheratina 0/50/100%: ${[0, 0.5, 1].map((u) => (sigmaCheratina(u) / 1e6).toFixed(0)).join('/')} MPa`); }

// ---------- K: la superficie di un piccolo ettotermo (30 g, 20 °C): colonna di 4 mm in 20 celle
const ett = { termia: 'ectotermo', massa: 0.03, T: 293.15 }, K = { N: 20, L: 0.004, giri: 1500 };
const acquaNulla = ottimizza({ ...ett, mezzo: 'acqua' }, K);
ok(acquaNulla.spessori.cheratina < 1e-6, `K1 in acqua senza minacce non nasce cheratina: ${um(acquaNulla.spessori.cheratina)} (pelo ${um(acquaNulla.spessori.pelo)}); la barriera resta quella viva misurata, 31–41 µm`);
const secca = ottimizza({ ...ett, mezzo: 'aria', umidita: 0.2, costoAcqua: CW }, K), Rs = secca.spessori.cheratina / MATERIALI.cheratina.Dv / 100; // s/cm
ok(secca.spessori.cheratina > 10e-6 && secca.spessori.cheratina > acquaNulla.spessori.cheratina, `K2 all'aria secca (20%, l'acqua si ricava dal grasso) nasce lo strato corneo: ${um(secca.spessori.cheratina)}`);
ok(Rs >= 87 && Rs <= 3310, `K3 la sua resistenza al vapore ${Rs.toFixed(0)} s/cm sta fra quelle misurate dei vertebrati di luoghi aridi, 87–3310 s/cm (Lillywhite 2006, tab. 2)`);
{ const beve = ottimizza({ ...ett, mezzo: 'aria', umidita: 0.2, costoAcqua: CW / 100 }, K); riporta(`se l'acqua costa 100 volte meno (chi beve): strato corneo ${um(beve.spessori.cheratina)}, ${(beve.spessori.cheratina / MATERIALI.cheratina.Dv / 100).toFixed(0)} s/cm (umani 377 s/cm con 10–20 µm)`); }
// morso: preda di 1 kg, predatore come una volpe (8,1 kg), un attacco ogni ~12 giorni
const KM = { N: 20, L: 0.006, giri: 1500 }, pred = { massa: 8.1, tasso: 1e-6 };
const morsoAria = ottimizza({ ...ett, massa: 1, mezzo: 'aria', umidita: 0.5, predatore: pred }, KM), morsoAcqua = ottimizza({ ...ett, massa: 1, mezzo: 'acqua', predatore: pred }, KM);
{ const F = morsoPredatore(8.1).F, t0 = Math.sqrt(F / (LEGGI_PELLE.lastra * sigmaCheratina(0.5)));
  ok(morsoAria.spessori.cheratina > 1e-4, `K4 con un predatore all'aria nasce una corazza di cheratina: ${mm(morsoAria.spessori.cheratina)} (lastra che regge il morso mediano ${F.toFixed(0)} N: ${mm(t0)}); rischio per attacco ${(100 * morsoAria.parti.pMorso).toFixed(1)}%`);
  riporta(`stesso predatore in acqua (cheratina bagnata, 14 MPa): ${mm(morsoAcqua.spessori.cheratina)}, rischio ${(100 * morsoAcqua.parti.pMorso).toFixed(0)}%: bagnata serve più spessa`); }
// abrasione: ciò che è esposto
{ const ab = ottimizza({ ...ett, mezzo: 'aria', umidita: 0.2, abrasione: 1e-9 }, K), A = ab.A, N = ab.N, h = ab.h;
  // composizione del materiale esposto (stesso peso della legge, profondità ℓ)
  const l = A.profAbrasione, e = [0, 0, 0, 0]; let Z = 0;
  for (let i = N - 1; i >= 0; i--) { const vivo = 1 - ab.x[i * NT + 4], w = Math.exp(-Z / l) * (vivo > 1e-9 ? -Math.expm1((-vivo * h) / l) / vivo : h / l); for (let j = 0; j < 4; j++) e[j] += ab.x[i * NT + j] * w; Z += vivo * h; }
  e[0] += Math.exp(-Z / l); const cher = e[2] + e[3];
  ok(cher > 0.5, `K5 con l'abrasione all'aria secca la superficie esposta è di cheratina: ${(100 * cher).toFixed(0)}% (pelo ${(100 * e[2]).toFixed(0)}%, cheratina compatta ${(100 * e[3]).toFixed(0)}%)`); }

// ---------- I: isolamento di un endotermo (Kleiber, Meeh, convezione di fauna.scambio)
// I1 Scholander: volpe artica 4,6 kg (3,8–5,5), basale fino a −40 °C (Scholander et al. 1950b); misurato come loro, su una
// lastra piana. Forma chiusa: t* = k_pelo·(ΔT·S/B − 1/h).
const volpe = { mezzo: 'aria', T: 233.15, massa: 4.6, umidita: 0.8 };
const Av = ambiente(volpe), tChiuso = Av.k[2] * (((LEGGI.tCorpo - 233.15) * Av.S) / Av.B - 1 / scambio(2 * Av.rc, 0, 233.15));
const vo = ottimizza(volpe, { N: 30, L: 0.2, giri: 3000 });
ok(Math.abs(vo.spessori.pelo / tChiuso - 1) < 0.05 && vo.spessori.pelo > 10 * vo.spessori.grasso, `I1 volpe a −40 °C: nasce il pelo, ${mm(vo.spessori.pelo)} (grasso ${mm(vo.spessori.grasso)}); forma chiusa ${mm(tChiuso)}`);
ok(vo.spessori.pelo >= 0.02 && vo.spessori.pelo <= 0.08, `I2 contro la misura: pelo d'inverno di volpe e cane ~40 mm (Scholander 1950, in Moore 1951), soglia 20–80 mm: ${mm(vo.spessori.pelo)}`);
{ const vs = ottimizza({ ...volpe, geometria: 'sfera' }, { N: 30, L: 0.3, giri: 3000 }); riporta(`stessa volpe come sfera di ugual superficie (flusso radiale): pelo ${mm(vs.spessori.pelo)}, grasso ${mm(vs.spessori.grasso)}`); }
// I3 foca dagli anelli 50 kg in acqua a 0 °C, sfera
const foca = ottimizza({ mezzo: 'acqua', T: 273.15, massa: 50, geometria: 'sfera' }, { N: 30, L: 0.4, giri: 3000 });
ok(foca.spessori.grasso > foca.spessori.pelo, `I3 foca in acqua a 0 °C: nasce il grasso, ${mm(foca.spessori.grasso)} contro pelo bagnato ${mm(foca.spessori.pelo)}`);
ok(foca.spessori.grasso >= 0.0125 && foca.spessori.grasso <= 0.10, `I4 contro la misura: grasso della foca dagli anelli ~2,5–5 cm, soglia 1,25–10 cm: ${mm(foca.spessori.grasso)}`);
{ const fp = ottimizza({ mezzo: 'acqua', T: 273.15, massa: 50 }, { N: 30, L: 0.4, giri: 3000 }); riporta(`la stessa foca come lastra piana: grasso ${mm(fp.spessori.grasso)}, pelo bagnato ${mm(fp.spessori.pelo)}`); }
// I5 tropicale: 4,6 kg a 27 °C, il calore in più va buttato evaporando acqua ricavata dal grasso (caso che più spinge a isolare)
const trop = ottimizza({ mezzo: 'aria', T: 300.15, massa: 4.6, umidita: 0.8, costoAcqua: CW }, { N: 30, L: 0.2, giri: 3000 });
ok(trop.spessori.pelo + trop.spessori.grasso < 0.25 * vo.spessori.pelo, `I5 tropicale a 27 °C: poco isolamento, ${mm(trop.spessori.pelo + trop.spessori.grasso)} (meno di un quarto della volpe artica)`);
// I6 piccolo endotermo in acqua fredda: 20 g a 4 °C
const topo = ottimizza({ mezzo: 'acqua', T: 277.15, massa: 0.02, geometria: 'sfera' }, { N: 30, L: 0.03, giri: 3000 });
ok(!topo.fattibile, `I6 20 g in acqua a 4 °C non ce la fa: con l'isolamento migliore deve produrre ${topo.Q.toFixed(2)} W, il massimo è ${(LEGGI.scope * topo.B).toFixed(2)} W (grasso ${mm(topo.spessori.grasso)})`);
{ // massa minima in acqua: guscio di grasso infinito attorno alla sfera di Meeh, R → 1/(4π k r_c)
  const kg = MATERIALI.grasso.k, dT = LEGGI.tCorpo - 277.15, f = (M) => 4 * Math.PI * kg * Math.sqrt((LEGGI.meeh * Math.pow(M, 2 / 3)) / (4 * Math.PI)) * dT - LEGGI.scope * LEGGI.kleiber * Math.pow(M, 0.75);
  let lo = 1e-4, hi = 1e3; for (let i = 0; i < 200; i++) { const m = Math.sqrt(lo * hi); if (f(m) > 0) lo = m; else hi = m; }
  const Ma = massaMinimaEndotermo(277.15);
  ok(lo > 10 * Ma, `I7 coerenza con fauna.massaMinimaEndotermo: in acqua a 4 °C servono almeno ${(lo * 1e3).toFixed(0)} g, all'aria ${(Ma * 1e3).toPrecision(2)} g`); }

console.log(rossi ? `\n${rossi} rossi` : '\ntutte le prove passano');
process.exit(rossi ? 1 : 0);
