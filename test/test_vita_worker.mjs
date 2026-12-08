// test_vita_worker.mjs — evolvi() con le prestazioni calcolate in un pool di worker (seguito 4 della CONSEGNA; dossier 12,
// «Worker paralleli»). Soglia fissata prima: scarto 0, cioè storia, prestazioni e argomenti delle callback IDENTICI BIT PER BIT
// fra serie e parallelo (Object.is su ogni numero). Si misura e si riporta il tempo per generazione nei due modi.
// node strumenti/nodo.cjs test/test_vita_worker.mjs [generazioni] [popolazione0] [finestra]
import os from 'node:os';
import { evolvi } from '../src/vita/evoluzione.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const G = Number(process.argv[2] ?? 2), P0 = Number(process.argv[3] ?? 20), FIN = Number(process.argv[4] ?? 10);

// confronto profondo, bit per bit: Object.is sui numeri (distingue −0 e +0, NaN uguale a sé), stessi tipi e stesse chiavi
function uguali(a, b, via = '') {
  if (typeof a === 'number' || typeof b === 'number') return Object.is(a, b) ? null : `${via}: ${a} ≠ ${b}`;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return a === b ? null : `${via}: ${a} ≠ ${b}`;
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return `${via}: tipi diversi`;
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length || ka.some((k, i) => k !== kb[i])) return `${via}: chiavi diverse`;
  for (const k of ka) { const d = uguali(a[k], b[k], `${via}.${k}`); if (d) return d; }
  return null;
}

const o = { indirizzo: 'cosmo 1/prova evoluzione/worker', fluido: 'acqua', lato: 0.05, alto: 0.03, s: 1e-3, flussoArea: 1e-6, areaHabitat: 1, qCibo: 5e-6, sigma: 0.1 };
const registra = () => { const r = []; return { r, o: { ...o, alPrestazione: (g, p) => r.push(['p', g, p]), alNonVitale: (g, x) => r.push(['nv', g, x]), alBilancio: (x) => r.push(['b', x]) } }; };

const S = registra(); let t = performance.now();
const serie = evolvi(S.o, { generazioni: G, popolazione0: P0, finestra: FIN }); const tS = (performance.now() - t) / 1e3;
const quanti = Math.max(1, os.availableParallelism() - 1);
const Pa = registra(); t = performance.now();
const parallelo = await evolvi(Pa.o, { generazioni: G, popolazione0: P0, finestra: FIN, worker: true }); const tP = (performance.now() - t) / 1e3;

const ng = serie.length;
prova('serie e parallelo: storia identica bit per bit', !uguali(serie, parallelo), uguali(serie, parallelo) ?? `${ng} generazioni`);
prova('serie e parallelo: callback identiche bit per bit e nello stesso ordine', !uguali(S.r, Pa.r), uguali(S.r, Pa.r) ?? `${S.r.length} chiamate (${S.r.filter((x) => x[0] === 'p').length} prestazioni, ${S.r.filter((x) => x[0] === 'nv').length} non vitali)`);
console.log(`     tempo per generazione (popolazione ${serie.map((s) => s.popolazione).join('/')}, finestra ${FIN} s): serie ${(tS / ng).toFixed(1)} s, ${quanti} worker ${(tP / ng).toFixed(1)} s, accelerazione ×${(tS / tP).toFixed(2)}`);
{ let errore = null; try { await evolvi({ ...o, dopoSviluppo: () => {} }, { generazioni: 1, popolazione0: 1, finestra: 1, worker: 1 }); } catch (e) { errore = e; } prova('dopoSviluppo con i worker è un errore dichiarato', !!errore); }

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passate');
process.exit(falliti ? 1 : 0);
