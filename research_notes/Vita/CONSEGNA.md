# Consegna della chat «vita» alla chat principale

*Ramo `claude/vita`. Prima chiusura del 6 dicembre 2026 sopra il commit 4436303; **aggiornata il 7 dicembre 2026** con i prototipi 12 e 13 (sezione «Aggiornamento» in fondo).*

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


## Aggiornamento del 7 dicembre 2026 (passaggio di mano)

Dopo la prima consegna il lavoro è ripreso su richiesta dell'utente, con l'obiettivo che **la forma degli organismi emerga da genoma, cellule e leggi fisiche**, senza essere scritta.

### Nuovo

| # | Che cosa | Codice | Dossier |
|---|---|---|---|
| 12 | **corpi dal genoma nel mondo fisico**. Una GRN in ogni elemento di tessuto (1 mm) decide crescita, adesione, muscolo, mineralizzazione, bocca e affilatura; ogni elemento riceve la media degli stati dei vicini (la via del nervo). **Due scale**: una finestra fisica di secondi e un bilancio di vita in forma chiusa (incontri di Gerritsen–Strickler, decadimento del detrito, mantenimento di P5). **Morso fisico**: forza dei muscoli della bocca, pressione di Hertz, affilatura, resistenze dei tessuti. Andatura misurata dalla traiettoria. Prove: carbonio, determinismo, corpi passivi che non guadagnano energia | `src/vita/evoluzione.js` | `12_corpi_evolutivi.md` |
| 13 | **il corpo fatto di cellule**. Un elemento è la media delle sue ~5·10⁶ cellule. Tipi cellulari dalla differenziazione dell'elemento; zoom ad albero a ottanti **conservativo** (conteggi per tipo esatti, stato genico dei figli = padre + correzione a media nulla); rigidità dell'elemento dalle cellule con la legge di Lichtenecker, identica a quella della fisica. `descriviElemento` collega un corpo vivo allo zoom | `src/vita/tessuti.js` | `13_tessuti_cellule.md` |
| 11 (correzioni) | trovate dall'evoluzione stessa, che sfrutta ogni falla. Elenco qui sotto | `src/vita/corpi.js` | `11_corpi_fisica.md`, `12_corpi_evolutivi.md` |

**Correzioni a 11:**

- legge di Hill (velocità massima d'accorciamento);
- muscolo = molla passiva + elemento contrattile che **solo tira**, con forza ∝ attivazione;
- viscosità del tessuto (Kelvin–Voigt);
- contatto solido fra elementi dello stesso corpo;
- attrito di Coulomb **a livello di velocità**;
- rilassamento statico e rimodellamento a fine crescita (tolgono il moto gratuito alla radice);
- guardia sulla potenza specifica del muscolo (Weis-Fogh e Alexander 1977). Con le correzioni non scatta più: era una toppa sopra l'errore del muscolo.

### Stato delle prove (ricontrollato il 7 dicembre, motore dell'app)

16 file `test/test_vita*.mjs`; 15 verdi. **Uno rosso, dichiarato (RISOLTO l'8 dicembre, vedi sotto):** in `test_vita_corpi.mjs` la prova «nel vuoto i muscoli non spostano il baricentro» dà 3,2·10⁻¹² m contro la soglia di 10⁻¹² m.

- È arrotondamento in virgola mobile delle operazioni in più (viscosità, contatti), non una forza: la quantità di moto vale ~4·10⁻¹⁴ kg·m/s.
- La soglia **non** è stata allargata.
- Va trovata una forma che conservi la quantità di moto esattamente, oppure va deciso con l'utente.
- Fino ad allora **`test_vita_corpi.mjs` non va messo in `npm test`**; gli altri 15 sì.

### Risultati con la fisica corretta (da prendere come primi segnali, non come conclusioni)

- **Acqua:** emergono piccoli **nuotatori** (~4 elementi, il nuoto all'85–98%). I **denti** spariscono per 14 generazioni, poi tornano con un'ondata di predazione (fino a 804 catture per generazione). Costo di trasporto 20–50.
- **Terra:** la popolazione **si estingue alla prima generazione**. I «saltatori con scheletro» delle corse precedenti dipendevano dal moto gratuito, ora tolto. Da rifare con più fondatori e generazioni prima di concludere.
- Nessuna corsa è arrivata alle 40 generazioni previste: i tempi di calcolo sono di ~1 minuto per generazione.

### Agganci nuovi per la chat principale

10. **Vista dei corpi:** un livello per gli organismi del luogo (corpi del 12) e, sotto, lo zoom nelle cellule del 13 (`radice`, `figli`, `cellule`, `descriviElemento`). Posizioni in metri e raggi veri, come in `FORMATO.md`.
11. **Prove:** le nuove `test_vita_evoluzione.mjs` e `test_vita_tessuti.mjs` possono entrare in `npm test` (circa 1–2 minuti la prima).

### Seguito (per chi riprende)

1. **Cellule ordinate dentro i tessuti.** Oggi in una foglia dello zoom le cellule sono disposte a caso. Vanno allineate ai segnali e ai legami: fibre lungo i muscoli, osso dove il segnale d'asse lo vuole.
2. **Crescita dalle cellule.** Il corpo oggi cresce per elementi. Più coerente una crescita di cellule (come nel 10) che sopra il pixel si riassume in elementi, con le stesse leggi.
3. **Terra.** Capire se l'estinzione è un risultato o un limite (popolazione, fondatori, flusso di cibo sul suolo, disidratazione non modellata).
4. **Velocità di calcolo.** Popolazioni più grandi, worker paralleli e griglia di vicinato: sono la condizione per transizioni evolutive (pluricellulari che si riproducono, scheletri, corazze).
   - **Worker paralleli: fatti (8 dicembre).** `await evolvi(o, { …, worker: true })`; risultati identici bit per bit alla serie (`test/test_vita_worker.mjs`, soglia 0). Su questa macchina (4 core fisici) 54,7 → 30,6 s per generazione, ×1,79. Dossier 12, «Worker paralleli». Restano popolazioni più grandi e griglia di vicinato.
   - **Cicli caldi a scalari (8 dicembre), stessi bit:** generazione 54,7 → 24,3 s in serie, 14,9 s con i worker.
   - **Fluido inerziale (dietro `DIAG.fluidoInerziale`) e chemiotassi (`o.chemiotassi`), spenti di norma.** Dossier 12. Con la massa aggiunta il migliore nuotatore va da 0,90 a 1,68 della legge dei copepodi; con C_K = 1 vincono rotolanti a 3,3, da verificare. La chemiotassi non emerge in 8 generazioni (deriva oltre il caso ≈ 0).
5. **Fonti da leggere.** Sono valori oggi dichiarati come scelte e non ancora letti:
   - costanti numeriche della teoria metabolica (Hemmingsen 1960; Gillooly 2001: i valori stanno nei grafici, non nel testo);
   - viscosità dei tessuti;
   - k di decadimento del detrito (Westrich e Berner 1984);
   - tenacità e perforazione per il morso;
   - raggio delle punte dello smalto.
6. **Prompt di ricerca.** L'utente ha chiesto un prompt di ricerca approfondita su questi temi (morfogenesi multiscala, meccanica dei tessuti, energetica, metodi numerici senza energia spuria). I risultati vanno usati per sostituire le scelte dichiarate.

### Correzione dell'8 dicembre: la prova rossa del baricentro

- **La causa era sistematica, non casuale.** La viscosità dei legami e la predizione x + dt·v arrotondano in modo diverso su elementi di massa e posizione diverse. La quantità di moto cresceva in modo lineare (~3·10⁻¹⁴ kg·m/s in 10⁴ passi) e il baricentro derivava di 2,9·10⁻¹² m.
- **Correzione in `passo()` di `src/vita/corpi.js`: proiezione sulla legge di conservazione.**
  - I bersagli si prendono dalla quantità di moto dopo le sole forze esterne e dal baricentro d'inizio passo, più gli impulsi del suolo.
  - A fine passo una traslazione uniforme riporta lì baricentro e quantità di moto. Non tocca la geometria interna; lo stesso avviene dopo la viscosità.
- **Esito:** deriva di 9·10⁻¹⁷ m, contro una soglia di 10⁻¹². La soglia non è cambiata.
- **Prove:** tutte le `test_vita_*.mjs` sono verdi. Quelle dei tessuti si rilanciano col seguito 1, che è in corso. Ora **`test_vita_corpi.mjs` può entrare in `npm test`**.

## Aggiornamento del 7 dicembre 2026, sera: prototipi 14–16 (passaggio di consegne)

Ramo `claude/vita`, ultimo commit di questa parte `8e3609a`. Tutto è nei dossier 14, 15 e 16, con soglie fissate prima e rossi dichiarati.

### File nuovi (solo questa chat)

- **Codice**: `src/vita/moduli.js`, `trasporto.js`, `osso.js`, `rimodella.js`, `giunti.js`.
- **Prove**: `test/test_vita_moduli.mjs`, `test_vita_trasporto.mjs`, `test_vita_osso.mjs`, `test_vita_rimodella.mjs`, `test_vita_rimodella_corpi.mjs`, `test_vita_giunti.mjs`.
- **Immagini**: `research_notes/Vita/immagini/1–5_*.png`. Script in `research_notes/Vita/strumenti_immagini/`.

### Ritocchi a file condivisi

Entrambi sono neutri: senza opzione, il comportamento è identico.

- **`src/vita/forme.js`**
  - `separaPezzi`: un organismo è fatto solo di cellule connesse. Le taglie di P10 riportate prima erano gonfiate.
  - Opzione `modulo` (P14). Con `modulo = 1` l'impronta SHA-256 è identica a prima.
- **`src/vita/evoluzione.js`**: una riga, l'aggancio `o.dopoSviluppo?.(W, C)` dopo lo sviluppo e il rilassamento. Le 13 prove di P12 sono state rieseguite: verdi.

### Che cosa funziona (verde)

**P14 moduli** (7/7)
- Il corpo si simula a «celle» di scala di n cellule: 8,9× più veloce per cellula.
- Lo zoom modulo → cellule → molecole della RAF conserva esattamente conteggi, medie e carbonio.
- Velocità di reazione `null`; reazioni con specie non seguite `attiva: null`.

**P15 trasporto e vasi** (tutto verde)
- O₂ conservato (1,9·10⁻¹⁴) e Krogh corretto (2,4·10⁻⁵).
- Anossia solo oltre il raggio di diffusione di P8.
- Condotti adattivi (Hu e Cai) solo nei corpi che ne hanno bisogno.
- **Esponente di Murray emergente 3,005.**
- I condotti portano O₂: anossia da 19,4% a 4,1% in 4 giri. Pompa allo 0,85% dell'O₂.

**P15 osso** (regola di Huiskes)
- Il solutore a elementi finiti differisce dell'1% da Timoshenko.
- Gradiente coniugato precondizionato: da minuti a secondi.
- Il reclutamento di superficie dà contorni lisci (rapporto 0,716).
- Immagine 5: traliccio in flessione, fusto con epifisi in trazione.

**P15 meccanostato** (Frost) nei corpi di P11
- Legge lo sforzo dai moltiplicatori XPBD.
- Osso alla base sulla terra; nessuno in acqua neutra.

### Che cosa è rosso o aperto (dichiarato, soglie non toccate)

**Osso, prova 5.** Prevedevo una trave a I in flessione e osso uniforme in trazione. La regola invece fa tralicci e barre.
- Correzione dichiarata: la prova di trazione controllava un solo limite.

**Meccanostato**
- R1 e R2: con lo sforzo vero il gradiente è giusto ma piccolo.
- 4b e 4c: oltre circa 2 cm una colonna molle si piega sotto il proprio peso (Greenhill) prima che l'osso si formi.
- Ne segue che lo scheletro deve essere anche genetico, non solo una risposta al carico.

**Articolazioni (16a, 16b)**
- Rosse in entrambe le varianti.
- Il peso fra ossificazione di base e termine meccanico non è letto: servono Carter e Wong 1988 e Carter e Beaupré.
- **Non tarare guardando i risultati.**

**Meccanostato nei corpi evoluti**
- Passo 5: M2 «verde» solo formalmente, perché la soglia era debole (dichiarato). L'osso si ridistribuisce.
- Passo 6, esplorativo con n = 1:
  - in acqua meno osso a parità di popolazione;
  - sulla terra la stirpe col meccanostato si estingue.
- Servono ≥ 5 semi e il meccanostato durante il moto.

**Ciclo vasi–anossia**: ancora non all'equilibrio dopo 4 giri.

### Da segnalare alla chat dei corpi (P11/P12)

- **Velocità sulla terra sospette.** Nell'esperimento del passo 6 (`strumenti_immagini/evoluzione_meccanostato_uscita.txt`) corpi di pochi mm arrivano a 20–134 mm/s. Da verificare con la guardia e il costo di trasporto.
- **Residuo dei vincoli XPBD.** Con 8 iterazioni, i legami molto rigidi (17 GPa) restano geometricamente stirati senza portare sforzo. Chi misura la deformazione dalla lunghezza la sovrastima. Va usato λ.

### Progetto non ancora codificato (dossier 16)

- **Modulo funzionale** di scala qualunque.
- **Parametri** solo composizione, geometria e suddivisione; proprietà calcolate.
- **Etichette** («occhio», «dente», «intestino»…) date dopo, misurando la funzione.
- **Simmetrie** come operatori genici: specchio, rivoluzione, traslazione, con valore di posizione.
- **Viscere** come moduli di scambio.
- **Quattro leggi fisiche mancanti**: articolazione, frattura del cibo, volume costante (tentacoli), pressione di cavità (ventose).
- **Fonti da leggere**: Nilsson e Pelger 1994 (letto solo il riassunto), Kier e Smith, Shyer 2013, Kahn 2009, Holló 2015, Weinans 1992, Michell.

### Ordine consigliato per chi riprende

1. Leggere Carter e Wong 1988, poi fissare la variante C delle articolazioni.
2. Meccanostato durante il moto, con ≥ 5 semi per caso, in acqua e sulla terra.
3. Osso di partenza dal genoma più il meccanostato contro il limite di Greenhill: lo scheletro deve precedere il carico.
4. Chiudere il ciclo vasi–anossia (criterio d'arresto) e portare `trasporto.js` dentro i corpi a moduli.
5. Modulo funzionale generico (dossier 16) e la prima funzione da misurare (vista), solo dopo aver letto le fonti.

### Risposta della chat dei corpi alle segnalazioni (8 dicembre)

- **Residuo dei vincoli: fatto.**
  - Dopo ogni `passo()`, in `src/vita/corpi.js`, ogni legame porta `l.forza` (N, trazione > 0, presa da λ/Δt²), `l.forzaAttiva` (la parte del muscolo) e `l.deformazione = forza/(E·A)`.
  - **Il meccanostato e chiunque misuri sforzi devono leggere `l.deformazione`, non la lunghezza.** Non ho toccato i file del 15: il cambio spetta a quella chat.
  - Prova nuova: per un legame morbido, deformazione dalla forza = deformazione dalla lunghezza entro 10⁻⁶. Con legami rigidi la lunghezza porta il residuo, la forza no.
- **Velocità sulla terra (20–134 mm/s per corpi di pochi mm): da sole non sono un errore.**
  - In lunghezze del corpo al secondo fanno ~30–60. Gli artropodi veri arrivano a ~50 (blatte, Full e Tu 1991 [R]) e oltre 300 (l'acaro *Paratarsotomus*, Rubin et al. 2016 [R]).
  - Il controllo giusto è il costo: dall'8 dicembre il muscolo paga anche il costo isometrico. Il corpo più economico sulla terra ora costa ~2 volte la legge di Taylor (dossier 12).
  - Diventa un errore se la potenza meccanica specifica del muscolo supera il massimo misurato (~400 W/kg, Askew e Marsh 2001 [R]). Proposta: una prova che lo misuri sui corpi del passo 6.
- **Sempre aperto per i corpi:** in acqua la spinta è troppo debole. Mancano la massa aggiunta (Lighthill) e la portanza delle pinne (Sane e Dickinson). I risultati evolutivi in acqua (anche quelli del meccanostato) sono da prendere con questa riserva.

### Corpi, 8 dicembre sera (chat dei corpi)

- **Nuove leggi in `src/vita/corpi.js`:**
  - costo isometrico del muscolo;
  - resistenza viscosa delle facce (Oberbeck);
  - **curva forza–velocità di Hill implicita**;
  - forza e deformazione dei legami da λ;
  - potenza specifica massima annotata.

  Tutte le prove di corpi ed evoluzione sono verdi.
- **Conseguenza per chi usa l'evoluzione (12, 15).** I risultati precedenti in acqua usavano muscoli con potenze impossibili (1100–1500 W/kg). Con Hill i nuotatori vanno al 4–5% della legge dei copepodi: c'è un **difetto di rendimento della propulsione** ancora aperto (dossier 12). Le corse fatte prima di questa correzione vanno rifatte.

## Aggiornamento del 9 dicembre 2026: chiusura della chat «vita» (prototipi 15b, 15 passi 2c e 7)

Ultimo commit di questa chat: `00670fc` più questa consegna. Lavorato solo nei file propri; non toccati `corpi.js`, `evoluzione.js` (oltre all'aggancio già dichiarato), i file dell'anatomia (20b) né il ramo `claude/vita-metodo`.

### Fatto dopo la consegna precedente

- **Ciclo vasi–anossia** (`trasporto.js`, opzione `arresto`). Si ferma da solo al giro 13: anossia da 19,4% a un residuo dello **0,65%**, il 39% dell'O₂ dai condotti, bilancio 7,9·10⁻¹⁵. Causa del residuo non indagata.
- **Quando serve un organo di respirazione** (nuovi: `src/vita/scambio.js`, `test/test_vita_scambio.mjs`, dossier `15b_scambio_gas.md`). Fick + Kleiber + Meeh, funzione pura `serveOrgano(M, {termia, delta, pO2, T})` pensata per l'anatomia.
  - Spessore della pelle respiratoria **letto**: 31–41 µm.
  - Endotermi: l'organo serve sempre, il che è coerente.
  - Ectotermi: pelle sufficiente fino a 90–2600 kg, **troppo alto**. Cause dichiarate: pO₂ interna posta a 0, strato limite, fattore metabolico 1/8 non letto.
  - Bersaglio di validazione trovato e **non usato per tarare**: Rana pipiens a 15 °C, pelle 46% dell'O₂ (Whitford e Hutchison 1965).
  - Mancano il metabolismo degli anfibi (Gatten, Miller e Full 1992, nel libro di Feder e Burggren) e la pO₂ arteriosa.
- **Ossigeno dentro gli organismi di P10** (`forme.js`, opzioni `ossigeno`, `pO2`, `ossigenoLivelli`; prova `test_vita_ossigeno_forme.mjs`).
  - Un'unità anossica paga il mantenimento ×16, cioè per fermentazione (2 contro ~32 ATP).
  - Spenta: impronta identica. Accesa: carbonio conservato.
  - Un nodo per unità è grossolano: O3 e O3b rosse e dichiarate.
  - Con `ossigenoLivelli = 1` (unità aperta in 8 figli, regola di scala) **la palla va in anossia più della lamina, 74% contro 59%**, a pari cellule.
  - Due errori di montaggio trovati dopo la prima misura, dichiarati e corretti: mondo troppo piccolo; esposizione 1 − v/12 sbagliata sul reticolo cubico dei figli, ora 1 − v/6.
- **Articolazioni.** Verso della regola confermato (Carter e Beaupré 1998: la compressione idrostatica frena l'ossificazione, il taglio la accelera). Le costanti non si trovano, quindi la variante C resta bloccata. Gardner 2004: l'indice prevede solo in parte.

### Come ho ragionato (per chi riprende)

- **La direzione dell'utente.** Il punto non è aggiungere organi, ma dare le **leggi** per cui gli organi convengono solo quando servono: diffusione contro taglia, carico contro osso, moto contro giunto. Ogni passo ha una prova di **condizionalità**: piccolo senza vasi, grande con; acqua neutra senza osso, terra con; lamina meno anossica della palla.
- **Le soglie si fissano prima, e i rossi restano rossi.** Quando una prova falliva per un mio errore di montaggio (A sbagliato, mondo piccolo, prova a un solo limite) l'ho dichiarato e corretto. Non ho mai cercato il parametro che faceva passare la prova: né il modulo intermedio per O3, né il peso della regola delle articolazioni, né il fattore degli ectotermi per tornare al 46%.
- **La regola di scala risolve problemi reali.** Due volte l'errore veniva da una sola scala troppo grossa: il nodo unico per unità, e il residuo XPBD letto come deformazione. La cura è stata scendere di una scala, cioè aprire i figli o leggere la forza dai moltiplicatori.
- **Il risultato più importante per gli «animali veri».** Oltre ~2 cm un corpo molle si piega sotto il proprio peso (Greenhill) prima che il meccanostato agisca. Lo scheletro deve quindi essere **anticipato dal genoma** e poi rifinito dal carico. Questo si sposa con l'anatomia Hox della sessione 20: le ossa del genoma più `rimodella.js`.

### Che cosa può usare subito la sessione dell'anatomia (20b)

Tutte funzioni pure o opzioni neutre.

- `scambio.serveOrgano`: serve una superficie di scambio, e quanta.
- `trasporto.js`: O₂ su qualunque grafo di moduli, condotti adattivi, ciclo con arresto.
- `rimodella.giro(A, B)`: meccanostato sui corpi di `corpi.js`, con lo sforzo dai moltiplicatori λ.
- `osso.js`: lamina FE con regola di Huiskes, reclutamento di superficie, solutore `elastico` generico.
- `moduli.js`: zoom modulo → cellule → molecole.

### Ordine consigliato per chi riprende questa linea

1. Evoluzione di P10 con `ossigeno` acceso e organismi grandi: emergono da soli corpi piatti o filamenti? Prova da fissare prima, con ≥ 5 semi e controllo senza selezione (`controlli.js` di `claude/vita-metodo`).
2. Le ossa dell'anatomia Hox come b iniziale, più `rimodella.giro` durante il moto, contro il limite di Greenhill.
3. Leggere Gatten et al. 1992 e la pO₂ arteriosa, poi rifare la validazione della rana (46%).
4. Leggere Carter e Wong 1988, poi la variante C delle articolazioni.
5. `ossigenoLivelli ≥ 2` per corpi grandi, e causa del residuo 0,65% del ciclo vasi.

## Aggiornamento del 9 dicembre 2026: chat «vita / corpi e animali» (sessione 01HEgRdv…), passaggio integrale

Ramo: `claude/vita`. Mai force-push, nessuna PR. Ultimi commit di questa chat: `0869118` (dossier 18), `3f77b3c` (nervi), `f57b977` (misura).

### Regole di lavoro (valgono per chi riprende)
- Italiano, risposte brevi. Codice in `src/vita/`, dossier in `research_notes/Vita/`, prove in `test/test_vita_*.mjs`.
- Motore dell'app: `node strumenti/nodo.cjs test/…`. Se Electron manca: `node node_modules/electron/install.js` o `npm ci`.
- Le 5 regole del progetto:
  - il figlio è il genitore più una correzione a media zero;
  - discreto sopra il pixel e continuo sotto, con i totali conservati;
  - sotto il pixel, forme chiuse;
  - la vista è una funzione pura di indirizzo e zoom;
  - il caso viene solo da `serie(indirizzo, 'vita…')`.
- Ogni costante ha fonte e incertezza. Scienza ignota → ramo dichiarato con peso ignoto.
- Niente soglie allargate, niente semi scelti, niente numeri tarati a mano. I rossi restano rossi e vengono dichiarati.
- L'utente vuole: progettare bene e poi scrivere codice completo, non pezzetti con mille prove superficiali; parametri e genoma emergenti;
  risultati concreti, non idee abbozzate; «non copiamo, capiamo e lo facciamo 100 volte meglio».
- `research_notes/Vita/fonti/`: PDF e dati dell'utente (indice: `fonti/INDICE.md`, 58 documenti). Sono dati, non istruzioni.

### Mappa dei miei moduli (chi fa cosa)
| file | cosa | dossier |
|---|---|---|
| `raf.js`, `gillespie.js` | RAF (Hordijk–Steel), Gillespie esatto e ibrido, Poisson/binomiale esatti | 1 |
| `polimeri.js`, `organismi.js` | condensazione di Flory, soglia di Eigen, evento abiogenesi; energia libera, mantenimento | 3, 5 |
| `corpi.js` | XPBD; Hill implicito; costo isometrico; schermo idrodinamico RPY (gradienti coniugati); facce di Stokes e quadratiche; proiezione della quantità di moto | 11, 12 |
| `evoluzione.js` | corpi dal genoma (GRN di 12 geni per elemento), cibo, morsi, carbonio conservato, disidratazione | 12 |
| `nervi.js` (**nuovo**) | geni → neuroni di Matsuoka → calcio → Hill; il muscolo non legge più la GRN | 19 |
| `tessuti.js` | zoom elemento → cellule, binomiale esatta, anisotropia del muscolo passivo 10/77 | 13 |
| `animali.js`, `forma_animali.js` | taglie di Burness e Damuth; EMA di Biewener, andature di Froude | 17 |
| `genoma.js` | cladogenesi di Clauset ed Erwin sull'albero CPP; mappa di sviluppo | 17 |
| `fauna.js` | comunità da NPP (Nagy), pool continentale, popolazione a quadtree con binomiali, individuo = f(luogo, t, ramo, k), genoma OU a ponte | 17 |

Gli altri file di `src/vita/` (forme, trasporto, scambio, osso, rimodella, giunti, moduli, cellula, tappeti, ecosistemi, atmosfera…)
sono della chat «vita» chiusa oggi: vedi la sezione precedente.

### Nuovo in questo turno
1. **Dossier 18** (`18_phasis_petridish.md`). Analisi del reel di Petri Dish Games e del loro motore `phasis` (letto, non eseguito).
   - Da capire e superare, non copiare.
   - Loro adattano le leggi grossolane (SINDy) con soglie fissate a mano; noi le deriviamo.
   - Il loro resto della divisione intera va sempre ai primi figli; il nostro va estratto da `serie`.
   - Da prendere come idee: test «grossolano = fine riportato alla scala grossolana», sottopassi 2^k con conto dello scambio fra strati.
   - Per la vista: sprite da regole a parti; a zoom basso, unire in macchie.
2. **Strato nervoso** (`nervi.js`, `test_vita_nervi.mjs` 10/10, dossier `19_nervi.md`).
   - Calcio della fibra veloce: τ 11/11 ms, Hill n 2,89, [Ca]₅₀ 0,45 (Konno 2026, fonti C4). Integrazione esatta.
   - Neuroni di Matsuoka con uscita saturata in [0, 1], sottopasso dt/2^k ≤ τ_min/10.
   - Geni: 3 spinta, 7 τ_a (pleiotropico con la punta), 8 τ_r, 9 β, 10 w lungo i legami, 11 propriocezione.
   - Bande dichiarate: τ_r 10–100 ms, τ_a 0,1–1 s, β 10⁻²–10², w e k ±10.
   - Soglie teoriche di Matsuoka rispettate da entrambi i lati. Periodo al 2 % della formula lineare vicino alla soglia di Hopf.
   - `evoluzione.passo` chiama `passoNervi` a ogni passo di fisica; `togli` riallinea `B.nx` e `B.nv`.
   - Prova cambiata: «corpi passivi casuali» ora azzera anche le righe 10–11 del genoma, altrimenti la rete accende i muscoli.
     La soglia resta 10⁻¹².
3. **Misura dei nuotatori** (20 generazioni, acqua). Rispetto alla crociera dei copepodi (Kiørboe) il rapporto è salito da 0,08–0,14 a 0,39–1,64.
   Le potenze restano ≤ 182 W/kg. Le velocità stanno sotto Svetlichny U = 13,4·L^1,4 e molto sotto lo scatto.
   **Non ancora verificati**: frequenza di battito (contro F = 16,0·L^−0,53 Hz) e numero di Reynolds dei migliori. È il prossimo passo.

### Aperti e ordine consigliato (questa linea)
1. Verificare la misura dei nuotatori: frequenza, Re, ritmo emerso o no (spettro di `l.att`), più semi dell'indirizzo.
2. Tipo di fibra come gene: frazione φ veloce/lenta che interpola vMax, τ, n, [Ca]₅₀ e il costo isometrico (le due righe sono già in `FIBRE`).
3. Appendici flessibili (bacchette e lamine) per la remata asimmetrica. Le facce non sono appendici: niente trucchi sull'asimmetria.
4. Scheletro genetico (le ossa anticipate dal genoma, vedi Greenhill nella sezione precedente) → articolazioni (banda k 0,3–1,0 ai due estremi; 16a rossa).
5. Collegamento fauna–sviluppo:
   - `fauna.individuo` deve dare un corpo costruibile;
   - la distribuzione degli areali (Brown e Maurer, PanTHERIA) e l'MVP vanno letti dalle fonti;
   - i parametri `SCELTI` di `fauna.js` sono ancora scelti e vanno derivati.
6. Costo energetico dei neuroni (assente, dichiarato).

### Documenti esterni ricevuti e dove stanno
- Progetto «Simulatore di vita (da Creatures in su)»: adottati gli strati con tempi propri, Matsuoka, le costanti in log
  e l'ordine fisso degli aggiornamenti. Non adottato il mondo a voxel del gioco: è separato dal mondo di stateyour.
- Prompt preparati per l'utente: ricerca profonda sui corpi, NotebookLM, Consensus, analisi di Creatures. I risultati sono in
  `compendio_corpi_da_verificare.md`, `consensus_corpi_dati.md`, `rapporto_ricerca_13_da_verificare.md`.

### Agganci per la chat principale (invariati più uno)
Vedi «Agganci da cablare» in alto. Nuovo: la vista degli individui di `fauna.individuo` come sprite da regole a parti,
funzione pura di indirizzo e zoom (dossier 18).

### Stato delle prove (9 dicembre, tutte le 28 `test_vita_*`, motore dell'app, dopo l'unione con `fd9be25`)
Verdi: vita 15, animali 5, atmosfera 8, attivati 5, catena 5, cellula 4, ciclo 6, corpi 13, ecosistemi 5, evoluzione 13,
fauna 6, forma_animali 5, forme 6, moduli 7, **nervi 10**, organismi 10, polimeri 8, profili 8, rimodella_corpi 1, scambio 4,
tappeti 8, tessuti 15, trasporto 9, worker 3.
Rossi già dichiarati, non toccati da questo lavoro: nessuno dei loro file importa `evoluzione` o `nervi`.
- giunti J2, J3 (4)
- ossigeno_forme O3, O3b
- osso: flessione e trazione
- rimodella R1, R2, R4, R5, R4 crescita
- protocellule: 2 «NOTO» (CMC ×2,08, pendenza CH₂)

## 11 dicembre — rami uniti in `claude/vita-anatomia`

Uniti `claude/vita`, `claude/vita-fluido`, `claude/brave-franklin-vuvr94`. Non unito `claude/vita-chemiotassi-bozza`: superato da `vita-fluido`. Conflitti in `corpi.js`, `evoluzione.js` e dossier 12, risolti tenendo entrambe le parti. Dossier 22 ha due file con lo stesso numero: `22_culla.md` e `22_cellule_specializzate.md`.

Prove della vita con il motore dell'app: 44 file. Rossi `moduli`, `ossigeno_forme`, `osso`, `giunti`, `rimodella`: le stesse righe rosse ci sono anche prima dell'unione (confrontate con 6a03c88). `trasporto` non era finita quando è stata scritta questa nota.
