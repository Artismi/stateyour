// fegato3d.mjs — L'EPATOCITA A SCALA MOLECOLARE (prototipo 22j). Scrive strumenti/vista_fegato.html (non versionata) e
// tre immagini. Da sinistra: il lume del sinusoide (plasma), l'endotelio a setaccio con le fenestre, lo spazio di Disse
// con i microvilli dell'epatocita, poi il citoplasma: tubuli del reticolo liscio con i citocromi P450 e rosette di
// glicogeno. La particella β non è disegnata a mano: la sua dimensione viene dalla crescita con gli enzimi
// (src/vita/glicogeno.js, 55 000 glucosi); le rosette α nascono per aggregazione balistica di particelle β [LIBERO].
// Fenestre e microvilli sono liquidi di dischi nel loro piano; plasma e citosol liquidi agitati (citosol.js).
import { assembla } from './visore_comune.mjs';
import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as I from '../src/vita/istologia.js';
import * as M from '../src/vita/molecole.js';
import { liquido, catena } from '../src/vita/citosol.js';
import { cresci } from '../src/vita/glicogeno.js';
const ind = 'cosmo 1/prova fegato', F = M.FEGATO;
const hex = (c) => '#' + c.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255);
const PALETTA = { 'albumina': '#ffd42a', 'immunoglobulina G': '#ff8a2a', 'fibrinogeno': '#ff4a6a', 'altre del plasma': '#7a8a6f',
  'actina G': '#ffb02a', 'tubulina (dimeri)': '#2ac8ff', 'gliceraldeide-3-fosfato deidrogenasi': '#ff6a2a', 'glicogeno fosforilasi': '#ff2aa8', 'arginasi': '#b84dff', 'altre': '#5f7d8a',
  'citocromo P450': '#ff2a3d', 'glicogeno (particella β)': '#eef6ff' };
const STRUTTURE = [['membrana dell\'epatocita', '#ffd9a8'], ['endotelio', '#ffb070'], ['reticolo liscio', '#8fd0ff'], ['actina dei microvilli', '#fff0c0']];
const prepara = (lista, nomi = {}) => { const tot = lista.reduce((s, x) => s + x.quota / x.M, 0);
  return lista.map((x) => { const nome = nomi[x.nome] ?? x.nome; return { ...x, nome, n: x.quota / x.M / tot, r: M.raggioProteina(x.M / x.sub), R: M.raggioProteina(x.M), forma: 0, tinta: h(PALETTA[nome]) }; }); };
const pla = prepara(M.PLASMA, { altre: 'altre del plasma' }), cit = prepara(M.CITOSOL_EPATOCITA);
const p450 = { nome: 'citocromo P450', M: 57e3, sub: 1, r: M.raggioProteina(57e3), R: M.raggioProteina(57e3), forma: 0, tinta: h(PALETTA['citocromo P450']) };
// la particella β: cresciuta dagli enzimi; raggio di una sfera piena con lo stesso raggio di girazione
const gb = cresci({ seme: I.seme(ind, 'vita/fegato/glicogeno'), massimo: F.glucosiBeta }).statistiche, RB = gb.raggioGirazione * Math.sqrt(5 / 3);
const beta = { nome: 'glicogeno (particella β)', M: 0, sub: 1, r: RB, R: RB, forma: 10, tinta: h(PALETTA['glicogeno (particella β)']) };
const tutte = [...pla, ...cit, p450, beta], S = tutte.map((x) => [x.r, x.sub, 0, x.forma]), C = tutte.map((x) => x.tinta);
const oC = pla.length, oP = oC + cit.length, oB = oP + 1; while (S.length < 24) { S.push([1, 1, 1, 0]); C.push([0.5, 0.5, 0.5]); }
const TL = [1200, 800, 240], CL = 8, XE0 = 120, XE1 = XE0 + F.endotelioSpessore, XHM = XE1 + F.disse, BI = 2.4; // BI: mezzo doppio strato
const onda = (y, z) => 1.5 * Math.sin(y / 80 + z / 60) + 0.8 * Math.sin(y / 27 - z / 33); // stessa formula nel visore
const voci = [], resoconto = [], NC = TL.map((x) => Math.round(x / CL)), NCEL = NC[0] * NC[1] * NC[2], liste = Array.from({ length: NCEL }, () => []);
const metti = (lo, hi, voce) => { const c = (v, n) => Math.max(0, Math.min(n - 1, v));
  for (let i = c(Math.floor(lo[0] / CL), NC[0]); i <= c(Math.floor(hi[0] / CL), NC[0]); i++) for (let j = c(Math.floor(lo[1] / CL), NC[1]); j <= c(Math.floor(hi[1] / CL), NC[1]); j++) for (let l = c(Math.floor(lo[2] / CL), NC[2]); l <= c(Math.floor(hi[2] / CL), NC[2]); l++) liste[i + NC[0] * (j + NC[1] * l)].push(voce); };
const segmenti = (punti, tipo, r, e = r + 3) => { for (let i = 1; i < punti.length; i++) { const a = punti[i - 1].map((x, c) => (c === 2 ? x + TL[2] : x)), b = a.map((x, c) => x + punti[i][c] - punti[i - 1][c]);
  metti(a.map((x, c) => Math.min(x, b[c]) - e), a.map((x, c) => Math.max(x, b[c]) + e), [...a, tipo, ...b, r]); } };
const molecola = (p, s, q, e = 2 * S[s][0] + 1) => { const a = [p[0], p[1], p[2] + TL[2]]; metti(a.map((x) => x - e), a.map((x) => x + e), [...a, s, ...q.map((x) => x - Math.floor(x)), 0]); };
const dSeg = (p, a, b) => { const d = b.map((x, c) => x - a[c]), t = Math.max(0, Math.min(1, d.reduce((s, x, c) => s + x * (p[c] - a[c]), 0) / d.reduce((s, x) => s + x * x, 0))); return Math.hypot(...p.map((x, c) => x - a[c] - t * d[c])); };
// 1. fenestre: liquido di dischi nel piano (y, z) dell'endotelio
const fen = liquido({ seme: I.seme(ind, 'vita/fegato/fenestre'), scatola: [-60, -280, 0, 860, 60, 1], specie: [{ n: 1, R: F.fenestraRaggio + 12 }], phi: F.porosita * ((F.fenestraRaggio + 12) / F.fenestraRaggio) ** 2, passate: 30, piano: true }).molecole
  .map((m) => [m.p[0], m.p[1]]).filter(([y, z]) => z < 50 && z > -270);
if (fen.length > 24) throw new Error(`fenestre ${fen.length}: il visore ne legge 24`);
// 2. microvilli: liquido di dischi nel piano della membrana; lunghezza e inclinazione a caso
const mv = liquido({ seme: I.seme(ind, 'vita/fegato/microvilli'), scatola: [-40, -260, 0, 840, 40, 1], specie: [{ n: 1, R: F.microvilloRaggio + 14 }], phi: F.microvilliPhi, passate: 30, piano: true }).molecole
  .map((m) => { const L = F.microvilloLunghezza[0] + (F.microvilloLunghezza[1] - F.microvilloLunghezza[0]) * m.q[0]; return [m.p[0], m.p[1], L, 30 * (m.q[1] - 0.5), 30 * (m.q[2] - 0.5)]; })
  .filter(([y, z]) => z < 30 && z > -250);
if (mv.length > 16) throw new Error(`microvilli ${mv.length}: il visore ne legge 16`);
const asseMV = (v) => [[XHM + 40, v[0], v[1]], [XHM - v[2] + F.microvilloRaggio, v[0] + v[3], v[1] + v[4]]]; // dalla radice alla punta (centro della calotta)
for (const [k, v] of mv.entries()) { const [a, b] = asseMV(v); // fascio d'actina: filamenti paralleli nel microvillo [R: 20–30]
  for (let f = 0; f < 12; f++) { const an = f * 2.4, rr = 7 + 14 * ((f * 0.618) % 1), o = [0, rr * Math.cos(an), rr * Math.sin(an)];
    const pt = []; for (let t = 0; t <= 8; t++) { const s = t / 8; pt.push(a.map((x, c) => x + s * (b[c] - a[c]) + o[c] - (c === 0 && t === 8 ? -8 : 0))); } segmenti(pt.filter((q) => q[2] < -1), -2, 3.5); } }
const fuoriMV = (p, m) => mv.every((v) => { const [a, b] = asseMV(v); return dSeg(p, a, b) > F.microvilloRaggio + BI + m; });
const inFenestra = (p, m) => fen.some(([y, z]) => Math.hypot(p[1] - y, p[2] - z) < F.fenestraRaggio - BI - m);
resoconto.push(`fenestre ${fen.length}, microvilli ${mv.length}`);
// 3. reticolo liscio: tubuli semiflessibili nel citoplasma
const tubi = []; for (let i = 0; i < 10; i++) { const { punti } = catena({ seme: I.seme(ind, `vita/fegato/RE ${i}`), L: 1400, P: 350, b: 20, scatola: [XHM + 80, 0, -90, 1180, 800, -30] }); // vicino al taglio: sotto i 100 nm il citosol li nasconde
  const dentro = punti.filter((q) => q[0] > XHM + 60 && q[0] < 1190 && q[1] > 10 && q[1] < 790 && q[2] < -1 && q[2] > -215); if (dentro.length < 10) continue;
  const tr = []; let cur = []; for (const q of punti) { if (q[0] > XHM + 60 && q[0] < 1190 && q[1] > 10 && q[1] < 790 && q[2] < 20 && q[2] > -215) cur.push(q); else { if (cur.length > 1) tr.push(cur); cur = []; } } if (cur.length > 1) tr.push(cur);
  for (const t of tr) tubi.push(t); }
for (const t of tubi) segmenti(t, -12, F.tubuloRE, F.tubuloRE + 4);
const SG = new Map(), G = 80, kg = (x, y, z) => `${Math.floor(x / G)},${Math.floor(y / G)},${Math.floor(z / G)}`; // griglia dei segmenti: vicino basta
for (const t of tubi) for (let i = 1; i < t.length; i++) { const m = t[i - 1].map((x, c) => (x + t[i][c]) / 2); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const k = kg(m[0] + a * G, m[1] + b * G, m[2] + c * G); (SG.get(k) ?? SG.set(k, []).get(k)).push([t[i - 1], t[i]]); } }
const dTubiEsatto = (p) => { let d = 1e9; for (const t of tubi) for (let i = 1; i < t.length; i++) d = Math.min(d, dSeg(p, t[i - 1], t[i])); return d; };
const dTubi = (p) => { let d = 60; for (const [a, b] of SG.get(kg(...p)) ?? []) d = Math.min(d, dSeg(p, a, b)); return d; }; // oltre 60 nm basta «lontano»
// P450 sul lato citosolico dei tubuli
const posti = []; let np = 0, cu = 0; const u = () => I.hashU(I.seme(ind, 'vita/fegato/P450'), cu++, 1);
for (const t of tubi) for (let i = 1; i < t.length; i++) { const a = t[i - 1], b = t[i], d = b.map((x, c) => x - a[c]), L = Math.hypot(...d), e1 = [0, -d[2], d[1]].map((x) => x / (Math.hypot(d[1], d[2]) + 1e-9)), e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]].map((x) => x / L);
  for (let s = u() * F.P450Passo; s < L; s += F.P450Passo * (0.4 + 1.2 * u()) / 8) { const an = u() * 6.283, rr = F.tubuloRE + BI + p450.R + 0.3, q = a.map((x, c) => x + (s / L) * d[c] + rr * (Math.cos(an) * e1[c] + Math.sin(an) * e2[c]));
    if (q[2] + p450.R > 0 || dTubi(q) < rr - 0.5 || posti.some((o) => Math.hypot(o[0] - q[0], o[1] - q[1], o[2] - q[2]) < 2 * p450.R + 0.3)) continue; posti.push(q); molecola(q, oP, [u(), u(), u()]); np++; } }
resoconto.push(`tubuli del RE ${tubi.length}, P450 ${np}`);
// 4. rosette di glicogeno: aggregazione balistica di particelle β, poi le rosette come liquido di sfere nel citoplasma
const rosetta = (k) => { const B = [[0, 0, 0]]; let c = 0; const v = () => I.hashU(I.seme(ind, `vita/fegato/rosetta ${k}`), c++, 2);
  while (B.length < F.betaPerAlfa) { const th = Math.acos(2 * v() - 1), ph = 6.283 * v(), d = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)];
    const Rm = Math.max(...B.map((b) => Math.hypot(...b))) + 2 * RB, e1 = Math.abs(d[2]) < 0.9 ? [d[1], -d[0], 0] : [0, d[2], -d[1]], n1 = Math.hypot(...e1), e = e1.map((x) => x / n1), f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
    const ra = Rm * Math.sqrt(v()), an = 6.283 * v(), o = [0, 1, 2].map((i) => d[i] * (Rm + 10) + ra * (Math.cos(an) * e[i] + Math.sin(an) * f[i]));
    let tm = Infinity; for (const b of B) { const w = o.map((x, i) => x - b[i]), bb = w.reduce((s, x, i) => s + x * d[i], 0), cc = w.reduce((s, x) => s + x * x, 0) - (2 * RB) ** 2, D = bb * bb - cc; if (D < 0) continue; const t = bb - Math.sqrt(D); if (t > 0 && t < tm) tm = t; }
    if (tm < Infinity) B.push(o.map((x, i) => x - tm * d[i])); }
  const cm = [0, 1, 2].map((i) => B.reduce((s, b) => s + b[i], 0) / B.length); return B.map((b) => b.map((x, i) => x - cm[i])); };
const ROS = Array.from({ length: 12 }, (_, k) => rosetta(k)), Ra = ROS.map((B) => Math.max(...B.map((b) => Math.hypot(...b))) + RB);
const ra = Ra.reduce((s, x) => s + x, 0) / Ra.length;
// rosette: inserimento casuale in sequenza (niente sovrapposizioni con altre rosette e con i tubuli) fino a φ 0,22 o 4000 tentativi [LIBERO]
const la = []; { let c = 0; const v = () => I.hashU(I.seme(ind, 'vita/fegato/rosette'), c++, 4); const Vreg = (1200 - XHM) * 800 * 222, Nmax = Math.round(0.3 * Vreg / ((4 / 3) * Math.PI * ra ** 3));
  for (let t = 0; t < 4000 && la.length < Nmax; t++) { const p = [XHM + 8 + ra + v() * (1200 - XHM - 8 - 2 * ra), v() * 800, -0.7 * ra * v()]; // centro appena sotto il taglio: il taglio apre la rosetta e scopre le β intere (spaccato; più in fondo il citosol le nasconde)
    if (la.some((m) => Math.hypot(...m.p.map((x, i) => x - p[i])) < 2 * ra) || dTubiEsatto(p) < ra + F.tubuloRE + 6) continue; la.push({ p, q: [v(), v(), v()] }); } }
const betas = []; for (const [k, m] of la.entries()) for (const b of ROS[k % ROS.length]) { const q = b.map((x, i) => x + m.p[i]); if (q[2] - RB > -2 || q[0] - RB < XHM + 6 || q[0] + RB > 1200 || q[1] < RB || q[1] > 800 - RB || dTubi(q) < RB + F.tubuloRE + BI + 6) continue; betas.push(q); molecola(q, oB, m.q, RB + 1); }
resoconto.push(`particella β: ${gb.glucosi} glucosi, raggio di girazione ${gb.raggioGirazione.toFixed(1)} nm → sfera di ${RB.toFixed(1)} nm (ingombro massimo Ø ${gb.diametro.toFixed(0)} nm); rosette ${la.length} (raggio medio ${ra.toFixed(0)} nm), β disegnate ${betas.length} (sezionate dal taglio)`);
// 5. citosol nel citoplasma, plasma nel lume, nelle fenestre e nello spazio di Disse
const hg = new Map(), kk = (p) => `${Math.floor(p[0] / 60)},${Math.floor(p[1] / 60)},${Math.floor(p[2] / 60)}`;
for (const b of betas) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let l = -1; l <= 1; l++) { const k = kk([b[0] + 60 * i, b[1] + 60 * j, b[2] + 60 * l]); (hg.get(k) ?? hg.set(k, []).get(k)).push(b); }
const fuoriBeta = (p, R) => (hg.get(kk(p)) ?? []).every((b) => Math.hypot(p[0] - b[0], p[1] - b[1], p[2] - b[2]) > RB + R + 0.5);
const fuoriP450 = (p, R) => dTubi(p) > F.tubuloRE + BI + 2 * p450.R + 0.6 + R;
const lc = liquido({ seme: I.seme(ind, 'vita/fegato/citosol'), scatola: [XHM, 0, -110, 1200, 800, 0], specie: cit.map((x) => ({ n: x.n, R: x.R })), phi: M.frazioneVolume(F.citosol), passate: 20,
  dentro: (p, R) => p[0] - R > XHM + onda(p[1], p[2]) + BI + 2 && p[0] + R < 1200 && p[1] - R > 0 && p[1] + R < 800 && p[2] + R < 0 && p[2] - R > -110 && fuoriBeta(p, R) && fuoriP450(p, R) });
for (const m of lc.molecole) molecola(m.p, oC + m.s, m.q);
const le = liquido({ seme: I.seme(ind, 'vita/fegato/endotelio'), scatola: [XE0, 0, -110, XE1, 800, 0], specie: cit.map((x) => ({ n: x.n, R: x.R })), phi: M.frazioneVolume(F.citosol), passate: 20,
  dentro: (p, R) => p[0] - R > XE0 + BI + 1 && p[0] + R < XE1 - BI - 1 && p[1] - R > 0 && p[1] + R < 800 && p[2] + R < 0 && p[2] - R > -110 && fen.every(([y, z]) => Math.hypot(p[1] - y, p[2] - z) > F.fenestraRaggio + BI + 12 + R) });
for (const m of le.molecole) molecola(m.p, oC + m.s, m.q);
const solidiEndo = (p, R) => (p[0] + R < XE0 - BI || p[0] - R > XE1 + BI || inFenestra(p, R));
const lp = liquido({ seme: I.seme(ind, 'vita/fegato/plasma'), scatola: [0, 0, -110, XHM, 800, 0], specie: pla.map((x) => ({ n: x.n, R: x.R })), phi: M.frazioneVolume(F.plasma), passate: 20,
  dentro: (p, R) => p[0] - R > 0 && p[0] + R < XHM + onda(p[1], p[2]) - BI - 1 && p[1] - R > 0 && p[1] + R < 800 && p[2] + R < 0 && p[2] - R > -110 && solidiEndo(p, R) && fuoriMV(p, R) });
for (const m of lp.molecole) molecola(m.p, m.s, m.q);
resoconto.push(`citosol ${lc.molecole.length} (φ ${lc.phi.toFixed(3)}), plasma ${lp.molecole.length} (φ ${lp.phi.toFixed(3)})`);
const testa = new Float32Array(NCEL * 4); liste.forEach((l, c) => { testa[c * 4] = voci.length; testa[c * 4 + 1] = l.length; for (const v of l) voci.push(v); });
let piuPiena = 0; for (let c = 0; c < NCEL; c++) piuPiena = Math.max(piuPiena, testa[c * 4 + 1]);
if (piuPiena > 96) throw new Error(`cella con ${piuPiena} voci: il visore ne legge 96`);
const dati = {
  K: STRUTTURE.map(([, c]) => h(c)), S, C, TS: [[...TL, CL]], NS: [[...NC, 0]], rib: [1, 1], seme: I.seme(ind, 'vita/fegato'),
  FE: Array.from({ length: 24 }, (_, i) => (fen[i] ? [fen[i][0], fen[i][1], 1, 0] : [0, 0, 0, 0])),
  MV: Array.from({ length: 16 }, (_, i) => (mv[i] ? [...asseMV(mv[i])[1], 1] : [0, 0, 0, 0])), MVB: Array.from({ length: 16 }, (_, i) => (mv[i] ? [mv[i][0], mv[i][1], 0, 0] : [0, 0, 0, 0])),
  ros: la.length ? la.reduce((m, r) => (betas.filter((b) => Math.hypot(b[0] - r.p[0], b[1] - r.p[1]) < ra).length > betas.filter((b) => Math.hypot(b[0] - m.p[0], b[1] - m.p[1]) < ra).length ? r : m), la[0]).p : [820, 400, -60],
  testo: `Il bordo di un epatocita tagliato a 0 nm. A sinistra il plasma del sinusoide (${F.plasma} g/L) e l'endotelio a setaccio con le fenestre (Ø ${2 * F.fenestraRaggio} nm); poi lo spazio di Disse con i microvilli dell'epatocita (fascio d'actina dentro). Nel citoplasma i tubuli del reticolo liscio coperti di citocromi P450 e le rosette di glicogeno: ogni particella β è cresciuta dagli enzimi fino a ${F.glucosiBeta} glucosi (raggio ${RB.toFixed(0)} nm), le rosette nascono per aggregazione. Colori illustrativi.`,
  leg: [...tutte.filter((x) => x.nome !== 'altre').map((x) => [x.nome, hex(x.tinta)]), ...STRUTTURE],
  citosol: { testa: Array.from(testa), voci: voci.flat().map((x) => Math.round(x * 1000) / 1000) },
};
const geo = { XE0, XE1, XHM, RF: F.fenestraRaggio, RM: F.microvilloRaggio, RB, D: 67, V: 0.5, NP: 1, PL: 1, PW: 1, PS: 1 };
let html = assembla(readFileSync(new URL('./vista_fegato.modello.html', import.meta.url), 'utf8')).replace('__DATI__', JSON.stringify(dati));
html = html.replaceAll('__SB__', String(oB)); for (const [k, v] of Object.entries(geo)) html = html.replaceAll(`__${k}__`, Number(v).toFixed(2));
writeFileSync(new URL('./vista_fegato.html', import.meta.url), html);
console.log(resoconto.join(' | '), `| voci ${voci.length}, cella più piena ${piuPiena}`);
if (!process.argv.includes('--niente-immagini')) {
  const require = createRequire(import.meta.url), { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const sole = process.argv.find((x) => x.startsWith('--vista='))?.slice(8);
  for (const [vista, nome] of [['paesaggio', '37_fegato_epatocita.png'], ['disse', '38_fegato_disse.png'], ['glicogeno', '39_fegato_glicogeno.png']]) {
    if (sole && sole !== vista) continue;
    const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
    pg.on('console', (m) => { if (!m.text().includes('GL Driver')) console.log('pagina:', m.text()); });
    await pg.goto('file://' + new URL('./vista_fegato.html', import.meta.url).pathname + '?t=0.3#' + vista, { timeout: 1800000 });
    await pg.waitForFunction('window.__pronto === true', null, { timeout: 1800000 });
    await pg.screenshot({ path: process.argv.find((x) => x.startsWith('--uscita='))?.slice(9) ?? `research_notes/Vita/immagini/${nome}` }); console.log(nome); await pg.close();
  }
  await b.close();
}
