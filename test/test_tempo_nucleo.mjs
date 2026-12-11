// test_tempo_nucleo.mjs — L'AGGANCIO 1 DEL COMPITO 1: N.tempo di nucleo.js è ora l'orologio del mondo (tempoDelNucleo).
// Soglia fissata prima: IDENTITÀ di bit. Per chi non usa l'istante, t deve essere lo stesso double del vecchio
// `tempo.t += (dtVero·velocita)/ritmo` a ogni fotogramma (stessi fotogrammi), compresi salti scritti in t, pause, velocità
// negative e grandi. In più: l'istante è esatto (somma intera dei passi) e segue i salti.
import { tempoDelNucleo } from '../src/tempo/orologio.js';
import { daSecondi, inSecondi, piuSecondi, confronta, istante, differenzaFs } from '../src/tempo/istante.js';
let fall = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'NO   ') + m); if (!c) fall++; };
let seme = 12345; const u = () => ((seme = (Math.imul(seme, 1103515245) + 12345) >>> 0) / 4294967296);
for (const t0 of [0, 1.5, -3.2e9, 4.35e17, -4.35e17]) {
  const vecchio = { t: t0, velocita: 1, pausa: false, ritmo: 1 }, nuovo = tempoDelNucleo(t0); let I = daSecondi(t0), uguali = true, nPassi = 0;
  for (let f = 0; f < 20000; f++) {
    const r = u();
    if (r < 0.01) { const v = [1, 86400, 3.156e7, -60, 1e15, 1e-12][Math.floor(u() * 6)]; vecchio.velocita = nuovo.velocita = v; }
    else if (r < 0.015) { vecchio.pausa = nuovo.pausa = !vecchio.pausa; }
    else if (r < 0.017) { const x = t0 + (u() - 0.5) * 1e6; vecchio.t = nuovo.t = x; I = daSecondi(x); }
    else if (r < 0.03) { vecchio.ritmo = nuovo.ritmo = 0.3 + 0.7 * u(); }
    const dtVero = Math.min(0.1, u() * 0.05);
    if (!vecchio.pausa) vecchio.t += (dtVero * vecchio.velocita) / (vecchio.ritmo > 0 ? vecchio.ritmo : 1);
    if (!nuovo.pausa) { const dt = (dtVero * nuovo.velocita) / (nuovo.ritmo > 0 ? nuovo.ritmo : 1); nuovo.scorri(dt); if (dt !== 0) { I = piuSecondi(I, dt); nPassi++; } }
    vecchio.ritmo = 1; nuovo.ritmo = 1;
    if (!Object.is(vecchio.t, nuovo.t)) uguali = false;
  }
  ok(uguali, `t0 = ${t0}: t identico bit per bit al vecchio N.tempo in 20000 fotogrammi`);
  ok(confronta(I, nuovo.istante) === 0, `t0 = ${t0}: istante = somma esatta dei ${nPassi} passi (${nuovo.istante.s}:${nuovo.istante.fs})`);
}
{ // a 10¹⁷ s il double non si muove, l'istante sì
  const o = tempoDelNucleo(1e17); for (let i = 0; i < 1000; i++) o.scorri(1e-3);
  ok(o.t === 1e17 && differenzaFs(daSecondi(1e17), o.istante) === 1000000000000000n, 'a 1e17 s: 1000 passi da 1 ms lasciano t fermo (double) e fanno avanzare l\'istante di 1 s esatto');
}
{ // salti e avvisi
  const o = tempoDelNucleo(0), visti = []; o.ascolta((I, r, m) => visti.push(m));
  o.t = 10; o.scorri(0.5); o.salta(istante(100n, 250)); o.nelRamo({ impatto: 'no' }); o.scorri(0);
  ok(visti.join(',') === 'salto,passo,salto,ramo', 'avvisi: scrivere t è un salto, scorri un passo (0 non avvisa), salta, ramo: ' + visti.join(','));
  ok(o.t === inSecondi(istante(100n, 250)) && o.istante.s === 100n && o.istante.fs === 250, 'salta(I) porta anche t');
  ok(JSON.stringify(Object.keys({ ...o }).filter((k) => ['t', 'velocita', 'pausa', 'ritmo'].includes(k)).sort()) === '["pausa","ritmo","t","velocita"]', 'i campi di prima ci sono ancora (t, velocita, pausa, ritmo)');
}
console.log(fall ? `\n${fall} prove fallite` : '\ntutte le prove passate'); process.exit(fall ? 1 : 0);
