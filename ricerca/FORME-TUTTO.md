# Forme: tutto il codice in un file

Questa è una copia di lettura per chi analizza il progetto, presa dal ramo `claude/focused-einstein-mjdi0e` al commit 763db9c. I file veri sono in `src/forme/`; se sono cambiati, valgono quelli.

Dove trovare le risposte:
- **Sintassi degli indirizzi**: `alfabeto.js` (Sculta-Pipe: `scrivi`, `leggi`, `valuta`) e `sagoma.js` (i pezzi: `alberoDaPezzi`, `lingua`, `testoPezzi`).
- **Come le 84 uscite diventano pezzi**: `moscerino.js`, funzione `pezziDa` (6 pezzi × 14 uscite); l'inverso è `uscitePer`.
- **I bit MDL**: `sagoma.js`, funzioni `pesoPezzi` (indirizzo) e `voto` / `voto3d` (residuo con `bitInsieme` di `decodifica3d.js`).
- **Il collasso**: `moscerino.js`, funzioni `collassa` e `ripensa`.
- **Lettura e insegnamento**: `lettura.js` (`leggiDisegno`) e `moscerino.js` (`insegna`).
- **L'immagine mentale 3D**: `occhio.js`.
- **La sorgente della casualità**: `src/camera/eventi.js` (`sorgente`, `fonte.serie`).
- **Le prove con le soglie**: `test/test_forme_*.mjs`.

Il file dei dati `src/forme/dati/parole.json` (332 KB, 90 parole) è escluso; si genera con `strumenti/estrai_parole.mjs`.

---

## `FORME.md`

````markdown
# Le forme come indirizzi

Ogni forma solida ha un indirizzo: il programma che la costruisce. La decodifica fa il cammino inverso: data una forma
(una mesh `.stl`, o un indirizzo da cui ripartire), cerca il programma **più corto** che la rifà. È la sorella in tre
dimensioni di `pattern/src/decodifica.js` (dall'immagine al seme) e segue le stesse regole dell'universo
([INTRECCIO.md](INTRECCIO.md)):
- lo stesso indirizzo dà sempre la stessa forma;
- lo stesso bersaglio dà sempre lo stesso indirizzo;
- non c'è un numero messo a mano: i numeri vengono dalla lettura e dalla regolazione, la grana li arrotonda;
- non c'è nessun modello di IA: tutto è misura e ricerca.

## L'alfabeto (`src/forme/alfabeto.js`)

L'alfabeto è un sottoinsieme di **Sculta-Pipe**, il linguaggio di [Sculta](https://github.com/wrong-nebula/forma)
(Rust, GPL-3.0). Così lo stesso testo si può dare a Sculta per avere la mesh, il `.glb`, lo `.step` o il `.3mf`:

```text
flangia = box(4, 2, 0.4)
  | cut(cyl(0.5, 1))
  | cut(cyl(0.25, 1), at=[(-1.4, -0.5, 0), (-1.4, 0.5, 0), (1.4, -0.5, 0), (1.4, 0.5, 0)])
```

**Primitive**
- `box(sx, sy, sz)`
- `cyl(r, h, axis=z)`
- `sphere(r)`
- `revolve([(r, z), …])`

**Posizione:** `at=(x, y, z)` per una copia, `at=[…]` per più copie, che vengono unite.

**Operazioni:** `add`, `cut`, `move`, `rot`.

Qui l'indirizzo **non ha bisogno di Sculta**: si valuta come campo di distanza (negativo dentro, positivo fuori).

**Differenze note con Sculta**
- Sculta fa i cerchi come poligoni (32 lati di regola); qui sono cerchi veri. Un 32-gono ha il 99,4% dell'area del cerchio.
- La convenzione di `rot` (gradi, prima x, poi y, poi z) è quella scritta qui e non è stata provata contro Sculta.

### Il peso

Il **peso** è la lunghezza dell'indirizzo in bit, come `peso()` di `src/camera/lingua.js` per i luoghi:
- ogni nodo costa log₂ 9, il numero dei tipi;
- ogni numero costa il codice γ di Elias del suo intero alla grana;
- ogni lista costa il γ della sua lunghezza.

È un codice prefisso.

## La decodifica (`src/forme/decodifica3d.js`)

1. **Lettura.** La forma diventa una griglia di celle (`griglia.js`):
   - da un `.stl`, con raggi lungo z e la parità delle facce attraversate;
   - da un indirizzo, con il segno del campo.

   Poi si taglia a fette lungo x, y e z. In ogni fetta si leggono le celle piene, i buchi, i loro centri e le loro aree.
2. **Famiglie.** Per ogni asse si propongono indirizzi di tre famiglie:
   - **piastra:** box o cyl forato da cilindri passanti. I fori uguali vanno in una sola lista `at=[…]`.
   - **tornio:** un profilo girato attorno all'asse, semplificato con Douglas e Peucker alla grana della griglia, più il
     foro assiale se c'è.
   - **blocchi:** un'unione di box. Si prendono i rettangoli più grandi fetta per fetta, e i box uguali di fette vicine si
     fondono.
3. **Regolazione.** I numeri dei candidati migliori si regolano con Nelder e Mead su una griglia a celle doppie. Il
   bersaglio è sfumato (la frazione piena di ogni cella) e la forma ha bordi morbidi, così che uno spostamento piccolo
   conti.
4. **Due grane: si legge a celle doppie, si giudica a celle fini.** Il bersaglio arriva a celle `FINEZZA` = 2 volte più
   fini della lettura. Il motivo sono i cerchi. Una curva letta a celle diventa una scaletta, e una scaletta di box la
   rifà esatta alla grana a cui è stata letta. A una grana più fine invece sbaglia lungo tutto il bordo, mentre la
   curva vera no. Giudicando alla grana della lettura vinceva la scaletta: un tubo tornava come 10 box. I candidati si
   stimano in fretta sulla griglia di lettura, con la frazione piena di ogni cella, e i migliori si giudicano a celle
   fini. I profili del tornio si leggono a celle fini, e un punto del profilo si toglie se senza di lui la descrizione
   si accorcia.
5. **Scelta, per lunghezza minima di descrizione (Rissanen).** Vince il totale più basso tra:
   - i bit dell'indirizzo;
   - i bit per dire quali celle sbaglia: log₂ del binomiale, più il γ del conto.

   La grana dei numeri si sceglie allo stesso modo, tra quella decimale della cella e una dieci volte più fine. Il
   confronto è con la forma **nuda**, cioè la lista delle sue celle piene: `rapporto = totale / nudo`.

### Il limite di Borges

Una forma qualsiasi ha un indirizzo lungo quanto lei, come dice `biblioteca.js`. Le celle a caso della prova E non si
comprimono: il rapporto è 1,000. Le forme fatte da leggi semplici invece sì.

### Parametri liberi

Sono in `OPZIONI` e vengono scritti nel risultato:
- `celle`: la grana della lettura, 40 di regola;
- quanti candidati si regolano;
- quanti passi fa la regolazione;
- quanti box al più ci sono in un'unione.

## Risultati delle prove

Risultati di `test/test_forme_decodifica.mjs` (node 22, lettura a 40 celle, giudizio a 80):

| forma | famiglia | IoU | bit (indirizzo + scarto) | forma nuda | rapporto |
|---|---|---:|---:|---:|---:|
| flangia con 5 fori | piastra/z | 0,993 | 1.469 (266 + 1.203) | 54.281 | 0,027 |
| albero a gradini | tornio/z | 1,000 | 249 (248 + 1) | 92.956 | 0,003 |
| staffa a L | blocchi/x | 1,000 | 157 (156 + 1) | 103.698 | 0,002 |
| tubo lungo x, da `.stl` | tornio/x | 0,996 | 2.331 (126 + 2.205) | 114.445 | 0,020 |
| disco con 4 fori | piastra/z | 1,000 | 150 | — | 0,001 |
| celle a caso | — | — | 10.173 | 10.262 | 0,991 |

L'albero a gradini torna uguale a come era scritto:

```text
forma = revolve([(0.6, -0.014), (0.6, 0.995), (0.394, 0.995), (0.394, 2.509), (0.251, 2.509), (0.251, 3.182)])
```

## Uso

```bash
node strumenti/decodifica3d.mjs pezzo.stl --out pezzo.sculta
```

```bash
node strumenti/decodifica3d.mjs forma.sculta --candidati
```

```bash
npm run forme
```

Con Sculta installato si passa dall'indirizzo alla mesh:

```bash
sculta eval --strict --out pezzo.glb pezzo.sculta
```

## Che cosa manca

- **Le altre famiglie.** Mancano `extrude2d` (un contorno qualsiasi, non solo rettangolo o cerchio), `shell`, `bevel`,
  i pattern radiali (`radial`) e le combinazioni, come blocchi con fori.
- **La struttura evolutiva.** I candidati nascono dalla lettura e non si mutano né si incrociano. Il passo naturale è
  `codiceVivo.ts` di Copibolo (mader): alberi mutati e incrociati, giudicati con la stessa misura in bit.
- **La libreria (DreamCoder).** I pezzi che tornano spesso, come «piastra con quattro fori agli angoli», possono diventare
  macro `def`, e gli indirizzi si accorciano.
- **La regolazione dei numeri che non contano.** Oggi la regolazione sposta anche numeri che non cambiano la forma: per
  esempio la quota dei fori passanti (−0,04 nella flangia) e l'altezza dei cilindri che tagliano.
- **Le prove con Sculta.** Manca la verifica con Sculta vero: rileggere il suo `.stl` e controllare che la forma sia
  la stessa.

## Il moscerino: da una parola all'indirizzo (`src/forme/moscerino.js`, `src/forme/sagoma.js`)

Il decodificatore parte da una forma e ne trova l'indirizzo. Il moscerino parte da una **parola** e lo indovina.
È un cervello fatto come il corpo a fungo della drosofila, e impara senza gradiente, scuotendo a caso i suoi pesi.

### I dati (`src/forme/dati/parole.json`)

`strumenti/estrai_parole.mjs` li prende da Copibolo (Artismi/artista-osservatore, `app/public/forme` e
`app/public/lessico`) e non tocca niente là. Contiene 90 parole. Per ognuna ci sono due cose:

- **La sagoma.** È la sagoma piena di Quick, Draw! (Google, CC BY 4.0) ridotta a 32×32: quante persone, su migliaia,
  hanno riempito ogni punto.
- **L'odore.** Sono le voci di MultiWordNet che toccano la parola:
  - i suoi sensi concreti (gli astratti come gruppo, azione o ditta non contano);
  - tutti gli antenati «è un»;
  - le parti e ciò di cui è parte.

### Il giudice (`sagoma.js`)

L'indirizzo è fatto di al più 5 pezzi posati nel piano di fronte: `box`, `cyl`, `sphere`, o un tronco di cono come
`revolve` a due punti. Lo si guarda di fronte, e la sagoma disegnata a mano coincide cella per cella con quella del
solido (lo verifica la prova A).

Il bersaglio sono le celle che **la maggioranza** di chi ha disegnato ha riempito. La media sfumata non va: anche la
forma giusta sbaglierebbe di mezzo in ogni cella incerta, e il voto non distinguerebbe più niente.

Il voto è in bit, come nel decodificatore: `peso` dell'indirizzo più `bitInsieme` delle celle sbagliate. Gli errori si
contano fino a metà delle celle: oltre, il conto dei sottoinsiemi tornerebbe a scendere, e la forma rovesciata (giusta
solo dove non c'è niente) risulterebbe economica.

### Il cervello

| parte | qui | nella mosca (ricordato, da ricontrollare) |
|---|---|---|
| glomeruli | 51; ogni voce dell'odore cade in uno, scelto dalla sorgente | circa 51 |
| cellule di Kenyon | 2000, ognuna ascolta 7 glomeruli a caso | circa 2000 per lato, 6–7 ingressi (Caron 2013) |
| inibizione (APL) | restano accese le 100 più eccitate (5%) | 5–10% (Turner 2008, Honegger 2011) |
| uscite (MBON) | 5 pezzi × 8 numeri = 40 | 34 MBON di 21 tipi (Aso 2014) |

Si impara solo sulle sinapsi Kenyon → uscita. Nasce con tutti i pezzi aperti, ed è il giudice a chiuderli: un pezzo
chiuso non si vede, e non riceverebbe più giudizi.

Una **generazione** fa 24 coppie di scosse speculari su tutte le sinapsi in gioco. Ogni parola mette in ordine le
scosse per conto suo, e il suo giudizio vale solo per le sinapsi delle sue cellule accese. Sono strategie evolutive,
con la stima di Salimans 2017. Tutto il caso viene da `sorgente('forme/<nome>')`: un altro ramo dà un altro moscerino.

### Il collasso: guardare la cosa

L'**istinto** è quello che il cervello dice subito. Poi il moscerino guarda il disegno:

- i pesi delle cellule accese per **quella** parola si scuotono ancora, una scossa per ramo della sorgente
  (`collasso/<parola>`, rami 0…399);
- si tengono le scosse che il giudice preferisce, con una strategia (1+1) e la regola di 1/5;
- mentre pensa a quella cosa il cervello ha pesi suoi, e il cervello imparato non cambia.

Il **pensiero** è la fila dei rami tenuti. Con il nome del moscerino e la parola basta a rifare la forma: `ripensa()` la
rilegge e la prova D lo verifica testo per testo. È un indirizzo della forma nella lingua del moscerino. I suoi bit,
cioè gli scarti tra rami tenuti in codice γ, sono spesso meno di quelli dell'indirizzo scritto. Non contano però i bit
del cervello stesso, che vanno divisi fra tutte le parole che sa dire.

### Risultati

Questi sono i risultati di una prova in node con `sorgente('forme/moscerino')`, 10 parole e 300 generazioni (31 s):
i bit medi d'istinto scendono da 1329 a 517.

| parola | istinto: bit, IoU | guardando: bit, IoU | scritto + errori | detto (pensiero + errori) |
|---|---|---|---|---|
| tazza | 616, 0,83 | 469, 0,91 | 181 + 288 | 396 |
| faro | 529, 0,77 | 430, 0,87 | 206 + 224 | 321 |
| candela | 452, 0,76 | 358, 0,86 | 174 + 184 | 281 |
| albero | 498, 0,77 | 360, 0,89 | 130 + 230 | 362 |
| casa | 520, 0,85 | 381, 0,92 | 150 + 230 | 331 |
| castello | 611, 0,85 | 501, 0,90 | 194 + 307 | 358 |

**Il limite.** Con dieci parole l'istinto non generalizza. Sulle parole mai viste fa peggio di niente, anche quando
le cellule accese in comune sono tante: lampione e faro ne condividono 52 su 100. Servono molte più parole, e un giudice
che veda anche di lato e dall'alto. Oggi la profondità non si vede, ed è il primitivo a sceglierla.

### L'occhio: l'immagine mentale (`src/forme/occhio.js`)

Chi guarda il disegno di una tazza non vede un foglio ma una cosa tonda, spessa dove il disegno è largo. Qui
l'immaginazione è una regola sola: ogni punto dentro la sagoma è il centro della sfera più grande che ci sta, e la cosa
immaginata è l'unione di tutte queste sfere. È la trasformata dell'asse mediano di Blum (1967) presa alla lettera in 3D,
lo stesso gesto di Teddy (Igarashi 1999).

Dall'immagine mentale vengono:
- lo **spessore** per ogni cella;
- la **mappa di profondità** vista di fronte;
- la **nuvola di punti** della superficie;
- i **cubetti**: sono il bersaglio del secondo giudice, `voto3d`, a 16×16×16, con gli stessi bit di prima.

Con questo giudice:
- contano la profondità e la rotondità: per un disco disegnato la palla batte la lastra, che di fronte è uguale
  (prova F);
- il box ha una profondità sua (`d`), che il moscerino impara.

`nasci(nome, rami, { giudice: 'solido' })`. Le prove F verificano tre cose:
- un disco disegnato diventa la palla giusta, entro la diagonale di una cella;
- i pezzi a cubetti coincidono con il campo dell'indirizzo;
- con il giudice in 3D il moscerino impara.

**Il limite.** L'immaginazione è una regola sola, e gonfia tutto come un cuscino. Per una tazza o un albero va bene, per
una casa no: una casa ha le facce piatte, e con questo giudice il moscerino la fa di sfere. Gli manca il pezzo detto
prima: riconoscere livelli e composizione, cioè che cosa sta davanti a cosa e quali parti sono piatte e quali tonde.
L'immagine mentale dovrebbe dipendere da che cosa è la cosa: estrusa per le cose costruite, gonfiata per quelle nate.
Anche questo si può imparare.

### Perché faceva sempre palle, e i pezzi che si combinano

Le cause erano tre, e nessuna stava nel cervello:

1. **Il bersaglio era una media.** La maggioranza di migliaia di disegni è tonda anche per una casa. Ora il bersaglio è
   un disegno vero, uno dei più tipici scelti da Copibolo, riempito dove i tratti lo chiudono (`bersaglio(voce, k)`,
   `parole.json` → `disegni`). Questo disegno ha gli spigoli.
2. **L'immaginazione era libera.** Se il giudice può scegliere come immaginare il disegno, vince sempre la palla: le
   sfere imitano benissimo un'unione di sfere. Ora come immaginare lo decide l'occhio, dalla categoria del lessico
   (`occhio.modiPer`):
   - le cose fatte si immaginano a cubi (squadrate) o al tornio (tornite);
   - le cose nate si immaginano a palle o al tornio.

   Tra le due sceglie il giudice, per un bit.
3. **I numeri cambiavano senso col tipo.** La palla ignorava l'altezza, che andava alla deriva: passare da palla a
   blocco dava una forma a caso, e la scossa veniva scartata. Ora la palla legge larghezza e altezza insieme.

**I pezzi** (`sagoma.js`) sono blocco, colonna, palla, cono e tetto (un prisma a due falde). Si combinano in due modi:
- **tolto**: il pezzo scava invece di aggiungere;
- **doppio**: il pezzo viene copiato a specchio.

Il peso è quello della lingua dei pezzi: tipo, due scelte, numeri in γ. Un blocco a base quadrata non paga la
profondità. L'indirizzo si scrive comunque in Sculta-Pipe, e la prova A verifica che i cubetti, la sagoma e il testo
riletto siano lo stesso solido.

**La lettura** (`lettura.js`) è procedurale e deterministica, come il decodificatore 3D, e ripete tre passi:
1. propone dei pezzi da quello che manca e da quello che avanza: il rettangolo più grande, il disco più grande, il
   tetto sopra, lo scavo, e ognuno anche a specchio;
2. regola ogni proposta con una ricerca a passi (Hooke e Jeeves);
3. tiene la proposta solo se fa risparmiare bit.

Alla fine ogni pezzo prova anche gli altri tipi nello stesso posto. Con il giudice in 3D la casa diventa un blocco con
un tetto sopra, il castello un corpo con due torri a specchio, l'albero una chioma a palle con il tronco.

**L'insegnamento** (`insegna`) traduce la lettura in uscite (`uscitePer`, l'inverso di `pezziDa`) e la scrive nelle
sinapsi Kenyon → uscita delle cellule accese, con la regola del delta (Widrow e Hoff 1960). È così che impara il corpo
a fungo: la dopamina cambia solo le sinapsi delle cellule accese. Dopo 200 ripassi l'istinto ripete la lettura: su 10
parole, 669 bit medi contro i 665 della lettura. Le scosse che vengono dopo sono prudenti: un passo si tiene solo se il
cervello migliora.

```bash
node strumenti/nodo.cjs test/test_forme_moscerino.mjs   # 11 prove, circa 22 s
node strumenti/estrai_parole.mjs ../artismi/artista-osservatore/app/public   # rifà parole.json
```
````

---

## `src/forme/alfabeto.js`

````js
// alfabeto.js — le forme solide come indirizzi.
//
// Un indirizzo di forma è un piccolo programma: poche primitive e poche operazioni, scritte in un sottoinsieme di
// Sculta-Pipe (il linguaggio di Sculta, github.com/wrong-nebula/forma), così che lo stesso testo si possa dare a Sculta
// per avere la mesh, il .glb, lo .step. Qui l'indirizzo non ha bisogno di Sculta: si valuta come CAMPO DI DISTANZA
// (negativo dentro, positivo fuori), che è tutto ciò che serve per confrontarlo con un bersaglio.
//
//   primitive   box(sx, sy, sz)          centrata nell'origine
//               cyl(r, h, axis=z)        centrato nell'origine, asse x | y | z
//               sphere(r)
//               revolve([(r, z), ...])   profilo girato attorno a z (si chiude da solo a r = 0)
//   posizione   at=(x, y, z) o at=[(x, y, z), ...]   più copie: la loro unione
//   operazioni  add(b), cut(b), move(x, y, z), rot(rx, ry, rz) (gradi; prima x, poi y, poi z)
//
// Il nodo dell'albero:
//   { t: 'box', s: [sx, sy, sz] }   { t: 'cyl', r, h, asse }   { t: 'sphere', r }   { t: 'revolve', p: [[r, z], ...] }
//   { t: 'at', a, at: [[x, y, z], ...] }   { t: 'add', a, b }   { t: 'cut', a, b }
//   { t: 'move', a, v: [x, y, z] }   { t: 'rot', a, g: [rx, ry, rz] }
//
// Il PESO dell'indirizzo è la sua lunghezza in bit (come peso() in src/camera/lingua.js per i luoghi): ogni nodo costa
// log₂ del numero dei tipi, ogni numero il codice γ di Elias del suo intero alla grana q, ogni lista il γ della sua
// lunghezza, ogni asse log₂ 3. È un codice prefisso: il testo si rilegge senza separatori.
//
// Differenza nota con Sculta: Sculta fa i cerchi come poligoni (32 lati di regola); qui sono cerchi veri. Un 32-gono
// inscritto ha il 99,4% dell'area del cerchio.

export const TIPI = Object.freeze(['box', 'cyl', 'sphere', 'revolve', 'at', 'add', 'cut', 'move', 'rot']);
export const ASSI = Object.freeze(['x', 'y', 'z']);
export const GRANA_ANGOLO = 1; // gradi: la grana degli angoli di rot()

// ---------- costruttori
export const box = (sx, sy, sz) => ({ t: 'box', s: [sx, sy, sz] });
export const cyl = (r, h, asse = 'z') => ({ t: 'cyl', r, h, asse });
export const sfera = (r) => ({ t: 'sphere', r });
export const tornio = (p) => ({ t: 'revolve', p: p.map(([r, z]) => [r, z]) });
export const posa = (a, at) => ({ t: 'at', a, at: (Array.isArray(at[0]) ? at : [at]).map((c) => [...c]) });
export const unisci = (a, b) => ({ t: 'add', a, b });
export const togli = (a, b) => ({ t: 'cut', a, b });
export const sposta = (a, v) => ({ t: 'move', a, v: [...v] });
export const ruota = (a, g) => ({ t: 'rot', a, g: [...g] });
export const copia = (n) => JSON.parse(JSON.stringify(n));

// ---------- il campo di distanza
const RAD = Math.PI / 180;

export function compila(n) {
  switch (n.t) {
    case 'box': {
      const hx = Math.abs(n.s[0]) / 2, hy = Math.abs(n.s[1]) / 2, hz = Math.abs(n.s[2]) / 2;
      return (x, y, z) => {
        const qx = Math.abs(x) - hx, qy = Math.abs(y) - hy, qz = Math.abs(z) - hz;
        const ox = qx > 0 ? qx : 0, oy = qy > 0 ? qy : 0, oz = qz > 0 ? qz : 0;
        const m = qx > qy ? (qx > qz ? qx : qz) : (qy > qz ? qy : qz);
        return Math.sqrt(ox * ox + oy * oy + oz * oz) + (m < 0 ? m : 0);
      };
    }
    case 'cyl': {
      const r = Math.abs(n.r), hh = Math.abs(n.h) / 2;
      const f = (a, b, c) => {
        const dr = Math.sqrt(a * a + b * b) - r, dz = Math.abs(c) - hh;
        const or = dr > 0 ? dr : 0, oz = dz > 0 ? dz : 0, m = dr > dz ? dr : dz;
        return Math.sqrt(or * or + oz * oz) + (m < 0 ? m : 0);
      };
      if (n.asse === 'x') return (x, y, z) => f(y, z, x);
      if (n.asse === 'y') return (x, y, z) => f(x, z, y);
      return f;
    }
    case 'sphere': { const r = Math.abs(n.r); return (x, y, z) => Math.sqrt(x * x + y * y + z * z) - r; }
    case 'revolve': {
      const p = n.p; let z0 = Infinity, z1 = -Infinity;
      for (const [, z] of p) { if (z < z0) z0 = z; if (z > z1) z1 = z; }
      const R = (z) => {
        let best = -Infinity;
        for (let i = 0; i < p.length - 1; i++) {
          const ra = p[i][0], za = p[i][1], rb = p[i + 1][0], zb = p[i + 1][1];
          const lo = za < zb ? za : zb, hi = za < zb ? zb : za;
          if (z < lo || z > hi) continue;
          const r = hi === lo ? Math.max(ra, rb) : ra + (rb - ra) * (z - za) / (zb - za);
          if (r > best) best = r;
        }
        return best;
      };
      // oltre le estremità conta anche il raggio: la distanza dal disco dell'estremità più vicina
      return (x, y, z) => {
        const dz = Math.max(z0 - z, z - z1), rr = Math.sqrt(x * x + y * y) - R(z < z0 ? z0 : z > z1 ? z1 : z);
        if (dz > 0) return rr > 0 ? Math.sqrt(rr * rr + dz * dz) : dz;
        return Math.max(rr, dz);
      };
    }
    case 'at': {
      const f = compila(n.a), c = n.at;
      if (c.length === 1) { const [cx, cy, cz] = c[0]; return (x, y, z) => f(x - cx, y - cy, z - cz); }
      return (x, y, z) => { let d = Infinity; for (const [cx, cy, cz] of c) { const e = f(x - cx, y - cy, z - cz); if (e < d) d = e; } return d; };
    }
    case 'add': { const a = compila(n.a), b = compila(n.b); return (x, y, z) => Math.min(a(x, y, z), b(x, y, z)); }
    case 'cut': { const a = compila(n.a), b = compila(n.b); return (x, y, z) => Math.max(a(x, y, z), -b(x, y, z)); }
    case 'move': { const f = compila(n.a), [vx, vy, vz] = n.v; return (x, y, z) => f(x - vx, y - vy, z - vz); }
    case 'rot': {
      // R = Rz·Ry·Rx (prima x, poi y, poi z); il punto si riporta indietro con Rᵀ
      const f = compila(n.a);
      const [a, b, c] = n.g.map((g) => g * RAD);
      const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
      const m = [cc * cb, cc * sb * sa - sc * ca, cc * sb * ca + sc * sa,
        sc * cb, sc * sb * sa + cc * ca, sc * sb * ca - cc * sa,
        -sb, cb * sa, cb * ca];
      return (x, y, z) => f(m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z);
    }
    default: throw new Error(`alfabeto: tipo sconosciuto «${n.t}»`);
  }
}

// ---------- i numeri dell'albero, come riferimenti (per chi li regola: decodifica3d.js)
export function numeri(n, fuori = []) {
  const v = (o, k) => fuori.push([o, k]);
  switch (n.t) {
    case 'box': v(n.s, 0); v(n.s, 1); v(n.s, 2); break;
    case 'cyl': v(n, 'r'); v(n, 'h'); break;
    case 'sphere': v(n, 'r'); break;
    case 'revolve': for (const q of n.p) { v(q, 0); v(q, 1); } break;
    case 'at': numeri(n.a, fuori); for (const c of n.at) { v(c, 0); v(c, 1); v(c, 2); } break;
    case 'add': case 'cut': numeri(n.a, fuori); numeri(n.b, fuori); break;
    case 'move': numeri(n.a, fuori); v(n.v, 0); v(n.v, 1); v(n.v, 2); break;
    case 'rot': numeri(n.a, fuori); break; // gli angoli restano: sono una scelta d'asse, non una misura
    default: throw new Error(`alfabeto: tipo sconosciuto «${n.t}»`);
  }
  return fuori;
}

// ---------- la grana e i numeri scritti
// la grana decimale di un passo: la potenza di dieci non più grande del passo
export const granaDi = (passo) => 10 ** Math.floor(Math.log10(passo));
export const quantizza = (x, q) => { const v = Math.round(x / q) * q; return Object.is(v, -0) ? 0 : v; };
function cifre(q) { return Math.max(0, Math.ceil(-Math.log10(q) - 1e-9)); }
function numeroScritto(x, q) {
  const v = quantizza(x, q), s = v.toFixed(cifre(q));
  const t = s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
  return t === '-0' ? '0' : t;
}
export function quantizzaAlbero(n, q) {
  const m = copia(n);
  for (const [o, k] of numeri(m)) o[k] = quantizza(o[k], q);
  return m;
}

// ---------- il peso, in bit
const lg2 = Math.log2;
export const gamma = (k) => 2 * Math.floor(lg2(k)) + 1; // k ≥ 1
export const bitNumero = (x, q) => { const k = Math.round(x / q), z = k >= 0 ? 2 * k : -2 * k - 1; return gamma(z + 1); };

export function peso(n, q) {
  const tipo = lg2(TIPI.length);
  switch (n.t) {
    case 'box': return tipo + n.s.reduce((s, x) => s + bitNumero(x, q), 0);
    case 'cyl': return tipo + bitNumero(n.r, q) + bitNumero(n.h, q) + lg2(ASSI.length);
    case 'sphere': return tipo + bitNumero(n.r, q);
    case 'revolve': return tipo + gamma(n.p.length) + n.p.reduce((s, [r, z]) => s + bitNumero(r, q) + bitNumero(z, q), 0);
    case 'at': return tipo + peso(n.a, q) + gamma(n.at.length) + n.at.reduce((s, c) => s + c.reduce((t, x) => t + bitNumero(x, q), 0), 0);
    case 'add': case 'cut': return tipo + peso(n.a, q) + peso(n.b, q);
    case 'move': return tipo + peso(n.a, q) + n.v.reduce((s, x) => s + bitNumero(x, q), 0);
    case 'rot': return tipo + peso(n.a, q) + n.g.reduce((s, x) => s + bitNumero(x, GRANA_ANGOLO), 0);
    default: throw new Error(`alfabeto: tipo sconosciuto «${n.t}»`);
  }
}

// ---------- la forma scritta (Sculta-Pipe)
const PRIMITIVE = new Set(['box', 'cyl', 'sphere', 'revolve']);

export function scrivi(n, { q = 1e-3, nome = 'forma' } = {}) {
  const N = (x) => numeroScritto(x, q), A = (x) => numeroScritto(x, GRANA_ANGOLO);
  const terna = (c, f = N) => `(${c.map(f).join(', ')})`;
  const posto = (at) => (at.length === 1 ? terna(at[0]) : `[${at.map((c) => terna(c)).join(', ')}]`);
  const righe = []; let k = 0;
  const primitiva = (p, extra = '') => {
    switch (p.t) {
      case 'box': return `box(${p.s.map(N).join(', ')}${extra})`;
      case 'cyl': return `cyl(${N(p.r)}, ${N(p.h)}${p.asse && p.asse !== 'z' ? `, axis=${p.asse}` : ''}${extra})`;
      case 'sphere': return `sphere(${N(p.r)}${extra})`;
      case 'revolve': return `revolve([${p.p.map(([r, z]) => `(${N(r)}, ${N(z)})`).join(', ')}]${extra})`;
      default: throw new Error(`alfabeto: «${p.t}» non è una primitiva`);
    }
  };
  // una catena: la base e le operazioni in fila
  const catena = (m) => {
    const ops = [];
    while (m.t === 'add' || m.t === 'cut' || m.t === 'move' || m.t === 'rot') { ops.push(m); m = m.a; }
    ops.reverse();
    let base;
    if (PRIMITIVE.has(m.t)) base = primitiva(m);
    else if (m.t === 'at' && PRIMITIVE.has(m.a.t)) base = primitiva(m.a, `, at=${posto(m.at)}`);
    else throw new Error(`alfabeto: la base di una catena dev'essere una primitiva, non «${m.t}»`);
    const pezzi = ops.map((o) => {
      if (o.t === 'move') return `move(${o.v.map(N).join(', ')})`;
      if (o.t === 'rot') return `rot(${o.g.map(A).join(', ')})`;
      const b = o.b;
      let arg;
      if (PRIMITIVE.has(b.t)) arg = primitiva(b);
      else if (b.t === 'at' && PRIMITIVE.has(b.a.t)) arg = `${primitiva(b.a)}, at=${posto(b.at)}`;
      else { const v = `_t${++k}`; righe.push(`${v} = ${catena(b)}`); arg = v; }
      return `${o.t}(${arg})`;
    });
    return [base, ...pezzi].join('\n  | ');
  };
  const corpo = `${nome} = ${catena(n)}`;
  return [...righe, corpo].join('\n') + '\n';
}

// ---------- la lettura (lo stesso sottoinsieme)
function lessico(testo) {
  const t = [], re = /\s*(?:(#[^\n]*)|([A-Za-z_][A-Za-z_0-9]*)|(-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)|(.))/gy;
  let m;
  while ((m = re.exec(testo)) && m[0] !== '') {
    if (m[1]) continue;
    if (m[2]) t.push({ k: 'id', v: m[2] });
    else if (m[3]) t.push({ k: 'num', v: Number(m[3]) });
    else if (m[4] && !/\s/.test(m[4])) t.push({ k: 'p', v: m[4] });
  }
  return t;
}

export function leggi(testo) {
  // le righe che cominciano con «|» continuano quella di sopra
  const istruzioni = [];
  for (const riga of testo.split('\n')) {
    const r = riga.replace(/#.*$/, '').trim();
    if (!r) continue;
    if (r.startsWith('|') && istruzioni.length) istruzioni[istruzioni.length - 1] += ' ' + r;
    else istruzioni.push(r);
  }
  const amb = new Map(); let ultimo = null;
  for (const s of istruzioni) {
    const T = lessico(s); let i = 0;
    const vedi = () => T[i], prendi = (v) => { const x = T[i++]; if (!x || (v && x.v !== v)) throw new Error(`alfabeto: atteso «${v}» in «${s}»`); return x; };
    const valore = () => {
      const x = vedi();
      if (!x) throw new Error(`alfabeto: fine inattesa in «${s}»`);
      if (x.k === 'num') { i++; return x.v; }
      if (x.k === 'p' && x.v === '-' && T[i + 1]?.k === 'num') { i += 2; return -T[i - 1].v; }
      if (x.k === 'p' && (x.v === '(' || x.v === '[')) {
        const chiusa = x.v === '(' ? ')' : ']'; i++; const l = [];
        while (vedi()?.v !== chiusa) { l.push(valore()); if (vedi()?.v === ',') i++; }
        i++; return l;
      }
      if (x.k === 'id') {
        if (T[i + 1]?.v === '(') return chiamata();
        i++;
        if (ASSI.includes(x.v)) return x.v;
        if (!amb.has(x.v)) throw new Error(`alfabeto: «${x.v}» non è definito`);
        return copia(amb.get(x.v));
      }
      throw new Error(`alfabeto: «${x.v}» inatteso in «${s}»`);
    };
    const argomenti = () => {
      prendi('('); const pos = [], kw = {};
      while (vedi()?.v !== ')') {
        if (vedi()?.k === 'id' && T[i + 1]?.v === '=') { const k = T[i].v; i += 2; kw[k] = valore(); }
        else pos.push(valore());
        if (vedi()?.v === ',') i++;
      }
      prendi(')'); return { pos, kw };
    };
    const conPosto = (p, kw) => (kw.at !== undefined ? posa(p, kw.at) : p);
    function chiamata(sinistra = null) {
      const nome = prendi().v, { pos, kw } = argomenti();
      switch (nome) {
        case 'box': return conPosto(box(pos[0], pos[1], pos[2]), kw);
        case 'cyl': return conPosto(cyl(pos[0], pos[1], kw.axis ?? 'z'), kw);
        case 'sphere': return conPosto(sfera(pos[0]), kw);
        case 'revolve': return conPosto(tornio(pos[0]), kw);
        case 'add': case 'cut': {
          if (!sinistra) throw new Error(`alfabeto: ${nome}() va in una catena, dopo «|»`);
          const b = kw.at !== undefined ? posa(pos[0], kw.at) : pos[0];
          return nome === 'add' ? unisci(sinistra, b) : togli(sinistra, b);
        }
        case 'move': if (!sinistra) throw new Error('alfabeto: move() va dopo «|»'); return sposta(sinistra, pos);
        case 'rot': if (!sinistra) throw new Error('alfabeto: rot() va dopo «|»'); return ruota(sinistra, pos);
        default: throw new Error(`alfabeto: «${nome}» non fa parte di questo alfabeto`);
      }
    }
    const nome = prendi().v; prendi('=');
    let v = valore();
    while (vedi()?.v === '|') { i++; v = chiamata(v); }
    if (i !== T.length) throw new Error(`alfabeto: avanzo in «${s}»`);
    amb.set(nome, v);
    if (!nome.startsWith('_')) ultimo = nome;
  }
  if (!ultimo) throw new Error('alfabeto: nessuna forma con un nome (i nomi con «_» sono locali)');
  return amb.get(ultimo);
}
````

---

## `src/forme/griglia.js`

````js
// griglia.js — il bersaglio come griglia di celle piene e vuote.
//
// La griglia copre il riquadro della forma con celle cubiche di lato h (n celle sul lato più lungo, più due celle di
// margine per parte, così che il bordo sia sempre vuoto). Si riempie in due modi:
//   · da un indirizzo (alfabeto.js): una cella è piena se il campo di distanza al suo centro è negativo;
//   · da una mesh .stl: per ogni colonna (x, y) si lancia un raggio lungo z, si contano le facce attraversate e si
//     riempie tra un'entrata e un'uscita (la parità). La mesh deve essere chiusa; se non lo è, la parità sbaglia e lo
//     si vede nella somiglianza.
// Funziona nel browser e in Node.

export const MARGINE = 2;

export function grigliaDa(min, max, n) {
  const lati = [0, 1, 2].map((d) => max[d] - min[d]);
  const h = Math.max(...lati) / n;
  if (!(h > 0)) throw new Error('griglia: la forma è vuota o piatta');
  const dim = lati.map((l) => Math.max(1, Math.ceil(l / h - 1e-9)) + 2 * MARGINE);
  // l'origine è il centro della cella (0, 0, 0); la forma sta in mezzo
  const o = [0, 1, 2].map((d) => (min[d] + max[d]) / 2 - (dim[d] * h) / 2 + h / 2);
  const N = dim[0] * dim[1] * dim[2];
  // le coordinate dei centri, per chi valuta molte volte lo stesso campo
  const X = new Float64Array(N), Y = new Float64Array(N), Z = new Float64Array(N);
  let i = 0;
  for (let k = 0; k < dim[2]; k++) for (let j = 0; j < dim[1]; j++) for (let a = 0; a < dim[0]; a++, i++) {
    X[i] = o[0] + a * h; Y[i] = o[1] + j * h; Z[i] = o[2] + k * h;
  }
  return { dim, o, h, N, X, Y, Z };
}

export const indice = (G, a, j, k) => a + G.dim[0] * (j + G.dim[1] * k);

export function riempiDaCampo(G, f) {
  const occ = new Uint8Array(G.N);
  for (let i = 0; i < G.N; i++) occ[i] = f(G.X[i], G.Y[i], G.Z[i]) < 0 ? 1 : 0;
  return occ;
}

// il riquadro di un campo, cercato su una griglia larga e poi ristretto (per i bersagli dati come indirizzo). Una cella
// conta se il campo al suo centro è sotto la sua mezza diagonale: così una parte più sottile della cella non sfugge.
export function riquadroDaCampo(f, raggio, n = 64) {
  let min = [-raggio, -raggio, -raggio], max = [raggio, raggio, raggio];
  for (let giro = 0; giro < 2; giro++) {
    const G = grigliaDa(min, max, n), tocca = G.h * Math.sqrt(3) / 2;
    const a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < G.N; i++) if (f(G.X[i], G.Y[i], G.Z[i]) < tocca) {
      const p = [G.X[i], G.Y[i], G.Z[i]];
      for (let d = 0; d < 3; d++) { a[d] = Math.min(a[d], p[d] - G.h); b[d] = Math.max(b[d], p[d] + G.h); }
    }
    if (a[0] === Infinity) throw new Error('griglia: il campo è vuoto in quel raggio');
    min = a; max = b;
  }
  return { min, max };
}

// ---------- STL
export function leggiSTL(dati) {
  const u8 = dati instanceof Uint8Array ? dati : new Uint8Array(dati);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (u8.length >= 84) {
    const n = dv.getUint32(80, true);
    if (84 + 50 * n === u8.length) {
      const T = new Float64Array(9 * n);
      for (let t = 0; t < n; t++) for (let c = 0; c < 9; c++) T[9 * t + c] = dv.getFloat32(84 + 50 * t + 12 + 4 * c, true);
      return T;
    }
  }
  const testo = new TextDecoder().decode(u8), v = [];
  const re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g; let m;
  while ((m = re.exec(testo))) v.push(Number(m[1]), Number(m[2]), Number(m[3]));
  if (!v.length || v.length % 9) throw new Error('griglia: STL illeggibile');
  return Float64Array.from(v);
}

export function scriviSTL(T) {
  const n = T.length / 9, buf = new ArrayBuffer(84 + 50 * n), dv = new DataView(buf);
  dv.setUint32(80, n, true);
  for (let t = 0; t < n; t++) {
    const p = (c) => T[9 * t + c];
    const ux = p(3) - p(0), uy = p(4) - p(1), uz = p(5) - p(2), vx = p(6) - p(0), vy = p(7) - p(1), vz = p(8) - p(2);
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const b = 84 + 50 * t;
    dv.setFloat32(b, nx, true); dv.setFloat32(b + 4, ny, true); dv.setFloat32(b + 8, nz, true);
    for (let c = 0; c < 9; c++) dv.setFloat32(b + 12 + 4 * c, p(c), true);
  }
  return new Uint8Array(buf);
}

export function riquadroTriangoli(T) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < T.length; i += 3) for (let d = 0; d < 3; d++) { if (T[i + d] < min[d]) min[d] = T[i + d]; if (T[i + d] > max[d]) max[d] = T[i + d]; }
  return { min, max };
}

export function riempiDaTriangoli(G, T) {
  const [nx, ny, nz] = G.dim, h = G.h;
  // un raggio che passa esattamente su uno spigolo lo conterebbe due volte: le colonne si spostano di una frazione
  // irrazionale della cella, uguale per tutte
  const sx = h * 1e-6 * Math.SQRT2, sy = h * 1e-6 * Math.PI / 3;
  const colpi = Array.from({ length: nx * ny }, () => []);
  for (let t = 0; t < T.length; t += 9) {
    const ax = T[t], ay = T[t + 1], az = T[t + 2], bx = T[t + 3], by = T[t + 4], bz = T[t + 5], cx = T[t + 6], cy = T[t + 7], cz = T[t + 8];
    const d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (d === 0) continue; // una faccia verticale: il raggio la sfiora e non la attraversa
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - G.o[0] - sx) / h)), i1 = Math.min(nx - 1, Math.floor((Math.max(ax, bx, cx) - G.o[0] - sx) / h));
    const j0 = Math.max(0, Math.ceil((Math.min(ay, by, cy) - G.o[1] - sy) / h)), j1 = Math.min(ny - 1, Math.floor((Math.max(ay, by, cy) - G.o[1] - sy) / h));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = G.o[0] + i * h + sx, py = G.o[1] + j * h + sy;
      const u = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / d;
      const v = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / d;
      const w = 1 - u - v;
      if (u < 0 || v < 0 || w < 0) continue;
      colpi[i + nx * j].push(u * az + v * bz + w * cz);
    }
  }
  const occ = new Uint8Array(G.N);
  for (let c = 0; c < nx * ny; c++) {
    const z = colpi[c]; if (z.length < 2) continue;
    z.sort((a, b) => a - b);
    let p = 0;
    for (let k = 0; k < nz; k++) {
      const zk = G.o[2] + k * h;
      while (p < z.length && z[p] <= zk) p++;
      if (p % 2 === 1) occ[c + nx * ny * k] = 1;
    }
  }
  return occ;
}

// una mesh chiusa da un campo: per le prove (il bersaglio .stl di una forma nota). Facce cubiche sul bordo delle celle
// piene di una griglia fine: grossolana ma chiusa per costruzione.
export function triangoliDaCelle(G, occ) {
  const [nx, ny, nz] = G.dim, h = G.h, T = [];
  const pieno = (a, j, k) => a >= 0 && j >= 0 && k >= 0 && a < nx && j < ny && k < nz && occ[a + nx * (j + ny * k)] === 1;
  const quad = (p0, p1, p2, p3) => { T.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3); };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let a = 0; a < nx; a++) {
    if (!pieno(a, j, k)) continue;
    const x0 = G.o[0] + (a - 0.5) * h, y0 = G.o[1] + (j - 0.5) * h, z0 = G.o[2] + (k - 0.5) * h, x1 = x0 + h, y1 = y0 + h, z1 = z0 + h;
    if (!pieno(a - 1, j, k)) quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    if (!pieno(a + 1, j, k)) quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]);
    if (!pieno(a, j - 1, k)) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    if (!pieno(a, j + 1, k)) quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]);
    if (!pieno(a, j, k - 1)) quad([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]);
    if (!pieno(a, j, k + 1)) quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
  }
  return Float64Array.from(T);
}
````

---

## `src/forme/decodifica3d.js`

````js
// decodifica3d.js — da una forma solida al suo indirizzo.
//
// La sorella in tre dimensioni di pattern/src/decodifica.js (dall'immagine al seme). Il bersaglio è una griglia di celle
// piene e vuote (griglia.js: da una mesh .stl o da un indirizzo). Si cerca il programma più corto dell'alfabeto
// (alfabeto.js) che la rifà.
//
// I passi:
//   1. lettura    per ognuno dei tre assi, la forma si taglia a fette. In ogni fetta: le celle piene, i BUCHI (il vuoto
//                 chiuso, che non tocca il bordo), il loro centro e la loro area.
//   2. famiglie   dalle fette si propongono indirizzi di tre famiglie, per ogni asse:
//                   piastra   un prisma (box o cyl) forato da cilindri passanti, i fori uguali in una sola lista at=[…]
//                   tornio    un profilo girato attorno all'asse (revolve), semplificato con Douglas e Peucker alla
//                             grana della griglia, più il foro assiale se c'è
//                   blocchi   un'unione di box: le fette uguali si raggruppano, in ognuna i rettangoli più grandi uno
//                             dopo l'altro, e i box uguali di gruppi vicini si fondono
//   3. regolazione i numeri dei migliori candidati si regolano (Nelder e Mead) per avvicinare la forma al bersaglio; lo
//                 scarto è misurato con celle sfumate (la copertura di una cella va da 0 a 1 entro mezza cella dal bordo),
//                 così che un piccolo spostamento cambi lo scarto anche se non cambia nessuna cella intera.
//   4. scelta     la LUNGHEZZA MINIMA DI DESCRIZIONE (Rissanen): bit dell'indirizzo + bit per dire quali celle sbaglia.
//                 L'indirizzo più corto che sbaglia poco vince su quello lungo che non sbaglia niente, e su quello corto
//                 che sbaglia molto. Il confronto è con la forma «nuda»: la lista delle sue celle piene. Una forma
//                 qualsiasi ha un indirizzo lungo quanto lei (biblioteca.js): lì la decodifica non comprime niente.
//
// Parametri liberi, scritti nel risultato: OPZIONI.

import * as A from './alfabeto.js';
import { grigliaDa, riempiDaCampo, riquadroTriangoli, riempiDaTriangoli, riquadroDaCampo } from './griglia.js';

export const OPZIONI = Object.freeze({
  celle: 40,          // celle sul lato più lungo della forma: la grana della lettura (il bersaglio ne ha FINEZZA volte tante)
  regolati: 4,        // quanti candidati, i migliori prima della regolazione, si regolano
  passiRegola: 40,    // passi di Nelder e Mead per numero regolato (con un tetto)
  tettoRegola: 500,
  blocchiMassimi: 12, // quanti box al più in un'unione
});

const lg2 = Math.log2;

// ---------- la misura
function lnGamma(x) {
  // Lanczos (g = 7, 9 termini): basta per i bit di un binomiale
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lnGamma(1 - x);
  x -= 1; let a = c[0]; const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
// i bit per indicare k celle tra N: quante sono (γ) e quali (log₂ del binomiale)
export const bitInsieme = (k, N) => A.gamma(k + 1) + (lnGamma(N + 1) - lnGamma(k + 1) - lnGamma(N - k + 1)) / Math.LN2;

function confronta(G, occ, f) {
  let errori = 0, inter = 0, unione = 0;
  for (let i = 0; i < G.N; i++) {
    const p = f(G.X[i], G.Y[i], G.Z[i]) < 0 ? 1 : 0, t = occ[i];
    if (p !== t) errori++;
    if (p & t) inter++;
    if (p | t) unione++;
  }
  return { errori, iou: unione ? inter / unione : 1 };
}

// t: quanto di ogni cella è pieno (0…1)
function scartoMorbido(G, t, f) {
  const k = 1 / G.h; let s = 0;
  for (let i = 0; i < G.N; i++) {
    let c = 0.5 - f(G.X[i], G.Y[i], G.Z[i]) * k;
    c = c < 0 ? 0 : c > 1 ? 1 : c;
    s += Math.abs(c - t[i]);
  }
  return s;
}

// la griglia a celle doppie, col bersaglio come frazione piena di ognuna (per leggere e regolare in fretta); occ può
// essere già una frazione
function dimezza(G, occ) {
  const dim = G.dim.map((d) => Math.ceil(d / 2)), h = 2 * G.h, o = G.o.map((x) => x + G.h / 2);
  const N = dim[0] * dim[1] * dim[2], X = new Float64Array(N), Y = new Float64Array(N), Z = new Float64Array(N), t = new Float64Array(N);
  let i = 0;
  for (let k = 0; k < dim[2]; k++) for (let j = 0; j < dim[1]; j++) for (let a = 0; a < dim[0]; a++, i++) {
    X[i] = o[0] + a * h; Y[i] = o[1] + j * h; Z[i] = o[2] + k * h;
    let s = 0;
    for (let c = 0; c < 8; c++) {
      const aa = 2 * a + (c & 1), jj = 2 * j + ((c >> 1) & 1), kk = 2 * k + (c >> 2);
      if (aa < G.dim[0] && jj < G.dim[1] && kk < G.dim[2]) s += occ[aa + G.dim[0] * (jj + G.dim[1] * kk)];
    }
    t[i] = s / 8;
  }
  return { G2: { dim, o, h, N, X, Y, Z }, t };
}

// la forma canonica: senza i posti nulli (at=(0, 0, 0), move(0, 0, 0))
function canonico(n) {
  switch (n.t) {
    case 'at': { const a = canonico(n.a); return n.at.length === 1 && n.at[0].every((x) => x === 0) ? a : { ...n, a }; }
    case 'move': { const a = canonico(n.a); return n.v.every((x) => x === 0) ? a : { ...n, a }; }
    case 'rot': return { ...n, a: canonico(n.a) };
    case 'add': case 'cut': return { ...n, a: canonico(n.a), b: canonico(n.b) };
    default: return n;
  }
}

function valuta(albero, G, occ, q) {
  const n = canonico(A.quantizzaAlbero(albero, q));
  const { errori, iou } = confronta(G, occ, A.compila(n));
  const indirizzo = A.peso(n, q), residuo = bitInsieme(errori, G.N);
  return { albero: n, errori, iou, bit: { indirizzo, residuo, totale: indirizzo + residuo } };
}

// ---------- 1. la lettura a fette
// per l'asse a: u e v sono gli altri due, k l'asse
const PERM = { z: [0, 1, 2], x: [1, 2, 0], y: [0, 2, 1] };

function fette(G, occ, asse) {
  const [pu, pv, pk] = PERM[asse], [nu, nv, nk] = [G.dim[pu], G.dim[pv], G.dim[pk]];
  const passo = [1, G.dim[0], G.dim[0] * G.dim[1]];
  const fetta = (k, Tipo = Uint8Array) => {
    const m = new Tipo(nu * nv);
    for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) m[u + nu * v] = occ[u * passo[pu] + v * passo[pv] + k * passo[pk]];
    return m;
  };
  // le coordinate del mondo
  const mondo = (d, i) => G.o[d] + i * G.h;
  return { pu, pv, pk, nu, nv, nk, fetta, mondo };
}

// i buchi di una fetta: il vuoto che il bordo non raggiunge (4-vicini)
function buchi(m, nu, nv) {
  const segno = new Int32Array(nu * nv); // 0 da vedere, -1 fuori, >0 buco
  const coda = [];
  const semina = (i) => { if (!m[i] && segno[i] === 0) { segno[i] = -1; coda.push(i); } };
  for (let u = 0; u < nu; u++) { semina(u); semina(u + nu * (nv - 1)); }
  for (let v = 0; v < nv; v++) { semina(nu * v); semina(nu - 1 + nu * v); }
  const espandi = (val) => {
    while (coda.length) {
      const i = coda.pop(), u = i % nu, v = (i / nu) | 0;
      for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = u + du, b = v + dv; if (a < 0 || b < 0 || a >= nu || b >= nv) continue;
        const j = a + nu * b; if (!m[j] && segno[j] === 0) { segno[j] = val; coda.push(j); }
      }
    }
  };
  espandi(-1);
  const lista = [];
  for (let i = 0; i < nu * nv; i++) if (!m[i] && segno[i] === 0) {
    const id = lista.length + 1; segno[i] = id; coda.push(i); espandi(id);
    let area = 0, su = 0, sv = 0;
    for (let j = 0; j < nu * nv; j++) if (segno[j] === id) { area++; su += j % nu; sv += (j / nu) | 0; }
    lista.push({ area, u: su / area, v: sv / area });
  }
  let pieno = 0, su = 0, sv = 0, u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (let i = 0; i < nu * nv; i++) if (m[i] || segno[i] > 0) {
    const u = i % nu, v = (i / nu) | 0; pieno++; su += u; sv += v;
    if (m[i]) { if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
  }
  return { buchi: lista, riempita: pieno, cu: pieno ? su / pieno : 0, cv: pieno ? sv / pieno : 0, u0, u1, v0, v1 };
}

function intervallo(F) {
  let k0 = -1, k1 = -1;
  for (let k = 0; k < F.nk; k++) if (F.fetta(k).some((x) => x)) { if (k0 < 0) k0 = k; k1 = k; }
  return [k0, k1];
}

// il punto del mondo da (u, v, k) di un asse
function punto(F, u, v, k) {
  const p = [0, 0, 0]; p[F.pu] = F.mondo(F.pu, u); p[F.pv] = F.mondo(F.pv, v); p[F.pk] = F.mondo(F.pk, k); return p;
}

// ---------- 2. le famiglie
function piastra(G, occ, asse) {
  const F = fette(G, occ, asse), [k0, k1] = intervallo(F); if (k0 < 0) return [];
  const km = Math.round((k0 + k1) / 2), B = buchi(F.fetta(km), F.nu, F.nv);
  const h = G.h, L = (k1 - k0 + 1) * h, km0 = (k0 + k1) / 2;
  const s = [0, 0, 0]; s[F.pu] = (B.u1 - B.u0 + 1) * h; s[F.pv] = (B.v1 - B.v0 + 1) * h; s[F.pk] = L;
  const centroRet = punto(F, (B.u0 + B.u1) / 2, (B.v0 + B.v1) / 2, km0);
  const centroDisco = punto(F, B.cu, B.cv, km0);
  const basi = [A.posa(A.box(...s), centroRet), A.posa(A.cyl(Math.sqrt(B.riempita / Math.PI) * h, L, asse), centroDisco)];
  // i fori uguali (alla grana) in una lista sola
  const q = A.granaDi(h), gruppi = new Map();
  for (const b of B.buchi) {
    const r = A.quantizza(Math.sqrt(b.area / Math.PI) * h, q);
    if (!gruppi.has(r)) gruppi.set(r, []);
    gruppi.get(r).push(punto(F, b.u, b.v, km0));
  }
  return basi.map((base) => {
    let n = base;
    for (const [r, centri] of gruppi) n = A.togli(n, A.posa(A.cyl(r, 2 * L, asse), centri));
    return { famiglia: 'piastra', asse, albero: n };
  });
}

// Douglas e Peucker su una polilinea [[r, z], ...]
function semplifica(p, tol) {
  if (p.length < 3) return p.slice();
  let iMax = 0, dMax = -1;
  const [ax, ay] = p[0], [bx, by] = p[p.length - 1], lx = bx - ax, ly = by - ay, l = Math.hypot(lx, ly);
  for (let i = 1; i < p.length - 1; i++) {
    const d = l ? Math.abs(ly * (p[i][0] - ax) - lx * (p[i][1] - ay)) / l : Math.hypot(p[i][0] - ax, p[i][1] - ay);
    if (d > dMax) { dMax = d; iMax = i; }
  }
  if (dMax <= tol) return [p[0], p[p.length - 1]];
  return [...semplifica(p.slice(0, iMax + 1), tol).slice(0, -1), ...semplifica(p.slice(iMax), tol)];
}

// t: la frazione piena di ogni cella (se c'è): il raggio di una fetta viene dall'area vera, non dalle celle intere,
// e le fette a cavallo di un gradino non inventano raggi di mezzo
function tornio(G, occ, asse, t = null) {
  const F = fette(G, occ, asse), [k0, k1] = intervallo(F); if (k0 < 0) return [];
  const h = G.h, L = (k1 - k0 + 1) * h;
  const lette = []; let su = 0, sv = 0, sw = 0;
  const Ft = t ? fette(G, t, asse) : null;
  for (let k = k0; k <= k1; k++) {
    const B = buchi(F.fetta(k), F.nu, F.nv);
    if (Ft) { let a = 0; for (const x of Ft.fetta(k, Float64Array)) a += x; B.area = a + B.buchi.reduce((s, b) => s + b.area, 0); } else B.area = B.riempita;
    lette.push(B); su += B.cu * B.riempita; sv += B.cv * B.riempita; sw += B.riempita;
  }
  const cu = su / sw, cv = sv / sw;
  // il foro assiale di una fetta: un solo buco, col centro entro metà del suo raggio dall'asse
  const foro = (B) => {
    if (B.buchi.length !== 1) return 0;
    const b = B.buchi[0], r = Math.sqrt(b.area / Math.PI);
    return Math.hypot(b.u - cu, b.v - cv) <= r / 2 ? r * h : 0;
  };
  const zk = (k) => F.mondo(F.pk, k);
  const fuori = [], dentro = [];
  lette.forEach((B, i) => {
    const k = k0 + i, r = Math.sqrt(B.area / Math.PI) * h, ri = foro(B);
    fuori.push([r, zk(k) - h / 2], [r, zk(k) + h / 2]);
    dentro.push([ri, zk(k) - h / 2], [ri, zk(k) + h / 2]);
  });
  const p = semplifica(fuori, h / 2);
  // revolve gira attorno a z: per un altro asse si ruota (rot(0, 90, 0) porta z su x, rot(-90, 0, 0) porta z su y)
  const sulAsse = (n) => {
    const c = punto(F, cu, cv, 0); c[F.pk] = 0;
    if (asse === 'x') n = A.ruota(n, [0, 90, 0]);
    if (asse === 'y') n = A.ruota(n, [-90, 0, 0]);
    return c.some((x) => x !== 0) ? A.sposta(n, c) : n;
  };
  const senza = sulAsse(A.tornio(p));
  const candidati = [{ famiglia: 'tornio', asse, albero: senza }];
  const conForo = dentro.filter(([r]) => r > 0).length;
  if (conForo > lette.length) { // il foro c'è in più di metà delle fette (ogni fetta dà due punti)
    const raggi = dentro.filter((_, i) => i % 2 === 0).map(([r]) => r).filter((r) => r > 0);
    const rMedio = raggi.reduce((s, r) => s + r, 0) / raggi.length;
    const costante = raggi.every((r) => Math.abs(r - rMedio) <= h / 2);
    const cKm = punto(F, cu, cv, (k0 + k1) / 2);
    const bore = costante ? A.posa(A.cyl(rMedio, 2 * L, asse), cKm) : sulAsse(A.tornio(semplifica(dentro, h / 2)));
    // il foro si toglie dal pezzo intero: prima la base sull'asse, poi il taglio
    candidati.push({ famiglia: 'tornio', asse, albero: A.togli(senza, bore) });
  }
  return candidati;
}

// il rettangolo più grande di una maschera (istogramma con la pila)
export function rettangoloMassimo(m, nu, nv) {
  const alt = new Int32Array(nu); let best = null;
  for (let v = 0; v < nv; v++) {
    for (let u = 0; u < nu; u++) alt[u] = m[u + nu * v] ? alt[u] + 1 : 0;
    const pila = [];
    for (let u = 0; u <= nu; u++) {
      const a = u < nu ? alt[u] : 0;
      while (pila.length && alt[pila[pila.length - 1]] >= a) {
        const t = pila.pop(), H = alt[t], u0 = pila.length ? pila[pila.length - 1] + 1 : 0, area = H * (u - u0);
        if (H > 0 && (!best || area > best.area)) best = { area, u0, u1: u - 1, v0: v - H + 1, v1: v };
      }
      pila.push(u);
    }
  }
  return best;
}

function blocchi(G, occ, asse, O) {
  const F = fette(G, occ, asse), [k0, k1] = intervallo(F); if (k0 < 0) return [];
  const uguale = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
  // i gruppi di fette uguali
  const gruppi = []; let prima = null;
  for (let k = k0; k <= k1; k++) {
    const m = F.fetta(k);
    if (prima && uguale(prima.m, m)) prima.k1 = k; else { prima = { m, k0: k, k1: k }; gruppi.push(prima); }
  }
  const aperti = [], chiusi = [];
  for (const g of gruppi) {
    const m = g.m.slice(), rett = [];
    for (let r; rett.length < O.blocchiMassimi && (r = rettangoloMassimo(m, F.nu, F.nv));) {
      rett.push(r);
      for (let v = r.v0; v <= r.v1; v++) for (let u = r.u0; u <= r.u1; u++) m[u + F.nu * v] = 0;
    }
    // un box uguale nel gruppo di sotto si allunga invece di cominciarne uno nuovo
    const ancora = [];
    for (const r of rett) {
      const i = aperti.findIndex((b) => b.k1 === g.k0 - 1 && b.u0 === r.u0 && b.u1 === r.u1 && b.v0 === r.v0 && b.v1 === r.v1);
      if (i >= 0) { const b = aperti.splice(i, 1)[0]; b.k1 = g.k1; ancora.push(b); }
      else ancora.push({ ...r, k0: g.k0, k1: g.k1 });
    }
    chiusi.push(...aperti.splice(0)); aperti.push(...ancora);
  }
  chiusi.push(...aperti);
  const h = G.h;
  const scatole = chiusi.map((b) => {
    const s = [0, 0, 0]; s[F.pu] = (b.u1 - b.u0 + 1) * h; s[F.pv] = (b.v1 - b.v0 + 1) * h; s[F.pk] = (b.k1 - b.k0 + 1) * h;
    return { vol: s[0] * s[1] * s[2], n: A.posa(A.box(...s), punto(F, (b.u0 + b.u1) / 2, (b.v0 + b.v1) / 2, (b.k0 + b.k1) / 2)) };
  }).sort((a, b) => b.vol - a.vol).slice(0, O.blocchiMassimi);
  const candidati = []; let n = null;
  for (const s of scatole) { n = n ? A.unisci(n, s.n) : s.n; candidati.push({ famiglia: 'blocchi', asse, albero: A.copia(n) }); }
  return candidati;
}

// ---------- 3. la regolazione (Nelder e Mead)
function regola(albero, D, O) {
  const { G2, t } = D;
  const n = A.copia(albero), rif = A.numeri(n), dim = rif.length;
  if (!dim) return n;
  const leggiV = () => rif.map(([o, k]) => o[k]);
  const metti = (x) => { rif.forEach(([o, k], i) => { o[k] = x[i]; }); };
  const f = (x) => { metti(x); return scartoMorbido(G2, t, A.compila(n)); };
  const x0 = leggiV(), passo = G2.h;
  let S = [x0, ...x0.map((_, i) => { const x = x0.slice(); x[i] += passo; return x; })].map((x) => ({ x, f: f(x) }));
  const massimo = Math.min(O.tettoRegola, O.passiRegola * dim);
  for (let it = 0; it < massimo; it++) {
    S.sort((a, b) => a.f - b.f);
    const c = new Array(dim).fill(0);
    for (let i = 0; i < dim; i++) for (let j = 0; j < dim; j++) c[j] += S[i].x[j] / dim;
    const peggio = S[dim], verso = (t) => c.map((cj, j) => cj + t * (peggio.x[j] - cj));
    const r = verso(-1), fr = f(r);
    if (fr < S[0].f) { const e = verso(-2), fe = f(e); S[dim] = fe < fr ? { x: e, f: fe } : { x: r, f: fr }; }
    else if (fr < S[dim - 1].f) S[dim] = { x: r, f: fr };
    else {
      const k = fr < peggio.f ? verso(-0.5) : verso(0.5), fk = f(k);
      if (fk < Math.min(fr, peggio.f)) S[dim] = { x: k, f: fk };
      else S = S.map((s, i) => (i === 0 ? s : (() => { const x = s.x.map((v, j) => S[0].x[j] + 0.5 * (v - S[0].x[j])); return { x, f: f(x) }; })()));
    }
  }
  S.sort((a, b) => a.f - b.f); metti(S[0].x);
  return n;
}

// ---------- 4. tutto insieme
// Il bersaglio arriva a celle FINI (FINEZZA volte la grana della lettura). Si legge a celle doppie, e si giudica a celle
// fini: una curva letta a celle diventa una scaletta, e una scaletta di box la rifà esatta alla grana a cui è stata letta,
// ma sbaglia lungo tutto il bordo a una grana più fine; la curva vera no. Giudicare alla grana della lettura premierebbe
// la scaletta: i cerchi non si troverebbero mai.
export const FINEZZA = 2;

export function decodificaGriglia(G, occ, opzioni = {}) {
  const O = { ...OPZIONI, ...opzioni };
  // la lettura: celle doppie, piene se lo è almeno metà
  const D = dimezza(G, occ), L = D.G2, occL = new Uint8Array(L.N);
  for (let i = 0; i < L.N; i++) occL[i] = D.t[i] >= 0.5 ? 1 : 0;
  // la grana dei numeri: quella decimale della cella di lettura, o dieci volte più fine; sceglie la descrizione più corta
  const grane = [A.granaDi(L.h), A.granaDi(L.h) / 10];
  let pieni = 0; for (let i = 0; i < G.N; i++) pieni += occ[i];
  const nudo = bitInsieme(pieni, G.N);
  const candidati = [];
  for (const asse of A.ASSI) candidati.push(...piastra(L, occL, asse), ...tornio(G, occ, asse), ...blocchi(L, occL, asse, O));
  const migliore = (albero) => grane.map((q) => ({ q, ...valuta(albero, G, occ, q) })).sort((a, b) => a.bit.totale - b.bit.totale)[0];
  // la stima, alla grana della lettura: le celle fini sbagliate sono circa FINEZZA³ volte lo scarto sfumato contro la
  // frazione piena di ogni cella di lettura. Serve solo a scegliere chi giudicare per davvero.
  const stima = (albero) => grane.map((q) => {
    const n = canonico(A.quantizzaAlbero(albero, q)), E = Math.min(G.N, Math.round(FINEZZA ** 3 * scartoMorbido(L, D.t, A.compila(n))));
    const indirizzo = A.peso(n, q);
    return { q, albero: n, stimata: true, bit: { indirizzo, residuo: bitInsieme(E, G.N), totale: indirizzo + bitInsieme(E, G.N) } };
  }).sort((a, b) => a.bit.totale - b.bit.totale)[0];
  // la potatura dei profili: un punto di un revolve se ne va se senza di lui la descrizione stimata si accorcia
  // (le fette a metà in fondo e sui gradini lasciano punti che la forma non ha)
  const pota = (albero) => {
    let n = A.copia(albero), best = stima(n).bit.totale;
    const profili = []; (function giro(m) { if (m.t === 'revolve') profili.push(m); for (const k of ['a', 'b']) if (m[k]) giro(m[k]); })(n);
    for (const P of profili) for (let cambia = true; cambia && P.p.length > 2;) {
      cambia = false;
      for (let i = 0; i < P.p.length && P.p.length > 2; i++) {
        const tolto = P.p.splice(i, 1)[0], b = stima(n).bit.totale;
        if (b < best) { best = b; cambia = true; i--; } else P.p.splice(i, 0, tolto);
      }
    }
    return n;
  };
  for (const c of candidati) if (c.famiglia === 'tornio') c.albero = pota(c.albero);
  const prima = candidati.map((c) => ({ ...c, ...stima(c.albero) })).sort((a, b) => a.bit.totale - b.bit.totale);
  const scelti = prima.slice(0, O.regolati);
  // il migliore di ogni famiglia entra comunque nella regolazione
  for (const fam of ['piastra', 'tornio', 'blocchi']) { const b = prima.find((c) => c.famiglia === fam); if (b && !scelti.includes(b)) scelti.push(b); }
  // si regola a celle quattro volte quelle del bersaglio: la frazione piena porta il dettaglio che le celle perdono
  const D4 = dimezza(L, D.t);
  const regolati = scelti.map((c) => ({ famiglia: c.famiglia, asse: c.asse, ...migliore(regola(c.albero, D4, O)) }));
  // i migliori della stima, giudicati anche loro a celle fini (non sempre la regolazione migliora)
  const giudicati = prima.slice(0, O.regolati).map((c) => ({ famiglia: c.famiglia, asse: c.asse, ...migliore(c.albero) }));
  const tutti = [...giudicati, ...regolati].sort((a, b) => a.bit.totale - b.bit.totale);
  const m = tutti[0];
  return {
    testo: A.scrivi(m.albero, { q: m.q }),
    albero: m.albero, famiglia: m.famiglia, asse: m.asse,
    iou: m.iou, errori: m.errori,
    bit: { ...m.bit, nudo, rapporto: m.bit.totale / nudo },
    grana: m.q, griglia: { dim: G.dim, h: G.h, celle: G.N, piene: pieni, lettura: L.h },
    candidati: tutti.slice(0, 8).map((c) => ({ famiglia: c.famiglia, asse: c.asse, iou: c.iou, bit: Math.round(c.bit.totale), testo: A.scrivi(c.albero, { q: c.q }) })),
    opzioni: O,
  };
}

// la griglia del bersaglio: FINEZZA volte più fine della lettura
export const grigliaBersaglio = (min, max, celle = OPZIONI.celle) => grigliaDa(min, max, FINEZZA * celle);

export function decodificaSTL(dati, opzioni = {}) {
  const O = { ...OPZIONI, ...opzioni };
  if (!(dati instanceof Float64Array)) throw new Error('decodificaSTL: servono i triangoli (griglia.js, leggiSTL)');
  const { min, max } = riquadroTriangoli(dati);
  const G = grigliaBersaglio(min, max, O.celle);
  return decodificaGriglia(G, riempiDaTriangoli(G, dati), O);
}

// un bersaglio dato come indirizzo (testo o albero): per le prove e per vedere quanto si torna indietro
export function decodificaIndirizzo(indirizzo, opzioni = {}) {
  const O = { ...OPZIONI, ...opzioni };
  const albero = typeof indirizzo === 'string' ? A.leggi(indirizzo) : indirizzo, f = A.compila(albero);
  const { min, max } = riquadroDaCampo(f, opzioni.raggio ?? 10);
  const G = grigliaBersaglio(min, max, O.celle);
  return decodificaGriglia(G, riempiDaCampo(G, f), O);
}
````

---

## `src/forme/sagoma.js`

````js
// sagoma.js — il giudice del moscerino: quanto un indirizzo di forma somiglia a come le persone disegnano una parola.
//
// Le persone disegnano di fronte (Quick, Draw!). L'indirizzo è solido; lo si guarda di fronte, lungo y: x a destra,
// z in alto, il quadro è [-1, 1]² come il riquadro del disegno (che tiene le proporzioni: il lato lungo tocca i bordi).
//
// Il moscerino scrive con PEZZI, posati nel piano di fronte (y = 0), che si COMBINANO:
//   blocco   box(w, d, h)                                  d è la profondità
//   colonna  cyl(w/2, h)                                   in piedi, lungo z
//   palla    sphere(w/2)
//   cono     revolve([(w/2, −h/2), (k·w/2, h/2)])          tronco di cono: k = 0 punta, k = 1 colonna, k > 1 svasato
//   tetto    box(w, d, h) | cut(…) | cut(…)                il prisma a due falde: un blocco con gli spigoli di sopra
//                                                          tagliati da due cubi ruotati (rot attorno a y)
// e ogni pezzo può essere
//   doppio   due copie a specchio, in cx e in −cx (at=[(cx, 0, cz), (−cx, 0, cz)]): le gambe, le torri, le orecchie;
//   tolto    invece di aggiungersi, scava (cut) in quello che fanno gli altri: la porta, il foro, l'arco.
// L'indirizzo scritto è Sculta-Pipe espanso (alfabeto.scrivi), ma il PESO è quello della lingua dei pezzi: il tipo
// (log₂ 5), le due scelte (doppio, tolto: 2 bit), i suoi numeri in codice γ alla grana. I pezzi sono una libreria,
// come le funzioni che DreamCoder impara: il loro costo si paga una volta per tutte le parole, non a ogni forma.
//
// Il VOTO è in bit, come nel decodificatore (decodifica3d.js): i bit dell'indirizzo più i bit per dire dove la sua forma
// sbaglia rispetto al bersaglio (bitInsieme dello scarto morbido). Vince l'indirizzo che, insieme ai suoi errori, si
// scrive più corto: un pezzo in più vale se toglie più errori di quanto costa scriverlo.
//   voto     di fronte: la sagoma del solido contro il disegno;
//   voto3d   in 3D, a cubetti, contro le immagini mentali del disegno (occhio.js).
import * as A from './alfabeto.js';
import { bitInsieme } from './decodifica3d.js';

export const TIPI_PEZZO = Object.freeze(['blocco', 'colonna', 'palla', 'cono', 'tetto']);

// ---------- il bersaglio: la sagoma della parola, riga 0 in alto. Una cella è dentro se la maggioranza di chi ha
// disegnato l'ha riempita (come la lettura a celle doppie del decodificatore, t ≥ ½). La media sfumata come bersaglio
// non va: anche la forma giusta sbaglierebbe di mezzo in ogni cella incerta, e il voto non distinguerebbe più niente.
export function densita(voce) {
  const b = typeof Buffer !== 'undefined' ? Buffer.from(voce.sagoma, 'base64') : Uint8Array.from(atob(voce.sagoma), (c) => c.charCodeAt(0));
  const T = new Float32Array(voce.n * voce.n);
  for (let i = 0; i < T.length; i++) T[i] = b[i] / 255;
  return T;
}
export const maggioranza = (voce) => densita(voce).map((t) => (t >= 0.5 ? 1 : 0));

// Ma la maggioranza di migliaia di disegni è una media, e una media è tonda: la casa perde gli spigoli, la sedia lo
// schienale. Il bersaglio vero è UN disegno, uno dei più tipici (k = 0 il primo), riempito dove i tratti lo chiudono.
export function bersaglio(voce, k = 0) {
  const b = typeof Buffer !== 'undefined' ? Buffer.from(voce.disegni[k], 'base64') : Uint8Array.from(atob(voce.disegni[k]), (c) => c.charCodeAt(0));
  const T = new Float32Array(voce.n * voce.n);
  for (let i = 0; i < T.length; i++) T[i] = (b[i >> 3] >> (7 - (i & 7))) & 1;
  return T;
}

// la grana dei numeri: quella della cella del quadro (come granaDi(h) nel decodificatore)
export const granaQuadro = (n) => A.granaDi(2 / n);

// ---------- i pezzi, alla grana: è la forma scritta, non quella pensata, a essere giudicata
export function quantizzaPezzi(pezzi, q) {
  const Q = (x) => A.quantizza(x, q);
  // i pezzi tondi si scrivono col raggio (e il cono con le sue mezze altezze): è il raggio a stare sulla grana
  const tondo = (t) => t === 'colonna' || t === 'palla' || t === 'cono';
  return pezzi.map((p) => {
    const w = tondo(p.tipo) ? 2 * Math.max(q, Q(p.w / 2)) : Math.max(q, Q(p.w));
    const h = p.tipo === 'cono' ? 2 * Math.max(q, Q(p.h / 2)) : Math.max(q, Q(p.h));
    // il cono: il raggio di sopra, alla grana; k è quello che ne resta
    const r1 = p.tipo === 'cono' ? Math.max(0, Q((p.k ?? 1) * w / 2)) : w / 2;
    return { tipo: p.tipo, cx: Q(p.cx), cz: Q(p.cz), w, d: Math.max(q, Q(p.d ?? p.w)), h, k: r1 / (w / 2), r1, doppio: !!p.doppio, tolto: !!p.tolto };
  });
}

// il tetto: le due falde sono i lati di un cubo di lato 4 ruotato attorno a y. La falda destra passa per il mezzo del
// lato (w/4, 0) con la normale verso fuori (h, w/2); l'angolo si scrive in gradi interi (la grana di rot) e il centro
// del cubo alla grana q. Il giudice usa questi numeri già arrotondati: giudica quello che è scritto.
const LATO_TAGLIO = 4;
function falde(p, q) {
  const phi = Math.round(-Math.atan2(p.w / 2, p.h) * 180 / Math.PI), a = phi * Math.PI / 180;
  const nx = Math.cos(a), nz = -Math.sin(a);
  const cx = A.quantizza(p.w / 4 + nx * LATO_TAGLIO / 2, q), cz = A.quantizza(nz * LATO_TAGLIO / 2, q);
  return { phi, c: Math.cos(a), s: Math.sin(a), cx, cz };
}

const posti = (p) => (p.doppio ? [[p.cx, 0, p.cz], [-p.cx, 0, p.cz]] : [[p.cx, 0, p.cz]]);

// il pezzo posato. Il tetto si scrive già al suo posto (Sculta-Pipe vuole una primitiva in testa a ogni catena): il
// blocco in at=, i due cubi delle falde ruotati e spostati (rot, poi move), uno per copia.
function posato(p, q) {
  const r = p.w / 2;
  if (p.tipo !== 'tetto') {
    const prim = p.tipo === 'blocco' ? A.box(p.w, p.d, p.h) : p.tipo === 'colonna' ? A.cyl(r, p.h)
      : p.tipo === 'palla' ? A.sfera(r) : A.tornio([[r, -p.h / 2], [p.r1 ?? p.k * r, p.h / 2]]);
    return A.posa(prim, posti(p));
  }
  const f = falde(p, q), cubo = A.box(LATO_TAGLIO, LATO_TAGLIO, LATO_TAGLIO);
  let n = null;
  for (const [x, , z] of posti(p)) {
    const t = A.togli(A.togli(A.posa(A.box(p.w, p.d, p.h), [x, 0, z]), A.sposta(A.ruota(cubo, [0, f.phi, 0]), [x + f.cx, 0, z + f.cz])),
      A.sposta(A.ruota(cubo, [0, 180 - f.phi, 0]), [x - f.cx, 0, z + f.cz]));
    n = n ? A.unisci(n, t) : t;
  }
  return n;
}

export function alberoDaPezzi(pezzi, q = 1e-3) {
  let albero = null;
  for (const p of pezzi) if (!p.tolto) { const n = posato(p, q); albero = albero ? A.unisci(albero, n) : n; }
  if (!albero) return null; // scavare nel niente non fa niente
  for (const p of pezzi) if (p.tolto) albero = A.togli(albero, posato(p, q));
  return albero;
}

// il peso nella lingua dei pezzi
const NUMERI = { blocco: ['w', 'd', 'h'], colonna: ['w', 'h'], palla: ['w'], cono: ['w', 'h', 'r1'], tetto: ['w', 'd', 'h'] };
export function pesoPezzi(pezzi, q) {
  let b = A.gamma(pezzi.length + 1);
  for (const p of pezzi) {
    b += Math.log2(TIPI_PEZZO.length) + 2 + A.bitNumero(p.cx, q) + A.bitNumero(p.cz, q);
    for (const k of NUMERI[p.tipo]) {
      // la profondità del blocco e del tetto: un bit per dire «uguale alla larghezza» (la base quadrata, il caso
      // comune), altrimenti il bit e il numero. Così un blocco non costa più di una colonna solo perché ha un numero in più.
      if (k === 'd') { b += 1 + (p.d === p.w ? 0 : A.bitNumero(p.d, q)); continue; }
      b += A.bitNumero(p[k], q);
    }
  }
  return b;
}

// ---------- a cubetti, a copertura morbida (mezza cella di sfumatura sul bordo)
// la distanza (negativa dentro) di un pezzo, nel suo riferimento: le stesse formule di alfabeto.compila
function scatola(x, y, z, hx, hy, hz) {
  const qx = Math.abs(x) - hx, qy = Math.abs(y) - hy, qz = Math.abs(z) - hz;
  const ox = qx > 0 ? qx : 0, oy = qy > 0 ? qy : 0, oz = qz > 0 ? qz : 0, m = qx > qy ? (qx > qz ? qx : qz) : (qy > qz ? qy : qz);
  return Math.sqrt(ox * ox + oy * oy + oz * oz) + (m < 0 ? m : 0);
}
function distanza3D(p, f, x, y, z) {
  const r = p.w / 2, hh = p.h / 2;
  if (p.tipo === 'palla') return Math.sqrt(x * x + y * y + z * z) - r;
  if (p.tipo === 'blocco') return scatola(x, y, z, r, p.d / 2, hh);
  if (p.tipo === 'tetto') {
    const L = LATO_TAGLIO / 2, dx = x - f.cx, dz = z - f.cz, ex = x + f.cx;
    // il cubo destro ruotato di phi, il sinistro di 180 − phi: si riporta il punto nel riferimento del cubo con Rᵀ
    const destra = scatola(f.c * dx - f.s * dz, y, f.s * dx + f.c * dz, L, L, L);
    const sinistra = scatola(-f.c * ex - f.s * dz, y, f.s * ex - f.c * dz, L, L, L);
    return Math.max(scatola(x, y, z, r, p.d / 2, hh), -destra, -sinistra);
  }
  const rho = Math.sqrt(x * x + y * y);
  if (p.tipo === 'colonna') {
    const dr = rho - r, dz = Math.abs(z) - hh, or = dr > 0 ? dr : 0, oz = dz > 0 ? dz : 0, m = dr > dz ? dr : dz;
    return Math.sqrt(or * or + oz * oz) + (m < 0 ? m : 0);
  }
  // il tronco di cono come revolve a due punti
  const r1 = p.r1 ?? p.k * r, zc = z < -hh ? -hh : z > hh ? hh : z, R = r + (r1 - r) * (zc + hh) / p.h, dz = Math.abs(z) - hh, rr = rho - R;
  if (dz > 0) return rr > 0 ? Math.sqrt(rr * rr + dz * dz) : dz;
  return Math.max(rr, dz);
}

// i cubetti di un gruppo di pezzi (gli aggiunti o i tolti): la copertura più alta
function copri(pezzi, q, m, V) {
  const passo = 2 / m, cella = (v) => Math.floor((v + 1) / passo);
  for (const p of pezzi) {
    const f = p.tipo === 'tetto' ? falde(p, q) : null;
    const r = Math.max(p.w / 2, p.tipo === 'cono' ? (p.r1 ?? p.k * p.w / 2) : 0), ry = p.tipo === 'blocco' || p.tipo === 'tetto' ? p.d / 2 : r, hz = p.tipo === 'palla' ? p.w / 2 : p.h / 2;
    for (const [px, , pz] of posti(p)) {
      const i0 = Math.max(0, cella(px - r) - 1), i1 = Math.min(m - 1, cella(px + r) + 1);
      const k0 = Math.max(0, cella(-ry) - 1), k1 = Math.min(m - 1, cella(ry) + 1);
      const j0 = Math.max(0, cella(-(pz + hz)) - 1), j1 = Math.min(m - 1, cella(-(pz - hz)) + 1);
      for (let j = j0; j <= j1; j++) {
        const z = 1 - (j + 0.5) * passo - pz;
        for (let i = i0; i <= i1; i++) {
          const x = -1 + (i + 0.5) * passo - px, base = (j * m + i) * m;
          for (let k = k0; k <= k1; k++) {
            const c = 0.5 - distanza3D(p, f, x, -1 + (k + 0.5) * passo, z) / passo;
            if (c > 0) { const v = c < 1 ? c : 1; if (v > V[base + k]) V[base + k] = v; }
          }
        }
      }
    }
  }
  return V;
}

export function voxelPezzi(pezzi, m, V = new Float32Array(m * m * m), q = 1e-3) {
  V.fill(0);
  copri(pezzi.filter((p) => !p.tolto), q, m, V);
  const tolti = pezzi.filter((p) => p.tolto);
  if (tolti.length) { const C = copri(tolti, q, m, new Float32Array(m * m * m)); for (let k = 0; k < V.length; k++) if (C[k] > 0) V[k] = Math.min(V[k], 1 - C[k]); }
  return V;
}

// la sagoma di fronte: il solido a cubetti alla grana del disegno, guardato lungo y (la copertura più alta della fila).
// È voxelPezzi(pezzi, n) proiettato, ma senza fare tutto il cubo: ogni pezzo è simmetrico in y e più largo nel mezzo,
// quindi la sua copertura più alta in una fila è nel cubetto più vicino a y = 0 (y = passo/2). Solo dove c'è un pezzo
// tolto si guarda tutta la fila: lo scavo può essere meno profondo della cosa, e allora di fronte non si vede.
export function sagomaPezzi(pezzi, n, S = new Float32Array(n * n), q = 1e-3) {
  S.fill(0);
  const passo = 2 / n, y0 = passo / 2, cella = (v) => Math.floor((v + 1) / passo);
  const riquadro = (p, px, pz) => {
    const r = Math.max(p.w / 2, p.tipo === 'cono' ? p.r1 ?? 0 : 0), hz = p.tipo === 'palla' ? p.w / 2 : p.h / 2;
    return [Math.max(0, cella(px - r) - 1), Math.min(n - 1, cella(px + r) + 1), Math.max(0, cella(-(pz + hz)) - 1), Math.min(n - 1, cella(-(pz - hz)) + 1)];
  };
  const aggiunti = pezzi.filter((p) => !p.tolto), tolti = pezzi.filter((p) => p.tolto);
  for (const p of aggiunti) {
    const f = p.tipo === 'tetto' ? falde(p, q) : null;
    for (const [px, , pz] of posti(p)) {
      const [i0, i1, j0, j1] = riquadro(p, px, pz);
      for (let j = j0; j <= j1; j++) {
        const z = 1 - (j + 0.5) * passo - pz;
        for (let i = i0; i <= i1; i++) {
          const c = 0.5 - distanza3D(p, f, -1 + (i + 0.5) * passo - px, y0, z) / passo;
          if (c > 0) { const k = j * n + i, v = c < 1 ? c : 1; if (v > S[k]) S[k] = v; }
        }
      }
    }
  }
  if (!tolti.length) return S;
  const scavate = new Uint8Array(n * n);
  for (const p of tolti) for (const [px, , pz] of posti(p)) {
    const [i0, i1, j0, j1] = riquadro(p, px, pz);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (S[j * n + i] > 0) scavate[j * n + i] = 1;
  }
  const copre = (lista, x, y, z) => {
    let c = 0;
    for (const p of lista) {
      const f = p.tipo === 'tetto' ? falde(p, q) : null;
      for (const [px, , pz] of posti(p)) { const v = 0.5 - distanza3D(p, f, x - px, y, z - pz) / passo; if (v > c) c = v; }
    }
    return c > 1 ? 1 : c;
  };
  for (let c = 0; c < n * n; c++) {
    if (!scavate[c]) continue;
    const x = -1 + (c % n + 0.5) * passo, z = 1 - (((c / n) | 0) + 0.5) * passo;
    let s = 0;
    for (let k = 0; k < n; k++) {
      const y = -1 + (k + 0.5) * passo, a = copre(aggiunti, x, y, z);
      if (a <= s) continue;
      const v = Math.min(a, 1 - copre(tolti, x, y, z));
      if (v > s) { s = v; if (s >= 1) break; }
    }
    S[c] = s;
  }
  return S;
}

// la stessa sagoma presa dal campo 3D (per le prove: i cubetti devono dire quello che dice il solido)
export function sagomaAlbero(albero, n, strati = 24) {
  const f = A.compila(albero), S = new Float32Array(n * n), passo = 2 / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = -1 + (i + 0.5) * passo, z = 1 - (j + 0.5) * passo;
    for (let s = 0; s < strati; s++) if (f(x, -1 + (s + 0.5) * 2 / strati, z) <= 0) { S[j * n + i] = 1; break; }
  }
  return S;
}

// ---------- il voto
// (oltre metà delle celle sbagliate il conto dei sottoinsiemi tornerebbe a scendere: la forma rovesciata, giusta solo
// dove non c'è niente, costerebbe poco. Si ferma al massimo: sbagliare più di metà vale quanto sbagliarne metà.)
const errori = (X, Vi) => {
  let E = 0, I = 0, U = 0;
  for (let k = 0; k < Vi.length; k++) { const s = X[k], t = Vi[k]; E += Math.abs(s - t); I += Math.min(s, t); U += Math.max(s, t); }
  return { residuo: bitInsieme(Math.min(E, Vi.length / 2), Vi.length), iou: U > 0 ? I / U : 1 };
};

export function voto(pezzi, T, n, S = null) {
  const q = granaQuadro(n), P = quantizzaPezzi(pezzi, q);
  S = sagomaPezzi(P, n, S ?? undefined, q);
  const e = errori(S, T), indirizzo = pesoPezzi(P, q);
  return { bit: indirizzo + e.residuo, indirizzo, residuo: e.residuo, iou: e.iou, pezzi: P, q, albero: alberoDaPezzi(P, q) };
}

// il voto in 3D: il bersaglio è l'immagine mentale a cubetti (occhio.voxel). La grana dei numeri resta quella del
// disegno (n), perché l'indirizzo è lo stesso. V può essere una lista di immagini mentali (lo stesso disegno immaginato
// in modi diversi, occhio.MODI): vince quella che il solido spiega meglio, e dire quale costa log₂ di quante sono.
export function voto3d(pezzi, V, m, n = m, X = null) {
  const q = granaQuadro(n), P = quantizzaPezzi(pezzi, q);
  X = voxelPezzi(P, m, X ?? undefined, q);
  const lista = V instanceof Uint8Array || V instanceof Float32Array ? [V] : V, scelta = lista.length > 1 ? Math.log2(lista.length) : 0;
  const indirizzo = pesoPezzi(P, q);
  let meglio = null;
  lista.forEach((Vi, quale) => { const e = errori(X, Vi); if (!meglio || e.residuo < meglio.residuo) meglio = { ...e, quale }; });
  const residuo = meglio.residuo + scelta;
  return { bit: indirizzo + residuo, indirizzo, residuo, iou: meglio.iou, immaginata: meglio.quale, pezzi: P, q, albero: alberoDaPezzi(P, q) };
}

// la forma nella lingua dei pezzi: una riga per pezzo
const f2 = (x) => String(+x.toFixed(3));
export function lingua(pezzi, nome = 'forma') {
  if (!pezzi.length) return `${nome} = (niente)`;
  const righe = pezzi.map((p) => {
    const num = NUMERI[p.tipo].map((k) => f2(p[k])).join(', ');
    return `${p.tolto ? '− ' : '+ '}${p.tipo}(${num}) a (${f2(p.cx)}, ${f2(p.cz)})${p.doppio ? ' ×2 a specchio' : ''}`;
  });
  return `${nome} =\n  ${righe.join('\n  ')}`;
}

export const testoPezzi = (pezzi, n, nome = 'forma') => {
  const q = granaQuadro(n), albero = alberoDaPezzi(quantizzaPezzi(pezzi, q), q);
  return albero ? A.scrivi(albero, { q, nome }) : `${nome} = (niente)`;
};
````

---

## `src/forme/occhio.js`

````js
// occhio.js — l'immagine mentale: da un disegno piatto, un solido immaginato.
//
// Chi guarda il disegno di una tazza non vede un foglio: vede una cosa tonda, spessa dove il disegno è largo e sottile
// dove è stretto. Qui l'immaginazione è una regola sola: ogni punto dentro la sagoma è il centro di una sfera grande
// quanto la sua distanza dal bordo (la sfera più grande che ci sta), e la cosa immaginata è l'unione di tutte queste
// sfere. È la trasformata dell'asse mediano di Blum (1967) presa alla lettera in 3D; il gonfiare un disegno così è lo
// stesso gesto di Teddy (Igarashi e altri 1999).
//
// Ne vengono:
//   spessore     per ogni cella del disegno, metà dello spessore della cosa immaginata (davanti a +s, dietro a −s);
//   profondita   la mappa di profondità vista di fronte: quanto è vicino all'occhio ogni punto (1 = il più vicino);
//   voxel        la cosa immaginata a cubetti, m³: il bersaglio del giudice in 3D (sagoma.voto3d);
//   nuvola       i punti della sua superficie, per guardarla.
// Il quadro è quello di sagoma.js: x a destra, z in alto, [-1, 1]; y è la profondità, l'occhio sta a y = −∞.
const D2 = (a, b) => a * a + b * b;

// la distanza di ogni cella piena dal bordo: dal centro della cella vuota più vicina, meno mezza cella (il bordo sta a
// metà strada tra un centro pieno e uno vuoto)
export function distanze(T, n) {
  const D = new Float32Array(n * n), vuote = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (!T[j * n + i]) vuote.push(i, j);
  // anche il fuori del quadro è vuoto: la cornice di celle subito oltre il bordo
  for (let k = -1; k <= n; k++) vuote.push(k, -1, k, n, -1, k, n, k);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    if (!T[j * n + i]) continue;
    let m = Infinity;
    for (let v = 0; v < vuote.length; v += 2) { const d = D2(vuote[v] - i, vuote[v + 1] - j); if (d < m) m = d; }
    D[j * n + i] = Math.sqrt(m) - 0.5;
  }
  return D;
}

// metà dello spessore: la sfera più alta che passa sopra quella cella, tra tutte le sfere massime
export function spessore(T, n) {
  const D = distanze(T, n), S = new Float32Array(n * n), passo = 2 / n, centri = [];
  for (let k = 0; k < n * n; k++) if (D[k] > 0) centri.push(k % n, (k / n) | 0, D[k]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let m = 0;
    for (let c = 0; c < centri.length; c += 3) {
      const r = centri[c + 2], d = D2(centri[c] - i, centri[c + 1] - j);
      if (d < r * r) { const h = r * r - d; if (h > m) m = h; }
    }
    S[j * n + i] = Math.sqrt(m) * passo;
  }
  return S;
}

// I MODI DI IMMAGINARE. Le sfere vanno bene per le cose nate (una nuvola, un albero, un cane); non per tutte:
//   palla   l'unione delle sfere massime (sopra): tondo, spesso dove è largo;
//   cubo    l'unione dei CUBI massimi (la distanza dal bordo misurata come il re degli scacchi, il massimo tra
//           orizzontale e verticale): facce piatte davanti e dietro, spigoli vivi; una casa resta una casa;
//   tornio  la cosa gira attorno al suo asse verticale (quello della sagoma: la media delle colonne piene): ogni riga
//           è un disco largo quanto la riga. Una tazza, un faro, una candela, un fungo.
// Nessuno dei tre è giusto per tutto. Il giudice (sagoma.voto3d) li prova tutti e tiene quello che il solido spiega
// meglio, pagando log₂ 3 bit per dire quale: chi guarda sceglie come immaginare.
export const MODI = Object.freeze(['palla', 'cubo', 'tornio']);

export function spessoreCubo(T, n) {
  // la distanza a scacchiera dal bordo (meno mezza cella) e l'unione dei cubi: lo spessore in una cella è il più
  // grande dei mezzi lati dei cubi che la coprono
  const D = new Float32Array(n * n), vuote = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (!T[j * n + i]) vuote.push(i, j);
  for (let k = -1; k <= n; k++) vuote.push(k, -1, k, n, -1, k, n, k);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    if (!T[j * n + i]) continue;
    let m = Infinity;
    for (let v = 0; v < vuote.length; v += 2) { const d = Math.max(Math.abs(vuote[v] - i), Math.abs(vuote[v + 1] - j)); if (d < m) m = d; }
    D[j * n + i] = m - 0.5;
  }
  const S = new Float32Array(n * n), passo = 2 / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const r = D[j * n + i];
    if (!(r > 0)) continue;
    const a = Math.floor(r);
    for (let y = Math.max(0, j - a); y <= Math.min(n - 1, j + a); y++) for (let x = Math.max(0, i - a); x <= Math.min(n - 1, i + a); x++) {
      const k = y * n + x; if (r * passo > S[k]) S[k] = r * passo;
    }
  }
  return S;
}

export function spessoreTornio(T, n) {
  let somma = 0, conta = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (T[j * n + i]) { somma += i + 0.5; conta++; }
  const asse = conta ? somma / conta : n / 2, S = new Float32Array(n * n), passo = 2 / n;
  for (let j = 0; j < n; j++) {
    let R = 0;
    for (let i = 0; i < n; i++) if (T[j * n + i]) R = Math.max(R, Math.abs(i + 0.5 - asse) + 0.5);
    for (let i = 0; i < n; i++) {
      const d = Math.abs(i + 0.5 - asse);
      if (T[j * n + i] && d < R) S[j * n + i] = Math.sqrt(R * R - d * d) * passo;
    }
  }
  return S;
}

// Ma se il giudice potesse scegliere liberamente come immaginare, vincerebbe sempre la palla: un'unione di sfere si imita
// benissimo con delle sfere, e il moscerino farebbe palle per ogni cosa. Come immaginare lo decide l'occhio, prima della
// mano, da quello che sa della cosa (la categoria del lessico): le cose fatte sono squadrate o tornite, le cose nate
// sono tonde o tornite. Tra le due il giudice sceglie in bit.
export const modiPer = (categoria) => (categoria === 'oggetto fatto' ? ['cubo', 'tornio'] : ['palla', 'tornio']);

export const spessoreDi = (modo, T, n) => (modo === 'cubo' ? spessoreCubo(T, n) : modo === 'tornio' ? spessoreTornio(T, n) : spessore(T, n));

export function profondita(S) {
  let max = 0; for (const s of S) if (s > max) max = s;
  return S.map((s) => (s > 0 ? s / (max || 1) : 0));
}

// la cosa immaginata a cubetti: indice (j·m + i)·m + k, con j la riga (z dall'alto), i la colonna (x), k la profondità
// (y da −1 a 1). Il disegno è n×n; il cubo m³ con m che divide n o n che divide m.
export function voxel(S, n, m = n) {
  const V = new Uint8Array(m * m * m), passo = 2 / m;
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const s = S[Math.min(n - 1, Math.floor((j + 0.5) * n / m)) * n + Math.min(n - 1, Math.floor((i + 0.5) * n / m))];
    if (!(s > 0)) continue;
    for (let k = 0; k < m; k++) { const y = -1 + (k + 0.5) * passo; if (Math.abs(y) < s) V[(j * m + i) * m + k] = 1; }
  }
  return V;
}

// i punti della superficie: davanti e dietro per ogni cella, e i fianchi dove lo spessore cambia di più di un passo
export function nuvola(S, n) {
  const P = [], passo = 2 / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const s = S[j * n + i];
    if (!(s > 0)) continue;
    const x = -1 + (i + 0.5) * passo, z = 1 - (j + 0.5) * passo;
    P.push(x, -s, z, x, s, z);
    // i fianchi: verso la vicina più sottile, punti in colonna tra i due spessori
    let vicina = s;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, b = j + dj, t = a < 0 || b < 0 || a >= n || b >= n ? 0 : S[b * n + a];
      if (t < vicina) vicina = t;
    }
    for (let y = vicina + passo; y < s; y += passo) P.push(x, -y, z, x, y, z);
  }
  return Float32Array.from(P);
}

export function immagineMentale(T, n, modo = 'palla') {
  const S = spessoreDi(modo, T, n);
  return { n, modo, spessore: S, profondita: profondita(S), nuvola: nuvola(S, n) };
}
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

---

## `src/forme/moscerino.js`

````js
// moscerino.js — il cervello di un moscerino che impara a dire, da una parola, l'indirizzo di una forma solida.
//
// È lo schema del CORPO A FUNGO della drosofila, la parte dove la mosca impara gli odori:
//   odore → GLOMERULI      la parola non entra come stringa ma come le sue voci nel lessico (i sensi, gli antenati
//                          «è un», le parti, ciò di cui è parte: strumenti/estrai_parole.mjs); ogni voce cade in un
//                          glomerulo, scelto dalla sorgente. Parole vicine nel lessico hanno odori che si somigliano.
//   → CELLULE DI KENYON    tante, ognuna ascolta pochi glomeruli presi a caso; un'inibizione comune (il neurone APL)
//                          lascia accese solo le più eccitate. Il codice è rado: ogni parola accende un piccolo gruppo.
//   → USCITE (MBON)        la somma dei pesi delle cellule accese. Qui le uscite sono i numeri di pochi PEZZI
//                          (sagoma.js): c'è o non c'è, che primitiva è, dove sta, quanto è larga e alta, come si stringe.
// Si impara solo sulle sinapsi Kenyon → uscita, come nella mosca. Glomeruli e collegamenti restano quelli di nascita.
//
// Come si impara: senza gradiente. Si scuotono a caso TUTTI i pesi insieme, un po' in un verso e un po' nel verso opposto
// (coppie speculari), si guarda con il giudice (sagoma.voto, in bit) quale scossa ha fatto meglio su tutte le parole,
// e si sposta il cervello verso le scosse buone (strategie evolutive: Rechenberg e Schwefel, anni '60–'70; la stima
// del gradiente dalle scosse è quella di Salimans e altri 2017). Ogni scossa viene dalla sorgente: stesso nome, stesso
// cervello; un altro ramo della sorgente, un altro moscerino che impara a modo suo (indirizzi paralleli).
//
// I numeri dell'anatomia (ricordati dalla letteratura, da ricontrollare sulle fonti prima di citarli altrove):
//   circa 51 glomeruli nel lobo antennale; circa 2000 cellule di Kenyon per lato; ogni cellula riceve in media
//   6–7 ingressi da glomeruli presi senza un disegno apparente (Caron e altri 2013); a un odore risponde circa il 5–10%
//   delle cellule (Turner e altri 2008; Honegger e altri 2011); 34 MBON di 21 tipi (Aso e altri 2014).
import { sorgente } from '../camera/eventi.js';
import { TIPI_PEZZO, voto, voto3d, bersaglio, testoPezzi, lingua } from './sagoma.js';
import { modiPer, spessoreDi, voxel } from './occhio.js';
import { leggiDisegno } from './lettura.js';

export const ANATOMIA = Object.freeze({ glomeruli: 51, kenyon: 2000, ingressi: 7, accese: 0.05 });
export const PEZZI = 6;
// c'è; il tipo (un'uscita per tipo, vince la più alta: nessuno è favorito quando sono pari); cx, cz, w, d, h, k;
// doppio (a specchio) e tolto (scava): sì se l'uscita è positiva
export const PER_PEZZO = 1 + TIPI_PEZZO.length + 6 + 2;
export const USCITE = PEZZI * PER_PEZZO;

export const OPZIONI = Object.freeze({
  coppie: 24, // scosse per generazione (ognuna con la sua speculare)
  sigma: 0.15, // ampiezza della scossa di un'uscita
  passo: 1, // quanto si sposta il cervello verso le scosse buone (in sigma, per la somma dei ranghi diviso le coppie)
  prudente: false, // tenere il passo solo se il cervello migliora (dopo insegna(): vicino a una buona forma)
});

const sig = (x) => 1 / (1 + Math.exp(-x));
const normale = (u, k) => { const a = u(2 * k), b = u(2 * k + 1); return Math.sqrt(-2 * Math.log(1 - a)) * Math.cos(2 * Math.PI * b); };

// ---------- la nascita: glomeruli e collegamenti dalla sorgente, i pesi piccoli e a caso
// I GIUDICI: 'sagoma' guarda solo di fronte (il disegno com'è); 'solido' confronta in 3D, a cubetti, con le immagini
// mentali del disegno (occhio.js: le due ammesse dalla categoria della parola, occhio.modiPer) e tiene la più vicina:
// lì contano anche la profondità, la rotondità e gli spigoli.
export const CUBI = 16; // il lato del cubo del giudice in 3D: metà del disegno, per fare presto

export function nasci(nome = 'moscerino', rami = null, { giudice = 'sagoma' } = {}) {
  const fonte = sorgente(`forme/${nome}`, rami), { glomeruli: G, kenyon: K, ingressi: I } = ANATOMIA;
  const scegli = fonte.serie('collegamenti'), da = new Int32Array(K * I);
  for (let k = 0; k < K * I; k++) da[k] = Math.min(G - 1, Math.floor(scegli(k) * G));
  const W = new Float32Array(K * USCITE), u = fonte.serie('pesi di nascita');
  for (let k = 0; k < W.length; k++) W[k] = normale(u, k) * 0.5;
  // nasce con tutti i pezzi aperti (la soglia del «c'è» a +1, uno scarto delle uscite): è il giudice a chiuderli.
  // Un pezzo chiuso non si vede, e quello che non si vede non riceve più giudizi: se nascessero chiusi, a caso, molti
  // resterebbero chiusi per sempre.
  // Doppio e tolto nascono a −1: un pezzo comincia singolo e aggiunto, e a scavare o a specchiarsi ci arriva se conviene.
  const b = new Float32Array(USCITE);
  for (let p = 0; p < PEZZI; p++) { const o = p * PER_PEZZO; b[o] = 1; b[o + PER_PEZZO - 2] = -1; b[o + PER_PEZZO - 1] = -1; }
  return { nome, fonte, da, W, b, giudice, generazione: 0 };
}

// ---------- l'odore di una parola, nei glomeruli
export function odore(m, voci) {
  const G = ANATOMIA.glomeruli, o = new Float32Array(G), dove = m.fonte.sotto('glomeruli');
  for (const v of voci) o[Math.min(G - 1, Math.floor(dove(v) * G))] += 1;
  let s = 0; for (const x of o) s += x * x; s = Math.sqrt(s) || 1;
  for (let i = 0; i < G; i++) o[i] /= s;
  return o;
}

// le cellule di Kenyon accese: le più eccitate, una quota fissa (l'APL); a parità vince l'indice più basso
export function kenyon(m, o) {
  const { kenyon: K, ingressi: I, accese } = ANATOMIA, e = new Float32Array(K);
  for (let k = 0; k < K; k++) { let s = 0; for (let i = 0; i < I; i++) s += o[m.da[k * I + i]]; e[k] = s; }
  const ordine = Array.from({ length: K }, (_, k) => k).sort((a, b) => e[b] - e[a] || a - b);
  return Int32Array.from(ordine.slice(0, Math.round(K * accese)).filter((k) => e[k] > 0));
}

export function uscite(m, accese, W = m.W, b = m.b, out = new Float32Array(USCITE)) {
  const s = 1 / Math.sqrt(Math.max(1, accese.length));
  for (let u = 0; u < USCITE; u++) out[u] = b[u];
  for (const k of accese) { const r = k * USCITE; for (let u = 0; u < USCITE; u++) out[u] += W[r + u] * s; }
  return out;
}

// dalle uscite ai pezzi
export function pezziDa(out) {
  const pezzi = [], T = TIPI_PEZZO.length;
  for (let p = 0; p < PEZZI; p++) {
    const o = p * PER_PEZZO;
    if (out[o] <= 0) continue;
    let t = 0; for (let i = 1; i < T; i++) if (out[o + 1 + i] > out[o + 1 + t]) t = i;
    const v = o + 1 + T;
    // Gli stessi numeri valgono per tutti i tipi, e devono voler dire la stessa cosa: se un tipo ne ignorasse uno, quel
    // numero andrebbe alla deriva, e passare a un altro tipo darebbe una forma a caso (la scossa sarebbe scartata e
    // il pezzo resterebbe del tipo di prima per sempre). Così la palla è larga quanto la media di larghezza e altezza,
    // La profondità invece è sua (fino a 2, il quadro intero: uno scavo può passare da parte a parte).
    const tipo = TIPI_PEZZO[t], w = 2 * sig(out[v + 2]), h = 2 * sig(out[v + 4]), wp = tipo === 'palla' ? (w + h) / 2 : w;
    pezzi.push({
      tipo, cx: Math.tanh(out[v]), cz: Math.tanh(out[v + 1]),
      w: wp, d: 2 * sig(out[v + 3]), h: tipo === 'palla' ? wp : h, k: 2 * sig(out[v + 5]),
      doppio: out[v + 6] > 0, tolto: out[v + 7] > 0,
    });
  }
  return pezzi;
}

// ---------- le parole, pronte per il cervello
export function prepara(m, dati, parole) {
  return parole.map((p) => {
    const voce = dati.parole[p];
    if (!voce) throw new Error(`moscerino: «${p}» non è tra le parole disegnate`);
    const T = bersaglio(voce), w = { parola: p, n: voce.n, T, accese: kenyon(m, odore(m, voce.odori)) };
    if (m.giudice === 'solido') { w.modi = modiPer(voce.categoria); w.V = w.modi.map((modo) => voxel(spessoreDi(modo, T, voce.n), voce.n, CUBI)); }
    return w;
  });
}

// quello che il moscerino dice per una parola preparata
export function di(m, w, W = m.W, b = m.b) {
  const pezzi = pezziDa(uscite(m, w.accese, W, b));
  const v = m.giudice === 'solido' ? voto3d(pezzi, w.V, CUBI, w.n) : voto(pezzi, w.T, w.n);
  return { parola: w.parola, ...v, testo: testoPezzi(pezzi, w.n, nomeDi(w.parola)), lingua: lingua(v.pezzi, nomeDi(w.parola)) };
}
const nomeDi = (p) => p.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'forma';

// ---------- una generazione di apprendimento
// Le sinapsi scosse sono solo quelle delle cellule accese da qualche parola: le altre non cambiano nulla di ciò che il
// giudice vede, e scuoterle sarebbe solo rumore.
export function generazione(m, insieme, opzioni = {}) {
  const O = { ...OPZIONI, ...opzioni };
  const righe = [...new Set(insieme.flatMap((w) => [...w.accese]))].sort((a, b) => a - b);
  const posto = new Map(righe.map((k, i) => [k, i]));
  const D = righe.length * USCITE + USCITE; // le sinapsi in gioco e le soglie delle uscite
  // un'uscita somma le sinapsi delle cellule accese diviso √(accese): scuotendo ognuna di σ, l'uscita si scuote di σ;
  // la soglia di un'uscita è una sinapsi sola, la si scuote di σ/√(accese) perché pesi quanto le altre
  const A = Math.max(1, Math.round(ANATOMIA.kenyon * ANATOMIA.accese)), sw = O.sigma, sb = O.sigma / Math.sqrt(A);
  const fonte = m.fonte.sotto(`generazione ${m.generazione}`);
  const W = new Float32Array(m.W), b = new Float32Array(m.b);
  const valuta = () => insieme.map((w) => di(m, w, W, b).bit);
  const applica = (eps, segno) => {
    let d = 0;
    for (const k of righe) { const r = k * USCITE; for (let u = 0; u < USCITE; u++, d++) W[r + u] = m.W[r + u] + segno * sw * eps[d]; }
    for (let u = 0; u < USCITE; u++, d++) b[u] = m.b[u] + segno * sb * eps[d];
  };
  const prove = [];
  for (let c = 0; c < O.coppie; c++) {
    const u = fonte.serie(`scossa ${c}`), eps = new Float32Array(D);
    for (let d = 0; d < D; d++) eps[d] = normale(u, d);
    applica(eps, +1); const piu = valuta();
    applica(eps, -1); const meno = valuta();
    prove.push({ eps, piu, meno });
  }
  // Ogni parola giudica le scosse per conto suo, in ranghi (conta l'ordine, non la scala dei bit), centrati: la scossa
  // migliore −0.5, la peggiore +0.5. Il suo giudizio vale solo per le sinapsi che la toccano: quelle delle sue cellule
  // accese e le soglie (che toccano tutte le parole: lì il giudizio è la media).
  const g = new Float32Array(D);
  insieme.forEach((w, i) => {
    const tutti = prove.flatMap((p, c) => [[p.piu[i], 2 * c], [p.meno[i], 2 * c + 1]]).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    const rango = new Float32Array(2 * O.coppie);
    tutti.forEach(([, j], r) => { rango[j] = r / (tutti.length - 1) - 0.5; });
    prove.forEach((p, c) => {
      const f = rango[2 * c] - rango[2 * c + 1];
      if (!f) return;
      for (const k of w.accese) { const d0 = posto.get(k) * USCITE; for (let u = 0; u < USCITE; u++) g[d0 + u] += f * p.eps[d0 + u]; }
      const d0 = righe.length * USCITE; for (let u = 0; u < USCITE; u++) g[d0 + u] += f * p.eps[d0 + u] / insieme.length;
    });
  });
  // ci si sposta contro il rango (rango basso = pochi bit = meglio)
  const Wprima = O.prudente ? new Float32Array(m.W) : null, bprima = O.prudente ? new Float32Array(m.b) : null;
  if (O.prudente) O.prima = bitMedi(m, insieme);
  const scala = O.passo / O.coppie;
  let d = 0;
  for (const k of righe) { const r = k * USCITE; for (let u = 0; u < USCITE; u++, d++) m.W[r + u] -= scala * sw * g[d]; }
  for (let u = 0; u < USCITE; u++, d++) m.b[u] -= scala * sb * g[d];
  // il passo si tiene solo se il cervello, su tutte le parole, è migliorato (se no si torna indietro): le scosse
  // dicono una direzione, non quanto andarci, e vicino a una buona forma un passo intero la rovinerebbe
  if (O.prudente) {
    const dopo = bitMedi(m, insieme);
    if (dopo > O.prima) { m.W.set(Wprima); m.b.set(bprima); }
  }
  m.generazione++;
  let migliore = 0;
  insieme.forEach((_, i) => { migliore += Math.min(...prove.map((p) => Math.min(p.piu[i], p.meno[i]))); });
  return { generazione: m.generazione, migliore: migliore / insieme.length, sinapsi: D };
}

export function bitMedi(m, insieme) {
  let s = 0; for (const w of insieme) s += di(m, w).bit; return s / insieme.length;
}

// ---------- il collasso: il moscerino che guarda la cosa
// L'istinto (il cervello imparato) dà una prima forma per la parola. Poi il moscerino GUARDA il disegno: i pesi delle
// cellule accese da quella parola, e solo quelli, si scuotono ancora, una scossa per ramo della sorgente
// (`collasso/<parola>`, ramo 0, 1, 2…), e si tiene la scossa che il giudice preferisce (una strategia (1+1) con la
// regola di 1/5 di Rechenberg: se riesce più di una volta su cinque la scossa cresce, se no cala). Mentre pensa a
// quella cosa il cervello ha pesi suoi; il cervello imparato non cambia.
// Quello che resta è il PENSIERO: la fila dei rami tenuti. Con il nome del moscerino e la parola, il pensiero basta a
// rifare la forma (gli stessi rami danno le stesse scosse); i suoi bit sono quelli degli scarti tra un ramo tenuto e
// il successivo, in codice γ. È un indirizzo della forma scritto nella lingua del moscerino: tanto più corto quanto
// più l'istinto c'era già vicino.
export function collassa(m, w, { prove = 400, sigma = OPZIONI.sigma * 2 } = {}) {
  const fonte = m.fonte.sotto(`collasso/${w.parola}`), righe = [...w.accese], D = righe.length * USCITE;
  const W = new Float32Array(m.W), passi = [], prima_ = new Float32Array(D);
  let ora = di(m, w, W), s = sigma, ultimo = -1, bitPensiero = 0;
  const prima = ora;
  for (let k = 0; k < prove; k++) {
    const u = fonte.serie(`ramo ${k}`), eps = new Float32Array(D);
    for (let d = 0; d < D; d++) eps[d] = normale(u, d);
    // la prova su una copia delle sole righe in gioco: se la si scarta si torna ai valori di prima esatti
    // (togliere la scossa non li ridarebbe al bit, e ripensa() non tornerebbe)
    let d = 0;
    for (const c of righe) { const r = c * USCITE; for (let o = 0; o < USCITE; o++, d++) { prima_[d] = W[r + o]; W[r + o] += s * eps[d]; } }
    const prova = di(m, w, W);
    if (prova.bit < ora.bit) {
      ora = prova; passi.push(k); bitPensiero += 2 * Math.floor(Math.log2(k - ultimo)) + 1; ultimo = k; s *= 1.5;
    } else {
      d = 0;
      for (const c of righe) { const r = c * USCITE; for (let o = 0; o < USCITE; o++, d++) W[r + o] = prima_[d]; }
      s *= 1.5 ** -0.25;
    }
  }
  // anche il numero dei rami tenuti va detto (γ), perché il pensiero si possa leggere senza separatori
  bitPensiero += 2 * Math.floor(Math.log2(passi.length + 1)) + 1;
  return { ...ora, istinto: prima, pensiero: passi, bitPensiero, bitDetto: bitPensiero + ora.residuo };
}

// il pensiero riletto: dal nome del moscerino, dalla parola e dalla fila dei rami tenuti, la stessa forma
// (la scossa di ogni ramo e la sua ampiezza si rifanno: l'ampiezza dipende solo da quali rami sono stati tenuti)
export function ripensa(m, w, pensiero, { prove = 400, sigma = OPZIONI.sigma * 2 } = {}) {
  const fonte = m.fonte.sotto(`collasso/${w.parola}`), righe = [...w.accese], D = righe.length * USCITE;
  const W = new Float32Array(m.W), tenuti = new Set(pensiero);
  let s = sigma;
  const fine = pensiero.length ? Math.max(...pensiero) : -1;
  for (let k = 0; k <= fine && k < prove; k++) {
    if (tenuti.has(k)) {
      const u = fonte.serie(`ramo ${k}`);
      let d = 0;
      for (const c of righe) { const r = c * USCITE; for (let o = 0; o < USCITE; o++, d++) W[r + o] += s * normale(u, d); }
      s *= 1.5;
    } else s *= 1.5 ** -0.25;
  }
  return di(m, w, W);
}

// ---------- insegnare: la lettura dell'occhio scritta nelle sinapsi
// L'occhio (lettura.js) legge il disegno in pezzi. Quei pezzi si traducono in uscite (uscitePer, l'inverso di pezziDa),
// e le uscite si scrivono nelle sinapsi Kenyon → uscita delle cellule accese dalla parola, con la regola del delta
// (Widrow e Hoff 1960): l'errore di ogni uscita corregge, in parti uguali, le sinapsi che l'hanno prodotta. È il modo in
// cui il corpo a fungo impara davvero: la dopamina cambia le sinapsi delle cellule accese, e solo quelle. Le parole
// che condividono cellule si disturbano un poco: per questo si ripassa più volte.
const logit = (y) => Math.log(y / (1 - y));
const dentro = (y, a = 1e-3) => Math.min(1 - a, Math.max(a, y));
export function uscitePer(pezzi) {
  const out = new Float32Array(USCITE), T = TIPI_PEZZO.length;
  for (let p = 0; p < PEZZI; p++) {
    const o = p * PER_PEZZO, x = pezzi[p];
    if (!x) { out[o] = -1; for (let i = 0; i < T; i++) out[o + 1 + i] = 0; out[o + PER_PEZZO - 2] = -1; out[o + PER_PEZZO - 1] = -1; continue; }
    out[o] = 1;
    for (let i = 0; i < T; i++) out[o + 1 + i] = TIPI_PEZZO[i] === x.tipo ? 1 : -1;
    const v = o + 1 + T, w = x.tipo === 'palla' ? x.w : x.w, h = x.tipo === 'palla' ? x.w : x.h;
    out[v] = Math.atanh(dentro((x.cx + 1) / 2) * 2 - 1); out[v + 1] = Math.atanh(dentro((x.cz + 1) / 2) * 2 - 1);
    out[v + 2] = logit(dentro(w / 2)); out[v + 3] = logit(dentro((x.d ?? w) / 2)); out[v + 4] = logit(dentro(h / 2));
    out[v + 5] = logit(dentro((x.k ?? 1) / 2)); out[v + 6] = x.doppio ? 1 : -1; out[v + 7] = x.tolto ? 1 : -1;
  }
  return out;
}

// la lettura di una parola preparata, con il giudice del moscerino
export function leggi(m, w) {
  const giudice = m.giudice === 'solido' ? (P) => voto3d(P, w.V, CUBI, w.n).bit : (P) => voto(P, w.T, w.n).bit;
  return leggiDisegno(w.T, w.n, { giudice, pezzi: PEZZI });
}

export function insegna(m, insieme, letture, { giri = 30 } = {}) {
  const bersagli = letture.map((l) => uscitePer(l.pezzi)), out = new Float32Array(USCITE);
  for (let g = 0; g < giri; g++) {
    insieme.forEach((w, i) => {
      uscite(m, w.accese, m.W, m.b, out);
      const s = 1 / Math.sqrt(Math.max(1, w.accese.length));
      // l'errore diviso le cellule accese: ognuna ne corregge la sua parte (passo ½: metà dell'errore per volta)
      for (const k of w.accese) { const r = k * USCITE; for (let u = 0; u < USCITE; u++) m.W[r + u] += 0.5 * (bersagli[i][u] - out[u]) * s; }
    });
  }
}
````

---

## `test/test_forme_decodifica.mjs`

````js
// test_forme_decodifica.mjs — le forme solide come indirizzi (src/forme/, FORME.md):
//   A. la forma scritta: scrivi → leggi dà lo stesso campo, cella per cella (anche con rot, move e un taglio composto);
//      ciò che non fa parte dell'alfabeto è rifiutato;
//   B. il peso: il codice γ, i bit crescono con i numeri e con i nodi, la grana più fine costa di più;
//   C. la griglia da una mesh: STL binario e testuale, la parità dei raggi; il volume di un cilindro fatto a triangoli
//      torna entro l'errore della cella;
//   D. la decodifica ritrova l'indirizzo di forme note, una per famiglia: la flangia forata (piastra, 5 fori in due
//      liste), l'albero a gradini (tornio), la staffa a L (blocchi), un cilindro forato steso lungo x e dato come .stl,
//      un disco forato: i tondi non diventano scalette di box;
//   E. Borges (biblioteca.js): celle a caso non hanno un indirizzo più corto di loro; la decodifica non comprime;
//   F. lo stesso bersaglio dà lo stesso indirizzo.
import assert from 'node:assert/strict';
import * as A from '../src/forme/alfabeto.js';
import { grigliaDa, riempiDaCampo, leggiSTL, scriviSTL, riempiDaTriangoli, riquadroTriangoli, triangoliDaCelle } from '../src/forme/griglia.js';
import { decodificaIndirizzo, decodificaSTL, decodificaGriglia, bitInsieme } from '../src/forme/decodifica3d.js';
import { sorgente } from '../src/camera/eventi.js';

let ok = 0; const T0 = performance.now();
const prova = (nome, f) => { const t = performance.now(); f(); ok++; console.log(`  ✓ ${nome} (${((performance.now() - t) / 1000).toFixed(1)} s)`); };

const FLANGIA = `flangia = box(4, 2, 0.4)
  | cut(cyl(0.5, 1))
  | cut(cyl(0.25, 1), at=[(-1.4, -0.5, 0), (-1.4, 0.5, 0), (1.4, -0.5, 0), (1.4, 0.5, 0)])`;
const ALBERO = 'albero = revolve([(0.6, 0), (0.6, 1), (0.4, 1), (0.4, 2.5), (0.25, 2.5), (0.25, 3.2)])';
const STAFFA = 'staffa = box(3, 1, 0.3, at=(0, 0, 0.15)) | add(box(0.3, 1, 2, at=(-1.35, 0, 1)))';

// lo stesso campo su una griglia: le celle piene coincidono
function stessoCampo(a, b, n = 32) {
  const G = grigliaDa([-3, -3, -3], [3, 3, 3], n);
  const x = riempiDaCampo(G, A.compila(a)), y = riempiDaCampo(G, A.compila(b));
  let d = 0, p = 0; for (let i = 0; i < G.N; i++) { d += x[i] !== y[i]; p += x[i]; }
  return { diversi: d, pieni: p };
}

// un profilo girato e fatto a triangoli, chiuso (per la prova dello .stl)
function tornioATriangoli(profilo, segs) {
  const T = [], anello = (r, z) => Array.from({ length: segs }, (_, i) => [r * Math.cos(2 * Math.PI * i / segs), r * Math.sin(2 * Math.PI * i / segs), z]);
  const P = profilo.map(([r, z]) => anello(r, z));
  for (let k = 0; k + 1 < P.length; k++) for (let i = 0; i < segs; i++) {
    const j = (i + 1) % segs, a = P[k][i], b = P[k][j], c = P[k + 1][j], d = P[k + 1][i];
    T.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  const tappo = (ring, z, su) => { for (let i = 0; i < segs; i++) { const j = (i + 1) % segs; T.push(0, 0, z, ...(su ? ring[i] : ring[j]), ...(su ? ring[j] : ring[i])); } };
  tappo(P[0], profilo[0][1], false); tappo(P[P.length - 1], profilo[profilo.length - 1][1], true);
  return Float64Array.from(T);
}

console.log('A. la forma scritta');
prova('scrivi → leggi: lo stesso campo', () => {
  const forme = [
    A.leggi(FLANGIA), A.leggi(ALBERO), A.leggi(STAFFA),
    A.sposta(A.ruota(A.togli(A.tornio([[0.8, -1], [0.8, 1]]), A.posa(A.cyl(0.3, 3, 'x'), [0, 0, 0.2])), [0, 90, 0]), [0.1, -0.2, 0.3]),
    A.togli(A.posa(A.sfera(1.2), [0, 0, 0]), A.sposta(A.tornio([[0.5, -2], [0.2, 2]]), [0.3, 0, 0])),
  ];
  for (const f of forme) {
    const t = A.scrivi(f, { q: 1e-3 }), g = A.leggi(t), { diversi, pieni } = stessoCampo(f, g);
    assert.ok(pieni > 0, 'la forma non è vuota');
    assert.equal(diversi, 0, `il testo non rifà la forma:\n${t}`);
    assert.equal(A.scrivi(g, { q: 1e-3 }), t, 'la forma scritta è unica');
  }
});
prova('ciò che non è dell\'alfabeto è rifiutato', () => {
  assert.throws(() => A.leggi('a = torus(1, 0.2)'), /alfabeto/);
  assert.throws(() => A.leggi('a = box(1, 1, 1) | bevel(vertical, 0.1)'), /alfabeto/);
  assert.throws(() => A.leggi('_a = box(1, 1, 1)'), /nessuna forma/);
  assert.throws(() => A.leggi('a = cut(box(1, 1, 1))'), /catena/);
});

console.log('B. il peso');
prova('γ di Elias e bit dei numeri', () => {
  assert.deepEqual([1, 2, 3, 4, 7, 8].map(A.gamma), [1, 3, 3, 5, 5, 7]);
  assert.equal(A.bitNumero(0, 0.1), 1);
  assert.ok(A.bitNumero(10, 0.1) > A.bitNumero(1, 0.1));
  const f = A.leggi(FLANGIA);
  assert.ok(A.peso(f, 0.001) > A.peso(f, 0.01), 'la grana fine costa di più');
  assert.ok(A.peso(A.unisci(f, A.sfera(1)), 0.01) > A.peso(f, 0.01), 'un nodo in più costa');
  // i bit per indicare k celle tra N: simmetrici a parte il γ del conto, massimi a metà
  assert.ok(bitInsieme(500, 1000) > bitInsieme(100, 1000));
  assert.ok(Math.abs(bitInsieme(0, 1000) - 1) < 1e-9);
});

console.log('C. la griglia da una mesh');
prova('STL binario e testuale, la parità dei raggi', () => {
  const r = 0.75, hgt = 2, segs = 96, tri = tornioATriangoli([[r, -1], [r, 1]], segs);
  const bin = leggiSTL(scriviSTL(tri));
  assert.equal(bin.length, tri.length);
  const testo = 'solid p\n' + Array.from({ length: tri.length / 9 }, (_, t) => `facet normal 0 0 0\nouter loop\n${[0, 1, 2].map((v) => `vertex ${tri[9 * t + 3 * v]} ${tri[9 * t + 3 * v + 1]} ${tri[9 * t + 3 * v + 2]}`).join('\n')}\nendloop\nendfacet`).join('\n') + '\nendsolid p\n';
  const asc = leggiSTL(new TextEncoder().encode(testo));
  assert.equal(asc.length, tri.length);
  const { min, max } = riquadroTriangoli(bin), G = grigliaDa(min, max, 48), occ = riempiDaTriangoli(G, bin);
  let pieni = 0; for (const x of occ) pieni += x;
  const vol = pieni * G.h ** 3, vero = 0.5 * segs * r * r * Math.sin(2 * Math.PI / segs) * hgt;
  // l'errore di una griglia sta nelle celle tagliate dal bordo: al più metà dell'area per una cella
  const area = 2 * Math.PI * r * hgt + 2 * Math.PI * r * r;
  assert.ok(Math.abs(vol - vero) < 0.5 * area * G.h, `volume ${vol} contro ${vero}`);
  // una mesh fatta di cubi si rilegge cella per cella sulla stessa griglia
  const G2 = grigliaDa([-1, -1, -1], [1, 1, 1], 16), o2 = riempiDaCampo(G2, A.compila(A.leggi(FLANGIA)));
  const o3 = riempiDaTriangoli(G2, triangoliDaCelle(G2, o2));
  assert.deepEqual(o3, o2);
});

console.log('D. la decodifica: una forma per famiglia');
const casi = [];
prova('flangia forata → piastra con i fori in due liste', () => {
  const r = decodificaIndirizzo(FLANGIA); casi.push(['flangia', r]);
  assert.equal(r.famiglia, 'piastra'); assert.equal(r.asse, 'z');
  assert.ok(r.iou >= 0.98, `iou ${r.iou}`);
  const lista = (r.testo.match(/at=\[([^\]]*)\]/) || [, ''])[1];
  const tagli = (r.testo.match(/cut\(cyl/g) || []).length, fori = (lista.match(/\(/g) || []).length;
  assert.equal(tagli, 2, r.testo); assert.equal(fori, 4, r.testo);
  assert.ok(r.bit.rapporto < 0.1, `rapporto ${r.bit.rapporto}`);
});
prova('albero a gradini → tornio', () => {
  const r = decodificaIndirizzo(ALBERO); casi.push(['albero', r]);
  assert.equal(r.famiglia, 'tornio'); assert.ok(r.iou >= 0.98, `iou ${r.iou}`);
  assert.ok(r.albero.t === 'revolve' && r.albero.p.length <= 8, r.testo);
  assert.ok(r.bit.rapporto < 0.1, `rapporto ${r.bit.rapporto}`);
});
prova('staffa a L → due blocchi', () => {
  const r = decodificaIndirizzo(STAFFA); casi.push(['staffa', r]);
  assert.equal(r.famiglia, 'blocchi'); assert.ok(r.iou >= 0.99, `iou ${r.iou}`);
  assert.equal((r.testo.match(/box\(/g) || []).length, 2, r.testo);
  assert.ok(r.bit.rapporto < 0.1, `rapporto ${r.bit.rapporto}`);
});
prova('cilindro forato lungo x, da .stl → l\'asse x', () => {
  // un tubo (profilo esterno e interno) steso lungo x: la mesh si gira scambiando le coordinate
  const fuori = tornioATriangoli([[0.6, -1.5], [0.6, 1.5]], 64), dentro = tornioATriangoli([[0.25, -1.5], [0.25, 1.5]], 64);
  const giraX = (T) => { const U = new Float64Array(T.length); for (let i = 0; i < T.length; i += 3) { U[i] = T[i + 2]; U[i + 1] = T[i]; U[i + 2] = T[i + 1]; } return U; };
  // il foro con le facce al contrario: la parità lo svuota
  const inverti = (T) => { const U = T.slice(); for (let t = 0; t < U.length; t += 9) for (let c = 0; c < 3; c++) { const x = U[t + 3 + c]; U[t + 3 + c] = U[t + 6 + c]; U[t + 6 + c] = x; } return U; };
  const tri = new Float64Array([...giraX(fuori), ...inverti(giraX(dentro))]);
  const r = decodificaSTL(leggiSTL(scriviSTL(tri))); casi.push(['tubo .stl', r]);
  assert.equal(r.asse, 'x'); assert.ok(r.iou >= 0.95, `iou ${r.iou}`);
  assert.notEqual(r.famiglia, 'blocchi', `un tondo letto come scaletta di box:\n${r.testo}`);
  assert.ok(/cut\(/.test(r.testo), `il foro manca:\n${r.testo}`);
  assert.ok(r.bit.rapporto < 0.15, `rapporto ${r.bit.rapporto}`);
});

prova('i cerchi: un disco forato torna cyl con i fori in una lista, non una scaletta di box', () => {
  // giudicato alla grana della lettura, una scaletta di box rifà esatto un cerchio letto a celle (FORME.md, «i cerchi»)
  const r = decodificaIndirizzo('disco = cyl(1, 0.3) | cut(cyl(0.15, 1), at=[(0.6, 0, 0), (-0.6, 0, 0), (0, 0.6, 0), (0, -0.6, 0)])'); casi.push(['disco forato', r]);
  assert.ok(/^forma = cyl\(/.test(r.testo), r.testo);
  assert.equal((r.testo.match(/cut\(cyl/g) || []).length, 1, r.testo);
  assert.ok(r.iou >= 0.99, `iou ${r.iou}`);
});

console.log('E. Borges: il caso non si comprime');
prova('celle a caso: l\'indirizzo non è più corto della forma', () => {
  const G = grigliaDa([-1, -1, -1], [1, 1, 1], 20), c = sorgente('prova/forme').serie('celle'), occ = new Uint8Array(G.N);
  // dentro il cubo, piena con probabilità ½; fuori vuota
  for (let i = 0; i < G.N; i++) occ[i] = Math.max(Math.abs(G.X[i]), Math.abs(G.Y[i]), Math.abs(G.Z[i])) < 0.9 && c(i) < 0.5 ? 1 : 0;
  const r = decodificaGriglia(G, occ, { regolati: 1 });
  assert.ok(r.bit.rapporto > 0.98, `rapporto ${r.bit.rapporto}: il caso si è compresso?`);
  casi.push(['caso', r]);
});

console.log('F. lo stesso bersaglio, lo stesso indirizzo');
prova('determinismo', () => {
  assert.equal(decodificaIndirizzo(STAFFA).testo, casi.find(([n]) => n === 'staffa')[1].testo);
});

console.log('\n  forma         famiglia/asse   IoU    bit (indirizzo+scarto)   nuda    rapporto');
for (const [n, r] of casi) console.log(`  ${n.padEnd(13)} ${`${r.famiglia}/${r.asse}`.padEnd(14)} ${r.iou.toFixed(3)}  ${String(Math.round(r.bit.totale)).padStart(6)} (${Math.round(r.bit.indirizzo)}+${Math.round(r.bit.residuo)})`.padEnd(64) + `${String(Math.round(r.bit.nudo)).padStart(7)}   ${r.bit.rapporto.toFixed(3)}`);
console.log(`\n${ok} prove passate in ${((performance.now() - T0) / 1000).toFixed(1)} s`);
````

---

## `test/test_forme_moscerino.mjs`

````js
// test_forme_moscerino.mjs — il moscerino che dice, da una parola, l'indirizzo di una forma (src/forme/moscerino.js,
// src/forme/sagoma.js, FORME.md):
//   A. il giudice: i pezzi combinati (tetto, tolti, doppi) a cubetti e di fronte sono il solido dell'indirizzo scritto,
//      cella per cella, e il testo si rilegge uguale; la forma giusta costa meno del vuoto e del rovescio;
//   B. l'odore: parole vicine nel lessico accendono cellule di Kenyon in comune più di parole lontane; il codice è rado;
//   C. impara: dieci parole, poche generazioni di scosse; i bit medi calano;
//   D. il collasso: guardando il disegno ogni parola non peggiora, e la media migliora; il pensiero (i rami tenuti)
//      riletto rifà la stessa forma, testo per testo;
//   E. lo stesso nome, lo stesso moscerino; un altro ramo della sorgente, un altro moscerino;
//   F. l'occhio (occhio.js): un disco disegnato si immagina come una palla; i pezzi a cubetti sono il solido
//      dell'indirizzo; in 3D, per un disco, la sfera batte la lastra che di fronte è uguale; il moscerino impara anche
//      con il giudice in 3D;
//   G. la lettura (lettura.js) e l'insegnamento: la casa si legge come un blocco con un tetto sopra, il castello con
//      pezzi a specchio, l'albero (una cosa nata) con una palla; scritta nelle sinapsi, l'istinto la ripete.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sagomaPezzi, sagomaAlbero, alberoDaPezzi, quantizzaPezzi, voto, bersaglio, testoPezzi } from '../src/forme/sagoma.js';
import * as M from '../src/forme/moscerino.js';
import { voxelPezzi, voto3d } from '../src/forme/sagoma.js';
import { spessore, voxel, nuvola } from '../src/forme/occhio.js';
import * as A from '../src/forme/alfabeto.js';
import { leggiDisegno } from '../src/forme/lettura.js';

let ok = 0; const T0 = performance.now();
const prova = (nome, f) => { const t = performance.now(); f(); ok++; console.log(`  ✓ ${nome} (${((performance.now() - t) / 1000).toFixed(1)} s)`); };
const dati = JSON.parse(readFileSync(new URL('../src/forme/dati/parole.json', import.meta.url), 'utf8'));
const DIECI = ['tazza', 'faro', 'fungo', 'candela', 'albero', 'casa', 'sedia', 'tavolo', 'castello', 'chiesa'];

console.log('A. il giudice');
const COMPOSTA = quantizzaPezzi([
  { tipo: 'blocco', cx: 0, cz: -0.4, w: 1.2, d: 0.9, h: 0.9 }, { tipo: 'tetto', cx: 0, cz: 0.35, w: 1.4, d: 1.0, h: 0.6 },
  { tipo: 'blocco', cx: 0.2, cz: -0.6, w: 0.25, d: 2, h: 0.5, tolto: true }, { tipo: 'palla', cx: -0.1, cz: -0.1, w: 0.4, tolto: true },
  { tipo: 'colonna', cx: 0.6, cz: 0.5, w: 0.15, h: 0.5, doppio: true }, { tipo: 'cono', cx: -0.7, cz: -0.7, w: 0.3, h: 0.3, k: 0.3 },
  { tipo: 'palla', cx: 0.75, cz: -0.75, w: 0.3 },
], 0.01);
prova('i pezzi combinati, a cubetti e di fronte, sono il solido scritto', () => {
  const n = 32, q = 0.01, al = alberoDaPezzi(COMPOSTA, q), f = A.compila(al), X = voxelPezzi(COMPOSTA, n, undefined, q);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
    assert.equal(X[(j * n + i) * n + k] >= 0.5, f(-1 + (i + 0.5) * 2 / n, -1 + (k + 0.5) * 2 / n, 1 - (j + 0.5) * 2 / n) <= 0, `cubetto ${i} ${j} ${k}`);
  }
  // di fronte: la proiezione dei cubetti, e il solido campionato alle stesse profondità
  const S = sagomaPezzi(COMPOSTA, n, undefined, q), V = sagomaAlbero(al, n, n);
  for (let c = 0; c < n * n; c++) {
    let p = 0; for (let k = 0; k < n; k++) p = Math.max(p, X[c * n + k]);
    assert.ok(Math.abs(S[c] - p) < 1e-6, `cella ${c}`);
    assert.equal(S[c] >= 0.5, V[c] > 0, `cella ${c}`);
  }
  // il testo scritto si rilegge nello stesso solido
  const g = A.compila(A.leggi(testoPezzi(COMPOSTA, n, 'casa')));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let k = 0; k < n; k += 3) {
    const x = -1 + (i + 0.5) * 2 / n, y = -1 + (k + 0.5) * 2 / n, z = 1 - (j + 0.5) * 2 / n;
    assert.equal(f(x, y, z) <= 0, g(x, y, z) <= 0);
  }
});
prova('la lettura della casa costa meno del vuoto e del rovescio', () => {
  const T = bersaglio(dati.parole.casa), r = leggiDisegno(T, 32);
  const vuoto = voto([], T, 32).bit, rovescio = voto([{ tipo: 'blocco', cx: -0.75, cz: 0, w: 0.5, h: 2 }, { tipo: 'blocco', cx: 0.75, cz: 0, w: 0.5, h: 2 }], T, 32).bit;
  assert.ok(r.bit < vuoto && r.bit < rovescio, `${r.bit} ${vuoto} ${rovescio}`);
});

console.log('B. l\'odore');
const m = M.nasci('prova');
const tutte = M.prepara(m, dati, [...DIECI, 'lampione']);
const insieme = tutte.slice(0, DIECI.length), lampione = tutte[DIECI.length];
prova('rado, e vicino a chi somiglia', () => {
  for (const w of tutte) assert.ok(w.accese.length > 0 && w.accese.length <= M.ANATOMIA.kenyon * M.ANATOMIA.accese);
  const comuni = (a, b) => { const S = new Set(a.accese); return [...b.accese].filter((k) => S.has(k)).length; };
  const faro = insieme[DIECI.indexOf('faro')], tazza = insieme[DIECI.indexOf('tazza')];
  assert.ok(comuni(lampione, faro) > comuni(lampione, tazza), `lampione~faro ${comuni(lampione, faro)}, lampione~tazza ${comuni(lampione, tazza)}`);
});

console.log('C. impara');
const prima = M.bitMedi(m, insieme);
prova('40 generazioni: i bit medi calano di almeno un quarto', () => {
  for (let g = 0; g < 40; g++) M.generazione(m, insieme);
  const dopo = M.bitMedi(m, insieme);
  console.log(`      bit medi: ${prima.toFixed(0)} → ${dopo.toFixed(0)}`);
  assert.ok(dopo < 0.75 * prima, `${prima} → ${dopo}`);
});

console.log('D. il collasso');
prova('guardando non si peggiora; il pensiero rifà la forma', () => {
  let a = 0, b = 0;
  for (const w of insieme) {
    const c = M.collassa(m, w, { prove: 150 });
    assert.ok(c.bit <= c.istinto.bit, w.parola);
    a += c.istinto.bit; b += c.bit;
    const r = M.ripensa(m, w, c.pensiero, { prove: 150 });
    assert.equal(r.testo, c.testo, w.parola);
    assert.equal(r.bit, c.bit, w.parola);
  }
  console.log(`      istinto ${(a / insieme.length).toFixed(0)} bit → guardando ${(b / insieme.length).toFixed(0)} bit`);
  assert.ok(b < a);
});

console.log('E. il nome e i rami');
prova('stesso nome, stesso cervello; un altro ramo, un altro', () => {
  const x = M.nasci('prova'), y = M.nasci('prova'), z = M.nasci('prova', { 'forme/prova/pesi di nascita': 1 });
  assert.deepEqual(x.W, y.W);
  assert.deepEqual(x.da, z.da);
  assert.notDeepEqual(x.W, z.W);
});

console.log('F. l\'occhio');
// un disco di raggio 10 celle al centro di un quadro di 32
const n = 32, disco = new Uint8Array(n * n);
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) disco[j * n + i] = Math.hypot(i + 0.5 - 16, j + 0.5 - 16) < 10 ? 1 : 0;
prova('un disco si immagina come una palla', () => {
  const S = spessore(disco, n), passo = 2 / n;
  // lo spessore è quello della palla di raggio 10 con il centro nel centro del disco: √(r² − ρ²), ρ la distanza della
  // cella dal centro; entro la diagonale di una cella (√2: a celle il bordo del disco non si sa meglio di così)
  for (const [i, j] of [[16, 16], [21, 16], [16, 24], [9, 9]]) {
    const rho = Math.hypot(i + 0.5 - 16, j + 0.5 - 16), atteso = Math.sqrt(100 - rho * rho);
    assert.ok(Math.abs(S[j * n + i] / passo - atteso) < Math.SQRT2, `(${i}, ${j}): ${S[j * n + i] / passo} invece di ${atteso}`);
  }
  assert.equal(S[0], 0);
  assert.ok(nuvola(S, n).length > 0);
});
prova('i pezzi a cubetti sono il solido dell\'indirizzo', () => {
  const P = quantizzaPezzi([
    { tipo: 'blocco', cx: -0.4, cz: 0.3, w: 0.5, d: 0.3, h: 0.8, k: 1 }, { tipo: 'colonna', cx: 0.5, cz: -0.5, w: 0.3, h: 0.6, k: 1 },
    { tipo: 'palla', cx: 0, cz: -0.2, w: 0.6, h: 1, k: 1 }, { tipo: 'cono', cx: 0.3, cz: 0.5, w: 0.8, h: 0.6, k: 0.2 },
  ], 0.01);
  const m = 32, X = voxelPezzi(P, m, undefined, 0.01), f = A.compila(alberoDaPezzi(P, 0.01));
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) for (let k = 0; k < m; k++) {
    assert.equal(X[(j * m + i) * m + k] >= 0.5, f(-1 + (i + 0.5) * 2 / m, -1 + (k + 0.5) * 2 / m, 1 - (j + 0.5) * 2 / m) <= 0);
  }
});
prova('in 3D la palla batte la lastra; di fronte sono uguali', () => {
  const V = voxel(spessore(disco, n), n, 16);
  const palla = [{ tipo: 'palla', cx: 0, cz: 0, w: 1.25, h: 1.25, k: 1 }], lastra = [{ tipo: 'colonna', cx: 0, cz: 0, w: 1.25, h: 1.25, k: 1 }];
  assert.ok(voto3d(palla, V, 16, n).bit < voto3d(lastra, V, 16, n).bit);
  // di fronte la lastra e il blocco grosso fanno la stessa sagoma: cambia solo il prezzo della profondità (la lastra
  // è spessa più di una cella: più sottile, a cubetti sarebbe coperta solo in parte)
  const piatta = [{ tipo: 'blocco', cx: 0, cz: 0, w: 1.1, d: 0.25, h: 1.1, k: 1 }], grossa = [{ tipo: 'blocco', cx: 0, cz: 0, w: 1.1, d: 1.1, h: 1.1, k: 1 }];
  assert.equal(voto(piatta, disco, n).residuo, voto(grossa, disco, n).residuo);
  assert.equal(voto(piatta, disco, n).indirizzo, voto(grossa, disco, n).indirizzo + A.bitNumero(0.25, 0.01));
});
prova('con il giudice in 3D il moscerino impara', () => {
  const s = M.nasci('prova solido', null, { giudice: 'solido' }), ins = M.prepara(s, dati, ['tazza', 'faro', 'casa', 'sedia']);
  const a = M.bitMedi(s, ins);
  for (let g = 0; g < 30; g++) M.generazione(s, ins);
  const b = M.bitMedi(s, ins);
  console.log(`      bit medi in 3D: ${a.toFixed(0)} → ${b.toFixed(0)}`);
  assert.ok(b < 0.75 * a, `${a} → ${b}`);
});

console.log('G. la lettura e l\'insegnamento');
prova('casa, castello, albero letti in pezzi; l\'istinto li ripete', () => {
  const s = M.nasci('prova lettura', null, { giudice: 'solido' }), ins = M.prepara(s, dati, ['casa', 'castello', 'albero', 'candela']);
  const L = ins.map((w) => M.leggi(s, w));
  const [casa, castello, albero] = L.map((l) => l.pezzi);
  const corpo = casa.find((p) => p.tipo === 'blocco' && !p.tolto), tetto = casa.find((p) => (p.tipo === 'tetto' || p.tipo === 'cono') && !p.tolto);
  assert.ok(corpo && tetto && tetto.cz > corpo.cz, M.di(s, ins[0]).lingua);
  assert.ok(castello.some((p) => p.doppio), 'il castello senza pezzi a specchio');
  assert.ok(albero.some((p) => p.tipo === 'palla'), 'l\'albero senza chioma tonda');
  assert.deepEqual(M.leggi(s, ins[0]).pezzi, casa); // la stessa lettura
  M.insegna(s, ins, L, { giri: 200 });
  const letti = L.reduce((a, l) => a + l.bit, 0) / L.length, istinto = M.bitMedi(s, ins);
  console.log(`      lettura ${letti.toFixed(0)} bit, istinto dopo l'insegnamento ${istinto.toFixed(0)} bit`);
  assert.ok(istinto < 1.05 * letti, `${letti} → ${istinto}`);
});

console.log(`\n${ok} prove passate in ${((performance.now() - T0) / 1000).toFixed(1)} s`);
````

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

## `src/camera/eventi.js`

````js
// eventi.js — una sola sorgente per tutto ciò che «va in un modo o in un altro».
//
// In questo universo niente è tirato a caso da un numero messo lì: ogni esito incerto è un EVENTO con un
// indirizzo (dove e quando accade, e che cosa: «cosmo 1/galassia 3/stella 53/pianeta 0/impatto 12/dove»).
// Lo stesso indirizzo dà sempre lo stesso esito: l'universo è già tutto lì, lo si calcola solo dove si guarda.
// Un universo parallelo è lo stesso universo con alcuni eventi andati diversamente: rami = { indirizzo: n }
// sceglie l'esito n-esimo di quell'evento (molti mondi). Tutto il resto resta identico; cambia ciò che ne discende.
// È la stessa regola degli eventi delle particelle (mondo.js, casoEvento), che leggono da qui.
//
// LA FONTE È UNA SOLA: Threefry-4x32 a 20 giri (Salmon, Moraes, Dror e Shaw 2011, «Parallel random numbers: as easy
// as 1, 2, 3»; libreria Random123), un generatore A CONTATORE: una funzione pura (contatore a 128 bit, chiave a 128
// bit) → 128 bit, senza stato, e per ogni chiave una biiezione sui contatori. Non c'è una sequenza da cui «tirare»:
// l'ordine in cui si calcola non conta, e si può chiedere l'estrazione numero k senza passare per le prime.
// Perché questa variante: è in aritmetica a 32 bit (quella esatta di JavaScript), è della famiglia che l'articolo
// verifica con TestU01 (4x32 a 12 giri passa SmallCrush, Crush e BigCrush; qui i giri sono 20, otto di margine), e la
// chiave a 128 bit rende trascurabile la coincidenza tra due indirizzi (sotto).
//   · LA CHIAVE è l'indirizzo. Un indirizzo è un cammino di nomi separati da «/»; la chiave di un nome si ricava da
//     quella di chi lo contiene: chiave(«a/b») = Threefry(nome «b» ; chiave(«a»)) (la costruzione ad albero di
//     Goldreich, Goldwasser e Micali). Il nome entra come contatore, a blocchi di 16 byte: 15 di testo (i caratteri in
//     UTF-8, unità per unità) e nel byte più alto 0xF0 + quanti byte di testo porta il blocco. Un blocco pieno (15)
//     dice «il nome continua»; l'ultimo ne ha da 0 a 14. Così nomi diversi danno successioni di blocchi diverse, e
//     due indirizzi diversi hanno la stessa chiave solo per una coincidenza a 128 bit: tra N indirizzi la
//     probabilità che ce ne sia una è circa N²/2¹²⁹ (1,5·10⁻¹⁵ a mille miliardi di indirizzi; con le chiavi a 64 bit
//     della fonte di prima era già il 2,7% a un miliardo). Due figli dello stesso nodo che differiscono solo
//     nell'ultimo blocco non coincidono MAI (con la stessa chiave Threefry è una biiezione). La radice di tutto è la
//     chiave (0, 0, 0, 0).
//   · IL CONTATORE è (k, ramo, 0, 0): k è il numero dell'estrazione DENTRO l'evento (un evento può aver bisogno di più
//     numeri: i due di una campana, il rumore di una griglia cella per cella), ramo è il mondo scelto per
//     quell'evento. Un ramo cambia quindi i numeri di quell'evento e di nessun altro: le chiavi di ciò che gli sta
//     accanto, e anche di ciò che gli sta sotto, restano quelle. Il byte più alto di un contatore d'esito è 0, quello
//     di un blocco di nome è almeno 0xF0: con la stessa chiave sono contatori diversi, quindi nessun esito di un
//     luogo è mai uguale alla chiave di una sua parte.
//   · L'ESITO: dei 128 bit usciti, c() usa i primi 53 (un numero tra 0 e 1 con tutta la precisione di un double),
//     numero() i primi 32. Dai bit all'esito si passa solo con operazioni esatte (somme, prodotti, divisioni,
//     radici): anche la campana, che ha il suo logaritmo e il suo coseno scritti qui sotto. Così lo stesso
//     indirizzo dà gli stessi bit su qualunque motore.
// Parametri liberi: nessuno (le costanti di rotazione e 0x1BD11BDA sono quelle di Threefry; il numero di giri, 20,
// è quello consigliato). Riscontro: i vettori noti di Random123 a 13, 20 e 72 giri (test/test_eventi.mjs). La qualità del
// flusso VERO, con la derivazione delle chiavi (un indirizzo nuovo per ogni numero: «prova/evento i», i fratelli; padre e
// figlio alternati, «p/i» e «p/i/figlio»; cammini di cinque nomi dalla radice), provata con TestU01 1.2.3 (novembre 2026):
// SmallCrush e Crush passati, 3,4·10¹⁰ indirizzi per Crush.

// ---------- Threefry
// le versioni «da leggere», con i giri a scelta: servono alle prove (i vettori noti di Random123). La 2x32 è la fonte
// di prima: resta per confronto, nessun esito la usa più.
const ROT2 = [13, 15, 26, 6, 17, 29, 16, 24];
export function threefry2x32(c0, c1, k0, k1, giri = 20) {
  const ks = [k0 | 0, k1 | 0, (0x1BD11BDA ^ k0 ^ k1) | 0];
  let x0 = (c0 + ks[0]) | 0, x1 = (c1 + ks[1]) | 0;
  for (let r = 0; r < giri; r++) {
    const s = ROT2[r & 7];
    x0 = (x0 + x1) | 0; x1 = ((x1 << s) | (x1 >>> (32 - s))) ^ x0;
    if ((r & 3) === 3) { const j = (r + 1) >> 2; x0 = (x0 + ks[j % 3]) | 0; x1 = (x1 + ks[(j + 1) % 3] + j) | 0; }
  }
  return [x0 >>> 0, x1 >>> 0];
}
// Threefry-4x32: quattro parole; nei giri pari si mescolano (0,1) e (2,3), in quelli dispari (0,3) e (2,1); ogni
// quattro giri si aggiunge la chiave, girata di una parola (cinque parole: le quattro e la loro parità)
const ROT4 = [[10, 26], [11, 21], [13, 27], [23, 5], [6, 20], [17, 11], [25, 10], [18, 20]];
export function threefry4x32(c, k, giri = 20) {
  const ks = [k[0] | 0, k[1] | 0, k[2] | 0, k[3] | 0, (0x1BD11BDA ^ k[0] ^ k[1] ^ k[2] ^ k[3]) | 0];
  const x = [0, 1, 2, 3].map((i) => (c[i] + ks[i]) | 0), giro = (i, j, s) => { x[i] = (x[i] + x[j]) | 0; x[j] = ((x[j] << s) | (x[j] >>> (32 - s))) ^ x[i]; };
  for (let r = 0; r < giri; r++) {
    const [s0, s1] = ROT4[r & 7];
    if (r & 1) { giro(0, 3, s0); giro(2, 1, s1); } else { giro(0, 1, s0); giro(2, 3, s1); }
    if ((r & 3) === 3) { const j = (r + 1) >> 2; for (let i = 0; i < 4; i++) x[i] = (x[i] + ks[(j + i) % 5] + (i === 3 ? j : 0)) | 0; }
  }
  return x.map((v) => v >>> 0);
}
// la versione di lavoro: i 20 giri della 4x32 scritti per esteso (niente tabelle né vettori: sta nei cicli caldi).
// Lascia l'esito in X0, X1, X2, X3 (interi a 32 bit con segno)
let X0 = 0, X1 = 0, X2 = 0, X3 = 0;
function tf(a, b, c, d, k0, k1, k2, k3) {
  const k4 = 0x1BD11BDA ^ k0 ^ k1 ^ k2 ^ k3;
  a = (a + k0) | 0; b = (b + k1) | 0; c = (c + k2) | 0; d = (d + k3) | 0;
  a = (a + b) | 0; b = ((b << 10) | (b >>> 22)) ^ a; c = (c + d) | 0; d = ((d << 26) | (d >>> 6)) ^ c; a = (a + d) | 0; d = ((d << 11) | (d >>> 21)) ^ a; c = (c + b) | 0; b = ((b << 21) | (b >>> 11)) ^ c;
  a = (a + b) | 0; b = ((b << 13) | (b >>> 19)) ^ a; c = (c + d) | 0; d = ((d << 27) | (d >>> 5)) ^ c; a = (a + d) | 0; d = ((d << 23) | (d >>> 9)) ^ a; c = (c + b) | 0; b = ((b << 5) | (b >>> 27)) ^ c;
  a = (a + k1) | 0; b = (b + k2) | 0; c = (c + k3) | 0; d = (d + k4 + 1) | 0;
  a = (a + b) | 0; b = ((b << 6) | (b >>> 26)) ^ a; c = (c + d) | 0; d = ((d << 20) | (d >>> 12)) ^ c; a = (a + d) | 0; d = ((d << 17) | (d >>> 15)) ^ a; c = (c + b) | 0; b = ((b << 11) | (b >>> 21)) ^ c;
  a = (a + b) | 0; b = ((b << 25) | (b >>> 7)) ^ a; c = (c + d) | 0; d = ((d << 10) | (d >>> 22)) ^ c; a = (a + d) | 0; d = ((d << 18) | (d >>> 14)) ^ a; c = (c + b) | 0; b = ((b << 20) | (b >>> 12)) ^ c;
  a = (a + k2) | 0; b = (b + k3) | 0; c = (c + k4) | 0; d = (d + k0 + 2) | 0;
  a = (a + b) | 0; b = ((b << 10) | (b >>> 22)) ^ a; c = (c + d) | 0; d = ((d << 26) | (d >>> 6)) ^ c; a = (a + d) | 0; d = ((d << 11) | (d >>> 21)) ^ a; c = (c + b) | 0; b = ((b << 21) | (b >>> 11)) ^ c;
  a = (a + b) | 0; b = ((b << 13) | (b >>> 19)) ^ a; c = (c + d) | 0; d = ((d << 27) | (d >>> 5)) ^ c; a = (a + d) | 0; d = ((d << 23) | (d >>> 9)) ^ a; c = (c + b) | 0; b = ((b << 5) | (b >>> 27)) ^ c;
  a = (a + k3) | 0; b = (b + k4) | 0; c = (c + k0) | 0; d = (d + k1 + 3) | 0;
  a = (a + b) | 0; b = ((b << 6) | (b >>> 26)) ^ a; c = (c + d) | 0; d = ((d << 20) | (d >>> 12)) ^ c; a = (a + d) | 0; d = ((d << 17) | (d >>> 15)) ^ a; c = (c + b) | 0; b = ((b << 11) | (b >>> 21)) ^ c;
  a = (a + b) | 0; b = ((b << 25) | (b >>> 7)) ^ a; c = (c + d) | 0; d = ((d << 10) | (d >>> 22)) ^ c; a = (a + d) | 0; d = ((d << 18) | (d >>> 14)) ^ a; c = (c + b) | 0; b = ((b << 20) | (b >>> 12)) ^ c;
  a = (a + k4) | 0; b = (b + k0) | 0; c = (c + k1) | 0; d = (d + k2 + 4) | 0;
  a = (a + b) | 0; b = ((b << 10) | (b >>> 22)) ^ a; c = (c + d) | 0; d = ((d << 26) | (d >>> 6)) ^ c; a = (a + d) | 0; d = ((d << 11) | (d >>> 21)) ^ a; c = (c + b) | 0; b = ((b << 21) | (b >>> 11)) ^ c;
  a = (a + b) | 0; b = ((b << 13) | (b >>> 19)) ^ a; c = (c + d) | 0; d = ((d << 27) | (d >>> 5)) ^ c; a = (a + d) | 0; d = ((d << 23) | (d >>> 9)) ^ a; c = (c + b) | 0; b = ((b << 5) | (b >>> 27)) ^ c;
  X0 = (a + k0) | 0; X1 = (b + k1) | 0; X2 = (c + k2) | 0; X3 = (d + k3 + 5) | 0;
}

// ---------- dall'indirizzo alla chiave
// prosegue una chiave (k0, k1, k2, k3) lungo il cammino «s» (nomi separati da «/»), dal carattere «da»; lascia la
// chiave nuova in X0, X1, X2, X3. Il blocco che si riempie è w (byte 0-3), v (4-7), u (8-11), t (12-14); n byte già messi
function scendi(k0, k1, k2, k3, s, da = 0) {
  let w = 0, v = 0, u = 0, t = 0, n = 0;
  for (let i = da, L = s.length; i <= L; i++) {
    const ch = i < L ? s.charCodeAt(i) : 47;
    if (ch === 47) { // finisce un nome: l'ultimo blocco, con nel byte più alto 0xF0 + i byte che porta (meno di 15)
      tf(w, v, u, t | ((0xF0 | n) << 24), k0, k1, k2, k3); k0 = X0; k1 = X1; k2 = X2; k3 = X3; w = 0; v = 0; u = 0; t = 0; n = 0;
      continue;
    }
    // i byte del carattere (UTF-8, unità per unità: uno per quasi tutti, due o tre per le lettere non semplici; anche le
    // due metà di un carattere fuori dal piano base, ognuna per sé), dal primo all'ultimo, in b
    let b = ch, quanti = 1;
    if (ch >= 0x80) {
      if (ch >= 0x800) { b = (0xE0 | (ch >> 12)) | ((0x80 | ((ch >> 6) & 63)) << 8) | ((0x80 | (ch & 63)) << 16); quanti = 3; }
      else { b = (0xC0 | (ch >> 6)) | ((0x80 | (ch & 63)) << 8); quanti = 2; }
    }
    for (; quanti > 0; quanti--, b >>>= 8) {
      const x = b & 255;
      if (n < 8) { if (n < 4) w |= x << (n << 3); else v |= x << ((n - 4) << 3); } else if (n < 12) u |= x << ((n - 8) << 3); else t |= x << ((n - 12) << 3);
      if (++n === 15) { tf(w, v, u, t | 0xFF000000, k0, k1, k2, k3); k0 = X0; k1 = X1; k2 = X2; k3 = X3; w = 0; v = 0; u = 0; t = 0; n = 0; } // un blocco pieno: il nome continua
    }
  }
  X0 = k0; X1 = k1; X2 = k2; X3 = k3;
}
// la chiave (128 bit, in quattro interi senza segno) di un indirizzo: per le prove e per chi vuole tenerla da parte
export function chiaveDi(indirizzo) { scendi(0, 0, 0, 0, String(indirizzo)); return [X0 >>> 0, X1 >>> 0, X2 >>> 0, X3 >>> 0]; }

// i 53 bit di un esito, come numero tra 0 (compreso) e 1 (escluso): tutta la prima parola e i 21 bit più alti della
// seconda (così numero(), che dà la prima parola, è lo stesso esito letto con meno cifre)
const DUE53 = 1 / 9007199254740992;
const frazione = () => ((X0 >>> 0) * 2097152 + (X1 >>> 11)) * DUE53;

// ---------- LA CAMPANA, CON SOLE OPERAZIONI ESATTE
// Lo standard del linguaggio non fissa al bit Math.log, Math.cos e le altre funzioni trascendenti: due motori, o due
// versioni dello stesso, possono dare un ultimo bit diverso, e in un sistema caotico un bit diventa un altro mondo.
// Somme, differenze, prodotti, divisioni e radici quadrate invece sono esatte ovunque (IEEE 754). Perciò ogni esito
// di questa fonte usa solo quelle: il logaritmo e il coseno della campana (Box-Muller) sono scritti qui, con
// polinomi a ordine fisso. Non sono «arrotondati giusti» all'ultimo bit (sbagliano di qualche 10⁻¹⁶), ma danno gli
// stessi bit su qualunque macchina. Parametri liberi: nessuno (gli ordini sono quelli a cui il resto è sotto 10⁻¹⁸).
const LN2 = 0.6931471805599453, RADICE2 = 1.4142135623730951, PI4 = 0.7853981633974483;
// logaritmo naturale di x > 0: x = m·2^e con m tra 1/√2 e √2 (raddoppi e dimezzamenti: esatti), poi
// ln m = 2·atanh(z) = 2z·(1 + z²/3 + z⁴/5 + … + z²²/23), z = (m − 1)/(m + 1), |z| < 0,172
export function logEsatto(x) {
  if (!(x > 0)) return x === 0 ? -Infinity : NaN; if (x === Infinity) return Infinity;
  let e = 0; while (x * RADICE2 < 1) { x *= 2; e--; } while (x >= RADICE2) { x /= 2; e++; }
  const z = (x - 1) / (x + 1), z2 = z * z; let s = 1 / 23; for (let k = 21; k >= 1; k -= 2) s = s * z2 + 1 / k;
  return 2 * z * s + e * LN2;
}
// 1/n! per n da 0 a 19 (prodotti e divisioni: gli stessi bit ovunque)
const SU_FATTORIALE = (() => { const v = [1]; for (let n = 1, f = 1; n < 20; n++) { f *= n; v.push(1 / f); } return v; })();
// il coseno di un giro: cosGiro(u) = cos(2π·u), u tra 0 e 1. Il giro si divide in otto spicchi (8u, la sua parte
// intera e il resto: esatti); in ognuno l'angolo ridotto x sta tra 0 e π/4, e seno e coseno sono le loro serie fino a x¹⁸
export function cosGiro(u) {
  const t = (u - Math.floor(u)) * 8, q = Math.floor(t), f = t - q, x = (q & 1 ? 1 - f : f) * PI4, x2 = x * x, F = SU_FATTORIALE;
  if (q === 0 || q === 3 || q === 4 || q === 7) { // ± cos x
    const c = ((((((((F[18] * x2 - F[16]) * x2 + F[14]) * x2 - F[12]) * x2 + F[10]) * x2 - F[8]) * x2 + F[6]) * x2 - F[4]) * x2 + F[2]) * -x2 + 1;
    return q === 0 || q === 7 ? c : -c;
  }
  const sn = x * ((((((((F[17] * x2 - F[15]) * x2 + F[13]) * x2 - F[11]) * x2 + F[9]) * x2 - F[7]) * x2 + F[5]) * x2 - F[3]) * x2 + 1); // ± sen x
  return q === 1 || q === 6 ? sn : -sn;
}
// la campana (media 0, scarto 1) da due numeri tra 0 e 1: Box-Muller
export const campana = (a, b) => Math.sqrt(-2 * logEsatto(a < 1e-12 ? 1e-12 : a)) * cosGiro(b);

// la scelta per cumulata: l'esito i con probabilità pesi[i]/Σ pesi (una somma e un confronto: esatta ovunque)
export function sceltaDiscreta(u, pesi) { let W = 0; for (const w of pesi) W += w; let s = 0; for (let i = 0; i < pesi.length; i++) { s += pesi[i]; if (u * W < s) return i; } return pesi.length - 1; }

// un numero intero (32 bit) da un indirizzo e da un ramo
// (chi chiede uno dopo l'altro molti eventi dello stesso luogo non ne rifà la chiave: si tiene quella dell'ultimo
// contenitore visto, cioè dell'indirizzo fino all'ultima «/»)
let contenitore = '', c0 = 0, c1 = 0, c2 = 0, c3 = 0;
export function numero(chiave, ramo = 0) {
  const s = String(chiave), j = s.lastIndexOf('/');
  if (j > 0) {
    const p = s.slice(0, j); if (p !== contenitore) { contenitore = p; scendi(0, 0, 0, 0, p); c0 = X0; c1 = X1; c2 = X2; c3 = X3; }
    scendi(c0, c1, c2, c3, s, j + 1);
  } else scendi(0, 0, 0, 0, s);
  tf(0, ramo | 0, 0, 0, X0, X1, X2, X3);
  return X0 >>> 0;
}

// LE ESTRAZIONI DI UN EVENTO, UNA DOPO L'ALTRA: per chi segue una storia passo per passo (una particella: quando
// decade, dove vanno le figlie, ogni deviazione nella materia) e chiede i numeri dello stesso evento in fila. È un
// contatore, non uno stato nascosto: l'estrazione k è sempre la stessa, da chiunque e quando che sia chiesta.
function inFila(k0, k1, k2, k3, ramo) { let k = 0; return () => { tf(k++, ramo, 0, 0, k0, k1, k2, k3); return frazione(); }; }
// (sotto: la chiave, già calcolata con chiaveDi, del luogo che contiene l'indirizzo: per non rifarla a ogni evento)
export function contatore(indirizzo, ramo = 0, sotto = null) { if (sotto) scendi(sotto[0] | 0, sotto[1] | 0, sotto[2] | 0, sotto[3] | 0, String(indirizzo)); else scendi(0, 0, 0, 0, String(indirizzo)); return inFila(X0, X1, X2, X3, ramo | 0); }

// la sorgente degli eventi di un luogo (radice: il suo indirizzo). c('nome') è l'esito dell'evento
// «radice/nome», un numero tra 0 e 1; c.sotto('parte') è la sorgente di una sua parte.
// La chiave della radice si calcola una volta sola: ogni evento prosegue da lì con il proprio nome.
export function sorgente(radice, rami = null) { scendi(0, 0, 0, 0, String(radice)); return fonte(String(radice), X0, X1, X2, X3, rami); }
// chi riceve «un seme» alla vecchia maniera (un numero) o già una sorgente: in ogni caso ne esce una sorgente
export const comeSorgente = (seme, nome) => (typeof seme === 'function' && seme.radice !== undefined ? seme : sorgente(`${nome} ${seme}`));
function fonte(radice, r0, r1, r2, r3, rami) {
  let haRami = false; if (rami) for (const k in rami) { haRami = true; break; } // (quasi sempre non ce ne sono: non si compone nemmeno la stringa)
  const ramoDi = (indirizzo) => (haRami ? (rami[`${radice}/${indirizzo}`] ?? 0) | 0 : 0);
  const c = (indirizzo) => { scendi(r0, r1, r2, r3, String(indirizzo)); tf(0, ramoDi(indirizzo), 0, 0, X0, X1, X2, X3); return frazione(); };
  c.radice = radice; c.rami = rami;
  c.sotto = (nome) => { scendi(r0, r1, r2, r3, String(nome)); return fonte(`${radice}/${nome}`, X0, X1, X2, X3, rami); };
  c.intero = (indirizzo, n) => Math.min(n - 1, Math.floor(c(indirizzo) * n));
  c.tra = (indirizzo, a, b) => a + (b - a) * c(indirizzo);
  // le estrazioni dello stesso evento: c.serie('nome')(k) è la k-esima (la numero 0 è c('nome')). Per i campi (il
  // rumore di una griglia: k è la cella) e per chi ha bisogno di più numeri per un esito solo. La chiave è calcolata
  // una volta; il ramo dell'evento le cambia tutte insieme
  c.serie = (indirizzo) => { scendi(r0, r1, r2, r3, String(indirizzo)); const k0 = X0, k1 = X1, k2 = X2, k3 = X3, ramo = ramoDi(indirizzo); return (k = 0) => { tf(k, ramo, 0, 0, k0, k1, k2, k3); return frazione(); }; };
  // le stesse, chieste in fila (vedi contatore)
  c.fila = (indirizzo) => { scendi(r0, r1, r2, r3, String(indirizzo)); return inFila(X0, X1, X2, X3, ramoDi(indirizzo)); };
  // un esito con distribuzione a campana (media 0, scarto 1): le prime due estrazioni dell'evento
  c.normale = (indirizzo) => { scendi(r0, r1, r2, r3, String(indirizzo)); const k0 = X0, k1 = X1, k2 = X2, k3 = X3, ramo = ramoDi(indirizzo); tf(0, ramo, 0, 0, k0, k1, k2, k3); const a = frazione(); tf(1, ramo, 0, 0, k0, k1, k2, k3); return campana(a, frazione()); };
  // le leggi discrete che i consumatori applicavano da sé al tiro (c(x) < p; una scelta per cumulata): dichiarate qui,
  // il registro sa quale legge ha consumato il tiro e la misura (misura.js) ne pesa l'esito. Stesso tiro di c(indirizzo).
  // (Il nome «sotto» è già della sorgente di una parte: la Bernoulli si chiama bernoulli.)
  c.bernoulli = (indirizzo, p) => c(indirizzo) < p;
  c.discreta = (indirizzo, pesi) => sceltaDiscreta(c(indirizzo), pesi);
  // per i moduli che chiedono ancora un «seme»: un intero legato a questo indirizzo e a questo ramo
  c.seme = (indirizzo) => { scendi(r0, r1, r2, r3, String(indirizzo)); tf(0, ramoDi(indirizzo), 0, 0, X0, X1, X2, X3); return (X0 >>> 0) % 2147483646 + 1; };
  return c;
}

// LA STESSA SORGENTE, CHE ANNOTA CIÒ CHE LEGGE: in «registro» (una Map) finisce ogni evento chiesto, indirizzo → esito
// (per le estrazioni dopo la prima: «indirizzo#k»). Dice da quali eventi dipende un calcolo, e serve alle prove di
// «un ramo cambia una cosa sola»: in due mondi che differiscono per un evento, ogni altro evento letto ha lo stesso esito.
// Con «leggi» (una Map, facoltativa) annota anche QUALE legge ha consumato il tiro: indirizzo → { legge, parametri, tiri,
// esito }, con legge tra uniforme (c nudo, serie, fila), intero, tra, bernoulli, discreta, normale, seme. È ciò che serve
// alla misura dei rami (misura.js: massa, storia, rapporto). Il registro dei tiri resta quello di prima, identico.
export function conRegistro(c, registro, leggi = null) {
  const nota = (indirizzo, v) => { registro.set(`${c.radice}/${indirizzo}`, v); return v; };
  const legge = leggi ? (indirizzo, nome, parametri, tiri, esito) => { leggi.set(`${c.radice}/${indirizzo}`, { legge: nome, parametri, tiri, esito }); return esito; } : (i, n, p, t, esito) => esito;
  const d = (indirizzo) => { const u = nota(indirizzo, c(indirizzo)); return legge(indirizzo, 'uniforme', {}, [u], u); };
  d.radice = c.radice; d.rami = c.rami;
  d.sotto = (nome) => conRegistro(c.sotto(nome), registro, leggi);
  d.intero = (indirizzo, n) => { const u = nota(indirizzo, c(indirizzo)); return legge(indirizzo, 'intero', { n }, [u], Math.min(n - 1, Math.floor(u * n))); };
  d.tra = (indirizzo, a, b) => { const u = nota(indirizzo, c(indirizzo)); return legge(indirizzo, 'tra', { a, b }, [u], a + (b - a) * u); };
  d.bernoulli = (indirizzo, p) => { const u = nota(indirizzo, c(indirizzo)); return legge(indirizzo, 'bernoulli', { p }, [u], u < p); };
  d.discreta = (indirizzo, pesi) => { const u = nota(indirizzo, c(indirizzo)); return legge(indirizzo, 'discreta', { pesi: [...pesi] }, [u], sceltaDiscreta(u, pesi)); };
  d.serie = (indirizzo) => { const s = c.serie(indirizzo); return (k = 0) => { const v = k ? `${indirizzo}#${k}` : indirizzo, u = nota(v, s(k)); return legge(v, 'uniforme', {}, [u], u); }; };
  d.fila = (indirizzo) => { const s = d.serie(indirizzo); let k = 0; return () => s(k++); };
  d.normale = (indirizzo) => { const s = c.serie(indirizzo), a = nota(indirizzo, s(0)), b = nota(`${indirizzo}#1`, s(1)); return legge(indirizzo, 'normale', {}, [a, b], campana(a, b)); };
  d.seme = (indirizzo) => { const u = nota(indirizzo, c(indirizzo)); return legge(indirizzo, 'seme', {}, [u], c.seme(indirizzo)); };
  return d;
}
// l'esito di un evento del registro («indirizzo» o «indirizzo#k»), chiesto da capo a una sorgente
export const rileggi = (voce, rami = null) => { const i = voce.lastIndexOf('#'), k = i < 0 ? 0 : Number(voce.slice(i + 1)), dove = i < 0 ? voce : voce.slice(0, i), j = dove.lastIndexOf('/'); return sorgente(dove.slice(0, j), rami).serie(dove.slice(j + 1))(k); };

// UN RETICOLO DI NUMERI, IN COORDINATE ASSOLUTE: per i campi su una griglia globale (eredita.js). reticolo(indirizzo)
// dà la funzione (i, j, k) → campana (media 0, scarto 1) del nodo (i, j, k): una chiamata a Threefry per nodo, con il
// contatore (i, ramo, j, k) e i due numeri della campana presi dalle due metà dei 128 bit usciti. Il nodo non dipende da
// chi lo chiede né dalla tessera che lo contiene: due tessere vicine leggono gli stessi numeri sul bordo comune.
// (k entro 2²⁸: il byte più alto del contatore resta sotto 0xF0, quello dei blocchi di nome; i e j: interi a 32 bit)
const frazione2 = () => ((X2 >>> 0) * 2097152 + (X3 >>> 11)) * DUE53;
export function reticolo(indirizzo, ramo = 0) {
  scendi(0, 0, 0, 0, String(indirizzo)); const k0 = X0, k1 = X1, k2 = X2, k3 = X3, r = ramo | 0;
  return (i, j = 0, k = 0) => { tf(i | 0, r, j | 0, k & 0x0FFFFFFF, k0, k1, k2, k3); const a = frazione(); return campana(a, frazione2()); };
}
````
