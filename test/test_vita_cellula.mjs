// test_vita_cellula.mjs — dalla chimica alla cellula (cellula.js): rami, doppio strato, CMC, RAF in vescicola, genoma dalla RAF.
// Tolleranze fissate nel dossier 10_forme_evolutive.md prima della misura. node strumenti/nodo.cjs test/test_vita_cellula.mjs
import { protocellula, genomaDallaRAF } from '../src/vita/cellula.js';
import { polimeroBinario, maxRAF } from '../src/vita/raf.js';
import { mondo, passo, carbonio, NIN, G } from '../src/vita/forme.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };

// 8. genoma da una RAF scritta a mano: A + B → C catalizzata da C; C → D catalizzata da D; D + A → E catalizzata da C
{
  const raf = { cibo: ['A', 'B'], reazioni: [{ reagenti: ['A', 'B'], prodotti: ['C'], catalizzatori: ['C'] }, { reagenti: ['C'], prodotti: ['D'], catalizzatori: ['D'] }, { reagenti: ['D', 'A'], prodotti: ['E'], catalizzatori: ['C'] }] };
  const { genoma, geni } = genomaDallaRAF(raf), w = (i, j) => genoma[geni.indexOf(i) * NIN + geni.indexOf(j)];
  // geni: C (2 reazioni), D (1). C←C: +1 (produce C); D←C: −1 (consuma D nella terza); C←D: −1 (consuma C); D←D: +1; cibo → C
  prova('genoma dalla RAF: segni della catalisi', geni.join() === 'C,D' && w('C', 'C') === 1 && w('D', 'C') === -1 && w('C', 'D') === -1 && w('D', 'D') === 1 && genoma[geni.indexOf('C') * NIN + G + 2] === 1 && genoma[geni.indexOf('D') * NIN + G + 2] === 0);
}
// RAF del polimero binario (P1) come chimica di prova
const rete = polimeroBinario(6, 2, 2 / (2 * 120), 'cosmo 1/prova cellula'), m = maxRAF(rete), raf = { cibo: rete.cibo, reazioni: m.reazioni.map((i) => rete.reazioni[i]) };
const { geni } = genomaDallaRAF(raf), membri = Object.fromEntries(geni.map((x) => [x, 1e-6]));
const luogo = { indirizzo: 'cosmo 1/prova cellula/pozza', T: 298.15, pH: 7, sale: 0, smiles: 'CCCCCCCCCC(=O)O', cAnf: 0.2, R: 1e-6, membri }, ramo = { 'cosmo 1/prova cellula/pozza/vita/abiogenesi': 1 };
// 7. le condizioni
{
  const no = protocellula(luogo, raf), basico = protocellula({ ...luogo, pH: 10 }, raf, ramo), diluito = protocellula({ ...luogo, cAnf: 1e-4 }, raf, ramo), si = protocellula(luogo, raf, ramo);
  prova('protocellula: serve ramo, doppio strato, CMC, RAF', !no.esiste && !basico.esiste && !diluito.esiste && si.esiste && si.genoma.some((x) => x !== 0),
    `RAF di ${raf.reazioni.length} reazioni, geni ${si.geni?.length}; a pH 10: «${basico.perche}»; diluito: «${diluito.perche}»`);
  prova('protocellula deterministica', JSON.stringify(Array.from(protocellula(luogo, raf, ramo).genoma)) === JSON.stringify(Array.from(si.genoma)));
  // 9. il mondo parte da quella cellula: genomi dei fondatori = genoma della RAF, raggio = R, carbonio conservato
  const W = mondo({ indirizzo: 'cosmo 1/prova cellula/pozza/acqua', cellula: si, L: 2e-3, n: 10, C0: 1e-3, FC: 2e-12, T: 298.15, fondatori: 8, sigma: 0.1 });
  const ok = W.a === 1e-6 && W.organismi.every((O) => O.genoma.every((x, i) => x === si.genoma[i])), C0 = carbonio(W);
  for (let i = 0; i < 2000; i++) passo(W, 5);
  const d = Math.abs((carbonio(W) - C0 - W.ingresso) / (C0 + W.ingresso));
  prova('il mondo parte dalla protocellula', ok && d <= 1e-9, `conservazione ${d.toExponential(1)}; dopo ${(2000 * 5 / 3600).toFixed(1)} h: ${W.organismi.length} organismi`);
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
