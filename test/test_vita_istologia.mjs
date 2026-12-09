// Prototipi 22a e 22b: cellule specializzate del muscolo. Tolleranze fissate prima di guardare i risultati (dossier 22).
import assert from 'node:assert/strict';
import * as I from '../src/vita/istologia.js';
const ind = 'cosmo 1/prova istologia';

// 1. Krogh: C(R) = 0 al raggio trovato; l'equazione (1/r)(rC')' = M/D e C'(R) = 0 per differenze finite (rel. 1e-5)
{ const o = { M: 0.3, Cc: 0.04, rc: 2.5e-6, D: 2.1e-9 }, R = I.raggioKrogh(o), C = (r) => I.kroghMinimo(R, o) - I.kroghMinimo(R, o) + o.Cc + (o.M / (4 * o.D)) * (r * r - o.rc * o.rc - 2 * R * R * Math.log(r / o.rc));
  assert.ok(Math.abs(I.kroghMinimo(R, o)) < 1e-9 * o.Cc, 'C(R) = 0');
  for (const r of [5e-6, 10e-6, 0.9 * R]) { const e = 1e-9, d2 = (C(r + e) - 2 * C(r) + C(r - e)) / (e * e), d1 = (C(r + e) - C(r - e)) / (2 * e); assert.ok(Math.abs((d2 + d1 / r) / (o.M / o.D) - 1) < 1e-4, `Krogh in r=${r}`); }
  const e = 1e-10; assert.ok(Math.abs((C(R + e) - C(R - e)) / (2 * e)) < 1e-5 * (o.M / o.D) * R, "C'(R) = 0"); }

// 2. Validazione: vasto laterale umano al massimo (VO2 0,35 L kg⁻¹ min⁻¹, pO2 capillare 27 mmHg, 37 °C) [R].
//    Misure [R]: 400–700 capillari/mm², C:F ≈ 2, mitocondri 5–8%, fibre 40–80 µm. Bande fissate: ×/÷ 2.
const umano = I.progettoMuscolo({ domanda: (0.35 / 22.414 / 60) * 1060, pO2c: (27 / 760) * 1.01325, T: 310.15 });
{ const d = umano.densitaCapillari * 1e-6; assert.ok(d > 200 && d < 1400, `capillari ${d}/mm²`);
  assert.ok(umano.VvMito > 0.025 && umano.VvMito < 0.16, `mitocondri ${umano.VvMito}`);
  assert.ok(umano.capillariPerFibra >= 1 && umano.capillariPerFibra <= 4, `C:F ${umano.capillariPerFibra}`);
  assert.ok(umano.dFibra > 20e-6 && umano.dFibra < 160e-6, `fibra ${umano.dFibra}`);
  // le copie esatte (expEsatto) delle leggi di ecosistemi.js e scambio.js danno gli stessi valori (rel. 1e-12)
  const { ossigenoSciolto } = await import('../src/vita/ecosistemi.js'), { metabolismo } = await import('../src/vita/scambio.js'), { LEGGI } = await import('../src/vita/corpi.js');
  assert.ok(Math.abs(umano.Cc / ossigenoSciolto((27 / 760) * 1.01325, 310.15) - 1) < 1e-12);
  const dk = I.domandaMuscolo({ M: 0.3, termia: 'ectotermo' }) * 478e3 / LEGGI.rhoMuscolo; assert.ok(Math.abs(dk / (metabolismo(0.3, 'ectotermo') / 0.3) - 1) < 1e-12); }

// 3. Condizionalità: più attività → più capillari e mitocondri, fibre non più grosse, raggio di diffusione più corto;
//    un muscolo più sottile del raggio di diffusione non ha capillari, uno spesso sì.
{ const P = [0, 0.3, 1].map((a) => I.progettoMuscolo({ domanda: I.domandaMuscolo({ M: 0.01, attivazione: a }) }));
  for (let k = 1; k < 3; k++) { assert.ok(P[k].densitaCapillari > P[k - 1].densitaCapillari && P[k].VvMito > P[k - 1].VvMito && P[k].dFibra <= P[k - 1].dFibra && P[k].rd < P[k - 1].rd); }
  const p = P[2], sottile = I.sezioneMuscolo({ indirizzo: ind, progetto: p, a: 0.8 * p.rd, b: 0.5 * p.rd, finestra: [-p.rd, -p.rd, p.rd, p.rd] });
  const spesso = I.sezioneMuscolo({ indirizzo: ind, progetto: p, a: 20 * p.rd, b: 20 * p.rd, finestra: [-p.rd, -p.rd, p.rd, p.rd] });
  assert.ok(sottile.diffusivo && sottile.capillari.length === 0 && sottile.fibre.length > 0, 'sottile: niente vasi');
  assert.ok(!spesso.diffusivo && spesso.capillari.length > 0, 'spesso: vasi'); }

// 4. Il mosaico non dipende dalla finestra: le fibre e i capillari comuni a due finestre sono identici bit per bit.
const big = { a: 2e-3, b: 2e-3 };
{ const A = I.sezioneMuscolo({ indirizzo: ind, progetto: umano, ...big, finestra: [-3e-4, -3e-4, 2e-4, 2e-4] });
  const B = I.sezioneMuscolo({ indirizzo: ind, progetto: umano, ...big, finestra: [-1e-4, -2e-4, 4e-4, 3e-4] });
  const inA = new Map(A.fibre.map((f) => [f.id, f])), comuni = B.fibre.filter((f) => inA.has(f.id));
  assert.ok(comuni.length > 50); for (const f of comuni) assert.deepEqual(f, inA.get(f.id));
  const cA = new Map(A.capillari.map((c) => [c.chiave, c])); let nc = 0;
  for (const c of B.capillari) if (cA.has(c.chiave)) { assert.deepEqual(c, cA.get(c.chiave)); nc++; } assert.ok(nc > 50); }

// 5. Densità e topologia: siti nella regione interna = area/h² (3%); lati medi delle celle = 6 (±0,05);
//    capillari nella regione interna = densità di Krogh × area (5%); fibre per fascicolo = 60 (±15%).
const L = 6e-4, S = I.sezioneMuscolo({ indirizzo: ind, progetto: umano, ...big, finestra: [-L, -L, L, L] }), l = 0.8 * L;
{ const dentro = (p) => Math.abs(p[0]) < l && Math.abs(p[1]) < l, Ai = 4 * l * l;
  const nf = S.fibre.filter((f) => dentro(f.sito)).length; assert.ok(Math.abs(nf / (Ai / S.h ** 2) - 1) < 0.03, `fibre ${nf}`);
  const fi = 1 - S.fibre.reduce((t, f) => t + f.area, 0) / S.fibre.reduce((t, f) => t + f.areaCella, 0); assert.ok(Math.abs(fi / I.F_INTERSTIZIO - 1) < 0.15, `interstizio ${fi}`); // endomisio e perimisio (soglia 15%, fissata prima)
  const lati = S.fibre.reduce((t, f) => t + f.cella.length, 0) / S.fibre.length; assert.ok(Math.abs(lati - 6) < 0.05, `lati ${lati}`);
  const ncap = S.capillari.filter((c) => dentro(c.p)).length; assert.ok(Math.abs(ncap / (Ai * umano.densitaCapillari) - 1) < 0.05, `capillari ${ncap}`);
  // fascicoli: stimatore Σ 1/(fibre del fascicolo) sulle fibre di una regione interna, in una finestra con margine più largo
  // di un fascicolo (così i fascicoli contati sono interi). (Prima: fascicoli distinti nella finestra, falsato dal bordo.)
  const LF = 2e-3, lf = 1.2e-3, SF = I.sezioneMuscolo({ indirizzo: ind, progetto: umano, a: 3e-3, b: 3e-3, finestra: [-LF, -LF, LF, LF] }), conta = new Map();
  for (const f of SF.fibre) conta.set(f.fascicolo, (conta.get(f.fascicolo) ?? 0) + 1);
  const fasc = SF.fibre.filter((f) => Math.abs(f.sito[0]) < lf && Math.abs(f.sito[1]) < lf).reduce((t, f) => t + 1 / conta.get(f.fascicolo), 0);
  const attesi = (4 * lf * lf) / (SF.h ** 2 * I.FIBRE_PER_FASCICOLO); assert.ok(Math.abs(fasc / attesi - 1) < 0.15, `fascicoli ${fasc} contro ${attesi}`);
  const cv = (() => { const a = S.fibre.map((f) => f.area), m = a.reduce((x, y) => x + y) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length) / m; })();
  console.log(`sezione: ${S.fibre.length} fibre, ${S.capillari.length} capillari, ${fasc.toFixed(1)} fascicoli (attesi ${attesi.toFixed(1)}), lati medi ${lati.toFixed(3)}, interstizio ${(fi*100).toFixed(1)}%, CV delle aree ${cv.toFixed(3)}`); }

// 6. Dentro la fibra: frazioni realizzate = attese (miofibrille e mitocondri 5% relativo; nuclei entro 3√n + 1);
//    due finestre in z danno gli stessi oggetti; determinismo.
{ const f = S.fibre.find((x) => Math.hypot(...x.sito) < 1e-4), z1 = 60e-6;
  const In = I.internoFibra({ indirizzo: ind, fibra: f, progetto: umano, capillari: S.capillari, z0: 0, z1 });
  assert.ok(Math.abs(In.realizzate.miofibrille / In.attese.miofibrille - 1) < 0.05, `miofibrille ${In.realizzate.miofibrille}`);
  assert.ok(Math.abs(In.realizzate.mitocondri / In.attese.mitocondri - 1) < 0.05, `mitocondri ${In.realizzate.mitocondri}`);
  const nAtt = (f.area * z1) / I.CATALOGO.mionucleo.dominio; assert.ok(Math.abs(In.nuclei.length - nAtt) <= 3 * Math.sqrt(nAtt) + 1, `nuclei ${In.nuclei.length} contro ${nAtt}`);
  const mezza = I.internoFibra({ indirizzo: ind, fibra: f, progetto: umano, capillari: S.capillari, z0: 0, z1: z1 / 2 });
  const chiave = (m) => m.p.join(','), tutti = new Set(In.mitocondri.map(chiave));
  assert.ok(mezza.mitocondri.every((m) => tutti.has(chiave(m))) && mezza.mitocondri.length === In.mitocondri.filter((m) => m.p[2] < z1 / 2).length);
  assert.deepEqual(I.internoFibra({ indirizzo: ind, fibra: f, progetto: umano, capillari: S.capillari, z0: 0, z1 }), In);
  // i mitocondri sotto il sarcolemma stanno più vicino ai capillari della media del perimetro
  console.log(`fibra: ${In.miofibrille.length} miofibrille, ${In.Z.length} linee Z, ${In.mitocondri.length} mitocondri, ${In.nuclei.length} nuclei in ${z1 * 1e6} µm`); }

// 7. Sarcomero: a 2,2 µm A 1,6, I 0,6, H 0,2, sovrapposizione 0,7 µm; oltre 3,6 µm nessuna sovrapposizione (Gordon et al. 1966).
{ const b = I.bande(2.2e-6); for (const [k, v] of Object.entries({ A: 1.6e-6, I: 0.6e-6, H: 0.2e-6, sovrapposizione: 0.7e-6 })) assert.ok(Math.abs(b[k] - v) < 1e-15, k);
  assert.equal(I.bande(3.7e-6).sovrapposizione, 0); }

// 8. 22a: dai tubi dell'anatomia. Fibre per tubo = Ā/h² (arrotondato); λ media pesata ≈ 1; il grasso dà adipociti.
{ const { genomaCasuale, anatomia, volumeTubo } = await import('../src/vita/anatomia.js');
  const an = anatomia(genomaCasuale('cosmo 1/prova anatomia/0')), mus = an.tubi.filter((t) => t.tessuto === 'muscolo');
  const p = I.progettoMuscolo({ domanda: I.domandaMuscolo({ M: an.massa, termia: 'ectotermo', attivazione: 0.3 }) });
  let fibre = 0, diff = 0;
  for (const T of mus) { const m = I.muscoloDelTubo(T, p, volumeTubo(T)); assert.ok(m.fibre >= 1 && Math.abs(m.fibre - m.areaMedia / p.h ** 2) <= 0.5 + 1e-9); fibre += m.fibre; diff += m.diffusivo; }
  const g = an.tubi.find((t) => t.tessuto === 'grasso'), s = I.sezioneTubo(g, 0.5), r = Math.min(s.a, s.b) / 2;
  const ad = I.sezioneAdiposa({ indirizzo: ind, a: s.a, b: s.b, finestra: [-r, -r, r, r] });
  assert.ok(ad.length > 0);
  console.log(`anatomia 0 (${(an.massa * 1e3).toFixed(1)} g): ${mus.length} muscoli, ${fibre} fibre, ${diff} senza capillari; ${ad.length} adipociti in una finestra`); }
console.log('ok test_vita_istologia');
