// test_tempo_bagno.mjs — il tempo fine del bagno (PROGETTO_DINAMICA.md, regime C): il filo del moto (bagno_pieno.worker.js)
// riceve τ (fs) e disegna lo stato a τ. Nel mare della prova, 27 celle e la dinamica nella cella di mezzo. Si lancia con
//   node strumenti/nodo.cjs test/test_tempo_bagno.mjs   (~1 min)
//  1. andare avanti fino a τ₁ e tornare indietro a τ₀ ridà le stesse posizioni disegnate di quando si era passati da τ₀,
//     bit per bit (la parte reversibile della finestra);
//  2. due fili che arrivano allo stesso τ per strade diverse (uno dritto, uno passando oltre e tornando) disegnano lo stesso;
//  3. in pausa (τ fermo) il disegno delle molecole in dinamica non cambia;
//  4. un salto di τ più lungo di una finestra disegna le molecole in dinamica nella loro casa (troppo veloce per l'occhio).
import { contesti } from '../prove/bagno_molecolare/contesti.mjs';
import { IMPOSTAZIONI_MW } from '../src/dinamica/bagno_mw.js';

let ko = 0; const ok = (c, m) => { console.log(`${c ? 'ok ' : 'NO '} ${m}`); if (!c) ko++; };
const luogo = contesti().find((x) => x.nome === 'mare');
async function filo(nome) {
  const uscita = []; globalThis.self = { postMessage: (m) => uscita.push(m) };
  await import(`../src/molecole_pdb/bagno_pieno.worker.js?${nome}`); const h = self.onmessage, mio = self;
  const manda = async (data) => { globalThis.self = mio; await h({ data }); };
  await manda({ tipo: 'luogo', luogo }); const L = uscita[0].descr.L, lista = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) lista.push([i, j, k]);
  await manda({ tipo: 'moto', lista, centro: [1.5 * L, 1.5 * L, 1.5 * L], raggio: 30 });
  return { a: async (tau) => { await manda({ tipo: 'passo', tau }); const m = uscita.filter((x) => x.tipo === 'moto').pop(); return m.celle.find((c) => c.ch === '1,1,1').pos; } };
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
if (ko) { console.log(`${ko} prove non passano`); process.exit(1); } else console.log('tutte le prove passano');
