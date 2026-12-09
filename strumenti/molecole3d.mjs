// molecole3d.mjs — DENTRO LA FIBRA, A SCALA MOLECOLARE (prototipo 22g, terza parte). Scrive strumenti/vista_molecole.html
// (WebGL2, campi di distanza) e tre immagini. Una fetta di 200 nm sotto il sarcolemma della fibra del modello:
// membrana con caveole e proteine, lamina basale, mitocondrio (creste, ATP sintasi, matrice), reticolo sarcoplasmatico,
// microtubulo, glicogeno, ribosomi, il reticolo dei filamenti della miofibrilla, e le proteine solubili alle loro
// concentrazioni (src/vita/molecole.js). Posizioni dalle serie con nome (seme dell'indirizzo); i colori sono
// illustrativi, come in tutte le tavole molecolari: alla scala del nm non c'è colore.
// Uso: node strumenti/molecole3d.mjs [--niente-immagini]
import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as I from '../src/vita/istologia.js';
import * as M from '../src/vita/molecole.js';
const ind = 'cosmo 1/prova istologia', nm = 1e9;
const hex = (c) => '#' + c.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
// lato della cella: il più piccolo che contiene la molecola più grande senza tagliarla
const lato = (sp) => 2 * Math.max(...sp.map((x) => M.raggioProteina(x.M / x.sub) * (x.sub === 1 ? 1 : x.sub === 2 ? 1.85 : 2)));
const Ls = lato(M.SARCOPLASMA), Lm = lato(M.MATRICE);
const fs = M.riempimento(M.SARCOPLASMA, M.CONCENTRAZIONE.sarcoplasma, Ls, 3), fm = M.riempimento(M.MATRICE, M.CONCENTRAZIONE.matrice, Lm, 3);
// liquido interstiziale: ≈ metà delle proteine del plasma (≈70 g/L) [R]
const fe = M.riempimento(M.SARCOPLASMA, 30, Ls, 3);
const tutte = [...fs.specie, ...fm.specie];
let cum = 0; const S = [], C = [];
for (const [k, x] of tutte.entries()) { if (k === fs.specie.length) cum = 0; cum += x.n; S.push([x.r, x.sub, Math.min(1, cum + (k === fs.specie.length - 1 || k === tutte.length - 1 ? 1e-6 : 0)), 0]); C.push(x.tinta); }
while (S.length < 16) { S.push([1, 1, 1, 0]); C.push([0.5, 0.5, 0.5]); }
// glicogeno: frazione di volume dei granuli [R: 1–2% del volume della fibra]; ribosomi: pochi nella fibra adulta [LIBERO]
const Lg = 70, rg = (M.NANO.glicogeno * nm) / 2, phiG = 0.015, pG = (phiG * Lg ** 3) / ((4 / 3) * Math.PI * rg ** 3);
const rib = [M.raggioProteina(2.8e6), M.raggioProteina(1.5e6)]; // subunità 60S e 40S, raggio minimo di Erickson
const a = ((2 * M.NANO.d10) / Math.sqrt(3)) * nm;
const dati = {
  S, C, F: [Ls, fs.p, Lm, fm.p], E: fe.p, G: [Lg, pG, rg, 0.04], rib, a, seme: I.seme(ind, 'vita/molecole'),
  testo: `Una fetta di 200 nm sotto il sarcolemma. Proteine solubili: ${M.CONCENTRAZIONE.sarcoplasma} g/L → ${(fs.realizzata * 100).toFixed(1).replace('.', ',')}% del volume (attesa ${(fs.phi * 100).toFixed(1).replace('.', ',')}%), quasi tutte enzimi della glicolisi e mioglobina; matrice del mitocondrio ${(fm.realizzata * 100).toFixed(0)}% (attesa ${(fm.phi * 100).toFixed(0)}%). Filamenti a passo ${a.toFixed(1).replace('.', ',')} nm. Raggi dalla massa (Erickson). Proteine solubili mostrate nei primi 20 nm della fetta (oltre, il citosol è opaco). Moto browniano rallentato e contenuto; colori illustrativi.`,
  leg: [...fs.specie.map((x) => [x.nome, hex(x.tinta)]), ...fm.specie.map((x) => [x.nome + ' (matrice)', hex(x.tinta)]),
    ['doppio strato lipidico', '#c7a86b'], ['proteine di membrana', '#5973f2'], ['caveolina', '#269eb3'], ['lamina basale', '#9e994d'],
    ['miosina: fusto', '#8c2e52'], ['miosina: teste', '#db406b'], ['actina', '#d1c773'], ['tropomiosina', '#4db859'], ['troponina', '#f28026'],
    ['tubulina (microtubulo)', '#6b7079'], ['glicogeno', '#f2b840'], ['ribosoma', '#734dd9'], ['membrane del mitocondrio', '#b39973'], ['ATP sintasi', '#f24d4d'],
    ['reticolo sarcoplasmatico', '#99bf8c'], ['pompa SERCA', '#40cc8c'], ['calsequestrina', '#f28c33']],
};
const html = readFileSync(new URL('./vista_molecole.modello.html', import.meta.url), 'utf8').replace('__DATI__', JSON.stringify(dati));
writeFileSync(new URL('./vista_molecole.html', import.meta.url), html);
console.log(`L ${Ls.toFixed(1)}/${Lm.toFixed(1)} nm, p ${fs.p.toFixed(2)}/${fm.p.toFixed(2)}, φ ${fs.realizzata.toFixed(3)}/${fs.phi.toFixed(3)} e ${fm.realizzata.toFixed(3)}/${fm.phi.toFixed(3)}, glicogeno p ${pG.toFixed(2)}, a ${a.toFixed(1)} nm`);
if (!process.argv.includes('--niente-immagini')) {
  const require = createRequire(import.meta.url), { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const sole = process.argv.find((x) => x.startsWith('--vista='))?.slice(8);
  for (const [vista, nome] of [['paesaggio', '11_molecole_paesaggio.png'], ['filamenti', '12_molecole_filamenti.png'], ['mitocondrio', '13_molecole_mitocondrio.png']]) {
    if (sole && sole !== vista) continue;
    const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
    pg.on('console', (m) => console.log('pagina:', m.text()));
    await pg.goto('file://' + new URL('./vista_molecole.html', import.meta.url).pathname + '?t=0.3#' + vista);
    await pg.waitForFunction('window.__pronto === true', null, { timeout: 900000 });
    await pg.screenshot({ path: process.argv.find((x) => x.startsWith('--uscita='))?.slice(9) ?? `research_notes/Vita/immagini/${nome}` }); console.log(nome); await pg.close();
  }
  await b.close();
}
