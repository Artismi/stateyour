// test_vita_catena.mjs — prototipo 9: la catena dalla chimica del luogo alla biosfera.
// Tolleranze fissate nel dossier 9_catena.md prima della misura. node strumenti/nodo.cjs test/test_vita_catena.mjs
import { vitaDelLuogo } from '../src/vita/vita.js';
import { biomassaTappeto } from '../src/vita/tappeti.js';
import { stazionario, kW, NOMINALI, ossigenoAlTempo } from '../src/vita/atmosfera.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const luogo = { indirizzo: 'cosmo 1/prova pianeta/pozza', V: 1e-3, c0: 0.1, aw: 0.05, T: 298.15, M0: 0.1, stampo: true, Tstella: 5772, I: 340, riducente: true, O0: 0.2, Sb: 0.05, A: 1e6 };
const pianeta = { indirizzo: 'cosmo 1/prova pianeta', flussi: { FB: 10, FV: 1.5, FM: 1.5 } };
const tutti = { 'cosmo 1/prova pianeta/pozza/vita/abiogenesi': 1, 'cosmo 1/prova pianeta/vita/fotosintesi_ossigenica': 1 };

{ const v = vitaDelLuogo(luogo, pianeta, {}, 1e8); prova('senza abiogenesi niente vita', v.abiogenesi.possibile && v.abiogenesi.esito === 0 && !v.tappeto && !v.organismi); }
const v = vitaDelLuogo(luogo, pianeta, tutti, 1e8);
prova('catena completa', v.tappeto.tipo === 'ossigenico' && v.aria.ossico && v.organismi.rMax > 0 && v.organismi.piramide.nMax >= 1,
  `X = ${v.tappeto.X.toFixed(1)} C-mol/m², O_max ${(v.profilo.Omax * 1e3).toFixed(0)} µM, NPP ${v.profilo.NPP.toExponential(2)} C-mol m⁻² s⁻¹, pO₂ ${v.aria.pO2.toFixed(3)} bar, r_max ${(v.organismi.rMax * 1e3).toFixed(2)} mm, ${v.organismi.piramide.nMax} livelli`);
prova('coerenza coi moduli', v.tappeto.X === biomassaTappeto({ tipo: 'ossigenico', T: 298.15, Tstella: 5772, I: 340 }) && v.aria.O2 === ossigenoAlTempo(1e8, 0, { ...NOMINALI, FB: 10 }, kW()), `O₂ a 100 Ma: ${(v.aria.O2 / stazionario(NOMINALI, kW())).toFixed(4)} dello stazionario`);
prova('determinismo', JSON.stringify(vitaDelLuogo(luogo, pianeta, tutti, 1e8)) === JSON.stringify(v));
{ const w = vitaDelLuogo(luogo, { ...pianeta, flussi: { FB: 10, FV: 15, FM: 15 } }, tutti, 1e8); prova('pianeta riducente: aria anossica, organismi minuscoli', !w.aria.ossico && w.organismi.rMax < 1e-6, `CH₄ ${w.aria.CH4bar.toExponential(1)} bar, r_max ${(w.organismi.rMax * 1e9).toFixed(0)} nm`); }

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
