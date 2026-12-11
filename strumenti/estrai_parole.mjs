// estrai_parole.mjs — porta in stateyour le parole disegnate di Copibolo (artista-osservatore), per il moscerino
// (src/forme/moscerino.js). Si lancia una volta, con la cartella app/public di artista-osservatore:
//
//   node strumenti/estrai_parole.mjs ../artismi/artista-osservatore/app/public
//
// Scrive src/forme/dati/parole.json. Per ogni parola disegnata:
//   sagoma  la sagoma piena di Quick, Draw! (dove la cosa c'è per la maggioranza di chi l'ha disegnata), ridotta
//           da 64×64 a 32×32 per media: un byte per cella, 0..255, riga 0 in alto;
//   odori   le voci del lessico che la toccano: i suoi sensi concreti (i:), tutti i loro antenati «è un» (h:),
//           le parti (p:) e ciò di cui è parte (w:). Sono numeri di synset, quelli di lessico.json.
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

const parole = {};
for (const [parola, f] of Object.entries(forme.forme).sort(([a], [b]) => a.localeCompare(b, 'it'))) {
  parole[parola] = { en: f.en, n: f.n / 2, sagoma: riduci(f.pieno, f.n), odori: odori(parola) };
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
