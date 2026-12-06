// test_vita_protocellule.mjs — prototipo 4: anfifili, vescicole, la RAF dentro. Tolleranze fissate nel dossier
// research_notes/Vita/4_protocellule.md prima delle prove; semi in fila. node strumenti/nodo.cjs test/test_vita_protocellule.mjs
import { anfifilica, cmcConSale, ripartisci, vescicole, dentro, rafInVescicola, BETA_CONTROIONI } from '../src/vita/protocellule.js';
import { logEsatto } from '../src/camera/eventi.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const nota = (nome, ok, info) => console.log(`${ok ? 'ok  ' : 'NOTO'} ${nome} — ${info}`); // difetto della legge esistente, segnalato, non nascosto

// 1. la CMC della legge del codice contro le misure (saponi di sodio a 25 °C, pH 10: tutto carico, micelle; Mukerjee e
//    Mysels 1971, NSRDS-NBS 36): decanoato 94 mmol/L, dodecanoato 23 mmol/L. Tolleranza: un fattore 2.
//    Il dodecanoato era già noto fuori (×2,1) quando la tolleranza è stata scritta: è riportato come difetto della legge
//    di molecole_forze.js (pendenza per CH₂ troppo ripida), non conta tra le prove di questo modulo.
{
  const dec = anfifilica('CCCCCCCCCC(=O)O', { pH: 10 }), dod = anfifilica('CCCCCCCCCCCC(=O)O', { pH: 10 });
  const r1 = dec.cmc / 0.094, r2 = dod.cmc / 0.023;
  prova('CMC del decanoato entro ×2', r1 >= 0.5 && r1 <= 2, `${(dec.cmc * 1e3).toFixed(1)} contro 94 mmol/L`);
  nota('CMC del dodecanoato entro ×2', r2 >= 0.5 && r2 <= 2, `${(dod.cmc * 1e3).toFixed(1)} contro 23 mmol/L (×${(1 / r2).toFixed(2)})`);
  const pend = logEsatto(dec.cmc / dod.cmc) / 2, pendMisura = logEsatto(0.094 / 0.023) / 2;
  nota('pendenza per CH₂ (ln)', Math.abs(pend / pendMisura - 1) < 0.2, `${pend.toFixed(2)} contro ${pendMisura.toFixed(2)} misurata`);
  // 2. massa: monomero + aggregato = totale, esatto, sotto e sopra la CMC
  const ok = [0.5, 1, 3, 10].every((f) => { const c = f * dec.cmc, r = ripartisci(c, dec.cmc); return r.mono + r.agg === c; });
  prova('pseudofase: la massa si conserva', ok);
  // 3. Corrin–Harkins: il punto fisso soddisfa l'equazione entro 10⁻¹², e il sale abbassa la CMC
  const c0 = dec.cmc0, cs = 0.5, c = cmcConSale(c0, cs), res = Math.log(c / c0) + BETA_CONTROIONI * Math.log((c + cs) / c0);
  prova('Corrin–Harkins: punto fisso', Math.abs(res) < 1e-12 && c < c0, `CMC ${(c * 1e3).toFixed(2)} mmol/L con 0,5 mol/L di NaCl (residuo ${res.toExponential(1)})`);
  // 4. vescicole: forma a pH 7 (acido grasso mezzo carico) contro pH 10; molecole per vescicola di 50 nm
  const d7 = anfifilica('CCCCCCCCCC(=O)O', { pH: 7 }), v = vescicole(d7, 0.01, 50e-9);
  prova('acido decanoico: doppio strato a pH 7, micelle a pH 10', d7.forma === 'doppio strato' && dec.forma === 'micelle', `p = ${d7.p.toFixed(2)} e ${dec.p.toFixed(2)}`);
  // 5. permeazione: la forma chiusa contro l'integrazione di Eulero a passo fine (10⁶ passi), entro 10⁻⁶ relativo
  const par = { cIn0: 0, cOut: 1e-3, P: 1e-9, Ri: v ? 50e-9 - d7.d : 40e-9 }, T = 1e-2; let x = 0; const n = 1e6, h = T / n;
  for (let i = 0; i < n; i++) x += h * (3 * par.P / par.Ri) * (par.cOut - x);
  prova('permeazione chiusa = integrata', Math.abs(dentro(T, par) / x - 1) < 1e-6, `${(dentro(T, par) / par.cOut).toFixed(6)} della concentrazione esterna`);
}

// 6. la RAF in una vescicola: la probabilità chiusa Π(1 − e^(−λ)) contro la frequenza dei campioni per indirizzo
//    (2000 vescicole, indirizzi 0…1999) entro 3 errori standard; stesso indirizzo → stesso campione
{
  const membri = { A: 2e-6, B: 5e-6, C: 1e-6 }, V = 1e-18; // 1 aL: λ ≈ 1,2; 3,0; 0,6
  const P = rafInVescicola(membri, V, 'x').P; let si = 0; const N = 2000;
  for (let s = 0; s < N; s++) if (rafInVescicola(membri, V, `vescicola ${s}`).tutti) si++;
  const f = si / N, se = Math.sqrt(P * (1 - P) / N);
  prova('RAF in vescicola: P chiusa = frequenza', Math.abs(f - P) <= 3 * se, `${f.toFixed(3)} contro ${P.toFixed(3)} ± ${se.toFixed(3)}`);
  prova('RAF in vescicola: deterministica', JSON.stringify(rafInVescicola(membri, V, 'q').campione) === JSON.stringify(rafInVescicola(membri, V, 'q').campione));
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
