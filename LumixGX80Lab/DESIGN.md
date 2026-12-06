# Lumix GX80 Lab — progetto dell'interazione (v3)

## 1. Diagnosi della v2

| Problema percepito | Causa nel sistema |
|---|---|
| "Attivi e disattivi le cose ma non capisci che impatto hanno" | Parametri globali (pellicola, vista, opacità, live sotto, modalità) che agiscono in punti diversi e non visibili. Nessuna frase dice *cosa succederà* al prossimo gesto. |
| Preview confusa | Tre sorgenti sovrapposte (live, tavola con trasparenze, tratti in attesa) più regole implicite (vista auto, opacità solo in certi casi). La parte esposta e il live si confondono. |
| "Si stratifica male, artefatti, cose tagliate o invisibili" | Il tratto in attesa era disegnato duro, mentre il risultato è sfumato (anteprima ≠ risultato). La tavola veniva modificata in background mentre lo schermo la disegnava. Le proporzioni del live e della foto potevano cambiare a metà lavoro. |
| Troppi parametri, sparsi, senza gerarchia | Un unico menu lungo, con sezioni dello stesso peso visivo; modalità parallele (Gesto, Ritocco, Zone, Slit, Fuoco, Suono) con parametri duplicati. |
| Non capisci cosa è attivo | Il pulsante centrale cambiava significato con la modalità; la sorgente del pennello (nuovo scatto o strato) era nascosta. |

## 2. Un solo modello mentale: quattro parole

- **Immagine**: ciò che stai costruendo. È l'unica cosa che viene salvata.
- **Esposizione**: uno scatto vero della fotocamera (o uno slit-scan), conservato a piena qualità.
- **Area**: dove un'esposizione entra nell'immagine. La disegni col dito: pennello, sfumatura o tutto.
- **Fusione**: come l'esposizione si combina con la luce già presente (Normale, Schiarisci, Scurisci, Somma).

Il ciclo è sempre lo stesso: **regola l'esposizione → disegna l'area → l'esposizione entra solo lì**.
Non ci sono più modalità parallele: Zone diventa lo strumento *Sfumatura*; Ritocco diventa *scegliere un'esposizione già fatta come sorgente*; Fuoco mosso diventa un *tipo di scatto*; lo Slit-scan diventa *un modo di creare un'esposizione*; Scatto al suono diventa *un modo di far partire l'esposizione*.

## 3. Schermo: livelli di gerarchia

Dall'alto in basso, nessuna sovrapposizione:

1. **Stato** (una riga): collegamento, cosa sta succedendo, coda. Tocco → pannello Fotocamera.
2. **Mirino** (larghezza piena, proporzioni dell'immagine, fisse dopo il primo scatto)
   - Vista **IMMAGINE**: parti esposte a colori pieni; parti non esposte = live in grigio scuro; area in attesa = velatura ambra **calcolata con la stessa maschera del risultato** (stessa morbidezza).
   - Vista **MIRINO**: solo il live, per inquadrare.
3. **Sorgente** (striscia): `◉ NUOVO SCATTO` + miniature delle esposizioni fatte. Una sola selezionata, sempre visibile.
4. **Esposizione** (livello 1, valori grandi): ISO · TEMPO · DIAFRAMMA · BIANCO · EV. Tocco → selettore. Se la fotocamera non accetta un valore, la cella lo dice. Se la sorgente è un'esposizione già fatta, la riga mostra i suoi valori, bloccati.
5. **Area** (livello 2): strumento `PENNELLO | SFUMATURA | TUTTO` e i suoi 2–3 parametri, più la Fusione.
6. **Frase d'intento**: "Alzando il dito: scatto ISO 400 · 1/60 · f/4 → entra solo nell'area dipinta".
7. **Azioni**: `≡` · `↶ ANNULLA` · `◉ ESPONI` (primario, sempre lo stesso significato) · `SALVA`.

Livello 3, nel pannello `≡`: Fotocamera (tipo, collegamento, istruzioni, valori letti, registro), Esperimenti (fuoco mosso, slit-scan, scatto al suono), Immagine (nuova, scatto al rilascio del dito).
La **pellicola** si sceglie solo al momento di **SALVA**, con l'anteprima nel mirino: un solo punto in cui ha effetto.

Regole visive: ambra = attivo o azione primaria; verde = collegato; rosso = errore; grigio = etichetta o non applicabile. Un solo selettore aperto alla volta.

## 4. Motore non distruttivo

- Ogni esposizione è salvata come JPEG originale su disco, con un'anteprima da 1600 px in memoria.
- L'immagine è una **lista di operazioni** (esposizione + area + fusione). Lo schermo la calcola a 1600 px; **SALVA la ricalcola alla piena risoluzione della fotocamera** a partire dai file originali.
- ANNULLA rimuove l'ultima operazione e ricalcola tutto: annulla a più livelli e nessun degrado.
- Le aree sono vettoriali (tratti normalizzati, sfumature lineari), quindi identiche a ogni risoluzione.
- Il calcolo avviene su un solo thread; lo schermo riceve copie finite, quindi niente immagini disegnate a metà.

## 5. Flussi

- **Gesto**: dipingi → (al rilascio, o con ESPONI) parte lo scatto → la foto arriva → entra nell'area. Durante l'attesa l'area resta ambra e il contatore mostra la coda; puoi già disegnare la successiva.
- **Riusare uno scatto**: tocca la miniatura E2 → disegni → l'area si riempie subito da E2, senza scattare.
- **Sfumatura**: trascini dal punto "pieno" al punto "vuoto", come un filtro graduato.
- **Tutto**: ESPONI → l'intera foto entra (utile come fondo).
- **Salva**: scegli la pellicola con l'anteprima → JPEG alla piena risoluzione in Galleria.
