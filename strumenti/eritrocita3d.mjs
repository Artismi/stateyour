// eritrocita3d.mjs — IL GLOBULO ROSSO A SCALA MOLECOLARE (prototipo 22h). Scrive strumenti/vista_eritrocita.html (non
// versionata) e tre immagini. La membrana è parallela al taglio e la si guarda da dentro: sotto di essa la rete di
// spettrina. I nodi (complessi giunzionali con un corto filamento d'actina) sono un liquido di dischi nel piano; i vicini
// si legano con un tetramero di spettrina, catena semiflessibile lunga 200 nm tesa fra due nodi a ≈75 nm (ponte di una
// passeggiata vincolata). Banda 3 come liquido nella membrana; emoglobina a 330 g/L (a sinistra; a destra è tolta per
// scoprire la rete: spaccato dichiarato). Numeri in molecole.js (GLOBULO_ROSSO, ERITROCITA).
import { assembla } from './visore_comune.mjs';
import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as I from '../src/vita/istologia.js';
import * as M from '../src/vita/molecole.js';
import { liquido, catena } from '../src/vita/citosol.js';
const ind = 'cosmo 1/prova sangue', Z = M.GLOBULO_ROSSO, XH = 420;
const hex = (c) => '#' + c.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255);
const PALETTA = { 'emoglobina': '#ff2a3d', 'anidrasi carbonica': '#ff9a2a', 'altre': '#5f7d8a' };
const STRUTTURE = [['membrana', '#ffd9a8'], ['spettrina (α e β)', '#2ae0ff'], ['actina dei nodi', '#fff0c0'], ['banda 3', '#a64dff']];
const prepara = (lista) => { const tot = lista.reduce((s, x) => s + x.quota / x.M, 0);
  return lista.map((x) => ({ ...x, n: x.quota / x.M / tot, r: M.raggioProteina(x.M / x.sub), R: M.raggioProteina(x.M), tinta: h(PALETTA[x.nome]) })); };
const hb = prepara(M.ERITROCITA), elenco = [hb, [], []];
const S = hb.map((x) => [x.r, x.sub, 0, 0]), C = hb.map((x) => x.tinta);
while (S.length < 24) { S.push([1, 1, 1, 0]); C.push([0.5, 0.5, 0.5]); }
const TES = [[[600, 400, 64], 4], [[1200, 800, 64], 8], [[1200, 800, 64], 8]], TL = [1200, 800, 64];
const zm = (x, y) => -58 + 2.5 * Math.sin(x / 90 + y / 70) + 1.2 * Math.sin(x / 31 - y / 37);
const w = (v, n) => ((v % n) + n) % n, voci = [], resoconto = [], TS = [], NS = []; let testa = [];
const minimo = (d, L) => d - L * Math.round(d / L);
for (const k of [0, 1, 2]) {
  const [TLk, CL] = TES[k], NC = TLk.map((x) => Math.round(x / CL)), NCEL = NC[0] * NC[1] * NC[2]; TS[k] = [...TLk, CL]; NS[k] = [...NC, testa.length / 4];
  const liste = Array.from({ length: NCEL }, () => []);
  const metti = (lo, hi, voce) => { for (let i = Math.floor(lo[0] / CL); i <= Math.floor(hi[0] / CL); i++) for (let j = Math.floor(lo[1] / CL); j <= Math.floor(hi[1] / CL); j++) for (let l = Math.floor(lo[2] / CL); l <= Math.floor(hi[2] / CL); l++) liste[w(i, NC[0]) + NC[0] * (w(j, NC[1]) + NC[1] * w(l, NC[2]))].push(voce); };
  const segmenti = (punti, tipo, r) => { for (let i = 1; i < punti.length; i++) { const a = punti[i - 1].map((x, c) => w(x, TL[c])), b = a.map((x, c) => x + punti[i][c] - punti[i - 1][c]), e = r + 3;
    metti(a.map((x, c) => Math.min(x, b[c]) - e), a.map((x, c) => Math.max(x, b[c]) + e), [...a, tipo, ...b, r]); } };
  if (k === 0) { const liq = liquido({ seme: I.seme(ind, 'vita/sangue/emoglobina'), scatola: [0, 0, 0, ...TES[0][0]], specie: hb.map((x) => ({ n: x.n, R: x.R })), phi: M.frazioneVolume(Z.emoglobina), passate: 40, periodico: true });
    for (const m of liq.molecole) { const e = hb[m.s].r * 2 + 1; metti(m.p.map((x) => x - e), m.p.map((x) => x + e), [...m.p, m.s, ...m.q.map((x) => x - Math.floor(x)), 0]); }
    resoconto.push(`emoglobina: ${liq.molecole.length}, φ ${liq.phi.toFixed(3)}/${M.frazioneVolume(Z.emoglobina).toFixed(3)}`); }
  if (k === 2) { // la rete: nodi come liquido di dischi nel piano (x,y), densità di un reticolo triangolare di passo a
    const a = Z.nodiDistanza, rho = 2 / (Math.sqrt(3) * a * a), Rn = 0.42 * a, phi = rho * Math.PI * Rn * Rn; // Rn: ingombro del nodo [LIBERO]
    const liq = liquido({ seme: I.seme(ind, 'vita/sangue/nodi'), scatola: [0, 0, 0, TL[0], TL[1], 1], specie: [{ n: 1, R: Rn }], phi, passate: 60, periodico: true, piano: true });
    const nodi = liq.molecole.map((m) => [m.p[0], m.p[1], -36 + 6 * (m.q[0] - 0.5)]), legami = [];
    for (let i = 0; i < nodi.length; i++) for (let j = i + 1; j < nodi.length; j++) { const dx = minimo(nodi[j][0] - nodi[i][0], TL[0]), dy = minimo(nodi[j][1] - nodi[i][1], TL[1]); if (Math.hypot(dx, dy) < 1.35 * a) legami.push([i, j, dx, dy]); }
    const grado = new Array(nodi.length).fill(0); for (const [i, j] of legami) { grado[i]++; grado[j]++; }
    const ist = {}; for (const g of grado) ist[g] = (ist[g] ?? 0) + 1;
    for (const [n, nd] of nodi.entries()) { const an = liq.molecole[n].q[1] * 6.283; // actina del nodo: corto filamento quasi parallelo alla membrana
      segmenti([[nd[0] - 0.5 * Z.actinaCorta * Math.cos(an), nd[1] - 0.5 * Z.actinaCorta * Math.sin(an), nd[2] + TL[2]], [nd[0] + 0.5 * Z.actinaCorta * Math.cos(an), nd[1] + 0.5 * Z.actinaCorta * Math.sin(an), nd[2] + 2 + TL[2]]], -2, 3.5); }
    let c = 0; for (const [i, j, dx, dy] of legami) { // ponte: passeggiata semiflessibile corretta perché finisca sul nodo vicino
      const { punti } = catena({ seme: I.seme(ind, `vita/sangue/spettrina ${c++}`), L: Z.spettrinaContorno, P: Z.spettrinaPersistenza, b: 5, scatola: [0, 0, 0, 1, 1, 1], inizio: [0, 0, 0] });
      const N = punti.length - 1, fine = punti[N], A = nodi[i], dz = nodi[j][2] - A[2];
      const ponte = punti.map((q, t) => { const f = t / N; let z = A[2] + 0.35 * (q[2] - fine[2] * f) + dz * f; z = Math.max(-54, Math.min(-22, z));
        return [A[0] + q[0] - fine[0] * f + dx * f, A[1] + q[1] - fine[1] * f + dy * f, z + TL[2]]; });
      segmenti(ponte, -8, 2.4); }
    // banda 3 nella membrana: liquido di dischi, passo medio dalla densità di copie
    const b3 = liquido({ seme: I.seme(ind, 'vita/sangue/banda3'), scatola: [0, 0, 0, TL[0], TL[1], 1], specie: [{ n: 1, R: 5 }], phi: (Math.PI * 25) / (Z.banda3Passo ** 2), passate: 30, periodico: true, piano: true });
    for (const m of b3.molecole) { const z0 = zm(m.p[0], m.p[1]) + TL[2]; segmenti([[m.p[0], m.p[1], z0 - 3], [m.p[0], m.p[1], z0 + 9]], -9, 2.6); }
    resoconto.push(`nodi ${nodi.length}, tetrameri di spettrina ${legami.length}, vicini per nodo ${JSON.stringify(ist)} (media ${(2 * legami.length / nodi.length).toFixed(2)}), banda 3 ${b3.molecole.length}`); }
  const t = new Float32Array(NCEL * 4); liste.forEach((l, c) => { t[c * 4] = voci.length; t[c * 4 + 1] = l.length; for (const v of l) voci.push(v); }); testa = testa.concat(Array.from(t));
}
let piuPiena = 0; for (let c = 0; c < testa.length / 4; c++) piuPiena = Math.max(piuPiena, testa[c * 4 + 1]);
if (piuPiena > 96) throw new Error(`cella con ${piuPiena} voci: il visore ne legge 96`);
const dati = {
  K: STRUTTURE.map(([, c]) => h(c)), S, C, TS, NS, rib: [1, 1], seme: I.seme(ind, 'vita/sangue'),
  testo: `La membrana di un globulo rosso vista da dentro. Sotto di essa la rete di spettrina: nodi d'actina distribuiti come un liquido (passo medio ${Z.nodiDistanza} nm), legati da tetrameri lunghi ${Z.spettrinaContorno} nm che, tesi fra nodi a ${Z.nodiDistanza} nm, restano raggomitolati. Banda 3 nella membrana. A sinistra l'emoglobina a ${Z.emoglobina} g/L (φ ${M.frazioneVolume(Z.emoglobina).toFixed(2)}); a destra è tolta per scoprire la rete. Colori illustrativi.`,
  leg: [...hb.map((x) => [x.nome, hex(x.tinta)]), ...STRUTTURE],
  citosol: { testa, voci: voci.flat().map((x) => Math.round(x * 1000) / 1000) },
};
writeFileSync(new URL('./vista_eritrocita.html', import.meta.url), assembla(readFileSync(new URL('./vista_eritrocita.modello.html', import.meta.url), 'utf8')).replace('__DATI__', JSON.stringify(dati))
  .replaceAll('__XH__', XH.toFixed(1)).replaceAll('__D__', '67.0').replaceAll('__V__', '0.5').replaceAll('__NP__', '1.0').replaceAll('__PL__', '1.0').replaceAll('__PW__', '1.0').replaceAll('__PS__', '1.0'));
console.log(resoconto.join(' | '), `| voci ${voci.length}, cella più piena ${piuPiena}`);
if (!process.argv.includes('--niente-immagini')) {
  const require = createRequire(import.meta.url), { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const sole = process.argv.find((x) => x.startsWith('--vista='))?.slice(8);
  for (const [vista, nome] of [['paesaggio', '31_globulo_rosso_rete.png'], ['nodo', '32_globulo_rosso_nodo.png'], ['emoglobina', '33_globulo_rosso_emoglobina.png']]) {
    if (sole && sole !== vista) continue;
    const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
    pg.on('console', (m) => { if (!m.text().includes('GL Driver')) console.log('pagina:', m.text()); });
    await pg.goto('file://' + new URL('./vista_eritrocita.html', import.meta.url).pathname + '?t=0.3#' + vista, { timeout: 1800000 });
    await pg.waitForFunction('window.__pronto === true', null, { timeout: 1800000 });
    await pg.screenshot({ path: process.argv.find((x) => x.startsWith('--uscita='))?.slice(9) ?? `research_notes/Vita/immagini/${nome}` }); console.log(nome); await pg.close();
  }
  await b.close();
}
