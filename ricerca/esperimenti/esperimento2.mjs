// Le tre strade insieme, sulle stesse 56 viste / 28 mai viste di esperimento.mjs:
//  A. un istinto che SCEGLIE (una forma intera o pezzi interi) invece di mescolare i numeri;
//  B. un odore che porti la forma (solo il senso della categoria, iperonimi vicini, parti ereditate);
//  C. l'occhio che generalizza: il collasso nelle 84 uscite, che parte dall'istinto o da una forma ricordata.
// Uso: node esperimento2.mjs   (serve la copia di artista-osservatore accanto a stateyour, per il lessico)
import { readFileSync } from 'node:fs';
import * as M from '../../src/forme/moscerino.js';
import { voto3d, TIPI_PEZZO } from '../../src/forme/sagoma.js';
import { sorgente } from '../../src/camera/eventi.js';

const dati = JSON.parse(readFileSync(new URL('../../src/forme/dati/parole.json', import.meta.url), 'utf8'));
const LETTURE = JSON.parse(readFileSync(new URL('./letture.json', import.meta.url), 'utf8'));
const LESSICO = JSON.parse(readFileSync(new URL('../../../artismi/artista-osservatore/app/public/lessico/lessico.json', import.meta.url), 'utf8'));
const S = LESSICO.syn, LX = LESSICO.lex;
const GIRI = +(process.env.GIRI ?? 200), PROVE = +(process.env.PROVE ?? 250), CERVELLI = +(process.env.CERVELLI ?? 3);

const tutte = Object.keys(dati.parole).filter((p) => (dati.parole[p].odori || []).length).sort();
const div = sorgente('forme/divisione');
const ord = [...tutte].sort((a, b) => div.serie(a)(0) - div.serie(b)(0));
const NUOVE = ord.slice(0, Math.round(tutte.length / 3)).sort(), VISTE = ord.slice(Math.round(tutte.length / 3)).sort();

// ---------- B. gli odori
const CONCRETE = new Set(['oggetto fatto', 'pianta', 'animale', 'corpo', 'cosa naturale', 'forma']);
function odoriVicini(parola, profondita = 2) {
  const cat = dati.parole[parola].categoria, fuori = new Set();
  let sensi = (LX[parola] ?? []).filter((i) => S[i][2] === 'n' && S[i][1] === cat);
  if (!sensi.length) sensi = (LX[parola] ?? []).filter((i) => S[i][2] === 'n' && CONCRETE.has(S[i][1]));
  for (const i of sensi) {
    fuori.add(`i:${i}`);
    // gli antenati vicini e le loro parti: «un lampione è una lampada, e la lampada ha un paralume»
    let livello = [i];
    for (let d = 0; d <= profondita; d++) {
      const prossimo = [];
      for (const j of livello) {
        if (d > 0) fuori.add(`h:${j}`);
        for (const p of S[j][4]) fuori.add(`p:${p}`);
        if (d === 0) for (const p of S[j][5]) fuori.add(`w:${p}`);
        prossimo.push(...S[j][3]);
      }
      livello = prossimo;
    }
  }
  return [...fuori].sort();
}
const ODORI = {
  attuali: (p) => dati.parole[p].odori,
  vicini: (p) => odoriVicini(p, 2),
};

function odore(m, voci) {
  const G = M.ANATOMIA.glomeruli, o = new Float32Array(G), dove = m.fonte.sotto('glomeruli');
  for (const v of voci) o[Math.min(G - 1, Math.floor(dove(v) * G))] += 1;
  let s = 0; for (const x of o) s += x * x; s = Math.sqrt(s) || 1;
  for (let i = 0; i < G; i++) o[i] /= s;
  return o;
}
function prepara(m, parole, quali) {
  return M.prepara(m, dati, parole).map((w) => { w.o = odore(m, ODORI[quali](w.parola)); w.accese = M.kenyon(m, w.o); return w; });
}

// ---------- l'insegnamento pulito (come in esperimento.mjs)
const PP = M.PER_PEZZO;
const ordina = (pezzi) => [...pezzi].sort((a, b) => (!!a.tolto - !!b.tolto) || TIPI_PEZZO.indexOf(a.tipo) - TIPI_PEZZO.indexOf(b.tipo) || a.cz - b.cz || a.cx - b.cx);
function insegnaPulita(m, ins, giri) {
  const bers = ins.map((w) => M.uscitePer(ordina(LETTURE[w.parola].pezzi)));
  const mas = ins.map((w) => { const n = LETTURE[w.parola].pezzi.length, k = new Uint8Array(M.USCITE).fill(1);
    for (let p = n; p < M.PEZZI; p++) for (let i = 1; i < PP; i++) k[p * PP + i] = 0; return k; });
  const out = new Float32Array(M.USCITE);
  for (let g = 0; g < giri; g++) ins.forEach((w, i) => {
    M.uscite(m, w.accese, m.W, m.b, out);
    const s = 1 / Math.sqrt(Math.max(1, w.accese.length));
    for (let u = 0; u < M.USCITE; u++) { if (!mas[i][u]) continue; const e = 0.25 * (bers[i][u] - out[u]);
      for (const k of w.accese) m.W[k * M.USCITE + u] += e * s; m.b[u] += e / ins.length; }
  });
}

// ---------- A. l'istinto che sceglie
const giudica = (w, pezzi) => voto3d(pezzi, w.V, M.CUBI, w.n);
// la memoria: una cellula d'uscita per parola vista, che ricorda le sue cellule di Kenyon accese (Hebb: un colpo solo).
// Vince la memoria con più cellule in comune: si richiama la sua forma intera.
function richiama(w, viste) {
  const mie = new Set(w.accese); let meglio = null, quante = -1;
  for (const v of viste) { let c = 0; for (const k of v.accese) if (mie.has(k)) c++; if (c > quante) { quante = c; meglio = v; } }
  return meglio;
}
// i pezzi interi: ogni pezzo detto dall'istinto si aggancia al pezzo più vicino di tutte le letture viste (memoria
// che pulisce, come un attrattore): niente numeri a metà tra due forme
function biblioteca(viste) { return viste.flatMap((v) => LETTURE[v.parola].pezzi); }
const lontano = (a, b) => (a.tipo === b.tipo ? 0 : 4) + Math.abs(a.cx - b.cx) + Math.abs(a.cz - b.cz) + Math.abs(a.w - b.w) + Math.abs((a.h ?? a.w) - (b.h ?? b.w)) + Math.abs((a.d ?? a.w) - (b.d ?? b.w)) + (!!a.tolto !== !!b.tolto ? 4 : 0) + (!!a.doppio !== !!b.doppio ? 1 : 0);
const aggancia = (pezzi, lib) => pezzi.map((p) => lib.reduce((m, q) => (lontano(p, q) < lontano(p, m) ? q : m)));

// ---------- C. il collasso nelle 84 uscite: (1+1)-ES con la regola di 1/5, i rami dalla sorgente, il pensiero in γ
function collassaUscite(w, inizio, nome, prove = PROVE, sigma = M.OPZIONI.sigma * 2) {
  const fonte = sorgente(`forme/collasso uscite/${nome}/${w.parola}`);
  let ora = Float32Array.from(inizio), bit = giudica(w, M.pezziDa(ora)).bit, s = sigma, ultimo = -1, pensiero = 0, tenuti = 0;
  const prova = new Float32Array(M.USCITE);
  for (let k = 0; k < prove; k++) {
    const u = fonte.serie(`ramo ${k}`);
    for (let j = 0; j < M.USCITE; j++) { const a = u(2 * j), b = u(2 * j + 1); prova[j] = ora[j] + s * Math.sqrt(-2 * Math.log(1 - a)) * Math.cos(2 * Math.PI * b); }
    const b2 = giudica(w, M.pezziDa(prova)).bit;
    if (b2 < bit) { ora = Float32Array.from(prova); bit = b2; pensiero += 2 * Math.floor(Math.log2(k - ultimo)) + 1; ultimo = k; tenuti++; s *= 1.5; }
    else s *= 1.5 ** -0.25;
  }
  pensiero += 2 * Math.floor(Math.log2(tenuti + 1)) + 1;
  const v = giudica(w, M.pezziDa(ora));
  return { bit: v.bit, iou: v.iou, pensiero };
}
// guardare tra i ricordi: il disegno sceglie la forma ricordata che costa meno (paga log2 dei ricordi per dire quale)
function guardaRicordi(w, viste) {
  let meglio = null;
  for (const v of viste) { const g = giudica(w, LETTURE[v.parola].pezzi); if (!meglio || g.bit < meglio.g.bit) meglio = { v, g }; }
  return { ...meglio, scelta: Math.log2(viste.length) };
}

// ---------- le misure
const media = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const R = {};
const nota = (k, v) => (R[k] ??= []).push(v);
const riga = (k, a) => console.log(`${k.padEnd(52)} ${media(a.map((x) => x.bit)).toFixed(0).padStart(5)} bit  IoU ${media(a.map((x) => x.iou)).toFixed(2)}`);

// diagnosi di B: l'odore predice la forma? correlazione di rango (Spearman) tra somiglianza d'odore e IoU dei disegni
function rangi(a) { const o = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]), r = new Float64Array(a.length); o.forEach(([, i], k) => { r[i] = k; }); return r; }
function spearman(x, y) { const a = rangi(x), b = rangi(y), n = a.length, ma = media([...a]), mb = media([...b]); let s = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { s += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return s / Math.sqrt(sa * sb); }
const iou2 = (A, B) => { let i = 0, u = 0; for (let k = 0; k < A.length; k++) { i += A[k] && B[k]; u += A[k] || B[k]; } return u ? i / u : 1; };
{
  const m = M.nasci('moscerino', null, { giudice: 'solido' });
  console.log('B. l\'odore predice la forma? (Spearman tra somiglianza d\'odore e IoU del disegno tipico, su tutte le coppie)');
  for (const quali of Object.keys(ODORI)) {
    const ins = prepara(m, tutte, quali), xs = [], ks = [], ys = [];
    for (let i = 0; i < ins.length; i++) for (let j = i + 1; j < ins.length; j++) {
      let c = 0; for (let g = 0; g < ins[i].o.length; g++) c += ins[i].o[g] * ins[j].o[g];
      const si = new Set(ins[i].accese); let k = 0; for (const x of ins[j].accese) if (si.has(x)) k++;
      xs.push(c); ks.push(k); ys.push(iou2(ins[i].T, ins[j].T));
    }
    const voci = tutte.map((p) => ODORI[quali](p).length);
    console.log(`   odori ${quali.padEnd(8)} glomeruli ρ=${spearman(xs, ys).toFixed(3)}  cellule di Kenyon ρ=${spearman(ks, ys).toFixed(3)}  (voci per parola: ${media(voci).toFixed(1)})`);
  }
  console.log();
}

for (let c = 0; c < CERVELLI; c++) {
  const nome = c ? `moscerino ${c + 1}` : 'moscerino';
  for (const quali of Object.keys(ODORI)) {
    const m = M.nasci(nome, null, { giudice: 'solido' });
    const V = prepara(m, VISTE, quali), N = prepara(m, NUOVE, quali);
    insegnaPulita(m, V, GIRI);
    const lib = biblioteca(V), tag = `[${quali}]`;
    const istinto = N.map((w) => M.uscite(m, w.accese));
    nota(`${tag} vuoto`, N.map((w) => giudica(w, [])));
    nota(`${tag} A0 istinto che mescola (oggi)`, N.map((w, i) => giudica(w, M.pezziDa(istinto[i]))));
    nota(`${tag} A1 istinto che richiama una forma intera`, N.map((w) => giudica(w, LETTURE[richiama(w, V).parola].pezzi)));
    nota(`${tag} A2 istinto a pezzi interi (agganciati)`, N.map((w, i) => giudica(w, aggancia(M.pezziDa(istinto[i]), lib))));
    nota(`${tag} C0 collasso nei pesi (collassa di oggi)`, N.map((w) => { const r = M.collassa(m, w, { prove: PROVE }); return { bit: r.bit, iou: r.iou, pensiero: r.bitPensiero }; }));
    nota(`${tag} C1 collasso nelle uscite, dall'istinto`, N.map((w, i) => collassaUscite(w, istinto[i], nome)));
    nota(`${tag} C2 collasso nelle uscite, dalla forma richiamata`, N.map((w) => collassaUscite(w, M.uscitePer(ordina(LETTURE[richiama(w, V).parola].pezzi)), nome)));
    nota(`${tag} C3 guarda i ricordi (sceglie col disegno)`, N.map((w) => { const r = guardaRicordi(w, V); return { bit: r.g.bit + r.scelta, iou: r.g.iou }; }));
    nota(`${tag} C4 guarda i ricordi, poi collassa`, N.map((w) => { const r = guardaRicordi(w, V); const c2 = collassaUscite(w, M.uscitePer(ordina(LETTURE[r.v.parola].pezzi)), nome); return { bit: c2.bit + r.scelta, iou: c2.iou }; }));
  }
  console.error(`fatto ${nome}`);
}
console.log(`mai viste: ${NUOVE.length} parole; lettura del maestro ${media(NUOVE.map((p) => LETTURE[p].bit)).toFixed(0)} bit; media su ${CERVELLI} cervelli`);
for (const [k, r] of Object.entries(R)) riga(k, r.flat());
