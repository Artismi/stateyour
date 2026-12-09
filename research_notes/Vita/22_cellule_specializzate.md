# 22 — Le cellule specializzate: struttura completa, processi interni, resa fotorealistica

*Dossier di progetto, 9 dicembre 2026. Richieste dell'utente:*
- *«dedicare attenzione alle singole cellule specializzate che compongono organi ecc., e in generale alla struttura dettagliata e comprensibile a scala cellulare»;*
- *«resa delle cellule fotorealistica e dettagliata, struttura emergente e completa, processi interni; dovrebbero già esserci tutte le molecole».*

**Stato:** progetto. Nessun codice scritto. Si aspetta l'approvazione del piano (§ 6) prima di cominciare.

**Valori:** quelli segnati [R] sono ricordati e non riletti. Vanno letti sulla primaria prima di entrare nel codice, come vuole `INCARICO_RICERCA_SVILUPPO.md`.

---

## 1. Che cosa c'è oggi nei rami della vita

| ramo | rispetto agli altri | che cosa conta qui |
|---|---|---|
| `claude/vita-anatomia` | il più avanti: contiene `vita-metodo` e tutto `claude/vita` tranne un commit di sola consegna (fbd4dc9) | `tessuti.js` (13), `moduli.js` (14), `anatomia.js` (20a), `locomozione.js` (20b), `scambio.js`, `trasporto.js`, `osso.js`, `nervi.js` |
| `claude/vita` | chiuso a fbd4dc9 | ossigeno negli organismi, organo di respirazione (15, 15b) |
| `claude/vita-fluido`, `claude/vita-chemiotassi-bozza` | 3 commit fuori da anatomia: fluido inerziale, cicli a scalari, chemiotassi (non provata) | niente sulla scala cellulare |
| `claude/vita-metodo` | già dentro anatomia | controlli nulli |

**Base consigliata per questo lavoro:** `claude/vita-anatomia`. Dalla prova di fusione a secco riportata in `CONSEGNE_2026-12-09.md`, si fonde su `claude/vita` senza conflitti.

### Diagnosi della scala cellulare: è conservativa ma non è ancora istologia

Il rigore c'è già:
- conteggi esatti per tipo a ogni livello dello zoom;
- binomiale esatta;
- figlio uguale al padre più una correzione a media nulla;
- rigidità dalle cellule uguale a quella della fisica (Lichtenecker).

Manca invece la **struttura**. La figura `immagini/2_zoom_cellule.png` lo mostra: sfere tutte uguali, di 5 µm, colorate per tipo, con muscolo, osso e «bocca» mescolati a caso nella stessa foglia.

| Che cosa manca | Dove si vede |
|---|---|
| **Solo 5 tipi**, e «bocca» non è un tipo cellulare: è una zona del corpo | `tessuti.js`: `TIPI` |
| **Nessuna forma della cellula.** Tutte sferiche, tutte di 5 µm. Una fibra muscolare scheletrica è invece un cilindro di 10–100 µm di diametro, lungo millimetri o centimetri, con molti nuclei [R]; un enterocita è un prisma alto 20–30 µm con l'orletto a spazzola [R] | `RAGGIO_CELLULA` |
| **Nessuna architettura di tessuto.** Non ci sono strati (epidermide e derma; periostio, corticale, midollo), unità ripetute (osteone, fascicolo, villo, alveolo), matrice extracellulare, vasi o capillari | dossier 13, «Che cosa resta» |
| **Lo zoom delle cellule non è collegato all'anatomia del 20.** `tessuti.js` apre gli elementi sferici del 12 (`evoluzione.js`), mentre i tubi di 20a (osso, muscolo, grasso, pelle) non hanno uno zoom cellulare | `anatomia.js` importa solo `corpi.js` |
| **Niente dentro la cellula.** Mancano nucleo, mitocondri, reticolo endoplasmatico, citoscheletro, membrana. `moduli.js` dà a ogni cellula uno stato genico e la RAF astratta, non le molecole | `moduli.js` |
| **Nessun processo interno** con le sue velocità misurate: respirazione, sintesi proteica, contrazione, potenziale di membrana | — |
| **Resa:** sfere piatte colorate per convenzione, non da ciò che la luce vede | `strumenti/vista_*` |

### Le molecole: ci sono, con una distinzione da tenere

`src/molecole_pdb` ha già quasi tutto quello che serve per riempire una cellula.

| pezzo | file | per la cellula |
|---|---|---|
| strutture vere | `atlante.js`, `fonti.js`, `pdb.js` | dal PDB, dall'AlphaFold DB, da PubChem e dal dizionario dei ligandi: proteine, lipidi, metaboliti, ATP, emoglobina, actina, miosina, ribosoma… |
| qualunque grafo in 3D | `costruttore.js` | openchemlib, MMFF94s |
| catene da una sequenza | `sequenza.js` | geometria, non ripiegamento |
| mezzo molecolare senza bordi | `bagno_pieno.js` | è lo strumento giusto per il citoplasma: celle cubiche per indirizzo, la stessa cella sempre uguale, e solo quelle in vista |
| resa | `resa.js` | 100 000 atomi a impostori, nello stile di Illustrate (Goodsell) |
| moto | `anm.js` | modi normali |

**La distinzione da tenere, come fa già l'atlante:** le molecole del PDB sono misure fatte sulla Terra, non sono nate dalla chimica dell'universo. In una cellula di stateyour si possono usare solo in due modi:
- come **ramo dichiarato**: «biochimica come quella terrestre»;
- dove la catena RAF → genoma di `cellula.js` produce una specie che ha un corrispondente.

Lo schermo deve dire quale dei due casi si sta guardando. Non vanno presentate come emerse.

## 2. Principio: la cellula ha struttura perché ha un bisogno fisico

Vale la regola del dossier 21: ogni struttura entra con il suo **bisogno fisico**, il suo **costo** e la sua **variabile**. A scala cellulare le leggi esistono e sono misurate, e la struttura si può derivare invece di disegnarla.

| Struttura | Legge che la fa nascere | Che cosa ne esce (prova condizionale) |
|---|---|---|
| **Capillari nel muscolo** | cilindro di Krogh (1919) [R]: la distanza fra capillari dipende dal consumo di O₂ e dalla diffusione. Già in `trasporto.js` | muscoli più attivi hanno capillari più fitti; un tessuto sottile non ne ha |
| **Mitocondri** | simmorfosi (Weibel, Taylor e Hoppeler 1991, PNAS 88, 10357) [R]: il volume dei mitocondri segue la domanda massima di O₂, dal 2–10% nel muscolo scheletrico al ~35% nel cuore o nei muscoli di volo [R] | dove il ritmo di `nervi.js` o `locomozione.js` chiede potenza, più mitocondri; dove non la chiede, pochi |
| **Osteoni** | gli osteociti devono stare entro una distanza di diffusione da un vaso; l'osteone misura ~200 µm di diametro, con un canale di ~50 µm [R] | un osso sottile è lamellare, senza osteoni; uno spesso ha osteoni. C'è un caso naturale di controllo: l'osso acellulare di molti teleostei [R] |
| **Spessore e forma dell'epitelio** | Fick (`scambio.js`): dove si scambia, la barriera è sottile (alveolo ~0,2–0,6 µm [R], cellule pavimentose); dove c'è abrasione, l'epitelio è pluristratificato e cheratinizzato | il bilancio fra scambio e protezione decide pavimentoso, cubico, cilindrico o pluristratificato |
| **Forma delle cellule negli strati** | modello a vertici (Farhadifar et al. 2007, Curr. Biol. 17, 2095; transizione di rigidità p₀ ≈ 3,81, Bi et al. 2015, Nat. Phys. 11, 1074) [R] | poligoni dalla tensione e dall'adesione, non esagoni messi a mano; la statistica dei lati (~6 in media) è una prova |
| **Diametro delle fibre muscolari** | la diffusione dell'O₂ dentro la fibra pone un limite; la fibra cresce per fusione e molti nuclei | ritmo e potenza decidono fibre ossidative sottili o glicolitiche grosse |
| **Assoni e mielina** | velocità di conduzione proporzionale a √d senza mielina e a d con la mielina (Hodgkin 1954; Rushton 1951) [R]; nodi ogni ~100·d [R] | un corpo lungo che deve reagire in fretta ha la mielina; uno piccolo e lento no |
| **Nucleo** | il rapporto fra nucleo e citoplasma è quasi costante (~8% in lievito; Cantwell e Nurse 2019, J. Cell Sci.) [R] | volume del nucleo dalla cellula |
| **Ribosomi e reticolo endoplasmatico** | le leggi di crescita di Scott et al. 2010 (Science 330, 1099) [R]: la frazione di ribosomi segue la velocità di crescita; la secrezione chiede reticolo e Golgi | cellule che crescono o secernono sono piene di ribosomi e reticolo |
| **Adipociti** | accumulo di energia: gocciola unica di 50–150 µm [R], ed è il «grasso» di 20a | il grasso del bilancio di carbonio diventa cellule |
| **Globuli rossi**, se c'è circolazione | disco biconcavo di ~8 µm, nel capillare di 5–10 µm [R]; forma della membrana dalla minimizzazione di Helfrich | la forma biconcava come minimo d'energia, non disegnata |

Ogni riga ha la sua **prova condizionale**: la struttura c'è dove serve e non c'è dove non serve, come per i vasi e la respirazione nel dossier 15.

## 3. La gerarchia dello zoom (regola 2 in ogni passo)

```
tubo di 20a (osso | muscolo | grasso | pelle)
 └ strato      sezione in anelli: periostio, corticale, midollo; epimisio; epidermide e derma      volumi esatti
   └ unità     osteone · fascicolo · lobulo adiposo · villo · alveolo · capillare (Krogh)            numero dalla legge del § 2
     └ cellula     forma propria: cilindro, prisma di Voronoi o del modello a vertici, fuso, sfera, disco
       └ comparto  nucleo, mitocondri, reticolo, Golgi, citoscheletro, membrana                       frazioni di volume dalla legge
         └ molecole    bagno_pieno: citoplasma affollato, doppio strato lipidico, filamenti           conteggi per volume
           └ atomi     la scala di atomi3d e quanti, che c'è già
```

**Conservazione a ogni passo:**
- volume, massa e carbonio dei figli uguali al padre;
- conteggi interi per tipo con la multinomiale condizionata esatta di `tessuti.js`;
- stato genico uguale al padre più una correzione a media nulla.

**Il nuovo:** le unità (osteoni, fascicoli, capillari) si ripartiscono come oggetti con una loro posizione. Le cellule non vengono più sparse a caso nel cubo: si dispongono dentro l'unità secondo la sua geometria.
- **Osteone:** lamelle concentriche, osteociti nelle lacune fra le lamelle.
- **Fascicolo:** fibre parallele lungo l'asse del tubo e, fra loro, capillari alla distanza di Krogh.
- **Epitelio:** uno strato di Voronoi su una lamina basale.

**Ordini di grandezza** ([R]):
- 2–4·10⁶ proteine per µm³ di citoplasma (Milo 2013, BioEssays 35, 1050);
- circa 5·10⁶ lipidi per µm² di membrana.

Una cellula di 10 µm ha quindi ~10⁹–10¹⁰ proteine. Non si generano mai tutte: le molecole si aprono come le celle di `bagno_pieno`, solo nel volume guardato, con i conteggi del padre conservati.

## 4. I processi interni, con il loro regime

Il contratto Fenomeno distingue tre regimi: A, forma chiusa; B, campione all'equilibrio; C, integrazione a finestre. Le velocità vanno da misure con fonte (Arrhenius ed Eyring sulla T del luogo).

| Processo | Regime | Legge e parametri [R] | Che cosa si vede |
|---|---|---|---|
| Diffusione nel citoplasma | A | D ridotto di ~3–10 volte rispetto all'acqua per l'affollamento | il moto browniano delle molecole in `bagno_pieno` |
| Respirazione, ATP | A | flusso di ATP dal metabolismo della cellula (P5, Kleiber per tessuto) | rotazione dell'ATP sintasi (~100 giri/s [R]) nei mitocondri, alla velocità del bilancio |
| Potenziale di membrana | A, B | Goldman–Hodgkin–Katz dalle concentrazioni ioniche | potenziale a riposo per tipo |
| Potenziale d'azione | C | Hodgkin–Huxley 1952, sotto `nervi.js` (che resta Matsuoka sopra il pixel) | onda lungo l'assone, salti fra i nodi |
| Contrazione | C, a finestre | sarcomero ~2,2 µm a riposo; ciclo dei ponti trasversali (Huxley 1957); attivazione da `locomozione.js` | sarcomeri che si accorciano con lo stesso ritmo del muscolo del corpo |
| Sintesi proteica | A, B | allungamento ~5 aa/s negli eucarioti e ~15–20 aa/s in E. coli [R] | ribosomi su un mRNA, polisomi |
| Divisione | evento | ciclo dalla crescita (P10, Gánti) | mitosi solo nei tessuti che crescono o si rinnovano |

**Che cosa resta ignoto e diventa un ramo:** la regolazione genica fine di un tipo cellulare, l'insieme completo delle proteine di una cellula non terrestre, il ripiegamento delle proteine nate dalla RAF.

## 5. Resa fotorealistica: che cosa significa, scala per scala

«Fotorealistico» ha un senso fisico preciso solo sopra il limite di risoluzione ottica, cioè sopra ~200 nm. Sotto quel limite la luce visibile non forma un'immagine: la resa onesta è quella molecolare di `resa.js`, che lo dichiara. Si mantiene la regola del progetto: il colore viene dalla materia, come nei tappeti (spettri misurati e Kubelka–Munk).

| Scala | Che cosa fa la luce | Resa |
|---|---|---|
| tessuto (mm–100 µm) | assorbimento di emoglobina, mioglobina, citocromi, melanina e carotenoidi; diffusione dalla struttura | spettri misurati → RGB (già fatto per i pigmenti, 6a); il muscolo rosso per la mioglobina, il grasso giallastro per i carotenoidi, l'osso bianco per la diffusione |
| cellula (100–1 µm) | le cellule sono quasi trasparenti; il contrasto viene dagli **indici di rifrazione**: citoplasma ~1,36–1,38, nucleo ~1,39, mitocondri ~1,40–1,42, goccioline lipidiche ~1,46–1,48 [R] | raymarching di campi di distanza (membrana, nucleo, organelli) con rifrazione, Fresnel e assorbimento di Beer–Lambert, con la luce del luogo |
| organelli (1 µm–200 nm) | ai bordi della risoluzione | lo stesso, sfumato fino alla resa molecolare |
| molecole (< 200 nm) | nessuna immagine ottica | `resa.js` / `vista_pieno.js`, come oggi |

**Vista di comprensione, a parte e dichiarata come convenzione:** una sezione istologica con colori convenzionali, come l'ematossilina ed eosina. È una funzione pura di indirizzo e zoom (regola 4), con un'etichetta per ogni struttura e il suo «perché» del § 2. Serve a capire. La vista fisica serve a vedere.

## 6. Piano dei prototipi, in ordine

1. **22a — catalogo e architettura del tubo.**
   - Tipi cellulari con dimensioni, forme e frazioni d'organello misurate, ogni valore con fonte riletta: tabella in questo dossier e `src/vita/istologia.js`.
   - Zoom di un tubo di 20a: strati → unità → cellule, con volumi e conteggi esatti.
   - Collega `anatomia.js` a una scala cellulare: chiude il buco segnalato nel § 1.
   - Prove: conservazione 10⁻¹², determinismo, statistica dei lati dell'epitelio.
2. **22b — muscolo completo.** Fascicoli, fibre con molti nuclei, miofibrille, sarcomeri; capillari di Krogh e mitocondri dalla domanda di O₂ e di potenza. Prova condizionale: un muscolo attivo ha più capillari e più mitocondri di uno a riposo, con le tolleranze fissate prima.
3. **22c — osso.** Lamellare oppure con osteoni, secondo lo spessore e la diffusione. Prova condizionale: un osso sottile non ha osteoni, uno spesso sì.
4. **22d — epiteli e pelle.** Pavimentoso, cilindrico o pluristratificato, dal bilancio fra scambio e protezione. Si collega a `scambio.js`.
5. **22e — dentro la cellula.** Comparti come campi di distanza; il citoplasma come `bagno_pieno` di molecole del ramo «biochimica terrestre» (dichiarato), con l'affollamento misurato.
6. **22f — processi.** ATP sintasi, sarcomeri, potenziale d'azione, ciascuno sincronizzato con lo stato del corpo sopra.
7. **22g — resa.** La vista fotorealistica (§ 5) e la vista istologica, con agganci minimi per la chat principale, che li cabla.

**Si comincia da 22a e 22b.** Il muscolo è l'organo che oggi ha già un ritmo (20b) e una domanda di O₂ (15): è il primo in cui la struttura cellulare può emergere da un bisogno misurato invece di essere disegnata.

## 7. Da leggere prima di 22a

Sono le primarie per i valori [R] di 22a e 22b:
- Krogh 1919;
- Weibel, Taylor e Hoppeler 1991;
- Hoppeler e Fluck 2003 (plasticità dei mitocondri);
- Milo 2013;
- Farhadifar et al. 2007;
- Bi et al. 2015;
- Huxley 1957;
- un manuale di istologia per le dimensioni (per esempio Ross e Pawlina), da sostituire con le misure originali dove esistono.
