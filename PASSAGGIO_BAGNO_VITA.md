# Passaggio di consegne: dal pianeta al bagno molecolare, con la vita dentro (14 dicembre 2026)

Questo documento serve a chi riprende il lavoro in un'altra chat. Il diario completo, giorno per giorno, è in `CONSEGNE_VITA_CELLULARE.md`; qui c'è solo l'essenziale.

## Dove
- **Repository:** `Artismi/stateyour`
- **Ramo:** `claude/brave-franklin-vuvr94`. L'ultimo commit di codice è 60422e5; dopo vengono solo le consegne.
- **Cosa contiene già:**
  - il ramo principale `claude/nice-galileo-diiwk4` fino a caaef37;
  - `claude/dinamica-reversibile` fino a 4e4b07f.
- **Cosa non contiene:** `claude/vita` e `claude/vita-anatomia`. Vanno in conflitto fra loro su `src/vita/creatura.js`, e l'unione spetta a chi li scrive.

## La catena delle scale, così com'è collegata oggi
1. **Pianeta 3D** (`src/tre/pianeta.js`).
   - Sotto i 20 cm compaiono i granelli del suolo come oggetti 3D istanziati: il modello booleano `suolo.js granelli3D`, con indirizzo per cella del tratto.
   - Colori USGS con la correzione di Hapke (`dinamica/minerali.js`).
   - Sotto i granelli, un disco di fondo: il suolo, o la roccia nuda oltre la pendenza critica di Roering.
2. **Scena micro** (`src/vita/micro3d.js` e `src/tre/vista_micro.js`).
   - Il campione del punto, con granelli, acqua dei pori e batteri.
   - Restituisce i granelli (`grani`) e le cellule (`celle`) per chi scende.
3. **Bagno molecolare** (`src/molecole_pdb/bagno_pieno.js` e `vista_pieno.js`). Scendendo dalla scena micro, `laboratorio.js luogoMicro` guarda che cosa c'è sotto la mira:
   - **dentro una cellula:** il citoplasma (`citoplasma.js`): 12 metaboliti di E. coli (Bennett 2009), con K⁺ a chiudere la carica;
   - **dentro un granello:** il suo cristallo, con la sua taglia (`granoM`). I minerali senza cella prendono il reticolo del parente più vicino (`minerali_celle.js VICINI`, dichiarato);
   - **sulle pareti dei pori:** un guscio di sostanza organica legata ai minerali, di 1,0 nm (`organica_suolo.js`). Il carico è di Mayer 1994; le classi sono di Baldock 2004, con 16 molecole vere;
   - **nell'acqua dei pori:** la geochimica più i soluti della vita (`bagno_luogo.js conSolutiDellaVita`, da `microbioma.js luogo.pori`);
   - **nel poro lontano dai granelli:** l'acqua dei pori;
   - **in ogni caso:** il colore medio della scena micro diventa `coloreSopra`, così ΔE è 0 da lontano.
4. **Scala quantistica** sotto gli atomi: non l'ho toccata.

Le strutture 3D delle molecole (28 in tutto) sono già calcolate in `src/molecole_pdb/organica_suolo_3d.js`. Per rigenerarle: `node strumenti/genera_organica_3d.mjs`.

## Da fare, in ordine
1. **Proteine vere nel citoplasma.** Senza proteine il citoplasma sembra acqua: le proteine sono 300 g/L, il 20% del volume.
   - Specie e codici PDB sono in `src/vita/molecole.js CITOPLASMA_BATTERIO`: EF-Tu 1EFC, GAPDH 1DC4, enolasi 1E9I, GroEL 1AON, RNA polimerasi 4YG2.
   - Le strutture si prendono con `molecole_pdb/fonti.js`, la memoria del deposito, e vanno precalcolate.
   - I ribosomi (4YBB, 25 nm) superano la cella del bagno (`M.L` ≈ 20 Å): servono corpi più grandi della cella, oppure un caso a parte.
2. **Membrana e parete della cellula.** Quando la mira è sul bordo della capsula: doppio strato lipidico, periplasma e peptidoglicano, coi numeri di `vita/molecole.js BATTERIO`.
3. **Il guscio organico a chiazze**, non continuo (Ransom 1997; Kaiser e Guggenberger 2003), e il suo carico legato al carbonio organico del suolo (il modello del suolo non lo calcola ancora).
4. **Le frange di Fourier a 20 nm nella caolinite non si vedono.** Nell'ematite sì: da controllare.
5. **Verificare la discesa completa su una GPU vera.** In swiftshader la scena micro è troppo lenta per scendere a rotella: la catena si ferma a 2 µm.
6. **Dal ramo della dinamica restano da fare:**
   - blocchi e giunti sulla roccia nuda;
   - detriti di falda come granelli grandi;
   - Hapke contro Kubelka–Munk per il colore dei miscugli.

## Prove
- **Le prove del bagno:** `node test/test_bagno_pieno.mjs`, `node test/test_bagno_resa.mjs`, `node test/test_bagno.mjs`. Passano.
- **Le prove della vita e del suolo:** `node test/test_vita_luoghi3d.mjs`, `node test/test_suolo.mjs`, `node test/test_coerenza.mjs`. Passano.
- **Già rotte prima del mio lavoro, invariate:**
  - `test_erosione`;
  - `test_storia`;
  - `test_vista`;
  - `test_vita_microbioma`.
- **Foto e prove nel browser:** in `prove/bagno_resa2/` ci sono `dal_micro.mjs` e `organica_pareti.mjs`, con le loro foto `.jpg`. Girano con Playwright e swiftshader.

## Regole (dell'utente)
- Ogni numero è segnato: [R] se viene dalla letteratura, [L] o «A MANO, dichiarato» se è una scelta. «[a memoria]» vuol dire una fonte non riletta.
- Le soglie delle prove non si allargano mai: se una prova non torna, si cerca la causa.
- Il caso viene solo dagli indirizzi (`serie`, `eredita.js`), mai da Math.random.
- Tutto in 3D, niente 2D. Tutto collegato da una scala all'altra.
- Resoconti brevi, in italiano, senza sprechi.
- Commit con la firma Co-Authored-By. Push sul proprio ramo, mai su quelli delle altre chat.
- Le altre chat al lavoro:
  - `dinamica-reversibile`: terra solida, `src/dinamica/`;
  - `vita` e `vita-anatomia`: creature, `src/vita/`;
  - Copibolo, nel repo `Artismi/mader`.

  I loro file si leggono soltanto.
