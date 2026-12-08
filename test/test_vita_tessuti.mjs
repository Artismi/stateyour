// test_vita_tessuti.mjs — prototipo 13: il corpo fatto di cellule (zoom dentro un elemento di tessuto).
// Tolleranze fissate nel dossier 13_tessuti_cellule.md prima della misura. node strumenti/nodo.cjs test/test_vita_tessuti.mjs
import { composizione, rigiditaDa, conteggi, radice, figli, cellule, totale, celluleIn, TIPI, tensore, rigiditaLungo, posizioni } from '../src/vita/tessuti.js';
import { LEGGI } from '../src/vita/corpi.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };

// 1. la rigidità dell'elemento dalla composizione (Lichtenecker) è la stessa legge usata dalla fisica: E_molle^(1−b)·E_osso^b
{ let peggio = 0; for (const b of [0, 0.1, 0.5, 0.9, 1]) for (const a of [0, 0.5, 1]) for (const bo of [false, true]) {
    const E = rigiditaDa(composizione({ b, attivazione: a, bocca: bo, accoppiamento: 0.5 })), att = LEGGI.Emolle * Math.pow(LEGGI.Eosso / LEGGI.Emolle, b); peggio = Math.max(peggio, Math.abs(E / att - 1)); }
  prova('rigidità dalle cellule = rigidità della fisica', peggio <= 1e-12, peggio.toExponential(1)); }
// 2. conteggi interi che sommano a N
{ const f = composizione({ b: 0.3, attivazione: 0.7, bocca: true, accoppiamento: 0.4 }), N = celluleIn(1e-3), c = conteggi(N, f), som = TIPI.reduce((s, t) => s + c[t], 0), dev = Math.max(...TIPI.map((t) => Math.abs(c[t] - N * f[t])));
  prova('conteggi per tipo: somma esatta, scarto < 1', som === N && dev < 1, `N = ${N} cellule in un elemento di 1 mm; ${TIPI.map((t) => `${t} ${c[t]}`).join(', ')}`); }
// 3–4. zoom: tre livelli, conservazione esatta per tipo; cellule di una foglia con media genica = padre e dentro il cubo
const el = { s: 1e-3, centro: [0, 0, 1e-3], stato: Float64Array.from({ length: 12 }, (_, i) => Math.sin(i)), b: 0.3, attivazione: 0.7, bocca: true, accoppiamento: 0.4 };
const R = radice('cosmo 1/prova tessuti/organismo 0/elemento 3', el);
{
  let ok = true, nodi = [R];
  for (let l = 0; l < 3; l++) { const nuovi = []; for (const n of nodi) { const F = figli(n); for (const t of TIPI) if (F.reduce((s, x) => s + x.conteggi[t], 0) !== n.conteggi[t]) ok = false; nuovi.push(...F); } nodi = nuovi; }
  prova('zoom: i figli sommano esattamente al padre (3 livelli, per tipo)', ok, `${nodi.length} nodi al livello 3, ${totale(nodi[0])} cellule nel primo`);
  // una foglia piccola: scendo finché ≤ 2000 cellule
  let f = R; while (totale(f) > 2000) f = figli(f)[0];
  const C = cellule(f); let dm = 0; for (let r = 0; r < 12; r++) dm = Math.max(dm, Math.abs(C.reduce((s, c) => s + c.stato[r], 0) / C.length - f.stato[r]));
  const dentro = C.every((c) => c.p.every((x, d) => Math.abs(x - f.centro[d]) <= f.lato / 2));
  prova('foglia: media genica = padre, cellule dentro il suo cubo', dm <= 1e-12 && dentro && C.length === totale(f), `${C.length} cellule al livello ${f.livello}, scarto ${dm.toExponential(1)}`);
}
// 5. determinismo
prova('determinismo', JSON.stringify(figli(R).map((x) => x.conteggi)) === JSON.stringify(figli(radice('cosmo 1/prova tessuti/organismo 0/elemento 3', el)).map((x) => x.conteggi)));

// SEGUITO 1 (tolleranze fissate prima): 6. media pesata di Q (muscolo) e Qo (osso) dei figli = padre su 3 livelli, ≤ 10⁻¹²;
// 7. foglia: media dei tensori delle cellule = tensore del nodo ≤ 10⁻¹², distanza minima ≥ esclusione, dentro il cubo;
// 8. cellule identiche bit per bit con lo stesso indirizzo; 9. Q = I/3 → anisotropia nulla ≤ 10⁻¹⁵, fibra lungo x → E_x < E_y (muscolo passivo più rigido di traverso, Takaza 2012);
// 10. campo d'osso: media di b sui figli = padre ≤ 10⁻¹⁵ (senza tagli) e più osso dalla parte del gradiente.
{
  const el2 = { ...el, fibra: tensore([[[1, 0.2, 0], 1], [[0.9, -0.1, 0.1], 1]]), carico: tensore([[[0, 0, 1], 2], [[0.1, 0, 1], 1]]), gradB: [100, 0, 0] }; // ∂b/∂x = 100 /m: 0,1 sul millimetro
  const R2 = radice('cosmo 1/prova tessuti ordinati/elemento 0', el2);
  let peggio = 0, nodi = [R2];
  for (let l = 0; l < 3; l++) { const nuovi = []; for (const n of nodi) { const F = figli(n);
      for (const [t, K] of [['muscolo', 'Q'], ['osso', 'Qo']]) { const W = F.reduce((s, x) => s + x.conteggi[t], 0); if (!W) continue; for (let r = 0; r < 9; r++) peggio = Math.max(peggio, Math.abs(F.reduce((s, x) => s + x.conteggi[t] * x[K][r], 0) / W - n[K][r])); }
      nuovi.push(...F); } nodi = nuovi; }
  prova('orientamento: i figli hanno in media il tensore del padre (3 livelli)', peggio <= 1e-12, peggio.toExponential(1));
  let f = R2; while (totale(f) > 2000) f = figli(f)[0];
  const C = cellule(f), mus = C.filter((c) => c.tipo === 'muscolo'); let dq = 0; for (let r = 0; r < 9; r++) dq = Math.max(dq, Math.abs(mus.reduce((s, c) => s + c.q[r], 0) / mus.length - f.Q[r]));
  const n = C.length, d = Math.cbrt((6 * 0.25 * f.lato ** 3) / (Math.PI * n)); let dmin = Infinity;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) dmin = Math.min(dmin, Math.hypot(C[i].p[0] - C[j].p[0], C[i].p[1] - C[j].p[1], C[i].p[2] - C[j].p[2]));
  const dentro = C.every((c) => c.p.every((x, k) => Math.abs(x - f.centro[k]) <= f.lato / 2));
  prova('foglia ordinata: tensore medio = nodo, esclusione rispettata', dq <= 1e-12 && dmin >= d * (1 - 1e-12) && dentro, `${n} cellule, ${mus.length} muscolari; scarto ${dq.toExponential(1)}; distanza minima ${(dmin * 1e6).toFixed(2)} µm ≥ ${(d * 1e6).toFixed(2)} µm; asse ${mus[0].asse.map((x) => x.toFixed(2)).join(',')}`);
  prova('cellule ordinate: determinismo bit per bit', JSON.stringify(cellule(f)) === JSON.stringify(C));
  const fc = composizione({ b: 0.2, attivazione: 0.8 }), iso = [1, 0, 0].map((_, k) => rigiditaLungo(fc, [1 / 3, 0, 0, 0, 1 / 3, 0, 0, 0, 1 / 3], [0, 1, 2].map((d) => (d === k ? 1 : 0))));
  const an = Math.max(...iso.map((x) => Math.abs(x / iso[0] - 1))), Qx = [1, 0, 0, 0, 0, 0, 0, 0, 0], ex = rigiditaLungo(fc, Qx, [1, 0, 0]), ey = rigiditaLungo(fc, Qx, [0, 1, 0]);
  prova('anisotropia: nulla se le cellule non sono orientate, muscolo passivo più rigido di traverso (Takaza 2012)', an <= 1e-15 && ex < ey, `isotropo ${an.toExponential(1)}; allineato E_x/E_y = ${(ex / ey).toFixed(3)}`);
  const F0 = figli(R2), mb = F0.reduce((s, x) => s + x.b, 0) / 8, dx = F0.filter((x) => x.centro[0] > R2.centro[0]).reduce((s, x) => s + x.conteggi.osso, 0), sx = F0.filter((x) => x.centro[0] < R2.centro[0]).reduce((s, x) => s + x.conteggi.osso, 0);
  prova('osso dove il campo lo vuole', Math.abs(mb - R2.b) <= 1e-15 && dx > sx, `media b ${mb.toFixed(4)} = ${R2.b.toFixed(4)}; osso a x > 0: ${dx}, a x < 0: ${sx}`);
}

// binomiale esatta (BTRS e inversione): media e varianza entro 3 errori standard (4000 estrazioni, indirizzi in fila), e χ² sulla
// legge esatta per n = 40, p = 0,5 sotto il quantile al 99% (Wilson–Hilferty). Tolleranze fissate prima del codice.
{
  const { binomiale } = await import('../src/vita/tessuti.js'), { serie } = await import('../src/camera/eredita.js');
  for (const [n, p] of [[1000, 0.3], [200, 0.02], [5120000, 0.125], [100, 0.9]]) {
    const u = serie(`binomiale ${n} ${p}`, 'vita/prova'), k = { v: 0 }, N = 4000, xs = []; for (let i = 0; i < N; i++) xs.push(binomiale(n, p, u, k));
    const m = xs.reduce((a, b) => a + b) / N, v = xs.reduce((a, b) => a + (b - m) ** 2, 0) / (N - 1), mu = n * p, s2 = n * p * (1 - p), m4 = 3 * s2 * s2 + s2 * (1 - 6 * p * (1 - p));
    prova(`binomiale n = ${n}, p = ${p}`, Math.abs(m - mu) <= 3 * Math.sqrt(s2 / N) && Math.abs(v - s2) <= 3 * Math.sqrt((m4 - s2 * s2 * (N - 3) / (N - 1)) / N), `media ${m.toFixed(2)} contro ${mu}, varianza ${v.toFixed(2)} contro ${s2.toFixed(2)}`);
  }
  const n = 40, u = serie('binomiale chi', 'vita/prova'), k = { v: 0 }, N = 20000, c = new Array(n + 1).fill(0); for (let i = 0; i < N; i++) c[binomiale(n, 0.5, u, k)]++;
  let lnC = 0, chi = 0, gradi = -1; const pmf = []; for (let x = 0; x <= n; x++) { pmf.push(Math.exp(lnC - n * Math.log(2))); lnC += Math.log((n - x) / (x + 1)); }
  let oss = 0, att = 0; for (let x = 0; x <= n; x++) { oss += c[x]; att += N * pmf[x]; if (att >= 5) { chi += (oss - att) ** 2 / att; gradi++; oss = 0; att = 0; } }
  const z = 2.3263, crit = gradi * (1 - 2 / (9 * gradi) + z * Math.sqrt(2 / (9 * gradi))) ** 3;
  prova('binomiale: χ² sulla legge esatta', chi < crit, `χ² = ${chi.toFixed(1)} con ${gradi} gradi (soglia al 99% ${crit.toFixed(1)})`);
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
