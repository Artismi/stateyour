# Designer artificiale: stato dei lavori

Questo documento dice cosa è stato fatto della roadmap in «Designer artificiale diagnosi e roadmap». Il lavoro sta sul branch `claude/tender-galileo-z8gs4l` di mader.

## Fatto

| Fase | Cosa | Dove |
|---|---|---|
| 0 | Reel corti (15–35 s) con musica che finisce in tempo. Una sola versione «nella misura». Niente rimescolamento delle schede. Al più una follia. Leggibilità misurata sul fondo vero. | day.ts, suono/opera.ts, eyes/judgement.ts |
| 2 | **Redattore**: un controllo da art director su contrasto WCAG, margini, sovrapposizioni, numero di caratteri, gerarchia, assi, punto focale, livelli, fusioni, pieno e vuoto. Restituisce la qualità e i difetti duri. Vale per ogni tavola della serie, qualunque strada abbia fatto. **Riparazione**: toglie i livelli in più, riporta i testi nei margini, toglie fonte e numero se si pestano, mette una piastra sotto i testi che non si leggono. Le tavole che restano bocciate non escono. La qualità sostituisce l'«interesse» nelle scelte. | eyes/redattore.ts, day.ts, mind/curatore.ts, mind/scuola.ts |
| 2 | **Bozzetti**: 6–10 idee piccole, poi le due migliori in grande. Prima erano 2–4 interpretazioni, tutte già in grande. | mind/intenzione.ts |
| 1 | **Brief della serie**: messaggio, idea visiva, due caratteri (titolo e lettura, in contrasto di famiglia), palette a ruoli, fusioni ammesse, budget di livelli e trattamenti (anche zero), vuoto, movimento. Diventa lo stile attivo che ogni livello e ogni scritta rispettano. | mind/brief.ts, hands/stile.ts, hands/sheet.ts, hands/tipo.ts, mind/varia.ts |
| 3 | **Gabbia**: margini (più ampi in 9:16), colonne, linea di base, scala modulare a mezzi gradi e misura della riga. I testi partono da un bordo di colonna, e l'aggiustamento non crea mai sovrapposizioni. **Sagoma di serie**: gli interni del carosello alternano due impaginazioni. Nuovo carattere da lettura (Inter Tight 500). | hands/gabbia.ts, hands/tipo.ts, mind/episodio.ts |
| 4 | **Regia del reel**: carta, inchiostro, carattere e quantità di camera vengono dallo stile. I colpi vengono dalla partitura (cassa e rullante). C'è un solo passaggio per reel (dissolvenza, taglio o scorrimento). L'aggancio mostra la prima tavola sotto il titolo. La chiusa tiene l'ultima tavola con il messaggio, invece di lasciare secondi di carta vuota. | hands/assemblea.ts |
| 5 | **Bandito (Thompson)** su sagoma, scala, carattere del testo e passaggio. Impara subito dal redattore e più tardi dal pubblico, con un peso più alto. La mano libera non riusa più i parametri a giro. | mind/bandito.ts, giro.ts, mind/mano-libera.ts |

## Non fatto, e perché

- **Giudice VLM a coppie**: serve una chiave API, e il workflow ha solo `IG_TOKEN`.
- **Ri-impaginare le tavole in 9:16** per il reel: oggi stanno intere, centrate sul fondo. Serve un secondo passaggio di impaginazione per formato.
- **Archivio MAP-Elites** e **separare il mondo narrativo dalla pipeline**: sono interventi strutturali grandi, da fare dopo aver visto se le fasi 0–5 bastano.
- **Corpus esterno di riferimento per l'occhio**: richiede di scegliere e licenziare immagini.

## Le decisioni passano al tavolo

Le scelte che prima erano regole fisse ora sono un'impalcatura, e le decisioni le prendono le menti (`mind/tavolo.ts`).

**Cosa fissa l'impalcatura**
- Le domande: caratteri, accento, economia, movimento, scala, colonne, sagoma, passaggio, messaggio, idea.
- Le opzioni possibili per ogni domanda.
- Il legame tra opzioni e geni.
- Le misure del redattore e poche regole ferme: un testo che davvero non si legge, un testo fuori dalla pagina.
- Il metodo: il consenso a giri dell'assemblea.

**Cosa decidono le menti**
- Al tavolo siedono il regista, i suoi amici e chi ha lavorato quel giorno.
- Ognuna risponde con il suo gusto e con la sua memoria personale di cosa ha funzionato.
- Il linguaggio della serie dà a tutti la stessa piccola inclinazione.
- Le domande successive vedono le risposte già date.

**Il redattore al tavolo**
- Ognuno pesa i difetti con il suo gusto.
- È duro ciò che blocca la maggioranza.
- Una riparazione si tiene se la qualità mediana sale e nessuna mente ostinata ci perde.

**Il resto**
- La redazione del reel prende dal tavolo quanto devono somigliarsi le tavole e quante tenerne.
- Su una tavola singola giudica chi l'ha fatta, con il proprio gusto.
- Ogni mente impara dall'esito delle serie che ha deciso: subito dal redattore, più tardi dal pubblico.

**Verifica (giro 16)**
- Il brief è stato deciso da sei menti, con proposte, obiezioni e cambi d'idea.
- Il redattore: tre menti su cinque hanno bloccato un accumulo di 10 livelli. La riparazione si è tenuta, qualità da 0.64 a 0.92.
- Il reel è uscito coerente con le scelte del tavolo.
