# 14 — Moduli di cellule e chimica dentro la cellula

*Prototipo 14 della chat «vita» (ramo `claude/vita`), 7 dicembre 2026. Fissato PRIMA della misura.*

**Richiesta dell'utente.** «Le cellule dovrebbero diventare celle nel rapporto di scala, o qualcosa del genere, comunque moduli da simulare più facilmente delle singole cellule, mentre zoommando uno deve poter leggere la chimica dentro la cellula.»

- **Codice:**
  - `src/vita/moduli.js` (zoom modulo → cellule → molecole);
  - in `src/vita/forme.js` l'opzione `modulo` del mondo.
- **Prova:** `test/test_vita_moduli.mjs`.

## Idea: tre livelli con la regola 2 (padre = media dei figli)

1. **Modulo** (l'unità simulata): una «cella» di scala del corpo che contiene n cellule, con n = `modulo` fissato per il mondo. Porta lo stato GRN medio delle sue cellule e la loro varianza.
   - La fisica agisce sul modulo intero: moto, assorbimento, divisione, predazione.
   - Divisione: quando la riserva paga n cellule nuove, nasce un modulo figlio. È come se ogni cellula del modulo si dividesse una volta.
2. **Cellula**, aprendo il modulo: n cellule dentro la sfera del modulo.
   - Gli stati sono la media del modulo più una correzione a media nulla e con la varianza del modulo, entrambe esatte.
   - Le posizioni vengono dalla serie dell'indirizzo (nessun `Math.random`).
3. **Molecole**, aprendo la cellula. Lo stato GRN g_i ∈ (−1, 1) è l'espressione del gene i, e il gene i è una specie catalizzatrice della RAF (`cellula.js`, `genomaDallaRAF`).
   - Concentrazione: c_i = c_rif,i·(1 + g_i). Lo stato 0 dà la concentrazione della specie nella vescicola fondatrice (`luogo.membri`, mol/L); g = −1 dà 0; g = 1 dà il doppio. È una scelta di modello, dichiarata. La mappa è lineare, quindi la media delle concentrazioni sulle cellule è esattamente la concentrazione del modulo.
   - Molecole: N_i = c_i·V·N_A, con V il volume della cellula. I conteggi interi del modulo, arrotondati, si ripartiscono fra le cellule col metodo dei resti più grandi: la somma è esattamente il modulo.
   - Le reazioni attive sono le reazioni della RAF il cui catalizzatore e i cui reagenti hanno almeno una molecola nella cellula.
   - **Le velocità restano null**: le costanti non le abbiamo, e non si inventano.
   - Senza RAF (genoma casuale): i nomi delle specie e c_rif sono null, ed è null anche la chimica.

## Leggi per il modulo (le stesse delle cellule, alla taglia del modulo)

| Grandezza | Forma | Fonte | Marca |
|---|---|---|---|
| raggio del modulo | A = a·(n/φ)^{1/3}, φ = 0,64 | impacchettamento casuale, Scott e Kilgour 1969 (come in P13) | [R] |
| carbonio, costo, mantenimento, assorbimento massimo di trasporto | n volte quelli della cellula | estensivi | — |
| assorbimento limitato dalla diffusione | 4πD·A·C (sfera assorbente di raggio A) | Berg e Purcell 1977; Berg, *Random Walks in Biology* 1993 | [R] |
| resistenza | Stokes 6πμA (modulo compatto impermeabile; un aggregato poroso frena meno, Brinkman: dichiarato) | Stokes | [R] |
| flagelli | solo sulle cellule del guscio di spessore 2a: n_s = min(n, max(1, n·(1 − (1 − 2a/A)³))); spinta F·n_s | modello | — |
| morfogeni | sorgente n volte quella della cellula; λ resta legata alla cellula (2a·e^{gene}) | lineare | — |
| contatto, adesione, predazione | distanze in unità di A | — | — |

**Conseguenza fisica, non scritta a mano.** Un modulo di n cellule assorbe al più 4πDA·C, cioè n^{1/3}·φ^{−1/3} volte una cellula sola, non n volte. È il limite della diffusione che negli animali veri impone circolazione, superfici ripiegate e corpi sottili. Qui emerge dalla legge.

**Il prezzo dichiarato.** Dentro un modulo le cellule sono mediate: una specializzazione più fine di n cellule non si vede, se non come varianza. È il compromesso della regola 2. Con `modulo` = 1 il modello è esattamente quello di prima.

## Prove e soglie (fissate prima)

| # | Prova | Soglia |
|---|---|---|
| 1 | `modulo` = 1 dà lo stesso mondo del codice di prima: impronta SHA-256 di statistiche, posizioni e carbonio, mondo «cosmo 1/prova forme/esp 2», 3000 passi da 5 s, contro `caeea38f…6f73` registrata prima della modifica | uguaglianza esatta |
| 2 | carbonio conservato con `modulo` = 8 (2000 passi) | ≤ 10⁻⁹ relativo |
| 3 | apertura di un modulo: n cellule; media degli stati uguale al modulo; varianza uguale a quella del modulo; posizioni dentro la sfera di raggio A | n esatto; 10⁻¹² |
| 4 | apertura di una cellula: Σ delle molecole sulle cellule = conteggio del modulo, per ogni specie; concentrazione media sulle cellule = c_rif·(1 + g del modulo) | interi esatti; 10⁻¹² |
| 5 | assorbimento in regime di diffusione: J = 4πDAC; rapporto con n cellule isolate n^{−2/3}φ^{−1/3} | 10⁻¹² |
| 6 | costo: tempo per cellula-passo con `modulo` = 8 rispetto a `modulo` = 1, alla stessa scala di cellule | ≤ 1/4 |
| 7 | senza RAF la chimica è null, non inventata | proprietà |

## Risultati (7 dicembre)

`node strumenti/nodo.cjs test/test_vita_moduli.mjs`: **le sette prove passano**. Anche `test_vita_forme` e `test_vita_cellula` restano verdi.

| # | Esito |
|---|---|
| 1 | impronta identica (`caeea38f…`): con `modulo` = 1 il mondo è bit per bit quello di prima |
| 2 | conservazione 2,0·10⁻¹⁴. A 2,8 ore: 30 organismi, 32 moduli = 256 cellule, taglia massima 3 moduli (24 cellule) |
| 3 | media 1,1·10⁻¹⁶, varianza 1,7·10⁻¹⁸. Dove lo stato è vicino alla saturazione la varianza scende da sola (σ² 0,0012 a g = −0,95; 0 a g = 0,999) |
| 4 | molecole esatte; concentrazione media 2,1·10⁻¹⁶. Una cellula di 5 µm a 1 µM contiene ~10⁵–10⁶ molecole per specie. Su 694 reazioni della RAF: 22 attive, 672 non note (un loro reagente non è cibo né gene, quindi la cellula non lo segue: valore null, non zero) |
| 5 | rapporto 0,2901 = 8^{−2/3}·0,64^{−1/3} |
| 6 | 6260 ns contro 701 ns per cellula-passo: **8,9 volte più veloce** |
| 7 | null |

**Correzione dichiarata durante la misura.** La prima versione contava come assenti le specie non seguite, e dava 22 reazioni attive e 672 spente. Assente e non noto non sono la stessa cosa: ora le reazioni non note hanno `attiva` null. Nessuna soglia è cambiata.

**Che cosa vuol dire.**
- Il corpo si può simulare a moduli: 8 volte meno calcolo per cellula, con le stesse leggi alla scala del modulo.
- Lo zoom torna alle cellule e alle loro molecole senza perdere nulla: conteggi, medie e carbonio sono esatti.
- Il limite della diffusione (4πDAC) diventa una pressione fisica reale sui corpi grandi.

**Che cosa manca.**
- Moduli di taglia diversa nello stesso corpo (più fini dove le cellule si differenziano, più grossi dove sono uguali), come il livello di dettaglio della camera.
- Le velocità delle reazioni, che richiedono costanti da leggere.
- Le specie che non sono geni (intermedi, prodotti) seguite dentro la cellula.
