# 0 — Mappa della vita in stateyour

*Prima consegna della chat «vita» (ramo `claude/vita`), 5 dicembre 2026. Solo mappa: nessun codice.*

## Marche e limiti di questa mappa

- **Marche** (le stesse di `reports/Regole per la vita in potenza.md`):
  - **[V]** letto sul testo della fonte;
  - **[Va]** letto nel riassunto o in una fonte secondaria;
  - **[R]** ricordato, non riletto in questa sessione;
  - **[C]** calcolato;
  - **[P]** proposto qui.
- **Che cosa è questa mappa.** È un indice, non un dossier di prototipo. Le fonti primarie lette per intero, le equazioni complete e le tolleranze arrivano nel dossier di ciascun prototipo (§ 4), prima del suo codice. Qui ogni numero porta la sua marca. Dove la marca è [R], il numero va riletto prima di entrare nel codice.
- **Da dove riparte.** Riparte dal rapporto «Regole per la vita in potenza» e dalle sue note: 46 rilevatori passivi, pozzi, `cheCosaChiede`, `albero_vita.js`. Non lo ripete: lo aggancia scala per scala.

## 1. Che cosa c'è già nel codice (letto il 5/12)

| Modulo | Che cosa dà alla vita | Stato |
|---|---|---|
| `molecole_reazioni.js` | reazioni da regole generali sui siti del grafo; velocità di Eyring con barriera di Marcus/Blowers–Masel; catalisi acido–base (Brønsted), ioni, superfici; fotolisi da `fotoni()` | buono; superficie ×30 è **[PARAMETRO LIBERO]** |
| `molecole_pozzi.js` | vite misurate per classe di legame (Ross e Deamer 2016; Wolfenden 2006…) | c'è: i pozzi del rapporto sono stati fatti |
| `molecole_rete.js` | `rete()` pigra con `verso`; `evolvi` (equazioni differenziali); `stazionarie`; `autocatalitici` (Blokhuis 2020); `raf()` | `atomiMassimi` ora è ∞ di default; **`raf()` non è Hordijk–Steel** (vedi sotto) |
| `molecole.js` `reteDelLuogo` | dal luogo (T, P, pH, gas, ioni, minerali, luce, a_w) alla rete | `scalaPrebiotica = 10⁻³` è **[PARAMETRO LIBERO]** |
| `bagno_luogo.js`, `minerali_celle.js` | fasi del punto: aria, campione d'acqua (`mare.js`), grano minerale, poro, saturazione | la vita legge da qui |
| `albero_vita.js` | albero coalescente delle specie (Lambert e Stadler 2013), pigro | fatto e provato |
| `src/tempo/istante.js`, `orologio.js` (ramo `claude/dinamica-reversibile`) | istante esatto `{s, fs}`; orologio con salti; regimi A, B, C | da usare per ogni fenomeno |
| `lingua.js`, `misura.js` | rami nell'indirizzo: `#{evento: esito}` con un peso per esito | serve un esito **senza peso** (§ 2.3) |

**Due difetti trovati in `raf()`** [C, letto nel sorgente]:

1. Qualunque ione o minerale presente fa contare come catalizzata **ogni** reazione catalizzabile. Nell'acqua di mare quindi la RAF è banale: ogni chiusura del cibo è una RAF.
2. La catalisi è generica: una specie con un pKa vicino al pH catalizza tutte le addizioni e sostituzioni. Hordijk–Steel chiede invece un insieme C ⊆ X × R, cioè chi catalizza **quale** reazione. Senza specificità la RAF non dice niente.

Il prototipo 1 rifà la funzione.

## 2. Le scale

Ogni scala ha questa forma: **fenomeni**, **regime** (A forma chiusa, B campione d'equilibrio, C integrazione a finestre), **leggi e parametri**, **che cosa si calcola dove si guarda**, **ignoto → ramo**.

### 2.0 Il luogo (ingresso, non vita)
- **Che cosa dà:** T, P, pH, salinità e cationi uno per uno, gas disciolti, minerali e pori, flusso UV a 200–280 nm, energia redox (H₂/CO₂, Fe²⁺), cicli umido–secco, scariche.
- **Da dove:** `bagno_luogo.js`, `mare.js`, `chimica.js`, il clima, `fotoni()`.
- **Che cosa manca e va chiesto alla chat principale:**
  - il flusso attinico al suolo come grandezza esposta;
  - il ciclo umido–secco come serie del clima;
  - il ΔG catabolico del luogo, cioè le coppie redox disponibili (§ 2.5).

### 2.1 Mattoni (chimica prebiotica)
- **Fenomeni:**
  - sintesi di HCN e H₂CO;
  - le cascate (Strecker, formosio, nucleobasi);
  - il bilancio sorgente–pozzo;
  - le concentrazioni nel ciclo di evaporazione e gelo.
- **Regime:**
  - **B** per lo stato stazionario: c* = F/(h·k_tot), con k_tot = k_idr(T, pH) + J_UV + v/h;
  - **A** per il ciclo periodico: la soluzione chiusa dell'equazione lineare a coefficienti periodici, che è un fattore di Floquet per ciclo;
  - **C** solo per i transitori dopo un evento (un impatto, un'eruzione).
- **Leggi e parametri:**
  - Eyring e i pozzi già nel codice;
  - pozzi delle nucleobasi, k = 10^(a/T + b) (Pearce et al. 2017, [PMC5664528](https://pmc.ncbi.nlm.nih.gov/articles/PMC5664528/)) [V nel rapporto];
  - ribosio (Larralde et al. 1995, [PMC41115](https://pmc.ncbi.nlm.nih.gov/articles/PMC41115/)) [V nel rapporto];
  - HCN dai fulmini (Chameides e Walker 1981) [R];
  - HCN fotochimico (Zahnle 1986; Tian et al. 2011) [R];
  - apporto meteoritico (Chyba e Sagan 1992) [R], con la sua incertezza di un ordine di grandezza;
  - soglia UV della via cianosolfidica (Rimmer et al. 2018) [V nel rapporto].
- **Dove si guarda:**
  - dalla regione al metro: concentrazioni stazionarie per specie, funzione pura del luogo e dell'epoca;
  - sotto il micron: le molecole entrano nel bagno come fase disciolta, con le frazioni molari e il totale conservato (regola 2).
- **Ignoto → ramo:**
  - lo scenario (pozze di terraferma o sorgenti alcaline), quando il pianeta permette entrambi;
  - la redox dell'aria hadeana, se il modello del pianeta non la fissa.

  Sono rami con il peso **dichiarato ignoto** (§ 2.3), non scelti a mano.

### 2.2 Reti di reazioni e RAF *(compito 6 passato a questa chat)*
- **Fenomeni:**
  - la rete del luogo;
  - i cicli autocatalitici stechiometrici;
  - le RAF e le loro sotto-RAF;
  - le fluttuazioni a pochi esemplari in un poro.
- **Regime:**
  - **B** dove la rete è bilanciata nei complessi: la distribuzione stazionaria della master equation è un prodotto di Poisson in forma chiusa (Anderson, Craciun e Kurtz 2010, Bull. Math. Biol. 72, 1947) [R]. È un campione esatto per indirizzo, senza simulare;
  - **C** altrimenti: Gillespie (1977) esatto, ibrido con le specie abbondanti continue (Haseltine e Rawlings 2002) [R], a finestre con un istante d'inizio. È lo specchio della regola 2: sotto la soglia di esemplari è discreto, sopra è continuo, e la massa si conserva.
- **Leggi:**
  - RAF secondo Hordijk e Steel 2004 (J. Theor. Biol. 227, 451): l'algoritmo maxRAF a punto fisso, polinomiale [R];
  - soglia dell'ordine di 1–2 reazioni catalizzate per molecola (Hordijk, Kauffman e Steel 2011) [R];
  - cicli secondo Blokhuis, Lacoste e Nghe 2020 [già nel codice].
- **Il nodo:** chi catalizza **quale** reazione deve venire dalla chimica e non da una probabilità p. Lo si costruisce così [P]:
  - acido–base generale **per sito**, con la relazione di Brønsted sulla differenza di pKa tra catalizzatore e substrato, e non «qualunque pKa vicino al pH»;
  - ioni metallici con le costanti di complesso del codice;
  - superfici minerali per adsorbimento (isoterma di Langmuir, con l'area dal poro di `minerali_celle.js`);
  - autocatalisi vera dove la rete la contiene (formosio).

  C'è un margine: il fattore 10 della relazione di Brønsted entra come incertezza, e la RAF si dichiara **robusta** solo se esiste agli estremi della banda.
- **Dove si guarda:** alla scala del poro (da 1 nm a 10 µm) il volume del poro dà gli esemplari: N = c·V·N_A. Un esempio: 10⁻⁹ M in 1 µm³ fa circa 0,6 esemplari, quindi è discreto. Sopra il poro conta la media, che resta il padre più una correzione a media nulla (regola 1).
- **Ignoto → ramo:** niente a questa scala. È chimica con leggi; l'incertezza sta nelle bande dei parametri.

### 2.3 Polimeri, copia, primo replicatore, e il ramo dell'abiogenesi
- **Fenomeni:**
  - la condensazione con la sua dipendenza da a_w;
  - l'allungamento su argilla (Ferris et al. 1996, Nature 381, 59: fino a circa 50 unità) [R];
  - la copia senza enzimi su stampo;
  - la soglia d'errore.
- **Regime:**
  - **B** per la distribuzione delle lunghezze all'equilibrio di condensazione (Flory);
  - **A** per la soglia d'errore, L_max ≈ ln σ/(1 − q) (Eigen 1971) [R];
  - **C** per la copia (velocità e fedeltà misurate dal gruppo di Szostak: Rajamani et al. 2010; Leu et al. 2011) [R].
- **Ignoto → ramo:** **la nascita della vita nel luogo**, cioè se una rete diventa un replicatore ereditario. La probabilità è ignota e **non si fissa** (consegna dell'utente). Nella lingua dell'indirizzo è l'evento `vita/abiogenesi` del luogo, con esiti {0 = no, 1 = sì} e un **peso dichiarato ignoto**.
  - Serve a `misura.js` una forma «esito senza misura», che la vista non media. La propongo alla chat principale come aggancio minimo.
  - La disuguaglianza del rapporto (il gradino è *possibile* nel luogo) decide se il ramo si può aprire.
  - L'utente decide se aprirlo.

### 2.4 Protocellule
- **Fenomeni:**
  - l'aggregazione degli anfifili (concentrazione micellare critica);
  - le vescicole, la loro crescita e la divisione;
  - la permeabilità;
  - l'incapsulamento di una RAF;
  - l'accoppiamento metabolismo–stampo–membrana (chemoton).
- **Regime:**
  - **B** per l'autoassemblaggio, all'equilibrio d'aggregazione: parametro d'impacchettamento di Israelachvili e legge della CMC con la catena;
  - **C** per crescita e divisione (Zhu e Szostak 2009) [R] e per la divisione di Gánti a superficie raddoppiata.
- **Parametri:**
  - CMC e stabilità degli acidi grassi contro Mg²⁺ e sale (Monnard et al. 2002; Apel et al. 2002) [R];
  - permeabilità ai nucleotidi (Mansy et al. 2008) [R].

  Sono letti contro i cationi uno per uno del luogo.
- **Dove si guarda:** dai 10 µm ai 100 nm le vescicole sono oggetti discreti campionati da una densità; sotto, la membrana entra nel bagno come fase.
- **Ignoto → ramo:** l'incapsulamento riuscito appartiene allo stesso ramo `vita/abiogenesi`, perché è il suo esito.

### 2.5 Primi organismi (LUCA, procarioti)
- **Fenomeni:**
  - la biomassa che il luogo può reggere;
  - il metabolismo dominante (acetogenesi o metanogenesi con H₂/CO₂);
  - il ritmo di crescita.
- **Regime A, forma chiusa, senza simulare le cellule:**
  - energia disponibile: ΔG_r del luogo (Amend e Shock 2001) [R];
  - potenza di mantenimento: Tijhuis et al. 1993, legge di Arrhenius [R]; potenza basale (LaRowe e Amend 2015) [R];
  - resa di crescita dalla dissipazione di Gibbs (Heijnen e van Dijken 1992) [R].

  Da questi viene la biomassa stazionaria: B* = (flusso di energia − mantenimento)/costo. È un integrale chiuso sotto il pixel (regola 3).
- **Parametri:**
  - LUCA a circa 4,2 Ga (Moody et al. 2024, Nat. Ecol. Evol.) [R], con un intervallo dell'ordine di ±0,1 Ga;
  - metabolismo H₂-dipendente con la via di Wood–Ljungdahl (Weiss et al. 2016) [R].
- **Dove si guarda:** la densità di cellule per m³, poi le cellule campionate per indirizzo sotto i 100 µm, poi le loro molecole nel bagno (le proteine vengono dall'atlante `molecole_pdb`).
- **Ignoto → ramo:** quando e se nascono gli eucarioti; tempi e pesi seguono le regole del rapporto (passi difficili).

### 2.6 Tappeti microbici e fotosintesi
- **Fenomeni:**
  - la stratificazione per luce, O₂ e H₂S;
  - le lamine e gli stromatoliti;
  - la fotosintesi anossigenica e poi quella ossigenica.
- **Regime:**
  - **B** per i profili stazionari, cioè reazione e diffusione 1D con l'attenuazione di Beer–Lambert sugli spettri dei pigmenti. Ha soluzione chiusa a tratti per cinetiche di ordine zero e uno;
  - **A** per il ciclo giorno–notte.
- **Parametri:**
  - curva fotosintesi–irradianza (Jassby e Platt 1976) [R];
  - profili misurati (Revsbech e Jørgensen 1986) [R].
- **Ignoto → ramo:** **la nascita della fotosintesi ossigenica**. Sulla Terra è indicata tra circa 3,0 e 2,7 Ga, con il Grande Evento Ossidativo a circa 2,4–2,2 Ga (Poulton et al. 2021) [R]: un solo campione, quindi è un ramo.

### 2.7 Pluricellulari ed ecosistemi
- **Fenomeni:**
  - il limite di diffusione dell'O₂ sulla taglia;
  - la biomassa per livello trofico;
  - la ricchezza di specie.
- **Regime A/B:**
  - raggio massimo senza trasporto, r ≈ √(6·D·C/M) [C, già nel rapporto];
  - teoria metabolica (Brown et al. 2004) [R];
  - efficienza trofica di circa il 10% con la sua dispersione (Pauly e Christensen 1995) [R];
  - specie da `albero_vita.js`.
- **Dove si guarda:** coperture per tipo a scala di regione; individui campionati per indirizzo sotto il metro. Le forme vengono dai «meccanismi generatori» del rapporto, non da modelli disegnati.
- **Ignoto → ramo:** i passi difficili (pluricellularità complessa, terre emerse colonizzate) e i loro tempi.

### 2.8 Biosfera e pianeta (aria e colore)
- **Fenomeni:**
  - l'O₂ e il CH₄ biologici;
  - il bilancio del carbonio organico sepolto;
  - l'albedo e il colore.
- **Regime A** sui milioni di anni: bilanci a serbatoi (modelli tipo COPSE, Lenton et al. 2018) [R], letti all'istante t di `istante.js`.
- **Colore:**
  - la riflettanza della superficie è la media pesata delle coperture (pigmenti, suolo, acqua): la somma si conserva da un pixel all'altro (regola 2), e lo zoom resta continuo perché ogni scala è la media della più fine;
  - spettri d'assorbimento misurati dei pigmenti: clorofille a e b, batterioclorofille, carotenoidi, ficobiline;
  - bordo rosso della vegetazione, circa 700 nm (Seager et al. 2005) [R];
  - pigmenti sotto altre stelle (Kiang et al. 2007) [R];
  - retinale («Terra viola», DasSarma e Schwieterman 2018) [R].
- **Ignoto → ramo:** quale pigmento domina sotto una data stella. È un ramo con il peso della resa fotonica dove la legge c'è (Kiang); altrimenti il peso è dichiarato ignoto.

## 3. Verifica del compendio (`compendio_da_verificare.md`)

**Esiti possibili:**
- **verificata**;
- **parziale** (giusta con una correzione);
- **sbagliata**;
- **senza fonte**.

[V]/[Va] indicano che l'esito è stato controllato in questa sessione su una fonte; [R] che è ricordato e va riletto prima di usarlo.

| # | Affermazione del compendio | Esito | Nota e link |
|---|---|---|---|
| 1 | Bombardamento Tardivo a ~3,9 Ga, dovuto al modello di Nizza | **contestata** | le età Ar–Ar degli Apollo possono essere un artefatto di campionamento (Boehnke e Harrison 2016, [PNAS 113, 10802](https://doi.org/10.1073/pnas.1611535113)) [R]; l'instabilità dei giganti è oggi preferita precoce, < 100 Ma (Nesvorný et al. 2018, [Nat. Astron. 2, 878](https://doi.org/10.1038/s41550-018-0564-3)) [R]. Per stateyour: il ritmo degli impatti viene da `impatti.js`, non da un picco a 3,9 Ga |
| 2 | Il bombardamento sterilizzò ripetutamente la crosta e vaporizzò gli oceani | **sbagliata** | anche un bombardamento intenso lascia abitabile gran parte della crosta (Abramov e Mojzsis 2009, [Nature 459, 419](https://doi.org/10.1038/nature08015)) [R] |
| 3 | CO₂ fino a 10–100 bar | **parziale, molto incerta** | ~100 bar solo subito dopo l'oceano di magma, poi sequestrata in decine di Ma (Zahnle et al. 2010) [R]. A 4,0 Ga il modello del ciclo del carbonio dà pH oceanico 6,6 (+0,6/−0,4, 2σ) e un clima temperato (Krissansen-Totton et al. 2018, [PNAS, PMC5910859](https://pmc.ncbi.nlm.nih.gov/articles/PMC5910859)) [Va]. Kadoya et al. 2020 propongono un Adeano freddo con CO₂ moderata ([pdf](https://faculty.washington.edu/dcatling/Kadoya2020_Cold_Moderate_pCO2_Hadean.pdf)) [Va]. Per stateyour: la CO₂ viene dal modello del pianeta |
| 4 | Sole giovane meno luminoso del 25–30% | **verificata, con una precisazione** | circa il 30% a 4,57 Ga e circa il 25% a 3,8–4,0 Ga (Gough 1981, Sol. Phys. 74, 21) [R]. È la luminosità bolometrica, non la sola radiazione «visibile» |
| 5 | Mantello hadeano vicino al tampone FMQ (fayalite–magnetite–quarzo) | **verificata** (lo zircone dice FMQ, non «titanomagnetite») | Trail, Watson e Tailby 2011, [Nature 480, 79](https://doi.org/10.1038/nature10655) [R] |
| 6 | L'UV tra 100 e 280 nm arrivava al suolo | **sbagliata in parte** | sotto ~200–204 nm la CO₂ e l'H₂O la assorbono; al suolo arriva circa 200–280 nm (Ranjan e Sasselov 2017, [Astrobiology 17, 169](https://doi.org/10.1089/ast.2016.1519)) [R] |
| 7 | Murchison (1969, Australia): più di 70 amminoacidi, isovalina | **verificata** | (Glavin et al. 2018, in *Primitive Meteorites and Asteroids*) [R] |
| 8 | Ryugu: uracile e acido nicotinico | **verificata** | Oba et al. 2023, [Nat. Commun. 14, 1292](https://doi.org/10.1038/s41467-023-36904-3) [Va] |
| 9 | Bennu (2023): uracile e amminoacidi | **parziale** | campioni rientrati nel 2023; l'analisi è del 2025: tutte e cinque le nucleobasi, 14 dei 20 amminoacidi delle proteine, ammoniaca abbondante, quasi racemi (Glavin et al. 2025, [Nat. Astron., doi 10.1038/s41550-024-02472-9](https://doi.org/10.1038/s41550-024-02472-9); [JAMSTEC](https://www.jamstec.go.jp/e/jamstec_news/20250220/)) [Va] |
| 10 | «Niacinamide» nei campioni | **sbagliata** | è acido nicotinico (niacina), non niacinamide (fonti delle righe 8 e 9) [Va] |
| 11 | Il compendio parla di «uracile, una delle quattro basi dell'RNA» | **verificata** | — |
| 12 | Miller 1953: glicina, alanina, acido aspartico | **parziale** | nel 1953 glicina e α- e β-alanina certe, l'aspartico incerto (Miller 1953, [Science 117, 528](https://doi.org/10.1126/science.117.3046.528)) [R]. Rianalisi: 22 amminoacidi dalla scarica vulcanica (Johnson et al. 2008, Science 322, 404) [R] |
| 13 | Le atmosfere neutre danno amminoacidi «con tracce di H₂ o ferro catalitico» | **parziale** | con CO₂/N₂ servono inibitori dell'ossidazione (Fe²⁺ e tamponi che tolgono il nitrito), non un ferro «catalitico» (Cleaves et al. 2008, OLEB 38, 105) [R] |
| 14 | Via cianosolfidica: HCN + H₂S + sali di ferro + UV danno i precursori di RNA, proteine e lipidi | **parziale** | il riferimento è giusto (Patel et al. 2015, [Nat. Chem. 7, 301](https://doi.org/10.1038/nchem.2202)) [R]; il metallo chiave è il rame Cu(I)/Cu(II), il ferro c'è come ferrocianuro |
| 15 | Cella rocciosa: H₂, HS⁻ e NH₃ nel fluido, CO₂ nell'oceano, setti FeS/NiS | **verificata come ipotesi** | Martin e Russell 2003, [Phil. Trans. B 358, 59](https://doi.org/10.1098/rstb.2002.1183) [R]. Riscontri parziali: H₂ + CO₂ su awaruite e magnetite danno formiato, acetato e piruvato (Preiner et al. 2020, Nat. Ecol. Evol. 4, 534) [R] |
| 16 | Forza proton-motrice naturale ~200 mV | **parziale, teorica** | 59 mV per unità di pH × 3–4 unità ≈ 180–240 mV [C]. È uno scenario (Lane e Martin 2012, Cell 151, 1406) [R]; la riduzione di CO₂ guidata dal gradiente è mostrata in microfluidica (Hudson et al. 2020, PNAS 117, 22873) [R] |
| 17 | Il «Lago Craterico» come titolo della cella rocciosa | **sbagliata** | sono due scenari opposti: pozze o laghi di terraferma contro sorgenti sottomarine |
| 18 | Mondo a RNA (Gilbert 1986) | **verificata** | Gilbert 1986, [Nature 319, 618](https://doi.org/10.1038/319618a0) [R]; l'idea è più antica (Woese 1967, Crick 1968, Orgel 1968) |
| 19 | Replicatori di RNA di 7–8 nucleotidi su alfabeti di 2–3 lettere | **senza fonte** | non trovata. Il più vicino: un RNA di 20 nt che si riproduce legando due 10-meri, trovato in un pool casuale (Mizuuchi et al. 2023, [PMC10355099](https://pmc.ncbi.nlm.nih.gov/articles/PMC10355099)) [Va] |
| 20 | «~1 su 650» per i replicatori su superfici minerali | **senza fonte** | nessuna fonte trovata; non si usa |
| 21 | La montmorillonite catalizza la polimerizzazione | **verificata** | con nucleotidi attivati, fino a circa 50 unità (Ferris et al. 1996, [Nature 381, 59](https://doi.org/10.1038/381059a0)) [R] |
| 22 | FUCA come rete autocatalitica compartimentata senza codice | **sbagliata** | nella fonte FUCA è il primo sistema con il codice genetico e la traduzione nascenti (Prosdocimi et al. 2019, [Ann. N. Y. Acad. Sci. 1447, 5](https://doi.org/10.1111/nyas.14036)) [R] |
| 23 | LUCA con membrana bilipidica completa | **contestata** | la membrana di LUCA è dibattuta (Lombard, López-García e Moreira 2012; Sojo et al. 2014) [R]. LUCA a ~4,2 Ga, procariote completo (Moody et al. 2024, [Nat. Ecol. Evol. 8, 1654](https://doi.org/10.1038/s41559-024-02461-1)) [R] |
| 24 | La formula dell'Assembly è A = Σ cᵢ·e^{aᵢ} | **sbagliata** | A = Σᵢ e^{aᵢ}·(nᵢ − 1)/N_T (Sharma et al. 2023, [Nature 622, 321](https://doi.org/10.1038/s41586-023-06600-9)) [R; segnalata anche dall'incarico] |
| 25 | Soglia dell'Assembly a ≥ 15 come firma di vita | **parziale** | soglia empirica di circa 15 nello spettrometro di massa (Marshall et al. 2021, [Nat. Commun. 12, 3033](https://doi.org/10.1038/s41467-021-23258-x)) [R]. Il primo autore è **Marshall**, non «Cronin, Walker». La teoria è criticata come riformulazione di misure di compressione già note [R] |
| 26 | Constructor theory of life di «Marletto e Deutsch 2015» | **parziale** | l'articolo di J. R. Soc. Interface 12, 20141226 è della sola Marletto [R]; la teoria dei costruttori è di Deutsch 2013 (Synthese 190, 4331) [R] |
| 27 | England 2013: P(A→B)/P(B→A) = e^{ΔQ/kT} | **parziale** | manca il termine d'entropia interna: ln[π(I→II)/π(II→I)] = βΔQ + ΔS_int (England 2013, [J. Chem. Phys. 139, 121923](https://doi.org/10.1063/1.4818538)) [R]. La «risonanza con la sorgente» è di Perunov, Marsland ed England 2016 (PRX 6, 021036) [R] |
| 28 | Energia libera di Friston: F = KL − ln p(s) | **verificata** | Friston 2010, [Nat. Rev. Neurosci. 11, 127](https://doi.org/10.1038/nrn2787) [R] |
| 29 | Chemoton (Gánti 1971; *Principles of Life* 2003) | **verificata** | la divisione avviene a superficie raddoppiata, accoppiata alla stechiometria, non per «instabilità idrodinamica» [R] |
| 30 | Autopoiesi (Maturana e Varela 1972/1980) | **verificata** | [R] |
| 31 | AlChemy come «Alcoholic Chemistry» | **sbagliata** | è «Algorithmic Chemistry» (Fontana e Buss 1994, [Bull. Math. Biol. 56, 1](https://doi.org/10.1007/BF02460371)) [R] |
| 32 | Sims 1994 sulla CM-5 | **verificata** | [R] |
| 33 | Tierra con un insieme di 80 istruzioni | **sbagliata** | 32 istruzioni (5 bit) (Ray 1991) [R] |
| 34 | Lenia: «oltre 400 specie», G(u) = 2e^{−(u−μ)²/2σ²} − 1 | **verificata** | Chan 2019, Complex Systems 28, 251 [R]. Lenia è comunque esclusa dal progetto |
| 35 | Neural CA: 16 canali, Sobel, vivo se α > 0,1, aggiornamento casuale | **verificata** | Mordvintsev et al. 2020, Distill [R] |
| 36 | MAP-Elites di «Cully e Clune 2015» | **sbagliata** | l'algoritmo è di Mouret e Clune 2015 (arXiv:1504.04909); Cully et al. 2015 ([Nature 521, 503](https://doi.org/10.1038/nature14422)) è un'applicazione [R] |
| 37 | Novelty Search 2008/2011, NEAT 2002, CPPN 2007 | **verificata** | [R] |
| 38 | Animazione di Spore, «Wright 2008, GDC» | **sbagliata come citazione** | Hecker et al. 2008, ACM TOG 27(3), «Real-time motion retargeting to highly varied user-created morphologies» [R] |
| 39 | The Bibites di «Leo van Breugel» | **sbagliata** [R, da ricontrollare] | l'autore è Leo Caussan |
| 40 | Species: ALRE di «Quentin Webber» | **senza fonte** | non verificata; non serve al progetto |
| 41 | Gillespie 1977: τ = ln(1/r₁)/a₀ e la scelta di μ | **verificata** | [J. Phys. Chem. 81, 2340](https://doi.org/10.1021/j100540a008) [R] |
| 42 | «Le equazioni differenziali falliscono a pochi esemplari» | **parziale** | danno la media giusta per le reazioni del primo ordine; sbagliano con le bimolecolari e la bistabilità. Da qui il metodo ibrido |
| 43 | Gillespie su GPU con Philox | **verificata come tecnica** | in stateyour vale Threefry di `eventi.js` (stessa famiglia, Salmon et al. 2011), una serie per indirizzo |

## 4. Piano dei prototipi, in ordine

Ogni prototipo ha:
- un dossier `research_notes/Vita/N_….md` con fonti lette per intero, equazioni, parametri con incertezza, analisi del determinismo, alternative e aggancio;
- il codice in `src/vita/`;
- le prove in `test/` con la tolleranza scritta prima del codice.

### P1 — Rete del luogo, RAF di Hordijk–Steel, Gillespie deterministico per indirizzo
- **Ingresso:** `luogoDelModello` (`bagno_luogo.js`) → `reteDelLuogo` (`molecole.js`), senza `scalaPrebiotica` a mano. Le concentrazioni di partenza vengono dal bilancio sorgente–pozzo di § 2.1, regime B.
- **Catalisi specifica dalle leggi** (§ 2.2):
  - insieme C ⊆ X × R con una banda d'incertezza;
  - nuovo `src/vita/raf.js`: maxRAF a punto fisso, sotto-RAF irriducibili, RAF robusta agli estremi della banda.

  L'attuale `raf()` resta com'è: propongo alla chat principale di farla puntare al nuovo modulo.
- **Dinamica:** `src/vita/gillespie.js`.
  - È esatto, con la partizione ibrida per soglia di esemplari; il volume del poro viene da `minerali_celle.js`.
  - **Determinismo:** l'evento k della finestra w usa `serie(indirizzo, 'vita/gillespie/' + w)` al contatore k (Threefry, senza stato condiviso); le somme delle propensioni hanno un ordine fisso; `log` è in JS puro (lavoro aperto 4 di PASSAGGIO).
  - **Istanti:** ogni istante t si raggiunge dall'inizio della sua finestra (regime C di `orologio.js`). Lo stato d'inizio finestra è il campione di regime B quando la rete è bilanciata nei complessi.
- **Validazione, con le tolleranze fissate ora:**
  1. maxRAF sugli esempi pubblicati da Hordijk e Steel 2004: esatta, uguaglianza d'insiemi;
  2. modello del polimero binario: la probabilità che esista una RAF in funzione delle reazioni catalizzate per molecola riproduce la curva pubblicata entro 3 errori standard, con 200 semi presi in fila (0…199) e non scelti;
  3. Gillespie su nascita–morte: media e varianza stazionarie entro 3 errori standard dal Poisson esatto F/k;
  4. su una rete bilanciata nei complessi: la distribuzione entro 3 errori standard dal prodotto di Poisson (test χ² al 99%);
  5. determinismo: stesso indirizzo e stessa finestra danno traiettorie identiche bit per bit col motore dell'app; serie con nomi diversi danno correlazione entro 3/√N.
- **Uscita per gli altri:** il rilevatore «RAF presente e robusta nel luogo» va ai rilevatori di `cheCosaChiede` e `bolle.js`.

### P2 — Pozzi e cicli umido–secco
L'operatore «evapora/congela» su a_w e sui cationi, in regime A, con la mappa di Floquet per ciclo. Chiede al clima la serie del ciclo.

### P3 — Polimeri, copia, soglia d'errore
Lunghezze all'equilibrio, copia su stampo con fedeltà misurata e soglia di Eigen. Apre l'evento `vita/abiogenesi` con il peso ignoto.

### P4 — Protocellule
Anfifili, CMC e vescicole contro i cationi del luogo; incapsulamento della RAF di P1; chemoton.

### P5 — Primi organismi in forma chiusa
ΔG catabolico del luogo, mantenimento e resa, biomassa B*. Sotto i 100 µm le cellule sono campionate per indirizzo.

### P6 — Tappeti microbici
Reazione e diffusione 1D stazionaria con gli spettri dei pigmenti; primo colore dalla vita a scala di metro.

### P7 — Biosfera, aria e colore del pianeta
Bilanci a serbatoi nel tempo e riflettanza pesata dalle coperture; il bordo rosso. Zoom continuo per conservazione delle medie.

### P8 — Pluricellulari ed ecosistemi
Agganci a `albero_vita.js` e ai rilevatori del rapporto.

## 5. Agganci da proporre alla chat principale (non toccati)

1. **Esito d'evento senza misura** in `lingua.js` e `misura.js`, per `vita/abiogenesi` e gli altri passi ignoti.
2. **Il luogo deve esporre:**
   - il flusso attinico al suolo (200–280 nm);
   - il ciclo umido–secco;
   - le coppie redox, cioè il ΔG catabolico.
3. **`molecole_rete.raf`** deve delegare a `src/vita/raf.js`. Va tolto «qualunque ione catalizza tutto».
4. **`scalaPrebiotica`** va sostituita dal bilancio sorgente–pozzo di P1.
