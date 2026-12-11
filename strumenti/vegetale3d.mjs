// vegetale3d.mjs — LA CELLULA VEGETALE A SCALA MOLECOLARE (prototipo 22i). Scrive strumenti/vista_vegetale.html (non
// versionata) e tre immagini. Da sinistra: la parete (strati di microfibrille di cellulosa, ognuno ruotato sul precedente),
// la membrana con i microtubuli corticali, il citosol, l'involucro del cloroplasto, lo stroma e un granum (pila di tilacoidi)
// con le lamelle dello stroma. Le proteine dei tilacoidi sono un liquido di dischi in ogni membrana; poi si sistemano con
// una sola regola: un complesso non sta fra due tilacoidi appressati se sporge verso lo stroma più dello spazio che c'è
// (spazio = passo della pila − 2 membrane − lume). Fotosistema I e ATP sintasi scambiano il posto con complessi della
// stessa impronta dove lo spazio c'è. Numeri in molecole.js (VEGETALE, TILACOIDE, STROMA, CITOSOL_VEGETALE).
import { assembla } from './visore_comune.mjs';
import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as I from '../src/vita/istologia.js';
import * as M from '../src/vita/molecole.js';
import { liquido, catena } from '../src/vita/citosol.js';
const ind = 'cosmo 1/prova foglia', V = M.VEGETALE;
const hex = (c) => '#' + c.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255);
const PALETTA = { 'actina G': '#ffb02a', 'tubulina (dimeri)': '#2ac8ff', 'gliceraldeide-3-fosfato deidrogenasi': '#ff6a2a', 'saccarosio sintasi': '#ff2a6a', 'altre': '#5f7d8a',
  'Rubisco': '#ffd42a', 'fosforibulochinasi': '#ff8a2a', 'altre dello stroma': '#6f8a7a',
  'fotosistema II (dimero)': '#2ee86b', 'LHCII (trimero)': '#b8ff3a', 'citocromo b6f': '#ff9a2a', 'fotosistema I': '#2a7dff', 'ATP sintasi del cloroplasto': '#ff2aa8', 'altre di membrana': '#3fa3a0' };
const STRUTTURE = [['membrana plasmatica', '#ffd9a8'], ['involucro del cloroplasto', '#ffb070'], ['membrana dei tilacoidi', '#8f7aa3'], ['—', '#000000'], ['cellulosa', '#eef4ff'], ['microtubuli', '#2ae0ff']];
const prepara = (lista, forma = () => 0) => { const tot = lista.reduce((s, x) => s + x.quota / x.M, 0);
  return lista.map((x) => ({ ...x, n: x.quota / x.M / tot, r: M.raggioProteina(x.M / x.sub), R: M.raggioProteina(x.M), forma: forma(x), tinta: h(PALETTA[x.nome] ?? PALETTA[x.nome + ' dello stroma']) })); };
const cit = prepara(M.CITOSOL_VEGETALE), str = prepara(M.STROMA.map((x) => (x.nome === 'altre' ? { ...x, nome: 'altre dello stroma' } : x)));
const til = M.TILACOIDE.map((x, i) => { const tot = M.TILACOIDE.reduce((s, y) => s + y.quota, 0); return { ...x, n: x.quota / tot, r: x.piede, R: x.piede, forma: 4 + i, tinta: h(PALETTA[x.nome]) }; });
const tutte = [...cit, ...str, ...til], S = tutte.map((x) => [x.r, x.sub, 0, x.forma]), C = tutte.map((x) => x.tinta);
const o1 = cit.length, o2 = o1 + str.length; while (S.length < 24) { S.push([1, 1, 1, 0]); C.push([0.5, 0.5, 0.5]); }
// geometria (nm). Il taglio è il piano z = 0; si guarda dall'alto, la fetta scende a −224.
const TL = [1200, 800, 240], CL = 8, XPM = 182, XE = [336, 347], XG = 760, YG = 400, ZT = -30, RG = V.granaRaggio, ND = V.granaDischi;
const hs = V.membrana + V.tilacoideLume / 2, spazio = V.granaPasso - 2 * V.membrana - V.tilacoideLume; // mezzo spessore del sacco; spazio fra due tilacoidi
const zDisco = (k) => ZT - hs - k * V.granaPasso, taglio = (k, y) => (k < 6 ? XG - 30 - 32 * k + 6 * Math.sin(y / 45 + k) : -1e9); // spaccato a gradini (illustrativo)
// irregolarità [LIBERO]: la pila ondeggia tutta insieme, ogni disco ha il suo orlo (stesse formule nel visore)
const ondT = (x, y) => 4 * Math.sin(x / 110) + 3 * Math.sin(y / 80) + 2 * Math.sin((x + y) / 47);
const rw = (th, k) => 14 * Math.sin(2 * th + 1.3 * k) + 8 * Math.sin(3 * th + 2.1 * k) + 4 * Math.sin(7 * th + 0.7 * k) + 10 * Math.sin(1.9 * k);
const cD = (k) => [XG + 4 * Math.sin(1.1 * k), YG + 4 * Math.cos(0.8 * k)]; // ogni disco un poco fuori asse
const bordoL = (x, k) => [YL[0] + 30 * Math.sin(x / 95 + k), YL[1] + 30 * Math.sin(x / 120 + 2 * k)]; // orli sinuosi delle lamelle
const LAM = [1, 4, 7], YL = [YG - 180, YG + 180]; // lamelle dello stroma: fogli alla quota dei dischi 1, 4, 7
const areaDisco = Math.PI * (RG - hs) ** 2, areaTot = 2 * ND * areaDisco, areaLam = (V.lamelleFrazione / (1 - V.lamelleFrazione)) * areaTot / (2 * LAM.length);
const nelLamella = (x, y, m, k = LAM[0]) => { const [a, b] = bordoL(x, k); return x > XG && y > a + hs + m && y < b - hs - m && Math.hypot(x - XG, y - YG) > RG + 40 + m; };
let XL = XG + 100; for (;;) { let n = 0; const N = 40000; for (let t = 0; t < N; t++) { const x = XG + (XL - XG) * I.hashU(7, t, 1), y = YL[0] - 30 + (YL[1] - YL[0] + 60) * I.hashU(7, t, 2); if (nelLamella(x, y, 0)) n++; } if ((XL - XG) * (YL[1] - YL[0] + 60) * n / N >= areaLam) break; XL += 10; }
const voci = [], resoconto = [], NC = TL.map((x) => Math.round(x / CL)), NCEL = NC[0] * NC[1] * NC[2], liste = Array.from({ length: NCEL }, () => []);
const w = (v, n) => ((v % n) + n) % n;
const metti = (lo, hi, voce) => { const c = (v, n) => Math.max(0, Math.min(n - 1, v)); // niente avvolgimento: la scena non è periodica
  for (let i = c(Math.floor(lo[0] / CL), NC[0]); i <= c(Math.floor(hi[0] / CL), NC[0]); i++) for (let j = c(Math.floor(lo[1] / CL), NC[1]); j <= c(Math.floor(hi[1] / CL), NC[1]); j++) for (let l = c(Math.floor(lo[2] / CL), NC[2]); l <= c(Math.floor(hi[2] / CL), NC[2]); l++) liste[i + NC[0] * (j + NC[1] * l)].push(voce); };
const segmenti = (punti, tipo, r) => { for (let i = 1; i < punti.length; i++) { const a = punti[i - 1].map((x, c) => (c === 2 ? x + TL[2] : x)), b = a.map((x, c) => x + punti[i][c] - punti[i - 1][c]), e = r + 3;
  metti(a.map((x, c) => Math.min(x, b[c]) - e), a.map((x, c) => Math.max(x, b[c]) + e), [...a, tipo, ...b, r]); } };
const molecola = (p, s, q, lato = 0, e = 2 * S[s][0] + 1) => { const a = [p[0], p[1], p[2] + TL[2]]; metti(a.map((x) => x - e), a.map((x) => x + e), [...a, s, ...q.map((x) => x - Math.floor(x)), lato]); };
// 1. la parete: strati di microfibrille; in ogni strato le microfibrille sono un liquido di dischi nella sezione (x, s)
let nf = 0;
for (let l = 0; l < V.strati; l++) { const th = (l * V.stratoRotazione * Math.PI) / 180, d = [0, Math.cos(th), Math.sin(th)], e = [0, -Math.sin(th), Math.cos(th)];
  const x1 = XPM - 6 - l * V.stratoPasso, x0 = x1 - V.stratoPasso, ss = [[0, -222], [800, -222], [0, 0], [800, 0]].map(([y, z]) => y * e[1] + z * e[2]), s0 = Math.min(...ss) - 10, s1 = Math.max(...ss) + 10;
  const Rf = 3, liq = liquido({ seme: I.seme(ind, `vita/foglia/parete ${l}`), scatola: [x0, s0, 0, x1, s1, 1], specie: [{ n: 1, R: Rf }], phi: (Math.PI * Rf * Rf) / (V.stratoPasso * V.microfibrillePasso), passate: 30, piano: true,
    dentro: (p, R) => p[0] - R >= x0 && p[0] + R <= x1 && p[1] >= s0 && p[1] <= s1 });
  for (const m of liq.molecole) { const x = m.p[0], s = m.p[1], b = [x, s * e[1], s * e[2]]; let t0 = -1e9, t1 = 1e9;
    for (const [c, lo, hi] of [[1, -10, 810], [2, -222, 0]]) { if (Math.abs(d[c]) < 1e-6) { if (b[c] < lo || b[c] > hi) t0 = 1e9; continue; } const ta = (lo - b[c]) / d[c], tb = (hi - b[c]) / d[c]; t0 = Math.max(t0, Math.min(ta, tb)); t1 = Math.min(t1, Math.max(ta, tb)); }
    if (t1 <= t0) continue; nf++; const n = Math.max(1, Math.ceil((t1 - t0) / 40)), pt = []; for (let i = 0; i <= n; i++) { const t = t0 + ((t1 - t0) * i) / n; pt.push(b.map((x, c) => x + t * d[c])); }
    segmenti(pt, -10, V.microfibrillaRaggio); } }
let npc = 0; for (let i = 0; i < 700; i++) { const sm = I.seme(ind, `vita/foglia/pectina ${i}`), a = (j) => I.hashU(sm, j, 9);
  const { punti } = catena({ seme: sm, L: 120, P: 8, b: 2.5, scatola: [0, 0, 0, 1, 1, 1], inizio: [8 + a(1) * (XPM - 16), a(2) * 800, -6 - a(3) * 214] });
  const dentro = punti.filter((q) => q[0] > 2 && q[0] < XPM - 4 && q[1] > 0 && q[1] < 800 && q[2] < -1 && q[2] > -222); if (dentro.length < punti.length) continue; segmenti(punti, -4, 0.5); npc++; }
resoconto.push(`microfibrille ${nf} in ${V.strati} strati, pectine ${npc}`); // pectine [LIBERO: numero e lunghezza, catene da 120 nm]
// 2. microtubuli corticali sotto la membrana, paralleli alle microfibrille dello strato più interno [R: le guidano le sintasi]
const XMT = XPM + 2.3 + 4 + V.microtubuloRaggio, ZMT = [-24, -24 - V.microtubuliPasso, -24 - 2 * V.microtubuliPasso];
for (const z of ZMT) { const pt = []; for (let y = -10; y <= 810; y += 41) pt.push([XMT, y, z]); segmenti(pt, -11, V.microtubuloRaggio); }
// 3. citosol fra membrana e involucro
const lontanoMT = (p, R) => ZMT.every((z) => Math.hypot(p[0] - XMT, p[2] - z) > V.microtubuloRaggio + R + 0.5);
const lc = liquido({ seme: I.seme(ind, 'vita/foglia/citosol'), scatola: [186, 0, -110, 334, 800, 0], specie: cit.map((x) => ({ n: x.n, R: x.R })), phi: M.frazioneVolume(V.citosol), passate: 30,
  dentro: (p, R) => p[0] - R > XPM + 4 && p[0] + R < XE[0] - 4 && p[1] - R > 0 && p[1] + R < 800 && p[2] + R < 0 && p[2] - R > -110 && lontanoMT(p, R) });
for (const m of lc.molecole) molecola(m.p, m.s, m.q);
resoconto.push(`citosol: ${lc.molecole.length}, φ ${lc.phi.toFixed(3)}`);
// 4. le proteine dei tilacoidi: un liquido di dischi per membrana
const membrane = []; // { z, lato (+1 stroma in su), appressata, dove: 'disco'|'lamella', k }
for (let k = 0; k < ND; k++) { membrane.push({ z: zDisco(k) + hs - 2, lato: 1, appressata: k > 0, dove: 'disco', k }); membrane.push({ z: zDisco(k) - hs + 2, lato: -1, appressata: k < ND - 1, dove: 'disco', k }); }
for (const k of LAM) for (const lato of [1, -1]) membrane.push({ z: zDisco(k) + lato * (hs - 2), lato, appressata: false, dove: 'lamella', k });
for (const [i, mb] of membrane.entries()) {
  const c = cD(mb.k), dentro = mb.dove === 'disco' ? (p, R) => Math.hypot(p[0] - c[0], p[1] - c[1]) + R < RG + rw(Math.atan2(p[1] - c[1], p[0] - c[0]), mb.k) - hs : (p, R) => nelLamella(p[0], p[1], R, mb.k) && p[0] + R < XL;
  const box = mb.dove === 'disco' ? [XG - RG - 50, YG - RG - 50, 0, XG + RG + 50, YG + RG + 50, 1] : [XG, YL[0] - 40, 0, XL, YL[1] + 40, 1];
  mb.liq = liquido({ seme: I.seme(ind, `vita/foglia/tilacoide ${i}`), scatola: box, specie: til.map((x) => ({ n: x.n, R: x.R })), phi: V.occupazioneMembrana, passate: 20, piano: true, dentro }).molecole; }
// la regola: dove non c'è spazio verso lo stroma il complesso scambia il posto con uno della stessa impronta dove c'è
const entra = (mb, s) => !mb.appressata || til[s].stromale <= spazio;
const tutti = membrane.flatMap((mb) => mb.liq.map((m) => ({ mb, m }))); let ca = 0; const u = () => I.hashU(I.seme(ind, 'vita/foglia/scambi'), ca++, 3);
const pari = til.map((x, s) => (entra({ appressata: true }, s) ? s : til.findIndex((y, t) => t !== s && y.piede === x.piede && entra({ appressata: true }, t))));
let senzaPosto = 0;
for (let s = 0; s < til.length; s++) { if (pari[s] === s) continue;
  const via = tutti.filter((x) => x.m.s === s && !entra(x.mb, s)), posti = tutti.filter((x) => x.m.s === pari[s] && entra(x.mb, s));
  for (let i = posti.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [posti[i], posti[j]] = [posti[j], posti[i]]; }
  for (const x of via) { const y = posti.pop(); if (!y) { x.m.via = true; senzaPosto++; continue; } y.m.s = s; x.m.s = pari[s]; } }
const conta = (filtro) => { const c = til.map(() => 0); for (const x of tutti) if (!x.m.via && filtro(x.mb)) c[x.m.s]++; return c; };
const cg = conta((mb) => mb.appressata), cn = conta((mb) => !mb.appressata), tot = cg.map((x, i) => x + cn[i]);
resoconto.push(`spazio fra tilacoidi ${spazio} nm; lamelle fino a x ${XL}; complessi ${tutti.length}; nei grana appressati ${til.map((x, i) => `${x.nome.split(' (')[0]} ${(100 * cg[i] / tot[i]).toFixed(0)}%`).join(', ')}; PSII/PSI appressate ${(cg[0] / Math.max(1, cg[3])).toFixed(1)}, non appressate ${(cn[0] / Math.max(1, cn[3])).toFixed(2)}; senza posto ${senzaPosto}`);
// si disegnano le facce in vista: il tetto del primo disco, i gradini dello spaccato, la lamella più alta
let nm = 0;
for (const mb of membrane) { if (mb.lato < 0 || (mb.dove === 'lamella' && mb.k !== LAM[0])) continue;
  for (const m of mb.liq) { if (m.via) continue; const x = m.p[0], R = til[m.s].piede;
    if (mb.dove === 'disco' && (x - R < taglio(mb.k, m.p[1]) || (mb.k > 0 && x - R > taglio(mb.k - 1, m.p[1])))) continue;
    if (x + R > TL[0]) continue; molecola([x, m.p[1], mb.z + ondT(x, m.p[1])], o2 + m.s, m.q, mb.lato, 16); nm++; } }
// 5. lo stroma: Rubisco a 250 g/L, mostrato solo in una fascia (spaccato) per scoprire i tilacoidi
const fuoriTil = (p, R) => (Math.hypot(p[0] - XG, p[1] - YG) > RG + 50 + R + 2 || p[2] - R > ZT + 20) && !(nelLamella(p[0], p[1], -R - 2 - 40) && p[2] - R < zDisco(LAM[0]) + hs + 20);
const ls = liquido({ seme: I.seme(ind, 'vita/foglia/stroma'), scatola: [350, 600, -110, 1200, 800, 0], specie: str.map((x) => ({ n: x.n, R: x.R })), phi: M.frazioneVolume(V.stroma), passate: 20,
  dentro: (p, R) => p[0] - R > XE[1] + 4 && p[0] + R < 1200 && p[1] - R > 600 && p[1] + R < 800 && p[2] + R < 0 && p[2] - R > -110 && fuoriTil(p, R) });
for (const m of ls.molecole) molecola(m.p, o1 + m.s, m.q);
resoconto.push(`stroma: ${ls.molecole.length}, φ ${ls.phi.toFixed(3)}/${M.frazioneVolume(V.stroma).toFixed(3)}; proteine di membrana disegnate ${nm}`);
const testa = new Float32Array(NCEL * 4); liste.forEach((l, c) => { testa[c * 4] = voci.length; testa[c * 4 + 1] = l.length; for (const v of l) voci.push(v); });
let piuPiena = 0; for (let c = 0; c < NCEL; c++) piuPiena = Math.max(piuPiena, testa[c * 4 + 1]);
if (piuPiena > 96) throw new Error(`cella con ${piuPiena} voci: il visore ne legge 96`);
const dati = {
  K: STRUTTURE.map(([, c]) => h(c)), S, C, TS: [[...TL, CL]], NS: [[...NC, 0]], rib: [1, 1], seme: I.seme(ind, 'vita/foglia'),
  testo: `Una cellula di foglia tagliata a 0 nm. A sinistra la parete: ${V.strati} strati di microfibrille di cellulosa, ognuno ruotato di ${V.stratoRotazione}° sul precedente; sotto la membrana i microtubuli corticali. A destra il cloroplasto: un granum (pila di ${ND} tilacoidi, passo ${V.granaPasso} nm), aperto a gradini, e le lamelle dello stroma. Fra due tilacoidi appressati restano ${spazio} nm: il fotosistema I (sporge ${til[3].stromale} nm) e l'ATP sintasi (${til[4].stromale} nm) non entrano e finiscono sulle facce libere. Rubisco a ${V.stroma} g/L solo in alto (spaccato). Colori illustrativi.`,
  leg: [...tutte.filter((x) => x.nome !== 'altre').map((x) => [x.nome, hex(x.tinta)]), ...STRUTTURE.filter(([n]) => n !== '—')],
  citosol: { testa: Array.from(testa), voci: voci.flat().map((x) => Math.round(x * 1000) / 1000) },
};
const geo = { XPM, XE0: XE[0], XE1: XE[1], XG, YG, ZT, RG, HS: hs, PASSO: V.granaPasso, ND, YL0: YL[0], YL1: YL[1] };
let html = assembla(readFileSync(new URL('./vista_vegetale.modello.html', import.meta.url), 'utf8')).replace('__DATI__', JSON.stringify(dati));
Object.assign(geo, { D: 67, V: 0.5, NP: 1, PL: 1, PW: 1, PS: 1 }); for (const [k, v] of Object.entries(geo)) html = html.replaceAll(`__${k}__`, Number(v).toFixed(2));
writeFileSync(new URL('./vista_vegetale.html', import.meta.url), html);
console.log(resoconto.join(' | '), `| voci ${voci.length}, cella più piena ${piuPiena}`);
if (!process.argv.includes('--niente-immagini')) {
  const require = createRequire(import.meta.url), { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const sole = process.argv.find((x) => x.startsWith('--vista='))?.slice(8);
  for (const [vista, nome] of [['paesaggio', '34_vegetale_cellula.png'], ['granum', '35_vegetale_granum.png'], ['parete', '36_vegetale_parete.png']]) {
    if (sole && sole !== vista) continue;
    const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
    pg.on('console', (m) => { if (!m.text().includes('GL Driver')) console.log('pagina:', m.text()); });
    await pg.goto('file://' + new URL('./vista_vegetale.html', import.meta.url).pathname + '?t=0.3#' + vista, { timeout: 1800000 });
    await pg.waitForFunction('window.__pronto === true', null, { timeout: 1800000 });
    await pg.screenshot({ path: process.argv.find((x) => x.startsWith('--uscita='))?.slice(9) ?? `research_notes/Vita/immagini/${nome}` }); console.log(nome); await pg.close();
  }
  await b.close();
}
