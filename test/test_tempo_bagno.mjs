// test_tempo_bagno.mjs — il tempo fine del bagno (PROGETTO_DINAMICA.md, regime C): il filo del moto (bagno_pieno.worker.js)
// riceve τ (fs) e disegna lo stato a τ. Nel mare della prova, 27 celle e la dinamica nella cella di mezzo. Si lancia con
//   node strumenti/nodo.cjs test/test_tempo_bagno.mjs   (~1 min)
//  1. andare avanti fino a τ₁ e tornare indietro a τ₀ ridà le stesse posizioni disegnate di quando si era passati da τ₀,
//     bit per bit (la parte reversibile della finestra);
//  2. due fili che arrivano allo stesso τ per strade diverse (uno dritto, uno passando oltre e tornando) disegnano lo stesso;
//  3. in pausa (τ fermo) il disegno delle molecole in dinamica non cambia;
//  4. un salto di τ più lungo di una finestra disegna le molecole in dinamica nella loro casa (troppo veloce per l'occhio);
//  5. TUTTE le celle del moto (anche quelle fuori dalla dinamica: agitazione in forma chiusa) sono uguali avanti-indietro
//     (oltre il rilassamento della cella in dinamica: tornare dentro il rilassamento fa ricominciare la finestra, e lo stato
//     insegue τ a passiPerFotogramma per fotogramma);
//  7. nell'aria il volo libero dei gas torna identico avanti e indietro, anche oltre il confine di una finestra.
//  6. il moto in forma chiusa ha la varianza dichiarata: ⟨d²⟩ per asse = σ² entro 3 deviazioni della sua stima.
import { contesti } from '../prove/bagno_molecolare/contesti.mjs';
import { IMPOSTAZIONI_MW } from '../src/dinamica/bagno_mw.js';

let ko = 0; const ok = (c, m) => { console.log(`${c ? 'ok ' : 'NO '} ${m}`); if (!c) ko++; };
const luogo = contesti().find((x) => x.nome === 'mare');
async function filo(nome, lu = luogo, secondo = 0, parte = undefined) {
  const uscita = []; globalThis.self = { postMessage: (m) => uscita.push(m) };
  await import(`../src/molecole_pdb/bagno_pieno.worker.js?${nome}`); const h = self.onmessage, mio = self;
  const manda = async (data) => { globalThis.self = mio; await h({ data }); };
  await manda({ tipo: 'luogo', luogo: lu, parte }); const L = uscita[0].descr.L, lista = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) lista.push([i, j, k]);
  await manda({ tipo: 'moto', lista, centro: [1.5 * L, 1.5 * L, 1.5 * L], raggio: 30 });
  const tutto = async (tau) => { await manda({ tipo: 'passo', tau, secondo }); return uscita.filter((x) => x.tipo === 'moto').pop().celle; };
  return { tutto, a: async (tau) => (await tutto(tau)).find((c) => c.ch === '1,1,1').pos };
}
const uguali = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const A = await filo('a'), P = IMPOSTAZIONI_MW.passiPerFotogramma * 10;
// fino a ben oltre il rilassamento, poi avanti e indietro
let tau = 0, pos0 = null; const tau0 = 8000;
for (; tau <= tau0; tau += P) await A.a(tau);
tau -= P; pos0 = Float32Array.from(await A.a(tau));
for (let k = 0; k < 20; k++) { tau += P; await A.a(tau); }
for (let k = 0; k < 20; k++) { tau -= P; await A.a(tau); }
ok(uguali(await A.a(tau), pos0), `avanti di ${20 * P} fs e indietro: lo stesso disegno a τ = ${tau} fs, bit per bit`);
const fermo = Float32Array.from(await A.a(tau)); ok(uguali(await A.a(tau), fermo), 'in pausa il disegno non cambia');
const B = await filo('b'); for (let t = 0; t <= tau; t += P) await B.a(t);
ok(uguali(await B.a(tau), pos0), 'un altro filo, dritto fino a τ: lo stesso disegno');
const lontano = await A.a(tau + 3 * IMPOSTAZIONI_MW.finestraFs), casa = await B.a(tau);
ok(!uguali(lontano, casa), `un salto di tre finestre: le molecole in dinamica tornano a casa`);
{ const C = await filo('c'); for (let t = 0; t < tau; t += P) await C.tutto(t); // (oltre il rilassamento: lì si torna indietro esattamente)
  const prima = (await C.tutto(tau)).map((c) => Float32Array.from(c.pos)); for (let k = 1; k <= 5; k++) await C.tutto(tau + P * k); for (let k = 4; k >= 0; k--) await C.tutto(tau + P * k);
  const dopo = await C.tutto(tau); ok(prima.every((p, q) => uguali(dopo[q].pos, p)), `tutte le ${prima.length} celle del moto: avanti e indietro, lo stesso disegno`); }
{ const { caso, gabbia, valore } = await import('../src/dinamica/moto_chiuso.js'), { serie } = await import('../src/camera/eredita.js');
  let s2 = 0, n = 0; const sigma = 0.3; for (let q = 0; q < 400; q++) { const P = gabbia(caso(serie('prova moto chiuso', `corpo ${q}`), 0), sigma, 0.01, 0.01); const v = valore(P, 12345); for (const x of v) { s2 += x * x; n++; } }
  const stima = s2 / n, err = sigma * sigma * Math.sqrt(2 / n);
  ok(Math.abs(stima - sigma * sigma) < 3 * err, `agitazione in forma chiusa: ⟨d²⟩ = ${stima.toFixed(4)} Å² (σ² = ${(sigma * sigma).toFixed(4)}, 3 dev. = ${(3 * err).toFixed(4)})`); }
{ // 7. l'aria: il volo libero dei gas (dinamica/volo_gas.js), avanti e indietro e attraverso le finestre
  const G = await filo('g', contesti().find((x) => x.nome === 'aria')), t1 = IMPOSTAZIONI_MW.finestraFs - 600, prima = Float32Array.from(await G.a(t1));
  for (let k = 1; k <= 20; k++) await G.a(t1 + 60 * k); const mosso = !uguali(await G.a(t1 + 1200), prima); for (let k = 19; k >= 0; k--) await G.a(t1 + 60 * k);
  ok(mosso && uguali(await G.a(t1), prima), `aria: le molecole volano e, avanti oltre il confine di finestra e indietro, lo stesso disegno`); }
{ // 8. la roccia (pirosseno): gli atomi del solido vibrano con θ_E dall'elasticità del minerale, avanti e indietro uguali
  const R = await filo('r', contesti().find((x) => x.nome === 'roccia')), p0 = Float32Array.from(await R.a(1000)), p1 = Float32Array.from(await R.a(1100));
  ok(!uguali(p0, p1) && uguali(await R.a(1000), p0), 'roccia: il solido vibra e torna identico a τ uguale'); }
{ // 9. il tempo assoluto del mondo: lo stesso secondo dà lo stesso disegno a chiunque; un altro secondo, altri casi
  const S1 = await filo('s1', luogo, 86400), S2 = await filo('s2', luogo, 86400), S3 = await filo('s3', luogo, 86401);
  const a1 = Float32Array.from(await S1.a(500)), a2 = await S2.a(500), a3 = await S3.a(500);
  ok(uguali(a2, a1) && !uguali(a3, a1), 'tempo del mondo: lo stesso istante, lo stesso disegno; un altro secondo, un altro'); }
{ // 10. le celle divise fra due fili: insieme danno esattamente le celle di un filo solo
  const U = await filo('u'), P0 = await filo('p0', luogo, 0, [0, 2]), P1 = await filo('p1', luogo, 0, [1, 2]); let tutte, divise;
  for (let t = 0; t <= 600; t += 60) { tutte = await U.tutto(t); divise = [...(await P0.tutto(t)), ...(await P1.tutto(t))]; }
  const per = new Map(divise.map((c) => [c.ch, c.pos])), nP0 = (await P0.tutto(600)).length;
  ok(divise.length === tutte.length && nP0 > 0 && nP0 < tutte.length && tutte.every((c) => per.has(c.ch) && uguali(per.get(c.ch), c.pos)), `due fili del moto (${nP0} + ${divise.length - nP0} celle): gli stessi bit di uno solo`); }
if (ko) { console.log(`${ko} prove non passano`); process.exit(1); } else console.log('tutte le prove passano');
