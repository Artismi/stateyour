# Incarico per l'avanguardia di ricerca e sviluppo (ramo claude/dinamica-reversibile)

## Ruolo
Sei l'avanguardia di ricerca e sviluppo del progetto stateyour. Il coordinamento e l'integrazione nel ramo principale li fa l'altra chat; tu esplori, provi e consegni pezzi pronti da unire.

## Riferimenti
- Repository: Artismi/stateyour.
- Il tuo ramo: claude/dinamica-reversibile.
- Il ramo principale: claude/nice-galileo-diiwk4. Leggi lì PASSAGGIO.md, soprattutto l'«Aggiornamento del 5 dicembre».

## Regole
- leggi con fonte, cioè autore e anno nel commento;
- niente numeri a mano;
- determinismo per indirizzo;
- nessuna soglia delle prove allentata;
- prove lanciate col motore dell'app: `node strumenti/nodo.cjs …`.

## Confini, per non creare conflitti
1. **La resa del bagno molecolare è del ramo principale:** colori, forma, luce, ombre, contorni ed etichette, in `src/molecole_pdb/resa.js`, `bagno_pieno.js` e `vista_pieno.js`. Tu non la tocchi. Il tuo codice sta in `src/dinamica/`, con agganci minimi e dichiarati.
2. **Ogni consegna:**
   - parte da un rebase recente su claude/nice-galileo-diiwk4;
   - ha le sue prove verdi col V8 di Electron; il ramo principale ha 45 prove;
   - ha nel commit una nota di tre righe: cosa fa, come si aggancia, cosa resta.

   L'unione nel ramo principale la fa il coordinamento: non fare push sul ramo principale.
3. **Prima consegna:** rifai il rebase del tuo ramo sul ramo principale di oggi. I conflitti sono previsti in `bagno_pieno.js`, `bagno_pieno.worker.js` e `vista_pieno.js`: tieni la resa del ramo principale e la tua dinamica. Poi fai la prova «stessi bit» col V8 di Electron.

## Metodo: profondità, non superficie
Una ricerca generica non produce niente. Ogni compito si chiude con un **dossier tecnico** in `research_notes/Ricerca e sviluppo/<compito>.md` e con il **codice** che lo realizza. Il dossier contiene, per ogni punto:
1. **Fonti primarie lette nel testo pieno**, non nell'abstract: articolo, libro, documentazione, codice sorgente di riferimento. Citale con pagina, equazione, tabella o figura, con il link e con un segno su ciò che hai letto davvero e ciò che è «a memoria».
2. **Le equazioni complete**, con la derivazione dove serve, le ipotesi e il campo di validità. Gli errori di troncamento vanno con l'ordine esatto, locale e globale.
3. **I parametri:** valore, unità, incertezza, condizioni di misura, fonte con la tabella esatta. Se le fonti sono in disaccordo, mettile a confronto. Se un parametro manca, scrivi come lo si potrebbe misurare o ricavare.
4. **L'algoritmo:** pseudocodice, costo (tempo e memoria), stabilità, condizioni sul passo, e l'analisi del determinismo, cioè quali operazioni possono cambiare i bit tra motori o GPU e come le si evita.
5. **La validazione:** i numeri della letteratura da riprodurre (per esempio diffusione, viscosità, RDF, angolo di riposo, velocità del suono), con la tolleranza scelta prima della prova, e l'esito misurato.
6. **Le alternative scartate e il perché**, con le fonti.
7. **Il collegamento con il resto di stateyour:** quali grandezze arrivano dal livello sopra, quali restituisce, quali prove esistenti tocca.

Non chiudere un compito senza la validazione numerica. Se manca un dato, scrivilo nel dossier come lacuna, con la strada per colmarla. Niente stime a occhio.

## Compiti di ricerca e sviluppo, in ordine
1. **Il tempo come coordinata in tutto il simulatore:** la vista è f(indirizzo, zoom, t, ramo). Per ogni fenomeno del modello indica il regime: A forma chiusa, B campione dell'equilibrio, C finestra reversibile. Prepara l'interfaccia comune: orologio del mondo, salti tra istanti, passo per fotogramma, animazione attivabile. Il dossier va fatto fenomeno per fenomeno e deve dire: quale regime; perché (scala dei tempi, caoticità, esponente di Ljapunov dove serve); quale errore introduce il regime rispetto alla dinamica piena e come lo si misura; come si raccordano due regimi vicini senza salti. Le «realtà alternative» sono rami dell'indirizzo: usa i pianeti paralleli e le bolle che ci sono già (`src/camera/bolle.js`).
2. **Togliere i salti** ai confini delle finestre di 20 ps e quelli dei gas al bordo del cubo. La durata delle finestre deve venire dal tempo di rilassamento fisico, non da un'impostazione. Va derivata dalla funzione di autocorrelazione delle velocità e dal tempo di rilassamento strutturale (α), misurati nel modello mW e confrontati con i valori pubblicati. Il raccordo tra le finestre va progettato con una prova del salto visivo (ΔE e spostamento medio per fotogramma) e una soglia scelta prima.
3. **Forze in WebAssembly,** uguali ai bit in JS e in WASM, con un'esponenziale scritta nel progetto. Misura quante molecole si muovono a 60 Hz in Electron, separatamente per JS, WASM con SIMD e WebGPU; il costo per coppia di interazione; l'effetto delle liste dei vicini; la confidenza statistica.
4. **Raccordo tra le scale (HMM):** i coefficienti misurati dalla dinamica alimentano le forme chiuse e i livelli sopra. Per ogni coefficiente (diffusione, viscosità, conducibilità, compressibilità) servono: la formula di Green-Kubo o di Einstein usata, la lunghezza della traiettoria e la barra d'errore, il confronto con i valori sperimentali e l'uso a valle nel codice.
5. **Grani e frane** con un motore deterministico (Box2D v3 o Jolt in WASM), validati sull'angolo di riposo misurato. Poi MPM su GPU con atomiche intere, con una prova di identità bit per bit. Per i grani: coefficienti d'attrito e di restituzione dai dati per tipo di roccia e di sabbia, con fonte; distribuzione delle taglie presa dal modello del suolo.
6. **Chimica che si muove:** le reazioni di `reazioni.js` dentro la dinamica del bagno. Poi la strada verso la vita: reti autocatalitiche (RAF), poi protocellule. Ogni passo ha risultati quantitativi confrontati con la letteratura. Per esempio: le costanti di velocità contro NIST Kinetics; le soglie RAF di Hordijk e Steel; la crescita delle vescicole di Szostak con tempi e concentrazioni.
