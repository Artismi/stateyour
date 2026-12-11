// Il confronto vero: parole viste e mai viste, odori pesati o no, insegnamento pulito o no, ES contro node perturbation.
// Uso: node esperimento.mjs   (variabili: GIRI=200 GEN=30 CERVELLI=3)
import { readFileSync } from 'node:fs';
import * as M from '../../src/forme/moscerino.js';
import { voto3d, TIPI_PEZZO } from '../../src/forme/sagoma.js';
import { sorgente } from '../../src/camera/eventi.js';

const GIRI = +(process.env.GIRI ?? 200), GEN = +(process.env.GEN ?? 30), CERVELLI = +(process.env.CERVELLI ?? 3);
const dati = JSON.parse(readFileSync('../../src/forme/dati/parole.json', 'utf8'));
const LETTURE = JSON.parse(readFileSync(new URL('./letture.json', import.meta.url), 'utf8'));
const tutte = Object.keys(dati.parole).filter((p) => (dati.parole[p].odori || []).length).sort();

// la divisione: un terzo mai visto, scelto dalla sorgente (non a mano)
const div = sorgente('forme/divisione');
const ord = [...tutte].sort((a, b) => div.serie(a)(0) - div.serie(b)(0));
const NUOVE = ord.slice(0, Math.round(tutte.length / 3)).sort(), VISTE = ord.slice(Math.round(tutte.length / 3)).sort();
console.log(`viste ${VISTE.length}, mai viste ${NUOVE.length}: ${NUOVE.join(' ')}\n`);

// ---------- gli odori
const df = new Map();
for (const p of VISTE) for (const v of new Set(dati.parole[p].odori)) df.set(v, (df.get(v) || 0) + 1);
const N = VISTE.length;
const PESI = {
  piatto: () => 1,
  // rarità sulle sole parole viste (Sparck Jones 1972, idf con lisciatura +1): ciò che hanno tutte pesa 0
  idf: (v) => Math.log((N + 1) / ((df.get(v) || 0) + 1)),
};
function odore(m, voci, peso) {
  const G = M.ANATOMIA.glomeruli, o = new Float32Array(G), dove = m.fonte.sotto('glomeruli');
  for (const v of voci) o[Math.min(G - 1, Math.floor(dove(v) * G))] += peso(v);
  let s = 0; for (const x of o) s += x * x; s = Math.sqrt(s) || 1;
  for (let i = 0; i < G; i++) o[i] /= s;
  return o;
}
function prepara(m, parole, peso) {
  return M.prepara(m, dati, parole).map((w) => {
    w.o = odore(m, dati.parole[w.parola].odori, PESI[peso]);
    w.accese = M.kenyon(m, w.o);
    return w;
  });
}

// ---------- l'insegnamento
const PP = M.PER_PEZZO, T = TIPI_PEZZO.length;
const ordina = (pezzi) => [...pezzi].sort((a, b) => (!!a.tolto - !!b.tolto) || TIPI_PEZZO.indexOf(a.tipo) - TIPI_PEZZO.indexOf(b.tipo) || a.cz - b.cz || a.cx - b.cx);
// pulito: pezzi in ordine fisso; negli slot chiusi conta solo il «c'è»; anche le soglie imparano.
// Regola del delta normalizzata (NLMS, Nagumo e Noda 1967): l'ingresso è (s,…,s,1) con |x|² = A·s² + 1 = 2, passo ½
function insegnaPulita(m, ins, giri) {
  const bers = ins.map((w) => M.uscitePer(ordina(LETTURE[w.parola].pezzi)));
  const maschere = ins.map((w) => { const P = ordina(LETTURE[w.parola].pezzi), k = new Uint8Array(M.USCITE).fill(1);
    for (let p = P.length; p < M.PEZZI; p++) for (let i = 1; i < PP; i++) k[p * PP + i] = 0; return k; });
  const out = new Float32Array(M.USCITE);
  for (let g = 0; g < giri; g++) ins.forEach((w, i) => {
    M.uscite(m, w.accese, m.W, m.b, out);
    const s = 1 / Math.sqrt(Math.max(1, w.accese.length));
    for (let u = 0; u < M.USCITE; u++) {
      if (!maschere[i][u]) continue;
      const e = 0.25 * (bers[i][u] - out[u]);
      for (const k of w.accese) m.W[k * M.USCITE + u] += e * s;
      m.b[u] += e / ins.length; // la soglia è di tutte le parole: la sua parte è un N-esimo
    }
  });
}

// ---------- node perturbation: si scuotono le 84 uscite di ogni parola, non le sinapsi
function bitDa(m, w, out) { return voto3d(M.pezziDa(out), w.V, M.CUBI, w.n).bit; }
function generazioneNP(m, ins, { coppie = 24, sigma = 0.15, passo = 1 } = {}) {
  const fonte = m.fonte.sotto(`NP ${m.generazione}`);
  const base = ins.map((w) => M.uscite(m, w.accese));
  const prima = ins.reduce((a, w, i) => a + bitDa(m, w, base[i]), 0) / ins.length;
  const Wp = new Float32Array(m.W), bp = new Float32Array(m.b);
  const dW = new Float32Array(m.W.length), conta = new Int32Array(M.ANATOMIA.kenyon);
  ins.forEach((w, i) => {
    const u = fonte.serie(w.parola), xi = [], piu = [], meno = [], o = new Float32Array(M.USCITE);
    for (let c = 0; c < coppie; c++) {
      const x = new Float32Array(M.USCITE);
      for (let j = 0; j < M.USCITE; j++) { const a = u(2 * (c * M.USCITE + j)), b = u(2 * (c * M.USCITE + j) + 1); x[j] = Math.sqrt(-2 * Math.log(1 - a)) * Math.cos(2 * Math.PI * b); }
      xi.push(x);
      for (let j = 0; j < M.USCITE; j++) o[j] = base[i][j] + sigma * x[j]; piu.push(bitDa(m, w, o));
      for (let j = 0; j < M.USCITE; j++) o[j] = base[i][j] - sigma * x[j]; meno.push(bitDa(m, w, o));
    }
    const tutti = [...piu.map((v, c) => [v, 2 * c]), ...meno.map((v, c) => [v, 2 * c + 1])].sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    const rango = new Float32Array(2 * coppie); tutti.forEach(([, j], r) => { rango[j] = r / (tutti.length - 1) - 0.5; });
    const dOut = new Float32Array(M.USCITE);
    for (let c = 0; c < coppie; c++) { const f = rango[2 * c] - rango[2 * c + 1]; for (let j = 0; j < M.USCITE; j++) dOut[j] -= (passo / coppie) * sigma * f * xi[c][j]; }
    // lo spostamento voluto dell'uscita, diviso sulle cellule accese: ognuna ne porta la sua parte (· √A, perché l'uscita somma / √A)
    const s = 1 / Math.sqrt(Math.max(1, w.accese.length));
    for (const k of w.accese) { conta[k]++; const r = k * M.USCITE; for (let j = 0; j < M.USCITE; j++) dW[r + j] += dOut[j] * s; }

  });
  // media per cellula: una cellula accesa da molte parole non somma tutte le loro richieste
  for (let k = 0; k < M.ANATOMIA.kenyon; k++) if (conta[k]) { const r = k * M.USCITE; for (let j = 0; j < M.USCITE; j++) m.W[r + j] += dW[r + j] / conta[k]; }

  const dopo = M.bitMedi(m, ins);
  if (dopo > prima) { m.W.set(Wp); m.b.set(bp); }
  m.generazione++;
}

// ---------- le misure
const media = (a) => a.reduce((x, y) => x + y, 0) / a.length;
function misura(m, ins) { const d = ins.map((w) => M.di(m, w)); return { bit: media(d.map((x) => x.bit)), iou: media(d.map((x) => x.iou)) }; }
function fissa(ins, pezziDi) { const d = ins.map((w) => voto3d(pezziDi(w), w.V, M.CUBI, w.n)); return { bit: media(d.map((x) => x.bit)), iou: media(d.map((x) => x.iou)) }; }
const cos = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const riga = (nome, v, n) => console.log(`${nome.padEnd(34)} viste ${v.bit.toFixed(0).padStart(5)} bit  IoU ${v.iou.toFixed(2)}   mai viste ${n.bit.toFixed(0).padStart(5)} bit  IoU ${n.iou.toFixed(2)}`);

const risultati = {};
const nota = (nome, v, n) => { (risultati[nome] ??= []).push([v, n]); };

for (let c = 0; c < CERVELLI; c++) {
  const nome = c ? `moscerino ${c + 1}` : 'moscerino';
  console.log(`--- ${nome}`);
  for (const peso of ['piatto', 'idf']) {
    const m0 = M.nasci(nome, null, { giudice: 'solido' });
    const V = prepara(m0, VISTE, peso), Nv = prepara(m0, NUOVE, peso);
    if (c === 0) {
      const L = (w) => LETTURE[w.parola].pezzi;
      // il vicino: la lettura della parola vista con l'odore più simile (quello che il moscerino può sperare di fare)
      const vicino = (w) => LETTURE[V.reduce((best, v) => (cos(v.o, w.o) > cos(best.o, w.o) ? v : best)).parola].pezzi;
      if (peso === 'piatto') {
        riga('lettura (il maestro)', fissa(V, L), fissa(Nv, L)); riga('vuoto', fissa(V, () => []), fissa(Nv, () => []));
        // una forma sola per tutte: la lettura vista che costa meno, in media, sulle viste
        const costo = (P, ins) => media(ins.map((w) => voto3d(P, w.V, M.CUBI, w.n).bit));
        const una = V.map((v) => [costo(L(v), V), v.parola]).sort((a, b) => a[0] - b[0])[0][1];
        riga(`una forma per tutte («${una}»)`, fissa(V, () => LETTURE[una].pezzi), fissa(Nv, () => LETTURE[una].pezzi));
        // una forma per categoria del lessico, scelta allo stesso modo tra le viste di quella categoria
        const cat = (w) => dati.parole[w.parola].categoria ?? '-', perCat = new Map();
        for (const c of new Set(V.map(cat))) { const Vc = V.filter((v) => cat(v) === c); perCat.set(c, Vc.map((v) => [costo(L(v), Vc), v.parola]).sort((a, b) => a[0] - b[0])[0][1]); }
        riga('una forma per categoria', fissa(V, (w) => LETTURE[perCat.get(cat(w)) ?? una].pezzi), fissa(Nv, (w) => LETTURE[perCat.get(cat(w)) ?? una].pezzi));
      }
      riga(`vicino per odore (${peso})`, fissa(V, vicino), fissa(Nv, vicino));
      riga(`nato, mai istruito (${peso})`, misura(m0, V), misura(m0, Nv));
    }
    for (const modo of ['delta', 'pulita']) {
      const m = M.nasci(nome, null, { giudice: 'solido' });
      if (modo === 'delta') M.insegna(m, V, V.map((w) => LETTURE[w.parola]), { giri: GIRI }); else insegnaPulita(m, V, GIRI);
      const k = `${peso} + ${modo}`, a = misura(m, V), b = misura(m, Nv); riga(k, a, b); nota(k, a, b);
      if (peso === 'idf' || modo === 'delta') {
        for (const metodo of ['ES', 'NP']) {
          const m2 = { ...m, W: new Float32Array(m.W), b: new Float32Array(m.b), generazione: 0 };
          for (let g = 0; g < GEN; g++) metodo === 'ES' ? M.generazione(m2, V, { prudente: true }) : generazioneNP(m2, V);
          const k2 = `${k} + ${GEN} ${metodo}`, a2 = misura(m2, V), b2 = misura(m2, Nv); riga(k2, a2, b2); nota(k2, a2, b2);
        }
      }
    }
  }
}
if (CERVELLI > 1) {
  console.log(`\n--- media su ${CERVELLI} cervelli`);
  for (const [k, r] of Object.entries(risultati)) riga(k, { bit: media(r.map((x) => x[0].bit)), iou: media(r.map((x) => x[0].iou)) }, { bit: media(r.map((x) => x[1].bit)), iou: media(r.map((x) => x[1].iou)) });
}
