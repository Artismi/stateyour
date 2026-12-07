// test_vita_trasporto.mjs — ossigeno dentro il corpo a moduli (trasporto.js). Soglie fissate nel dossier 15 prima della misura.
// node strumenti/nodo.cjs test/test_vita_trasporto.mjs
import { grafo, passo, bilancio, stazionario, corpoReticolo, sfera, ipossici, deficit, reteAdattiva, esponenteMurray, pressioni, cicloVasi } from '../src/vita/trasporto.js';
import { D_O2, KJ_PER_O2 } from '../src/vita/profili.js';
import { raggioMassimo, ossigenoSciolto, consumoMinimo, RHO_C_TESSUTO } from '../src/vita/ecosistemi.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const T = 298.15, pO2 = 0.21, Cs = ossigenoSciolto(pO2, T), M = consumoMinimo(T, Math.sqrt(RHO_C_TESSUTO[0] * RHO_C_TESSUTO[1])), Rmax = raggioMassimo({ pO2, T });

// 1. conservazione (corpo oltre il raggio massimo, con zone senza ossigeno)
{
  const h = Rmax / 4, G = corpoReticolo(sfera(1.5 * Rmax, h), h, { Cest: Cs, Vmax: M }), C = new Float64Array(G.nodi.length).fill(Cs / 2);
  const tot = () => C.reduce((s, x, i) => s + x * G.nodi[i].V, 0), C0 = tot(), dt = (0.5 * h * h) / (12 * D_O2), S = { ingresso: 0, consumato: 0 };
  for (let i = 0; i < 5000; i++) passo(G, C, dt, S);
  const d = Math.abs(tot() - C0 - bilancio(S, 'ingresso') + bilancio(S, 'consumato')) / (C0 + S.ingresso);
  prova('O₂ conservato (ingresso − consumo − scorta)', d <= 1e-12, d.toExponential(1));
}
// 2. cilindro di Krogh: anelli concentrici, ordine zero, flusso nullo in R
{
  const rc = 3e-6, R = 30e-6, N = 400, dr = (R - rc) / N, Cc = Cs, f = (r) => (r * r - rc * rc) / (4 * D_O2) - (R * R / (2 * D_O2)) * Math.log(r / rc);
  const Mk = (0.5 * Cc) / -f(R), Ce = (r) => Cc + Mk * f(r);
  const nodi = Array.from({ length: N }, (_, i) => ({ V: Math.PI * ((rc + (i + 1) * dr) ** 2 - (rc + i * dr) ** 2), Vmax: Mk, Km: 0 }));
  const lati = Array.from({ length: N - 1 }, (_, i) => ({ i, j: i + 1, g: (D_O2 * 2 * Math.PI * (rc + (i + 1) * dr)) / dr }));
  const { C, iterazioni } = stazionario(grafo(nodi, lati, [{ i: 0, g: (D_O2 * 2 * Math.PI * rc) / (dr / 2), C: Cc }]));
  let e = 0; for (let i = 0; i < N; i++) { const r0 = rc + i * dr, r1 = r0 + dr, rm = Math.sqrt((r0 * r0 + r1 * r1) / 2); e = Math.max(e, Math.abs(C[i] - Ce(rm)) / (Cc - Ce(R))); }
  prova('Krogh: profilo stazionario contro la forma chiusa', e <= 1e-3, `${e.toExponential(1)} (${iterazioni} iterazioni)`);
}
// 6 (parte senza condotti). sotto il raggio massimo di P8 nessun modulo senza ossigeno, sopra sì
{
  const h = Rmax / 8, prova6 = (k) => { const G = corpoReticolo(sfera(k * Rmax, h), h, { Cest: Cs, Vmax: M }), s = stazionario(G); return { f: ipossici(s.C, 1e-300), C: s.C, n: G.nodi.length }; };
  const p = prova6(0.7), g = prova6(1.5), centro = Math.min(...p.C) / Cs, atteso = 1 - 0.49;
  prova('anossia solo oltre √(6DC/M)', p.f === 0 && g.f > 0, `R = ${(Rmax * 1e3).toFixed(2)} mm; a 0,7 R: 0 su ${p.n} moduli, C centro ${centro.toFixed(3)} Cs (forma chiusa ${atteso.toFixed(3)}); a 1,5 R: ${(100 * g.f).toFixed(1)}% su ${g.n} moduli senza O₂`);
}

// 3. anello di Tero: due vie fra sorgente (0) e pozzo (1), corta (2 lati) e lunga (4 lati): sopravvive la corta
{
  const G = { nodi: Array.from({ length: 5 }, () => ({ V: 1 })), lati: [{ i: 0, j: 2 }, { i: 2, j: 1 }, { i: 0, j: 3 }, { i: 3, j: 4 }, { i: 4, j: 1 }].map((l) => ({ ...l, g: 1 })), bordi: [{ i: 0 }] };
  // il bordo è il nodo 0 (sorgente); la domanda è al nodo 1
  const r = reteAdattiva(G, [0, 1e-12, 0, 0, 0], 0.25, { h: 1e-4 }), Cc = Math.min(r.lati[0].C, r.lati[1].C), Cl = Math.max(r.lati[2].C, r.lati[3].C, r.lati[4].C);
  prova('Tero: sopravvive la via corta', Cc > 10 * r.Cmin && Cl <= 1.0000001 * r.Cmin, `corta ${(Cc / r.Cmin).toExponential(2)} C_min, lunga ${(Cl / r.Cmin).toFixed(3)} C_min`);
}
// 6 e 4. condotti solo dove serve; esponente di Murray misurato
{
  const h = Rmax / 4, corpo = (k) => { const G = corpoReticolo(sfera(k * Rmax, h), h, { Cest: Cs, Vmax: M }); return { G, dom: deficit(G, stazionario(G).C) }; };
  const piccolo = corpo(0.7), grande = corpo(1.5); let ok = true, info = [], murray = null;
  for (const b of [1e2, 1e4, 1e6]) {
    const rp = reteAdattiva(piccolo.G, piccolo.dom, Cs, { h, b }), rg = reteAdattiva(grande.G, grande.dom, Cs, { h, b });
    if (!(rp.condotti === 0 && rg.condotti > 0)) ok = false;
    const m = esponenteMurray(rg); if (b === 1e4) murray = m;
    info.push(`b ${b.toExponential(0)}: piccolo ${rp.condotti}, grande ${rg.condotti}/${rg.lati.length} lati (Murray ${m.mediana?.toFixed(2) ?? '—'} su ${m.n})`);
  }
  prova('condotti solo nel corpo che ne ha bisogno', ok, info.join('; '));
  prova('esponente di Murray emergente 3 ± 0,3', murray.mediana !== null && Math.abs(murray.mediana - 3) <= 0.3, `${murray.mediana?.toFixed(3)} su ${murray.n} biforcazioni`);
}

// 7, 8, 9. il ciclo vasi–anossia
{
  const h = Rmax / 4, G = corpoReticolo(sfera(1.5 * Rmax, h), h, { Cest: Cs, Vmax: M }), r = cicloVasi(G, Cs, { h, b: 1e4 }), B = r.bilancio;
  const d = Math.abs(B.inD + B.inL - B.outL - B.cons) / (B.inD + B.inL);
  prova('O₂ bilanciato con l\'avvezione', d <= 1e-9, `${d.toExponential(1)}; dalla superficie ${(100 * B.inD / (B.inD + B.inL)).toFixed(1)}%, dai condotti ${(100 * B.inL / (B.inD + B.inL)).toFixed(1)}%`);
  const KJ = KJ_PER_O2, pompaO2 = r.giri.at(-1).pompa / 0.25 / (KJ * 1e3);
  prova('i condotti riducono l\'anossia', r.giri.at(-1).anossici < r.giri[0].anossici, r.giri.map((x, i) => `giro ${i}: ${(100 * x.anossici).toFixed(1)}% (${x.condotti} condotti)`).join('; ') + `; pompa ${(r.giri.at(-1).pompa).toExponential(2)} W = ${(100 * pompaO2 / B.cons).toExponential(2)}% dell'O₂ consumato`);
  const Gp = corpoReticolo(sfera(0.7 * Rmax, h), h, { Cest: Cs, Vmax: M }), rp = cicloVasi(Gp, Cs, { h, b: 1e4, giri: 1 });
  prova('il corpo piccolo resta senza condotti', rp.giri.every((x) => x.condotti === 0 && x.anossici === 0));
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
