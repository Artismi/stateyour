// test_vita_controlli.mjs — controlli nulli e semi multipli (src/vita/controlli.js; dossier 12, «Controlli nulli»).
// Soglie fissate prima:
//   1. t di Welch su un caso calcolato a mano: scarto ≤ 1e-12.
//   2. o.selezione = true dà la stessa storia di o.selezione assente: identica bit per bit (l'opzione è neutra).
//   3. con o.selezione = false la storia cambia (l'opzione agisce) e la prole attesa resta finita.
//   4. confronta() gira su 2 semi in fila e produce un verdetto o null per ogni metrica (nessun NaN nascosto).
// node strumenti/nodo.cjs test/test_vita_controlli.mjs
import { evolvi } from '../src/vita/evoluzione.js';
import { welch, confronta, tabella } from '../src/vita/controlli.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };

// 1. Welch a mano: a = [1,2,3], b = [4,6,8]; medie 2 e 6, varianze 1 e 4; se = √(1/3 + 4/3) = √(5/3); t = −4/√(5/3)
{ const w = welch([1, 2, 3], [4, 6, 8]), t = -4 / Math.sqrt(5 / 3), gl = (5 / 3) ** 2 / ((1 / 3) ** 2 / 2 + (4 / 3) ** 2 / 2);
  prova('t di Welch e gradi di libertà come a mano', Math.abs(w.t - t) <= 1e-12 && Math.abs(w.gl - gl) <= 1e-12, `t ${w.t.toFixed(6)}, gl ${w.gl.toFixed(6)}`); }

const o = { indirizzo: 'cosmo 1/prova evoluzione/controlli', fluido: 'acqua', lato: 0.05, alto: 0.03, s: 1e-3, flussoArea: 1e-6, areaHabitat: 1, qCibo: 5e-6, sigma: 0.1 };
const opz = { generazioni: 2, popolazione0: 8, finestra: 1 };

// 2. neutralità dell'opzione
{ const a = JSON.stringify(evolvi(o, opz)), b = JSON.stringify(evolvi({ ...o, selezione: true }, opz));
  prova('selezione: true identica al comportamento di prima', a === b); }

// 3. senza selezione la storia cambia rispetto alla selezione (l'opzione agisce) e la prole attesa resta finita
{ const s = evolvi({ ...o, selezione: false }, opz), t = evolvi(o, opz);
  prova('senza selezione: storia diversa da quella con selezione, lam finiti', JSON.stringify(s) !== JSON.stringify(t) && s.every((st) => Number.isFinite(st.lam)), s.map((st) => st.lam.toExponential(3)).join(', ')); }

// 4. confronto su 2 semi in fila
{ const r = await confronta(o, opz, { semi: 2 });
  const ok = Object.values(r.metriche).every((x) => x.verdetto === null || x.verdetto === 'selezione' || x.verdetto === 'non distinguibile');
  prova('confronta: 2 semi × 2 bracci, verdetto per ogni metrica', ok && r.storie.selezione.length === 2 && r.storie.deriva.length === 2);
  console.log(tabella(r)); }

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passate');
process.exit(falliti ? 1 : 0);
