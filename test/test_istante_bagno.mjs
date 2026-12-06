// test_istante_bagno.mjs — L'ISTANTE DEL MONDO NEL BAGNO (compito 1, aggancio 2: tempo/quando.js, dinamica/orologio_bagno.js,
// camera/laboratorio.js). Soglie fissate prima: IDENTITÀ (di istanti e di bit).
//  1. il bagno parte dall'istante del mondo (N.tempo di nucleo.js, tempoDelNucleo) e, uscendo, glielo ridà ESATTO: in pausa lo
//     stesso istante, dopo un secondo vero a 300 fs/s quello più 300 fs; lo spazio rimontato riparte da lì;
//  2. i fotogrammi: un passo avanti e uno indietro tornano all'istante di partenza, esatto; il passo è |velocità|·1 s;
//  3. stesso luogo e stesso istante → stesse molecole: due ingressi nel mare della prova allo stesso istante del mondo (con
//     secondi e femtosecondi non nulli) danno lo stesso disegno del filo del moto, bit per bit; un altro istante, un altro.
//   node strumenti/nodo.cjs test/test_istante_bagno.mjs
import { tempoDelNucleo } from '../src/tempo/orologio.js';
import { istante, confronta, piuFs, scrivi } from '../src/tempo/istante.js';
import { creaOrologio } from '../src/dinamica/orologio_bagno.js';
import { creaQuando, fonteDelNucleo, fonteDelBagno } from '../src/tempo/quando.js';
import { contesti } from '../prove/bagno_molecolare/contesti.mjs';

let ko = 0; const ok = (c, m) => { console.log(`${c ? 'ok ' : 'NO '} ${m}`); if (!c) ko++; };
const I0 = istante(86400n, 123456789); // (un giorno dopo oggi, più 123 456 789 fs: τ non multiplo del passo di 10 fs)
// come laboratorio.js: lo spazio montato è la fonte; scendendo nel bagno si smonta e il bagno parte dal «quando»
// (I: un salto nello spazio mentre è montato, per esempio andando a una bolla scritta)
function entra(q, mondo, I = null) {
  const fm = fonteDelNucleo(mondo.tempo); q.aggancia(fm); if (I) mondo.tempo.salta(I); q.sgancia(fm); // (lo spazio si smonta)
  const o = creaOrologio(); o.parti(q.istante); const fb = fonteDelBagno(o); q.aggancia(fb); return { o, fb };
}
{ // 1.
  const q = creaQuando(), mondo = { tempo: tempoDelNucleo(0) };
  const { o, fb } = entra(q, mondo, I0); o.pausa = true; o.avanza(0); o.avanza(1000);
  ok(o.secondo === 86400 && o.tau === 123456790, `il bagno parte dall'istante del mondo: (secondo ${o.secondo}, τ ${o.tau} fs)`);
  q.sgancia(fb); ok(confronta(q.istante, I0) === 0, `in pausa, uscendo, il mondo ritrova lo stesso istante esatto (${scrivi(q.istante)})`);
  const b = entra(q, mondo); b.o.velocita = 300; b.o.avanza(0); b.o.avanza(1000); q.sgancia(b.fb);
  ok(confronta(q.istante, piuFs(I0, 300)) === 0, `un secondo vero a 300 fs/s: il mondo riceve l'istante + 300 fs (${scrivi(q.istante)})`);
  const nuovo = { tempo: tempoDelNucleo(0) }; q.aggancia(fonteDelNucleo(nuovo.tempo));
  ok(confronta(nuovo.tempo.istante, piuFs(I0, 300)) === 0, 'lo spazio rimontato riparte da quell\'istante');
}
{ // 2.
  const q = creaQuando({ istante: I0 }), o = creaOrologio(); o.parti(I0); o.velocita = -30; q.aggancia(fonteDelBagno(o));
  q.passo(1); const dopo = q.istante; q.passo(-1);
  ok(confronta(dopo, piuFs(I0, 30)) === 0 && confronta(q.istante, I0) === 0, 'nel bagno un fotogramma avanti è |velocità|·1 s = 30 fs, e indietro si torna esatti');
  const T = tempoDelNucleo(0); T.velocita = 86400; q.aggancia(fonteDelNucleo(T)); q.passo(1);
  ok(confronta(T.istante, istante(86400n * 2n, 123456789)) === 0, 'nello spazio un fotogramma a «un giorno al secondo» è un giorno, esatto');
  q.animazione = false; ok(T.pausa === true && q.animazione === false, "l'animazione è un interruttore (la pausa della fonte)");
}
{ // 3.
  const luogo = contesti().find((x) => x.nome === 'mare');
  async function disegno(nome, I) { // un ingresso nel bagno all'istante I del mondo: l'orologio del bagno, poi il filo del moto
    const q = creaQuando(), mondo = { tempo: tempoDelNucleo(0) }, { o } = entra(q, mondo, I);
    const uscita = []; globalThis.self = { postMessage: (m) => uscita.push(m) };
    await import(`../src/molecole_pdb/bagno_pieno.worker.js?${nome}`); const h = self.onmessage, mio = self, manda = async (data) => { globalThis.self = mio; await h({ data }); };
    await manda({ tipo: 'luogo', luogo }); const L = uscita[0].descr.L, lista = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) lista.push([i, j, k]);
    await manda({ tipo: 'moto', lista, centro: [1.5 * L, 1.5 * L, 1.5 * L], raggio: 30 });
    await manda({ tipo: 'passo', tau: o.tau, secondo: o.secondo }); // (come vista_pieno.js: il passo del filo con l'orologio del bagno)
    const celle = uscita.filter((x) => x.tipo === 'moto').pop().celle; return Float32Array.from(celle.flatMap((c) => Array.from(c.pos)));
  }
  const a = await disegno('a', I0), b = await disegno('b', I0), c = await disegno('c', istante(86401n, 123456789));
  const uguali = (x, y) => x.length === y.length && x.every((v, i) => Object.is(v, y[i]));
  ok(a.length > 0 && uguali(a, b), `stesso luogo e stesso istante: le stesse molecole, bit per bit (${a.length / 3} posizioni)`);
  ok(!uguali(a, c), 'un altro istante (un secondo dopo): altre molecole');
}
console.log(ko ? `\n${ko} prove fallite` : '\ntutte le prove passate'); process.exit(ko ? 1 : 0);
