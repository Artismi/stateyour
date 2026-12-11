// cellula3d.mjs — LA FIBRA MUSCOLARE IN 3D (prototipo 22g, seconda parte): scrive strumenti/vista_cellula3d.html (WebGL2,
// raymarching di campi di distanza, girevole col mouse) e due immagini. La scena è la fibra calcolata da src/vita/istologia.js:
// reticolo delle miofibrille, mitocondri (stesse occupazioni, stesso hash), mitocondri sotto il sarcolemma, nuclei, capillari.
// Aggiunti solo come forma (dichiarati nel dossier): tubuli T e reticolo sarcoplasmatico con le triadi alle giunzioni A–I,
// globuli rossi a paracadute nei capillari, ondulazioni delle membrane. I colori sono illustrativi (le cellule vere sono quasi
// trasparenti): la luce e le forme sono fisiche, la tinta no.
// Uso: node strumenti/cellula3d.mjs [--niente-immagini]
import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as I from '../src/vita/istologia.js';
const ind = 'cosmo 1/prova istologia', um = 1e6, Lb = 24e-6;
const P = I.progettoMuscolo({ domanda: (0.35 / 22.414 / 60) * 1060, pO2c: (27 / 760) * 1.01325, T: 310.15 });
const S = I.sezioneMuscolo({ indirizzo: ind, progetto: P, a: 3e-3, b: 3e-3, finestra: [-6e-5, -6e-5, 6e-5, 6e-5] });
const f = S.fibre.reduce((b, x) => (Math.hypot(...x.sito) < Math.hypot(...b.sito) ? x : b));
const near = S.capillari.filter((c) => f.cella.some((v) => Math.hypot(v[0] - c.p[0], v[1] - c.p[1]) < 1e-7));
// il tratto di fibra attorno a un nucleo: si cerca il primo nucleo e si prende ±Lb/2 attorno
const N1 = I.internoFibra({ indirizzo: ind, fibra: f, progetto: P, capillari: near, z0: 0, z1: 60e-6, soloNuclei: true }).nuclei[0];
const zb0 = N1.p[2] - Lb / 2, zb1 = N1.p[2] + Lb / 2;
const In = I.internoFibra({ indirizzo: ind, fibra: f, progetto: P, capillari: near, z0: zb0 - 6e-6, z1: zb1 + 6e-6 });
const [cx, cy] = In.centro, loc = (x, y) => [(x - cx) * um, (y - cy) * um];
// reticolo: bit 0 miofibrilla, bit 1 vuoto dy=+1, bit 2 vuoto dy=−1
const p = In.passo, A = f.area, r0 = Math.sqrt(A) * 1.5, na = Math.ceil(r0 / p) + 1, nb = Math.ceil(r0 / ((p * Math.sqrt(3)) / 2)) + 1, LW = 2 * na + 1, LH = 2 * nb + 1, lat = new Uint8Array(LW * LH);
for (const [x, y] of In.miofibrille) { const jb = Math.round((y - cy) / ((p * Math.sqrt(3)) / 2)), ia = Math.round((x - cx) / p - (jb & 1) / 2); lat[(jb + nb) * LW + ia + na] |= 1; }
for (const v of In.vuoti) lat[(v[3] + nb) * LW + v[2] + na] |= v[4] > 0 ? 2 : 4;
// mitocondri sotto il sarcolemma: siti del perimetro (posizione) × fette in z (occupazione)
const per = In.perimetro, passo = In.passoPerimetro, kz0 = Math.floor((zb0 - 6e-6) / passo), NZ = Math.ceil((Lb + 12e-6) / passo) + 2, NS = per.length, occ = new Uint8Array(NS * NZ);
const indice = new Map(per.map((x, i) => [`${x[2]},${x[3]}`, i])), off = [], mm = [];
for (let e = 0, n = f.poligono.length; e < n; e++) { off.push(per.findIndex((x) => x[2] === e)); mm.push(per.filter((x) => x[2] === e).length); }
for (const m of In.mitocondri) if (m.tipo === 'subsarcolemmale') { const i = indice.get(`${m.sito[0]},${m.sito[1]}`), k = m.sito[2] - kz0; if (k >= 0 && k < NZ) occ[k * NS + i] = 1; }
const dati = {
  poly: f.poligono.map(([x, y]) => loc(x, y)), lat: Buffer.from(lat).toString('base64'), LW, LH, na, nb, p: p * um, rmf: In.raggioMiofibrilla * um, sarc: In.sarcomero * um,
  A: I.CATALOGO.sarcomero.filamentoSpesso * um, q: In.occupazione, ms: I.CATALOGO.mitocondrio.semiassi.map((x) => x * In.scalaMito * um), seme: I.seme(ind, `fibra/${f.id}`),
  siti: per.map((x) => loc(x[0], x[1])), occ: Buffer.from(occ).toString('base64'), NS, NZ, kz0, passo: passo * um, off, mm,
  nucleo: (() => { const c = [...loc(N1.p[0], N1.p[1]), N1.p[2] * um], l = Math.hypot(c[0], c[1]); return { c, t: N1.tangente, r: [c[0] / l, c[1] / l] }; })(), z0: zb0 * um, z1: zb1 * um, ns: I.CATALOGO.mionucleo.semiassi.map((x) => x * um),
  cap: near.map((c, i) => [...loc(...c.p), I.hashU(7, i, 1) < 0.7 ? 1 : 0, I.hashU(7, i, 2) * 6.283]), 
  numeri: { dFibra: P.dFibra * um, cap: P.densitaCapillari * 1e-6, Vv: P.VvMito, miofibrille: In.miofibrille.length, mito: In.mitocondri.length, nuclei: In.nuclei.length, sarc: In.sarcomero * um },
};
const modello = readFileSync(new URL('./vista_cellula3d.modello.html', import.meta.url), 'utf8');
const html = modello.replace('__DATI__', JSON.stringify(dati));
writeFileSync(new URL('./vista_cellula3d.html', import.meta.url), html);
console.log('vista_cellula3d.html', `${dati.poly.length} vertici, ${In.miofibrille.length} miofibrille, ${In.mitocondri.length} mitocondri, ${In.nuclei.length} nuclei, ${near.length} capillari`);
if (!process.argv.includes('--niente-immagini')) {
  const require = createRequire(import.meta.url), { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [vista, nome] of [['nucleo', '8_cellula_3d_nucleo.png'], ['vicino', '9_cellula_3d_vicino.png'], ['panoramica', '10_cellula_3d_fibra.png']]) {
    const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
    pg.on('console', (m) => console.log('pagina:', m.text()));
    await pg.goto('file://' + new URL('./vista_cellula3d.html', import.meta.url).pathname + '?t=0.06#' + vista);
    await pg.waitForFunction('window.__pronto === true', null, { timeout: 600000 });
    await pg.screenshot({ path: `research_notes/Vita/immagini/${nome}` }); console.log(nome); await pg.close();
  }
  await b.close();
}
