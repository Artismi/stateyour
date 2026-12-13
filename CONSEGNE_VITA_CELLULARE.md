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

## Fatto dopo il primo passaggio (13 dicembre, «fai tutto»)

- **Discesa continua mondo → micro** (provata nel browser, seme 1010): la quota scende senza salti da 12 km a 0,6 mm, poi
  la scena micro. `nucleo.js`: sotto la superficie del corpo la quota è la distanza dal punto mirato sulla maglia
  (`cam.mira`, negli assi del corpo, che gira); niente blocchi della posizione (facevano saltare la camera). `bolla.js`: la
  grandezza scende fino a 1 µm. `pianeta.js`: la finestra del suolo fine si rifà a ogni decade sotto i 20 m (2 m, 20 cm,
  2 cm, 2 mm). **Da verificare su una GPU vera**: in swiftshader il suolo fine non si distingue (nemmeno a 20 m, come prima).
- **La superficie nella scena micro**: la scatola non è più tagliata alla superficie; la superficie sta un quinto sotto
  il bordo, sopra c'è l'aria (niente acqua né frammenti), i granelli sporgono.
- **L'argilla nei suoi aggregati** (10 µm, Tisdall e Oades 1982) dentro lo stesso booleano (`granelli3D(…, {argilla})`):
  la copertura dipende solo da λ; prova I: vuoto dei soli aggregati 0,715 ± 0,017 contro φ^y 0,728, con i grossi φ = 0,162.
- **Le colonie con l'indirizzo nel luogo**: reticolo di 20 µm nel tratto (o nel riferimento del pianeta), per cella e gilda
  un Poisson con media perGrammo·ρ·V/6, ogni colonia col suo caso (`vQui` in micro3d). Suolo 9964 su 11417 attese (le
  altre non trovano una superficie bagnata), mare 681 su 679.
- **La radice con l'indirizzo**: una per striscia larga la distanza media fra radici.
- **Ghiaccio di mare, neve, sale, sedimento, roccia**: granelli da `booleano3D` (suolo.js, gli stessi eventi di
  granelli3D) nel riferimento metrico del pianeta (fasce di 0,01° di latitudine: `granelliDelPianeta` in campione.js).

## Fatto dopo, nello stesso giorno («sì» ai granelli nel 3D; «collegalo» al ramo della terra solida)

- **Correzione del punto sopra**: la quota col punto mirato era sbagliata e nascondeva l'errore vero. Lo zoom puntava a un
  punto preso prima che arrivassero le tessere (la sfera nuda): col terreno arrivato, quel punto stava 2,1 km sotto il
  suolo (seme 1010) e la camera vi entrava, senza più pezze da disegnare. Ora (`nucleo.js zoomApplica`) l'àncora di un
  gesto sul suolo segue il suolo: quando la quota sotto di lei cambia, il gesto riparte da dove si è, con l'àncora
  riportata sul suolo lungo la verticale (e la camera con lei, se è vicina). Tolta la correzione della quota.
- **La quota è quella della maglia disegnata** (`pianeta.js quotaMaglia`): i triangoli della pezza che contiene il punto,
  con la stessa tessera e lo stesso verso della diagonale del vertice; la funzione bilineare differiva di centimetri.
  Anche `colpisci` (il punto toccato dallo zoom) la usa.
- **I granelli nel mondo 3D**: il filo delle tessere (`tessere.worker.js`, finestre di 20 cm e meno) manda i granelli di
  `granelli3D` vicini alla superficie (più grossi di L/250 e di 30 µm, al più 40 000); `pianeta.js` li disegna come
  ellissoidi a istanze (icosaedro suddiviso), ancorati al punto mirato, nella stessa luce del suolo lì (diretta passata
  dall'aria e diffusa del cielo, come per l'occhio). Nella loro finestra la maglia grossa non si disegna (le sue quote in
  32 bit a 2 km sbagliano di decimi di millimetro e li copriva): sotto di loro un disco della tinta media.
  Nel browser (swiftshader, seme 1010) la discesa resta nel mondo 3D fino a 6 µm, poi la scena micro. **Da vedere su una GPU vera.**
- **Unione col ramo `claude/dinamica-reversibile`** (terra solida, rocce, suoli, minerali; la sua resa arriva ai
  centimetri e ai decimetri). Primo aggancio: i minerali che hanno tutti e due prendono la riflettanza USGS di
  `src/dinamica/minerali.js` (`chimica.js COLORI`, `USGS_DI`), e il granello la riporta alla sua grana con la lastra di
  Hapke e `Q_GRANA` (`suolo.js coloreAllaGrana`): lo stesso minerale ha lo stesso colore dalla parete al granello.
  Prove di chimica, coerenza, coerenza tra le scale, minerali, suolo: invariate.

- **Secondo aggancio col ramo della terra solida** («continua»): oltre la pendenza critica di Roering (`dinamica/versanti.js`
  ROERING, Sc 1,25) il suolo non sta (`suolo.js spessoreSuolo` dà 0: roccia nuda); il tipo di suolo WRB coi criteri di
  `dinamica/suoli.js` (`tipoDiSuolo`, la famiglia da `litologie.js`), nella descrizione; h₀ di Heimsath uno solo
  (`SUOLO.h0 = SUOLI.h0`). Nel 3D i granelli stanno sopra lo spessore del suolo del punto e sotto un suolo sottile il fondo
  è la roccia, col suo colore. Il tappeto fototrofo sta nei pori (spessore / φ): dove l'argilla stringe i pori (φ 0,09)
  le cellule occupavano più dei pori. `test/terra_asciutta.mjs` prende la cella più ripida che tiene il suolo (la vecchia,
  pendenza 2,84, ora è roccia nuda); prova nuova in test_suolo. Fallisce da prima, uguale: test_vita_microbioma (foglia).

## Che cosa manca ancora

0. **Gli altri agganci col ramo della terra solida**: i blocchi e i giunti (`blocchi.js`: banchi × giunti a 1,3 volte il
   banco, nel granito ~5 m) sulla roccia nuda, che qui è solo un disco del suo colore; il ghiaione come granelli grossi
   (sul pianeta non c'è la simulazione che lo stacca dalle pareti); la miscela dei colori qui è Kubelka–Munk, là Hapke.

1. **Granelli nel 3D**: si fermano alla finestra di 2 mm (granelli sopra 30 µm); sotto, la scena micro. Manca il
   passaggio senza stacco fra le due (la scena micro è ancora una scatola sua).
2. **Prova automatica delle colonie sovrapposte**: due scene che si sovrappongono dovrebbero avere le stesse colonie dove
   hanno gli stessi granelli (oggi lo garantisce la costruzione, ma la finestra p0 e il bordo cambiano qualcosa).
3. **Virus, ife, protisti, fototrofi e oggetti del mare** usano ancora il caso della scena, non l'indirizzo.
4. **Costo**: la scena del suolo vivo costa ~60 s nel filo (12 000 aggregati, 50 000 cellule); in swiftshader la vista
   micro è lentissima (su GPU vera no).
5. Vecchi: le immagini 54–55 del colon da rifare; 4 prove di rete che falliscono (non legate a questo lavoro).

## File toccati da questo lavoro
- `src/camera/suolo.js` — `granelli3D`
- `src/camera/campione.js` — `contestoDelPunto`, `contestoGrani`, `granelliDelTratto`, `acquaDeiPori`, `particelleSospese`
- `src/vita/micro3d.js`, `src/vita/micro3d.worker.js` — la scena micro e il suo filo
- `src/tre/vista_micro.js`, `strumenti/vista_suolo.modello.html` — la vista e lo shader
- `src/camera/laboratorio.js` — la catena delle viste (`VISTE.mondo.passa`, `VISTE.micro`, `luogoMicro`)
- `src/tre/nucleo.js` — la quota sotto la superficie del corpo (`cam.mira`); `src/tre/bolla.js` — la grandezza fino a 1 µm
- `src/tre/pianeta.js` — la finestra del suolo fine a ogni decade sotto i 20 m; `quotaMaglia`; i granelli a istanze
- `src/tre/tessere.worker.js` — i granelli della finestra fine
- `src/camera/chimica.js` — i colori USGS dei minerali
- `test/test_suolo.mjs` — prova I

## Terzo aggancio: dalla scena micro al bagno molecolare (13 dicembre)
- **Il bagno sotto la scena micro sa che cosa c'era sotto la mira.** `micro3d.js` restituisce i granelli (centro, raggio, minerale); `laboratorio.js granoSottoMira` trova quello che il bersaglio della camera tocca:
  - dentro un granello: il bagno è il suo cristallo, con la sua taglia (`granoM` = il diametro del granello; un granello del suolo è di solito un cristallo solo);
  - nel poro, a più di 1 µm [L] dal granello più vicino e col poro pieno per più di metà: il bagno è l'acqua dei pori (`campione.js acquaDeiPori`).
  Prima il minerale si tirava a sorte fra quelli del suolo, per indirizzo.
- **Il colore di sopra.** `vista_micro.js mediaColore` legge la media del terzo centrale dello schermo e la passa come `coloreSopra`: l'ottica degli atomi (`bagno_pieno.js tavolozzaOttica`) parte da lì, ΔE 0 da lontano. Prima, scendendo dalla scena micro, il bagno partiva dal grigio 128 e i toni degli elementi erano inventati attorno al grigio: è questo che rendeva peggio di quanto la resa prometteva. Foto prima/dopo a 300, 20 e 2 nm: `prove/bagno_resa2/dal_micro_prima_dopo.jpg` (prova: `dal_micro.mjs`).
- **I minerali senza cella** (feldspato, mica, biotite, orneblenda, goethite…) prendono il reticolo del parente più vicino che ce l'ha (`minerali_celle.js VICINI`, A MANO, dichiarato), e il bagno lo dice. Prima il solido restava senza reticolo.
- **Unito** l'ultimo commit di `claude/dinamica-reversibile` (blocchi da 45 m in `dinamica/resa.js`, fuori dall'app).
- **Non unito:** `claude/vita-anatomia` e `claude/vita` vanno in conflitto fra loro su `src/vita/creatura.js` e `research_notes/Vita/24_creatura.md`, e le creature non sono ancora agganciate al simulatore. La loro unione tocca chi le scrive.
- **Resta:** in swiftshader la scena micro è troppo lenta per scendere a rotella fino al bagno (la catena si è fermata a 2 µm); va vista su una GPU vera. Le frange di Fourier a 20 nm nella caolinite non si vedono: da controllare.

## Quarto aggancio: la chimica della vita nell'acqua del bagno (13 dicembre)
- L'acqua dei pori che scende nel bagno dalla scena micro porta anche i soluti che la vita del luogo tiene nei pori (`vita/microbioma.js luogo.pori`, coi loro riferimenti): glucosio degli essudati, acetato, nitrito, ammonio, Fe²⁺, HS⁻, H₂. `bagno_luogo.js conSolutiDellaVita` li aggiunge al campione della geochimica senza toccare ciò che quella ha già (solfato, nitrato…). Le strutture 3D vengono da SMILES (openchemlib + MMFF94s).
- Sono rari, e il bagno li conta con la loro abbondanza vera: il glucosio a 1 µM è 1,8·10⁻⁸ delle molecole, uno ogni 200 cubi d'acqua da 20 nm.
- **Il passo dopo:** la sostanza organica legata ai minerali (circa 1 mg C/m² di superficie [R: Kaiser e Guggenberger 2003]). Va composta nelle sue classi (carboidrati, proteine, lignina, lipidi, carbone [R: modello di Baldock e altri 2004, dall'NMR del ¹³C]) e deposta sulle pareti dei grani nel bagno. È lì che a scala di nanometri le molecole organiche del suolo sono tante e diverse.

## Quinto aggancio: la sostanza organica sulle pareti dei grani (13 dicembre)
- `src/molecole_pdb/organica_suolo.js`: la sostanza organica legata ai minerali come guscio sulla parete di ogni poro.
  - Il carico è 0,75 mg C/m² (Mayer 1994, a memoria); con 1,4 g/cm³ (Rühlmann 2006) il guscio è spesso 1,0 nm.
  - Le classi sono quelle di Baldock 2004 (carboidrati, proteine, lignina, lipidi, carbone pirogenico).
  - Ogni classe è fatta di 16 molecole vere in tutto: cellobiosio, xilobiosio, N-acetilglucosammina, acido galatturonico; tre tripeptidi; un dimero della lignina (GGE), alcol coniferilico, acidi vanillico e siringico; acidi palmitico e stearico, n-nonacosano; pirene e coronene.
  - Il rivestimento è continuo invece che a chiazze, e le molecole sono neutre: dichiarato.
- `bagno_pieno.js`: una fase «organico» (fuori dai fluidi). `faseIn` la mette fra rp − ro e rp; l'acqua e l'aria si dividono il resto del poro.
- Le strutture 3D sono calcolate una volta (`strumenti/genera_organica_3d.mjs` → `organica_suolo_3d.js`): la preparazione del bagno scende da 15 s a 0,3 s.
- Scendendo dalla scena micro nel suolo (`laboratorio.js luogoMicro`, quando c'è la vita del suolo), il bagno ha il guscio.
- Foto a 20, 6 e 2,5 nm sulla parete di un poro nel quarzo: `prove/bagno_resa2/organica_pareti.jpg`. Le prove del bagno passano.
- **Resta:** le chiazze; la sostanza organica particolata e le cellule (membrane, proteine dal PDB); il carico legato al carbonio organico del suolo del modello, che ancora non c'è.

## Sesto aggancio: dentro la cellula (13 dicembre)
- `micro3d.js` restituisce anche le cellule (capsule: due capi, raggio, gilda). `laboratorio.js cellaSottoMira`: se la mira è dentro una cellula, il bagno è il suo citoplasma.
- `src/molecole_pdb/citoplasma.js`: i 12 metaboliti più abbondanti di E. coli su glucosio (Bennett e altri 2009, a memoria): glutammato 96 mM, glutatione, fruttosio-1,6-bisfosfato, ATP, UDP-GlcNAc, UTP, G6P, GTP, aspartato, valina, glutammina, alanina. Sono nella carica a pH 7,6; K⁺ chiude la carica (303 mM, dentro gli 0,2–0,6 M di Epstein 2003). Le strutture 3D sono già calcolate (`organica_suolo_3d.js`, 28 molecole in tutto).
- Le prove passano; in 12 celle del bagno ci sono 4 glutammati (attesi 4,8) e la carica è zero.
- **Il limite che si vede:** senza le proteine (300 g/L, il 20% del volume) il citoplasma a 3–8 nm sembra acqua con qualche ione. Il passo dopo sono le proteine vere coi codici PDB di `vita/molecole.js CITOPLASMA_BATTERIO` (EF-Tu, GAPDH, enolasi; i ribosomi da 25 nm a parte, perché superano la cella del bagno).
