# 22 — Le cellule specializzate: struttura completa, processi interni, resa fotorealistica

*Dossier di progetto, 9 dicembre 2026. Richieste dell'utente:*
- *«dedicare attenzione alle singole cellule specializzate che compongono organi ecc., e in generale alla struttura dettagliata e comprensibile a scala cellulare»;*
- *«resa delle cellule fotorealistica e dettagliata, struttura emergente e completa, processi interni; dovrebbero già esserci tutte le molecole».*

**Stato:** piano approvato il 9 dicembre. 22a e 22b sono fatti: vedi § 8. Il lavoro sta sul ramo `claude/brave-franklin-vuvr94`, in cui è stato fuso `claude/vita-anatomia` senza conflitti.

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

## 8. Fatto: 22a e 22b (9 dicembre)

- **Codice:** `src/vita/istologia.js`.
- **Prova:** `test/test_vita_istologia.mjs`, circa 1 s, ora in `npm test`.
- **Vista:** `strumenti/vista_istologia.mjs` → `immagini/6_istologia_muscolo.png`.

### Come funziona

1. **Progetto, in forma chiusa (regime A).**
   - La domanda di O₂ di picco viene dalle leggi già presenti, una fonte per grandezza: basale di Kleiber (`fauna.js`), costo isometrico × attivazione e potenza / rendimento (`corpi.js`), 478 kJ per mol di O₂ (`profili.js`).
   - **Krogh**, O₂ sciolto: C(r) = Cc + (M/4D)[(r² − rc²) − 2R²·ln(r/rc)]. Il raggio R è il più grande per cui C(R) ≥ 0. L'area per capillare è l'esagono inscritto nel cerchio di Krogh, quindi nessun punto del tessuto resta oltre R.
   - **Mitocondri** per simmorfosi: Vv = domanda / 3,35 mol s⁻¹ m⁻³, cioè 4,5 mL O₂ al minuto per mL di mitocondri [R].
   - **Fibre:** nel mosaico piano i vertici sono il doppio delle celle, e i capillari stanno ai vertici. Quindi l'area di una fibra è al più 2 aree di Krogh. Il diametro tipico, 50 µm [R], vale solo finché i capillari non lo costringono.
   - Un muscolo più sottile del raggio di diffusione dalla superficie, rd² = 4DCs/M, **non ha capillari**.
2. **Sezione.**
   - Le fibre sono un mosaico di Voronoi rilassato con 3 giri di Lloyd, partendo da una griglia con scarto, per indirizzo.
   - Ogni cella si calcola con un margine che copre la dipendenza dei giri: **la stessa fibra, chiesta da qualunque finestra, è identica bit per bit**.
   - I capillari stanno ai vertici, cioè ai circocentri dei tre siti, scelti con un hash della terna.
   - I fascicoli sono un secondo mosaico, largo 60 fibre; il perimisio è il confine fra fibre di fascicoli diversi.
   - Il tessuto adiposo usa lo stesso mosaico, con adipociti da 100 µm.
3. **Dentro la fibra.**
   - Miofibrille da 1 µm su reticolo triangolare, con il passo scelto perché l'area attesa sia la frazione del progetto.
   - Linee Z ogni 2,2·(1 + deformazione) µm; bande A, I e H con la sovrapposizione dei filamenti.
   - Mitocondri intermiofibrillari a coppie nella banda I, ai lati delle linee Z.
   - Mitocondri subsarcolemmali con peso e^(−d/ℓ) dalla distanza dai capillari.
   - Nuclei periferici, uno per dominio mionucleare.
   - Le posizioni lungo z sono assolute: due finestre danno gli stessi oggetti.
4. **Ponte con l'anatomia (22a).** `muscoloDelTubo` prende un tubo di 20a e dà le sue fibre, che corrono da un capo all'altro: Ā/h², con λ(t) = √(A(t)/Ā) per la rastremazione. `sezioneAdiposa` fa lo stesso per i tubi di grasso.
5. **Verso le molecole.** `MOLECOLE` dice quali strutture dell'atlante stanno in ogni comparto: actina, miosina, ATP sintasi, mioglobina. Appartengono al ramo «biochimica terrestre», dichiarato; i codici PDB sono [R].

### Prove (tolleranze fissate prima)

| # | Prova | Tolleranza | Esito |
|---|---|---|---|
| 1 | Krogh: C(R) = 0, equazione e flusso nullo in R per differenze finite | 10⁻⁹·Cc; 10⁻⁴ | ok |
| 2 | vasto laterale umano al massimo [R: 0,35 L kg⁻¹ min⁻¹, pO₂ capillare 27 mmHg]: capillari, mitocondri, C:F, fibra contro le misure [R] ×/÷ 2 | 200–1400 /mm²; 2,5–16%; 1–4; 20–160 µm | 1086 /mm²; 8,2%; 2,0; 46 µm |
| 2b | le copie con `expEsatto` delle leggi di `ecosistemi.js` e `scambio.js` danno gli stessi valori | 10⁻¹² | ok |
| 3 | condizionalità: più attività → più capillari e mitocondri, fibre non più grosse; muscolo sottile senza vasi, spesso con vasi | stretta | ok |
| 4 | indipendenza dalla finestra: fibre e capillari comuni identici | bit per bit | ok |
| 5 | fibre / (area/h²); lati medi; capillari / (densità × area); fascicoli | 3%; ±0,05; 5%; 15% | 784 fibre, lati 5,996, capillari ok, 52,9 fascicoli contro 52,1 |
| 6 | frazioni realizzate nella fibra (miofibrille, mitocondri); nuclei; finestre in z; determinismo | 5%; 3√n + 1; esatto | ok |
| 7 | bande del sarcomero a 2,2 µm; nessuna sovrapposizione a 3,7 µm | 10⁻¹⁵ | ok |
| 8 | 22a: fibre per tubo = Ā/h² (±0,5); adipociti nel grasso | — | fondatore 0: 36 muscoli, 7280 fibre |

**Correzione dichiarata della prova 5:** il primo stimatore dei fascicoli contava quelli distinti in una finestra larga 3 fascicoli, ed era dominato dal bordo (23 contro 13). Ora conta Σ 1/(fibre del fascicolo) su una regione interna di una finestra con margine. La tolleranza non è cambiata.

**Ambiente:** le prove sono state eseguite con il node di sistema, perché in questa sessione mancava `node_modules` con Electron. Le posizioni usano solo + − × ÷, √, `logEsatto` ed `expEsatto`, quindi non dovrebbero dipendere dal motore. La prova con `node strumenti/nodo.cjs` resta da fare.

### Parametri liberi e limiti, dichiarati

- **Liberi:**
  - F_INTERSTIZIO = 0,1 (banda 5–10% [R]);
  - F_SARCOPLASMA = 0,05;
  - giri di Lloyd = 3;
  - 60 fibre per fascicolo;
  - ℓ = 10 µm;
  - diametro tipico delle fibre 50 µm (vale solo dove i capillari non lo limitano).
- **Regolarità:** con 3 giri di Lloyd il mosaico è più regolare del vero. Il coefficiente di variazione delle aree è 0,10, contro 0,2–0,3 misurati [R]. Ridurre i giri sarebbe una taratura: se si fa, va dichiarata come tale.
- **Un solo tipo di fibra:** ossidative e glicolitiche dovrebbero emergere dal profilo d'uso, picco breve contro attività prolungata. È il passo successivo del muscolo.
- **Krogh semplificato:** senza mioglobina (diffusione facilitata), senza resistenza dentro il capillare, con capillari distribuiti a caso fra i vertici e non spaziati.
- **pO₂ ai capillari:** di norma è quella del mezzo, un limite superiore. Corpi senza pigmento e senza circolazione (dossier 20e) vanno collegati qui.
- **Vista:** i colori sono convenzionali, come in un vetrino. La resa fisica è 22g; la scala delle molecole è 22e.

### Prossimo
1. Tipi di fibra dal profilo d'uso.
2. 22c, osso: lamellare oppure con osteoni, dallo spessore.
3. 22e: dentro la fibra, le molecole con `bagno_pieno` (reticolo dei filamenti nella banda A: spessi ogni ≈40 nm [R], actina a 2,75 nm per subunità [R]).
4. 22g: resa fotorealistica dagli indici di rifrazione e dagli spettri dei pigmenti.

## 9. Fatto: 22g, la resa (microscopio, fibra 3D, molecole)

**Microscopio** (`src/vita/microscopio.js`, `strumenti/vista_microscopio.mjs` → immagine 7). Ematossilina–eosina spettrale:
Beer–Lambert sugli spettri dei coloranti, illuminante 3200 K, osservatore CIE 1931 (approssimazione di Wyman–Sloan–Shirley),
PSF gaussiana σ = 0,21 λ/NA, rumore di conteggio, vignettatura. I legami dei coloranti per µm sono [LIBERO].

**Fibra in 3D** (`strumenti/cellula3d.mjs` → `vista_cellula3d.html`, immagini 8–10). Campi di distanza in WebGL2; reticolo delle
miofibrille, mitocondri (stesso hash del modello), nucleo, capillari dal modello. **Aggiunti solo come forma** (posizione
plausibile, non calcolata): tubuli T e reticolo sarcoplasmatico con le triadi, reticolo endoplasmatico, ribosomi, Golgi,
glicogeno, gocce lipidiche, mRNA dai pori, globuli rossi, citosol volumetrico. Contrazione animata a volume costante (λ = 1 − 0,08·attivazione).
Corretto: il Golgi usciva dalla membrana e faceva un buco nero (ora ogni forma del citoplasma è intersecata con l'interno della fibra).

**Molecole** (`src/vita/molecole.js`, `strumenti/molecole3d.mjs` → `vista_molecole.html`, immagini 11–13; test `test_vita_molecole.mjs`).
Una fetta di 200 nm sotto il sarcolemma. Dai conti: raggi dalla massa (Erickson 2009, R = 0,066·M^⅓ nm); frazione di volume
dalla concentrazione (200 g/L nel sarcoplasma, 500 g/L nella matrice, v̄ = 0,73 mL/g [R]); riempimento a tre griglie
sfalsate con il lato più piccolo che non taglia la molecola più grande → realizzata 13,8% contro 14,6% attesa, matrice 32%
contro 37% (lo scarto è detto nella pagina); passo dei filamenti a = 2·d10/√3 = 42,7 nm (d10 = 37 nm [R]); actina con l'elica
genetica 2,75 nm / −166,15°; corone di miosina ogni 14,3 nm, tre teste ruotate di 40°; microtubulo di 13 protofilamenti;
glicogeno all'1,5% del volume in particelle β di 25 nm [R]; ribosomi dalle masse delle subunità. Specie del sarcoplasma: enzimi
della glicolisi, creatina chinasi, mioglobina, parvalbumina (quote [R], entro un fattore 2).
**Scelte illustrative, dichiarate**: colori; proteine solubili mostrate solo nei primi 20 nm della fetta (oltre il citosol è
opaco: cammino libero ≈4r/3φ ≈ 25 nm); moto browniano rallentato e confinato nella cella (il vero spostamento in 1 ms è ≈0,5 µm);
oscillazione delle teste di miosina senza ciclo chimico; caveole, lamina basale (giroide), pompe di membrana in posizioni
plausibili ma non calcolate. Le molecole sono sfere e gruppi di sfere, non strutture PDB.

Ambiente: senza Electron nel contenitore i test girano col node di sistema; le immagini con Playwright e SwiftShader.

### 9.1 Forme organiche e fluorescenza (dopo «troppo regolari, deve essere la realtà»)
- **Tipi di fibra** (istologia.js): tipo I al 50%, Vv_I/Vv_II = 2 [R: Howald 1985], media sulle fibre = Vv del progetto
  (correzione a media nulla). Al confocale le fibre lente sono più verdi (TOM20).
- **Contorno del sarcolemma**: un giro di Chaikin a tagli corti e uno normale (angoli appena smussati, fibre accostate come
  nelle sezioni vere), poi 96 punti con deformazione radiale a più armoniche (k = 3…12, ∝ 1/k, scarto 0,7 µm [LIBERO]);
  area restituita. I test restano verdi (interstizio, lati, CV).
- **Bug corretto**: i mitocondri sotto il sarcolemma erano contati «per metro» al posto di «per fetta», quindi tutti i siti
  erano pieni; tornava per caso (capacità della banda ≈ domanda con Vv 8%). Ora: attesi per fetta, riempimento ad acqua verso
  i capillari; se la banda è piena crescono di volume (come gli intermiofibrillari).
- **Microscopio**: la geometria dà i cammini per componente; H&E e fluorescenza ne sono due letture. Confocale: sezione
  ottica 0,88 λ/(n − √(n² − NA²)) [R], PSF σ = 0,21 λ/NA/√2, fotoni contati (Poisson), DAPI/TOM20/falloidina in falsi colori
  (immagine 14). Trame organiche dichiarate: fasci di collagene nell'interstizio, cromatina e contorno irregolare dei nuclei,
  lume dei capillari ovale e irregolare, campi di Cohnheim irregolari (posizione ±0,12 µm, raggio con E[r²] invariato).
- **Molecole**: mitocondrio deformato, creste ondulate e incomplete di lunghezza diversa, reticolo dei filamenti con
  disordine termico ≈2 nm, microtubulo piegato, reticolo sarcoplasmatico e membrana ondulati, caveole di 52–70 nm.

## 10. Verso la cellula emergente (richiesta: «deve prendere forma dalle leggi e dai processi vitali»)

Finora le viste (§ 9) prendono numeri dal modello ma **disegnano** le forme: mitocondrio, creste, reticolo dei filamenti,
membrane e granuli sono messi a mano. Il programma: ogni forma nasce da un processo con le sue regole, e il disegno legge il
risultato. In ordine (dal più verificabile):
1. **Glicogeno** da glicogenina, sintasi, enzima ramificante (+ fosforilasi e deramificante): granulo, strati, dimensione. — iniziato (22h).
2. **Citosol affollato** da dinamica browniana con volume escluso (niente griglia: struttura di liquido, g(r) misurabile).
3. **Filamenti**: actina dalla polimerizzazione (nucleazione, allungamento alle due estremità, treadmilling); il reticolo
   miofibrillare dall'equilibrio fra repulsione elettrostatica e pressione osmotica (passo d10 come risultato).
4. **Membrane**: forma dall'energia di Helfrich (curvatura, tensione, area) con proteine che impongono curvatura
   (caveolina → caveole; dimeri di ATP sintasi → creste).
5. **Mitocondrio**: fusione e fissione, area interna in eccesso → creste.
Ogni passo con un test sul risultato emergente contro la letteratura, tolleranze fissate prima.

### 10.1 Glicogeno, primo risultato (`src/vita/glicogeno.js`, `test/test_vita_glicogeno.mjs`)
Regole [R]: glicogenina innesca ≈8 residui; la sintasi aggiunge un glucosio se nel suo volume (raggio da 84 kDa) le altre
catene occupano < 50% [LIBERO, fissato prima]; il ramificante, con tratto esterno ≥ 11, stacca 7 residui e li attacca a ≥ 4
dal ramo precedente; catene = eliche di amilosio (0,133 nm per residuo, diametro 1,4 nm) che non si compenetrano.
**Emerge**: lunghezza media delle catene 12,6–13,4 (letteratura ≈13 ✓). **Non torna ancora**: grado di ramificazione 1,3
(letteratura 2) e la crescita **non termina** da sola (dove i rami non trovano posto le catene si allungano verso fuori;
a 200 000 glucosi: 39 strati, ≈90 nm). Sensibilità: la soglia d'accesso fra 0,2 e 0,4 non cambia nulla → il limite non è
l'accesso. Prossimo passo: fosforilasi e deramificante (la dimensione nel muscolo è un equilibrio fra sintesi e
demolizione, guidato dal consumo di glucosio della contrazione), e la flessibilità delle eliche (impilamento in doppie
eliche). Il granulo emergente **non** è ancora usato nelle immagini: lo sarà quando i test lo convalidano.
Aggiornamento: la sintasi ora sonda la densità centrata sul sito e anche il ramificante deve trovare posto; il risultato
non cambia (lunghezza 14,3, ramificazione 1,42, nessun blocco d'accesso: la densità media nel granulo, ≈1,45 glucosi/nm³ ×
0,205 nm³ ≈ 0,3, resta sotto la soglia 0,5). Quindi a governare è l'ingombro dei tubi, non l'accesso; la soglia **non**
viene abbassata per far tornare i conti. La strada resta la demolizione (fosforilasi + deramificante).

### 10.2 Citosol affollato (`src/vita/citosol.js`, `test/test_vita_citosol.mjs`)
Le proteine solubili non stanno più su griglie sfalsate: sfere dure (raggio dalla massa, Erickson) inserite a caso fino alla
φ della concentrazione e poi agitate con Metropolis (per sfere dure l'equilibrio è quello del moto browniano: ogni
spostamento senza urti è accettato). Vuoti, grappoli e ordine a corto raggio nascono dagli urti. Test (tolleranze fissate
prima): a φ 0,30 g(r) al contatto 2,23 contro Carnahan–Starling 2,48 (entro ±25%, il cassetto di 0,2 nm smussa il picco),
nessuna sovrapposizione, g → 1 lontano. Corretto un errore: con il periodico le celle della griglia devono dividere la
scatola esattamente. Sopra φ ≈ 0,3 l'inserimento casuale si blocca (limite ≈ 0,38): ora tutte le molecole entrano a caso e le sovrapposizioni
si sciolgono spingendo ogni coppia lungo la congiungente, poi l'agitazione di Metropolis cancella la memoria del
rilassamento (test: g(contatto) 2,57 contro 2,48).
**Nella vista molecolare** (immagini 11–13): le griglie sfalsate non ci sono più. Tre tessere periodiche 200×200×24 nm
(sarcoplasma φ 0,151/0,146, matrice 0,361/0,365, interstizio 0,020/0,022, nessuna molecola mancante) passano al
visore in due tessiture; il visore cerca le molecole in celle di 4 nm. Raggio d'urto = raggio dell'oligomero intero
(Erickson); i tetrameri disegnati come quattro lobi possono sporgere un poco oltre (scelta dichiarata). Limiti: la tessera
si ripete ogni 200 nm; le molecole non conoscono ancora filamenti e membrane (la regione le taglia, come prima): il passo
dopo è far nascere il liquido dentro la regione vera, con `dentro`.
**Luce** (richiesta: «non c'è luce»): prima una luce diretta senza ombre e la profondità che finiva nel nero. Ora un sole
caldo con ombre morbide (un raggio d'ombra per punto, nella scena stessa), cielo freddo diffuso con occlusione a due scale
(fessure fra molecole, cavità fra grappoli), rimbalzo caldo, bordo, e una foschia luminosa in profondità al posto del nero;
granelli di superficie ridotti (0,45 nm) perché si facevano ombra da soli. Tutto illustrativo: a questa scala la luce
visibile non forma immagini (λ ≫ molecole).
**Tavolozza** (richiesta: «più catchy, infrarosso, leggibile, cinematografica»): falso colore per famiglie di funzione
(glicolisi magenta → arancio, tamponi d'energia rosso eme e acquamarina, matrice viola/ultravioletto, membrane ambra,
filamenti avorio/cremisi/verde elettrico); ombre e foschia blu petrolio chiaro, luci ambra, curva a S leggera, vignettatura lieve; ombre mai nere (≥30% di luce, «troppo scuro»).
Poi «troppo luminoso… più traslucido, la luce che lo attraversa con un suo volume», «troppo saturo»: esposizione
intermedia; traslucenza (le parti sottili, stimate sondando la distanza dentro la superficie, lasciano passare il sole tinto);
luce in volume lungo il raggio dentro la fetta (12 campioni, ciascuno con il suo raggio d'ombra); separazione in
inchiostri ciano/magenta/giallo/nero con inchiostri smorzati (0,85) per non saturare; grana delle superfici dimezzata. Poi «anemico, sbiadito»: la velatura della luce in volume schiariva i neri → dimezzata; inchiostri 0,95, saturazione della base 1,2, nero e curva a S più decisi. Un'unica
tavolozza in `molecole3d.mjs` alimenta visore e legenda (prima i colori delle strutture erano scritti due volte).

### 10.3 Tutte le cellule: il batterio (`strumenti/batterio3d.mjs`, immagini 15–17)
Richiesta: «ora voglio tutte le cellule, batteri ecc.». Ordine: il procariote (già nella chimica dei luoghi,
`organismi.js`), poi i tessuti del modello: neurone (nervo), fibroblasto (connettivo), osteocita (osso), epitelio (bocca).
Il batterio è un gram-negativo del tipo di E. coli; numeri in `molecole.js` (`CITOPLASMA_BATTERIO`, `NUCLEOIDE_BATTERIO`,
`PERIPLASMA_BATTERIO`, `BATTERIO`), tutti [R] salvo dove detto:
- citoplasma 300 g/L (Zimmerman e Trach 1991), un terzo della massa nei ribosomi (Bremer e Dennis 2008): φ 0,223/0,219;
- nucleoide senza membrana, con bordo irregolare, senza ribosomi (Bakshi 2012); proteine 150 g/L [LIBERO];
- DNA: catena semiflessibile (`catena()` in `citosol.js`) con persistenza 50 nm (Hagerman 1988), 15 g/L → 13,5 µm di
  DNA per tessera; test: <t·t(s)> = exp(−s/P) entro 0,05 a 10, 50, 100 nm. La forma dei fili nasce dalla rigidità;
- periplasma 21 nm (Matias 2003) con proteine leganti a 150 g/L; peptidoglicano in due strati, catene circonferenziali,
  ponti peptidici al 40% [R: ordine di grandezza];
- membrana esterna asimmetrica con porine trimeriche fitte e catene O del lipopolisaccaride (4–18 nm); membrana interna
  con trasportatori e ATP sintasi.
Tessera del liquido 600×200×24 nm (con 200 nm si vedevano file uguali di ribosomi). Visore: lo stesso del muscolo
(luce, traslucenza, luce in volume, grading), scena e colori propri. Limiti: niente flagello né pili; il ribosoma è
disegnato come due lobi; la tessera è periodica; il nucleoide non è ancora compattato dalle proteine (HU, Fis piegano
il DNA: oggi sono solo nel liquido).

### 10.4 Il neurone: una sinapsi eccitatoria (`strumenti/neurone3d.mjs`, immagini 18–21)
Numeri in `molecole.js` (`CITOSOL_PRE`, `CITOSOL_POST`, `PSD`, `FESSURA`, `SINAPSI`). Che cosa emerge e da che cosa:
- **vescicole** (42 nm, Takamori 2006): liquido di sfere al 25% del bottone [R: 20–30%]; restano quelle tutte sopra la
  membrana (363 di 430); sulla zona attiva (Ø 300 nm) chi è entro 12 nm [LIBERO] si aggancia (SNARE): 4 agganciate;
- **citosol presinaptico**: nasce *fra* le vescicole (stesso riferimento; nessuna proteina dentro una vescicola);
- **fessura** di 20 nm (Zuber 2005): recettori AMPA a Y e coppie neurexina–neuroligina come liquido nella fessura;
- **densità postsinaptica** spessa 40 nm a 400 g/L [LIBERO] (PSD-95, CaMKII, SynGAP, Shank/Homer);
- **actina F** della spina: filamenti rigidi (persistenza 10 µm, Gittes 1993) lunghi 100–400 nm, quantità da 17 g/L.
Il visore ora dà a ogni liquido la sua tessera (le vescicole non entrano in una tessera spessa 24 nm) e conosce le forme
(proteina, vescicola con V-ATPasi, recettore, asta, filamento). Corretto il rilassamento del liquido contro le pareti
(si bloccava: ora la molecola scivola lungo la parete; 34 giri invece di 3000). Limiti: proiezioni dense e recettori poco
visibili sotto la folla; niente microtubuli nel bottone; i canali del calcio sono ellissoidi.

### 10.5 Il fibroblasto e la matrice (`strumenti/fibroblasto3d.mjs`, immagini 22–24)
- **Bande del collagene** in forma chiusa (`bandeCollagene()`): molecole di 300 nm sfalsate di D = 67 nm (Hodge e
  Petruska) → vuoto 0,52 e sovrapposizione 0,48 del periodo; misure 0,54/0,46 (test, tolleranza 0,05). Nel vuoto la
  fibrilla è più sottile (4 molecole per sezione invece di 5) e più scura: le bande non sono disegnate a mano.
- **Fibrille** parallele, Ø 50–100 nm [R], sezione = liquido di dischi al 30% [R: 0,2–0,4] (`liquido({piano:true})`):
  12 fibrille, φ 0,26; tenute solo intere e lontane dalla membrana.
- **Acido ialuronico**: catene da ≈1 MDa (2,5 µm) con persistenza 6 nm (Cowman 2015), 1 g/L → gomitoli larghi.
- **Cellula**: citosol 200 g/L, cisterna del reticolo ruvido (lume 40 nm) con HSP47, PDI, prolil idrossilasi, BiP;
  ribosomi sulla faccia citosolica, uno ogni ≈30×30 nm [R] (disposti su griglia con scarto: non ancora un liquido).
Corretti nel liquido: le aree nel caso piano e la normalizzazione dei pesi delle specie. Le viste interattive del
batterio, del neurone e del fibroblasto non sono più nel repository (24–50 MB): si rigenerano con il loro script.

### 10.6 L'osteocita nel canalicolo (`strumenti/osteocita3d.mjs`, immagini 25–27)
Numeri in `molecole.js` (`OSSO`, `FLUIDO_PERICELLULARE`, `CITOSOL_OSTEOCITA`). Il piano z = 0 taglia per il lungo un
processo (Ø 120 nm) nel canalicolo (Ø 260 nm, spazio pericellulare ≈70 nm, You 2004).
- **fascio d'actina** nell'asse del processo: dischi d'ingombro a passo 12 nm (fimbrina/fascina) [R] → 15 filamenti;
- **fibre d'ancoraggio** (perlecano) dal processo alla parete: liquido di dischi sulla superficie srotolata, passo medio
  30 nm [LIBERO: le stime vanno da 7 a 40 nm] → 304 fibre; filo con domini globulari;
- **lamina limitante** sulla parete del canalicolo (strato organico, ≈9 nm) [R: ordine di grandezza];
- **matrice ossea**: fibrille Ø 70–110 nm al 45% [R: 0,4–0,5], sezione = liquido di dischi fuori dal canalicolo (23);
  **idrossiapatite**: piastrine 32×25×3 nm con l'asse c lungo la fibrilla (Weiner e Traub 1992), *solo nelle zone di vuoto*
  delle bande (dove l'assemblaggio sfalsato lascia spazio): la periodicità del minerale viene da `bandeCollagene()`.
Limiti: manca il minerale fra le fibrille (nell'osso è la parte maggiore); le fibrille sono tutte parallele (una lamella);
10 piastrine per zona di vuoto [LIBERO].

### 10.7 L'epitelio della bocca: il desmosoma (`strumenti/epitelio3d.mjs`, immagini 28–30)
Numeri in `molecole.js` (`EPITELIO`, `PLACCA`, `CITOSOL_CHERATINOCITA`). Due cheratinociti, due desmosomi Ø 440 nm [R].
- **caderine** (5 domini EC, sporgenza 17 nm, Al-Amoudi 2007): liquido di dischi su ciascuna membrana, passo 9 nm
  [LIBERO] → 4313; nella fessura di 30 nm le punte delle due cellule si sovrappongono a metà: la **linea densa** non è
  disegnata, è dove le due file si incontrano (tutte le punte passano la metà di 1–3 nm);
- **placca densa** spessa 20 nm (desmoplachina, placoglobina, placofilina) a 400 g/L [LIBERO];
- **cheratina**: filamenti Ø 10 nm, persistenza 500 nm [R], metà ancorati alle placche (partono verso l'interno della
  cellula), metà liberi; troncati dove entrerebbero nella fessura. 15 g/L [LIBERO, ridotta per leggibilità].
Il visore legge fino a 64 voci per cella (le caderine sono fitte). Limiti: fuori dai desmosomi la fessura è vuota
(niente glicocalice né giunzioni strette); la cheratina non forma ancora fasci (tonofilamenti).

**Stato del giro «tutte le cellule»**: muscolo (11–14), batterio (15–17), neurone (18–21), fibroblasto (22–24),
osteocita (25–27), epitelio (28–30). Tutti con lo stesso motore: liquidi agitati, catene semiflessibili, bande in forma
chiusa, la stessa luce. Prossimo: un visore condiviso (oggi ogni modello è una copia del precedente), i difetti
segnati sopra, poi le altre cellule del corpo (sangue: globulo rosso ed emoglobina; fegato; cellula vegetale).

### 10.8 Il globulo rosso: la rete di spettrina (`strumenti/eritrocita3d.mjs`, immagini 31–33)
La membrana è parallela al taglio e la si guarda da dentro la cellula. Numeri in `molecole.js` (`GLOBULO_ROSSO`, `ERITROCITA`).
- **nodi** (complessi giunzionali con un filamento d'actina di 37 nm): liquido di dischi nel piano con la densità di un
  reticolo triangolare di passo 75 nm (Liu, Derick e Palek 1987); ingombro 0,42·a [LIBERO];
- **legami**: due nodi più vicini di 1,35·a si legano con un tetramero di spettrina (contorno 200 nm, persistenza 15 nm
  [R]); la catena è una passeggiata semiflessibile corretta perché finisca sul nodo vicino (ponte), quindi a riposo
  resta raggomitolata. **Emerge** la topologia: vicini per nodo {3:2, 4:11, 5:60, 6:89, 7:34, 8:1}, media 5,74, cioè
  per lo più esagoni con difetti a 5 e 7, come nelle immagini al microscopio elettronico della rete distesa (Liu 1987);
- **banda 3**: liquido di dischi nella membrana, passo medio 25 nm [R] → 1536;
- **emoglobina** a 330 g/L (φ 0,241), tetrameri; mostrata solo a sinistra (spaccato dichiarato) perché è opaca.
Il visore di questa vista legge fino a 96 voci per cella; la tessera dell'emoglobina è più piccola (600×400 nm), altrimenti
la tessitura superava il limite del browser.

### 10.9 La cellula vegetale: parete e cloroplasto (`strumenti/vegetale3d.mjs`, immagini 34–36)
Una cellula di foglia tagliata. Da sinistra:
- **parete**: 12 strati da 14 nm; in ogni strato le microfibrille di cellulosa (Ø 3,2 nm) sono un liquido di dischi nella
  sezione, a passo medio 20 nm [R]; ogni strato è ruotato di 30° sul precedente (parete elicoidale [LIBERO, R]) → 392
  microfibrille. Manca la matrice (pectine, emicellulose);
- **membrana plasmatica** e **microtubuli corticali** (13 protofilamenti, passo 60 nm), paralleli alle microfibrille dello
  strato più interno (imposto: nella cellula vera le cellulose sintasi corrono lungo i microtubuli [R]);
- **citosol** a 150 g/L [LIBERO] (17 880 molecole);
- **cloroplasto**: involucro doppio; stroma con Rubisco a 250 g/L (φ 0,182), mostrato solo in una fascia (spaccato);
  un granum di 10 tilacoidi (passo 16 nm, membrana 4, lume 4,5 → **spazio fra due tilacoidi 3,5 nm**) aperto a gradini,
  e tre lamelle dello stroma tali da fare il 25% della membrana [R].

**La regola che sistema i fotosistemi.** In ogni membrana i complessi (PSII, LHCII, b6f, PSI, ATP sintasi, in proporzioni
[R]) sono un liquido di dischi (impronta dall'area). Poi un complesso che sporge verso lo stroma più dello spazio fra due
tilacoidi appressati non può stare lì: scambia il posto con uno della stessa impronta su una faccia libera (tetto e fondo
della pila, lamelle). Risultato: nei grana appressati PSII 100%, LHCII 74%, b6f 68%, PSI 0%, ATP sintasi 0%; 40 PSI su
≈2300 restano senza posto. È la segregazione laterale osservata (Andersson e Anderson 1980: PSII ≈85% nei grana, PSI e
ATP sintasi nelle lamelle e ai margini, b6f ovunque), ma più netta: qui contano solo gli ingombri, mentre la pila vera la
tengono insieme le cariche di LHCII e i margini curvi ospitano anche PSI. I 40 senza posto dicono che, con queste
proporzioni, servirebbe più membrana libera del 25%.
Il tetto del primo tilacoide (faccia libera) mostra le teste delle ATP sintasi e il PSI; i gradini più bassi (facce
appressate, scoperte dallo spaccato) solo PSII, LHCII e b6f.

Aggiornamento (aspetto meno geometrico): membrane come doppio strato di teste lipidiche a grani con le code sul taglio;
complessi composti dalle loro subunità; microfibrille a catene; pectine (471 catene da 120 nm) nella parete; dischi di raggio,
asse e orlo diversi, lamelle a nastro sinuoso; si aggiungono le «altre di membrana» (piccole, quota 0,6 [LIBERO]) e
l'occupazione sale a 0,58. Nuovo risultato: PSII 99% nei grana appressati, LHCII 74%, b6f 66%, altre 68%, PSI e ATP sintasi
0%, nessuno senza posto. Il liquido (citosol.js) ora toglie le poche molecole incastrate contro pareti concave (≤0,1%,
contate fra le mancate) invece di fermarsi.

Prossimo: un visore condiviso (oggi ogni modello è una copia), poi il fegato.

### 10.10 Il fegato: epatocita e spazio di Disse (`strumenti/fegato3d.mjs`, immagini 37–39)
Il bordo di un epatocita tagliato. Da sinistra:
- **plasma del sinusoide** a 70 g/L [R];
- **endotelio a setaccio**, spesso 60 nm, con fenestre Ø 100 nm che occupano il 7% dell'area (Wisse 1970) [R]. Le fenestre sono un liquido di dischi; il plasma entra nello spazio di Disse attraverso di esse;
- **spazio di Disse** di 220 nm [R], con i microvilli dell'epatocita (Ø 90 nm, liquido di dischi, φ 0,3 [LIBERO]) e un fascio di 12 filamenti d'actina in ciascuno. La membrana è una sola superficie: piano più microvilli, uniti;
- **citoplasma** a 200 g/L, con i tubuli del reticolo liscio (Ø 44 nm, catene semiflessibili) coperti di citocromi P450 dal lato del citosol.

**Glicogeno.** La particella β non è disegnata a mano: la fanno crescere gli enzimi (glicogeno.js) fino a 55 000 glucosi [R].
- Il raggio di girazione viene 16,4 nm, cioè una sfera piena di raggio 21 nm (Ø 42).
- Nel fegato le β misurano Ø 20–30 nm, quindi il nostro granulo è meno denso del vero. È lo stesso difetto noto della crescita (ramificazione bassa).
- Le rosette α nascono per aggregazione balistica di 12 β [LIBERO]: raggio medio ≈ 124 nm, cioè Ø ≈ 250 nm, dentro la banda vera di 0,1–0,3 µm.
- Le rosette sono inserite a caso senza sovrapporsi, fino a φ 0,3.
- Fosforilasi ed enzima deramificante in `cresci` (`fosforilasi`: probabilità per passo di accorciare una catena A oltre 4 glucosi; sotto, la catena è tolta). Con 0,2 e 0,4 il raggio non cambia (Rg 16,2–16,3 nm, ramificazione 1,39–1,42): il ricambio non compatta il granulo.
- Ipotesi da verificare [R]: la molecola teorica a 12 livelli di Meléndez-Hevia (1993) ha raggio ≈ 21 nm, come la nostra; le β viste al microscopio (20–30 nm) potrebbero essere particelle incomplete o disidratate. Da rileggere prima di cambiare le regole.

### 10.11 Completamenti (10 dicembre)

- **Batterio**: il flagello (anello C, anello MS, 11 statori, asta, anelli P e L, uncino curvo, filamento di 11 protofilamenti) attraversa le due membrane e il peptidoglicano, che hanno fori veri. Immagine 40.
- **Epitelio**: la cheratina è in fasci (tonofibrille) di 8 filamenti attorcigliati lentamente attorno a una catena semiflessibile, non in filamenti singoli.
- **Osso**: c'è il minerale fuori dalle fibrille. Sono lamelle di idrossiapatite 32 × 25 × 3 nm [R Weiner e Traub], tangenti alla fibrilla più vicina, inserite a caso senza sovrapporsi, in colonne lungo l'asse.
  - Raggiungono il tetto scelto: 18% dello spazio fra le fibrille. Il tetto è LIBERO; [R Schwarcz 2014: ≈ 70% del minerale è extrafibrillare].
- **Sinapsi**:
  - le proiezioni dense sono ammassi di proteine (grani di 3–4 nm), non coni pieni;
  - i recettori AMPA sono tetrameri (transmembrana, quattro domini del ligando, due coppie di domini N a Y) [R Sobolevsky 2009];
  - restano di fronte alla densità postsinaptica, dove PSD-95 li ancora; fuori ne resta il 15% [quota LIBERO].
- **Citosol** (`liquido`): se dopo il rilassamento restano incastrate meno dello 0,1% delle molecole, sono tolte e contate; oltre quella soglia l'errore resta.
- **Visore comune**: le parti identiche dei 9 visori molecolari sono ora in `strumenti/visore_comune.mjs`, cioè 142 righe:
  - intestazione;
  - funzioni GLSL di hash, rumore, smin e rotazione;
  - lettura delle tessere;
  - luce, camera e interfaccia.

  I modelli le richiamano con `@@comune:nome@@` e i generatori le rimettono con `assembla()`. Il risultato è identico byte per byte ai visori di prima. Fanno eccezione fegato e vegetale, dove tre righe hanno solo cambiato posto. Correggere una volta la camera o la luce vale ora per tutte le cellule.
- **Sinapsi**:
  - il visore leggeva la fessura con la tessera spostata di 20 nm: recettori e coppie di adesione cadevano fuori dalla fessura e non si vedevano. Corretto;
  - il recettore ha misure in nm (≈ 14 nm sopra la membrana), non più legate al raggio della subunità.
- **Osso**: le lamelle extrafibrillari si posano sulla fibrilla o si impilano su una lamella già posata [R Schwarcz 2014: pile di lamelle]. Raggiungono il tetto del 18%.
