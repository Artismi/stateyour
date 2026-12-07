// test_vita_fauna.mjs — dossier 17, passo 3: fauna indirizzabile. Poche prove, sulle proprietà che contano.
import { comunita, popolazione, individuo, termica, ramoAnimali } from '../src/vita/fauna.js';
let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const africa = { indirizzo: 'cosmo 1/prova/africa', areaTerra: 3.0e7, T: 303.15, g: 9.81, radice: { lato: 100 } }, aperto = { 'cosmo 1/prova/africa/vita/animali': 1 };

// 1. ramo: senza aprirlo non ci sono animali (peso ignoto); aperto, la specie più grande degli erbivori è l'elefante in potenza
{
  const chiuso = comunita(africa), sp = comunita(africa, aperto), e = sp.find((s) => s.dieta === 'erbivoro');
  prova('ramo chiuso → nessun animale; aperto → erbivoro massimo colonnare senza fase aerea', chiuso.length === 0 && ramoAnimali(africa).peso === null && e.massa > 1e3 && e.massa < 1e4 && e.forma.arti === 'colonnari' && !e.forma.faseAerea,
    `${sp.length} specie; erbivoro massimo ${e.massa.toFixed(0)} kg, densità ${e.densita.toFixed(3)}/km², vita ${e.vita.toFixed(0)} anni`);
}
// 2. conservazione sullo zoom: per ogni specie, la bolla = somma esatta delle sue quattro sottobolle, su tre livelli
{
  let ok = true, tot = 0;
  for (const via of [[], [2], [2, 1]]) { const P = popolazione(africa, via, aperto), F = [0, 1, 2, 3].map((q) => popolazione(africa, [...via, q], aperto));
    P.conteggi.forEach((n, j) => { if (F.reduce((s, f) => s + f.conteggi[j], 0) !== n) ok = false; }); tot = P.conteggi.reduce((a, b) => a + b, 0); }
  prova('zoom conservativo: padre = somma dei figli (per specie, 3 livelli)', ok, `${tot} individui nella bolla di 25 km di lato`);
}
// 3. individuo: deterministico; a t poco dopo è lo stesso, più vecchio e non più leggero; dopo una vita intera è un altro
{
  const via = [2, 1], P = popolazione(africa, via, aperto), j = P.conteggi.findIndex((n) => n > 0);
  const a = individuo(africa, via, j, 0, { rami: aperto }), b = individuo(africa, via, j, 0, { rami: aperto }), c = individuo(africa, via, j, 0, { rami: aperto, t: 0.01 * P.specie[j].vita }), d = individuo(africa, via, j, 0, { rami: aperto, t: P.specie[j].vita });
  const stesso = JSON.stringify(a) === JSON.stringify(b), cresce = c.id === a.id ? c.eta > a.eta && c.massa >= a.massa : c.generazione === a.generazione + 1;
  prova('individuo indirizzabile nel tempo', stesso && cresce && d.id !== a.id && a.massa <= P.specie[j].massa, `${a.id.split('/').slice(-3).join('/')}: ${a.massa.toPrecision(3)} kg, ${a.eta.toFixed(1)} anni, ${a.sesso}`);
}
// 4. termica: l'eccesso cresce con la massa (M^¾ contro M^⅔) e con il caldo; un grande al caldo deve disperdere di più (orecchie,
//    pelle nuda, acqua), un piccolo al fresco deve isolarsi
{
  const g35 = termica(4000, 308.15), g15 = termica(4000, 288.15), p15 = termica(0.02, 288.15);
  prova('termica: elefante al caldo disperde, topo al fresco isola', g35.eccesso > 1 && g15.eccesso < g35.eccesso && p15.eccesso < 1 && termica(4000, 303.15).eccesso > termica(40, 303.15).eccesso, `eccesso 4 t a 35 °C ${g35.eccesso.toFixed(2)}, a 15 °C ${g15.eccesso.toFixed(2)}; 20 g a 15 °C ${p15.eccesso.toFixed(3)}`);
}
console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
