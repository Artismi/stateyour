// Una creatura del dossier 24 calcolata nelle condizioni del modello o del mare del pianeta (rete.js). Salva i numeri che la rete usa.
// Uso: node esperimenti/rete/creatura_nel_mare.mjs <stirpe> <modello|pianeta>
import { creatura } from '../../src/vita/creatura.js';
import { condizioniCreatura } from '../../src/vita/rete.js';
import fs from 'node:fs';
const [s = '2', dove = 'modello'] = process.argv.slice(2), t0 = Date.now();
const c = dove === 'pianeta' ? condizioniCreatura({ T: 284, pO2: 0.206 }) : {}; // pianeta 2: 11 °C, ossigeno dal ramo fotosintesi_ossigenica
const r = creatura('cosmo 1/creatura/' + s, { ...c, vedi: (l, t, x) => { if (t % 20 === 0) console.log(dove, s, l, t, 'R', x.R.toPrecision(3), 'U', (x.U * 1e3).toFixed(0), 's', ((Date.now() - t0) / 1e3) | 0); } });
const out = { stirpe: s, dove, condizioni: c, R: r.R, spesa: r.Rl * r.G, resa: r.resa, presa: r.presa, U: r.U, scatto: r.fuga?.U, man: r.man, residuo: r.residuo, s: ((Date.now() - t0) / 1e3) | 0 };
fs.writeFileSync(`esperimenti/rete/creatura_${s}_${dove}.json`, JSON.stringify(out, null, 1)); console.log('FINE', JSON.stringify(out));
