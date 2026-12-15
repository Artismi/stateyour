// test_camera_continua.mjs — LA CAMERA UNICA (src/continua/stato.js, anticipo.js): le proprietà che non hanno bisogno della tela.
// LE SOGLIE, fissate prima di scrivere il codice (richiesta dell'utente, 14/12/2026):
//  1. REVERSIBILE, tolleranza 0: N scatti avanti e N indietro (anche coi fotogrammi dell'inerzia) ridanno lo stato esatto,
//     campo per campo con Object.is, su tutta la discesa da 10⁷ m a 10⁻¹⁰ m (170 scatti), al centro e col cursore altrove.
//  2. NIENTE TREMOLIO su 17 decadi: la posizione di un oggetto rispetto all'occhio, fatta come la fa la scheda (origine dello
//     strato meno occhio in doppia, poi a 32 bit, più la posizione locale a 32 bit), sbaglia di meno di un decimo di pixel
//     (uno schermo alto 1000 pixel con l'angolo di resa.js: 1 pixel = 9,7·10⁻⁴ della distanza; la soglia è 10⁻⁴·d), in un
//     tratto in cui il punto guardato si è spostato di un chilometro e l'origine dello strato sta a 37 distanze dal punto.
//  3. LA CARTA SENZA PERDERE CIFRE: lo scarto in longitudine e latitudine nella forma stabile è quello esatto (entro 10⁻¹²
//     rad, il millimetro sul pianeta) da 1 km a 3000 km; la quota sulla sfera nella forma stabile entro 10⁻⁹ relativo.
//  4. IN ANTICIPO: scendendo a una decade al secondo, con fili finti che impiegano il costo dichiarato, ogni prodotto è pronto
//     prima che la scala entri nella sua fascia (nessuno in ritardo), e la memoria non libera mai un prodotto della fascia protetta.
import assert from 'node:assert/strict';
import { PASSO, creaRotella } from '../src/camera/navigazione.js';
import { statoIniziale, aScala, inizioGesto, occhio, distanza, scartoLonLat, quotaSfera, versoStellaLocale, bersaglioVisto } from '../src/continua/stato.js';
import { piano, creaMemoria, tempoCheManca, decadiDa, PROTEZIONE } from '../src/continua/anticipo.js';

let ok = 0; const prova = (nome, f) => { f(); ok++; console.log('  ✓', nome); };
function uguale(a, b, dove = 'stato') {
  if (typeof a === 'number' || typeof b === 'number') { assert.ok(Object.is(a, b), `${dove}: ${a} ≠ ${b}`); return; }
  if (a === null || b === null || typeof a !== 'object') { assert.equal(a, b, dove); return; }
  for (const x of new Set([...Object.keys(a), ...Object.keys(b)])) uguale(a[x], b[x], `${dove}.${x}`);
}
function orologio() { let coda = []; return { fotogramma: (f) => { coda.push(f); return coda.length; }, annulla: () => { coda = []; }, gira(dt) { this.ms = (this.ms || 1000) + dt; const c = coda; coda = []; for (const f of c) f(this.ms); }, finisci(dt) { for (let i = 0; i < 1e4 && coda.length; i++) this.gira(dt); } }; }

console.log('la camera unica (src/continua)');
const S0 = statoIniziale({ lon: 0.7234, lat: 0.4123, az: 0.5, el: -0.9, d: 1e7, t: 1234.5, ramo: '309721' });
prova('170 scatti avanti e 170 indietro (da 10⁷ m a 10⁻¹⁰ m e ritorno) ridanno lo stato esatto, coi fotogrammi dell\'inerzia (tolleranza 0)', () => {
  for (const A of [[0, 0], [312.25, -77.5], [-4.4e5, 1.3e5]]) for (const dt of [4, 16, 33]) for (const g of [1, 3, 10]) {
    let st = S0, s00 = null; const O = orologio(), R = creaRotella({ inizio: () => { const g0 = inizioGesto(st, A); s00 = g0.stato0; return { s0: g0.stato0 }; }, passo: (s, a) => { st = aScala(a.s0, s); }, fotogramma: O.fotogramma, annulla: O.annulla });
    for (let i = 0; i < 170; i += g) { R.scatto(-Math.min(g, 170 - i), 10, 10); O.gira(dt); } O.finisci(dt);
    assert.ok(Math.abs(Math.log10(distanza(st)) + 10) < 1e-9, `in fondo d = ${distanza(st)}`);
    const meta = structuredClone(st);
    for (let i = 0; i < 170; i += g) { R.scatto(Math.min(g, 170 - i), 10, 10); O.gira(dt); } O.finisci(dt); uguale(st, s00);
    // e ripassare per lo stesso n ridà lo stesso stato, per un'altra strada (giù 170, su 30, giù 30)
    for (let i = 0; i < 170; i++) { R.scatto(-1, 10, 10); O.gira(7); } for (let i = 0; i < 30; i++) R.scatto(1, 10, 10); O.gira(5); for (let i = 0; i < 30; i++) R.scatto(-1, 10, 10); O.finisci(11); uguale(st, meta, 'per altra strada');
  }
});
prova('l\'origine mobile: su 17 decadi l\'errore a 32 bit di un oggetto visto è sotto un decimo di pixel (10⁻⁴·d)', () => {
  // un gesto solo dal pianeta agli atomi verso un'àncora lontana dal centro (4000 km), partendo da un punto già spostato di un
  // chilometro: l'origine locale va sull'àncora, il punto guardato cala come e^s; l'oggetto sta in uno strato la cui origine è
  // stata fatta (in coordinate locali) dove il punto guardato era, più 37 distanze
  const f = Math.fround; let peggio = 0; const g0 = inizioGesto({ ...S0, punto: [1234.5678901, -765.43210987, 0] }, [4e6 + 1234.5678901, -2e6 - 765.43210987]).stato0;
  for (let e = 7; e >= -10; e -= 0.5) { const d = 10 ** e, st = aScala(g0, Math.log(d) - g0.s), eye = occhio(st);
    for (const u of [1, 1e-6, 1e-10]) { // (le unità degli strati: metri, micron, ångström)
      const Oc = [st.punto[0] + 37 * d, st.punto[1] - 21 * d, 13 * d], X = [-36.3 * d, 20.1 * d, -12.7 * d]; // (l'oggetto a ~d dall'occhio, nelle coordinate dello strato)
      const gpu = [0, 1, 2].map((i) => f(f((Oc[i] - eye[i]) / u) + f(X[i] / u)) * u), vero = [0, 1, 2].map((i) => Oc[i] + X[i] - eye[i]);
      const err = Math.hypot(...gpu.map((x, i) => x - vero[i])) / d; peggio = Math.max(peggio, err); assert.ok(err < 1e-4, `d = 1e${e}, unità ${u}: errore ${err.toExponential(2)}·d`); } }
  console.log(`    (il peggiore: ${peggio.toExponential(2)}·d)`);
});
prova('lo scarto in longitudine e latitudine (forma stabile) è quello esatto da 1 km a 3000 km; la quota sulla sfera pure', () => {
  const R0 = 6.4e6 + 523.25, lat0 = 0.4123;
  for (const L of [1e3, 3e4, 1e6, 3e6]) for (const [a, b, c] of [[0.3, 0.8, 0.1], [-0.9, 0.2, -0.05], [0.1, -0.99, 0.02]]) {
    const p = [a * L, b * L, c * L], [dl, df] = scartoLonLat(p, R0, lat0);
    const cl = Math.cos(lat0), sl = Math.sin(lat0), q = [p[0], p[1], p[2] + R0]; // (est, nord, su dal centro)
    const X = -q[1] * sl + q[2] * cl, Y = q[0], Z = q[1] * cl + q[2] * sl; // (asse x nel meridiano di O sull'equatore, z il polo)
    const lat = Math.atan2(Z, Math.hypot(X, Y)), lon = Math.atan2(Y, X);
    assert.ok(Math.abs(dl - lon) < 1e-12 && Math.abs(df - (lat - lat0)) < 1e-12, `L ${L}: ${dl} ${lon} ${df} ${lat - lat0}`);
    const h = quotaSfera(p, R0), hv = Math.hypot(q[0], q[1], q[2]) - R0; assert.ok(Math.abs(h - hv) <= 1e-9 * Math.max(1, Math.abs(hv)), `quota ${h} ${hv}`);
  }
  const s = versoStellaLocale({ anno: 3e7, giorno: 9e4, obliquita: 23 }, 0.7, 0.4, 5e4); assert.ok(Math.abs(Math.hypot(...s) - 1) < 1e-12);
  // sotto 1 nm la camera va verso l'atomo, con lo scarto che cala come (d/1 nm)²: a 1 nm esatto è ancora il punto guardato
  const at = [3e-10, -1e-10, 2e-10], b1 = bersaglioVisto({ ...S0, s: Math.log(1e-9) }, at), b2 = bersaglioVisto({ ...S0, s: Math.log(1e-11) }, at);
  uguale(b1, S0.punto, 'a 1 nm'); assert.ok(Math.hypot(b2[0] - at[0], b2[1] - at[1], b2[2] - at[2]) <= 1.0001e-4 * Math.hypot(...at));
});
prova('scendendo a una decade al secondo ogni prodotto è pronto prima di servire; la memoria non libera la fascia protetta', () => {
  const L10 = Math.LN10, fascia = (d1, d0 = 0) => [d0 ? Math.log(d0) : -Infinity, Math.log(d1)];
  // i prodotti della discesa coi costi stimati di camera_continua.js (ms) e le fasce di una vista di 1000 pixel
  const P = [['t0', fascia(Infinity), 1000], ['t3', fascia(1e7), 1000], ['t5', fascia(4e5), 1000], ['t7', fascia(2.5e4), 1000], ['c6', fascia(150), 1000], ['f200', fascia(150, 15), 1500, ['c6']], ['f20', fascia(15, 1.5), 1500, ['c6']],
    ['f2', fascia(1.5, 0.15), 1500, ['c6']], ['f02', fascia(0.15, 0.015), 1500, ['c6']], ['f002', fascia(0.015, 0.0015), 1500, ['c6']], ['f0002', fascia(0.0015), 1500, ['c6']], ['micro', fascia(3e-3), 10000], ['bagno', fascia(3e-7), 3000, ['micro']]]
    .map(([chiave, [sMin, sMax], costoMs, dipende]) => ({ chiave, sMin, sMax, costoMs, dipende }));
  // (prima della discesa si sta fermi sulla scala d'inizio finché ciò che serve lì è pronto: è il caricamento della vista
  // d'inizio, non la discesa; poi si scende a velocità fissa e si conta chi arriva tardi)
  const stato = new Map(), fine = new Map(), lav = [], v = -L10, contati = new Set(); let tardi = 0, s = Math.log(1e7), t = 0;
  // (i fili come in camera_continua.js: uno per le tessere, uno per i campi e le finestre, uno per la scena micro, uno per il bagno; ognuno fa
  // una cosa per volta, nell'ordine in cui gli è chiesta)
  const filo = (k) => (k === 'micro' ? 'M' : k === 'bagno' ? 'B' : k[0] === 't' ? 'T' : 'F'), occupato = new Map();
  for (const p of P) p.filo = filo(p.chiave);
  const coda = () => { const c = {}; for (const p of P) if (stato.get(p.chiave) === 'chiesto') c[p.filo] = (c[p.filo] || 0) + p.costoMs; return c; };
  const passo = (vv) => { for (const k of piano(P, s, vv, stato, { coda: coda() })) { stato.set(k, 'chiesto'); lav.push(k); }
    for (const [k, tf] of fine) if (tf <= t) { stato.set(k, 'pronto'); fine.delete(k); occupato.delete(filo(k)); }
    for (const k of [...lav]) if (!occupato.has(filo(k))) { occupato.set(filo(k), k); lav.splice(lav.indexOf(k), 1); fine.set(k, t + P.find((p) => p.chiave === k).costoMs / 1000); } t += 0.016; };
  for (let i = 0; i < 1e5 && P.some((p) => s <= p.sMax && s >= p.sMin && stato.get(p.chiave) !== 'pronto'); i++) passo(0);
  for (; s > Math.log(1e-10); s += v * 0.016) { passo(v);
    for (const p of P) if (s <= p.sMax && s >= p.sMin && stato.get(p.chiave) !== 'pronto' && !contati.has(p.chiave)) { tardi++; contati.add(p.chiave); console.log('    in ritardo:', p.chiave, (s / L10).toFixed(2)); } }
  assert.equal(tardi, 0, 'prodotti in ritardo');
  // la memoria: in fondo (1 nm) le finestre del suolo sopra i 2 mm sono lontane più di PROTEZIONE decadi; il tetto si rispetta
  // liberando solo quelle, e mai un prodotto della fascia protetta
  const M = creaMemoria(160), fasce = new Map(P.map((p) => [p.chiave, p])); for (const p of P) M.metti(p.chiave, 1, 20);
  const sM = Math.log(1e-9), via = M.libera(sM, 0, fasce); assert.ok(M.totale <= 160 && via.length > 0, `${M.totale}`);
  for (const k of via) { const f = fasce.get(k); assert.ok(decadiDa(sM, f.sMin, f.sMax) > PROTEZIONE, k); }
});
console.log(`${ok} prove passate`);
