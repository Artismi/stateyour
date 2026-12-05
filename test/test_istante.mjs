// test_istante.mjs — l'istante del mondo (src/tempo/istante.js) e l'orologio (orologio.js). Le prove, con soglie esatte:
// (1) risoluzione di 1 fs a ogni età: al Big Bang (−4,4·10¹⁷ s) un passo di 1 fs avanti e indietro torna identico;
// (2) andata e ritorno con t Number: |inSecondi(daSecondi(t)) − t| ≤ 1 ulp(t) + 0,62 fs (derivato sotto), |t| da 10⁻⁹ a 10¹⁷ s;
// (3) somme esatte: 10⁶ passi di 10 fs = 10⁷ fs esatti (con un double a 10¹⁷ s ogni passo sparirebbe);
// (4) finestraDi è costante dentro una finestra e cambia al confine, anche per istanti negativi;
// (5) l'orologio: stessa sequenza di eventi, stesso istante; in pausa e con l'animazione spenta non si muove; i salti e i
//     rami avvisano chi ascolta.
import { istante, OGGI, daSecondi, inSecondi, daAnni, inAnni, piuFs, differenzaFs, confronta, finestraDi, scrivi, leggi } from '../src/tempo/istante.js';
import { creaOrologioMondo } from '../src/tempo/orologio.js';
import { ANNO } from '../src/camera/leggi.js';
let ok = true; const prova = (n, c, i = '') => { console.log(`${c ? 'ok ' : 'NO '} ${n} ${i}`); if (!c) ok = false; };
const anniOggi = 1.38e10, bigBang = daAnni(0, anniOggi);
prova('risoluzione di 1 fs al Big Bang', confronta(piuFs(piuFs(bigBang, 1), -1), bigBang) === 0 && differenzaFs(bigBang, piuFs(bigBang, 1)) === 1n, scrivi(bigBang));
prova('anni dall\'inizio, andata e ritorno', Math.abs(inAnni(daAnni(1.2e10, anniOggi), anniOggi) - 1.2e10) <= 1.2e10 * 2 ** -52 * 2);
// la tolleranza: il limite d'errore derivato. daSecondi arrotonda (t − ⌊t⌋)·10¹⁵ all'intero (≤ 0,5 fs) dopo un prodotto in
// virgola mobile (≤ 2⁻⁵³·10¹⁵ fs ≈ 0,11 fs); inSecondi somma due double (≤ 1 ulp di t in tutto). Totale ≤ 1 ulp(t) + 0,62 fs.
// (DICHIARATO: la prima stesura chiedeva max(1 ulp, 0,5 fs), un limite derivato male — dimenticava il prodotto e sommava
// col massimo: la prova lo ha mostrato, 1,115 volte quel limite. Corretta la derivazione, non allargata a occhio.)
let peggio = 0; for (let e = -9; e <= 17; e += 0.37) for (const sgn of [1, -1]) { const t = sgn * 10 ** e, r = inSecondi(daSecondi(t)), tol = Math.abs(t) * 2 ** -52 + 0.62e-15; peggio = Math.max(peggio, Math.abs(r - t) / tol); }
prova('t Number: andata e ritorno entro 1 ulp + 0,62 fs', peggio <= 1, `(peggiore ${peggio.toFixed(3)} della tolleranza)`);
let I = daSecondi(1e17); const I0 = I; for (let k = 0; k < 1e6; k++) I = piuFs(I, 10);
prova('somme esatte a 10¹⁷ s', differenzaFs(I0, I) === 10000000n);
const W = 20000, A = istante(-3n, 0), f = (x) => finestraDi(x, W);
prova('finestre: costanti dentro, cambiano al confine (anche prima di oggi)', f(piuFs(A, 1)) === f(piuFs(A, W - 1)) && f(piuFs(A, W)) === f(A) + 1n && f(piuFs(A, -1)) === f(A) - 1n);
prova('forma scritta', confronta(leggi(scrivi(bigBang)), bigBang) === 0 && scrivi(daSecondi(-0.5)) === '-1:500000000000000');
const corsa = () => { const o = creaOrologioMondo({ velocita: ANNO, animazione: true }); for (let t = 0; t <= 1000; t += 16.7) o.avanza(t); return o.istante; };
prova('orologio: stessa sequenza, stesso istante', scrivi(corsa()) === scrivi(corsa()), scrivi(corsa()));
const o = creaOrologioMondo(), visti = []; o.ascolta((_, r, m) => visti.push(m));
o.avanza(0); o.avanza(1000); const fermo = confronta(o.istante, OGGI) === 0; o.animazione = true; o.pausa = true; o.avanza(2000); const pausa = confronta(o.istante, OGGI) === 0;
o.pausa = false; o.avanza(3000); o.salta(daSecondi(-ANNO)); o.nelRamo({ 'disco/0/5': 3 });
prova('orologio: spento e in pausa fermo; passo, salto e ramo avvisano', fermo && pausa && inSecondi(o.istante) === -ANNO && visti.join() === 'passo,salto,ramo' && o.ramo['disco/0/5'] === 3);
console.log(ok ? 'tutte le prove passano' : 'QUALCHE PROVA NON PASSA'); if (!ok) process.exit(1);
