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

## Compiti di ricerca e sviluppo, in ordine
1. **Il tempo come coordinata in tutto il simulatore:** la vista è f(indirizzo, zoom, t, ramo). Per ogni fenomeno del modello indica il regime: A forma chiusa, B campione dell'equilibrio, C finestra reversibile. Prepara l'interfaccia comune: orologio del mondo, salti tra istanti, passo per fotogramma, animazione attivabile. Le «realtà alternative» sono rami dell'indirizzo: usa i pianeti paralleli e le bolle che ci sono già (`src/camera/bolle.js`).
2. **Togliere i salti** ai confini delle finestre di 20 ps e quelli dei gas al bordo del cubo. La durata delle finestre deve venire dal tempo di rilassamento fisico, non da un'impostazione.
3. **Forze in WebAssembly,** uguali ai bit in JS e in WASM, con un'esponenziale scritta nel progetto. Misura quante molecole si muovono a 60 Hz in Electron.
4. **Raccordo tra le scale (HMM):** i coefficienti misurati dalla dinamica alimentano le forme chiuse e i livelli sopra.
5. **Grani e frane** con un motore deterministico (Box2D v3 o Jolt in WASM), validati sull'angolo di riposo misurato. Poi MPM su GPU con atomiche intere, con una prova di identità bit per bit.
6. **Chimica che si muove:** le reazioni di `reazioni.js` dentro la dinamica del bagno. Poi la strada verso la vita: reti autocatalitiche (RAF), poi protocellule. Ogni passo ha risultati quantitativi confrontati con la letteratura.

## Metodo
- Ricerca breve e mirata sulle fonti primarie, citate nel codice e in PROGETTO_DINAMICA.md.
- Pochi token: niente esplorazioni larghe.
- Alla fine di ogni compito, un rapporto di cinque righe per il coordinamento: cosa è pronto da unire (commit), prove, limiti.
