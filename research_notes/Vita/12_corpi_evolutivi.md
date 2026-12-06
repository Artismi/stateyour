# 12 — Corpi dal genoma dentro le leggi fisiche

*Prototipo 12 della chat «vita» (ramo `claude/vita`), 6 dicembre 2026. Seguito indicato nella consegna: collegare i corpi (11) all'evoluzione delle cellule (10).*

- **Codice:** `src/vita/evoluzione.js`.
- **Prova:** `test/test_vita_evoluzione.mjs`.

## Che cosa c'è

Un organismo è un corpo di **elementi di tessuto** (raggio s = 1 mm: ognuno è la media di molte cellule, regola 2). Vive nel mondo fisico di 11: fluido del luogo (acqua o aria), gravità, galleggiamento, suolo con attrito, contatti fra corpi, XPBD.

Ogni elemento porta una GRN di 12 geni.

**Ingressi:**

- il proprio stato;
- la **media degli stati degli elementi legati**: la comunicazione fra elementi, la via fisica di un nervo, se l'evoluzione la usa;
- il cibo vicino;
- il contatto col suolo;
- la velocità;
- la deformazione dei legami (propriocezione);
- l'altezza.

**Uscite** (la posizione del gene decide l'effetto: convenzione dichiarata):

| Gene | Effetto |
|---|---|
| 0 | adesione della figlia: resta nel corpo, oppure è un nuovo organismo con il genoma mutato |
| 1 | segnale d'asse: la figlia nasce dove il segnale cresce |
| 2 | crescita verso l'alto o il basso |
| 3 | contrazione dei legami molli (muscolo) |
| 4 | mineralizzazione alla nascita (osso: più rigido e più denso, costa di più) |
| 5 | bocca: mangia il cibo toccato e morde elementi di organismi più leggeri |
| 6 | crescita permessa |
| 7–11 | nascosti, per oscillatori e circuiti |

**Leggi** (da P5, P8 e 11):

- mantenimento sul carbonio del corpo (P5);
- costo di costruzione (P5);
- lavoro muscolare diviso il rendimento (11);
- efficienza trofica TE = 10% nel morso (P8);
- carbonio dell'elemento: 10% della massa umida (banda 5–18%, dichiarata).

**Ecologia.**

- Il cibo arriva dal luogo con un flusso (C-mol/s) e si posa sul fondo.
- Chi non paga i costi muore: corpo e riserva diventano cibo sul posto.
- Il carbonio si conserva fra cibo, corpi, riserve e CO₂, più l'ingresso.

**Nessuna andatura, forma o fitness è scritta.**

## Limiti dichiarati

- **Metabolismo degli animali.** Il mantenimento è quello microbico di P5. Per gli animali la teoria metabolica (Gillooly et al. 2001) dà valori più alti, ma le costanti sono solo nei grafici dell'articolo, non nel testo letto: da leggere. Con un costo basso la fame seleziona poco, e il moto conviene solo se il cibo vicino finisce.
- **Quale gene fa che cosa** è una convenzione di posizione.
- **Il cibo non si riavvolge** nel mondo periodico (solo i corpi lo fanno): un effetto di bordo minore.
- **Morso semplificato:** basta il contatto con un organismo più leggero. Manca la rottura del legame per sforzo sopra la resistenza del tessuto (passo successivo, con resistenze misurate).

## Validazione (tolleranze fissate prima)

| # | Prova | Tolleranza |
|---|---|---|
| 1 | carbonio conservato in una corsa | 10⁻⁹ relativo |
| 2 | determinismo: stesso indirizzo, stessa storia; indirizzo diverso, storia diversa | uguaglianza |
| 3 | un corpo senza muscoli nell'acqua ferma non deriva in orizzontale | \|v_xy\| < 10⁻⁹ m/s |
| 4 | esperimento (si riporta): acqua e terra, statistiche di taglia, osso, bocche, muscoli, velocità | — |

## Risultati

*(dopo la misura)*
