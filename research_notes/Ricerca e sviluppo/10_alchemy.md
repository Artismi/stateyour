# 10 — AlChemy: chimica artificiale nel λ-calcolo (Fontana & Buss 1994), terzo pezzo compatibile del rapporto

## Fonti

**Fontana & Buss 1994, PNAS 91:757** [letto: solo il riassunto, PMC43028]. Tre affermazioni:

- (i) nascono ipercicli di oggetti che si riproducono;
- (ii) se la replicazione è inibita, nascono organizzazioni che si mantengono da sole;
- (iii) queste si combinano in organizzazioni di ordine superiore.

**Mathis, Patel, Weimer & Forrest 2024, arXiv 2408.12137** [letto: §1–§6]:

- urto A + B → A + B + C, con C = (A)B in forma normale; i due ordini hanno la stessa probabilità;
- un oggetto a caso esce per tenere costante la popolazione;
- una riduzione che non finisce entro il limite è un urto **elastico**;
- livello L0: la diversità tende a uno (copiatori);
- livello L1: con le azioni di copia vietate, nascono insiemi autocatalitici con più di un'espressione;
- Fig. 1 (una corsa scelta a posteriori): 1000 espressioni, profondità 7, 500 riduzioni, copie vietate,
  5·10⁵ urti → restano 4 espressioni.

**Codice originale** (W. Fontana 1994, ripubblicato in github.com/mathis-group/alchemy, `LambdaReactor/`) [letto,
codice]:

| file | cosa contiene |
|---|---|
| `alchemy.inp` | i parametri predefiniti, elencati sotto |
| `main.c` L1collide | sceglie A pesato per copie, poi B diverso da A se A ha una sola copia; fa reagire; aggiunge il prodotto; se la popolazione è piena prima toglie un oggetto pesato per copie (`flow`) |
| `interact.c` | prodotto = forma normale di ((legge)A)B, poi i filtri; azione di copia = prodotto uguale ad A o a B; con probabilità di copia < 1 diventa elastico |
| `randomexpr.c` | il generatore casuale, descritto sotto |
| `io.c` | le espressioni iniziali entrano solo se passano il filtro iniziale e non sono già presenti |

**Parametri predefiniti** di `alchemy.inp`:

- 1000 oggetti, 10⁵ urti, seme 714321;
- al più 10000 passi di riduzione e un mucchio di 4000 nodi;
- profondità massima 10, alfabeto di 6 variabili, variabili libere tutte legate;
- intervalli di probabilità: applicazione 0,3–0,5, astrazione 0,5–0,3;
- filtri iniziale, operatore e risultato: "+ ^\x[0-9]+", cioè il termine deve cominciare con un'astrazione;
- legge \f.\g.(f)g.

**Il generatore** (`randomexpr.c`):

- a ogni livello sceglie astrazione, applicazione o variabile;
- oltre la profondità massima mette una variabile;
- poi riduce in forma normale, lega le variabili libere e standardizza.

## Riproduzione: cosa è uguale e cosa è approssimato (dichiarato prima)

**Uguale al codice:**

- regola d'urto, scelta pesata, esclusione dell'autourto, uscita pesata;
- filtri "comincia con λ";
- regola della copia;
- parametri predefiniti.

**Due stranezze del codice originale, riprodotte così come sono:**

1. `make_expression` è chiamata con gli argomenti di probabilità scambiati. In pratica l'astrazione parte da 0,3 e
   scende di 0,2/9 per livello, mentre l'applicazione parte da 0,5 e sale di 0,2/9 per livello.
2. `bind_all_free_vars` restituisce la stringa vuota se non ci sono variabili libere. Così un'espressione casuale
   chiusa non passa il filtro iniziale: entrano solo forme normali che avevano almeno una variabile libera.

**Approssimato:**

- La riduzione originale è una macchina a grafi con un limite di cicli. Qui uso l'ordine normale su termini di de Bruijn,
  con 10000 passi β e 4000 nodi, controllati ogni 64 passi. Quando la forma normale esiste è la stessa (Church–Rosser).
  Cambia solo **quali** urti superano i limiti.
- L'ordine di legame delle variabili libere è quello della prima comparsa nella forma normale. Nel codice è quello
  della tabella dei simboli, cioè la prima comparsa nel testo.
- Il generatore di numeri casuali è mulberry32, non quello del codice.

**Due modifiche per i costi** (dichiarate prima delle serie, dopo una prova di velocità su 10⁴ urti):

- **Passi di riduzione.** Con 10000 passi β la mia riduzione, che copia il termine a ogni passo, non finisce 2000 urti
  in 10 minuti. Uso **500 passi**, il valore della Fig. 1 di Mathis et al. 2024. È un valore pubblicato, non scelto a
  mano. La grandezza è controllata a ogni passo, non ogni 64: in 64 passi un termine può raddoppiare 64 volte.
- **Chiusura (Al2).** Costa n² riduzioni, quindi si valuta solo se la diversità finale è ≤ 200. Sopra si scrive
  "non valutata".

## Prove e soglie (fissate prima)

**Al1 — Nucleo del λ-calcolo**, uguaglianza esatta:

- S K K = I;
- somma, prodotto e potenza di Church: 2+3, 2·3, 2³;
- Ω senza forma normale → null;
- K I Ω = I, che richiede l'ordine normale (Barendregt 1984).

**Al2 — Chiusura**, controllo esatto di una proprietà. Per uno stato finale S si dice se ogni elemento di S è prodotto
da almeno una coppia ordinata (a, b) di S, con i filtri e senza copie. Sono le organizzazioni L1 di Fontana & Buss.

**Al3 — Determinismo:** due corse con lo stesso seme danno la stessa impronta FNV-1a dello stato finale.

**Confronti senza soglia.** La letteratura letta non pubblica frazioni di corse, quindi qui non c'è un numero da
passare.

- **L0** (copie permesse): 5 semi × 10⁵ urti. Si riportano la diversità finale e la frazione di urti che sono copie.
  Il confronto è con (i), cioè la diversità che scende verso pochi copiatori.
- **L1** (copie vietate): 5 semi × 10⁵ urti. Si riportano la diversità finale e la frazione di stati finali chiusi
  secondo Al2. Il confronto è con (ii).

## Esiti [misurato] (`strumenti/misure/alchimia.jsonl`, 1000 oggetti, 10⁵ urti, 500 passi)

**Al1 e Al3:** passano (`test/test_alchimia.mjs`).

**Confronti, senza soglia.** "Diversità" è il numero di espressioni distinte nella popolazione.

| livello | seme | diversità 0 → 2·10⁴ → 5·10⁴ → 10⁵ | elastici | copie | chiusura Al2 |
|---|---|---|---|---|---|
| L0 | 1 | 590 → 523 → 304 → **13** | 0,36 | 0,38 | no (8 su 13) |
| L0 | 2 | 595 → 659 → 534 → 451 | 0,86 | 0,001 | non valutata |
| L0 | 3 | 629 → 745 → 790 → 733 | 0,90 | 0,001 | non valutata |
| L0 | 4 | 609 → 308 → 572 → 569 | 0,07 | 0,02 | non valutata |
| L0 | 5 | 601 → 314 → 69 → 51 | 0,81 | 0,004 | no (42 su 51) |
| L1 | 1 | 590 → 483 → 276 → 85 | 0,17 | 0,06 (rese elastiche) | no (77 su 85) |
| L1 | 2 | 595 → 615 → 378 → 200 | 0,19 | 0,03 | no (179 su 200) |
| L1 | 3 | 629 → 713 → 856 → 896 | 0,82 | 0,002 | non valutata |
| L1 | 4 | 609 → 374 → 166 → **13** | 0,65 | 0,03 | no (4 su 13) |
| L1 | 5 | 601 → 737 → 764 → 655 | 0,26 | 0,003 | non valutata |

**Lettura:**

- **L0, seme 1.** È il punto fisso tipico descritto da Mathis et al.: l'identità \0, cioè λx.x, ha 763 copie su 1000 e
  il 38 % degli urti sono copie. Concorda con (i), nella forma "la diversità tende a uno".
- **Le altre corse a 10⁵ urti non sono arrivate a uno stato stabile.** Mathis et al. usano da 10⁶ urti in su (§4.1).
  Molte corse hanno l'80–90 % di urti elastici, cioè riduzioni oltre i 500 passi, e si muovono lentamente.
- **Nessuno stato finale è chiuso** nel senso stretto di Al2: non ogni elemento è prodotto dagli altri. Con l'uscita a
  caso, una popolazione contiene sempre anche espressioni di passaggio. La chiusura stretta di tutto lo stato è un
  criterio troppo severo per uno stato non stazionario.
- **Al2 non era una soglia da superare**, quindi non c'è niente da allentare.

## Cosa resta

- **Corse lunghe.** 10⁶ urti, come Mathis §4.1, costano circa 10–25 minuti a corsa con questo riduttore.
- **Un criterio di organizzazione per stati non stazionari.** Per esempio il più grande sottoinsieme chiuso (il nucleo
  autoproducente), sull'esempio di `maxRAF` per le reti di reazioni. Va fissato prima di misurare.
- **Il riduttore.** Copia il termine a ogni passo. Con condivisione di sottotermini o una macchina a grafi come
  l'originale, 10000 passi tornerebbero praticabili.

## Corse lunghe (fissato prima)

**Memoria degli urti.** Il prodotto di (A)B si calcola una volta sola, e il risultato è identico: stessi conteggi e
stessa diversità sulla corsa L0 seme 4, impronta di Al3 invariata.

**Nucleo autoproducente.** È il più grande sottoinsieme in cui ogni elemento è prodotto da una coppia ordinata del
sottoinsieme stesso, senza copie. Si ottiene togliendo gli elementi non prodotti finché non resta un punto fisso, come
`maxRAF`.

- Un'organizzazione L1 c'è se il nucleo ha **almeno 2 elementi**: è il criterio "più di un'espressione" di Mathis §3.1.
- Il nucleo si calcola se la diversità è ≤ 200; sopra si scrive "non valutato", come per Al2.

**Serie:** L0 e L1, semi 1–5, 10⁶ urti, il resto invariato. File `strumenti/misure/alchimia_1e6.jsonl`.
