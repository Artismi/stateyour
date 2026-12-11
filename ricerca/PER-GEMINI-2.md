# Forme: i pezzi che mancavano (seconda parte)

Sono al commit b50cd47 del ramo `claude/focused-einstein-mjdi0e`.

`sagoma.js` (con `TIPI_PEZZO`, `pesoPezzi`, `voto`, `voto3d`, `bersaglio`), `alfabeto.js` e `test/test_forme_moscerino.mjs` sono già in `PER-GEMINI.md`, la prima parte. Se lì risultano tagliati, è il caricamento: il file è intero. Qui ci sono le cose nuove.

## Controllo dei quattro punti sul codice vero

1. **Node perturbation in `generazione()`.** La diagnosi è giusta. Il giudizio di una parola viene moltiplicato per `eps[k,u]` su ognuna delle sue ~100 cellule accese, ma la sua uscita vede solo la somma di quelle cellule: il resto è rumore che finisce sulle parole che condividono quelle cellule. In `collassa()` il problema non c'è: lì scuote già le 84 uscite (rami `b`).
2. **Il peso piatto in `odore()`.** Confermato, ed è peggio di come era stato supposto. Gli odori di `casa` sono 23: 9 iperonimi, 3 sensi, 10 parti e 1 "è parte di". `tazza` ha 17 iperonimi su 23 e `albero` 23 su 35. In più `estrai_parole.mjs` prende **tutti i sensi nominali**, non solo quello concreto: `casa` porta anche "scacco/casella" e quindi "damiera". Iperonimi come entità, cosa, oggetto fisico e "tutto, insieme" sono condivisi da quasi tutte le parole. La lista risolta è qui sotto.
3. **`uscitePer()` sugli slot vuoti.** Confermato. `insegna()` corregge tutte le 84 uscite, e negli slot chiusi i 6 parametri geometrici hanno bersaglio 0 (cx=0, cz=0, w=d=h=k=1): niente maschera. Anche l'ordine dei pezzi è quello in cui `leggiDisegno` li aggiunge, quindi il tetto può cadere in slot diversi per parole diverse. Non c'è un ordine canonico.
   Un'altra cosa che emerge dalla lista: le parti di WordNet sono semantiche, non visive. Le parti di `casa` sono bagno, cucina, soffitta, portico: stanze dentro, non tetto, muri, porta. Per la forma contano poco.
4. **L'istinto vede solo la parola.** È così per scelta: il compito è dalla parola alla forma. Il disegno entra solo come maestro (lettura e insegnamento) e come giudice (`collassa`).

## Il banco di prova di oggi

I numeri 665 (lettura) e 669 (istinto) li produce lo script qui sotto, non un test. Non esiste ancora una divisione fissa tra parole viste e mai viste: le 4 parole mai viste sono state scelte a mano e si guardano a occhio. Il test G controlla solo che, dopo 200 giri, l'istinto stia sotto 1.05 volte la lettura.

```js
import { readFileSync } from 'node:fs';
import * as M from '/home/user/stateyour/src/forme/moscerino.js';
const dati = JSON.parse(readFileSync('/home/user/stateyour/src/forme/dati/parole.json','utf8'));
const PAROLE = ['tazza','faro','fungo','candela','albero','casa','sedia','tavolo','castello','chiesa'];
const m = M.nasci('moscerino', null, { giudice: process.env.GIUDICE ?? 'solido' }); const ins = M.prepara(m, dati, PAROLE);
let t=performance.now(); const L = ins.map(w=>M.leggi(m,w)); console.log('lettura s', ((performance.now()-t)/1000).toFixed(1));
console.log('prima', M.bitMedi(m,ins).toFixed(0), 'lettura media', (L.reduce((a,l)=>a+l.bit,0)/L.length).toFixed(0));
M.insegna(m, ins, L, { giri: +(process.env.GIRI ?? 30) }); console.log('dopo insegna', M.bitMedi(m,ins).toFixed(0));
for (let g=0; g<20; g++) M.generazione(m, ins, { prudente: true }); console.log('dopo 20 generazioni', M.bitMedi(m,ins).toFixed(0));
ins.forEach((w,i)=>{ const d=M.di(m,w); console.log(w.parola, Math.round(L[i].bit), Math.round(d.bit), d.iou.toFixed(2)); console.log(d.lingua); });
const nuove = M.prepara(m, dati, ['lampione','panchina','palma','letto']);
for (const w of nuove){ const d=M.di(m,w); console.log('mai vista', w.parola, Math.round(d.bit), d.iou.toFixed(2)); console.log(d.lingua); }
```

Si lancia con `GIRI=200 node insegna.mjs`; il giudice è `solido` di default.

## Tre voci vere di `parole.json`, con gli odori tradotti in lemmi

I disegni sono riassunti (12 per parola, 32×32 bit in base64). Il lemma viene dal lessico di artista-osservatore, che non è nel repo.

Categorie delle 90 parole: {"pianta":8,"oggetto fatto":45,"corpo":7,"animale":9,"forma":5,"(nessuna)":6,"cosa naturale":10}

Fonti dichiarate nel file: {"sagome":"Quick, Draw! Dataset — Google, CC BY 4.0 (https://github.com/googlecreativelab/quickdraw-dataset)","odori":"MultiWordNet (CC BY 3.0), ItalWordNet, Wiktionary via Open Multilingual Wordnet; relazioni da Princeton WordNet 3.0","via":"Copibolo (Artismi/artista-osservatore, app/public/forme e app/public/lessico), estratte con strumenti/estrai_parole.mjs"}

### casa

```json
{
 "en": "house",
 "n": 32,
 "categoria": "oggetto fatto",
 "sagoma": "(32×32 byte base64, 1368 caratteri)",
 "disegni": "(12 disegni)",
 "odori": [
  "h:1  ente, cosa, essere, entità  [concetto]",
  "h:169  artefatto  [concetto]",
  "h:17984  palazzo, stabile, edificio, fabbricato  [oggetto fatto]",
  "h:18  tutto, insieme  [concetto]",
  "h:19724  casa, dimora, magione, focolare  [oggetto fatto]",
  "h:20527  alloggio  [oggetto fatto]",
  "h:22713  struttura, costruzione  [oggetto fatto]",
  "h:4  (physical entity)  [concetto]",
  "h:9  cosa, oggetto  [concetto]",
  "i:19724  casa, dimora, magione, focolare  [oggetto fatto]",
  "i:20524  casa, abitazione  [oggetto fatto]",
  "i:22572  casa, scacco, casella  [oggetto fatto]",
  "p:17318  bagno, ritirata, toilette, stanza da bagno  [oggetto fatto]",
  "p:17399  camera, alcova, camera da letto  [oggetto fatto]",
  "p:19561  sala da pranzo  [oggetto fatto]",
  "p:19670  camerino, spogliatoio  [oggetto fatto]",
  "p:20737  cucina  [oggetto fatto]",
  "p:20848  libreria, biblioteca  [oggetto fatto]",
  "p:20901  sala, salotto, soggiorno  [oggetto fatto]",
  "p:20916  solaio, abbaino, mansarda, soffitta  [oggetto fatto]",
  "p:21726  portico, veranda, loggiato, porticale  [oggetto fatto]",
  "p:22719  studio, studiolo  [oggetto fatto]",
  "w:18624  damiere, damiera, tavoliere, scacchiere  [oggetto fatto]"
 ]
}
```

### faro

```json
{
 "en": "lighthouse",
 "n": 32,
 "categoria": "oggetto fatto",
 "sagoma": "(32×32 byte base64, 1368 caratteri)",
 "disegni": "(12 disegni)",
 "odori": [
  "h:1  ente, cosa, essere, entità  [concetto]",
  "h:169  artefatto  [concetto]",
  "h:18  tutto, insieme  [concetto]",
  "h:19527  arnese, congegno, periferica, apparecchio  [oggetto fatto]",
  "h:20610  attrezzatura, strumentazione  [oggetto fatto]",
  "h:20862  luce, lume, fanale  [oggetto fatto]",
  "h:22493  luce, illuminazione  [oggetto fatto]",
  "h:22713  struttura, costruzione  [oggetto fatto]",
  "h:23012  torre  [oggetto fatto]",
  "h:4  (physical entity)  [concetto]",
  "h:9  cosa, oggetto  [concetto]",
  "i:17358  faro, lanterna  [oggetto fatto]",
  "i:20416  faro, fanale, proiettore  [oggetto fatto]",
  "p:20098  lente di fresnel  [oggetto fatto]"
 ]
}
```

### albero

```json
{
 "en": "tree",
 "n": 32,
 "categoria": "pianta",
 "sagoma": "(32×32 byte base64, 1368 caratteri)",
 "disegni": "(12 disegni)",
 "odori": [
  "h:1  ente, cosa, essere, entità  [concetto]",
  "h:125  pianta, vegetale, organismo vegetale  [concetto]",
  "h:169  artefatto  [concetto]",
  "h:18  tutto, insieme  [concetto]",
  "h:187  attributo  [concetto]",
  "h:20578  arnese, attrezzo, utensile, strumento  [oggetto fatto]",
  "h:20610  attrezzatura, strumentazione  [oggetto fatto]",
  "h:214  forma, sagoma, semicirconferenza  [concetto]",
  "h:21701  palo, asta, stanga  [oggetto fatto]",
  "h:22049  barra, stelo, bacchetto, bacchetta  [oggetto fatto]",
  "h:22503  asta, antenna  [oggetto fatto]",
  "h:23  creatura, essere vivente, organismo vivente  [concetto]",
  "h:26  essere, creatura, organismo, essere vivente  [concetto]",
  "h:39489  pioppo  [pianta]",
  "h:39781  (vascular plant)  [pianta]",
  "h:39823  (woody plant)  [pianta]",
  "h:39824  albero, albore, arbore  [pianta]",
  "h:39830  (angiospermous tree)  [pianta]",
  "h:4  (physical entity)  [concetto]",
  "h:41685  forma, figura  [forma]",
  "h:41686  (plane figure)  [forma]",
  "h:6  astrazione  [concetto]",
  "h:9  cosa, oggetto  [concetto]",
  "i:21037  albero  [oggetto fatto]",
  "i:22079  albero, alberino, albero-di-trasmissione, albero di trasmissione  [oggetto fatto]",
  "i:39491  albero, gattice, albogatto, populus alba  [pianta]",
  "i:39824  albero, albore, arbore  [pianta]",
  "i:41845  albero, gerarchia, diagramma ad albero  [forma]",
  "p:21041  colombiere  [oggetto fatto]",
  "p:39811  durame, duramen, massello  [pianta]",
  "p:39833  ceppo, ceppaia  [pianta]",
  "p:39855  gap!, cima di un albero  [pianta]",
  "p:39940  fusto, tronco, tronco d'albero  [pianta]",
  "w:22124  veliero, nave a vela  [oggetto fatto]",
  "w:32414  selva, bosco, foresta, bosco misto  [gruppo]"
 ]
}
```

Che cosa vuol dire il prefisso:
- `i:` un senso della parola (tutti i sensi nominali);
- `h:` "è un", risalito fino in cima;
- `p:` "ha parte";
- `w:` "è parte di".

---

## `strumenti/estrai_parole.mjs`

````js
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
````

---

## `src/forme/lettura.js`

````js
// lettura.js — l'occhio che legge un disegno in PEZZI che si combinano (sagoma.js): niente scosse a caso, una lettura.
//
// Come il decodificatore 3D (decodifica3d.js) legge un solido in famiglie, qui si legge un disegno pezzo per pezzo,
// e ogni pezzo si tiene solo se fa risparmiare bit (indirizzo più errori, sagoma.voto o voto3d):
//   1. si guarda quello che manca (celle del disegno non ancora coperte) e quello che avanza (coperte ma vuote nel
//      disegno);
//   2. le proposte, prese dalla forma di quello che manca:
//        il rettangolo più grande               → blocco, colonna
//        il disco più grande (asse mediano)     → palla
//        quello che sta sopra il rettangolo      → tetto, cono (il tetto della casa, la guglia, la chioma)
//        il rettangolo più grande che avanza     → un blocco TOLTO (la porta, lo spazio tra le gambe)
//      e ognuna anche DOPPIA, a specchio, se sta fuori dal mezzo;
//   3. ogni proposta si regola da sola (una ricerca a passi, Hooke e Jeeves 1961: si prova ogni numero un passo su e
//      un passo giù, si tiene il meglio, il passo si dimezza), gli altri pezzi fermi;
//   4. vince la proposta che costa meno; se non fa risparmiare, la lettura è finita;
//   5. ogni pezzo prova gli altri tipi nello stesso posto; alla fine si regolano tutti insieme.
// È deterministica: lo stesso disegno, la stessa lettura.
import { rettangoloMassimo } from './decodifica3d.js';
import { distanze } from './occhio.js';
import { voto, sagomaPezzi, quantizzaPezzi, granaQuadro } from './sagoma.js';

export const OPZIONI = Object.freeze({ pezzi: 8, passiRegola: 6 });

const NUMERI = { blocco: ['cx', 'cz', 'w', 'h', 'd'], colonna: ['cx', 'cz', 'w', 'h'], palla: ['cx', 'cz', 'w'], cono: ['cx', 'cz', 'w', 'h', 'k'], tetto: ['cx', 'cz', 'w', 'h', 'd'] };

// la ricerca a passi su un pezzo (o su tutti): i numeri si spostano di un passo, poi di mezzo, e così via
function regola(pezzi, quali, giudica, n, passi) {
  let ora = giudica(pezzi), P = pezzi.map((p) => ({ ...p }));
  let passo = 4 * (2 / n);
  for (let g = 0; g < passi; g++, passo /= 2) {
    for (let migliora = true, giri = 0; migliora && giri < 6; giri++) {
      migliora = false;
      for (const i of quali) for (const k of NUMERI[P[i].tipo]) for (const s of [1, -1]) {
        const Q = P.map((p) => ({ ...p }));
        const quadra = Q[i].d === Q[i].w;
        Q[i][k] += s * (k === 'k' ? passo / 2 : passo);
        if (k === 'w' && quadra) Q[i].d = Q[i].w; // la base quadrata resta quadrata
        if (Q[i].w <= 0 || Q[i].h <= 0 || Q[i].d <= 0 || Q[i].k < 0) continue;
        const v = giudica(Q);
        if (v < ora - 1e-9) { ora = v; P = Q; migliora = true; }
      }
    }
  }
  return { pezzi: P, bit: ora };
}

function proposte(T, S, n) {
  const passo = 2 / n, manca = new Uint8Array(n * n), avanza = new Uint8Array(n * n), out = [];
  for (let c = 0; c < n * n; c++) { manca[c] = T[c] && S[c] < 0.5 ? 1 : 0; avanza[c] = !T[c] && S[c] >= 0.5 ? 1 : 0; }
  const daRett = (r) => ({ cx: -1 + (r.u0 + r.u1 + 1) / 2 * passo, cz: 1 - (r.v0 + r.v1 + 1) / 2 * passo, w: (r.u1 - r.u0 + 1) * passo, h: (r.v1 - r.v0 + 1) * passo });
  const r = rettangoloMassimo(manca, n, n);
  if (r) {
    const g = daRett(r);
    out.push({ tipo: 'blocco', ...g, d: g.w, k: 1 }, { tipo: 'colonna', ...g, d: g.w, k: 1 });
    // sopra il rettangolo: il riquadro di ciò che manca nelle righe sopra, nelle colonne vicine
    let i0 = n, i1 = -1, j0 = n;
    for (let j = 0; j < r.v0; j++) for (let i = 0; i < n; i++) if (manca[j * n + i]) { i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); }
    if (i1 >= 0) {
      const t = { cx: -1 + (i0 + i1 + 1) / 2 * passo, cz: 1 - (j0 + r.v0) / 2 * passo, w: (i1 - i0 + 1) * passo, h: (r.v0 - j0) * passo };
      out.push({ tipo: 'tetto', ...t, d: g.w, k: 1 }, { tipo: 'cono', ...t, d: t.w, k: 0 });
    }
  }
  // il disco più grande
  const D = distanze(manca, n); let m = 0, c0 = -1;
  for (let c = 0; c < n * n; c++) if (D[c] > m) { m = D[c]; c0 = c; }
  if (c0 >= 0) { const w = 2 * m * passo; out.push({ tipo: 'palla', cx: -1 + (c0 % n + 0.5) * passo, cz: 1 - (((c0 / n) | 0) + 0.5) * passo, w, h: w, d: w, k: 1 }); }
  // lo scavo: il rettangolo più grande che avanza, passante
  const x = rettangoloMassimo(avanza, n, n);
  if (x) out.push({ tipo: 'blocco', ...daRett(x), d: 2, k: 1, tolto: true });
  // a specchio
  for (const p of [...out]) if (Math.abs(p.cx) > 2 * passo) out.push({ ...p, doppio: true });
  return out;
}

// giudice: (pezzi) → bit. Di regola sagoma.voto sul disegno; per leggere in 3D se ne passa un altro (sagoma.voto3d).
export function leggiDisegno(T, n, { giudice = null, ...opzioni } = {}) {
  const O = { ...OPZIONI, ...opzioni }, giudica = giudice ?? ((P) => voto(P, T, n).bit), q = granaQuadro(n);
  let pezzi = [], bit = giudica(pezzi);
  const storia = [{ pezzi: [], bit }];
  for (let g = 0; g < O.pezzi; g++) {
    const S = sagomaPezzi(quantizzaPezzi(pezzi, q), n, undefined, q);
    let meglio = null;
    for (const p of proposte(T, S, n)) {
      const r = regola([...pezzi, p], [pezzi.length], giudica, n, O.passiRegola);
      if (!meglio || r.bit < meglio.bit) meglio = r;
    }
    if (!meglio || meglio.bit >= bit) break;
    pezzi = meglio.pezzi; bit = meglio.bit;
    storia.push({ pezzi, bit });
  }
  // 5. lo scambio dei tipi: ogni pezzo prova a essere un altro tipo nello stesso riquadro (un tetto dove la lettura ha
  //    messo una palla, un blocco dove ha messo una colonna), regolato da solo; si tiene se fa risparmiare
  for (let i = 0; i < pezzi.length; i++) {
    for (const tipo of ['blocco', 'colonna', 'palla', 'cono', 'tetto']) {
      if (tipo === pezzi[i].tipo) continue;
      const p = pezzi[i], prova = { ...p, tipo, w: tipo === 'palla' ? Math.max(p.w, p.h) : p.w, h: tipo === 'palla' ? Math.max(p.w, p.h) : p.h, d: p.d ?? p.w, k: tipo === 'cono' ? 0 : 1 };
      const r = regola(pezzi.map((x, j) => (j === i ? prova : x)), [i], giudica, n, O.passiRegola);
      if (r.bit < bit - 1e-9) { pezzi = r.pezzi; bit = r.bit; }
    }
  }
  if (pezzi.length) { const r = regola(pezzi, pezzi.map((_, i) => i), giudica, n, O.passiRegola); pezzi = r.pezzi; bit = r.bit; }
  return { pezzi, bit, storia };
}
````
