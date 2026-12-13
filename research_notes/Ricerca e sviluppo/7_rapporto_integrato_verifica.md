# 7 — Verifica del «Rapporto esecutivo d'indagine integrata» contro stateyour

**Che cos'è.** Il confronto, sezione per sezione, fra il rapporto incollato dall'utente il 6 dicembre 2026 e ciò che
il progetto ha già. Nessun file esistente è stato toccato.

**I segni:**

- **[c'è]** — già nel progetto, con il file;
- **[manca, compatibile]** — da fare, secondo le regole (legge con fonte, niente numeri a mano, determinismo,
  validazione);
- **[in conflitto]** — contro le regole o la «regola zero» (PROGETTO.md: si danno leggi e condizioni, l'esito
  emerge, non si scrive);
- **[da correggere]** — affermazione del rapporto sbagliata o da verificare;
- **[a memoria]** — fonte che non ho riletto per questa nota.

## Modulo 1 — Geodinamica e geometria

**1.1 Cubo-sfera.** La formula è la mappatura cubo → sfera "normalizzata" [a memoria: Nowell 2005, blog]; è corretta.

- Le tessere della mappa ci sono già (`src/camera/mappa.js`).
- **[da correggere]** "errore < 0,1 mm" con l'origine mobile: float32 ha 2⁻²⁴ ≈ 6·10⁻⁸ di precisione relativa,
  quindi l'errore vale ≈ 6·10⁻⁸ · d alla distanza d dalla camera. 0,1 mm vale solo entro d ≈ 1,7 km. Lontano non serve,
  ma la frase va ristretta.
- **[c'è in parte]** un'origine relativa alla camera (`src/tre/nucleo.js`). È il lavoro dell'altra chat: non lo tocco.

**1.2 Placche di Voronoi con poli di Eulero.**

- **[in conflitto]** Le placche date a mano (Voronoi casuale, ω scelti) sono il metodo procedurale di Cortial et al.
  2019. stateyour fa nascere le placche dalla convezione del mantello (`src/camera/tettonica.js`, Swift–Hohenberg;
  `geologia.js`, criterio di Korenaga).
- **[c'è]** La classificazione dei margini con (vᵢ − vⱼ)·n e l'equazione di continuità ∂h/∂t = −∇·(hv) + S − E sono
  compatibili e si possono usare come diagnosi sulle placche emerse.
- **[da correggere]** Il segno del criterio dipende dal verso di n (da i verso j o da j verso i): va scritto.

**1.3 Dual Contouring e Transvoxel.**

- **[da correggere]** Transvoxel (Lengyel 2010) è fatto per Marching Cubes, non per Dual Contouring. Il DC su octree
  (Ju et al. 2002) gestisce i livelli diversi da sé, con il contorno delle celle di taglia diversa. Mescolarli è
  incoerente: si sceglie l'uno o l'altro.
- **[manca, compatibile]** È resa, quindi è del ramo principale, non mia.

## Modulo 2 — Idrologia ed erosione

**2.1 Legge della potenza del flusso.**

- **[c'è]** `src/camera/geologia.js` (riga 493 e seguenti): E = K Aᵐ Sⁿ con m = 0,4, n = 1 e K misurato per classe di
  roccia (Stock e Montgomery), come in FastScape. L'acqua scende lungo la pendenza più ripida: è D8.
- **[manca, compatibile]** D∞ (Tarboton 1997) e Priority-Flood (Wang e Liu 2006; Barnes et al. 2014) per le conche
  senza uscita. Si validano su soluzioni esatte:
  - l'area specifica di drenaggio su un cono vale a = r/2, e su un piano è lineare: sono le prove di Tarboton;
  - il profilo stazionario S = (U/K)^(1/n) A^(−m/n);
  - Priority-Flood riempie esattamente fino al punto di sfioro.
- **[da correggere]** D∞ divide il flusso secondo l'angolo sulla faccetta triangolare piana, non "l'angolo sferico".

**2.2 Tubi virtuali ed erosione idraulica.**

- **[in conflitto]** Il modello dei tubi virtuali (Mei, Decaudin, Hu 2007) con
  C_max = k_c|v|S(1 − e^(−k_d h)) è un modello grafico. k_c, k_e, k_d sono costanti a mano, e k_d è usato due volte con
  due significati: sia nella capacità sia nella deposizione.
- **[manca, compatibile]** L'alternativa con fonti: trasporto di sedimento di Meyer-Peter e Müller 1948 o di
  Engelund–Hansen, con lo sforzo al fondo dalle equazioni delle acque basse.
- **[c'è]** Il franamento termico all'angolo di riposo si aggancia al compito 5: l'angolo misurato con Box2D (dossier 5),
  con le sue riserve.

**2.3 Carsismo, KARSYS, gallerie.**

- **[da correggere]** KARSYS (Jeannin et al. 2013 [a memoria]) è un metodo idrogeologico: modelli 3D concettuali
  degli acquiferi carsici costruiti dalla geologia. Non è un generatore di gallerie.
- **[in conflitto]** "Worm noise" 3D e stalattiti a metaball sono rumore procedurale.
- **[manca, compatibile]** La reazione CaCO₃ + H₂CO₃ ⇌ Ca²⁺ + 2HCO₃⁻ è giusta. La fisica con fonti è:
  - la cinetica di dissoluzione di Plummer, Wigley e Parkhurst 1978;
  - il tempo di innesco dei condotti di Dreybrodt (1990, 1996);
  - la crescita delle stalagmiti di Dreybrodt 1988 e Kaufmann 2003.

  Tutti [a memoria].

## Modulo 3 — Geochimica e chimica autocatalitica

**3.1 Reattore idrotermale.**

- **[c'è in parte]** `src/camera/reazioni.js` ha già:
  - `luogoDellaCrosta`, con l'H₂ della serpentinizzazione;
  - le sorgenti calde di `mare.js`.
- **[da correggere]** "~200 mV" è l'ordine giusto per 4–5 unità di pH a 59 mV/unità, cioè 240–300 mV. La catalisi
  su FeS e greigite è un'ipotesi con prove sperimentali parziali (Preiner et al. 2020: formiato, acetato e piruvato su
  greigite e awaruite [a memoria]). Non è un dato.

**3.2 Indice di assemblaggio.**

- **[manca, compatibile]** È la misura oggettiva di "vita" che il compito 6 non ha.
- **[da correggere]** La fonte giusta è Marshall, Mathis, Carrick, …, Cronin 2021, "Identifying molecules as
  biosignatures with assembly theory and mass spectrometry", Nat. Commun. 12, 3033 [a memoria]. Il titolo nel rapporto
  è sbagliato.
- La soglia A ≥ 15 viene dalla spettrometria di massa di campioni terrestri. È discussa: Hazen et al. 2024 e
  Uthamacumaran et al. 2024 [a memoria]. Va usata come confronto, non come prova di vita.

**3.3 AlChemy.**

- **[manca, compatibile]** Il λ-calcolo con riduzione a forma normale è deterministico.
- **[da correggere]** La rete chiusa non emerge "spontaneamente" in ogni caso. In Fontana e Buss 1994 la Level 1 (le
  organizzazioni) appare solo vietando le reazioni di copia, altrimenti vincono i copiatori (Level 0) [a memoria].
- Anche il titolo citato è da verificare: [a memoria] è "The arrival of the fittest: toward a theory of biological
  organization", Bull. Math. Biol. 56, 1–64.
- La rilevazione delle reti chiuse si aggancia a `maxRAF` di `reazioni.js`, provata nel compito 6b.

## Modulo 4 — Morfogenesi

**4.1 Lenia.**

- **[manca, compatibile]** È una regola locale, e gli "organismi" emergono.
- **[da correggere]** Non è un'equazione differenziale stocastica: è deterministica. Chan 2019 è in 2D; il 3D è in
  Chan 2020 [a memoria].
- Validazione: riprodurre l'Orbium (parametri e velocità della Tab. di Chan 2019) e il suo stato stazionario.

**4.2 Automi cellulari neurali.**

- **[in conflitto]** Gli NCA si addestrano verso una forma bersaglio data (BPTT su un'immagine): è la forma scritta, il
  contrario della regola zero.
- **[da correggere]** L'aggiornamento di Mordvintsev et al. 2020 è diverso da quello scritto [a memoria]:
  - la percezione è [stato, Sobel_x, Sobel_y];
  - poi uno strato denso con ReLU e uno strato lineare senza ReLU in uscita;
  - l'aggiornamento è a caso per cella (stocastico);
  - la maschera di vita è α > 0,1 sul massimo del vicinato.

**4.3 VBD e XPBD.**

- **[manca, compatibile]** VBD è di Chen, Liu, Yang e Yuksel 2024 (ACM TOG 43(4), SIGGRAPH). XPBD è di Macklin,
  Müller e Chentanez 2016, con α̃ = α/Δt² e α = 1/k.
- **[da correggere]** "Elimina l'instabilità" è troppo. VBD è stabile in pratica, ma la convergenza dipende dalle
  iterazioni.
- I tessuti molli arriverebbero con il compito 5 (MPM) o come modulo nuovo.

## Modulo 5 — Evoluzione

- **[in conflitto]** MAP-Elites (Mouret e Clune 2015) e Novelty Search (Lehman e Stanley 2011) sono ottimizzatori
  esterni: scelgono chi passa con una misura data dal programmatore. In stateyour l'evoluzione dovrebbe venire dalla
  riproduzione con errori in un ambiente fisico (PROGETTO.md, lavoro 11). Si possono usare come strumento di
  osservazione: misurare la diversità che emerge, senza selezionare.
- **[in conflitto]** I genotipi a grafo di Sims 1994 con una funzione di idoneità hanno lo stesso problema.
- **[manca, compatibile]** IK e CPG si possono fare, ma solo per corpi già emersi.

## Modulo 6 — Calcolo

- **[c'è]** Il determinismo è già la regola del progetto:
  - `-ffp-contract=off` (compiti 3 e 5);
  - fdlibm in f64 per le trascendenti (`src/dinamica/mate.js`), al posto della virgola fissa del rapporto, ugualmente
    deterministica in JS.
- **[da correggere]** "Atomiche concorrenti non deterministiche" vale solo per gli atomici in virgola mobile. Le somme
  atomiche su interi sono associative: il compito 5 l'ha provato bit per bit, anche con l'ordine delle particelle
  mescolato (dossier 5 §4, M1).
- **[manca, compatibile]** Gillespie su WebGPU: una cella per filo, deterministica per indirizzo.
  - **[da correggere]** Dentro una cella l'algoritmo è sequenziale; "aggiornamenti atomici in memoria condivisa" non
    servono.
- **[da correggere]** "60 FPS con 10⁶ entità" è un obiettivo, non un dato. Il compito 3 ha misurato ~500–600 molecole
  mW a 60 Hz in WASM.
- SoA ed ECS: architettura del ramo principale, non mia.

## Proposta di ordine (solo ciò che è [manca, compatibile] ed è mio: `src/dinamica/`, nessun file esistente toccato)

**1. Indice di assemblaggio** sulle molecole di `reazioni.js`.

- Fonte: Marshall et al. 2021; l'algoritmo esatto è nel codice di riferimento del gruppo di Cronin.
- Validazione: gli indici pubblicati di molecole note, letti nel testo pieno prima della prova.
- Collegamento: dà al compito 6 la misura di "selezione" (molte copie con A alto) senza assumere RNA.

**2. Priority-Flood + D∞** come alternativa di prova a D8 in `geologia.js`.

- Validazione esatta: il cono (a = r/2), il piano, la conca riempita fino allo sfioro.
- L'aggancio lo decide il coordinatore.

**3. AlChemy** (λ-calcolo con riduzione deterministica) e la rilevazione con `maxRAF`.

- Validazione: riprodurre la Level 0 e la Level 1 di Fontana e Buss 1994 alle condizioni dell'articolo.

**4. Lenia** su WebGPU (il banco SwiftShader del compito 5).

- Validazione: l'Orbium di Chan 2019 (parametri, velocità, forma) e il determinismo bit per bit.

**5. Carsismo con fonti:** la cinetica di Plummer, Wigley e Parkhurst e l'innesco di Dreybrodt.

- Validazione: i tempi d'innesco pubblicati.

**6. Trasporto di sedimento** di Meyer-Peter e Müller al posto dei tubi virtuali.

**Non proposti:** placche di Voronoi, worm noise, NCA addestrati, MAP-Elites come selezione. Se il coordinatore li
vuole lo stesso, servono come scelta dichiarata contro la regola zero.

**Già in corso e da chiudere prima** (compiti 5 e 6): la serie dell'angolo contro la portata, il fronte MPM a spessore
finito, R1/R2 delle reazioni nel bagno, B1 per n = 11 e 12.
