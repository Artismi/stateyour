// neurone3d.mjs — UNA SINAPSI ECCITATORIA A SCALA MOLECOLARE (prototipo 22h). Scrive strumenti/vista_neurone.html e
// quattro immagini. Bottone presinaptico con le vescicole (liquido di sfere da 42 nm; quelle vicine alla zona attiva si
// agganciano alla membrana), proiezioni dense e canali del calcio; fessura di 20 nm con recettori e coppie di adesione
// (liquido nella fessura); spina con la densità postsinaptica e i filamenti di actina (catene rigide). Numeri in
// src/vita/molecole.js (CITOSOL_PRE, CITOSOL_POST, PSD, FESSURA, SINAPSI); colori illustrativi.
import { assembla } from './visore_comune.mjs';
import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as I from '../src/vita/istologia.js';
import * as M from '../src/vita/molecole.js';
import { liquido, catena } from '../src/vita/citosol.js';
const ind = 'cosmo 1/prova sinapsi', Z = M.SINAPSI, XC = 600;
const hex = (c) => '#' + c.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255);
const PALETTA = { 'sinapsina': '#ff6a3d', 'tubulina (dimeri)': '#9fc3d6', 'actina G': '#fff0c0', 'calmodulina': '#ffc62a', 'NSF': '#ff2a3d', 'altre': '#5f7d8a',
  'CaMKII': '#e02aff', 'PSD-95': '#ff3d9a', 'SynGAP': '#ff9a2a', 'Shank / Homer': '#a64dff', 'vescicola sinaptica': '#2ae0ff',
  'recettore AMPA': '#3dff8b', 'neurexina–neuroligina': '#ffd23d' };
const STRUTTURE = [['membrana presinaptica', '#ffd9a8'], ['membrana postsinaptica', '#ffb36b'], ['proiezioni dense', '#d27dff'], ['canali del calcio', '#1ad7ff'],
  ['', '#888888'], ['', '#888888'], ['', '#888888'], ['DNA', '#ffc62a'], ['actina F', '#fff0c0']];
const FORMA = { recettore: 2, asta: 3 };
const prepara = (lista) => { const tot = lista.reduce((s, x) => s + x.quota / x.M, 0);
  return lista.map((x) => ({ ...x, n: x.quota / x.M / tot, r: M.raggioProteina(x.M / x.sub), R: M.raggioProteina(x.M), tinta: h(PALETTA[x.nome]), forma: FORMA[x.forma] ?? 0 })); };
const pre = prepara(M.CITOSOL_PRE), post = prepara(M.CITOSOL_POST), psd = prepara(M.PSD), fes = prepara(M.FESSURA);
const ves = [{ nome: 'vescicola sinaptica', n: 1, r: Z.vescicolaRaggio, sub: 1, R: Z.vescicolaRaggio + 1, tinta: h(PALETTA['vescicola sinaptica']), forma: 1 }];
// le forme allungate urtano col loro ingombro: recettore ≈ 7 nm, asta mezza lunghezza 10 nm
for (const x of fes) if (x.forma === 2) x.R = Math.max(x.R, 7); else if (x.forma === 3) x.R = 6;
const elenco = [pre, post, psd, ves, fes]; let s0 = 0; const inizio = elenco.map((l) => { const a = s0; s0 += l.length; return a; });
const tutte = elenco.flat(), S = tutte.map((x) => [x.r, x.sub, 0, x.forma]), C = tutte.map((x) => x.tinta);
while (S.length < 24) { S.push([1, 1, 1, 0]); C.push([0.5, 0.5, 0.5]); }
// tessere: [lati, cella]; la fessura e le vescicole non sono periodiche in y e z (regioni chiuse)
const yp = (x, z) => { const l = Math.max(Math.abs(x - XC) - 260, 0); return 10 + 2 * Math.sin(x / 53 + z / 61) + 0.0011 * l * l; };
const TES = [[[1200, 400, 24], 4], [[1200, 200, 24], 4], [[1200, 60, 24], 4], [[1200, 400, 160], 16], [[1200, 40, 24], 4]];
const ext = (x) => (x.forma === 1 ? x.r + 12 : x.forma === 2 ? 10 : x.forma === 3 ? 12 : x.r * (x.sub === 1 ? 1 : x.sub === 2 ? 1.85 : 2) + 1);
const w = (v, n) => ((v % n) + n) % n, voci = [], resoconto = [], TS = [], NS = []; let testa = [];
let vescicole = [];
for (const k of [3, 1, 2, 4, 0]) { const sp = elenco[k];
  const [TL, CL] = TES[k], NC = TL.map((x) => Math.round(x / CL)), NCEL = NC[0] * NC[1] * NC[2]; TS[k] = [...TL, CL]; NS[k] = [...NC, testa.length / 4];
  const liste = Array.from({ length: NCEL }, () => []);
  const metti = (lo, hi, voce) => { for (let i = Math.floor(lo[0] / CL); i <= Math.floor(hi[0] / CL); i++) for (let j = Math.floor(lo[1] / CL); j <= Math.floor(hi[1] / CL); j++) for (let l = Math.floor(lo[2] / CL); l <= Math.floor(hi[2] / CL); l++) liste[w(i, NC[0]) + NC[0] * (w(j, NC[1]) + NC[1] * w(l, NC[2]))].push(voce); };
  const conc = [Z.citosol, Z.citosol, Z.psd, 0, Z.fessura][k];
  let mol;
  if (k === 3) { // vescicole nel bottone: la scena y ∈ [0,400) e z ∈ [−160,0) sono la tessera; sopra la membrana presinaptica
    // equilibrio in tessera periodica, poi restano solo le vescicole tutte sopra la membrana (sotto c'è la fessura)
    const R = ves[0].R, sopra = (m) => m.p[1] - R > yp(m.p[0], m.p[2] - 160) + 3;
    const liq = liquido({ seme: I.seme(ind, 'vita/sinapsi/vescicole'), scatola: [0, 0, 0, ...TL], specie: [{ n: 1, R }], phi: Z.vescicoleFrazione, passate: 40, periodico: true });
    const tutte0 = liq.molecole.length; liq.molecole = liq.molecole.filter(sopra);
    // aggancio (SNARE): sulla zona attiva una vescicola entro `aggancio` nm dalla membrana si porta a contatto
    let agg = 0; for (const m of liq.molecole) { const gap = m.p[1] - R - yp(m.p[0], m.p[2] - 160); if (Math.abs(m.p[0] - XC) < Z.zonaAttiva && gap < Z.aggancio) { m.p[1] -= gap - 3.2; agg++; } }
    resoconto.push(`vescicole: ${liq.molecole.length} di ${tutte0} (le altre attraversavano la membrana), agganciate ${agg}`); mol = liq.molecole;
  } else {
    // il citosol presinaptico nasce fra le vescicole (stesso riferimento: x e y uguali, z della fetta = z 136…160 della tessera delle vescicole)
    const Rv = ves[0].R, GV = 50, gv = new Map();
    for (const v of vescicole) if (v.p[2] + Rv > 130) { const k2 = `${Math.floor(v.p[0] / GV)},${Math.floor(v.p[1] / GV)}`; (gv.get(k2) ?? gv.set(k2, []).get(k2)).push(v); }
    const fuoriV = (p, r) => { const i0 = Math.floor(p[0] / GV), j0 = Math.floor(p[1] / GV);
      for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (const v of gv.get(`${i},${j}`) ?? []) if ((v.p[0] - p[0]) ** 2 + (v.p[1] - p[1]) ** 2 + (v.p[2] - 136 - p[2]) ** 2 <= (Rv + r + 0.5) ** 2) return false;
      return true; };
    const dentro = k === 4 ? (p, r) => p[1] - r > 0 && p[1] + r < TL[1] : k === 0 ? (p, r) => p[0] - r > 0 && p[0] + r < TL[0] && p[1] - r > 0 && p[1] + r < TL[1] && fuoriV(p, r) : () => true;
    const liq = liquido({ seme: I.seme(ind, `vita/sinapsi/liquido ${k}`), scatola: [0, 0, 0, ...TL], specie: sp.map((x) => ({ n: x.n, R: x.R })), phi: M.frazioneVolume(conc), passate: 40, periodico: k !== 4 && k !== 0, dentro });
    // la fessura: tessera alta 40 nm, la scena y ∈ [−20,20) → recettori in piedi sulla membrana postsinaptica (y ≈ −10)
    // i recettori AMPA restano dove PSD-95 li ancora (di fronte alla densità postsinaptica); fuori ne diffonde solo una parte [R: ≈ 10–20% extrasinaptici; quota LIBERO]
    if (k === 4) { let cr = 0; liq.molecole = liq.molecole.filter((m) => sp[m.s].forma !== 2 || Math.abs(m.p[0] - XC) < 240 || I.hashU(I.seme(ind, 'vita/sinapsi/recettori'), cr++, 1) < 0.15); }
    if (k === 4) for (const m of liq.molecole) if (sp[m.s].forma === 2) m.p[1] = 20 - 10 + 2.5 + 5.5; else if (sp[m.s].forma === 3) m.p[1] = 20;
    resoconto.push(`${['citosol pre', 'citosol post', 'PSD', '', 'fessura'][k]}: ${liq.molecole.length}, φ ${liq.phi.toFixed(3)}/${M.frazioneVolume(conc).toFixed(3)}`); mol = liq.molecole;
  }
  for (const m of mol) { const e = ext(sp[m.s]); metti(m.p.map((x) => x - e), m.p.map((x) => x + e), [...m.p, inizio[k] + m.s, ...m.q.map((x) => x - Math.floor(x)), 0]); }
  if (k === 1) { // actina F nella spina: filamenti rigidi (persistenza ≫ lunghezza), lunghezza dalla concentrazione
    const V = TL[0] * TL[1] * TL[2], Ltot = (Z.actinaSpina * 1e-24 * V) / (Z.actinaMassaPerNm * 1.66054e-24); let fatta = 0, f = 0;
    while (fatta < Ltot) { const sm = I.seme(ind, `vita/sinapsi/actina ${f++}`), L = Z.actinaLunghezza[0] + (Z.actinaLunghezza[1] - Z.actinaLunghezza[0]) * ((sm % 1000) / 1000);
      const { punti } = catena({ seme: sm, L, P: Z.actinaPersistenza, b: 5, scatola: [0, 0, 0, ...TL] }); fatta += L;
      for (let i = 1; i < punti.length; i++) { const a = punti[i - 1].map((x, c) => w(x, TL[c])), b = a.map((x, c) => x + punti[i][c] - punti[i - 1][c]), e = Z.actinaRaggio + 1;
        metti(a.map((x, c) => Math.min(x, b[c]) - e), a.map((x, c) => Math.max(x, b[c]) + e), [...a, -2, ...b, Z.actinaRaggio]); } }
    resoconto.push(`actina F: ${f} filamenti, ${Ltot.toFixed(0)} nm`);
  }
  const t = new Float32Array(NCEL * 4); liste.forEach((l, c) => { t[c * 4] = voci.length; t[c * 4 + 1] = l.length; for (const v of l) voci.push(v); }); testa = testa.concat(Array.from(t));
  if (k === 3) vescicole = mol;
}
let piuPiena = 0; for (let c = 0; c < testa.length / 4; c++) piuPiena = Math.max(piuPiena, testa[c * 4 + 1]);
if (piuPiena > 48) throw new Error(`cella con ${piuPiena} voci: il visore ne legge 48`);
const dati = {
  K: STRUTTURE.map(([, c]) => h(c)), S, C, TS, NS, seme: I.seme(ind, 'vita/sinapsi'),
  testo: `Una sinapsi eccitatoria, fetta attraverso il bottone presinaptico (sopra), la fessura di ${Z.fessuraLarga} nm e la spina dendritica (sotto). Le vescicole (${2 * Z.vescicolaRaggio} nm) sono un liquido che occupa il ${Z.vescicoleFrazione * 100}% del bottone; sulla zona attiva quelle più vicine si agganciano alla membrana. Recettori e coppie di adesione nella fessura; densità postsinaptica a ${Z.psd} g/L; actina F come filamenti rigidi. Colori illustrativi.`,
  leg: [...tutte.filter((x, i, a) => a.findIndex((y) => y.nome === x.nome) === i).map((x) => [x.nome, hex(x.tinta)]), ...STRUTTURE.filter(([n]) => n && n !== 'DNA')],
  citosol: { testa, voci: voci.flat().map((x) => Math.round(x * 1000) / 1000) },
};
writeFileSync(new URL('./vista_neurone.html', import.meta.url), assembla(readFileSync(new URL('./vista_neurone.modello.html', import.meta.url), 'utf8')).replace('__DATI__', JSON.stringify(dati)));
console.log(resoconto.join(' | '), `| voci ${voci.length}, cella più piena ${piuPiena}`);
if (!process.argv.includes('--niente-immagini')) {
  const require = createRequire(import.meta.url), { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const sole = process.argv.find((x) => x.startsWith('--vista='))?.slice(8);
  for (const [vista, nome] of [['paesaggio', '18_sinapsi_paesaggio.png'], ['vescicole', '19_sinapsi_vescicole.png'], ['fessura', '20_sinapsi_fessura.png'], ['psd', '21_sinapsi_psd.png']]) {
    if (sole && sole !== vista) continue;
    const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
    pg.on('console', (m) => { if (!m.text().includes('GL Driver')) console.log('pagina:', m.text()); });
    await pg.goto('file://' + new URL('./vista_neurone.html', import.meta.url).pathname + '?t=0.3#' + vista, { timeout: 900000 });
    await pg.waitForFunction('window.__pronto === true', null, { timeout: 900000 });
    await pg.screenshot({ path: process.argv.find((x) => x.startsWith('--uscita='))?.slice(9) ?? `research_notes/Vita/immagini/${nome}` }); console.log(nome); await pg.close();
  }
  await b.close();
}
