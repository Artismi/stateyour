# Consegna della chat «vita» alla chat principale

*Ramo `claude/vita`. Chiusura del 6 dicembre 2026, sopra il commit 4436303.*

Questa chat chiude qui il suo lavoro. Il ramo resta fermo finché la chat principale non lo unisce o riassegna il seguito.

## Stato

- **Prototipi fatti:** dalla chimica del luogo fino ai corpi, ciascuno con il suo dossier in questa cartella (`0_mappa.md` è l'indice):
  - 1, 1b: RAF e Gillespie;
  - 2: pozzi e cicli;
  - 3, 3b: polimeri;
  - 4: protocellule;
  - 5: primi organismi;
  - 6a, 6b: tappeti microbici;
  - 7a: ossigeno dell'atmosfera;
  - 8: taglia ed ecosistemi;
  - 9: la catena;
  - 10: forme evolutive;
  - 11: corpi.
- **Codice:** solo in `src/vita/`. Nessun file del ramo principale è stato toccato.
- **Prove:** 14 file `test/test_vita_*.mjs`, tutti verdi col motore dell'app (`node strumenti/nodo.cjs …`), ricontrollati alla chiusura.
  - Discrepanze dichiarate e non nascoste: una prova del 3b contro un dato pubblicato; la CMC del dodecanoato (marcata NOTO, nel 4); le catene alimentari troppo lunghe (nell'8).
- **Regole rispettate:**
  - nessuna soglia allargata;
  - semi presi in fila;
  - numeri senza fonte dichiarati «liberi» o tenuti come bande;
  - l'abiogenesi è un ramo (`<indirizzo>/vita/abiogenesi`) con il **peso ignoto**.

## Agganci da cablare (spettano alla chat principale)

1. **Prove:** aggiungere a `npm test` tutte le `test/test_vita_*.mjs`. Serve il binario di Electron: `node node_modules/electron/install.js`.
2. **RAF:** far delegare `molecole_rete.raf` a `src/vita/raf.js` (`rafDelLuogo`). La versione attuale conta qualunque ione come catalizzatore di tutto.
3. **Dal clima:**
   - il ciclo umido–secco (periodo, frazione secca, gelo);
   - la luce media e di mezzogiorno al suolo, con lo spettro attinico a 200–280 nm;
   - solfuro e ossigeno del luogo.
4. **Dalla geologia:** i flussi dei gas riducenti, vulcanici e metamorfici, per l'ossigeno dell'atmosfera (7a); il flusso di H₂ per la biomassa (5).
5. **`molecole_forze.js`:** sostituire `aggregazione()` con il modello di Nagarajan–Ruckenstein. La CMC del dodecanoato oggi è sbagliata di 2,08 volte e la pendenza per CH₂ vale 0,93 contro 0,70.
6. **Tempo e rami:**
   - il tempo t letto da `src/tempo/istante.js`;
   - in `lingua.js` e `misura.js`, un esito di ramo **senza peso**, che la vista non media.
7. **Vista:** un livello «l'acqua della pozza» sotto il luogo, disegnato con `scenaVita(W)` di `src/vita/forme.js`: posizioni in metri, raggi veri, colore dallo stato della cella.
8. **Colore:** mescolare `tappeto(...).riflettanza` nel colore del suolo e dei bassi fondali; aggiungere bande oltre i 700 nm in `colore_acqua.js`, per il bordo rosso.
9. **Fonti di attivazione:** dire che cosa attiva i nucleotidi in un luogo vero, per esempio gli isocianuri fotochimici (3b). Non è stato inventato.

## Che cosa resta (per chi riprende)

- **Il passo successivo.** Collegare le leggi dei corpi (11) all'evoluzione delle cellule (10): corpi costruiti dal genoma in acqua, sul fondo e in aria, con cibo e predazione, perché nuoto, salto, morso e scheletro emergano senza essere scritti. È un lavoro grande: conviene farlo dopo i punti 1–3.
- **Fonti da rileggere per intero prima di usarle in produzione.**
  - Le marche [R] dei dossier.
  - In particolare gli originali di Heijnen e van Dijken (1992) e di Tijhuis et al. (1993): nel prototipo 5 sono letti solo in una fonte secondaria, perché l'host EPFL è fuori dalla rete consentita qui.
- **Bande da aggiungere:**
  - la dissipazione degli autotrofi con il trasporto inverso d'elettroni (5);
  - la potenza basale delle cellule quasi ferme (5);
  - ΔCp e HKF per le sorgenti calde (5).
