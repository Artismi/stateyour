# Che cosa ho fatto: dal pianeta al bagno molecolare, con la vita dentro (14 dicembre 2026)

Il resoconto di questa chat. Il diario completo, giorno per giorno, è in `CONSEGNE_VITA_CELLULARE.md`.

## Dove
- **Repository:** `Artismi/stateyour`
- **Ramo:** `claude/brave-franklin-vuvr94`. L'ultimo commit di codice è 60422e5; dopo vengono solo le consegne.
- **Cosa contiene già:**
  - il ramo principale `claude/nice-galileo-diiwk4` fino a caaef37;
  - `claude/dinamica-reversibile` fino a 4e4b07f.
- **Cosa non contiene:** `claude/vita` e `claude/vita-anatomia`. Vanno in conflitto fra loro su `src/vita/creatura.js`, e l'unione spetta a chi li scrive.

## Come ho collegato le scale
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

## Che cosa non ho fatto, e che cosa ho visto
- **Il citoplasma non ha le proteine.** Senza le proteine, che sono 300 g/L e il 20% del volume, a 3–8 nm sembra acqua con qualche ione e qualche metabolite.
  - Le specie e i loro codici PDB ci sono già in `src/vita/molecole.js CITOPLASMA_BATTERIO`: EF-Tu 1EFC, GAPDH 1DC4, enolasi 1E9I, GroEL 1AON, RNA polimerasi 4YG2.
  - Il ribosoma (4YBB, 25 nm) è più grande della cella del bagno, che misura circa 20 Å.
- **Membrana, periplasma e parete della cellula non ci sono.** Quando la mira è dentro la capsula il bagno è tutto citoplasma, anche sul bordo.
- **Il guscio organico è continuo, non a chiazze come in natura**, e il suo carico è una costante. Il modello del suolo non calcola il carbonio organico.
- **Le frange di Fourier a 20 nm:** nella caolinite non le ho viste, nell'ematite sì. Non ho cercato la causa.
- **La discesa completa a rotella** dal pianeta al bagno non l'ho vista: in swiftshader la scena micro è troppo lenta e la catena si ferma a 2 µm. Il bagno l'ho provato montandolo direttamente, con lo stesso luogo che costruisce `luogoMicro`.
- **Dal ramo della dinamica non ho collegato:**
  - blocchi e giunti sulla roccia nuda;
  - detriti di falda;
  - Hapke contro Kubelka–Munk.

## Prove
- **Le prove del bagno:** `node test/test_bagno_pieno.mjs`, `node test/test_bagno_resa.mjs`, `node test/test_bagno.mjs`. Passano.
- **Le prove della vita e del suolo:** `node test/test_vita_luoghi3d.mjs`, `node test/test_suolo.mjs`, `node test/test_coerenza.mjs`. Passano.
- **Già rotte prima del mio lavoro, invariate:**
  - `test_erosione`;
  - `test_storia`;
  - `test_vista`;
  - `test_vita_microbioma`.
- **Foto e prove nel browser:** in `prove/bagno_resa2/` ci sono `dal_micro.mjs` e `organica_pareti.mjs`, con le loro foto `.jpg`. Girano con Playwright e swiftshader.

## Come ho lavorato
- **Numeri:** ogni numero ha il suo segno.
  - [R]: viene dalla letteratura;
  - [L] o «A MANO, dichiarato»: è una scelta;
  - «[a memoria]»: la fonte è ricordata, non riletta. Sono così Mayer, Rühlmann, Baldock, Bennett ed Epstein.
- **Soglie:** nessuna soglia di prova è stata allargata.
- **Caso:** viene solo dagli indirizzi.
- **Altri rami:** i file delle altre chat li ho solo letti. Sono `dinamica-reversibile` (`src/dinamica/`), `vita` e `vita-anatomia` (`src/vita/creatura.js`), e Copibolo nel repo `Artismi/mader`. Ho unito solo `dinamica-reversibile` nel mio ramo.
