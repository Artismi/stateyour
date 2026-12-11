// estrai_parole.mjs — porta in stateyour le parole disegnate di Copibolo (artista-osservatore), per il moscerino
// (src/forme/moscerino.js). Si lancia una volta, con la cartella app/public di artista-osservatore:
//
//   node strumenti/estrai_parole.mjs ../artismi/artista-osservatore/app/public
//
// Scrive src/forme/dati/parole.json. Per ogni parola disegnata:
//   sagoma  la sagoma piena di Quick, Draw! (dove la cosa c'è per la maggioranza di chi l'ha disegnata), ridotta
//           da 64×64 a 32×32 per media: un byte per cella, 0..255, riga 0 in alto. È una media di migliaia di
//           disegni: per questo è tonda anche quando la cosa ha gli spigoli;
//   disegni i disegni più tipici (i medoidi che Copibolo ha scelto), ognuno riempito dove i tratti lo chiudono:
//           32×32, un bit per cella (otto per byte, la prima nel bit alto). Questi gli spigoli li hanno;
//   odori   le voci del lessico che la toccano: i suoi sensi concreti (i:), tutti i loro antenati «è un» (h:),
//           le parti (p:) e ciò di cui è parte (w:). Sono numeri di synset, quelli di lessico.json.
//   categoria  la categoria del primo senso concreto (oggetto fatto, pianta, animale, corpo, cosa naturale, forma):
//           dice all'occhio come immaginare la cosa (occhio.modiPer).
// I sensi astratti (gruppo, azione, comunicazione…) non contano: si disegna la cosa, non la famiglia o la ditta.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const cartella = process.argv[2];
if (!cartella) { console.error('uso: node strumenti/estrai_parole.mjs <artista-osservatore/app/public>'); process.exit(1); }
const forme = JSON.parse(readFileSync(join(cartella, 'forme/forme.json'), 'utf8'));
const lessico = JSON.parse(readFileSync(join(cartella, 'lessico/lessico.json'), 'utf8'));
const S = lessico.syn, L = lessico.lex;
const CONCRETE = new Set(['oggetto fatto', 'pianta', 'animale', 'corpo', 'cosa naturale', 'forma']);

function odori(parola) {
  const fuori = new Set();
  const sensi = (L[parola] ?? []).filter((i) => S[i][2] === 'n' && CONCRETE.has(S[i][1]));
  const sali = (i, visti) => { for (const j of S[i][3]) if (!visti.has(j)) { visti.add(j); fuori.add(`h:${j}`); sali(j, visti); } };
  for (const i of sensi) {
    fuori.add(`i:${i}`);
    sali(i, new Set());
    for (const j of S[i][4]) fuori.add(`p:${j}`);
    for (const j of S[i][5]) fuori.add(`w:${j}`);
  }
  return [...fuori].sort();
}

function riduci(b64, n) {
  const p = Buffer.from(b64, 'base64'), m = n / 2, out = Buffer.alloc(m * m);
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
    const s = p[2 * y * n + 2 * x] + p[2 * y * n + 2 * x + 1] + p[(2 * y + 1) * n + 2 * x] + p[(2 * y + 1) * n + 2 * x + 1];
    out[y * m + x] = Math.round(s / 4);
  }
  return out.toString('base64');
}

// un disegno tipico (i tratti, in un riquadro 0..255) come sagoma piena: i tratti si tracciano spessi su 64×64, si
// riempie quello che i tratti chiudono (tutto ciò che dal bordo non si raggiunge), si riduce a 32×32 (piena se lo
// sono almeno due delle quattro celle). Il tratto spesso chiude anche i buchi piccoli tra un tratto e l'altro.
function riempi(tratti, n) {
  const N = 2 * n, M = new Uint8Array(N * N), raggio = 1.5, scala = N / 256;
  const punto = (x, y) => {
    for (let j = Math.floor(y - raggio); j <= Math.ceil(y + raggio); j++) for (let i = Math.floor(x - raggio); i <= Math.ceil(x + raggio); i++) {
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      if ((i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2 <= raggio * raggio) M[j * N + i] = 1;
    }
  };
  for (const [xs, ys] of tratti) {
    for (let k = 0; k < xs.length; k++) {
      const x1 = xs[k] * scala, y1 = ys[k] * scala, x0 = k ? xs[k - 1] * scala : x1, y0 = k ? ys[k - 1] * scala : y1;
      const passi = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
      for (let t = 0; t <= passi; t++) punto(x0 + (x1 - x0) * t / passi, y0 + (y1 - y0) * t / passi);
    }
  }
  // il fuori: tutto ciò che dal bordo si raggiunge senza passare sui tratti
  const fuori = new Uint8Array(N * N), coda = [];
  for (let k = 0; k < N; k++) for (const i of [k, (N - 1) * N + k, k * N, k * N + N - 1]) if (!M[i] && !fuori[i]) { fuori[i] = 1; coda.push(i); }
  while (coda.length) {
    const i = coda.pop(), x = i % N, y = (i / N) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = x + dx, b = y + dy, j = b * N + a;
      if (a >= 0 && b >= 0 && a < N && b < N && !M[j] && !fuori[j]) { fuori[j] = 1; coda.push(j); }
    }
  }
  // un bit per cella, otto celle per byte (la prima cella nel bit alto)
  const out = Buffer.alloc(n * n / 8);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let c = 0; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) c += fuori[(2 * y + dy) * N + 2 * x + dx] ? 0 : 1;
    if (c >= 2) { const k = y * n + x; out[k >> 3] |= 128 >> (k & 7); }
  }
  return out.toString('base64');
}

const parole = {};
for (const [parola, f] of Object.entries(forme.forme).sort(([a], [b]) => a.localeCompare(b, 'it'))) {
  const primo = (L[parola] ?? []).find((i) => S[i][2] === 'n' && CONCRETE.has(S[i][1]));
  parole[parola] = { en: f.en, n: f.n / 2, sagoma: riduci(f.pieno, f.n), disegni: f.tipici.map((t) => riempi(t, f.n / 2)), odori: odori(parola), categoria: primo === undefined ? null : S[primo][1] };
}
const qui = dirname(fileURLToPath(import.meta.url));
mkdirSync(join(qui, '../src/forme/dati'), { recursive: true });
writeFileSync(join(qui, '../src/forme/dati/parole.json'), JSON.stringify({
  fonti: {
    sagome: forme.fonte,
    odori: lessico.fonte,
    via: 'Copibolo (Artismi/artista-osservatore, app/public/forme e app/public/lessico), estratte con strumenti/estrai_parole.mjs',
  },
  parole,
}));
console.log(`${Object.keys(parole).length} parole, ${Object.values(parole).filter((p) => !p.odori.length).length} senza odori`);
