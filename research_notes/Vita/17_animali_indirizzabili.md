# 17 — Animali indirizzabili: l'individuo come funzione del luogo, del tempo e del ramo

*Progetto, 8 dicembre 2026, senza codice. Richiesta dell'utente: «animali veri». La generazione deve avere un indirizzo nello spaziotempo, come individuo, per vedere direttamente gli organismi sviluppati nella bolla spaziotemporale. Servono le regole per un elefante o un ippopotamo in potenza.*

**Marche:** come nei dossier precedenti. [R] vuol dire da leggere sulla primaria prima del codice.

## 1. Il principio: non far girare l'evoluzione, interrogarla

Le corse dei prototipi 10–15 servono a **trovare e provare le leggi** (che cosa può nascere, quanto costa, che cosa vince). Per vedere animali in un luogo e in un istante qualsiasi non si simulano miliardi di anni: si usa la stessa idea di `albero_vita.js` (Lambert e Stadler 2013, già fatto). La storia è un **campione pigro per indirizzo**, condizionato da leggi in forma chiusa; si istanzia solo ciò che si guarda.

```
individuo(luogo, t, ramo, k) =
  stirpe   ← albero della vita del pianeta alla data t (albero_vita.js), ristretto alle specie del luogo (biogeografia)
  specie   ← nicchia del luogo: energia disponibile, ambiente (acqua/terra/aria), temperatura, O₂
  taglia   ← distribuzione delle masse della comunità, tagliata dai limiti fisici del luogo e del tempo (§ 3)
  piano    ← piano corporeo della stirpe (simmetria, appendici, scheletro) come stato ereditato, con i rami dichiarati
  forma    ← leggi di scala della forma (§ 4) applicate a quel piano e a quella massa
  corpo    ← sviluppo da genoma e cellule (12–14), con i parametri fissati dalla forma: zoom fino alle cellule (13) e alle molecole
```

- **k** è l'indice dell'individuo nella popolazione del luogo. Il numero di individui è una variabile di Poisson con media data dalla densità di popolazione (§ 3.4).
- Ogni scelta casuale è `serie(indirizzo, 'vita/animali/…')`.
- Il figlio è il padre più una correzione a media nulla. Il «padre» dell'individuo è la media della sua specie nel luogo; quello della specie è la media della sua stirpe.

## 2. Che cosa è ramo, che cosa è legge

| Che cosa | Natura | Trattamento |
|---|---|---|
| Comparsa di vertebrati, tetrapodi, mammiferi, proboscidati… | storia (un solo campione, la Terra) | **rami con peso ignoto o dichiarato**; la disuguaglianza fisica dice solo se il ramo è *possibile* (O₂, terre emerse, tempo) |
| Massa massima possibile in un luogo | **legge** (energia, area, gravità, ossigeno, calore) | forma chiusa (§ 3) |
| Forma del corpo data la massa e il piano | **legge di scala** con dispersione misurata | forma chiusa (§ 4) |
| Quale specie di quella taglia, e come si chiama | contingenza | campione per indirizzo |

**Un elefante «in potenza»** è dunque un punto possibile dell'insieme: terra emersa, un erbivoro di 10³–10⁴ kg, con quattro arti colonnari e una proboscide. Che *esista* in un dato pianeta e in una data epoca è un ramo. **Che sia possibile, e con quale forma, lo dicono le leggi.**

## 3. Regole di taglia (quanto può essere grande un animale lì e allora)

1. **Energia e area** (Burness, Diamond e Flannery 2001, PNAS 98, 14518 [R]). La massa massima dei grandi vertebrati terrestri cresce con l'area di terra disponibile e cala con il fabbisogno metabolico. Gli erbivori arrivano più in alto dei carnivori, e gli ectotermi più in alto degli endotermi. È una regressione su dati misurati: legge con dispersione. Ingressi: le terre emerse del pianeta (c'è già) e la produttività primaria (dal 6a, 7a e 8).
2. **Tempo dopo una radiazione** (Smith et al. 2010, Science 330, 1216 [R]). Dopo l'estinzione di fine Cretaceo la massa massima dei mammiferi cresce in ~25 Ma fino a un tetto fissato da temperatura e area. Ingresso: il tempo dall'ultima grande estinzione, cioè dagli eventi del pianeta (impatti, vulcanismo).
3. **Ossigeno** (Krogh e il dossier 8; Payne et al. 2009, PNAS 106, 24 [R], per la massa massima che sale con l'O₂ nella storia della Terra).
4. **Densità di popolazione** (Damuth 1981, Nature 290, 699 [R]): D ∝ M^(−0,75), con un coefficiente misurato per i mammiferi erbivori. Dà quanti individui ci sono nella bolla, cioè la media di Poisson per k.
5. **Gravità del pianeta.** Lo sforzo nelle ossa cresce come M^(1/3)·g a forma simile. Il tetto meccanico si sposta con g (Biewener 1989, Science 245, 45 [R]: la postura più eretta mantiene lo sforzo dell'osso entro un fattore di sicurezza ~2–4 fino a ~300 kg; sopra servono arti colonnari e andature più lente).
6. **Calore** (Kleiber; il calore prodotto ∝ M^¾ contro la superficie ∝ M^⅔). Pesa sul tetto nei climi caldi: grandi orecchie e pelle nuda degli elefanti, e la vita in acqua degli ippopotami. È un bilancio termico chiuso, con gli ingressi dal clima del luogo.

## 4. Regole di forma (com'è fatto, data la massa e il piano)

1. **Ossa lunghe.** Diametro contro lunghezza: la similitudine elastica d ∝ L^(3/2) (McMahon 1973, Science 179, 1201 [R]) contro la geometrica d ∝ L. Nei mammiferi le misure stanno in mezzo (Alexander et al. 1979, J. Zool. 189, 305 [R]); la dispersione misurata è un ramo continuo.
2. **Postura e vantaggio meccanico** (Biewener 1989 [R]): il vantaggio meccanico efficace degli arti cresce come ~M^0,26. Questo dà la forma «colonnare» dei grandi.
3. **Andatura.** Il numero di Froude v²/(g·L_arto) ≈ 0,5 al passaggio passo–trotto e ≈ 2–3 al galoppo (Alexander e Jayes 1983, J. Zool. 201, 135 [R]). Velocità e frequenza del passo vengono dalla taglia; il costo dalla legge del dossier 12.
4. **Organi interni** (per esempio cuore ∝ M^~0,98 e polmoni ∝ M^~1,06; Calder 1984 [R]) e **tegumento** (pelle, peli o nudità dal bilancio termico, § 3.6).
5. **Appendici speciali** (proboscide, zanne, corna) sono **stati del piano ereditati**, cioè rami della stirpe. La fisica ne decide i limiti: carico, leva, costo. Non decide che esistano.

## 5. Come si vede (con le regole del progetto)

- **Da lontano (regione).** La biomassa animale per tipo è continua (regola 2): densità × massa.
- **Sotto il pixel della regione.** Gli individui diventano oggetti: k = 0…N − 1, con posizione campionata nell'habitat per indirizzo. Ogni individuo è un corpo di forma § 4 alla sua età. L'età è anch'essa campionata: la distribuzione d'età della popolazione stazionaria viene dalla mortalità, con la legge di crescita di West, Brown ed Enquist 2001 [R].
- **Zoom nell'individuo.** Gli elementi di tessuto (12) e i moduli (14) hanno parametri che vengono dalla forma, non da un'evoluzione rifatta. Sotto ci sono le cellule (13) e le molecole.
- **Il tempo.** L'indirizzo `@t` sposta tutto: l'albero della vita a t, le taglie massime (Smith 2010) e l'età degli individui. Due istanti vicini mostrano gli stessi individui più vecchi: la stessa serie, con l'età che avanza.

## 6. Ordine di lavoro proposto

1. **Leggere le primarie del § 3** (Burness 2001, Smith 2010, Damuth 1981, Biewener 1989) e codificare `tagliaPossibile(luogo, t)` → banda di masse per ambiente e dieta, con prove contro i loro dati.
2. **`forma(massa, piano, g)`** dalle leggi del § 4 (McMahon, Alexander, Biewener), con prove contro le misure (diametro del femore contro la massa).
3. **`popolazione(luogo, t)` e `individuo(luogo, t, ramo, k)`**, con densità di Damuth, età, posizione e forma. Il collegamento con `albero_vita.js` dà la stirpe.
4. **Collegamento con lo sviluppo (12–14).** La forma diventa i parametri del genoma e dei moduli, per lo zoom nelle cellule.
5. **Prova d'insieme:** in un luogo come la Terra di oggi, savana e fiume, deve uscire una banda di masse che contiene 10³–10⁴ kg per gli erbivori terrestri e per quelli anfibi (l'elefante e l'ippopotamo in potenza), e nessuna massa oltre il tetto fisico.

## 7. Che cosa resta aperto (rami)

- **Quali piani corporei nascono su un altro pianeta.** I vertebrati, i quattro arti e la proboscide sono storia, non legge: sono rami.
- **Il ritmo dell'innovazione.** I tempi fra le grandi transizioni (pluricellularità, scheletri, terra) seguono il modello dei «passi difficili» del rapporto principale, con pesi dichiarati.
- **Il rendimento del nuoto nel motore fisico** (dossier 12) è ancora ~20 volte sotto il vero. Finché resta così, le corse evolutive servono a trovare le leggi, non a dare le forme. Le forme vengono dal § 4.

## Passo 1 — taglia possibile e densità (8 dicembre)

- **Codice:** `src/vita/animali.js` (`tagliaPossibile`, `densita`).
- **Prova:** `test/test_vita_animali.mjs` (5 controlli, verdi col motore dell'app).

### Fonti e stato di lettura

| Fonte | Che cosa dà | Stato |
|---|---|---|
| **Damuth 1981**, Nature 290, 699 | log D = −0,75·log W(g) + 4,23 (307 mammiferi consumatori primari, r = −0,86, errore standard della pendenza 0,026), e la tab. 1 con 15 regressioni per comunità | **[V]**, PDF aperto ([copia](https://pdodds.w3.uvm.edu/files/papers/others/1981/damuth1981a.pdf)). L'etichetta dell'asse D non si legge: individui/km² è dedotto dalla coerenza con le densità note [C] |
| **Burness, Diamond e Flannery 2001**, PNAS 98, 14518 | erbivori endotermi M = 0,47·A^0,52 (r² = 0,61); carnivori endotermi 0,05·A^0,47 (r² = 0,81); carnivori ectotermi 0,25·A^0,47 (r² = 0,78) | **[Va]**: coefficienti da frammenti del testo riportati in modo concorde. PNAS, PMC ed Europe PMC non sono raggiungibili da qui (Cloudflare, reCAPTCHA, 403) |
| **Smith et al. 2010**, Science 330, 1216 (tempo dopo l'estinzione, temperatura) | — | **non letto** [R]: la copia aperta (doc.rero.ch) risponde 503 |
| **Payne et al. 2009**, PNAS 106, 24 (ossigeno) | — | **non letto** [R]: Europe PMC 500, PNAS bloccato |

### Esiti (tolleranze fissate prima)

1. **Coefficienti:** riprodotti esattamente (10⁻¹²).
2. **Ordine a 10⁶ km²:** erbivoro endotermo 620 > carnivoro ectotermo 165 > carnivoro endotermo 33 kg, come nel riassunto di Burness.
3. **Prova d'insieme, Africa** (3,04·10⁷ km² [R]): erbivoro più grande **3656 kg**, linea centrale. Cade fra 10³ e 10⁴ kg: l'elefante «in potenza» c'è.
4. **Ambienti e gruppi non coperti:** il mare, l'acqua dolce e gli erbivori ectotermi danno `null` con il perché, mai un numero inventato.
5. **Damuth:** la linea centrale è esatta. A 4 t la densità è 0,19 /km², nella banda delle comunità 0,017–1,2 /km².

### Che cosa resta

- **La banda di dispersione di Burness.** Da r² non si ricava senza la varianza di log A, che non è stata letta.
- **Gli erbivori ectotermi.** La loro equazione non è stata letta.
- **I fattori tempo, temperatura e ossigeno** (Smith 2010, Payne 2009): vanno letti e sono ingressi del luogo da cablare.
- **Acqua dolce e mare:** serve un'altra fonte.
- **L'ippopotamo «in potenza».** Si aggiungerà con la stessa legge di terra, perché l'ippopotamo pascola a terra. La sua vita in acqua è un bilancio termico (§ 3.6), ancora da fare.

## Passo 2: la forma data la massa e la gravità (`src/vita/forma_animali.js`)

**Fonti lette:**
- Biewener 2005, J. Exp. Biol. 208, 1665: testo, riassunto e fig. 3;
- Kokshenev e Christiansen 2009, arXiv:0909.1516: riassunto e testo.

**Leggi:**
- **Vantaggio meccanico degli arti:** EMA = 0,27·M^0,24–0,26 (fig. 3).
  - Lo sforzo d'osso resta costante fra 0,04 e 300 kg. Oltre, i mammiferi molto grandi hanno ossa più tozze e una locomozione ridotta (riassunto di Biewener).
  - Regola dichiarata: sopra M_s = 300 kg l'EMA non cresce più, e lo sforzo a forma geometrica cresce ∝ (M/M_s)^0,28.
- **Robustezza delle ossa:** d/l cresce come la radice dello sforzo in eccesso. La fase aerea è possibile solo se lo sforzo non supera quello dei piccoli.
- **Ossa e gravità:** l ∝ d^0,89 per la maggior parte dei mammiferi. Nell'elefante asiatico λ = 0,839; in quello africano λ è più vicino a ½. Lo sforzo scala come g.
- **Andature:** somiglianza di Froude. I valori 0,5 e 2–3 sono [R], da leggere in Alexander e Jayes 1983.

**Prove** (5, verdi):

| # | Prova | Esito |
|---|---|---|
| 1 | EMA a 1 kg e a 100 kg | 0,27 e 0,854 |
| 2 | sforzo fra 0,04 e 300 kg | rapporto 1,31 ≤ 1,4 |
| 3 | elefante in potenza (5 t) | ossa più tozze di ×1,36, nessuna fase aerea, arti colonnari; un animale di 100 kg ha la fase aerea |
| 4 | g raddoppiata | sforzo esattamente ×2; a 100 kg si perde la fase aerea |
| 5 | Froude | velocità di passaggio coerente |

**Che cosa resta:**
- l'esponente di snellezza come banda per gruppo;
- l'altezza d'anca dalla massa (manca il coefficiente, da Alexander 1979);
- il bilancio termico (orecchie, pelle, vita in acqua dell'ippopotamo).

## Passo 3: la fauna indirizzabile (`src/vita/fauna.js`), progettata e scritta in un colpo

### Interfaccia

- **`comunita(luogo, rami)`:** le specie del luogo per gruppo trofico, come funzione dell'indirizzo. Per ogni specie: massa adulta (la più grande da Burness), densità di Damuth (per i carnivori ÷10, Pauly e Christensen), forma e andature (Biewener, Froude), bilancio termico, durata della vita, composizione dei tessuti.
- **`popolazione(luogo, via, rami)`:** i conteggi per specie nella bolla raggiunta da `via`, la sequenza dei quadranti dello zoom.
  - Nascono una volta alla radice (Poisson di densità × area).
  - Scendono con **binomiali esatte**: la somma dei quattro figli è il padre, esattamente.
- **`individuo(luogo, via, j, k, { t })`:** il k-esimo individuo della specie j. Ha età, massa (crescita di West, Brown ed Enquist), sesso, posizione, forma, andature, termica, composizione e un seme per lo sviluppo (12–14).
  - Ogni «posto» k ha una fase nella vita della specie. Con t l'individuo invecchia; dopo una vita intera il posto è di un nuovo individuo, con la generazione nel suo indirizzo.
- **Ramo:** l'evento `<luogo>/vita/animali` ha **peso ignoto**. Chiuso, nessun animale; aperto, la fauna che la fisica permette.
- **Parametri senza fonte letta:** tutti in `PARAMETRI`, con la loro natura ([R] o [LIBERO]).
  - massa minima;
  - specie per area (z = 0,25 [R], c libero);
  - Kleiber;
  - Meeh;
  - convezione;
  - vita;
  - età adulta;
  - scheletro di Prange;
  - muscolo;
  - altezza d'anca;
  - distribuzione delle masse fra le specie, uniforme in logaritmo [LIBERO].

### Prove (4, sulle proprietà che contano)

1. **Ramo.** Chiuso, non ci sono animali. Aperto sull'Africa (3·10⁷ km², 30 °C): 132 specie. L'erbivoro più grande pesa **3632 kg**, ha arti colonnari e nessuna fase aerea; densità 0,204/km², vita 60 anni. È l'elefante in potenza.
2. **Zoom conservativo.** Padre = somma esatta dei figli per ogni specie, su tre livelli.
3. **Individuo nel tempo.** È deterministico; poco dopo è lo stesso, più vecchio e non più leggero; dopo una vita è un altro.
4. **Termica.**
   - Un animale di 4 t a 35 °C deve disperdere 3,4 volte di più di quanto la pelle faccia a riposo all'ombra: orecchie, pelle nuda, acqua.
   - Lo stesso animale a 15 °C, eccesso 0,31: deve isolarsi.
   - Uno di 20 g a 15 °C (0,11) deve isolarsi di più.

### Da verificare

- La densità totale nella bolla: ~46 000 individui/km², dominati dalle specie piccole, ciascuna sulla linea di Damuth. La somma su tutte le specie va controllata con dati di comunità.
- La distribuzione delle masse fra le specie, che oggi è uniforme in logaritmo (libera).
- Il carico del sole nella termica.
- L'acqua e il mare (Burness non li copre), per l'ippopotamo anfibio e la fauna acquatica.
- Il collegamento della stirpe con `albero_vita.js`.

## Passo 3b: parametri resi emergenti (`fauna.js`)

**Che cosa ora emerge dal luogo:**
- **Numero di specie, dall'energia.** NPP del luogo × frazione consumata dagli erbivori × assimilazione, diviso l'energia di una specie, che è densità di Damuth × metabolismo di campo di Nagy. Dall'equivalenza energetica D·FMR ≈ 850 W/km², quasi costante in M.
  - Esito: Africa con NPP 500 gC m⁻² anno⁻¹ dà **66 specie erbivore**.
  - I carnivori si fermano con l'efficienza trofica.
- **Massa minima di un endotermo, dalla termica.** È la massa a cui scope × Kleiber pareggia la conduttanza misurata di pelle e pelo (Herreid e Kessel 1967) alla temperatura più fredda del luogo.
  - Esito: **1,33 g a 15 °C**; il più piccolo mammifero vero, il toporagno etrusco, pesa ~1,8 g.
  - **Limite:** al caldo questa legge non dà un pavimento, serve un'altra legge (organi, cellule).
- **Scambio di calore, da vento e taglia.** Convezione forzata su un cilindro (Churchill e Bernstein 1977) più irraggiamento.

**Ancora scelti** (in `SCELTI`, ciascuno con la legge che dovrà darlo):
- età adulta e massa alla nascita: crescita di West, Brown ed Enquist; Robbins e Robbins;
- altezza d'anca: sviluppo o Alexander 1979;
- scheletro e muscolo: meccanica della forma;
- **distribuzione delle masse fra le specie** (uniforme in log): diffusione cladogenetica di Clauset ed Erwin 2008 sull'albero della vita.

**Difetto aperto:** l'ultimo punto spiega i ~56 000 individui/km² della bolla. L'energia è coerente per costruzione, ma troppe specie stanno vicino alla massa minima, dove la densità di Damuth è altissima. È il prossimo da far emergere.

## Passi 4 e 5: genoma emergente, individuo identico nello spazio, nel tempo e nei rami (`genoma.js`, `fauna.js`)

### Genoma delle specie (`genoma.js`)

- **Le specie stanno sull'albero del gruppo** (processo coalescente di `albero_vita.js`, età `luogo.etaGruppo`). Il genoma è un moto browniano lungo i rami: ogni stirpe è il nodo da cui si stacca più una correzione a media nulla. Nei punti interni si usa il ponte browniano esatto.
- **La massa non ha un gene:** è la lettura poligenica del genoma con una mappa dello sviluppo estratta una volta per pianeta.
- **La fisica seleziona:** le stirpi fuori da [pavimento termico, tetto di Burness] non sono vitali. Delle 4·S stirpi candidate si tengono le prime S vitali, con S dato dall'energia.

### L'individuo in tutte le sue versioni

- **Nello spazio.** L'identità è il numero K alla radice della regione; i figli ricevono intervalli contigui. La posizione viene dalla discesa nei quadranti finché nel nodo resta solo lui. **Ritrovato due livelli più giù, è identico bit per bit.**
- **Nel tempo.** Lo scarto del genoma dalla specie è un processo di Ornstein–Uhlenbeck sulle generazioni: è la variazione stazionaria della popolazione, figlio = padre + correzione richiamata verso la media.
  - Si legge in O(log n) per bisezioni del ponte OU, che è esatto.
  - Esiti: varianza 0,095 contro 0,09; salto fra due generazioni 1,6·10⁻³ contro 1,8·10⁻³.
  - La massa adulta dell'individuo è la lettura poligenica del suo genoma.
- **Negli universi alternativi.** Ogni estrazione passa per i rami. Un ramo sulla posizione di un individuo cambia solo quella: non il suo genoma, né un altro individuo.

**Parametri scelti** (da leggere):
- σ della diffusione del log-massa (0,08 log₁₀ per √Ma);
- fondatore a 3 × la massa minima;
- scarto (0,3) e richiamo (0,01) della variazione individuale.

### RISULTATO APERTO, onesto

Con questi valori dichiarati, dal genoma emergono solo **animali piccoli**: masse da 1,3 g a 39 g, mediana 4,9 g. Non c'è nessun elefante in potenza, che pure è fisicamente possibile (il tetto di Burness è 3,6 t). La densità resta alta.

- **La causa:** σ, la massa del fondatore e il tempo della radiazione non sono letti. Dopo il limite K–Pg la massa massima dei mammiferi sale di ~3 ordini in ~25 Ma (Smith et al. 2010 [R]).
- **Non si tarano per far comparire elefanti.** Si leggono Alroy 1998 (Science 280, 731: la regola di Cope nei mammiferi fossili), Clauset ed Erwin 2008 e Smith et al. 2010, che misurano proprio questa diffusione.
- **Una possibilità da verificare** sulle stesse fonti: una spinta verso masse maggiori (la regola di Cope) diventerebbe una legge misurata.

## Passo 4b: il modello di Clauset ed Erwin letto e applicato (`genoma.js`)

**Fonte letta:** Clauset ed Erwin 2008, Science 321, 399, nella versione arXiv:0901.0251, testo e codice dell'appendice [V].
- A ogni speciazione x_D = λ·x_A, con ln λ ~ N(μ, σ²), σ = 0,63.
- μ = δ = 0,04 sopra 10^1,30 g. Sotto, μ = −(c₁/c₂)·log₁₀x + c₁ + δ, con c₁ = 0,33.
- Rischio d'estinzione per evento β·x^ρ, con β = 1/5000 e ρ = 0,025.
- Fondatore di 40 g; vita media di una specie 1,6 Ma; minimo ≈ 2 g.
- I parametri sono stimati su 1106 coppie antenato–discendente di mammiferi fossili nordamericani. Il modello riproduce le 4002 masse dei mammiferi terrestri su sette ordini di grandezza.

**Come entra nel progetto:**
- Lungo i rami dell'albero le speciazioni sono un processo di Poisson di ritmo 1/ν. A ognuna il genoma fa un passo: nella direzione letta come massa, esattamente il passo del modello; nelle altre direzioni, rumore con lo stesso σ.
- Il muro inferiore è il pavimento termico del luogo; il tetto è quello di Burness.
- La massa resta una lettura del genoma.
- I parametri `SCELTI` di prima (σ = 0,08, fondatore a 3 × il minimo) sono stati sostituiti dai valori misurati.

**Esito (Africa):**
- erbivori da 18 g a 5,3 kg, mediana 0,28 kg;
- carnivori fino a 12 kg;
- densità scesa da ~437 000 a ~27 000 individui/km².

Le prove della fauna (6) restano verdi.

**Che cosa manca per i giganti (strutturale, non un numero):**
- Il modello misurato produce la coda dei giganti in un insieme di ~5000 specie in 60 Ma. Qui le stirpi vengono da un albero locale di 4·S ≈ 260 candidate: gli estremi non si raggiungono.
- Il passo giusto è che **la comunità del luogo sia un campione del pool continentale** (l'albero intero del gruppo, migliaia di specie). La probabilità di presenza deve venire dall'**areale**, che cresce con la massa: da leggere, per esempio in Brown 1995, *Macroecology* [R].
- Prima di questo, l'elefante in potenza resta permesso dalla fisica ma non generato.

## Passo 4c: pool continentale e areali (`fauna.js`)

**Che cosa fa:**
- **Pool del continente.** Le stirpi vengono dal modello misurato di Clauset ed Erwin sull'albero del gruppo, con la selezione fisica.
- **Areale.** Segue il vincolo triangolare di Brown e Maurer (1989 [R]): la massa fissa il **minimo** dell'areale, non la media. La pendenza media è ~0,1 con R² 0,02 (PMC3772909 [Va]).
  - Il minimo **emerge**: A_min = MVP/D(M), con MVP ≈ 4169 individui (Traill et al. 2007 [R]) e D la densità di Damuth.
  - Fra il minimo e il continente l'areale è uniforme in log [SCELTO].
- **Presenza nel luogo.** Una specie c'è con probabilità areale/continente, estratta per indirizzo.
- **Dimensione del pool.** È N = S/⟨f⟩, perché le specie attese nel luogo siano quelle che l'energia regge.

**Esiti (Africa):**
- **Pool di ~970 specie per gruppo** (i mammiferi africani veri sono ~1100).
- **Con 3000 stirpi candidate il modello genera giganti fino a 2,8 t** (99° percentile 1,3 t). Con 300 si fermava a 14 kg: i giganti emergono solo in un pool grande, come in Clauset ed Erwin.
- **Nel luogo:** 66 erbivori presenti, il più grande di 167 kg; carnivori fino a 163 kg.

Le prove della fauna (6) restano verdi.

**Che cosa manca:**
- **La distribuzione degli areali sopra il minimo** (oggi uniforme in log) dà areali mediani piccoli alle specie grandi: il 2,5% del continente per 3 t, mentre gli areali veri dei grandi mammiferi sono di solito vasti. Va letta (Brown e Maurer 1989; PanTHERIA, PMC3619465). È probabilmente ciò che separa i 167 kg locali dalle tonnellate del pool.
- **La popolazione minima vitale** di Traill et al. 2007 va letta.
