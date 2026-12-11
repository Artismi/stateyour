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
