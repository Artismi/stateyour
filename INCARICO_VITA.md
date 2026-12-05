# Incarico: la vita nell'universo di stateyour

Questa chat lavora sotto il coordinamento della chat principale, che lavora sul ramo `claude/nice-galileo-diiwk4`.

- **Il tuo ramo:** `claude/vita`, partito dal principale.
- **Il tuo codice:** in `src/vita/`.
- **I tuoi dossier:** in `research_notes/Vita/`.

## Da leggere prima di tutto

1. `PASSAGGIO.md`: com'è fatto il progetto, le cinque regole comuni, come si prova e lo stato attuale.
2. `INCARICO_RICERCA_SVILUPPO.md`. Il metodo «profondità, non superficie» vale anche qui. Ogni dossier contiene:
   - fonti primarie lette per intero;
   - equazioni;
   - parametri con la loro incertezza;
   - algoritmo, con l'analisi del determinismo;
   - validazione numerica, con la tolleranza fissata prima;
   - alternative;
   - aggancio a stateyour.
3. Il lavoro già fatto qui sulla vita: `reports/Regole per la vita in potenza.md`, le sue note in `research_notes/Regole per la vita in potenza/` e il codice in `src/vita/`. Riparti da quello, non da zero.
4. `research_notes/Vita/compendio_da_verificare.md`. È un compendio incollato dall'utente. Usalo come elenco di piste, non come fonte. Ha punti dubbi o sbagliati da controllare, per esempio:
   - il Bombardamento Tardivo è oggi contestato;
   - la formula dell'Assembly è riportata male: Sharma et al. 2023 danno A = Σ e^{aᵢ}(nᵢ−1)/N_T;
   - «1 su 650» è un numero senza fonte;
   - la pressione di CO₂ hadeana è molto incerta.

## Che cosa vuole l'utente

La vita deve emergere nell'universo di stateyour come il resto: dalle leggi e dalle condizioni del luogo, senza regole o numeri messi a mano. Va dalla chimica prebiotica alle reti autocatalitiche (RAF), alle protocellule, al LUCA, ai tappeti microbici, ai pluricellulari, agli ecosistemi, fino alla biosfera che cambia l'atmosfera e il colore del pianeta.

Valgono le cinque regole del progetto:

1. il figlio è il padre più una correzione a media nulla;
2. sopra il pixel è discreto, sotto è continuo, e il totale si conserva;
3. integrali in forma chiusa per ciò che sta sotto il pixel;
4. la vista è funzione pura di indirizzo e zoom;
5. i numeri casuali vengono da serie con nome: `serie(indirizzo,'vita…')`.

Da queste regole seguono alcuni vincoli precisi.

- **Il luogo dà le condizioni.** Il pianeta fornisce già temperatura, pH, salinità, sorgenti idrotermali, minerali, UV e gas. Vedi `bagno_luogo.js`, `minerali_celle.js` e i modelli di oceano e clima. La vita le legge di lì e non ne inventa di sue.
- **Le velocità vengono da leggi misurate.** Le costanti di velocità si ricavano da Arrhenius o Eyring, con parametri misurati e la loro fonte.
- **Ciò che la scienza non sa resta un ramo.** La probabilità dell'abiogenesi è ignota, quindi non la fissi con un numero. Diventa un ramo, una realtà alternativa: l'utente sceglie se in quel luogo la vita è nata. Così la incertezza resta dichiarata.
- **Il tempo è una coordinata.** Usa `src/tempo/istante.js`, `src/tempo/orologio.js` e il «contratto Fenomeno», che sono sul ramo `claude/dinamica-reversibile`. Ogni fenomeno dichiara il suo regime:
  - A: forma chiusa;
  - B: campione all'equilibrio;
  - C: integrazione reversibile a finestre.
- **Ciò che si vede viene dallo stato della vita.** Pigmenti, spettri di assorbimento misurati e bordo rosso della clorofilla danno il colore. A ogni scala lo zoom deve restare continuo.

## Confini

- Non toccare la resa del bagno né l'interfaccia. Proponi agganci minimi, e li cablo io.
- Il compito 6 della chat di ricerca e sviluppo («chimica in moto → RAF → protocelle») passa a te. Quella chat tiene i compiti da 1 a 5.
- Le prove si fanno con il motore di Electron: `node strumenti/nodo.cjs test/…`.
- Nessuna soglia allargata, nessun seme scelto perché va bene, nessuna richiesta di unione (PR).

## Prima consegna: solo il dossier `research_notes/Vita/0_mappa.md`

1. **Per ogni scala:**
   - i fenomeni;
   - il regime;
   - le leggi e i parametri, con le fonti;
   - che cosa si calcola dove si guarda;
   - che cosa resta ignoto e diventa un ramo.
2. **Verifica del compendio:** una tabella con ogni affermazione e il suo esito (verificata, sbagliata o senza fonte), con il link.
3. **Piano dei prototipi in ordine:** il primo è una rete di reazioni generata dalla chimica del luogo, con la ricerca delle RAF (Hordijk–Steel) e Gillespie deterministico per indirizzo.

Consegna il dossier con tre righe di nota e aspetta l'approvazione prima di scrivere codice. L'utente ha pochi token: niente prove ridondanti, resoconti brevi.
