// osteocita3d.mjs — L'OSTEOCITA NEL SUO CANALICOLO A SCALA MOLECOLARE (prototipo 22h). Scrive strumenti/vista_osteocita.html
// (non versionata) e tre immagini. Il piano z = 0 taglia per il lungo un processo dell'osteocita dentro il canalicolo:
// nel processo il citosol e un fascio d'actina (sezione = liquido di dischi); nello spazio pericellulare il fluido e le
// fibre d'ancoraggio (sparse come liquido sulla superficie); fuori la matrice ossea: fibrille dense (liquido di dischi)
// con l'idrossiapatite nelle zone di vuoto delle bande (bandeCollagene()). Numeri in molecole.js (OSSO, …).
import { assembla } from './visore_comune.mjs';
import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as I from '../src/vita/istologia.js';
import * as M from '../src/vita/molecole.js';
import { liquido } from '../src/vita/citosol.js';
const ind = 'cosmo 1/prova osso', Z = M.OSSO, C0 = M.CONNETTIVO, bande = M.bandeCollagene();
const hex = (c) => '#' + c.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255);
const PALETTA = { 'actina G': '#fff0c0', 'tubulina (dimeri)': '#9fc3d6', 'fimbrina': '#ff9a2a', 'altre': '#5f7d8a', 'albumina': '#ffc62a', 'osteopontina': '#ff3d9a' };
const STRUTTURE = [['membrana del processo', '#ffd9a8'], ['lamina limitante', '#a64dff'], ['', '#888888'], ['', '#888888'], ['', '#888888'], ['', '#888888'], ['', '#888888'], ['', '#888888'],
  ['actina F (fascio)', '#fff0c0'], ['collagene: sovrapposizione', '#ffe9d2'], ['collagene: vuoto', '#f2b48c'], ['idrossiapatite', '#c9f2ff'], ["fibre d'ancoraggio", '#2affa0']];
const prepara = (lista) => { const tot = lista.reduce((s, x) => s + x.quota / x.M, 0);
  return lista.map((x) => ({ ...x, n: x.quota / x.M / tot, r: M.raggioProteina(x.M / x.sub), R: M.raggioProteina(x.M), tinta: h(PALETTA[x.nome]) })); };
const cit = prepara(M.CITOSOL_OSTEOCITA), flu = prepara(M.FLUIDO_PERICELLULARE);
const elenco = [cit, [], flu, []]; let s0 = 0; const inizio = elenco.map((l) => { const a = s0; s0 += l.length; return a; });
const tutte = elenco.flat(), S = tutte.map((x) => [x.r, x.sub, 0, 0]), C = tutte.map((x) => x.tinta);
while (S.length < 24) { S.push([1, 1, 1, 0]); C.push([0.5, 0.5, 0.5]); }
const TES = [[[1200, 400, 24], 4], [[1200, 400, 400], 10], [[1200, 400, 400], 8], [[1200, 1000, 400], 20]];
const ext = (x) => x.r * (x.sub === 1 ? 1 : x.sub === 2 ? 1.85 : 2) + 1;
const w = (v, n) => ((v % n) + n) % n, voci = [], resoconto = [], TS = [], NS = []; let testa = [];
for (const [k, sp] of elenco.entries()) {
  const [TL, CL] = TES[k], NC = TL.map((x) => Math.round(x / CL)), NCEL = NC[0] * NC[1] * NC[2]; TS[k] = [...TL, CL]; NS[k] = [...NC, testa.length / 4];
  const liste = Array.from({ length: NCEL }, () => []);
  const metti = (lo, hi, voce) => { for (let i = Math.floor(lo[0] / CL); i <= Math.floor(hi[0] / CL); i++) for (let j = Math.floor(lo[1] / CL); j <= Math.floor(hi[1] / CL); j++) for (let l = Math.floor(lo[2] / CL); l <= Math.floor(hi[2] / CL); l++) liste[w(i, NC[0]) + NC[0] * (w(j, NC[1]) + NC[1] * w(l, NC[2]))].push(voce); };
  const segmenti = (punti, tipo, r) => { for (let i = 1; i < punti.length; i++) { const a = punti[i - 1].map((x, c) => w(x, TL[c])), b = a.map((x, c) => x + punti[i][c] - punti[i - 1][c]), e = r + 3;
    metti(a.map((x, c) => Math.min(x, b[c]) - e), a.map((x, c) => Math.max(x, b[c]) + e), [...a, tipo, ...b, r]); } };
  const lungoX = (y, z, q, tipo, r, amp) => { const punti = []; for (let x = 0; x <= TL[0]; x += 40) punti.push([x, y + amp * Math.sin(x / 300 + q[0] * 6), z + amp * Math.cos(x / 260 + q[1] * 6)]); segmenti(punti, tipo, r); };
  if (k === 0 || k === 2) {
    const conc = k === 0 ? Z.citosol : Z.pericellulare;
    const liq = liquido({ seme: I.seme(ind, `vita/osso/liquido ${k}`), scatola: [0, 0, 0, ...(k === 0 ? TL : [TL[0], TL[1], 24])], specie: sp.map((x) => ({ n: x.n, R: x.R })), phi: M.frazioneVolume(conc), passate: 40, periodico: true });
    for (const m of liq.molecole) { if (k === 2) m.p[2] += TL[2] - 24; const e = ext(sp[m.s]); metti(m.p.map((x) => x - e), m.p.map((x) => x + e), [...m.p, inizio[k] + m.s, ...m.q.map((x) => x - Math.floor(x)), 0]); }
    resoconto.push(`${k === 0 ? 'citosol' : 'fluido pericellulare'}: ${liq.molecole.length}, φ ${liq.phi.toFixed(3)}`);
  }
  if (k === 1) { // fascio d'actina: dischi d'ingombro (passo 12 nm) dentro il cerchio del fascio, metà inferiore (z < 0: intero sotto il taglio)
    const Rf = Z.fasciRaggio, Rd = Z.fascioPasso / 2;
    const liq = liquido({ seme: I.seme(ind, 'vita/osso/fascio'), scatola: [-Rf, -Rf, 0, Rf, Rf, 1], specie: [{ n: 1, R: Rd }], phi: Z.fascioFrazione, passate: 60, piano: true, dentro: (p, r) => Math.hypot(p[0], p[1]) + r < Rf && p[1] + r < -2 + Rf * 0 + 0 || false });
    for (const m of liq.molecole) lungoX(m.p[0], m.p[1], m.q, -2, M.SINAPSI.actinaRaggio, 0.6);
    resoconto.push(`fascio d'actina: ${liq.molecole.length} filamenti`);
  }
  if (k === 2) { // fibre d'ancoraggio: liquido di dischi sulla superficie srotolata del processo (x, arco), metà z < 0
    const rm = (Z.dendriteRaggio + Z.canalicoloRaggio) / 2, arco = Math.PI * rm, Ra = Z.ancoraggiPasso / 2;
    const liq = liquido({ seme: I.seme(ind, 'vita/osso/ancoraggi'), scatola: [0, 0, 0, TL[0], arco, 1], specie: [{ n: 1, R: Ra }], phi: 0.6, passate: 30, piano: true, dentro: (p, r) => p[1] - r > 0 && p[1] + r < arco });
    for (const m of liq.molecole) { const th = Math.PI + m.p[1] / rm, dy = Math.cos(th), dz = Math.sin(th), punti = [];
      for (let rr = Z.dendriteRaggio + 2; rr <= Z.canalicoloRaggio + 4; rr += 4) { const s = (rr - Z.dendriteRaggio) / 70, wob = 4 * Math.sin(s * 5 + m.q[0] * 6) * Math.sin(Math.PI * Math.min(1, s));
        punti.push([m.p[0] + wob, rr * dy - wob * dz * 0.5, TL[2] + rr * dz + wob * dy * 0.5]); }
      if (punti.every((q) => q[2] - TL[2] < -2)) segmenti(punti, -5, 1); }
    resoconto.push(`fibre d'ancoraggio: ${liq.molecole.length}`);
  }
  if (k === 3) { // matrice ossea: fibrille lungo x, sezione = liquido di dischi fuori dal canalicolo; scena y ∈ [−500,500), z ∈ [−400,0)
    const classi = 5, rr = Array.from({ length: classi }, (_, i) => Z.fibrillaRaggio[0] + ((Z.fibrillaRaggio[1] - Z.fibrillaRaggio[0]) * i) / (classi - 1));
    const dentro = (p, r) => Math.hypot(p[0], p[1]) - r > Z.canalicoloRaggio + 12 && p[1] + r < -2 && p[1] - r > -400 && Math.abs(p[0]) + r < 500;
    const liq = liquido({ seme: I.seme(ind, 'vita/osso/fibrille'), scatola: [-500, -400, 0, 500, 0, 1], specie: rr.map((R) => ({ n: 1, R: R + 2 })), phi: Z.fibrilleFrazione, passate: 30, piano: true, dentro });
    for (const m of liq.molecole) lungoX(m.p[0], TL[2] + m.p[1], m.q, -3, rr[m.s], 4);
    // minerale fuori dalle fibrille: lamelle di idrossiapatite (largh. ${Z.piastrina[1]}, spessore ${Z.piastrina[2]} nm), asse c lungo le fibrille,
    // tangenti alla fibrilla più vicina (Schwarcz 2014) [R]; inserimento casuale in sezione senza sovrapporsi, in colonne lungo x
    const FB = liq.molecole.map((m) => [m.p[0], m.p[1], rr[m.s] + 4 + 1.5]); const lam = []; let cm = 0; const vm = () => I.hashU(I.seme(ind, 'vita/osso/minerale'), cm++, 5);
    const [Lp, Wp, Tp] = Z.piastrina, area = 1000 * 400, obiettivo = Z.mineraleFuori * area * (1 - Z.fibrilleFrazione) / (Wp * Tp);
    const punti = (c, t) => [-2, -1, 0, 1, 2].map((i) => [c[0] + t[0] * i * Wp / 5, c[1] + t[1] * i * Wp / 5]);
    for (let tent = 0; tent < 400000 && lam.length < obiettivo; tent++) { const c = [-500 + 1000 * vm(), -400 + 400 * vm()]; if (!dentro(c, Wp / 2)) continue;
      let fv = null, dm = 1e9; for (const f of FB) { const d = Math.hypot(c[0] - f[0], c[1] - f[1]) - f[2]; if (d < dm) { dm = d; fv = f; } }
      let t; if (dm >= Tp / 2 && dm <= Tp + 4) { const rad = [c[0] - fv[0], c[1] - fv[1]], nr = Math.hypot(...rad); t = [-rad[1] / nr, rad[0] / nr]; } // aderisce a una fibrilla
      else { // o si impila su una lamella già posata (le lamelle extrafibrillari formano pile, Schwarcz 2014) [R]
        const v = lam.find((l) => { const d = [c[0] - l.c[0], c[1] - l.c[1]], n = [-l.t[1], l.t[0]], dn = Math.abs(d[0] * n[0] + d[1] * n[1]), dt = Math.abs(d[0] * l.t[0] + d[1] * l.t[1]); return dn > Tp + 0.6 && dn < Tp + 2.5 && dt < Wp * 0.5; });
        if (!v) continue; t = v.t; }
      const P = punti(c, t);
      if (P.some((q) => FB.some((f) => Math.hypot(q[0] - f[0], q[1] - f[1]) < f[2] + Tp / 2) || !dentro(q, 2))) continue;
      if (lam.some((l) => Math.hypot(l.c[0] - c[0], l.c[1] - c[1]) < Wp + 2 && l.P.some((a) => P.some((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < Tp + 1.2)))) continue;
      lam.push({ c, t, P }); }
    // ogni cristallo ha misure e posa sue: lunghezza 0,6–2 volte, larghezza 0,6–1 volta, inclinazione ±8°, spostamento ±2 nm [LIBERO, dentro le misure di Weiner e Traub]
    for (const l of lam) { const ang0 = Math.atan2(l.t[1], l.t[0]); let x = -Lp * vm();
      while (x < TL[0]) { const L = Lp * (0.6 + 1.4 * vm()), W = Math.floor(Wp * (0.6 + 0.4 * vm())), ang = ang0 + 0.28 * (vm() - 0.5), sh = 4 * (vm() - 0.5);
        const a = [w(x, TL[0]), w(l.c[0] + l.t[0] * sh, TL[1]), TL[2] + l.c[1] + l.t[1] * sh], b = [a[0] + L, a[1] + 1.5 * (vm() - 0.5), a[2] + 1.5 * (vm() - 0.5)], e = Wp / 2 + 4;
        metti([a[0] - e, a[1] - e, a[2] - e], [b[0] + e, a[1] + e, a[2] + e], [...a, -13, ...b, W * 10 + ang + 3.2]); x += L + 2 + 14 * vm(); } }
    resoconto.push(`minerale fuori dalle fibrille: ${lam.length} colonne di lamelle (${(100 * lam.length * Wp * Tp / (area * (1 - Z.fibrilleFrazione))).toFixed(0)}% dello spazio fra le fibrille, tetto ${Math.round(Z.mineraleFuori * 100)}%)`);
    resoconto.push(`fibrille: ${liq.molecole.length} (φ ${liq.phi.toFixed(2)}/${Z.fibrilleFrazione}), minerale nelle zone di vuoto (${Math.round(bande.vuoto * 100)}% del periodo)`);
  }
  const t = new Float32Array(NCEL * 4); liste.forEach((l, c) => { t[c * 4] = voci.length; t[c * 4 + 1] = l.length; for (const v of l) voci.push(v); }); testa = testa.concat(Array.from(t));
}
let piuPiena = 0; for (let c = 0; c < testa.length / 4; c++) piuPiena = Math.max(piuPiena, testa[c * 4 + 1]);
if (piuPiena > 48) throw new Error(`cella con ${piuPiena} voci: il visore ne legge 48`);
const dati = {
  K: STRUTTURE.map(([, c]) => h(c)), S, C, TS, NS, rib: [1, 1], seme: I.seme(ind, 'vita/osso'),
  testo: `Un processo di osteocita (Ø ${2 * Z.dendriteRaggio} nm) dentro il suo canalicolo (Ø ${2 * Z.canalicoloRaggio} nm), tagliato per il lungo. Nel processo un fascio d'actina; nello spazio pericellulare le fibre d'ancoraggio; intorno l'osso: fibrille di collagene al ${Z.fibrilleFrazione * 100}% con piastrine d'idrossiapatite (${Z.piastrina.join('×')} nm) nate nelle zone di vuoto delle bande. Colori illustrativi.`,
  leg: [...tutte.filter((x, i, a) => a.findIndex((y) => y.nome === x.nome) === i).map((x) => [x.nome, hex(x.tinta)]), ...STRUTTURE.filter(([n]) => n)],
  citosol: { testa, voci: voci.flat().map((x) => Math.round(x * 1000) / 1000) },
};
writeFileSync(new URL('./vista_osteocita.html', import.meta.url), assembla(readFileSync(new URL('./vista_osteocita.modello.html', import.meta.url), 'utf8')).replace('__DATI__', JSON.stringify(dati))
  .replaceAll('__D__', C0.collagenePeriodo.toFixed(1)).replaceAll('__V__', bande.vuoto.toFixed(4)).replaceAll('__NP__', Z.piastrinePerVuoto.toFixed(1))
  .replaceAll('__PL__', Z.piastrina[0].toFixed(1)).replaceAll('__PW__', Z.piastrina[1].toFixed(1)).replaceAll('__PS__', Z.piastrina[2].toFixed(1))
  .replace('__RD__', Z.dendriteRaggio.toFixed(1)).replace('__RC__', Z.canalicoloRaggio.toFixed(1)));
console.log(resoconto.join(' | '), `| voci ${voci.length}, cella più piena ${piuPiena}`);
if (!process.argv.includes('--niente-immagini')) {
  const require = createRequire(import.meta.url), { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const sole = process.argv.find((x) => x.startsWith('--vista='))?.slice(8);
  for (const [vista, nome] of [['paesaggio', '25_osteocita_canalicolo.png'], ['minerale', '26_osteocita_minerale.png'], ['dendrite', '27_osteocita_processo.png']]) {
    if (sole && sole !== vista) continue;
    const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
    pg.on('console', (m) => { if (!m.text().includes('GL Driver')) console.log('pagina:', m.text()); });
    await pg.goto('file://' + new URL('./vista_osteocita.html', import.meta.url).pathname + '?t=0.3#' + vista, { timeout: 900000 });
    await pg.waitForFunction('window.__pronto === true', null, { timeout: 900000 });
    await pg.screenshot({ path: process.argv.find((x) => x.startsWith('--uscita='))?.slice(9) ?? `research_notes/Vita/immagini/${nome}` }); console.log(nome); await pg.close();
  }
  await b.close();
}
