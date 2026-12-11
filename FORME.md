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

### Le parole mai viste: la forma non si indovina, si riconosce

Il confronto è in `ricerca/esperimenti/` (vedi `LEGGIMI.md`): gira sul motore vero, con 56 parole viste e 28 mai viste,
divise dalla sorgente, e la media su tre cervelli. Le misure sono i bit del giudice in 3D sulle parole mai viste.

**Dalla sola parola la forma non si indovina.** La correlazione di rango tra la somiglianza d'odore di due parole e la
somiglianza dei loro disegni è zero:
- ρ = −0,03 sui glomeruli e −0,09 sulle cellule di Kenyon con gli odori attuali;
- ρ ≈ 0 anche con un odore più stretto: solo il senso della categoria, gli iperonimi vicini e le parti ereditate.

Le parti di WordNet sono stanze e cucine, non tetti e gambe. Per questo nessuna correzione dell'apprendimento basta:
- l'istinto resta peggio della forma vuota (2125 bit);
- gli odori pesati per rarità non aiutano;
- l'insegnamento pulito aiuta poco (3008 → 2933 bit);
- dopo l'insegnamento, né le scosse (ES) né il node perturbation spostano nulla.

**L'istinto deve scegliere, non mescolare.** I numeri mescolati di forme diverse fanno una forma che non è nessuna,
2933 bit. Richiamare il ricordo con più cellule accese in comune dà una forma intera e costa meno, 2389–2460 bit. Resta
comunque peggio del vuoto, perché l'odore non porta la forma.

**A generalizzare è l'occhio.** Il moscerino ricorda ciò che gli è stato insegnato (`ricorda`): una cellula per cosa, con
le sue cellule di Kenyon e la forma che l'occhio ci aveva letto. Guardando il disegno, `guarda`:
1. sceglie tra i ricordi la forma che il giudice preferisce, e dire quale costa log₂ dei ricordi;
2. collassa nelle 84 uscite, con la regola di 1/5 e i rami della sorgente; il pensiero si rilegge con `riguarda`.

| sulle parole mai viste | bit | IoU |
|---|---:|---:|
| lettura dell'occhio (procedurale, da zero) | 714 | 0,82 |
| forma vuota | 2125 | 0,04 |
| istinto che mescola (prima) | 2933 | 0,26 |
| istinto che richiama una forma intera | 2389–2460 | 0,34–0,37 |
| collasso nei pesi, 250 prove (`collassa`) | 1337 | 0,52 |
| guardare i ricordi | 1166 | 0,62 |
| guardare i ricordi, poi collassare (`guarda`) | **1001** | **0,68** |

**Le tre mosse successive** (`ricerca/esperimenti/esperimento3.mjs`):
1. **Ricordi a pezzi** (`guarda(m, w, { pezzi: true })`). Dopo la forma ricordata migliore, lo sguardo aggiunge uno alla
   volta i pezzi di qualunque forma ricordata che fanno risparmiare, poi collassa. I bit del giudice restano quasi
   uguali, ma la forma si dice in meno bit e somiglia di più: con 56 ricordi 870 bit detti contro 957, IoU 0,74 contro
   0,68.
2. **Più ricordi.** Da 10 a 20 ricordi lo sguardo scende da 1122 a 993 bit; oltre i 20 cambia poco (974 con 40, 988
   con 56). Le letture di tutte le parole sono in `src/forme/dati/letture.json`, fatte una volta con
   `strumenti/leggi_parole.mjs`, con la divisione tra parole da imparare e parole tenute da parte (`divisione`).
3. **Un odore di parti visive.** Non c'è materia. Delle 84 parole solo 6 hanno, nel lessico, parti che sono a loro volta
   cose disegnate, e quasi tutte sono sbagliate per la forma: la casa ha una "scala", il castello un "ponte" (levatoio).
   Comporre con le forme delle parti aiuta solo la ruota, che ha un "cerchio". Un lessico di parti visive andrebbe
   scritto, o preso da una fonte di parti annotate con una licenza adatta.

Quindi l'idea dell'indirizzo indovinato dalla parola regge solo per le cose già viste. Per le altre la parola non
basta: serve guardare, e il moscerino riconosce. Sono possibili tre strade:
- un odore che porti davvero la forma, cioè parti visive invece di parti semantiche;
- più ricordi;
- ricordi a pezzi, invece che a forme intere.

```bash
node strumenti/nodo.cjs test/test_forme_moscerino.mjs   # 13 prove, circa 30 s
node strumenti/estrai_parole.mjs ../artismi/artista-osservatore/app/public   # rifà parole.json
```
