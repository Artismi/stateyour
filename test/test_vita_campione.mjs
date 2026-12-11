// test_vita_campione.mjs — il contesto del campione su un pianeta del catalogo (src/camera/campione.js). Regole, fissate prima:
//  1. senza il ramo dell'abiogenesi nessuna cellula; 2. col ramo, se l'aria non ha ossigeno: crosta anossigenica, aerobi,
//  nitrificanti e metanotrofi a zero, i fermentatori sopra i respiratori; 3. la crosta non riempie più del volume dei pori
//  (cellule della crosta × volume ≤ porosità); 4. il campione è deterministico; 5. la crosta è bagnata per una frazione
//  dell'anno in (0, 1], e con metà pioggia la frazione e la NPP non crescono; in un deserto (100 mm l'anno, θ = 0,3, 25 °C, I = 250 W/m², 1 bar,
//  10 mm d'acqua nella crosta) è bagnata tra l'1 e il 30% dell'anno [R: croste dei deserti attive per giorni dopo la pioggia, Belnap 2003]; 6. col ramo della fotosintesi ossigenica
//  l'aria ha ossigeno (0,01–1 bar), la crosta è ossigenica e gli aerobi ci sono; 7. il ramo «vita/piante» senza ossigeno
//  non fa nulla; con l'ossigeno e gli eucarioti: niente crosta, radici, rizosfera (rapporto 2–20), funghi > 0, e un ingresso
//  di carbonio tra 50 e 2000 g C m⁻² l'anno [R: NPP dei biomi terrestri, dal deserto alla foresta pluviale, Lieth 1975]; 8. la forma della
//  vegetazione viene dal clima secondo Holdridge (1967): 11 °C e 1961 mm → foresta; 25 °C e 100 mm → deserto; −5 °C → tundra;
//  18 °C e 600 mm → prateria o arbusteto (la prima stesura diceva 12 °C e 800 mm, che per Holdridge e in natura è foresta:
//  errore della regola, annotato nel dossier); 4 °C e 700 mm → conifere; la lettiera della foresta ha C:N sopra quella della prateria.
import { mareColVento } from './mare_col_vento.mjs';
import { terraAsciutta } from './terra_asciutta.mjs';
import { contestoDelPianeta, vitaDelSuolo, frazioneBagnata, formaVegetazione } from '../src/camera/campione.js';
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
  const v = con.vita; if (!(v.umido > 0 && v.umido <= 1)) err.push(`frazione bagnata ${v.umido}`);
  const fd = frazioneBagnata({ pioggia: 0.1, theta: 0.3, T: 298.15, I: 250, pres: 1e5, acqua: 0.01 }); if (!(fd >= 0.01 && fd <= 0.3)) err.push(`deserto bagnato ${(fd * 100).toFixed(0)}%`);
  const p0 = con.padre, secco = vitaDelSuolo(S.P, { ...p0, pioggia: p0.pioggia / 2 }, con.argVita);
  if (!(secco.umido <= v.umido && secco.NPP <= v.NPP)) err.push('meno pioggia, più crosta');
  const oss = contestoDelPianeta(S, PT.lon, PT.lat, { tessera: PT.tessera, pianeta: pi, rami: { [`${pi}/vita/abiogenesi`]: 1, [`${pi}/vita/fotosintesi_ossigenica`]: 1 } }).vita;
  const go = Object.fromEntries(oss.mb.gilde.map((x) => [x.chiave, x.perGrammo]));
  if (!(oss.pO2 >= 0.01 && oss.pO2 <= 1)) err.push(`ossigeno ${oss.pO2} bar`); if (oss.tipo !== 'ossigenico') err.push('col ramo la crosta non è ossigenica'); if (!(go.aerobi > 0)) err.push('col ramo niente aerobi');
  console.log(`bagnata ${(v.umido * 100).toFixed(0)}% dell'anno (metà pioggia ${(secco.umido * 100).toFixed(0)}%, deserto ${(fd * 100).toFixed(1)}%); col ramo ossigenico O₂ ${oss.pO2.toFixed(3)} bar, aerobi ${go.aerobi.toExponential(1)}/g, NPP ${(oss.NPP * 12.011 * 3.156e7).toFixed(0)} g C m⁻² a⁻¹`);
  const P0 = `${pi}/vita/piante`, ab = `${pi}/vita/abiogenesi`, eu = `${pi}/vita/eucarioti`, fo = `${pi}/vita/fotosintesi_ossigenica`;
  const senzaO = contestoDelPianeta(S, PT.lon, PT.lat, { tessera: PT.tessera, pianeta: pi, rami: { [ab]: 1, [eu]: 1, [P0]: 1 } }).vita; if (senzaO.piante) err.push('piante senza ossigeno');
  const pv = contestoDelPianeta(S, PT.lon, PT.lat, { tessera: PT.tessera, pianeta: pi, rami: { [ab]: 1, [eu]: 1, [fo]: 1, [P0]: 1 } }).vita;
  if (!pv.piante) err.push('col ramo niente piante'); else { const mp = pv.mb, ing = pv.NPP * 12.011 * 3.156e7;
    if (pv.crosta || mp.fototrofi) err.push('crosta sotto le piante'); if (!mp.radici || !mp.rizosfera) err.push('piante senza radici');
    else if (!(mp.rizosfera.rapporto >= 2 && mp.rizosfera.rapporto <= 20)) err.push(`rizosfera ${mp.rizosfera.rapporto}`);
    if (!(mp.eucarioti.funghi.X > 0)) err.push('niente funghi'); if (!(ing >= 50 && ing <= 2000)) err.push(`ingresso ${ing.toFixed(0)} g C`);
    console.log(`piante: NPP ${ing.toFixed(0)} g C m⁻² a⁻¹ (${pv.limite}), radici ${mp.radici.densitaLunghezza.toFixed(1)} cm/cm³, rizosfera ×${mp.rizosfera.rapporto.toFixed(1)}, batteri ${mp.batteriPerGrammo.toExponential(1)}/g`); }
  console.log(`crosta ${con.vita.tipo}, NPP ${(con.vita.NPP * 12.011 * 3.156e7).toFixed(0)} g C m⁻² a⁻¹, tappeto ${(f.spessore * 1e3).toFixed(1)} mm, fototrofi ${f.perGrammoStrato.toExponential(1)}/g (${(frazione * 100).toFixed(0)}% del volume), batteri ${m.batteriPerGrammo.toExponential(1)}/g, virus ${m.virus.perGrammo.toExponential(1)}/g`);
}
{ const f = (t, p) => formaVegetazione({ T: t + 273.15, pioggia: p / 1000 });
  if (f(11, 1961).forma !== 'foresta') err.push(`11 °C, 1961 mm: ${f(11, 1961).forma}`); if (f(25, 100).forma !== 'deserto') err.push(`25 °C, 100 mm: ${f(25, 100).forma}`);
  if (f(-5, 300).forma !== 'tundra') err.push(`−5 °C: ${f(-5, 300).forma}`); if (!['prateria', 'arbusteto'].includes(f(18, 600).forma)) err.push(`18 °C, 600 mm: ${f(18, 600).forma}`); if (f(4, 700).chiave !== 'conifere') err.push(`4 °C, 700 mm: ${f(4, 700).chiave}`);
  if (!(f(11, 1961).CNlettiera > f(18, 600).CNlettiera)) err.push('la lettiera della foresta non è più povera di azoto');
  console.log('forme:', [[11, 1961], [25, 100], [-5, 300], [18, 600], [4, 700], [26, 3000], [2, 600]].map(([t, p]) => `${t} °C ${p} mm → ${f(t, p).nome} (PET/P ${f(t, p).rapporto.toFixed(2)})`).join('; ')); }
if (err.length) { console.error('campione: FALLITO —', err.join('; ')); process.exit(1); }
console.log('campione: ok');
