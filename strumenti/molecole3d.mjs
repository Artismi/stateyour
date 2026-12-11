// molecole3d.mjs — DENTRO LA FIBRA, A SCALA MOLECOLARE (prototipo 22g, terza parte). Scrive strumenti/vista_molecole.html
// (WebGL2, campi di distanza) e tre immagini. Una fetta di 200 nm sotto il sarcolemma della fibra del modello:
// membrana con caveole e proteine, lamina basale, mitocondrio (creste, ATP sintasi, matrice), reticolo sarcoplasmatico,
// microtubulo, glicogeno, ribosomi, il reticolo dei filamenti della miofibrilla, e le proteine solubili alle loro
// concentrazioni (src/vita/molecole.js). Posizioni dalle serie con nome (seme dell'indirizzo); i colori sono
// illustrativi, come in tutte le tavole molecolari: alla scala del nm non c'è colore.
// Uso: node strumenti/molecole3d.mjs [--niente-immagini]
import { assembla } from './visore_comune.mjs';
import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as I from '../src/vita/istologia.js';
import * as M from '../src/vita/molecole.js';
import { liquido } from '../src/vita/citosol.js';
const ind = 'cosmo 1/prova istologia', nm = 1e9;
const hex = (c) => '#' + c.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
// lato della cella: il più piccolo che contiene la molecola più grande senza tagliarla
const lato = (sp) => 2 * Math.max(...sp.map((x) => M.raggioProteina(x.M / x.sub) * (x.sub === 1 ? 1 : x.sub === 2 ? 1.85 : 2)));
const Ls = lato(M.SARCOPLASMA), Lm = lato(M.MATRICE);
const fs = M.riempimento(M.SARCOPLASMA, M.CONCENTRAZIONE.sarcoplasma, Ls, 3), fm = M.riempimento(M.MATRICE, M.CONCENTRAZIONE.matrice, Lm, 3);
// liquido interstiziale: ≈ metà delle proteine del plasma (≈70 g/L) [R]
const fe = M.riempimento(M.SARCOPLASMA, 30, Ls, 3);
// tavolozza in falso colore, per famiglie di funzione (come una pellicola infrarossa: rossi e magenta accesi su ombre
// blu petrolio). Glicolisi: magenta → arancio; tamponi d'energia: rosso eme e acquamarina; matrice: viola e ultravioletto
const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255);
const PALETTA = { 'mioglobina': '#ff2a3d', 'creatina chinasi': '#18e0d0', 'gliceraldeide-3-fosfato deidrogenasi': '#ff3d9a', 'aldolasi': '#ff6a3d',
  'enolasi': '#ff9a2a', 'piruvato chinasi': '#e02aff', 'lattato deidrogenasi': '#ff4f6e', 'glicogeno fosforilasi': '#ffc62a', 'parvalbumina': '#6af5ff',
  'altre': '#5f7d8a', 'citrato sintasi': '#a64dff', 'malato deidrogenasi': '#6a4dff', 'aconitasi': '#d27dff', 'piruvato deidrogenasi (frammenti)': '#4d6aff' };
for (const x of [...fs.specie, ...fm.specie, ...fe.specie]) if (PALETTA[x.nome]) x.tinta = h(PALETTA[x.nome]);
// strutture: [nome, colore]; l'ordine è il materiale 1..17 del visore
const STRUTTURE = [['doppio strato lipidico', '#ffd9a8'], ['proteine di membrana', '#3d8bff'], ['lamina basale', '#2f7f7a'], ['caveolina', '#2ae0ff'],
  ['miosina: fusto', '#a3164f'], ['miosina: teste', '#ff2f7a'], ['actina', '#fff0c0'], ['tropomiosina', '#2affa0'], ['troponina', '#ff8a1a'],
  ['tubulina (microtubulo)', '#9fc3d6'], ['glicogeno', '#ffe27a'], ['ribosoma', '#8a5cff'], ['membrane del mitocondrio', '#ffb36b'], ['ATP sintasi', '#ff2a2a'],
  ['reticolo sarcoplasmatico', '#5fe0b0'], ['pompa SERCA', '#1ad7ff'], ['calsequestrina', '#ffa02a']];
const tutte = [...fs.specie, ...fm.specie];
let cum = 0; const S = [], C = [];
for (const [k, x] of tutte.entries()) { if (k === fs.specie.length) cum = 0; cum += x.n; S.push([x.r, x.sub, Math.min(1, cum + (k === fs.specie.length - 1 || k === tutte.length - 1 ? 1e-6 : 0)), 0]); C.push(x.tinta); }
while (S.length < 16) { S.push([1, 1, 1, 0]); C.push([0.5, 0.5, 0.5]); }
// glicogeno: frazione di volume dei granuli [R: 1–2% del volume della fibra]; ribosomi: pochi nella fibra adulta [LIBERO]
const Lg = 70, rg = (M.NANO.glicogeno * nm) / 2, phiG = 0.015, pG = (phiG * Lg ** 3) / ((4 / 3) * Math.PI * rg ** 3);
const rib = [M.raggioProteina(2.8e6), M.raggioProteina(1.5e6)]; // subunità 60S e 40S, raggio minimo di Erickson
const a = ((2 * M.NANO.d10) / Math.sqrt(3)) * nm;
const dati = {
  K: STRUTTURE.map(([, c]) => h(c)), S, C, F: [Ls, fs.p, Lm, fm.p], E: fe.p, G: [Lg, pG, rg, 0.04], rib, a, seme: I.seme(ind, 'vita/molecole'),
  testo: `Una fetta di 200 nm sotto il sarcolemma. Proteine solubili: ${M.CONCENTRAZIONE.sarcoplasma} g/L → __PHI0__ del volume, quasi tutte enzimi della glicolisi e mioglobina; matrice del mitocondrio __PHI1__. Le posizioni non sono messe a mano: sono un liquido di sfere dure agitato finché urti e vuoti si equilibrano. Filamenti a passo ${a.toFixed(1).replace('.', ',')} nm. Raggi dalla massa (Erickson). Proteine solubili mostrate nei primi 20 nm della fetta (oltre, il citosol è opaco). Moto browniano rallentato; colori illustrativi.`,
  leg: [...fs.specie.map((x) => [x.nome, hex(x.tinta)]), ...fm.specie.map((x) => [x.nome + ' (matrice)', hex(x.tinta)]),
    ...STRUTTURE],
};
// proteine solubili come liquido: tessere periodiche (200×200×24 nm) di sfere dure agitate (src/vita/citosol.js);
// raggio d'urto = raggio dell'oligomero intero (Erickson), φ dalla concentrazione. Il visore cerca in celle di 4 nm.
const TL = [200, 200, 24], CL = 4, NC = TL.map((x) => Math.round(x / CL)), NCEL = NC[0] * NC[1] * NC[2];
const ext = (x) => x.r * (x.sub === 1 ? 1 : x.sub === 2 ? 1.85 : 2) + 0.7 + 0.3; // ingombro disegnato + grani + moto
const insiemi = [[fs.specie, 0, fs.phi], [fm.specie, fs.specie.length, fm.phi], [fe.specie, 0, M.frazioneVolume(30)]]; // sarcoplasma, matrice, interstizio
const testa = new Float32Array(NCEL * 3 * 4), voci = [], resoconto = [];
for (const [k, [sp, s0, phi]] of insiemi.entries()) {
  const liq = liquido({ seme: I.seme(ind, `vita/molecole/citosol ${k}`), scatola: [0, 0, 0, ...TL], specie: sp.map((x) => ({ n: x.n, R: x.R })), phi, passate: 40, periodico: true });
  dati.testo = dati.testo.replace(`__PHI${k}__`, `${(liq.phi * 100).toFixed(1).replace('.', ',')}% (attesa ${(phi * 100).toFixed(1).replace('.', ',')}%)`);
  resoconto.push(`${liq.molecole.length} molecole, φ ${liq.phi.toFixed(3)}/${phi.toFixed(3)}, mancate ${liq.mancate}`);
  const liste = Array.from({ length: NCEL }, () => []);
  for (const m of liq.molecole) { const e = ext(sp[m.s]);
    for (let i = Math.floor((m.p[0] - e) / CL); i <= Math.floor((m.p[0] + e) / CL); i++) for (let j = Math.floor((m.p[1] - e) / CL); j <= Math.floor((m.p[1] + e) / CL); j++) for (let l = Math.floor((m.p[2] - e) / CL); l <= Math.floor((m.p[2] + e) / CL); l++) {
      const w = (v, n) => ((v % n) + n) % n; liste[w(i, NC[0]) + NC[0] * (w(j, NC[1]) + NC[1] * w(l, NC[2]))].push(m); } }
  liste.forEach((l, c) => { const h = (k * NCEL + c) * 4; testa[h] = voci.length; testa[h + 1] = l.length; for (const m of l) voci.push([...m.p, s0 + m.s, ...m.q.map((x) => x - Math.floor(x)), 0]); });
}
const piuPiena = Math.max(...Array.from({ length: NCEL * 3 }, (_, c) => testa[c * 4 + 1]));
if (piuPiena > 48) throw new Error(`cella con ${piuPiena} voci: il visore ne legge 48`);
dati.citosol = { TL, CL, NC, testa: Array.from(testa), voci: voci.flat().map((x) => Math.round(x * 1000) / 1000) };
const html = assembla(readFileSync(new URL('./vista_molecole.modello.html', import.meta.url), 'utf8')).replace('__DATI__', JSON.stringify(dati)).replace('__TL__', TL.map((x) => x.toFixed(1)).join(',')).replace('__CL__', CL.toFixed(1)).replace('__NC__', NC.join(','));
writeFileSync(new URL('./vista_molecole.html', import.meta.url), html);
console.log(resoconto.join(' | '), `| voci ${voci.length}, cella più piena ${piuPiena}`);
console.log(`L ${Ls.toFixed(1)}/${Lm.toFixed(1)} nm, p ${fs.p.toFixed(2)}/${fm.p.toFixed(2)}, φ ${fs.realizzata.toFixed(3)}/${fs.phi.toFixed(3)} e ${fm.realizzata.toFixed(3)}/${fm.phi.toFixed(3)}, glicogeno p ${pG.toFixed(2)}, a ${a.toFixed(1)} nm`);
if (!process.argv.includes('--niente-immagini')) {
  const require = createRequire(import.meta.url), { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const sole = process.argv.find((x) => x.startsWith('--vista='))?.slice(8);
  for (const [vista, nome] of [['paesaggio', '11_molecole_paesaggio.png'], ['filamenti', '12_molecole_filamenti.png'], ['mitocondrio', '13_molecole_mitocondrio.png']]) {
    if (sole && sole !== vista) continue;
    const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
    pg.on('console', (m) => console.log('pagina:', m.text()));
    await pg.goto('file://' + new URL('./vista_molecole.html', import.meta.url).pathname + '?t=0.3#' + vista, { timeout: 900000 });
    await pg.waitForFunction('window.__pronto === true', null, { timeout: 900000 });
    await pg.screenshot({ path: process.argv.find((x) => x.startsWith('--uscita='))?.slice(9) ?? `research_notes/Vita/immagini/${nome}` }); console.log(nome); await pg.close();
  }
  await b.close();
}
