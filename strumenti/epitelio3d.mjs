// epitelio3d.mjs — L'EPITELIO DELLA BOCCA A SCALA MOLECOLARE: DUE CHERATINOCITI E I LORO DESMOSOMI (prototipo 22h).
// Scrive strumenti/vista_epitelio.html (non versionata) e tre immagini. Caderine: liquido di dischi su ciascuna membrana,
// dentro il disco del desmosoma; la linea densa a metà fessura nasce dove le punte delle due cellule si sovrappongono.
// Placca: proteine fitte sotto la membrana. Cheratina: catene semiflessibili ancorate alle placche, più una rete libera.
import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as I from '../src/vita/istologia.js';
import * as M from '../src/vita/molecole.js';
import { liquido, catena } from '../src/vita/citosol.js';
const ind = 'cosmo 1/prova epitelio', Z = M.EPITELIO, G2 = Z.fessuraDesmosoma / 2, GF = (Z.fessuraFuori - Z.fessuraDesmosoma) / 2;
const DS = [[380, -150], [860, -110]]; // centri (x,z) dei desmosomi: gli stessi nel visore
const hex = (c) => '#' + c.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255);
const PALETTA = { 'actina G': '#fff0c0', 'tubulina (dimeri)': '#9fc3d6', 'gliceraldeide-3-fosfato deidrogenasi': '#ff3d9a', 'altre': '#5f7d8a',
  'desmoplachina': '#e02aff', 'placoglobina': '#ff9a2a', 'placofilina': '#ff2a3d' };
const STRUTTURE = [['membrana plasmatica', '#ffd9a8'], ['', '#888888'], ['', '#888888'], ['', '#888888'], ['', '#888888'], ['caderine desmosomiali', '#2ae0ff'], ['cheratina', '#ffc62a']];
const prepara = (lista) => { const tot = lista.reduce((s, x) => s + x.quota / x.M, 0);
  return lista.map((x) => ({ ...x, n: x.quota / x.M / tot, r: M.raggioProteina(x.M / x.sub), R: M.raggioProteina(x.M), tinta: h(PALETTA[x.nome]) })); };
const cit = prepara(M.CITOSOL_CHERATINOCITA), pla = prepara(M.PLACCA);
const elenco = [cit, pla, [], []]; let s0 = 0; const inizio = elenco.map((l) => { const a = s0; s0 += l.length; return a; });
const tutte = elenco.flat(), S = tutte.map((x) => [x.r, x.sub, 0, 0]), C = tutte.map((x) => x.tinta);
while (S.length < 24) { S.push([1, 1, 1, 0]); C.push([0.5, 0.5, 0.5]); }
const TES = [[[1200, 1000, 24], 4], [[1200, 1000, 24], 4], [[1200, 40, 400], 5], [[1200, 1000, 400], 20]];
const ext = (x) => x.r * (x.sub === 1 ? 1 : x.sub === 2 ? 1.85 : 2) + 1;
const w = (v, n) => ((v % n) + n) % n, voci = [], resoconto = [], TS = [], NS = []; let testa = [];
const nelDesmosoma = (x, z, margine = 0) => DS.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < Z.desmosomaRaggio - margine);
for (const [k, sp] of elenco.entries()) {
  const [TL, CL] = TES[k], NC = TL.map((x) => Math.round(x / CL)), NCEL = NC[0] * NC[1] * NC[2]; TS[k] = [...TL, CL]; NS[k] = [...NC, testa.length / 4];
  const liste = Array.from({ length: NCEL }, () => []);
  const metti = (lo, hi, voce) => { for (let i = Math.floor(lo[0] / CL); i <= Math.floor(hi[0] / CL); i++) for (let j = Math.floor(lo[1] / CL); j <= Math.floor(hi[1] / CL); j++) for (let l = Math.floor(lo[2] / CL); l <= Math.floor(hi[2] / CL); l++) liste[w(i, NC[0]) + NC[0] * (w(j, NC[1]) + NC[1] * w(l, NC[2]))].push(voce); };
  const segmenti = (punti, tipo, r) => { for (let i = 1; i < punti.length; i++) { const a = punti[i - 1].map((x, c) => w(x, TL[c])), b = a.map((x, c) => x + punti[i][c] - punti[i - 1][c]), e = r + 2.5;
    metti(a.map((x, c) => Math.min(x, b[c]) - e), a.map((x, c) => Math.max(x, b[c]) + e), [...a, tipo, ...b, r]); } };
  if (k < 2) { const conc = k === 0 ? Z.citosol : Z.placca;
    const liq = liquido({ seme: I.seme(ind, `vita/epitelio/liquido ${k}`), scatola: [0, 0, 0, ...TL], specie: sp.map((x) => ({ n: x.n, R: x.R })), phi: M.frazioneVolume(conc), passate: 40, periodico: true });
    for (const m of liq.molecole) { const e = ext(sp[m.s]); metti(m.p.map((x) => x - e), m.p.map((x) => x + e), [...m.p, inizio[k] + m.s, ...m.q.map((x) => x - Math.floor(x)), 0]); }
    resoconto.push(`${k === 0 ? 'citosol' : 'placca'}: ${liq.molecole.length}, φ ${liq.phi.toFixed(3)}/${M.frazioneVolume(conc).toFixed(3)}`); }
  if (k === 2) { // caderine: per ciascuna membrana un liquido di dischi nel piano (x, z) dentro i desmosomi
    let n = 0, sovrapp = 0;
    for (const [lato, sg] of [['sopra', 1], ['sotto', -1]]) {
      const liq = liquido({ seme: I.seme(ind, `vita/epitelio/caderine ${lato}`), scatola: [0, -400, 0, 1200, 0, 1], specie: [{ n: 1, R: Z.caderinePasso / 2 }], phi: 0.55, passate: 30, piano: true,
        dentro: (p, r) => nelDesmosoma(p[0], p[1], r + 4) && p[1] + r < -3 });
      for (const m of liq.molecole) { const x0 = m.p[0], z0 = m.p[1], incl = 0.35 + 0.3 * m.q[0], az = m.q[1] * 6.283, punti = []; // inclinata, con una curva (domini EC)
        for (let s = 0; s <= Z.caderinaSporgenza + 0.1; s += Z.caderinaSporgenza / 6) { const f = s / Z.caderinaSporgenza, lat = s * Math.sin(incl) + 1.5 * Math.sin(f * 3.1);
          punti.push([x0 + lat * Math.cos(az), sg * (G2 - 2.3 - s * Math.cos(incl)), TL[2] + z0 + lat * Math.sin(az)]); }
        if (sg * punti[punti.length - 1][1] < 0) sovrapp++; segmenti(punti, -6, 1); n++; } }
    resoconto.push(`caderine: ${n}, ${Math.round((sovrapp / n) * 100)}% oltre la metà della fessura (la linea densa)`); }
  if (k === 3) { const V = TL[0] * TL[1] * TL[2], Ltot = (Z.cheratina * 1e-24 * V) / (Z.cheratinaMassaPerNm * 1.66054e-24); let fatta = 0, f = 0, anc = 0;
    while (fatta < Ltot) { const sm = I.seme(ind, `vita/epitelio/cheratina ${f++}`); let ini = null, dir = null;
      if (f % 2 === 0) { const [cx, cz] = DS[f % 4 === 0 ? 0 : 1], a = (sm % 1000) / 1000 * 6.283, rr = Z.desmosomaRaggio * 0.8 * Math.sqrt(((sm >>> 10) % 1000) / 1000), sg = (sm >>> 20) % 2 ? 1 : -1;
        const x = cx + rr * Math.cos(a), z = cz + rr * Math.sin(a); if (z < -Z.cheratinaRaggio - 2) { ini = [x, sg * (G2 + Z.placcaSpessa + 6), TL[2] + z]; dir = [0.3 * Math.cos(a), sg, 0.3 * Math.sin(a)]; anc++; } }
      const { punti } = catena({ seme: sm, L: Z.cheratinaLunghezza, P: Z.cheratinaPersistenza, b: 8, scatola: [0, 0, 0, ...TL], inizio: ini, direzione: dir });
      // nessun filamento attraversa le membrane: si tronca dove entrerebbe nella fessura
      const k0 = ini ? punti.findIndex((q) => Math.abs(w(q[1] + 500, 1000) - 500) < G2 + Z.placcaSpessa + 2 && punti.indexOf(q) > 2) : punti.findIndex((q) => Math.abs(w(q[1] + 500, 1000) - 500) < G2 + Z.placcaSpessa + 6);
      const tenuti = k0 < 0 ? punti : punti.slice(0, k0); if (tenuti.length > 2) segmenti(tenuti, -7, Z.cheratinaRaggio); fatta += Z.cheratinaLunghezza; }
    resoconto.push(`cheratina: ${f} filamenti (${anc} ancorati alle placche), ${Ltot.toFixed(0)} nm`); }
  const t = new Float32Array(NCEL * 4); liste.forEach((l, c) => { t[c * 4] = voci.length; t[c * 4 + 1] = l.length; for (const v of l) voci.push(v); }); testa = testa.concat(Array.from(t));
}
let piuPiena = 0; for (let c = 0; c < testa.length / 4; c++) piuPiena = Math.max(piuPiena, testa[c * 4 + 1]);
if (piuPiena > 64) throw new Error(`cella con ${piuPiena} voci: il visore ne legge 64`);
const dati = {
  K: STRUTTURE.map(([, c]) => h(c)), S, C, TS, NS, rib: [1, 1], seme: I.seme(ind, 'vita/epitelio'),
  testo: `Due cheratinociti dell'epitelio della bocca uniti da desmosomi (Ø ${2 * Z.desmosomaRaggio} nm). Nella fessura di ${Z.fessuraDesmosoma} nm le caderine di ciascuna cellula (liquido sulla membrana) si incontrano a metà: la linea densa nasce dalla sovrapposizione delle punte. Sotto le membrane la placca densa; dalla placca partono i filamenti di cheratina (persistenza ${Z.cheratinaPersistenza} nm). Colori illustrativi.`,
  leg: [...tutte.filter((x, i, a) => a.findIndex((y) => y.nome === x.nome) === i).map((x) => [x.nome, hex(x.tinta)]), ...STRUTTURE.filter(([n]) => n)],
  citosol: { testa, voci: voci.flat().map((x) => Math.round(x * 1000) / 1000) },
};
writeFileSync(new URL('./vista_epitelio.html', import.meta.url), readFileSync(new URL('./vista_epitelio.modello.html', import.meta.url), 'utf8').replace('__DATI__', JSON.stringify(dati))
  .replaceAll('__RDS__', Z.desmosomaRaggio.toFixed(1)).replaceAll('__G2__', G2.toFixed(1)).replaceAll('__GF__', GF.toFixed(1)).replaceAll('__PS__', (Z.placcaSpessa + 2.5).toFixed(1))
  .replaceAll('__D__', '67.0').replaceAll('__V__', '0.5').replaceAll('__NP__', '1.0').replaceAll('__PL__', '1.0').replaceAll('__PW__', '1.0').replaceAll('__PS__', '1.0'));
console.log(resoconto.join(' | '), `| voci ${voci.length}, cella più piena ${piuPiena}`);
if (!process.argv.includes('--niente-immagini')) {
  const require = createRequire(import.meta.url), { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const sole = process.argv.find((x) => x.startsWith('--vista='))?.slice(8);
  for (const [vista, nome] of [['paesaggio', '28_epitelio_cellule.png'], ['desmosoma', '29_epitelio_desmosoma.png'], ['cheratina', '30_epitelio_cheratina.png']]) {
    if (sole && sole !== vista) continue;
    const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
    pg.on('console', (m) => { if (!m.text().includes('GL Driver')) console.log('pagina:', m.text()); });
    await pg.goto('file://' + new URL('./vista_epitelio.html', import.meta.url).pathname + '?t=0.3#' + vista, { timeout: 900000 });
    await pg.waitForFunction('window.__pronto === true', null, { timeout: 900000 });
    await pg.screenshot({ path: process.argv.find((x) => x.startsWith('--uscita='))?.slice(9) ?? `research_notes/Vita/immagini/${nome}` }); console.log(nome); await pg.close();
  }
  await b.close();
}
