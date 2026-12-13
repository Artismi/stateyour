# Passaggio di consegne: la scala cellulare dentro il simulatore 3D

**Data:** 13 dicembre 2026.
**Ramo:** `claude/brave-franklin-vuvr94` del repository `Artismi/stateyour`. Tutto quello che è descritto qui è su questo ramo.
**Per chi:** chi riprende il lavoro, persona o agente, anche un altro assistente (per esempio ChatGPT) che legge il repository da GitHub.

Prima di questa pagina leggere, nell'ordine: `PASSAGGIO.md` (le regole generali e dove sta tutto), `PROGETTO.md` (i lavori
9–11: il suolo, la vista come finestra, l'albero della vita), `INCARICO_VITA.md` (le cinque regole della vita),
`PROGETTO_VISORE.md` (l'interfaccia).

## L'incarico (le parole dell'utente)

> «la tua vita biologica va messa dentro il simulatore che non deve avere 2d, guardalo bene e leggi i progetti, deve esserci
> tutto a tutte le scale secondo regole interconnesse, tu lavori sulla scala cellulare e devi creare un mondo pieno che si
> calcoli in base alle altre scale lì dentro»

Quindi:
- **niente 2D** nella catena dello zoom: stateyour è un simulatore spaziale 3D; la mappa piatta non va usata per scendere;
- **mai vuoto**: dove non ci sono batteri ci sono roccia, ghiaccio, detriti, molecole;
- **rilievo, non lastre**: la scena microscopica è un volume 3D, con la camera che si inclina avvicinandosi;
- **calcolato dalle altre scale**: i granelli, l'argilla, l'acqua dei pori, la vita della scena cellulare vengono dal suolo,
  dal clima, dalla roccia del punto, non da un riempimento a caso.

## Le regole del lavoro (non negoziabili)

1. Ogni numero ha l'etichetta **[R]** (letteratura, con autore e anno) o **[L]** (scelta libera dichiarata).
2. **Le tolleranze delle prove non si allentano mai.** Se una prova fallisce si capisce perché (vedi sotto: la porosità).
3. **Il caso solo dagli indirizzi**: `serie(indirizzo, '…')` o `t.caso.seme('…')`; mai `Math.random`.
4. Regola zero di `PROGETTO.md`: una sola legge declinata a ogni grana; «dall'alto si condiziona, dal basso si media»;
   la finestra a ogni distanza è un campione del padre; due finestre sovrapposte vedono le stesse cose (prova a ZERO).
5. Rapporti brevi, in italiano. Commit sul ramo indicato, con push; niente pull request se l'utente non la chiede.

## La catena dello zoom com'è adesso

`src/camera/laboratorio.js`, oggetto `VISTE` (`inizio`, `applica`, `passa`, `lascia`, `riprendi` per ogni vista):

```
mondo 3D (src/tre/nucleo.js, universo.js)
  └─ sotto 30 m si chiede la scena micro del punto mirato (micro3d.worker.js, in un filo);
     quando il suolo inquadrato è largo quanto il campione → VISTE.micro
micro 3D (src/tre/vista_micro.js + strumenti/vista_suolo.modello.html, raymarching WebGL2)
  └─ schermo alto meno di 200 nm → VISTE.bagno
bagno molecolare (src/molecole_pdb/bagno_luogo.js, luogoMicro() in laboratorio.js)
  └─ VISTE.quanti
```

La mappa di livello 5 (2D) resta solo come ripiego se la scena micro di quel punto non si può fare.

## Che cosa è fatto (commit in ordine)

| commit | che cosa |
|---|---|
| `0db9903` | micro3d.js nella catena; vista WebGL `vista_micro.js`; filo `micro3d.worker.js` |
| `8b73406` | `contestoDelPunto` (campione.js): ogni punto ha il suo campione (acqua, ghiaccio di mare, neve, sale, sedimento, roccia, suolo) — mai nullo |
| `f2bc411`, `8040f95` | suolo vivo in un cubo di 150 µm; colloidi nell'acqua; niente vita sopra 395 K (Takai 2008) |
| `063f7f0` | dal mondo 3D direttamente alla scena micro 3D (quota minima del mondo 0,1 mm) |
| `3c7015c` | **`granelli3D`** in `src/camera/suolo.js`: il modello booleano dei granelli in volume, celle cubiche per ottava con l'indirizzo nel tratto |
| `a589476` | la scena micro del suolo **prende i granelli da `granelli3D`** del tratto (non più impaccamento casuale): i grossi in tutto il campione, i fini nella finestra |
| `1163b8c` | **argilla** e **acqua dei pori** dal suolo: λ diviso fra tutte le classi come nei dischi 2D; il rivestimento d'argilla ha la quantità del modello booleano; il bagno sotto la scena usa `acquaDelPunto` → `campioneDeiPori` |
| (questo commit) | la camera del mondo non passa sotto il suolo durante lo zoom (`nucleo.js` zoomApplica); la scena micro si chiede sotto 30 m |

### Il modello dei granelli in 3D (suolo.js, `granelli3D`)
- Sfere booleane (poi ellissoidi a volume conservato): vuoto = e^(−Σ n_V·⟨V⟩), ⟨V⟩ = (π/6)·d_N³·e^(4,5σ²), d_N = d50·e^(−3σ²).
  Un piano taglia il booleano delle sfere nel booleano dei dischi con la stessa frazione di vuoto (Stoyan, Kendall e Mecke 1995).
- λ = −ln φ diviso fra **tutte** le classi, argilla compresa (come `granelli()` 2D). I grossi lasciano vuoto φ^(1−y)
  (y = parte in volume dell'argilla); l'argilla occupa φ^(1−y) − φ di quel vuoto.
- Ottave di taglia, celle cubiche di lato n_V^(−1/3), evento `granelli3d <classe>/ottava n/cella L/i,j,k`.
- Opzioni: `centro`, `lato`, `profondita`, `dVis` (taglia minima), `dMax` (i più grossi li ha già chi guarda da lontano).

### La scena micro (src/vita/micro3d.js)
- `C.granelli` (da `campione.js`, `granelliDelTratto`): funzione `({x0, y0, lato, profondita, dMin, dMax})` → granelli in metri
  dall'angolo della finestra. Se c'è, micro3d non fa il suo impaccamento né i microaggregati.
- `C.argilla.perGrani` = (φ^(1−y) − φ)/(1 − φ^(1−y)): l'argilla per volume di granelli, per lo spessore del rivestimento.
- `C.acquaDeiPori(z)` → la chimica dei pori (pH, ioni, CO₂) a profondità z; il filo la manda come `bagno` a laboratorio.js.
- `dati.fuoco`: la quota dove le cellule sono più fitte; la camera di `vista_micro.js` punta lì.

## Come si prova

```bash
node test/test_suolo.mjs          # 10 prove, ~30 s; la prova I è quella dei granelli 3D
node test/test_vita_campione.mjs  # «campione: ok»
node test/test_tempo_nucleo.mjs   # «tutte le prove passate»
```

Prova I di `test_suolo.mjs`: K = 12 cubi di 2 cm, distanti 10 cm (indipendenti): vuoto fra i grossi 0,227 ± 0,010 contro
φ^(1−y) = 0,222; due cubi sovrapposti hanno gli stessi granelli (943/943, ZERO diversi).
Attenzione: i punti di prova dentro **un solo** cubo sono correlati (granelli di millimetri): la stima con un cubo solo è
sbagliata. Per questo si usano K cubi e l'errore 4·sd/√K, come dichiarato in testa al file.

Per la scena micro di un punto di terra (in Node, senza browser), lo schema è:

```js
import { mareColVento } from './test/mare_col_vento.mjs';
import { terraAsciutta } from './test/terra_asciutta.mjs';
import { contestoDelPunto } from './src/camera/campione.js';
import { scenaMicro } from './src/vita/micro3d.js';
const M = mareColVento(), S = { k: JSON.stringify(M.via), P: M.P, se: M.se, cl: M.cl, seme: M.P.origine }, PT = terraAsciutta(S);
const C = contestoDelPunto(S, PT.lon, PT.lat, {}); C.scatola = [2000, 2000, 2000];
const r = scenaMicro(C, { luogo: 'pianeta', FINESTRA: 1.5e-4 }); console.log(r.res.join('\n'));
```

Su quel pianeta il suolo è ghiaia di granito (d50 ≈ 3 mm) con il 17% di caolinite: a 150 µm si vede la superficie di un
grano coperta d'argilla, con batteri, ife e frammenti organici nel poro. Costo ≈ 45 s (in un filo nel browser).

Il browser (Playwright + Chromium già installati): servire la radice del repository, aprire `index.html`, premere
«punto a caso» (`#puntoACaso`) con `Date.now` fissato per avere sempre lo stesso punto, poi rotella in giù
(`deltaY = −120` avvicina). `window.__camera` espone `mpp()`, `cosa()`, `mondo3d.dove().quota`.

## Che cosa manca (in ordine)

1. **La discesa mondo → micro nel browser (seme 1010, `catena.mjs`-style):** ora la quota resta positiva e si entra nella
   micro direttamente dal mondo 3D. Restano da guardare: (a) a ~26 m il suolo del mondo 3D appare come un colore piatto
   (forse le tessere fini non ancora caricate in swiftshader); (b) all'ingresso nella micro (~95 µm) lo schermo è tutto
   beige: la camera è dentro il rivestimento d'argilla o un granello; va portata in un poro (`dati.fuoco`, `vista_micro.js`);
   (c) l'ingresso usa ora la distanza dal punto mirato quando la camera è ferma a quotaMinima (da riverificare).
   Storia: **Provare nel browser la discesa mondo → micro dopo l'ultimo commit.** Prima di questo commit la camera, aspettando la
   scena micro (45 s), passava sotto la maglia fine del suolo e si staccava dal pianeta («una regione», scala 15 km). Ora
   lo zoom si ferma a quotaMinima sopra il suolo e la scena si chiede da 30 m: da verificare che si entri nella micro senza
   il buco. Una prova precedente era arrivata fino agli atomi (micro a ~200 µm, poi «gli atomi»).
2. **Punto 3 del piano: le cellule per indirizzo sui granelli.** Oggi micro3d piazza le cellule col caso della scena
   (`v()`), quindi due finestre sovrapposte non hanno le stesse cellule. Vanno generate come i granelli: celle con
   l'indirizzo nel tratto, densità dall'acqua dei pori locale, dalla luce, dalla temperatura e dalle gilde
   (`microbioma.js`, `vita.js`).
3. **L'argilla come matrice**, non solo come rivestimento: con tanta argilla i pori fra la ghiaia ne sono quasi pieni.
4. **Mare, ghiaccio, neve, roccia, sedimento** usano ancora i loro impaccamenti casuali (`contestoGrani` in campione.js):
   vanno legati ai loro padri come il suolo.
5. **Il mondo 3D che scende in continuità** sotto il metro (rilievo fine e granelli come geometria nello stesso 3D), così
   la scena micro è davvero la finestra dello stesso volume e non una scatola a parte.
6. Vecchi: le immagini 54–55 del colon da rifare; 4 prove di rete che falliscono (non legate a questo lavoro).

## File toccati da questo lavoro
- `src/camera/suolo.js` — `granelli3D`
- `src/camera/campione.js` — `contestoDelPunto`, `contestoGrani`, `granelliDelTratto`, `acquaDeiPori`, `particelleSospese`
- `src/vita/micro3d.js`, `src/vita/micro3d.worker.js` — la scena micro e il suo filo
- `src/tre/vista_micro.js`, `strumenti/vista_suolo.modello.html` — la vista e lo shader
- `src/camera/laboratorio.js` — la catena delle viste (`VISTE.mondo.passa`, `VISTE.micro`, `luogoMicro`)
- `src/tre/nucleo.js` — `zoomApplica` (la camera non scende sotto il suolo)
- `test/test_suolo.mjs` — prova I
