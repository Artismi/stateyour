// test_vita_fauna.mjs — dossier 17, passi 3–5: fauna, genoma emergente, individuo identico in spazio, tempo e rami.
// Poche prove, sulle proprietà che contano; tolleranze fissate prima.
import { comunita, popolazione, individuo, dove, scartoGenoma, termica, ramoAnimali, massaMinimaEndotermo, VARIAZIONE } from '../src/vita/fauna.js';
let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const africa = { indirizzo: 'cosmo 1/prova/africa', areaTerra: 3.0e7, T: 303.15, Tfreddo: 288.15, npp: 500, etaGruppo: 66, g: 9.81, radice: { lato: 100 } }, aperto = { 'cosmo 1/prova/africa/vita/animali': 1 };

// 1. ramo con peso ignoto; aperto, le specie vengono dal genoma e la selezione le tiene dentro i limiti fisici del luogo
{
  const sp = comunita(africa, aperto), Mmin = massaMinimaEndotermo(288.15), fuori = sp.filter((s) => s.massa < Mmin || s.massa > 1e5).length;
  const m = sp.map((s) => s.massa).sort((a, b) => a - b);
  prova('ramo e selezione', comunita(africa).length === 0 && ramoAnimali(africa).peso === null && sp.length > 0 && fuori === 0 && sp.every((s) => s.genoma), `${sp.length} specie, masse ${m[0].toPrecision(2)}–${m[m.length - 1].toPrecision(2)} kg (mediana ${m[m.length >> 1].toPrecision(2)})`);
}
// 2. zoom conservativo: padre = somma esatta dei figli, per specie, su tre livelli
{
  let ok = true;
  for (const via of [[], [2], [2, 1]]) { const P = popolazione(africa, via, aperto), F = [0, 1, 2, 3].map((q) => popolazione(africa, [...via, q], aperto));
    P.conteggi.forEach((n, j) => { if (F.reduce((s, f) => s + f.conteggi[j], 0) !== n) ok = false; }); }
  prova('zoom conservativo', ok);
}
// 3. LO STESSO INDIVIDUO A OGNI ZOOM: preso nella bolla [2] e ritrovato due livelli più giù sul suo percorso, ha lo stesso
//    numero, genoma, posizione e sesso (bit per bit)
{
  const P = popolazione(africa, [2], aperto), j = P.conteggi.findIndex((n) => n > 3), a = individuo(africa, [2], j, 3, { rami: aperto });
  const v = a.via.slice(0, 3), Q = popolazione(africa, v, aperto), b = individuo(africa, v, j, a.K - Q.inizio[j], { rami: aperto });
  prova('stesso individuo a ogni zoom', JSON.stringify(a) === JSON.stringify(b), `K = ${a.K}, ritrovato in ${JSON.stringify(v)}; ${a.massa.toPrecision(3)} kg, ${a.sesso}`);
}
// 4. NEL TEMPO: il genoma di un posto è stazionario (varianza ≈ scarto², generazioni lontane, 200 campioni: ±30% = 3 errori
//    standard) e cambia poco da una generazione alla successiva (varianza della differenza ≈ 2·scarto²·(1 − e^−θ), ±30%)
{
  const id = 'cosmo 1/prova/posto', s2 = VARIAZIONE.scarto ** 2, th = VARIAZIONE.richiamo; let v = 0, d = 0;
  for (let i = 0; i < 200; i++) { v += scartoGenoma(id, i * 5000, 1)[0] ** 2; d += (scartoGenoma(id, i + 1, 1)[0] - scartoGenoma(id, i, 1)[0]) ** 2; }
  v /= 200; d /= 200; const dAtt = 2 * s2 * (1 - Math.exp(-th));
  prova('genoma nel tempo: stazionario e continuo', Math.abs(v / s2 - 1) <= 0.3 && Math.abs(d / dAtt - 1) <= 0.3, `varianza ${v.toFixed(4)} contro ${s2}; salto fra generazioni ${d.toExponential(2)} contro ${dAtt.toExponential(2)}`);
}
// 5. NEGLI UNIVERSI ALTERNATIVI: un ramo sulla posizione dell'individuo A cambia la posizione di A e nient'altro (né il suo
//    genoma, né un altro individuo)
{
  const P = popolazione(africa, [2], aperto), j = P.conteggi.findIndex((n) => n > 3), A = individuo(africa, [2], j, 0, { rami: aperto }), B = individuo(africa, [2], j, 1, { rami: aperto });
  const rami = { ...aperto, [`${A.posto}/vita/fauna/x`]: 1 }, A2 = individuo(africa, [2], j, 0, { rami }), B2 = individuo(africa, [2], j, 1, { rami });
  prova('un ramo cambia una cosa sola', A2.posizione[0] !== A.posizione[0] && A2.posizione[1] === A.posizione[1] && JSON.stringify(A2.genoma) === JSON.stringify(A.genoma) && JSON.stringify(B2) === JSON.stringify(B));
}
// 6. emergenti: massa minima termica fra 1 e 3 g a 15 °C; termica: grande al caldo disperde, piccolo al fresco isola
{
  const m = massaMinimaEndotermo(288.15) * 1000, g35 = termica(4000, 308.15), p15 = termica(0.02, 288.15);
  prova('massa minima e termica', m >= 1 && m <= 3 && g35.eccesso > 1 && p15.eccesso < 1, `massa minima ${m.toFixed(2)} g; eccesso 4 t a 35 °C ${g35.eccesso.toFixed(2)}, 20 g a 15 °C ${p15.eccesso.toFixed(3)}`);
}
console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
