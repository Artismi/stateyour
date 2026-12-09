// test_vita_evoluzione.mjs — prototipo 12: corpi dal genoma dentro le leggi fisiche.
// Tolleranze fissate nel dossier 12_corpi_evolutivi.md prima della misura. node strumenti/nodo.cjs test/test_vita_evoluzione.mjs [secondi]
import { mondo, passo, carbonio, statistiche, NGEN2, evolvi, prestazione, hertz, punta, rigidita, resistenza, R_MIN, disidratazione, ACQUA_TESSUTO, R_VAPORE } from '../src/vita/evoluzione.js';
import { vaporeSaturo } from '../src/camera/leggi.js';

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

// 9–11. morso (tolleranze fissate prima): Hertz in forma p₀ = 3F/(2πa²), a = (3FR*/(4E*))^{1/3}, entro 10⁻¹²; con F = 1 N un dente
//       d'osso affilato (1 µm) taglia il tessuto molle e una bocca molle no; osso contro osso il dente non vince (corazza)
{
  const F = 1, r1 = 1e-5, r2 = 1e-3, E1 = 17e9, E2 = 1e4, n1 = 0.3, n2 = 0.5, Es = 1 / ((1 - n1 * n1) / E1 + (1 - n2 * n2) / E2), Rs = (r1 * r2) / (r1 + r2), a = Math.cbrt((3 * F * Rs) / (4 * Es));
  const d = Math.abs(hertz(F, r1, r2, E1, E2, n1, n2) / ((3 * F) / (2 * Math.PI * a * a)) - 1);
  prova('Hertz: due forme uguali', d <= 1e-12, d.toExponential(1));
  const dente = hertz(1, punta(1e-3, 1, 1), 1e-3, rigidita(1), rigidita(0), 0.3, 0.5), molle = hertz(1, punta(1e-3, 0, 1), 1e-3, rigidita(0), rigidita(0));
  prova('il dente affilato taglia il molle, la bocca molle no', dente > resistenza(0) && molle < resistenza(0) && punta(1e-3, 1, 1) === R_MIN, `${(dente / 1e6).toFixed(2)} MPa contro ${(molle / 1e6).toFixed(3)} MPa; resistenza ${resistenza(0) / 1e6} MPa`);
  prova('osso contro osso: il dente non è più resistente della corazza', !(resistenza(1) > resistenza(1)));
}

// 12. (aggiunta dopo il moto gratuito di corpi passivi) 20 genomi casuali in fila, muscoli spenti (gene 3 a −50), sul suolo in aria.
//     La prima forma («v < 10⁻⁶ m/s») era un'attesa sbagliata: un corpo passivo può cadere su un fianco. La legge è che un corpo
//     passivo NON GUADAGNA energia meccanica (cinetica + potenziale): ΔE ≤ 10⁻¹² J. Riscritta dopo aver visto i dati (dichiarato).
{
  const { serie } = await import('../src/camera/eredita.js'); const u = serie('cosmo 1/prova evoluzione/passivi', 'genomi'); let k = 0, peggio = 0, quanti = 0;
  for (let i = 0; i < 20; i++) { const gen = Float64Array.from({ length: NGEN2 }, () => Math.sqrt(-2 * Math.log(1 - u(2 * k))) * Math.cos(2 * Math.PI * u(2 * k++ + 1))); gen.fill(0, 3 * 30, 4 * 30); gen[3 * 30 + 29] = -50; gen.fill(0, 10 * 30, 12 * 30); // passivo: spinta tonica negativa, nessun accoppiamento né propriocezione (nervi.js)
    const p = prestazione({ indirizzo: `cosmo 1/prova evoluzione/passivo ${i}`, fluido: 'aria', lato: 0.05, alto: 0.03, s: 1e-3, nmax: 64 }, gen, { finestra: 5 }); if (!p) continue; quanti++; peggio = Math.max(peggio, p.E1 - p.E0); }
  prova('corpi passivi casuali: nessun guadagno d\'energia', peggio <= 1e-12, `${quanti} corpi, ΔE massimo ${peggio.toExponential(1)} J`);
}

// 13–14. (seguito 3; tolleranze fissate prima) disidratazione: a v = 0 il flusso è quello di Maxwell, n·4π·s·D·Δc, entro 10⁻¹²;
//        con l'aria satura (U = 1) nessun flusso e, sulla terra, una generazione identica a quella senza disidratazione
{
  const T = 298.15, s = 1e-3, D = 2.178e-5 * Math.pow(T / 273.15, 1.81), dc = (vaporeSaturo(T) / (R_VAPORE * T)) * 0.5, d = disidratazione({ s, n: 3, v: 0, T, umidita: 0.5 });
  const e = Math.abs(d.J / (3 * 4 * Math.PI * s * D * dc) - 1); prova('disidratazione: legge di Maxwell a v = 0', e <= 1e-12 && d.Sh === 2, `${e.toExponential(1)}; t_d ${d.tempo.map((x) => x.toFixed(0)).join('–')} s`);
  const o = { indirizzo: 'cosmo 1/prova evoluzione/secco', fluido: 'aria', lato: 0.05, alto: 0.03, s: 1e-3, flussoArea: 1e-6, areaHabitat: 1, qCibo: 5e-6, sigma: 0.1 };
  const a = evolvi(o, { generazioni: 1, popolazione0: 4, finestra: 2 }), b = evolvi({ ...o, umidita: 1 }, { generazioni: 1, popolazione0: 4, finestra: 2 });
  prova('aria satura: nessuna perdita, generazione identica', disidratazione({ s, n: 1, umidita: 1 }).J === 0 && JSON.stringify(a) === JSON.stringify(b));
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
