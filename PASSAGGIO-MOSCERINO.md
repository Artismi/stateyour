# Passaggio di consegne: il moscerino artista (stateyour → Copibolo)

Ciao. Riprendi un lavoro avviato in un'altra chat (11 dicembre 2026). Leggi tutto prima di toccare codice.

## Chi e come
- Andrea è designer e artista a Torino. Rispondigli in italiano, diretto, conciso e informale, senza muri di testo.
  Corregge in tempo reale con messaggi brevi; quando dice "fai tutto", vuole che si vada fino in fondo e poi si
  riferisca.
- Questo lavoro sta in **stateyour** (il simulatore di universi, "madre dei generatori"). Lo scopo ora è **collegarlo a
  Copibolo**, l'agente artista procedurale (repo `artista-osservatore` per il giro, monorepo `mader` per il sorgente
  dell'agente).

## Regole che non si toccano
- **Mai chiedere né maneggiare password o token.**
- **Niente AI esterne dentro Copibolo.** Il moscerino e l'occhio sono procedurali e deterministici. Un modello esterno
  potrebbe fare al più da maestro offline, una volta, e solo con licenza verificata e l'ok di Andrea. Finora non è
  servito.
- **Niente live senza il suo "vai live" esplicito.** Il giro live gira da `main` di `Artismi/artista-osservatore`. Si
  lavora sul ramo `citta-interna` (in `mader` e in `artista-osservatore`): niente merge né push su `main`.
- **Non cancellare il lavoro vecchio.**
- **Attribuzione dei disegni:** "Quick, Draw! Dataset — Google, CC BY 4.0". Il lessico è MultiWordNet (CC BY 3.0),
  ItalWordNet e Wiktionary via Open Multilingual Wordnet, con le relazioni da Princeton WordNet 3.0.
- **stateyour:**
  - tutto nasce da leggi con una fonte, niente numeri messi a mano, mai allentare le soglie dei test;
  - la copia vendorizzata in `apps/artista/public/stateyour/camera/` (in mader) non va modificata: le correzioni si
    fanno in stateyour e poi si ricopia.
- **Una licenza assente vale "tutti i diritti riservati".** Per questo CSGNet è stato scartato: nessuno dei suoi
  repository ha una licenza.
- **Sculta** (github.com/wrong-nebula/forma, Rust, GPL-3.0): ne usiamo solo la **sintassi** (un sottoinsieme di
  Sculta-Pipe). Il valutatore è nostro (`src/forme/alfabeto.js`) e non contiene codice di Sculta. Se un giorno si usa
  Sculta per fare mesh, .glb o .step, va fatto come programma esterno, senza copiarne il codice in Copibolo (GPL).

## Dove sta il lavoro
- **Repo `Artismi/stateyour`, ramo `claude/focused-einstein-mjdi0e`.** Parte da `claude/nice-galileo-diiwk4`
  (commit `caaef37`, quello di `PER_COPIBOLO.md`). L'ultimo commit è quello di questo file. Niente è stato unito altrove.
- **Pagine (artifact, private ad Andrea):**
  - "Il moscerino": https://claude.ai/artifact/6iV3RoTuBVx8eHdiYHhh7n. Si impara dal vivo, si leggono e si insegnano i
    disegni, si gira il solido (isometrica, di fronte, di lato, dall'alto), si vedono l'immagine mentale e la mappa di
    profondità, e si guardano parole mai viste. Le cartelle sono le copie in `forme/` e `camera/eventi.js`; il lavoro
    gira in un worker, `addestra.js`.
  - "Indirizzi di forme", la prima pagina del decodificatore (slug `0823595d-…`), non è stata più toccata.
- **I documenti da leggere, in ordine:**
  1. `FORME.md` (stateyour): tutto il progetto delle forme con le misure. Le sezioni sono il decodificatore, il
     moscerino, l'occhio, i pezzi, le parole mai viste e le tre mosse.
  2. `ricerca/esperimenti/LEGGIMI.md`: i confronti sul motore vero, con i numeri.
  3. `ricerca/PROMPT-RICERCA-FORME.md`: il prompt di ricerca dato a Gemini. Il suo rapporto è arrivato in chat. La
     bibliografia è utile ma generica, alcuni numeri erano inventati, e le sue previsioni sono state smentite dalle
     misure (vedi sotto).
  4. In Copibolo: `PASSAGGIO-CITTA.md` di artista-osservatore (la città interna e le ultime indicazioni di Andrea sulla
     forma).

## Che cos'è (in breve)
**L'idea di Andrea:** ogni forma che si può modellare ha un *indirizzo*, cioè un piccolo programma di primitive e
operazioni. Il lavoro è trovarlo, da una forma o da una parola. Il "moscerino" è un cervello finto, fatto come il corpo
a fungo della Drosophila, che dalla parola "dice" l'indirizzo d'istinto. Guardando la cosa, poi, "collassa" sulla forma
giusta.

**I pezzi del motore** (`src/forme/`, JavaScript puro, moduli ES, nessuna dipendenza oltre `src/camera/eventi.js`):

| file | cosa fa |
|---|---|
| `alfabeto.js` | La lingua degli indirizzi: un sottoinsieme di Sculta-Pipe (`box`, `cyl`, `sphere`, `revolve`, `at=`, `add`, `cut`, `move`, `rot`). Un indirizzo si valuta come campo di distanza (SDF); il **peso** è la lunghezza in bit (codici γ di Elias). Ha `scrivi` e `leggi` per il testo. |
| `griglia.js`, `decodifica3d.js` | Il decodificatore: da una forma solida al programma più corto, per MDL (bit del programma + bit dell'errore). |
| `sagoma.js` | I **pezzi**: `blocco`, `colonna`, `palla`, `cono` e `tetto` (un prisma a due falde), anche **tolti** (scavano) o **doppi** (a specchio). `voto` giudica di fronte, `voto3d` giudica in 3D; `lingua` scrive "+ blocco(w, d, h) a (cx, cz) ×2 a specchio"; `testoPezzi` scrive in Sculta-Pipe. |
| `occhio.js` | **L'immagine mentale:** dal disegno 2D a un solido. Ha tre modi: `palla` (asse mediale di Blum), `cubo` (unione di cubi massimi) e `tornio`. Il lessico dice quali due provare: le cose fatte squadrate o tornite, le cose nate tonde o tornite. Ci sono anche la mappa di profondità e la nuvola di punti. |
| `lettura.js` | **L'occhio che legge un disegno in pezzi:** propone, regola (Hooke e Jeeves) e tiene i pezzi solo se fanno risparmiare bit. È deterministico. |
| `moscerino.js` | **Il cervello**, descritto subito sotto. |

**Il cervello** (`moscerino.js`):
- l'odore della parola (i synset del lessico) va in 51 glomeruli, poi in 2000 cellule di Kenyon, di cui si accende il 5%
  (l'inibizione APL), poi in 84 uscite, cioè 6 pezzi × 14;
- impara in due modi: con le scosse, cioè strategie evolutive (`generazione`), oppure dal maestro, l'occhio, con la
  regola del delta (`insegna`);
- `collassa`/`ripensa` sono il collasso nei pesi, con i rami della sorgente; il pensiero si ripete al bit;
- `ricorda`/`richiama`/`guarda`/`riguarda` sono la memoria delle forme, l'istinto che sceglie e lo sguardo che
  riconosce, compone e rifinisce;
- `divisione` separa le parole da imparare da quelle tenute da parte.

**I dati** (`src/forme/dati/`):
- `parole.json`: 90 parole disegnate; per ognuna 12 disegni tipici riempiti, la maggioranza, gli odori e la categoria.
  Si rigenera con `strumenti/estrai_parole.mjs` dalla cartella `app/public` di artista-osservatore.
- `letture.json`: le letture dell'occhio delle 84 parole con odore, più la divisione 56/28. Si rigenera con
  `strumenti/leggi_parole.mjs`.
- **`indirizzi.json`**: **l'indirizzo 3D di tutte e 90 le cose disegnate, pronto per Copibolo**, con i pezzi, la lingua,
  il testo Sculta-Pipe, i bit, l'IoU e il modo dell'immagine mentale. Si rigenera con
  `strumenti/indirizzi_per_copibolo.mjs`. Il disegno sta nel quadrato [-1, 1]: `cx` è l'asse orizzontale, `cz` è il
  verticale (in alto è +), la profondità è `y`.

**Le prove:**

```bash
node test/test_forme_moscerino.mjs   # 13 prove, circa 30 s (parti A–H)
node test/test_forme_decodifica.mjs  # 11 prove, circa 13 s
```

`strumenti/nodo.cjs` vuole electron, che qui non c'è: va bene `node` semplice.

## Che cosa sappiamo (le misure, oneste)
- **Sulle parole imparate** (10 parole, giudice in 3D) l'istinto ripete la lettura dell'occhio: 669 bit contro 665, IoU
  da 0,83 a 0,99. Le forme lette:
  - la casa: blocco + tetto + base;
  - il castello: corpo + torri a specchio;
  - l'albero: chioma a palla + tronco;
  - la chiesa: blocco + guglia.
- **Dalla sola parola, una forma nuova non si indovina.** La correlazione tra somiglianza d'odore e somiglianza dei
  disegni è **zero**, sia con gli odori attuali sia con quelli ristretti.
  - Nessun ritocco dell'apprendimento aiuta: odori pesati per rarità, insegnamento pulito, node perturbation contro ES.
    Le previsioni di Gemini erano sbagliate: la condivisione di cellule faro/lampione è 0,10, non 0,52.
  - L'istinto che **mescola** i numeri fa peggio della forma vuota (2933 contro 2125 bit).
  - Quello che **richiama** una forma intera va meglio (circa 2400 bit), ma non batte il vuoto.
- **A generalizzare è l'occhio.** Sulle 28 parole mai viste:

  | | bit | IoU |
  |---|---:|---:|
  | guardare tra i ricordi e rifinire | circa 1000 | 0,68 |
  | lo stesso, a pezzi, in bit "detti" | 870 | 0,74 |
  | lettura completa da zero | 714 | 0,82 |

  - I ricordi servono fino a circa 20; oltre cambia poco.
- **Parti visive dal lessico:** non c'è materia. Solo 6 parole su 84 hanno parti che sono cose disegnate, e aiutano
  solo la ruota (con il suo cerchio).
- **Limiti visti:**
  - il giudice preferisce le masse ai dettagli sottili, e il lampione rifinito perde il palo;
  - i disegni di Quick, Draw! sono di fronte, quindi la profondità è sempre immaginata;
  - 90 parole sono poche.

## Il collegamento con Copibolo (da fare: è il compito)
Andrea l'ha chiamato **"moscerino artista"**: il moscerino entra nella città interna come abitante e come mano.

**Che cosa c'è già in Copibolo e si aggancia.** Ho guardato la copia di `mader` su `main`; il ramo `citta-interna`
qui non c'era.
- `src/lib/studio-agent/hands/forma.ts`: "la forma delle cose", da `/forme/forme.json`. Ne fa uno **stampo 2D** e ci
  fa crescere dentro i generatori (crescita, universo, a memoria). Il moscerino dà lo stesso stampo **in 3D**, per le
  stesse 90 parole.
- `hands/disegno.ts`: immagina e disegna le cose dalle parti (`/forme/parti.json`) in schizzo, sagoma o **volumi**.
  I volumi potrebbero diventare i pezzi dell'indirizzo.
- `reader/concepts.ts`: il lessico (`/lessico/lessico.json`), lo stesso da cui vengono gli odori del moscerino.
- `mind/osservatorio.ts`: gli scienziati usano già stateyour, vendorizzato in `apps/artista/public/stateyour/camera/`
  (copia di sola lettura del commit `28d492e`). Il `camera/eventi.js` di quella copia è **identico** a quello che usa il
  moscerino: le forme si possono aggiungere come cartella sorella, `public/stateyour/forme/`, senza toccare
  `camera/`.
- `citta.js` (three r149) in artista-osservatore: le sale hanno già basamenti **smussati** (`ExtrudeGeometry` con
  bevel). Le ultime indicazioni di Andrea (in `PASSAGGIO-CITTA.md`) chiedono proprio questo:
  - "i solidi … smussi/raccordi, SDF, superfici continue";
  - "il 3D, se c'è, viene dai generatori o da **disegni resi 3D dal motore del sito**";
  - "niente modelli 3D importati";
  - "le parole sono oggetti tridimensionali".

**Il piano proposto, in ordine** (tutto su `citta-interna`, niente live):
1. **Vendorizzare le forme.** Copiare `src/forme/*.js` e `src/forme/dati/indirizzi.json` di stateyour in
   `apps/artista/public/stateyour/forme/` di mader, con un `LEGGIMI.md` che dica ramo, commit e "non si modifica qui".
   `letture.json` e `parole.json` servono solo se il moscerino deve imparare dentro Copibolo. Aggiornare il `LEGGIMI.md`
   della cartella `stateyour/`, che oggi parla solo di `camera/`: chiedere ad Andrea prima di toccarlo, perché è il
   file della copia.
2. **Le cose disegnate in 3D nella città.** Per le parole concrete che hanno un indirizzo (`indirizzi.json`), accanto
   alla parola 3D si mette il suo **solido**.
   - Il modo più semplice, in `citta.js`: un pezzo = una primitiva three (`BoxGeometry`, `CylinderGeometry`,
     `SphereGeometry`, `ConeGeometry`, il tetto come prisma); i doppi si specchiano su ±cx; i tolti si fanno a voxel.
     `sagoma.voxelPezzi` dà il solido a cubetti, che si può rendere a istanze.
   - Il modo che chiede Andrea (**smussato e dipingibile**): valutare l'indirizzo come SDF (`alfabeto.compila`) con
     unione morbida al posto del minimo secco, poi marching cubes in three, poi proiezione triplanare dei pattern. Per
     l'unione morbida, il raggio dello smusso va da una legge con fonte (per esempio la grana `granaQuadro`), non messo
     a mano.
3. **Il moscerino artista come abitante** (`mind/citta.ts`): un abitante che ogni giorno:
   - impara le cose delle tavole del giorno: `insegna` dalle letture e `ricorda`;
   - davanti a una parola nuova **guarda** il disegno (`guarda`, anche `{ pezzi: true }`) e propone in piazza la forma
     che ha riconosciuto ("somiglia a una candela, con due pezzi di sedia");
   - conserva nella memoria del giro **solo il pensiero** (il ricordo scelto, o la partenza composta, più i rami
     tenuti): con il nome del moscerino e la parola, `riguarda` rifà la forma al bit. Costa poche decine di byte per
     cosa.
4. **La mano "forma 3D"** (`hands/forma.ts`): oltre allo stampo 2D, lo stampo 3D come vista isometrica o di fronte del
   solido, per farci crescere dentro i generatori. È lo stesso principio che c'è già, con un volume.
5. **Prove.** Rigirare le prove di stateyour dopo ogni modifica alle forme (13 + 11). In Copibolo, controllare la pagina
   città con lo strumento foto (`strumenti/foto-citta.mjs`) prima di mostrare qualunque cosa ad Andrea.

## Che cosa resta aperto
- **Un odore che porti la forma.** Le parti di WordNet sono semantiche (stanze, cucine). Servirebbe un lessico di parti
  visive: scritto da Copibolo stesso (i saggisti?) o preso da una fonte di parti annotate con una licenza adatta
  (PartNet e ShapeNet sono non commerciali).
- **I dettagli sottili** (il palo del lampione): un giudice che pesi il contorno, o la lettura a celle fini.
- **Più parole:** Quick, Draw! ha 345 categorie, ma `forme.json` di Copibolo ne ha 90. Più disegni vuol dire più
  ricordi.
- **La pagina:** "Scuoti i pesi" prima dell'insegnamento è lenta col giudice in 3D. Nella vista intera i nomi non sono
  sempre leggibili.
- **Il rapporto di Gemini** cita preprint del 2026 (arXiv 2611.23320, 2611.01165 e altri) e licenze (Text2CAD
  CC BY-NC-SA, TU-Berlin): **non li ho verificati**.

## Comandi utili

```bash
# in stateyour, ramo claude/focused-einstein-mjdi0e
node test/test_forme_moscerino.mjs
node strumenti/indirizzi_per_copibolo.mjs    # rigenera src/forme/dati/indirizzi.json (circa 40 s)
node strumenti/leggi_parole.mjs              # rigenera src/forme/dati/letture.json
cd ricerca/esperimenti && node esperimento2.mjs   # serve artista-osservatore accanto a stateyour (il lessico)
```

**Per cominciare:** leggi `FORME.md` e `PASSAGGIO-CITTA.md`, apri la pagina del moscerino, poi proponi ad Andrea in
due righe come metti i solidi delle parole nella città (primitive o SDF smussato) e procedi sul ramo `citta-interna`.
