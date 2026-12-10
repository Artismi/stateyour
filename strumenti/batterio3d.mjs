// batterio3d.mjs — DENTRO IL BATTERIO, A SCALA MOLECOLARE (prototipo 22h). Scrive strumenti/vista_batterio.html e due
// immagini. Un procariote gram-negativo (del tipo di E. coli): membrana esterna con porine e lipopolisaccaride,
// periplasma con il peptidoglicano, membrana interna con trasportatori e ATP sintasi, citoplasma affollato di ribosomi,
// nucleoide con il DNA. Le proteine solubili sono un liquido di sfere dure agitato (src/vita/citosol.js); il DNA è una
// catena semiflessibile con la sua persistenza (catena()). Numeri in src/vita/molecole.js; colori illustrativi.
// Uso: node strumenti/batterio3d.mjs [--niente-immagini] [--vista=…] [--uscita=…]
import { assembla } from './visore_comune.mjs';
import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as I from '../src/vita/istologia.js';
import * as M from '../src/vita/molecole.js';
import { liquido, catena } from '../src/vita/citosol.js';
const ind = 'cosmo 1/prova batterio';
const hex = (c) => '#' + c.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255);
// tavolozza per famiglie: traduzione magenta/viola, enzimi arancio-rosa, nucleoide ciano, periplasma viola
const PALETTA = { 'ribosoma 70S': '#e02aff', 'fattore di allungamento EF-Tu': '#ff6a3d', 'RNA polimerasi': '#ff2a3d', 'GroEL (chaperonina)': '#18e0d0',
  'gliceraldeide-3-fosfato deidrogenasi': '#ff3d9a', 'enolasi': '#ff9a2a', 'altre': '#5f7d8a', 'proteine del nucleoide (HU, Fis)': '#6af5ff',
  'proteine leganti (MalE, OppA)': '#a64dff', 'DegP / Skp': '#6a4dff' };
const STRUTTURE = [['membrana esterna', '#ffd9a8'], ['porine', '#3d8bff'], ['lipopolisaccaride', '#2ae0ff'], ['peptidoglicano', '#9fe05f'],
  ['membrana interna', '#ffb36b'], ['trasportatori', '#1ad7ff'], ['ATP sintasi', '#ff2a2a'], ['DNA', '#ffc62a'], ['flagello (motore, uncino, filamento)', '#ff3df0']];
const prepara = (lista) => { const tot = lista.reduce((s, x) => s + x.quota / x.M, 0);
  return lista.map((x) => ({ ...x, n: x.quota / x.M / tot, r: M.raggioProteina(x.M / x.sub), R: M.raggioProteina(x.M), tinta: h(PALETTA[x.nome]) })); };
const cit = prepara(M.CITOPLASMA_BATTERIO), nuc = prepara(M.NUCLEOIDE_BATTERIO), per = prepara(M.PERIPLASMA_BATTERIO);
const tutte = [...cit, ...nuc, ...per], S = tutte.map((x) => [x.r, x.sub, 0, 0]), C = tutte.map((x) => x.tinta);
while (S.length < 16) { S.push([1, 1, 1, 0]); C.push([0.5, 0.5, 0.5]); }
// tessere periodiche di liquido (come molecole3d.mjs); il DNA entra nella tessera del nucleoide come segmenti
const TL = [600, 200, 24], CL = 4, NC = TL.map((x) => Math.round(x / CL)), NCEL = NC[0] * NC[1] * NC[2];
const ext = (x) => x.r * (x.sub === 1 ? 1 : x.sub === 2 ? 1.85 : 2) + 0.7 + 0.3;
const B = M.BATTERIO, insiemi = [[cit, 0, M.frazioneVolume(B.citoplasma)], [nuc, cit.length, M.frazioneVolume(B.nucleoide)], [per, cit.length + nuc.length, M.frazioneVolume(B.periplasma)]];
const testa = new Float32Array(NCEL * 3 * 4), voci = [], resoconto = [];
const w = (v, n) => ((v % n) + n) % n;
const metti = (liste, lo, hi, voce) => { for (let i = Math.floor(lo[0] / CL); i <= Math.floor(hi[0] / CL); i++) for (let j = Math.floor(lo[1] / CL); j <= Math.floor(hi[1] / CL); j++) for (let l = Math.floor(lo[2] / CL); l <= Math.floor(hi[2] / CL); l++)
  liste[w(i, NC[0]) + NC[0] * (w(j, NC[1]) + NC[1] * w(l, NC[2]))].push(voce); };
for (const [k, [sp, s0, phi]] of insiemi.entries()) {
  const liq = liquido({ seme: I.seme(ind, `vita/batterio/liquido ${k}`), scatola: [0, 0, 0, ...TL], specie: sp.map((x) => ({ n: x.n, R: x.R })), phi, passate: 40, periodico: true });
  resoconto.push(`${['citoplasma', 'nucleoide', 'periplasma'][k]}: ${liq.molecole.length} molecole, φ ${liq.phi.toFixed(3)}/${phi.toFixed(3)}`);
  const liste = Array.from({ length: NCEL }, () => []);
  for (const m of liq.molecole) { const e = ext(sp[m.s]); metti(liste, m.p.map((x) => x - e), m.p.map((x) => x + e), [...m.p, s0 + m.s, ...m.q.map((x) => x - Math.floor(x)), 0]); }
  if (k === 1) { // DNA: lunghezza dalla concentrazione nel nucleoide; la catena attraversa la tessera periodica
    const V = TL[0] * TL[1] * TL[2], L = (B.dnaNucleoide * 1e-24 * V) / (B.dnaMassaPerNm * 1.66054e-24);
    const { punti } = catena({ seme: I.seme(ind, 'vita/batterio/DNA'), L, P: B.dnaPersistenza, b: 2.5, scatola: [0, 0, 0, ...TL] });
    for (let i = 1; i < punti.length; i++) { const a = punti[i - 1].map((x, c) => w(x, TL[c])), b = a.map((x, c) => x + punti[i][c] - punti[i - 1][c]), e = 1.6;
      metti(liste, a.map((x, c) => Math.min(x, b[c]) - e), a.map((x, c) => Math.max(x, b[c]) + e), [...a, -1, ...b, 0]); }
    resoconto.push(`DNA ${L.toFixed(0)} nm per tessera (${B.dnaNucleoide} g/L, persistenza ${B.dnaPersistenza} nm)`);
  }
  liste.forEach((l, c) => { const q = (k * NCEL + c) * 4; testa[q] = voci.length; testa[q + 1] = l.length; for (const v of l) voci.push(v); });
}
let piuPiena = 0; for (let c = 0; c < NCEL * 3; c++) piuPiena = Math.max(piuPiena, testa[c * 4 + 1]);
if (piuPiena > 48) throw new Error(`cella con ${piuPiena} voci: il visore ne legge 48`);
const dati = {
  K: STRUTTURE.map(([, c]) => h(c)), S, C, seme: I.seme(ind, 'vita/batterio'),
  testo: `Un batterio gram-negativo (del tipo di E. coli), fetta di 200 nm attraverso l'involucro. Citoplasma ${B.citoplasma} g/L di macromolecole, un terzo della massa nei ribosomi; periplasma di ${B.periplasmaSpessore} nm con il peptidoglicano; nucleoide senza membrana, con il DNA come catena semiflessibile (persistenza ${B.dnaPersistenza} nm). Posizioni dal liquido agitato, non messe a mano. Colori illustrativi.`,
  leg: [...tutte.filter((x, i, a) => a.findIndex((y) => y.nome === x.nome) === i).map((x) => [x.nome, hex(x.tinta)]), ...STRUTTURE],
  citosol: { testa: Array.from(testa), voci: voci.flat().map((x) => Math.round(x * 1000) / 1000) },
};
const html = assembla(readFileSync(new URL('./vista_batterio.modello.html', import.meta.url), 'utf8')).replace('__DATI__', JSON.stringify(dati))
  .replace('__TL__', TL.map((x) => x.toFixed(1)).join(',')).replace('__CL__', CL.toFixed(1)).replace('__NC__', NC.join(','));
writeFileSync(new URL('./vista_batterio.html', import.meta.url), html);
console.log(resoconto.join(' | '), `| voci ${voci.length}, cella più piena ${piuPiena}`);
if (!process.argv.includes('--niente-immagini')) {
  const require = createRequire(import.meta.url), { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const sole = process.argv.find((x) => x.startsWith('--vista='))?.slice(8);
  for (const [vista, nome] of [['paesaggio', '15_batterio_paesaggio.png'], ['involucro', '16_batterio_involucro.png'], ['nucleoide', '17_batterio_nucleoide.png'], ['flagello', '40_batterio_flagello.png']]) {
    if (sole && sole !== vista) continue;
    const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
    pg.on('console', (m) => { if (!m.text().includes('GL Driver')) console.log('pagina:', m.text()); });
    await pg.goto('file://' + new URL('./vista_batterio.html', import.meta.url).pathname + '?t=0.3#' + vista, { timeout: 900000 });
    await pg.waitForFunction('window.__pronto === true', null, { timeout: 900000 });
    await pg.screenshot({ path: process.argv.find((x) => x.startsWith('--uscita='))?.slice(9) ?? `research_notes/Vita/immagini/${nome}` }); console.log(nome); await pg.close();
  }
  await b.close();
}
