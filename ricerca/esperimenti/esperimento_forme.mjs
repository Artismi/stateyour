// esperimento_forme.mjs — lo script di Gemini, copiato com'è; cambiati solo i percorsi degli import
import { readFileSync } from 'node:fs';
import * as M from '../../src/forme/moscerino.js';
import { TIPI_PEZZO, voto, voto3d } from '../../src/forme/sagoma.js';

const dati = JSON.parse(readFileSync('../../src/forme/dati/parole.json', 'utf8'));
const GIUDICE = process.env.GIUDICE ?? 'solido';
const GIRI = +(process.env.GIRI ?? 80);

const normale = (u, k) => {
  const a = u(2 * k), b = u(2 * k + 1);
  return Math.sqrt(-2 * Math.log(1 - a)) * Math.cos(2 * Math.PI * b);
};

const USATI_DA_TIPO = Object.freeze({
  blocco:  [true, true, true, true, true, false],
  colonna: [true, true, true, false, true, false],
  palla:   [true, true, true, false, true, false],
  cono:    [true, true, true, false, true, true],
  tetto:   [true, true, true, true, true, false],
});

function generazioneNP(m, insieme, opzioni = {}) {
  const O = { ...M.OPZIONI, ...opzioni };
  const A = Math.max(1, Math.round(M.ANATOMIA.kenyon * M.ANATOMIA.accese));
  const fonte = m.fonte.sotto(`generazioneNP ${m.generazione}`);
  const outBase = insieme.map((w) => M.uscite(m, w.accese));
  const evalOut = (w, outVec) => {
    const pezzi = M.pezziDa(outVec);
    return (m.giudice === 'solido' ? voto3d(pezzi, w.V, M.CUBI, w.n) : voto(pezzi, w.T, w.n)).bit;
  };
  const prove = [];
  const cand = new Float32Array(M.USCITE);
  for (let c = 0; c < O.coppie; c++) {
    const u = fonte.serie(`scossa ${c}`);
    const xi = insieme.map((_, i) => {
      const v = new Float32Array(M.USCITE);
      for (let j = 0; j < M.USCITE; j++) v[j] = normale(u, i * M.USCITE + j);
      return v;
    });
    const piu = insieme.map((w, i) => { for (let j = 0; j < M.USCITE; j++) cand[j] = outBase[i][j] + O.sigma * xi[i][j]; return evalOut(w, cand); });
    const meno = insieme.map((w, i) => { for (let j = 0; j < M.USCITE; j++) cand[j] = outBase[i][j] - O.sigma * xi[i][j]; return evalOut(w, cand); });
    prove.push({ xi, piu, meno });
  }
  const Wprima = O.prudente ? new Float32Array(m.W) : null;
  const bprima = O.prudente ? new Float32Array(m.b) : null;
  const prima = O.prudente ? M.bitMedi(m, insieme) : 0;
  const scala = O.passo / O.coppie;
  const dW = new Float32Array(m.W.length);
  const cntKC = new Int32Array(M.ANATOMIA.kenyon);
  const db = new Float32Array(M.USCITE);
  insieme.forEach((w, i) => {
    const tutti = prove.flatMap((p, c) => [[p.piu[i], 2 * c], [p.meno[i], 2 * c + 1]]).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    const rango = new Float32Array(2 * O.coppie);
    tutti.forEach(([, j], r) => { rango[j] = r / (tutti.length - 1) - 0.5; });
    const dOut = new Float32Array(M.USCITE);
    prove.forEach((p, c) => {
      const f = rango[2 * c] - rango[2 * c + 1];
      if (!f) return;
      for (let j = 0; j < M.USCITE; j++) dOut[j] -= scala * O.sigma * f * p.xi[i][j];
    });
    const s = 1 / Math.sqrt(Math.max(1, w.accese.length));
    for (const k of w.accese) {
      cntKC[k]++;
      const r = k * M.USCITE;
      for (let j = 0; j < M.USCITE; j++) dW[r + j] += dOut[j] * s;
    }
    for (let j = 0; j < M.USCITE; j++) db[j] += dOut[j] / (insieme.length * Math.sqrt(A));
  });
  for (let k = 0; k < M.ANATOMIA.kenyon; k++) {
    if (!cntKC[k]) continue;
    const inv = 1 / cntKC[k], r = k * M.USCITE;
    for (let j = 0; j < M.USCITE; j++) m.W[r + j] += dW[r + j] * inv;
  }
  for (let j = 0; j < M.USCITE; j++) m.b[j] += db[j];
  let accettato = true;
  if (O.prudente && M.bitMedi(m, insieme) > prima) { m.W.set(Wprima); m.b.set(bprima); accettato = false; }
  m.generazione++;
  let migliore = 0;
  insieme.forEach((_, i) => { migliore += Math.min(...prove.map((p) => Math.min(p.piu[i], p.meno[i]))); });
  return { generazione: m.generazione, migliore: migliore / insieme.length, accettato };
}

function ordinaPezzi(pezzi) {
  return [...pezzi].sort((a, b) => {
    if (Boolean(a.tolto) !== Boolean(b.tolto)) return a.tolto ? 1 : -1;
    if (Math.abs(b.cz - a.cz) > 1e-6) return b.cz - a.cz;
    return a.cx - b.cx;
  });
}

function mascheraPezzi(pezzi) {
  const mask = new Uint8Array(M.USCITE), T = TIPI_PEZZO.length;
  for (let p = 0; p < M.PEZZI; p++) {
    const o = p * M.PER_PEZZO, x = pezzi[p];
    mask[o] = 1;
    if (!x) continue;
    for (let i = 0; i < T; i++) mask[o + 1 + i] = 1;
    const v = o + 1 + T, usati = USATI_DA_TIPO[x.tipo] ?? [true, true, true, true, true, true];
    for (let j = 0; j < 6; j++) if (usati[j]) mask[v + j] = 1;
    mask[v + 6] = 1; mask[v + 7] = 1;
  }
  return mask;
}

function insegnaPulita(m, insieme, letture, { giri = 80 } = {}) {
  const ordinate = letture.map((l) => ordinaPezzi(l.pezzi));
  const bersagli = ordinate.map((p) => M.uscitePer(p));
  const maschere = ordinate.map((p) => mascheraPezzi(p));
  const out = new Float32Array(M.USCITE), invN = 1 / Math.max(1, insieme.length);
  for (let g = 0; g < giri; g++) {
    insieme.forEach((w, i) => {
      M.uscite(m, w.accese, m.W, m.b, out);
      const s = 1 / Math.sqrt(Math.max(1, w.accese.length)), mask = maschere[i];
      for (let u = 0; u < M.USCITE; u++) {
        if (!mask[u]) continue;
        const err = bersagli[i][u] - out[u];
        m.b[u] += 0.25 * invN * err;
        for (const k of w.accese) m.W[k * M.USCITE + u] += 0.5 * err * s;
      }
    });
  }
}

function calcolaPesiIC(datiParole, paroleTrain) {
  const df = new Map();
  for (const p of paroleTrain) for (const v of new Set(datiParole[p].odori)) df.set(v, (df.get(v) || 0) + 1);
  const N = paroleTrain.length, ic = new Map();
  for (const [v, count] of df.entries()) ic.set(v, Math.log(N / count));
  return ic;
}

function odoreIC(m, voci, icMap, maxIC) {
  const G = M.ANATOMIA.glomeruli, o = new Float32Array(G), dove = m.fonte.sotto('glomeruli');
  for (const v of voci) {
    const peso = icMap.has(v) ? icMap.get(v) : maxIC;
    if (peso <= 0) continue;
    o[Math.min(G - 1, Math.floor(dove(v) * G))] += peso;
  }
  let s = 0; for (const x of o) s += x * x; s = Math.sqrt(s) || 1;
  for (let i = 0; i < G; i++) o[i] /= s;
  return o;
}

function splitStratificato(datiParole, semeFonte) {
  const tutte = Object.keys(datiParole).sort(), perCat = new Map();
  for (const p of tutte) { const c = datiParole[p].categoria ?? '(nessuna)'; if (!perCat.has(c)) perCat.set(c, []); perCat.get(c).push(p); }
  const rand = semeFonte.sotto('split90').serie('ordine');
  const train = [], test = [];
  let idx = 0;
  for (const [, lista] of [...perCat.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const mescolata = lista.map((p) => [rand(idx++), p]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const nTest = Math.max(1, Math.round(mescolata.length * (20 / 90)));
    test.push(...mescolata.slice(0, nTest));
    train.push(...mescolata.slice(nTest));
  }
  while (test.length > 20) train.push(test.pop());
  while (test.length < 20 && train.length > 0) test.push(train.pop());
  return { train: train.sort(), test: test.sort() };
}

const jaccardKC = (a, b) => {
  const sa = new Set(a.accese), sb = new Set(b.accese);
  let inter = 0; for (const x of sa) if (sb.has(x)) inter++;
  return inter / (sa.size + sb.size - inter || 1);
};

console.log('=== ESPERIMENTO 1: Da zero su 10 parole (ES attuale vs Node Perturbation) ===');
const PAROLE10 = ['tazza', 'faro', 'fungo', 'candela', 'albero', 'casa', 'sedia', 'tavolo', 'castello', 'chiesa'];
for (const [nome, fn] of [['ES_attuale', M.generazione], ['Node_Perturbation', generazioneNP]]) {
  const m = M.nasci('exp1', null, { giudice: GIUDICE });
  const ins = M.prepara(m, dati, PAROLE10);
  const t0 = performance.now();
  const serie = [Math.round(M.bitMedi(m, ins))];
  for (let g = 1; g <= 60; g++) { fn(m, ins, { prudente: true }); if (g % 15 === 0) serie.push(Math.round(M.bitMedi(m, ins))); }
  console.log(`${nome.padEnd(18)} | gen 0,15,30,45,60 = [${serie.join(', ')}] | ${((performance.now() - t0) / 1000).toFixed(2)}s`);
}

console.log('\n=== ESPERIMENTO 2: 70 viste / 20 mai viste (giudice:', GIUDICE, ', giri delta:', GIRI, ') ===');
const mRef = M.nasci('exp2', null, { giudice: GIUDICE });
const { train, test } = splitStratificato(dati.parole, mRef.fonte);
console.log(`Train (${train.length}), Test mai viste (${test.length}): ${test.join(', ')}`);
const insTrainBase = M.prepara(mRef, dati, train);
const tLett = performance.now();
const lettureTrain = insTrainBase.map((w) => M.leggi(mRef, w));
console.log(`Lettura 70 train in ${((performance.now() - tLett) / 1000).toFixed(1)}s | media lettura = ${(lettureTrain.reduce((s, l) => s + l.bit, 0) / train.length).toFixed(1)} bit`);
const icMap = calcolaPesiIC(dati.parole, train), maxIC = Math.log(train.length);

function valutaModello(etichetta, { usaNP = false, deltaPulita = false, usaIC = false }) {
  const m = M.nasci('exp2', null, { giudice: GIUDICE });
  const insTr = M.prepara(m, dati, train), insTe = M.prepara(m, dati, test);
  if (usaIC) for (const w of [...insTr, ...insTe]) w.accese = M.kenyon(m, odoreIC(m, dati.parole[w.parola].odori, icMap, maxIC));
  if (deltaPulita) insegnaPulita(m, insTr, lettureTrain, { giri: GIRI }); else M.insegna(m, insTr, lettureTrain, { giri: GIRI });
  const genFn = usaNP ? generazioneNP : M.generazione;
  for (let g = 0; g < 15; g++) genFn(m, insTr, { prudente: true });
  const resTr = insTr.map((w) => M.di(m, w)), resTeIst = insTe.map((w) => M.di(m, w)), resTeCol = insTe.map((w) => M.collassa(m, w, { prove: 250 }));
  const media = (arr, fn) => arr.reduce((s, x) => s + fn(x), 0) / arr.length;
  console.log(`${etichetta.padEnd(28)} | Viste: ${media(resTr, (x) => x.bit).toFixed(1)}b (IoU ${media(resTr, (x) => x.iou).toFixed(2)}) | MaiViste Istinto: ${media(resTeIst, (x) => x.bit).toFixed(1)}b (IoU ${media(resTeIst, (x) => x.iou).toFixed(2)}) | Collassa: ${media(resTeCol, (x) => x.bit).toFixed(1)}b (pensiero ${media(resTeCol, (x) => x.bitPensiero).toFixed(1)}b)`);
  const tutto = M.prepara(m, dati, ['faro', 'lampione', 'casa', 'castello', 'sedia', 'panchina', 'albero', 'palma']);
  if (usaIC) for (const w of tutto) w.accese = M.kenyon(m, odoreIC(m, dati.parole[w.parola].odori, icMap, maxIC));
  const mappa = Object.fromEntries(tutto.map((w) => [w.parola, w]));
  console.log(`   Jaccard KC (${usaIC ? 'con IC' : 'piatto'}): faro/lampione=${jaccardKC(mappa.faro, mappa.lampione).toFixed(2)}, casa/castello=${jaccardKC(mappa.casa, mappa.castello).toFixed(2)}, faro/albero=${jaccardKC(mappa.faro, mappa.albero).toFixed(2)}`);
}

valutaModello('A. Delta attuale + ES',      { usaNP: false, deltaPulita: false, usaIC: false });
valutaModello('B. Delta attuale + NP',      { usaNP: true,  deltaPulita: false, usaIC: false });
valutaModello('C. Delta pulita + NP',       { usaNP: true,  deltaPulita: true,  usaIC: false });
valutaModello('D. Delta pulita + IC + NP',  { usaNP: true,  deltaPulita: true,  usaIC: true  });
