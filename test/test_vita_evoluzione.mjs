// test_vita_evoluzione.mjs — prototipo 12: corpi dal genoma dentro le leggi fisiche.
// Tolleranze fissate nel dossier 12_corpi_evolutivi.md prima della misura. node strumenti/nodo.cjs test/test_vita_evoluzione.mjs [secondi]
import { mondo, passo, carbonio, statistiche, NGEN2, evolvi, prestazione } from '../src/vita/evoluzione.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const SEC = Number(process.argv[2] ?? 60), dt = 2e-3;
const base = (ind, fluido = 'acqua', extra = {}) => mondo({ indirizzo: ind, fluido, lato: 0.05, alto: 0.03, s: 1e-3, cibo0: 60, flussoCibo: 2e-6, qCibo: 5e-6, fondatori: 6, sigma: 0.05, ...extra });
const corri = (W, sec = SEC) => { for (let k = 0, N = Math.round(sec / dt); k < N; k++) passo(W, dt); return W; };

// 1. conservazione del carbonio
const W = base('cosmo 1/prova evoluzione/a'), C0 = carbonio(W); corri(W);
{ const d = Math.abs((carbonio(W) - C0 - W.ingresso) / (C0 + W.ingresso)); prova('carbonio conservato', d <= 1e-9, d.toExponential(1)); }
// 2. determinismo
{ const j = (x) => JSON.stringify(statistiche(x)) + x.org.map((B) => Array.from(B.x).join()).join('|'); const A = corri(base('cosmo 1/prova evoluzione/a')), B = corri(base('cosmo 1/prova evoluzione/b'));
  prova('determinismo', j(A) === j(W) && j(B) !== j(W)); }
// 3. senza muscoli (genoma che spegne il gene 3) e senza crescita, un corpo non si sposta in orizzontale nell'acqua ferma
{
  const gen = new Float64Array(NGEN2); gen[3 * 30 + 29] = -50; // gene 3: bias molto negativo
  const V = corri(base('cosmo 1/prova evoluzione/fermo', 'acqua', { genoma: gen, fondatori: 1, cibo0: 0, flussoCibo: 0 }), 5), B = V.org[0];
  const sp = B ? Math.hypot(B.x[0] - V.org[0].x[0], 0) : 0; prova('senza muscoli nessuna deriva orizzontale', B && Math.hypot(B.v[0], B.v[1]) < 1e-9, `|v_xy| = ${B ? Math.hypot(B.v[0], B.v[1]).toExponential(1) : '—'} m/s`);
}
// 4. esperimento (si riporta): acqua e terra (aria)
for (const [nome, fl] of [['acqua', 'acqua'], ['terra', 'aria']]) for (const k of [0, 1]) {
  const s = statistiche(corri(base(`cosmo 1/prova evoluzione/esp ${nome} ${k}`, fl))), f = (x) => x.toFixed(3);
  console.log(`     ${nome} ${k} (${SEC} s): ${s.organismi} org, ${s.elementi} el, taglia max ${s.tagliaMax}, osso ${f(s.osso)}, bocche ${f(s.bocche)}, muscoli attivi ${f(s.muscoliAttivi)}, v media ${(s.velMedia * 1e3).toFixed(2)} mm/s, v max ${(s.velMax * 1e3).toFixed(2)} mm/s, cibo ${s.cibo}, mangiati ${s.mangiati}`);
}

// 5–7. due scale (aggiunte col metodo a due scale; tolleranze fissate prima): determinismo di due generazioni; la densità del
//      cibo bilancia l'apporto entro 10⁻⁹; senza muscoli la velocità nella finestra è nulla (< 10⁻⁹ m/s)
{
  const o = { indirizzo: 'cosmo 1/prova evoluzione/due scale', fluido: 'acqua', lato: 0.05, alto: 0.03, s: 1e-3, flussoArea: 1e-6, areaHabitat: 1, qCibo: 5e-6, sigma: 0.1 };
  const a = evolvi(o, { generazioni: 2, popolazione0: 6, finestra: 2 }), b = evolvi(o, { generazioni: 2, popolazione0: 6, finestra: 2 });
  prova('due scale: deterministica', JSON.stringify(a) === JSON.stringify(b));
  prova('due scale: il consumo bilancia l\'apporto', a.every((x) => x.bilancio <= 1e-9), a.map((x) => x.bilancio.toExponential(1)).join(', '));
  const gen = new Float64Array(NGEN2); gen[3 * 30 + 29] = -50; gen[6 * 30 + 29] = -50; const p = prestazione(o, gen, { finestra: 2 });
  prova('due scale: senza muscoli velocità nulla', p.v < 1e-9, `${p.v.toExponential(1)} m/s`);
}

// 8. (aggiunta dopo il moto perpetuo trovato: un corpo a 41 mm/s con lavoro zero) un corpo sviluppato con molti elementi e
//    muscoli spenti, sul suolo in aria, non si muove in orizzontale nella finestra: v < 10⁻⁶ m/s
{
  const gen = new Float64Array(NGEN2); gen[3 * 30 + 29] = -50; gen[6 * 30 + 29] = 50; gen[0 * 30 + 29] = 50; gen[2 * 30 + 29] = 0; gen[1 * 30 + 29] = 0;
  const p = prestazione({ indirizzo: 'cosmo 1/prova evoluzione/passivo', fluido: 'aria', lato: 0.05, alto: 0.03, s: 1e-3 }, gen, { finestra: 5 });
  prova('corpo passivo: nessun moto perpetuo', p && p.n > 4 && p.v < 1e-6, p ? `${p.n} elementi, v = ${p.v.toExponential(1)} m/s` : 'non vitale');
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
