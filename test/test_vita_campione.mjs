// test_vita_campione.mjs — il contesto del campione su un pianeta del catalogo (src/camera/campione.js). Regole, fissate prima:
//  1. senza il ramo dell'abiogenesi nessuna cellula; 2. col ramo, se l'aria non ha ossigeno: crosta anossigenica, aerobi,
//  nitrificanti e metanotrofi a zero, i fermentatori sopra i respiratori; 3. la crosta non riempie più del volume dei pori
//  (cellule della crosta × volume ≤ porosità); 4. il campione è deterministico.
import { mareColVento } from './mare_col_vento.mjs';
import { terraAsciutta } from './terra_asciutta.mjs';
import { contestoDelPianeta } from '../src/camera/campione.js';
const M = mareColVento(), S = { k: JSON.stringify(M.via), P: M.P, se: M.se, cl: M.cl, seme: M.P.origine }, PT = terraAsciutta(S);
const pi = `cosmo ${M.via.cosmo}/galassia ${M.via.galassia}/stella ${M.via.stella}/pianeta ${M.via.pianeta}`, err = [];
const senza = contestoDelPianeta(S, PT.lon, PT.lat, { tessera: PT.tessera, pianeta: pi });
if (senza.vita) err.push('vita senza ramo');
const con = contestoDelPianeta(S, PT.lon, PT.lat, { tessera: PT.tessera, pianeta: pi, rami: { [`${pi}/vita/abiogenesi`]: 1 } }), m = con.vita?.mb;
if (!m) err.push('col ramo niente vita');
else {
  const pO2 = (M.P.atmosfera?.gas?.O2 ?? 0);
  if (pO2 < 1e-6) { const g = Object.fromEntries(m.gilde.map((x) => [x.chiave, x.perGrammo]));
    if (con.vita.tipo !== 'anossigenico') err.push('crosta ossigenica senza ossigeno');
    for (const k of ['aerobi', 'nitrosanti', 'nitratanti', 'metanotrofi']) if (g[k] > 0) err.push(`${k} senza ossigeno`);
    if (!(g.fermentatori > g.solfato && g.fermentatori > g.ferro)) err.push('i fermentatori non sono la gilda prima'); }
  const f = m.fototrofi, Vc = Math.PI * (f.forma[1] / 2) ** 2 * (f.forma[0] - f.forma[1]) + (Math.PI / 6) * f.forma[1] ** 3; // µm³
  const frazione = f.perGrammoStrato * Vc * 1e-12 * con.densita; if (!(frazione <= con.porosita)) err.push(`la crosta occupa ${frazione.toFixed(2)} del volume, pori ${con.porosita.toFixed(2)}`);
  if (JSON.stringify(contestoDelPianeta(S, PT.lon, PT.lat, { tessera: PT.tessera, pianeta: pi, rami: { [`${pi}/vita/abiogenesi`]: 1 } }).vita.mb.gilde.map((x) => x.perGrammo)) !== JSON.stringify(m.gilde.map((x) => x.perGrammo))) err.push('non deterministico');
  console.log(`crosta ${con.vita.tipo}, NPP ${(con.vita.NPP * 12.011 * 3.156e7).toFixed(0)} g C m⁻² a⁻¹, tappeto ${(f.spessore * 1e3).toFixed(1)} mm, fototrofi ${f.perGrammoStrato.toExponential(1)}/g (${(frazione * 100).toFixed(0)}% del volume), batteri ${m.batteriPerGrammo.toExponential(1)}/g, virus ${m.virus.perGrammo.toExponential(1)}/g`);
}
if (err.length) { console.error('campione: FALLITO —', err.join('; ')); process.exit(1); }
console.log('campione: ok');
