# Forme: i moduli da analizzare

Questo file raccoglie le parti del progetto che servono a confrontare node perturbation e regola del delta. Copia presa dal ramo `claude/focused-einstein-mjdi0e` al commit b7a61fb.

Dove guardare:
- `pezziDa` e `uscitePer` in `moscerino.js` traducono le 84 uscite in pezzi e viceversa;
- `collassa` e `ripensa` in `moscerino.js` sono il collasso;
- `pesoPezzi`, `voto` e `voto3d` in `sagoma.js` sono i bit MDL;
- la grammatica Sculta-Pipe è in `alfabeto.js`.

## Dipendenze esterne ai moduli qui sotto

Il residuo MDL (da `src/forme/decodifica3d.js`, riga 50):

```js
export const bitInsieme = (k, N) => A.gamma(k + 1) + (lnGamma(N + 1) - lnGamma(k + 1) - lnGamma(N - k + 1)) / Math.LN2;
```

La casualità (da `src/camera/eventi.js`) è un PRNG a contatore Threefry (Random123), con indirizzi a nome.
- `sorgente(radice, rami)` crea la fonte;
- `fonte.serie(nome)(k)` dà la k-esima uniforme in [0,1) per quel nome;
- i rami sono deviazioni nominate della fonte: lo stesso nome dà sempre lo stesso numero, a meno che un ramo lo cambi;
- la normale si fa con Box-Muller, `campana(a,b) = sqrt(-2 ln a) * cos(2πb)`.

```js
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
```

## I dati: struttura di `src/forme/dati/parole.json`

Il file ha 90 parole ed è prodotto da `strumenti/estrai_parole.mjs` a partire dai dati di artista-osservatore (Quick, Draw! di Google, CC BY 4.0, più un lessico italiano su MultiWordNet). Sotto c'è una voce, con le stringhe lunghe accorciate:

```json
{
 "chiavi_in_cima": [
  "fonti"
 ],
 "parole_totali": 90,
 "esempio_casa": {
  "en": "house",
  "n": 32,
  "sagoma": "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQJDxYg…(1368 caratteri)",
  "disegni": [
   "AADAAAAD4AAAB+AAAA/wAAAf+AAAP/gAAH/8AAB//AAA//4AAf//AAH//4AD…(172 caratteri)",
   "AAAAAAAA4AAAAfgAAAf8AAAP/gAAH/8AAD//gAB//8AA///gAf//4AP//+AH…(172 caratteri)",
   "AAIAAAADAAAAA4AAAAfAAAAP4AAAH/AAAB/4AAA//AAAf/wAAP/+AAD//wAB…(172 caratteri)",
   "AAIAAAAHAAAAD4AAAB+AAAAfwAAAP+AAAH/4AAB//AAA//4AAf//AAH//4AD…(172 caratteri)",
   "…12 in tutto"
  ],
  "odori": [
   "h:1",
   "h:169",
   "h:17984",
   "h:18",
   "…23 in tutto"
  ],
  "categoria": "oggetto fatto"
 }
}
```

`sagoma` è la maggioranza dei disegni, una griglia 32×32 di byte in base64. Ogni elemento di `disegni` è un disegno tipico riempito, a 32×32 bit, in base64 con il bit più significativo per primo. Gli `odori` sono id di synset con un prefisso: `i:` è il synset della parola, `h:` i suoi iperonimi risaliti fino in cima ("è un"), `p:` le sue parti ("ha parte", i meronimi), `w:` ciò di cui è parte ("è parte di", gli olonimi).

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
