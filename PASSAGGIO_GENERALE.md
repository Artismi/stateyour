# Passaggio di consegne generale (11 dicembre 2026)

Per chi riprende tutto da zero, persona o agente. Il documento dice che cosa sta facendo l'utente, dove sta ogni pezzo, quali regole valgono e che cosa è aperto. Lo stato dei rami è stato letto su GitHub l'11 dicembre. **Le prove non sono state rilanciate per scrivere questo documento**: dove si parla di prove, è quello che dicono le consegne delle singole chat.

I documenti di dettaglio restano quelli già esistenti e sono citati sotto. Questo li collega.

---

## 1. I progetti in corso

| Progetto | Dove | Che cos'è |
|---|---|---|
| **stateyour** | `Artismi/stateyour` | L'universo procedurale con zoom continuo dal cosmo ai quanti, e la vita che ci emerge dentro. È il progetto principale. |
| **LumixGX80Lab** | `Artismi/stateyour`, ramo `claude/busy-keller-2lltn9`, cartella `LumixGX80Lab/` | Un'app Android, separata da stateyour anche se sta nello stesso repository. Controlla via Wi-Fi una Lumix GX80 e una Sony a6000 per fare esposizioni «dipinte». Il suo passaggio di consegne è in `LumixGX80Lab/HANDOFF.md`, su quel ramo. |
| **Copibolo** (artista-osservatore e mader) | repository `artista-osservatore` e `mader` | Un artista che disegna invece di tagliare e cucire. Fotografa anche stateyour da fuori. **Questi repository non sono raggiungibili da questa sessione**: quello che segue viene dai messaggi incollati dall'utente, non è verificato qui. |

---

## 2. Le regole che valgono ovunque

- **Leggi fisiche con fonte**, cioè autore e anno nel commento. Niente numeri o regole messi a mano. Un numero senza fonte si dichiara «libero» o si tiene come banda.
- **Determinismo per indirizzo:** lo stesso indirizzo dà sempre lo stesso mondo. Il caso viene solo da `serie(indirizzo, nome)`, sul generatore Threefry di `eventi.js`.
- **Le cinque regole comuni** (in `PASSAGGIO.md`): il figlio è il padre più una correzione a media nulla; sopra il pixel gli oggetti, sotto il continuo, con il totale conservato; integrali in forma chiusa sotto il pixel; la vista come funzione pura di indirizzo, zoom, tempo e ramo; una serie casuale con un nome per ogni fenomeno.
- **Prove:**
  - le soglie si fissano prima di misurare e non si allargano mai;
  - niente semi scelti: i semi si prendono in fila;
  - una correzione della prova o della derivazione si dichiara;
  - le uniche eccezioni sono quelle decise esplicitamente dall'utente.
- **Si lancia tutto col motore dell'app**, il V8 di Electron: `node strumenti/nodo.cjs …`. Node ed Electron differiscono nell'ultima cifra di alcune funzioni matematiche.
- **Fonti marcate** [letto], [a memoria] o [misurato]. Per i dossier vale il metodo «profondità, non superficie» di `INCARICO_RICERCA_SVILUPPO.md`.
- **Lingua:** testi, commenti e nomi in italiano.
- **Preferenze dell'utente:**
  - pochi token: resoconti brevi, niente prove ridondanti;
  - ricerca profonda e dettagliata, non generica;
  - lo zip per Windows solo a giro di prove pulito;
  - nessun merge su un ramo «di produzione» senza un sì esplicito. «Mettilo su main» non significa «vai live».
- **Le serie lunghe** si lanciano con `setsid nohup … &`, perché i lavori in background vengono fermati dopo due ore.

---

## 3. stateyour: i rami

Il ramo principale del coordinamento è **`claude/nice-galileo-diiwk4`**, fermo a `caaef37` (8 dicembre). Questa sessione lavora su `claude/determined-pascal-lnu0cm`, partito dallo stesso commit.

| Ramo | Ultimo commit | Rispetto al principale | Contenuto |
|---|---|---|---|
| `claude/nice-galileo-diiwk4` | 8 dic | — | App, visore, camera, bagno molecolare, tempo come coordinata, rotella reversibile, chimica inorganica, vita fino al prototipo 11 (già unita), `PER_COPIBOLO.md`. |
| `claude/vita-anatomia` | 11 dic | +193, già aggiornato | **Il ramo più completo della vita.** Contiene già `claude/vita`, `claude/vita-fluido`, `claude/vita-metodo` e gran parte di `claude/brave-franklin-vuvr94`. Ultimo passo: Vita 24, passo 4 (ossa e nervi), aperto. |
| `claude/brave-franklin-vuvr94` | 11 dic | +180, già aggiornato | Cellule a scala molecolare e immagini: muscolo, fegato e glicogeno, sinapsi, osso, flagello, cheratina, tilacoidi; suolo 3D con microaggregati, macropori, batteri e microbioma. **Ha 11 commit non ancora in `vita-anatomia`**, gli ultimi su suolo e microbioma. |
| `claude/dinamica-reversibile` | 11 dic | +96, **indietro di 34** | L'avanguardia di ricerca e sviluppo. Terra solida (dossier 15), poi paesaggi: Dolomiti, Cervino, Grand Canyon, frane, blocchi, colore delle rocce dai minerali (USGS e Hapke). L'ultimo commit è un WIP. È partito da `a476e4f`, prima dell'unione della dinamica: non ha la vita né la chimica. |
| `claude/vita-chemiotassi-bozza` | 9 dic | — | La chemiotassi **non provata**, interrotta dal limite d'uso. In `vita-fluido` (e quindi in `vita-anatomia`) c'è una versione provata della stessa cosa: questo ramo si può lasciare. |
| `claude/vita`, `claude/vita-fluido`, `claude/vita-metodo` | 8–9 dic | — | Già tutti dentro `claude/vita-anatomia`. |
| `claude/pattern-cristallo` | 16 nov | messo da parte | Il simulatore di pattern «Cristallo». |
| `claude/command-lab`, `claude/busy-keller-2lltn9` | 6–8 dic | — | LumixGX80Lab: non è stateyour. |

### Ordine di unione consigliato (da fare solo con il sì dell'utente)

1. Unire in `claude/vita-anatomia` gli 11 commit mancanti di `claude/brave-franklin-vuvr94`.
2. Unire `claude/vita-anatomia` nel principale `claude/nice-galileo-diiwk4`. Poi rifare le prove della vita: il principale ha in `npm test` solo quelle fino al prototipo 11.
3. Far rifare il rebase di `claude/dinamica-reversibile` sul principale aggiornato, oppure unirlo dal coordinamento. Le regole di quel ramo dicono che l'unione la fa il coordinatore. I file da guardare sono `bagno_pieno.js`, `bagno_pieno.worker.js` e `vista_pieno.js`.
4. Rifare il giro completo col motore di Electron: `npm test`, `npm run test:lenti`, `npm run vista`. L'ultimo giro tutto verde certificato è quello del commit `28d492e` (65 prove).

---

## 4. stateyour: a che punto è ogni filone

### L'app (principale)
- Fatto: navigazione reversibile alla Google Earth in tutte le viste (`src/camera/navigazione.js`); pixel del dispositivo; tempo come coordinata con il selettore del tempo e dei rami (`src/visore/tempo.js`, `src/tempo/quando.js`); bagno molecolare pieno con le scale da vicino; speciazione acquosa con la banca di PHREEQC (`src/chimica/`).
- Aperto, dal giudizio dell'utente dopo la prova su Windows: omogeneità della rappresentazione fra le scale; funzioni matematiche in JavaScript puro, per avere gli stessi bit ovunque; i lavori sospesi in `lavori_in_sospeso/` (acqua dei pianeti interni, ossidazione, super-Terre); i circa 5.600 numeri a mano da togliere, secondo `reports/Numeri a mano da togliere.md`.
- Pianeta d'avvio: **309721** (galassia 0, stella 1613, pianeta 2). Va ricercato con lo stesso criterio se cambia qualcosa a monte.

### La vita (`claude/vita-anatomia`)
- Dalla chimica del luogo fino ai corpi: RAF, protocellule, tappeti microbici, ossigeno dell'atmosfera, ecosistemi, corpi dal genoma, tessuti fatti di cellule, ossigeno dentro gli organismi, muscoli dalle fonti, anatomia dal genoma (20a) e nella fisica (20b), grammatica dello sviluppo (21), cellule specializzate a scala molecolare (22), la creatura che caccia (24).
- Risultato da tenere a mente: nel confronto fra selezione e deriva (5 semi) **solo la velocità risulta selezionata**. Osso, denti, taglia e catture non si distinguono dalla deriva, e quindi non vanno chiamati adattamenti.
- Che cosa vuole l'utente: animali veri, al livello di Ecosystem, con tessuti di forma decisa dall'evoluzione e la pelle sopra. Non grumi di sfere.
- Aperto: Vita 24, passo 4, ossa e nervi (l'osso non nasce ancora); la ramificazione e l'arresto del glicogeno; il premio omeostatico alla flywire (GPL-3: va reimplementato, non copiato).
- Agganci al principale ancora da cablare: sono nove, elencati in `research_notes/Vita/CONSEGNA.md` (RAF in `molecole_rete`, clima e geologia, Nagarajan–Ruckenstein, tempo e rami, il livello «l'acqua della pozza» nella vista, il colore dei tappeti nel suolo).
- Documenti: `research_notes/Vita/CONSEGNA.md`, `research_notes/Vita/CONSEGNE_2026-12-09.md`, e `0_mappa.md` come indice dei dossier.

### Ricerca e sviluppo (`claude/dinamica-reversibile`)
- Moduli chiusi in `src/dinamica/`: reazioni nel bagno, indice di assemblaggio, Priority-Flood e D∞, sedimenti, carsismo, terra solida (flessione, versanti, conduzione, metamorfismo, lava, magma, ghiaccio, vento).
- Poi i paesaggi emergenti: Dolomiti (con il confronto con il LiDAR del Sassolungo a 2,5 m), Cervino (4 Ma di fiumi, poi ghiaccio di circo), Grand Canyon a 50 m, pieghe, frane, blocchi; e la resa fisica, con la visibilità del cielo e un prototipo WGSL.
- Aperto: prova **G3** della conduzione (116,88 km contro 116 ± 0,5); prove **I3 e I4** del ghiaccio, non concluse; raffreddamento della lava; facies ancora DEBOLI; velocità in CPU; dune non iniziate; il WIP «10 m» dell'ultimo commit.
- Documenti: `research_notes/Ricerca e sviluppo/PASSAGGIO_CONSEGNE.md` e `PROGETTO_DINAMICA.md`, su quel ramo.

---

## 5. Copibolo (artista-osservatore e mader), dai messaggi dell'utente

Non verificato da qui. Il documento completo è `PASSAGGIO-COGNIZIONE.md`, sul ramo `claude/cool-keller-f00qpb` di artista-osservatore.

- **L'idea:** disegnare e non tagliare e cucire; libertà totale; macchie sì, cerchi no; tavole fitte attorno a un concetto; la riunione per i reel; la musica con giudizio; il cavallo capito per concetto e per quello che fa; l'enciclopedia.
- **Dove sta:** il codice è sul ramo `biblioteca` di mader; l'enciclopedia sul ramo `enciclopedia` di mader, **non ancora unito**; le build sul ramo di lavoro di artista-osservatore. Niente su `main`.
- **Moduli:** sguardo, disegno a mano, schema, corpo, movimento, lessico ed enciclopedia, musica, riunione e montaggio.
- **Stato:** disegnare dal modello funziona. Leggere le immagini e riconoscere che cosa fa il cavallo è ancora debole.
- **L'enciclopedia ora descrive la forma di ogni nome**, dalle sezioni di Wikipedia su descrizione, morfologia e anatomia (13.345 voci), dal Wikizionario (17.601 nomi) e da quello che eredita dal genere più vicino. Questo passo l'ha fatto un'altra sessione senza che l'utente lo confermasse. Limiti: restano regole fisse («quadrupede → 4 zampe»); le misure hanno perso l'unità; luoghi e funzioni sono rumorosi; mancano i verbi come azioni del corpo («brucare: mangiare l'erba»). Le sue prove non sono state rilanciate da chi ha scritto il resoconto.
- **Prossimi passi:** i verbi dal Wikizionario; dal testo, i piani del corpo e le azioni; leggere le immagini partendo dall'azione, poi adattando il modello ai contorni; collegare riunione, musica e montaggio al giro.
- **Le prove dello scratchpad** di quella sessione non sono nei repository e spariranno: la prossima sessione le deve rifare.
- **Legame con stateyour:** `PER_COPIBOLO.md`, nella radice di questo repository, dice che cosa fotografare di stateyour e come.

---

## 6. Domande aperte per l'utente

1. **Copibolo:** unire il ramo `enciclopedia` di mader in `biblioteca`? Va prima rilanciata la sua prova.
2. **Copibolo:** l'utente ha incollato un reel di Instagram (`instagram.com/reel/DfhfvcvBC7g`) senza dire che cosa farne. Non è stato aperto: va chiesto se è un riferimento per lo stile, per la riunione dei reel o per altro.
3. **stateyour:** dare il via all'ordine di unione del §3 (vita-anatomia con brave-franklin, poi nel principale, poi la dinamica)?
4. **stateyour, vita:** la prova di `test_vita_corpi.mjs` sulla quantità di moto nel vuoto risulta risolta l'8 dicembre; va confermato che ora è in `npm test`.

---

## 7. Da leggere, in ordine

1. Questo file.
2. `PASSAGGIO.md`: le regole e la storia fino al 5 dicembre.
3. `README.md` e `PROGETTO_VISORE.md`: l'app e l'interfaccia.
4. `reports/Generatore multiscala più emergente e fluido.md` e `reports/Numeri a mano da togliere.md`: la guida tecnica.
5. Per il filone che si riprende: le consegne della vita o della ricerca e sviluppo (§4), oppure `LumixGX80Lab/HANDOFF.md`.
