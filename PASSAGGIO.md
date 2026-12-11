# Passaggio di consegne: stateyour

Questa pagina serve a chi riprende il progetto da zero, persona o agente. Dice dove sta tutto, quali regole valgono e a che punto è il lavoro.

## Che cos'è
- **L'app.** È scritta in Electron e JavaScript e mostra un universo procedurale con zoom continuo dal cosmo alla scala quantistica. Lì lo zoom finisce.
- **Le scale attraversate.** Cosmo, ragnatela, galassie, stelle, dischi e pianeti; poi interno, crosta, clima, mare, suolo e pori; poi grani, molecole e atomi; infine i quanti.
- **Come è calcolata.** Solo dove si guarda, e in modo deterministico per indirizzo: lo stesso indirizzo dà sempre lo stesso mondo.
- **Il principio.** Tutto deve emergere da leggi fisiche con fonte (autore e anno nel commento), senza numeri o regole messi a mano.
- **Lingua.** Testi, commenti e nomi sono in italiano.

## Dove sta
- **Repository:** `Artismi/stateyour`, ramo di lavoro `claude/nice-galileo-diiwk4`.
- **Il simulatore di pattern «Cristallo»,** messo da parte: ramo `claude/pattern-cristallo`.
- **Il generatore di pattern** è separato dall'app, nella cartella `pattern/`, con le sue prove e il suo `LEGGIMI.md`.

## Da leggere prima di tutto
1. `README.md`: che cosa fa l'app e come si avvia.
2. `PROGETTO_VISORE.md`: l'interfaccia, cioè il «visore B» in `src/visore/`.
3. `reports/Generatore multiscala più emergente e fluido.md`: il rapporto di nove gruppi di esperti, con le cinque regole comuni a tutte le scale e 25 azioni in ordine. È la guida tecnica principale.
4. `reports/Numeri a mano da togliere.md` (con il `.csv`): i numeri ancora messi a mano, i più influenti e il piano a gruppi per toglierli.
5. `lavori_in_sospeso/LEGGIMI.md`: i lavori iniziati e non applicati.
6. Gli altri rapporti in `reports/` e le note di ricerca in `research_notes/` sono materiale di approfondimento per scala.

## Le cinque regole comuni
1. Il figlio è il padre più una correzione a media nulla (`src/camera/eredita.js`: `ottava`, `discendi`).
2. Sopra il pixel si disegnano gli oggetti uno per uno, sotto il pixel resta il continuo, e il totale si conserva (`separa`, `pesoDiscreto`).
3. Per ciò che sta sotto il pixel si usano integrali in forma chiusa.
4. La vista è funzione pura di indirizzo e zoom.
5. Ogni fenomeno ha la sua serie di numeri casuali con un nome (`serie(indirizzo, nome)`, sul generatore Threefry di `eventi.js`).

## Come si prova
- **Prove veloci:** `npm test`.
- **Prove lente:** `npm run test:lenti` (gli anelli, circa 8 minuti).
- **La vista:** `npm run vista` (il 3D nel navigatore, circa 11 minuti con la grafica emulata).
- **Lanciare con il motore dell'app.** Tutto va lanciato con lo stesso motore JavaScript dell'app: `node strumenti/nodo.cjs …`; gli script di `package.json` lo fanno già. Il motore di node e quello di Electron differiscono nell'ultima cifra di alcune funzioni matematiche, e il clima amplifica lo scarto.
- **Gli strumenti di misura** stanno in `strumenti/misure/` (vedi `LEGGIMI.md` lì):
  - `npm run giro` e `npm run giro:rapido`: lo zoom scriptato, che conta vuoti, salti, macchie, barre e differenze tra andata e ritorno;
  - `npm run padri`: controlla che il figlio abbia la media del padre;
  - `npm run numeri`: conta i numeri senza fonte;
  - `sensibilita.mjs`: quanto ogni numero sposta i risultati.
- **Le regole di lavoro:**
  - mai allargare le soglie delle prove;
  - mai scegliere semi fortunati;
  - mai tarare numeri a mano.

  Le uniche eccezioni sono quelle decise esplicitamente dall'utente, e sono scritte nei commenti delle prove.

## Lo zip per Windows
- **Come si crea:** si crea un worktree della versione da pacchettizzare, poi si lancia `npx electron-builder --win zip --x64 -c.win.signAndEditExecutable=false`.
- **Dove esce:** in `dist/stateyour-0.1.0-win.zip`.
- **Cosa esclude:** `pattern/`, cioè il generatore di pattern.

## Il pianeta d'avvio
- **Il numero attuale:** 309721 (galassia 0, stella 1613, pianeta 2).
- **Il criterio,** scritto in `src/camera/laboratorio.js`: il primo pianeta roccioso di 0,5–2 masse terrestri con acqua liquida, aria tra 0,5 e 3 bar, terre tra il 20% e il 50%, temperatura media tra 0 e 25 °C, attorno a una stella tra 0,7 e 1,2 masse solari.
- **Quando va riscelto.** Un piccolo cambio a monte (galassie, disco, costanti) cambia quale pianeta sta a quell'indirizzo. Allora il numero va cercato di nuovo con lo stesso criterio.

## Lo stato (novembre 2026)
**Fatto in questo giro:**
- **Visore:** occhio umano, strumenti (amplificatore di luce L, falsi colori della temperatura K), schede per galassia e cosmo, pulsanti della finestra, tasto F.
- **Galassie:** niente più barra nera, polvere integrata esatta, ragnatela.
- **Mare:** senza piastrelle, con vortici e colore spettrale.
- **Terre:** rilievo dalla tettonica nel tempo e delaminazione.
- **Sali del mare:** corretti a monte.
- **Urti giganti:** modello di Kimura 2025.
- **Costanti:** CODATA a precisione piena.
- **Sistemi pigri:** i pianeti si calcolano solo quando si guardano.
- **Prove:** passano tutte e 45 col motore dell'app.

**Il giudizio dell'utente dopo la prova su Windows:** a tutte le scale restano artefatti e disturbi, problemi di messa a fuoco e modelli di qualità disomogenea; muoversi nel 3D è difficile; tornare indietro e poi avanti con lo zoom è difficile; la navigazione è labirintica.

**Lavori aperti, in ordine di importanza:**
1. **Navigazione reversibile alla Google Earth.** La rotella cambia solo la scala, verso il punto sotto il cursore, senza bersagli scelti dall'app; le stesse regole valgono in tutte le viste. È iniziata in `lavori_in_sospeso/navigazione/`.
2. **Nitidezza.** Pixel del dispositivo (ridimensionamento di Windows), risoluzione dei contenuti pari a quella dello schermo, filtri, scintillio, dissolvenze. È iniziata in `lavori_in_sospeso/nitidezza/`.
3. **Omogeneità della rappresentazione tra le scale.**
4. **Funzioni matematiche in JavaScript puro**, per avere gli stessi bit su ogni motore e su ogni versione.
5. **Acqua dei pianeti interni, ossidazione e super-Terre vicine:** in `lavori_in_sospeso/`, richiede fisica nuova.
6. **Mare e crosta della Terra di prova:** fiumi circa 8 volte poveri di sali, continenti circa 1,4 volte il vero.
7. **Ellittiche:** il centro è troppo ricco di metalli.
8. **Numeri a mano:** circa 5.600, da togliere a gruppi secondo il rapporto.

## Aggiornamento del 5 dicembre 2026

### Il pianeta d'avvio
Il pianeta d'avvio è il **309721**: galassia 0, stella 1613, pianeta 2. Il criterio, scritto in `src/camera/laboratorio.js`, chiede anche una massa tra 0,5 e 2 volte la Terra.

### Le prove
Le prove si lanciano col motore dell'app, cioè il V8 di Electron: `node strumenti/nodo.cjs …`. Tutte e 45 passavano sul commit c7b67c9, con `npm test`, `npm run vista` e `npm run test:lenti` per gli anelli.

### La scala molecolare (ramo `claude/nice-galileo-diiwk4`)
- **Atlante molecolare**, in `src/molecole_pdb/`, dal menu ≡ → Lo spazio:
  - `pdb.js` legge mmCIF e PDB;
  - `resa.js` disegna sfere impostore con ombra ambientale (AO);
  - `anm.js` calcola i moti della rete elastica;
  - `costruttore.js` costruisce il 3D di qualunque grafo, con openchemlib (BSD) e MMFF94s;
  - `fonti.js` apre PubChem, PDB, CCD, COD, AlphaFold DB, ESMFold e un motore locale (Boltz o ColabFold);
  - `sequenza.js` costruisce proteine e B-DNA da una sequenza;
  - il pulsante «specie dell'universo» elenca le molecole della rete chimica del punto.
- **Bagno molecolare pieno**, `bagno*.js`, `vista_pieno.js`, `minerali_celle.js`:
  - la scena dei nanometri è funzione del luogo: fasi, composizione, densità, minerali, pori, moto termico;
  - è generata a celle per indirizzo, senza scatola;
  - il colore è preso dal materiale sopra, con ΔE uguale a 0 da lontano.
- **La resa (fatta):** ogni elemento ha tono e chiarezza suoi attorno al colore del materiale sopra (la media resta esatta, guadagno per canale); taglio per molecola; chiaroscuro, AO dallo schermo normalizzata, contorni alla Illustrate per molecola, nebbia; ioni in risalto col guscio d'idratazione tinto; raggi degli ioni sciolti dalla superficie a 0,001 u.a. (`quanti.js densitaAtomo`), Shannon nei cristalli; etichette e legenda col tasto I. Foto prima/dopo in `prove/bagno_resa/`.
- **Le scale da vicino (fatte, `densita_resa.js`, `vista_pieno.js`):** il solido è anche un campo, la somma di Fourier sul reticolo reciproco (fattori di forma dalla densità di `quanti.js`, 160 termini) filtrata al pixel e integrata in profondità: da lontano il colore medio, a 10–30 nm le frange dei piani, poi gli atomi; fusione campo→sfere per diametro a schermo (20–60 px) con la luce conservata (immagine di riferimento e guadagno per canale dalle mipmap); ai confini di grano il reticolo ruota. Legami a bastoncino da 6 a 2 nm (raggi covalenti di Cordero, lunghezze vere). Da 400 a 250 pm la densità della promolecola nel piano del bersaglio con la luce di `laboratorio.js densitaQuanti`; la rotella sotto 1 nm aggancia l'atomo più vicino, che è quello che apre la scala quantistica. Profondità di campo facoltativa (Impostazioni). Ogni fase ha media = colore di sopra. Il mare: Na⁺ > Cl⁻ è la composizione vera (solfati e bicarbonati bilanciano); le celle ora si riempiono a unità neutre (`unitaNeutre`), carica netta zero. Prove: `test/test_bagno_resa.mjs`; misure e foto in `prove/bagno_resa2/` (`foto.mjs`): ΔE dalla finestra di sopra a 300/30/10 nm 0,00/0,17/1,85 (mare) e 0,00/0,24/0,45 (ematite); discesa a scatti di rotella da 100 nm a 95 pm: salto del colore medio ≤ 4,1, giro ≤ 3,4 % nella roccia e ≤ 19,0 % nel mare (a 823 pm, dove la rotella aggancia l'atomo), nessun salto. (Il 20,6 % a 11,5 nm aveva una causa: il piano di taglio stava all'8 % della distanza e a ogni scatto scivolava nel mezzo, togliendo le molecole davanti — fra 12 e 8 nm cambiava il 20 % dello schermo a ogni scatto; ora sta fermo 3 Å davanti al bersaglio, e lì cambia meno dell'1 %.)
  - **Da fare:** la densità è una fetta piana, non un ray-marching 3D; la nube di elettroni ha poco contrasto a 200 pm perché usa la stessa luce della scala quantistica (fasce per decade); il campo di Fourier vale solo per i solidi con reticolo (non per i fluidi); la grana del liquido attorno a 10 nm sta sulla soglia del giro.

### Il tempo come coordinata (decisione dell'utente)
Il tempo diventa una coordinata come lo spazio, e così le realtà alternative: la vista diventa f(indirizzo, zoom, t, ramo).
- **Ogni istante si raggiunge saltandoci,** fotogramma per fotogramma. L'animazione resta attivabile, ma costa.
- **Il visore avrà** un righello del tempo e un selettore del ramo, cioè le realtà alternative, usando i «pianeti paralleli» e le bolle che ci sono già.
- **Fatto (6 dicembre):** menu ≡ → «Il tempo» (`src/visore/tempo.js`): l'istante a parole e scritto esatto (s:fs), un fotogramma avanti e indietro (il passo è quanto la velocità scelta percorre in un secondo vero), il salto a un istante scritto («−3 ore», «1e9 anni», «300 fs», «s:fs»), l'animazione come interruttore, e i rami visti (si passa dall'uno all'altro nello stesso luogo e istante) più «un ramo nuovo». Un solo «quando» per tutte le viste (`src/tempo/quando.js`): lo spazio 3D e il bagno ne sono la fonte quando sono montati; il bagno parte dall'istante del mondo e glielo ridà uscendo. La bolla scritta porta l'istante esatto (campo `s`) oltre ai rami.

### Il ramo `claude/dinamica-reversibile` (lavoro di un'altra chat, nato da fb89165)
- **Documento di riferimento:** `PROGETTO_DINAMICA.md`, nella radice di quel ramo.
- **Le note di ricerca** sono in `research_notes/Piste della simulazione fisica/`.
- **I tre regimi del tempo:**
  - A, forma chiusa in t: orbite, maree, onde, agitazione termica;
  - B, campione dell'equilibrio per indirizzo ed epoca: il bagno, i grani, la turbolenza da spettro;
  - C, dinamica locale reversibile a finestre, con un integratore a interi (Levesque e Verlet 1993).
- **Già fatto su quel ramo:**
  - acqua mW con ioni Na⁺ e Cl⁻ in dinamica vera, reversibile bit per bit;
  - il bagno come funzione del tempo τ, con tasti per pausa, velocità e marcia indietro;
  - moto in forma chiusa (Rice 1944; Uhlenbeck e Ornstein);
  - gas da Chapman–Enskog;
  - solidi da Debye elastico (Anderson 1963).

  Le sue prove passano in node 22; quella col V8 di Electron non è ancora fatta.
- **Conflitti possibili nell'unione** con questo ramo: `bagno_pieno.js`, `bagno_pieno.worker.js`, `vista_pieno.js`. Gli stessi file li tocca anche il lavoro sospeso sulla resa: conviene **unire prima il ramo della dinamica**, poi rifare la resa sopra.
- **Le sue questioni aperte:**
  - salti visibili ai confini delle finestre di 20 ps e nei gas al bordo del cubo;
  - gli altri ioni del mare (manca una fonte mW);
  - forze in WebAssembly;
  - collegare `tempoMondo` (fatto: `src/tempo/quando.js`);
  - grani e frane con un motore deterministico (Box2D v3 o Jolt in WASM);
  - MPM su GPU con atomiche intere;
  - raccordo fra scale con HMM.
- **La vita:** chimica → reti autocatalitiche (RAF) → protocellule. Lenia e Particle Life sono escluse.

### Ordine consigliato per ripartire
1. Unire `claude/dinamica-reversibile` in `claude/nice-galileo-diiwk4`. Risolvere i 3 conflitti e far girare le prove col motore dell'app.
2. Finire la **resa comprensibile del bagno**, partendo dal diff sospeso e dall'obiettivo sopra.
3. Collegare il **tempo come coordinata** all'app: righello del tempo, salti tra istanti, regimi A, B e C, ramo delle realtà alternative.
4. Poi la navigazione reversibile e la nitidezza (lavori aperti 1 e 2 sopra), che l'utente ha segnalato come problemi principali dopo la prova su Windows.

### Ricerche fatte in quest'ultimo tratto
- `research_notes/Tecnologie del sito ijep studio/`: iJEP Studio è uno studio di animazione molecolare (Boston). Il sito è un semplice Squarespace, senza WebGL. Il riferimento utile sono i loro video: strutture vere dal PDB rese in modo cinematografico.

## Stato in corso (5 dicembre 2026, prima del compact)
- **Ramo principale:** `claude/nice-galileo-diiwk4`. L'ultima resa delle molecole è il commit 9af7cf6: elementi distinguibili, raggi a 0,001 u.a., luce, AO, contorni, nebbia, etichette col tasto I.
- **Agente in corso, copia `/home/user/sy-mol2`, ramo locale `sy-mol2`.** Sta facendo:
  - frange del reticolo da 10 a 30 nm con la somma di Fourier filtrata al pixel;
  - densità elettronica sotto ~300 pm;
  - legami a bastoncino sotto 2 nm e profondità di campo facoltativa;
  - correzione del rapporto Na⁺/Cl⁻ nel mare.

  Le foto vanno in `prove/bagno_resa2/`.
- **Da unire dopo quell'agente: la consegna 0 dell'altra chat.** Ramo `claude/dinamica-reversibile`, commit 195d02f e dab6034. Va unita nel ramo principale.
  - Il suo ramo non contiene 9af7cf6.
  - Conflitti attesi in `bagno_pieno.js`, `bagno_pieno.worker.js` e `vista_pieno.js`: tenere la resa del principale e la dinamica dietro agganci minimi in `src/dinamica/`.
  - Poi prove col motore dell'app: `node strumenti/nodo.cjs`, le 45 più le 9 della dinamica.
  - Poi dire all'altra chat che può rifare il rebase.
- **L'altra chat** (un altro account dell'utente, avanguardia di ricerca e sviluppo) segue `INCARICO_RICERCA_SVILUPPO.md`, con il metodo in profondità e un dossier in `research_notes/Ricerca e sviluppo/`. Ora fa il compito 1, il tempo come coordinata, in `src/dinamica/` e `src/tempo/`. Non tocca i tre file del bagno finché non le consegno il principale aggiornato.
- **Preferenze dell'utente:**
  - pochi token: niente prove ridondanti, rapporti brevi;
  - ricerca profonda e dettagliata, non generica;
  - zip solo a giro pulito;
  - le soglie si cambiano solo con il suo consenso esplicito.
