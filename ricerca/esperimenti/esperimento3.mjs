// Le tre mosse dopo esperimento2, sulle stesse 56 viste / 28 mai viste:
//  1. ricordi a pezzi: lo sguardo compone la forma con i pezzi di tutte le forme ricordate, non con una forma intera;
//  2. più ricordi: quanto migliora lo sguardo con 10, 20, 40, 56 forme ricordate;
//  3. un odore di parti visive: le parti (WordNet «ha parte», anche ereditate) che sono a loro volta cose disegnate.
// Uso: node esperimento3.mjs   (serve la copia di artista-osservatore accanto a stateyour, per il lessico)
import { readFileSync } from 'node:fs';
import * as M from '../../src/forme/moscerino.js';
import { voto3d } from '../../src/forme/sagoma.js';

const dati = JSON.parse(readFileSync(new URL('../../src/forme/dati/parole.json', import.meta.url), 'utf8'));
const LETTURE = JSON.parse(readFileSync(new URL('./letture.json', import.meta.url), 'utf8'));
const LESSICO = JSON.parse(readFileSync(new URL('../../../artismi/artista-osservatore/app/public/lessico/lessico.json', import.meta.url), 'utf8'));
const S = LESSICO.syn, LX = LESSICO.lex;
const tutte = Object.keys(dati.parole).filter((p) => (dati.parole[p].odori || []).length).sort();
const { viste: VISTE, nuove: NUOVE } = M.divisione(tutte);
const media = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const riga = (k, a) => console.log(`${k.padEnd(58)} ${media(a.map((x) => x.bit)).toFixed(0).padStart(5)} bit  IoU ${media(a.map((x) => x.iou)).toFixed(2)}`);

const m = M.nasci('moscerino', null, { giudice: 'solido' });
const V = M.prepara(m, dati, VISTE), N = M.prepara(m, dati, NUOVE);
console.log(`viste ${V.length}, mai viste ${N.length}; lettura del maestro sulle mai viste ${media(NUOVE.map((p) => LETTURE[p].bit)).toFixed(0)} bit\n`);

// ---------- 1 e 2
console.log('1 e 2. lo sguardo: forme intere o pezzi, e quanti ricordi');
for (const quanti of [10, 20, 40, V.length]) {
  const mm = M.nasci('moscerino', null, { giudice: 'solido' });
  const scelti = V.slice(0, quanti); // le viste sono in ordine alfabetico: un sottoinsieme qualsiasi, non scelto
  M.ricorda(mm, scelti, scelti.map((w) => LETTURE[w.parola]));
  const intere = N.map((w) => M.guarda(mm, w)), pezzi = N.map((w) => M.guarda(mm, w, { pezzi: true }));
  riga(`   ${String(quanti).padStart(2)} ricordi, forme intere`, intere); riga(`      (detto: quale ricordo + pensiero + residuo)`, intere.map((g) => ({ bit: g.bitDetto, iou: g.iou })));
  riga(`   ${String(quanti).padStart(2)} ricordi, a pezzi`, pezzi); riga(`      (detto)`, pezzi.map((g) => ({ bit: g.bitDetto, iou: g.iou })));
}
console.log("   (bit: quelli del giudice, indirizzo + residuo, come nelle altre tabelle)\n");

// ---------- 3
const disegnate = new Set(Object.keys(dati.parole));
function partiVisive(parola) {
  const cat = dati.parole[parola].categoria, parti = new Set();
  const sensi = (LX[parola] ?? []).filter((i) => S[i][2] === 'n' && S[i][1] === cat);
  const sali = (i, d) => {
    for (const p of S[i][4]) for (const lem of S[p][0]) if (disegnate.has(lem) && lem !== parola && (dati.parole[lem].categoria === S[p][1])) parti.add(lem);
    if (d < 2) for (const h of S[i][3]) sali(h, d + 1);
  };
  for (const i of sensi) sali(i, 0);
  return [...parti].sort();
}
const conParti = tutte.map((p) => [p, partiVisive(p)]).filter(([, q]) => q.length);
console.log(`3. parti visive: ${conParti.length} parole su ${tutte.length} hanno parti che sono cose disegnate (stessa categoria del senso):`);
for (const [p, q] of conParti) console.log(`   ${p}: ${q.join(', ')}`);
// a che serve: la forma di una parola si comporrebbe con le forme delle sue parti. Quanto costa, per chi ne ha?
const prova = conParti.filter(([p]) => NUOVE.includes(p) || true).map(([p, q]) => {
  const [w] = M.prepara(m, dati, [p]);
  const pezzi = q.flatMap((x) => LETTURE[x]?.pezzi ?? []).slice(0, M.PEZZI);
  return { p, parti: voto3d(pezzi, w.V, M.CUBI, w.n), vuoto: voto3d([], w.V, M.CUBI, w.n), lettura: LETTURE[p].bit };
});
for (const r of prova) console.log(`   ${r.p.padEnd(12)} con le forme delle sue parti ${r.parti.bit.toFixed(0).padStart(5)} bit (IoU ${r.parti.iou.toFixed(2)}), vuoto ${r.vuoto.bit.toFixed(0)}, lettura ${r.lettura.toFixed(0)}`);
