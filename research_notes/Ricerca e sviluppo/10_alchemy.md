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
