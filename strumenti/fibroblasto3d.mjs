// fibroblasto3d.mjs — IL FIBROBLASTO E LA MATRICE DEL CONNETTIVO A SCALA MOLECOLARE (prototipo 22h). Scrive
// strumenti/vista_fibroblasto.html (non versionata: pesante) e tre immagini. Sopra la cellula (citosol, una cisterna del
// reticolo ruvido con i ribosomi), sotto la matrice: fibrille di collagene parallele (sezione = liquido di dischi;
// bande dall'assemblaggio sfalsato, bandeCollagene()), acido ialuronico (catena molto flessibile), proteine filtrate.
import { assembla } from './visore_comune.mjs';
import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as I from '../src/vita/istologia.js';
import * as M from '../src/vita/molecole.js';
import { liquido, catena } from '../src/vita/citosol.js';
const ind = 'cosmo 1/prova connettivo', Z = M.CONNETTIVO, bande = M.bandeCollagene();
const hex = (c) => '#' + c.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255);
const PALETTA = { 'actina G': '#fff0c0', 'tubulina (dimeri)': '#9fc3d6', 'gliceraldeide-3-fosfato deidrogenasi': '#ff3d9a', 'vimentina (tetrameri)': '#ff9a2a', 'altre': '#5f7d8a',
  'HSP47': '#18e0d0', 'PDI': '#6af5ff', 'prolil 4-idrossilasi': '#e02aff', 'BiP': '#a64dff', 'albumina': '#ffc62a', 'fibronectina (dimeri)': '#ff2a3d', 'decorina': '#3dff8b' };
const STRUTTURE = [['membrana plasmatica', '#ffd9a8'], ['membrana del reticolo', '#ffb36b'], ['ribosomi del reticolo', '#e02aff'], ['', '#888888'], ['', '#888888'], ['', '#888888'],
  ['', '#888888'], ['', '#888888'], ['', '#888888'], ['collagene: sovrapposizione', '#ffe9d2'], ['collagene: vuoto', '#f2b48c'], ['acido ialuronico', '#2ae0ff']];
const prepara = (lista) => { const tot = lista.reduce((s, x) => s + x.quota / x.M, 0);
  return lista.map((x) => ({ ...x, n: x.quota / x.M / tot, r: M.raggioProteina(x.M / x.sub), R: M.raggioProteina(x.M), tinta: h(PALETTA[x.nome]), forma: 0 })); };
const cit = prepara(M.CITOSOL_FIBROBLASTO), lum = prepara(M.LUME_RE), mat = prepara(M.MATRICE_EXTRA), fib = [];
const elenco = [cit, lum, mat, fib]; let s0 = 0; const inizio = elenco.map((l) => { const a = s0; s0 += l.length; return a; });
const tutte = elenco.flat(), S = tutte.map((x) => [x.r, x.sub, 0, 0]), C = tutte.map((x) => x.tinta);
while (S.length < 24) { S.push([1, 1, 1, 0]); C.push([0.5, 0.5, 0.5]); }
const TES = [[[1200, 400, 24], 4], [[1200, 400, 24], 4], [[1200, 600, 24], 4], [[1200, 600, 400], 20]];
const ext = (x) => x.r * (x.sub === 1 ? 1 : x.sub === 2 ? 1.85 : 2) + 1;
const ym = (x, z) => 150 + 12 * Math.sin(x / 97 + z / 71) + 4 * Math.sin(x / 31 - z / 43 + 1);
const w = (v, n) => ((v % n) + n) % n, voci = [], resoconto = [], TS = [], NS = []; let testa = [];
for (const [k, sp] of elenco.entries()) {
  const [TL, CL] = TES[k], NC = TL.map((x) => Math.round(x / CL)), NCEL = NC[0] * NC[1] * NC[2]; TS[k] = [...TL, CL]; NS[k] = [...NC, testa.length / 4];
  const liste = Array.from({ length: NCEL }, () => []);
  const metti = (lo, hi, voce) => { for (let i = Math.floor(lo[0] / CL); i <= Math.floor(hi[0] / CL); i++) for (let j = Math.floor(lo[1] / CL); j <= Math.floor(hi[1] / CL); j++) for (let l = Math.floor(lo[2] / CL); l <= Math.floor(hi[2] / CL); l++) liste[w(i, NC[0]) + NC[0] * (w(j, NC[1]) + NC[1] * w(l, NC[2]))].push(voce); };
  const segmenti = (punti, tipo, r) => { for (let i = 1; i < punti.length; i++) { const a = punti[i - 1].map((x, c) => w(x, TL[c])), b = a.map((x, c) => x + punti[i][c] - punti[i - 1][c]), e = r + 1.5;
    metti(a.map((x, c) => Math.min(x, b[c]) - e), a.map((x, c) => Math.max(x, b[c]) + e), [...a, tipo, ...b, r]); } };
  if (k === 3) { // fibrille parallele a x: la sezione (y,z) è un liquido di dischi di raggi diversi
    const classi = 6, rr = Array.from({ length: classi }, (_, i) => Z.fibrillaRaggio[0] + ((Z.fibrillaRaggio[1] - Z.fibrillaRaggio[0]) * i) / (classi - 1));
    const liq = liquido({ seme: I.seme(ind, 'vita/connettivo/fibrille'), scatola: [0, 0, 0, TL[1], TL[2], 1], specie: rr.map((R) => ({ n: 1, R: R + 3 })), phi: Z.fibrilleFrazione, passate: 40, periodico: true, piano: true });
    // area occupata: φ del liquido di dischi è in volume della lastra; qui la scatola è spessa 1 nm, quindi il conto è per area
    let tenute = 0;
    for (const m of liq.molecole) { const y = m.p[0], z = m.p[1], R = rr[m.s]; // tessera y ↔ scena y mod 600: la membrana è a y ≈ 150 (±16)
      if (y + R > 150 - 16 - 8 && y - R < 150 + 20) continue; // attraverserebbe la membrana: resta fuori
      if (z + R + 4 > TL[2]) continue; // intera o assente: la tessera z ∈ [0,400) è la fetta z ∈ [−400,0), niente fibrille affettate dal piano z = 0
      tenute++; const punti = []; for (let x = 0; x <= TL[0]; x += 40) punti.push([x, y + 3 * Math.sin(x / 300 + m.q[0] * 6), z + 3 * Math.cos(x / 260 + m.q[1] * 6)]);
      segmenti(punti, -3, R); }
    resoconto.push(`fibrille: ${tenute} (sezione φ ${liq.phi.toFixed(2)}/${Z.fibrilleFrazione}), bande: vuoto ${bande.vuoto.toFixed(2)}, sovrapposizione ${bande.sovrapposizione.toFixed(2)}`);
  } else {
    const conc = [Z.citosol, Z.lume, Z.matrice][k];
    const liq = liquido({ seme: I.seme(ind, `vita/connettivo/liquido ${k}`), scatola: [0, 0, 0, ...TL], specie: sp.map((x) => ({ n: x.n, R: x.R })), phi: M.frazioneVolume(conc), passate: 40, periodico: true });
    for (const m of liq.molecole) { const e = ext(sp[m.s]); metti(m.p.map((x) => x - e), m.p.map((x) => x + e), [...m.p, inizio[k] + m.s, ...m.q.map((x) => x - Math.floor(x)), 0]); }
    resoconto.push(`${['citosol', 'lume del reticolo', 'matrice'][k]}: ${liq.molecole.length}, φ ${liq.phi.toFixed(3)}/${M.frazioneVolume(conc).toFixed(3)}`);
    if (k === 2) { const V = TL[0] * TL[1] * TL[2], L = (Z.ialuronico * 1e-24 * V) / (Z.ialuronicoMassaPerNm * 1.66054e-24);
      let fatta = 0, nc = 0; while (fatta < L) { const Lc = Math.min(Z.ialuronicoCatena, L - fatta); // catene da ≈1 MDa, sparse
        const { punti } = catena({ seme: I.seme(ind, `vita/connettivo/ialuronico ${nc++}`), L: Lc, P: Z.ialuronicoPersistenza, b: 1.5, scatola: [0, 0, 0, ...TL] }); segmenti(punti, -4, 0.45); fatta += Lc; }
      resoconto.push(`acido ialuronico ${nc} catene, ${L.toFixed(0)} nm (persistenza ${Z.ialuronicoPersistenza} nm)`); }
  }
  const t = new Float32Array(NCEL * 4); liste.forEach((l, c) => { t[c * 4] = voci.length; t[c * 4 + 1] = l.length; for (const v of l) voci.push(v); }); testa = testa.concat(Array.from(t));
}
let piuPiena = 0; for (let c = 0; c < testa.length / 4; c++) piuPiena = Math.max(piuPiena, testa[c * 4 + 1]);
if (piuPiena > 48) throw new Error(`cella con ${piuPiena} voci: il visore ne legge 48`);
const dati = {
  K: STRUTTURE.map(([, c]) => h(c)), S, C, TS, NS, rib: [M.raggioProteina(2.8e6), M.raggioProteina(1.5e6)], seme: I.seme(ind, 'vita/connettivo'),
  testo: `Il bordo di un fibroblasto (sopra) e la matrice che costruisce (sotto). Fibrille di collagene da ${2 * Z.fibrillaRaggio[0]}–${2 * Z.fibrillaRaggio[1]} nm: le bande nascono dalle molecole di ${Z.collageneLunghezza} nm sfalsate di ${Z.collagenePeriodo} nm (vuoto ${Math.round(bande.vuoto * 100)}%, sovrapposizione ${Math.round(bande.sovrapposizione * 100)}% del periodo). Acido ialuronico come catena flessibile (persistenza ${Z.ialuronicoPersistenza} nm); reticolo ruvido con i ribosomi. Colori illustrativi.`,
  leg: [...tutte.filter((x, i, a) => a.findIndex((y) => y.nome === x.nome) === i).map((x) => [x.nome, hex(x.tinta)]), ...STRUTTURE.filter(([n]) => n)],
  citosol: { testa, voci: voci.flat().map((x) => Math.round(x * 1000) / 1000) },
};
writeFileSync(new URL('./vista_fibroblasto.html', import.meta.url), assembla(readFileSync(new URL('./vista_fibroblasto.modello.html', import.meta.url), 'utf8')).replace('__DATI__', JSON.stringify(dati))
  .replaceAll('__D__', Z.collagenePeriodo.toFixed(1)).replaceAll('__V__', bande.vuoto.toFixed(4)).replace('__LR__', (Z.reLume / 2).toFixed(1)));
console.log(resoconto.join(' | '), `| voci ${voci.length}, cella più piena ${piuPiena}`);
if (!process.argv.includes('--niente-immagini')) {
  const require = createRequire(import.meta.url), { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const sole = process.argv.find((x) => x.startsWith('--vista='))?.slice(8);
  for (const [vista, nome] of [['paesaggio', '22_fibroblasto_paesaggio.png'], ['collagene', '23_fibroblasto_collagene.png'], ['reticolo', '24_fibroblasto_reticolo.png']]) {
    if (sole && sole !== vista) continue;
    const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
    pg.on('console', (m) => { if (!m.text().includes('GL Driver')) console.log('pagina:', m.text()); });
    await pg.goto('file://' + new URL('./vista_fibroblasto.html', import.meta.url).pathname + '?t=0.3#' + vista, { timeout: 900000 });
    await pg.waitForFunction('window.__pronto === true', null, { timeout: 900000 });
    await pg.screenshot({ path: process.argv.find((x) => x.startsWith('--uscita='))?.slice(9) ?? `research_notes/Vita/immagini/${nome}` }); console.log(nome); await pg.close();
  }
  await b.close();
}
