// test_vita_tappeti.mjs — prototipo 6a: luce, biomassa e colore dei tappeti microbici.
// Tolleranze fissate nel dossier 6a_tappeti_luce_colore.md prima della misura. node strumenti/nodo.cjs test/test_vita_tappeti.mjs
import { kubelkaMunk, tappeto, treColori, biomassaTappeto, fotoni, profonditaOttica, EPSILON, RIFLETTANZA_SABBIA } from '../src/vita/tappeti.js';
import { BANDE } from '../src/camera/colore_acqua.js';
import { mantenimento } from '../src/vita/organismi.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const sole = { indirizzo: 'cosmo 1/prova tappeto', T: 298.15, Tstella: 5772, I: 340, riducente: true };
const rami = (oss) => ({ 'cosmo 1/prova tappeto/vita/abiogenesi': 1, 'cosmo 1/prova tappeto/vita/fotosintesi_ossigenica': oss });

// 1. grigio
{ let peggio = 0; for (const T of [3000, 5772, 9000]) for (const v of treColori(BANDE.map(() => 0.3), T)) peggio = Math.max(peggio, Math.abs(v - 0.3)); prova('spettro grigio → grigio', peggio <= 1e-9, peggio.toExponential(1)); }
// 2. regola 2: copertura f = media dei figli
{
  const f = 0.37, a = tappeto({ ...sole, copertura: f }, rami(1)), p = tappeto({ ...sole, copertura: 1 }, rami(1)), z = tappeto({ ...sole, copertura: 0 }, rami(1));
  const d = Math.max(...a.riflettanza.map((r, i) => Math.abs(r - (f * p.riflettanza[i] + (1 - f) * RIFLETTANZA_SABBIA[i]))), ...a.rgb.map((c, i) => Math.abs(c - (f * p.rgb[i] + (1 - f) * treColori(RIFLETTANZA_SABBIA, 5772)[i]))));
  prova('regola 2: il padre è la media dei figli', d <= 1e-12 && z.X === p.X, d.toExponential(1));
}
// 3. radice
{
  let peggio = 0;
  for (const tipo of ['ossigenico', 'anossigenico']) {
    const X = biomassaTappeto({ tipo, T: 298.15, Tstella: 5772, I: 340 }), E = fotoni(5772, 340), t = profonditaOttica(tipo, X);
    const Phi = E.reduce((s, e, i) => s + e * -Math.expm1(-t[i]), 0), m = mantenimento(298.15) / 3600;
    peggio = Math.max(peggio, Math.abs(50 * Phi - m * X) / (m * X));
    console.log(`     ${tipo}: X* = ${X.toFixed(2)} C-mol/m² (${(X * 12.011).toFixed(0)} g C/m²)`);
  }
  prova('bilancio luce–mantenimento risolto', peggio <= 1e-10, peggio.toExponential(1));
}
// 4. niente tappeto senza luce o senza abiogenesi
{ const a = tappeto({ ...sole, I: 0 }, rami(1)), b = tappeto(sole, {}), c = tappeto({ ...sole, riducente: false }, rami(0)); prova('senza luce, vita o riducente: nessun tappeto', !a.tipo && !b.tipo && !c.tipo && a.X === 0); }
// 5–6. colori
{
  const o = tappeto(sole, rami(1)), r = tappeto(sole, rami(0)), s = (v) => v.map((x) => x.toFixed(3)).join(', ');
  prova('ossigenico su sabbia: verde', o.rgb[1] > o.rgb[0] && o.rgb[1] > o.rgb[2], s(o.rgb));
  prova('anossigenico su sabbia: non verde', r.tipo === 'anossigenico' && !(r.rgb[1] > r.rgb[0] && r.rgb[1] > r.rgb[2]), s(r.rgb));
}
// 7. dati spettrali
{ const am = (v, a, b) => { let k = a; for (let i = a; i <= b; i++) if (v[i] > v[k]) k = i; return BANDE[k]; }; prova('picchi della Chl a: Soret a 430, rosso a 655', am(EPSILON.chlA, 0, 10) === 430 && am(EPSILON.chlA, 11, 20) === 655); }

// 8. (aggiunta con la correzione a Kubelka–Munk, tolleranza fissata prima di misurarla) limiti dello strato:
//    sottile → fondo; spesso → R∞ = 1 + q − √(q² + 2q); senza assorbimento e spesso → 1. Entro 10⁻⁹.
{
  const q = 1.3, Rinf = 1 + q - Math.sqrt(q * q + 2 * q);
  const d = Math.max(Math.abs(kubelkaMunk(q * 1e-12, 1e-12, 0.4) - 0.4), Math.abs(kubelkaMunk(q * 1e3, 1e3, 0.4) - Rinf), Math.abs(kubelkaMunk(0, 1e12, 0.4) - 1));
  prova('Kubelka–Munk: limiti sottile e spesso', d <= 1e-9, d.toExponential(1));
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
