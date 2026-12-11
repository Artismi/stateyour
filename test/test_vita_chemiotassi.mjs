// test_vita_chemiotassi.mjs — chemiotassi (o.chemiotassi; dossier 12, «Chemiotassi»). Soglie fissate prima:
//  1. spenta: genomi di NGEN2 e nessuna grandezza nuova nella storia (l'identità bit per bit di prestazioni ed evolvi col
//     codice di prima è stata controllata a parte, JSON uguale byte per byte)
//  2. accesa: genomi di NG·(NI+1); il consumo (ricerca a caso + incontro diretto + cadute + decadimento) bilancia l'apporto
//     entro 10⁻⁹, come senza; la deriva misurata è un numero finito
// node strumenti/nodo.cjs test/test_vita_chemiotassi.mjs
import { evolvi, NG, NI, NGEN2 } from '../src/vita/evoluzione.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const base = { indirizzo: 'cosmo 1/prova evoluzione/chemiotassi', fluido: 'acqua', lato: 0.05, alto: 0.03, s: 1e-3, flussoArea: 1e-6, areaHabitat: 1, qCibo: 5e-6, sigma: 0.1 };
for (const on of [false, true]) {
  const lung = []; const o = { ...base, chemiotassi: on, alPrestazione: (g) => lung.push(g.length) };
  const st = await evolvi(o, { generazioni: 2, popolazione0: 8, finestra: 2, worker: true });
  const L = on ? NG * (NI + 1) : NGEN2;
  prova(`${on ? 'accesa' : 'spenta'}: genomi di ${L}`, lung.length > 0 && lung.every((x) => x === L));
  if (!on) prova('spenta: nessuna grandezza nuova', st.every((s) => !('vChemio' in s)));
  else {
    prova('accesa: il consumo bilancia l\'apporto', st.every((s) => s.bilancio <= 1e-9), st.map((s) => s.bilancio.toExponential(1)).join(', '));
    prova('accesa: deriva finita', st.every((s) => Number.isFinite(s.vChemio)), st.map((s) => `${(s.vChemio * 1e3).toFixed(3)} mm/s`).join(', '));
  }
}
console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
