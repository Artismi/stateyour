# Creatività computazionale: teoria e sistemi per un designer artificiale multi-agente (board, caroselli, reel, musica per Instagram)

Nota metodologica: le fonti segnate [verificata] sono state aperte o confermate via ricerca web in questa sessione (dic. 2026). Le fonti segnate [da memoria, URL/DOI da verificare] sono riferimenti classici del campo che conosco bene, ma che non ho riaperto in questa sessione: autori, anno e sede sono affidabili, mentre l'URL va ricontrollato prima della pubblicazione.

## 1. Teoria fondativa: che cosa dicono Boden, Colton, Ventura, Wiggins, Jordanous e Ritchie sui sistemi che generano senza apprezzamento né intenzione?

### Takeaway
La teoria della creatività computazionale converge su un verdetto: un sistema che genera artefatti senza valutarli, senza scegliere e senza saper spiegare il perché è "mera generazione" e si colloca all'estremo basso dello spettro. Per avvicinarsi a un designer umano servono tre cose: (a) un modulo di **apprezzamento** che giudichi l'output secondo criteri propri, (b) un'**intenzionalità** esplicita, cioè un brief che il sistema si dà da solo, e (c) il **framing**, cioè la capacità di raccontare il processo e le scelte. Serve inoltre la capacità di **trasformare** il proprio spazio concettuale, non solo di esplorarlo.

### Cited Findings
- **Boden** distingue tre tipi di creatività. La *combinatoria* associa idee familiari in modo inedito. L'*esplorativa* esplora uno spazio concettuale strutturato, per esempio uno stile. La *trasformazionale* modifica le regole stesse dello spazio, rendendo pensabile ciò che prima era impossibile. Distingue anche la P-creatività (nuova per l'individuo) dalla H-creatività (nuova storicamente). — Boden, M. A. (1998), "Creativity and artificial intelligence", *Artificial Intelligence* 103(1–2) [da memoria, DOI 10.1016/S0004-3702(98)00055-1 da verificare]. Ripreso in *The Creative Mind* (1990/2004).
- **Wiggins (Creative Systems Framework, CSF)** formalizza Boden. Un sistema creativo è definito da un universo di concetti U, da regole R che definiscono lo spazio concettuale accettabile, da regole T per attraversarlo (la strategia di ricerca) e da regole E di valutazione. La creatività trasformazionale diventa *esplorazione esplorativa al meta-livello*, cioè la modifica di R o di T. Wiggins identifica anche patologie come l'"aberrazione" (artefatti fuori da R ma valutati positivamente, che segnalano la necessità di estendere R) e l'"inspirazione senza valore". — Wiggins, G. A. (2006), "A preliminary framework for description, analysis and comparison of creative systems", *Knowledge-Based Systems* 19(7) [da memoria, DOI 10.1016/j.knosys.2006.04.009 da verificare].
- **Colton, "creative tripod"**: perché un sistema sia *percepito* come creativo deve mostrare tre gambe. La prima è *skill* (abilità tecnica di produrre artefatti). La seconda è *appreciation* (capacità di valutare il proprio lavoro e quello altrui). La terza è *imagination* (capacità di produrre qualcosa di nuovo che non sia pastiche). Il pubblico giudica il *processo* oltre al prodotto. Il paper usa The Painting Fool e HR come casi di studio sulla "gestione della percezione di creatività". — Colton, S. (2008), "Creativity versus the perception of creativity in computational systems", AAAI Spring Symposium SS-08-03 — [AAAI PDF](https://www.aaai.org/Papers/Symposia/Spring/2008/SS-08-03/SS08-03-003.pdf) [verificata].
- **Colton, Charnley, Pease, FACE/IDEA**: il modello FACE descrive gli "atti generativi" di un sistema su quattro livelli. *F* sta per framing (spiegazioni), *A* per aesthetic (misure estetiche), *C* per concept (concetti), *E* per expression (artefatti). Ogni livello ha due varianti: produrre l'oggetto oppure produrre il *metodo* per produrlo. Un sistema che genera solo E (artefatti) è al gradino più basso. Uno che inventa le proprie misure estetiche (A) e le proprie spiegazioni (F) sale di livello. IDEA modella invece l'impatto sul pubblico. — Colton, Charnley & Pease (2011), "Computational Creativity Theory: The FACE and IDEA Descriptive Models", ICCC 2011 [da memoria, URL da verificare; la ricerca web non ha restituito il PDF].
- **Framing**: il framing è il testo che accompagna un artefatto e spiega motivazioni, processo, contesto e riferimenti. Gli autori lo considerano parte integrante del valore percepito, come lo statement di un artista umano. — Charnley, Pease & Colton (2012), "On the Notion of Framing in Computational Creativity", ICCC 2012 [da memoria, URL da verificare].
- **Ventura, "mere generation"**: Ventura nota che la comunità è scettica verso i sistemi di "mera generazione", ma che il termine non era mai stato definito. Costruisce quindi un esperimento mentale, ispirato alle metriche di Ritchie, con uno spettro di processi che va da "sicuramente mera generazione" a "sicuramente non mera generazione". L'espressione "Scoffing at Mere Generation" risale a Tony Veale ed è diventata un tema dell'ICCC 2015. — Ventura, D. (2016), "Mere Generation: Essential Barometer or Dated Concept?", ICCC 2016 — [PDF](https://axon.cs.byu.edu/~dan/673/papers/ventura_map.pdf); [programma ICCC 2016](https://www.computationalcreativity.net/iccc2016/program/) [verificata, letto solo abstract e pagine iniziali].
  - Dalla memoria del contenuto completo, da verificare sul PDF, lo spettro avanza così: generazione casuale; generazione con filtro di plausibilità o di stile; generazione con una base di conoscenza; generazione con valutazione, cioè un sistema che giudica e scarta; sistema che *spiega* le proprie scelte; sistema che *modifica* i propri criteri. Il punto chiave è che l'aggiunta di un modulo di valutazione interno e di un ciclo di feedback separa il processo dalla mera generazione. Ventura propone anche un'architettura di riferimento ("How to build a CC system", ICCC 2017). Le sue componenti sono domain representation, knowledge base, aesthetic/evaluation, generazione condizionata da intenzione ed epistemologia, e un ciclo di feedback per l'auto-modifica. — [ventura_howto.pdf](https://axon.cs.byu.edu/~dan/673/papers/ventura_howto.pdf) [URL trovato in ricerca, contenuto da memoria].
- **Ritchie, criteri empirici**: il valore creativo si scompone in *tipicità* (quanto l'artefatto è un esempio riconoscibile del genere), *valore/qualità* e *novità* rispetto all'"inspiring set", cioè gli esempi da cui il sistema ha imparato. Ritchie propone 18 criteri come rapporti tra questi insiemi, per esempio "quota di output ad alto valore che non sono nell'inspiring set". — Ritchie, G. (2007), "Some empirical criteria for attributing creativity to a computer program", *Minds and Machines* 17 [da memoria, DOI 10.1007/s11023-007-9066-2 da verificare].
- **Jordanous, SPECS** (Standardised Procedure for Evaluating Creative Systems): la creatività va prima *definita* per il dominio, poi tradotta in standard misurabili, poi valutata. Jordanous ricava 14 "componenti" della creatività, tra cui intenzione ed emozione, dominio di competenza, originalità, valore, generazione di risultati, indipendenza e libertà, progresso e sviluppo, pensiero e valutazione, interazione sociale e comunicazione, variazione e sperimentazione, spontaneità. La valutazione deve essere specifica del dominio e trasparente. — Jordanous, A. (2012), "A Standardised Procedure for Evaluating Creative Systems", *Cognitive Computation* 4(3) [da memoria, DOI 10.1007/s12559-012-9156-1 da verificare].

### Inferences
- Un sistema multi-agente che produce board e reel e poi pubblica senza un critico interno con criteri propri, senza scartare e senza spiegare è, nella terminologia di Ventura e Colton, "mera generazione", anche se la qualità del singolo output è alta grazie ai modelli generativi. L'"intelligenza" percepita cresce soprattutto aggiungendo appreciation, intenzione e framing, più che migliorando lo skill del generatore.
- Applicazione di FACE: i livelli possono diventare una checklist di maturità per ogni artist-agent.
  - E: genera il carosello.
  - C: inventa il concept o la serie.
  - A: si dà una propria funzione estetica per quella serie, per esempio "palette fredda e tipografia condensata, giudicata così".
  - F: scrive il razionale.
  - Il livello successivo è generare *il metodo* per ciascun elemento, per esempio un agente che scrive nuove rubriche di valutazione.
- I criteri di Ritchie si traducono in metriche operative. L'inspiring set è il corpus di reference e di post passati del brand.
  - Tipicità: il post è riconoscibile come "del brand"?
  - Novità: distanza in embedding dai post passati.
  - Quota di output di alto valore *non* vicini al corpus.
- Applicazione di SPECS: prima di misurare bisogna scrivere che cosa significhi "creativo" per *questo* account (per esempio coerenza della serie, sorpresa, leggibilità mobile, ritmo del reel). Poi i componenti diventano voci di una rubrica.
- Applicazione di Wiggins: ogni agente dovrebbe avere R (le regole di stile o il design system), T (la strategia di esplorazione) ed E (la valutazione) *separati e modificabili*. La trasformazione avviene quando un meta-agente riscrive R, per esempio estendendo il design system dopo un'"aberrazione" valutata positivamente.

### Gaps
- Non ho riletto integralmente i PDF di Ventura 2016/2017 né di FACE/IDEA: gli elenchi esatti dei gradini dello spettro e delle definizioni FACE vanno confermati sulle fonti primarie.

## 2. Intenzionalità e framing: sistemi che si danno obiettivi e brief e li spiegano

### Takeaway
I sistemi storici più convincenti (The Painting Fool, DARCI, ANGELINA, WASP) ottengono la percezione di creatività soprattutto *rendendo esplicito il perché*. Il sistema deriva un'intenzione da uno stimolo (umore, notizie, tema), la usa per guidare la generazione e la *valutazione*, poi produce un testo di framing. È il pattern più direttamente trasferibile a un designer per Instagram, dove la caption e il razionale sono già parte del prodotto.

### Cited Findings
- **The Painting Fool** (Colton): il progetto affronta esplicitamente temi di autonomia, intenzionalità e immaginazione e rifiuta l'idea del software come semplice strumento. Le slide di Colton elencano "the intentionality question" tra i temi centrali. — [Colton, slides 2012 (Sussex)](https://www.sussex.ac.uk/cogs/documents/colton---slides---2012.pdf) [verificata via ricerca].
- Nei ritratti, il sistema isola il volto del soggetto e lo inserisce in uno di circa 1000 template astratti, applicando filtri mentre cerca una combinazione. Colton sostiene che questa intenzionalità e questa riflessione sono elementi cruciali della creatività. In una mostra si è chiesto al pubblico se il software avesse mostrato "un po' di intenzionalità". — [Smithsonian Magazine](https://www.smithsonianmag.com/science-nature/these-abstract-portraits-were-painted-by-an-artificial-intelligence-program-180947590/) [verificata via ricerca].
- Dalla memoria, da verificare: in "You Can't Know My Mind" (Colton & Ventura, ICCC 2014) The Painting Fool sceglie un *umore* in base alla lettura di notizie del giorno. L'umore determina sia lo stile sia la scelta di *non* dipingere. Il sistema produce poi un commento testuale sul proprio stato e sulle proprie scelte, per esempio rifiutando un ritratto se è "di cattivo umore". Questo è l'esempio canonico di un obiettivo auto-generato più framing.
- **DARCI** (Norton, Heath, Ventura, BYU): impara associazioni tra caratteristiche visive e aggettivi da etichette umane. Poi usa questo "apprezzamento" appreso come funzione di fitness per un algoritmo evolutivo che modifica immagini, in modo da *comunicare* un concetto dato, per esempio "pacifico" o "inquietante". [da memoria, URL da verificare]
- **ANGELINA** (Cook & Colton): progetta videogiochi a partire da notizie. Ne estrae un tema e asset con valenza emotiva, poi accompagna il gioco con un commentario che spiega le scelte. È l'esempio di un sistema che si dà il brief a partire dall'attualità. [da memoria, URL da verificare]
- **WASP** (Gervás, poesia generativa): usa un'architettura con generatori e un "giudice" che valuta metrica e stile. È spesso citato come esempio di generazione accoppiata a valutazione in poesia. [da memoria, URL da verificare]
- **Intenzionalità minima non antropocentrica**: Guckelsberger, Salge & Colton (ICCC 2017) propongono di fondare il "perché" dell'agente creativo su motivazioni intrinseche, come l'empowerment o la sopravvivenza dell'agente, invece che su un'intenzione imitata dall'umano. [da memoria; la ricerca web non ha restituito il paper, titolo/sede da verificare: "Addressing the 'why?' in computational creativity: A non-anthropocentric, minimal model of intentional creative agency"]
- **COLE** (Microsoft Research Asia, 2023–24) è un esempio LLM-era nel graphic design. Scompone il text-to-design in una gerarchia di sotto-compiti con modelli specializzati.
  - Un LLM pianificatore produce un JSON di "intenzione".
  - Seguono la generazione di sfondo e oggetti e la tipografia.
  - Un rendering multi-layer editabile produce il risultato.
  - Una fase di riflessione e QA usa un LMM fine-tunato e GPT-4V per l'analisi di qualità.
  - Nello user study COLE batte DALL·E 3 in text fidelity (69,6%) e trasmissione del messaggio (70,5%).
  - Fonti: [arXiv 2311.16974](https://arxiv.org/abs/2311.16974); [project page](https://graphic-design-generation.github.io/) [verificata via ricerca, dettagli da snippet].

### Inferences
- Pattern "intention object". Ogni lavoro parte da un oggetto strutturato con questi campi:
  - stimolo, cioè la fonte: trend, notizia, stagione, metriche dell'account, umore scelto;
  - intento comunicativo, cioè "cosa deve provare o capire chi scorre";
  - vincoli estetici derivati;
  - criteri di successo.
  
  Il generatore *e* il critico leggono lo stesso oggetto. Il critico valuta "ha realizzato *questa* intenzione?" invece di "è bello?". È esattamente il pattern di DARCI e COLE.
- Pattern "diritto di rifiuto" (Painting Fool): l'agente deve poter decidere di *non* pubblicare o di cambiare direzione, motivandolo. Senza questa possibilità non c'è vera selezione.
- Il framing è prodotto, non decorazione. Per Instagram il razionale può alimentare la caption, i commenti fissati o un "making-of" del carosello. Internamente serve da log verificabile, utile per la memoria e per l'auto-critica.
- La gerarchia di COLE (piano → layer → render → riflessione LMM) è un'architettura di riferimento concreta per le board grafiche, con editabilità a livelli invece di bitmap monolitiche.

### Gaps
- Non ho trovato in questa sessione fonti primarie aperte per DARCI, ANGELINA, WASP e "You Can't Know My Mind": i dettagli sono da memoria.
- Non ho trovato valutazioni sistematiche di quanto il framing aumenti l'engagement *su social*. La letteratura misura la percezione di creatività in contesti di mostra o di laboratorio.

## 3. Quality-diversity e open-endedness per il design

### Takeaway
La famiglia QD/open-endedness offre il motore più solido per uscire dal "collasso sulla media" dei generatori. Invece di ottimizzare un solo punteggio, si mantiene un **archivio** di soluzioni migliori *per nicchia*, lungo assi di diversità significativi. Dal 2023 sia la qualità sia gli assi di diversità sia l'"interessantezza" possono essere giudicati da LLM/VLM (QDAIF, OMNI, OMNI-EPIC) o appresi da giudizi umani (QDHF). È direttamente applicabile a un sistema che deve produrre serie varie ma coerenti di contenuti.

### Cited Findings
- **MAP-Elites** (Mouret & Clune 2015): lo spazio dei descrittori comportamentali viene discretizzato in celle. Ogni cella conserva il miglior individuo ("elite") trovato con quel comportamento. Si muta un elite a caso e lo si reinserisce se batte l'occupante della cella. Il risultato è una "mappa" che illumina lo spazio delle soluzioni. — [arXiv 1504.04909](https://arxiv.org/abs/1504.04909) [da memoria, URL standard].
- **Novelty search** (Lehman & Stanley 2011): abbandonare l'obiettivo e premiare solo la *novità comportamentale* rispetto a un archivio può raggiungere obiettivi ingannevoli meglio dell'ottimizzazione diretta, perché gli obiettivi creano "inganno" (deception). — Lehman & Stanley (2011), "Abandoning Objectives: Evolution Through the Search for Novelty Alone", *Evolutionary Computation* 19(2) [da memoria, DOI 10.1162/EVCO_a_00025 da verificare].
- **Innovation Engines** (Nguyen, Yosinski & Clune, GECCO 2015) combinano due elementi. Il primo è un algoritmo QD (MAP-Elites) in cui le "celle" sono le classi di ImageNet. Il secondo è una DNN che valuta quanto un'immagine generata sia riconoscibile in ciascuna classe. Il sistema ha prodotto immagini esposte e accettate in una mostra d'arte universitaria. Il principio è usare un modello appreso come giudice di "interessante e riconoscibile" in molte nicchie contemporaneamente, con il trasferimento di *stepping stones* tra nicchie. — [da memoria, DOI 10.1145/2739480.2754703 da verificare].
- **Latent Space Illumination / DQD** (Fontaine & Nikolaidis, NeurIPS 2021): l'algoritmo MEGA esegue QD *differenziabile* nello spazio latente di StyleGAN. La qualità è data dallo score CLIP rispetto a un prompt, mentre la diversità è misurata lungo attributi, anch'essi calcolati con CLIP confrontando l'immagine con frasi descrittive positive e negative. Il metodo supera in modo significativo gli altri algoritmi QD. — [NeurIPS 2021 paper](https://proceedings.nips.cc/paper_files/paper/2021/file/532923f11ac97d3e7cb0130315b067dc-Paper.pdf); [arXiv 2106.03894](https://ar5iv.org/html/2106.03894) [verificata].
- **POET** (Wang, Lehman, Clune, Stanley 2019) co-evolve ambienti e soluzioni. Genera nuovi ambienti "né troppo facili né troppo difficili" e trasferisce soluzioni tra ambienti, producendo un curriculum aperto. — [arXiv 1901.01753](https://arxiv.org/abs/1901.01753) [da memoria].
- **OMNI** (Zhang, Lehman, Stanley, Clune; ICLR 2024): i foundation model hanno già assorbito le nozioni umane di "interessante". Usarli per scegliere compiti che siano insieme *imparabili* e *interessanti* batte sia il campionamento uniforme sia il solo learning progress. — [arXiv 2306.01711](https://export.arxiv.org/abs/2306.01711) [verificata via ricerca].
- **OMNI-EPIC** (Faldor, Zhang, Cully, Clune; ICLR 2025) aggiunge diversi elementi.
  - Un FM genera in *codice* sia l'ambiente sia la reward del compito successivo.
  - Un archivio registra i compiti riusciti e quelli falliti.
  - Un controllo di interessantezza post-generazione confronta il nuovo compito con i più simili in archivio e scarta quelli non interessanti.
  - Secondo Science News, il sistema ha inventato più di 200 compiti prima di essere fermato per i costi.
  - Fonti: [arXiv 2405.15568](https://arxiv.org/abs/2405.15568); [ICLR 2025](https://iclr.cc/virtual/2025/poster/29279); [Science News](https://www.sciencenews.org/article/ai-train-creative-human-intuition) [verificata via ricerca].
- **QDAIF** (Bradley, Dai, et al.; ICLR 2024): l'algoritmo evolutivo usa LLM sia per *generare variazioni* (tramite LMX, Language Model Crossover, nel solco di ELM) sia per *valutare qualità e diversità*, tramite domande al modello del tipo "questo testo è più X o Y?". È applicato a opinion writing, short stories e poesia. Copre lo spazio di ricerca con campioni di qualità meglio delle baseline non-QD, e i giudizi AI mostrano un accordo ragionevole con quelli umani. — [arXiv 2310.13032](https://arxiv.org/abs/2310.13032v4); [ICLR 2024 proceedings](https://proceedings.iclr.cc/paper_files/paper/2024/hash/5b9bef4eae0f574cedbf9f4bf29d8ae7-Abstract-Conference.html) [verificata].
- **QDHF** (Ding, Zhang, Clune, Spector, Lehman; ICML 2024) *apprende* le metriche di diversità dai giudizi umani di similarità tra soluzioni, senza assi hand-crafted. Applicato alla latent space illumination di un modello di diffusione text-to-image, aumenta molto la diversità e viene preferito negli user study. — [arXiv 2310.12103](https://arxiv.org/abs/2310.12103); [PMLR v235](https://proceedings.mlr.press/v235/ding24h.html) [verificata].
- **ELM** (Lehman et al. 2022, "Evolution through Large Models"): gli LLM sono usati come operatori di mutazione intelligenti su codice dentro MAP-Elites. — [arXiv 2206.08896](https://arxiv.org/abs/2206.08896) [da memoria].
- **Promptbreeder** (Fernando et al., DeepMind 2023) evolve auto-referenzialmente sia i prompt di compito sia i "mutation-prompt" che li modificano. — [arXiv 2309.16797](https://arxiv.org/abs/2309.16797) [da memoria].
- **Rischio di omologazione**: in un esperimento su racconti brevi, l'aiuto di un'AI generativa aumenta la creatività valutata dei singoli scrittori ma *riduce la diversità collettiva*, perché le storie assistite si somigliano di più tra loro. — Doshi & Hauser (2024), *Science Advances* 10(28) [da memoria, DOI 10.1126/sciadv.adn5290 da verificare].

### Inferences
- **Archivio MAP-Elites di contenuti.** Gli assi di diversità possono essere, per esempio, palette (calda/fredda), densità tipografica (minimal/massimalista), registro (ironico/serio), formato (board/carosello/reel), tempo e energia per la musica. In ogni cella si conserva il miglior pezzo secondo il critico. Il sistema pubblica pescando da celle diverse, il che garantisce varietà *controllata*. Le celle vuote indicano "territori non esplorati" da assegnare come brief agli agenti.
- **QDAIF come implementazione LLM-native.** Un VLM-giudice valuta la qualità con una rubrica derivata da SPECS e dall'intention object, e assegna le coordinate di diversità con domande binarie o graduali ("più minimal o più massimalista?"). Le mutazioni sono LLM-driven, per esempio "riscrivi questo design spec spingendolo verso X" o un crossover tra due elite.
- **QDHF per allineare la diversità al gusto.** Si raccolgono giudizi di similarità dall'operatore umano o dai dati di engagement, così il sistema impara che cosa *conta* come diverso per questo pubblico, anziché usare la distanza CLIP grezza.
- **OMNI/OMNI-EPIC come generatore di brief.** Un agente "curatore di programma" propone il prossimo brief, lo confronta con l'archivio dei brief passati (riusciti e falliti) e lo scarta se troppo simile o non interessante. Questo dà al sistema una traiettoria aperta di serie e rubriche invece di un loop ripetitivo.
- **Novelty search contro l'inganno delle metriche.** Ottimizzare solo i like è un obiettivo ingannevole che porta al collasso su formule. Conviene riservare una quota di slot, per esempio il 20%, a contenuti scelti per novità rispetto all'archivio, che fanno da stepping stones.
- **Antidoto all'omologazione (Doshi & Hauser).** La diversità va misurata *a livello di portfolio*, non di singolo post.

### Gaps
- Non ho trovato lavori QD pubblicati specificamente su *graphic design social*, caroselli o reel, né su musica breve per social con feedback VLM/LLM. L'applicazione è un'inferenza.
- I costi computazionali di QDAIF/OMNI-EPIC in produzione non sono quantificati nelle fonti consultate, salvo l'aneddoto su OMNI-EPIC fermato per costi.

## 4. Sistemi multi-agente creativi e creatività sociale

### Takeaway
La creatività sociale computazionale (Saunders & Gero) mostra che società di agenti "curiosi" che preferiscono novità *moderate* (curva di Wundt) e si scambiano artefatti producono dinamiche di stile e di "campi" emergenti. Nell'era LLM, discussione e role-play tra agenti aumentano la creatività. Il dibattito orientato al consenso però **riduce la diversità**. I lavori 2026 (LLM Review, Creative-MAD) indicano che bisogna *limitare il flusso informativo* e mantenere prospettive persistenti e distanti tra gli agenti.

### Cited Findings
- **Digital Clockwork Muse** (Saunders & Gero, 2001): è un modello multi-agente di evoluzione estetica, ispirato a Martindale (1990), che studia gli effetti della ricerca di diversi gradi di novità sugli artefatti prodotti e sull'organizzazione sociale degli agenti. — [typeset.io PDF](https://typeset.io/pdf/the-digital-clockwork-muse-a-computational-model-of-3vgjf4knaz.pdf) [verificata via ricerca, testo non aperto].
- **Curious agents / curva di Wundt**: l'interesse è calcolato dalla novità attraverso due sigmoidi. Il feedback è positivo con l'aumentare della novità a livelli bassi e negativo per novità molto alta, quindi l'interesse è massimo per novità moderata. Gli agenti cercano novità in immagini spirograph e in output di genetic programming. — [Saunders, "Achieving Creative Behavior Using Curious Learning Agents" (academia.edu)](https://www.academia.edu/69082345/Achieving_Creative_Behavior_Using_Curious_Learning_Agents); [Saunders, tesi (gp-bibliography)](https://gpbib.pmacs.upenn.edu/gp-html/Saunders_thesis.html) [verificata via ricerca].
- Nei modelli di Saunders e successivi, gli agenti generano artefatti, li giudicano rispetto alla propria esperienza e *decidono che cosa condividere* con la comunità. La novelty detection è il meccanismo centrale. — [ICCC 2026, paper 177](https://computationalcreativity.net/iccc26/papers/ICCC26_paper_177.pdf) [verificata via snippet di ricerca; il PDF non era leggibile].
- **Novelty-seeking multi-agent systems** (Linkola et al., ICCC 2016) studiano agenti che cercano novità in una società con valutazione distribuita. — [PDF](https://www.cs.helsinki.fi/u/htoivone/pubs/iccc_2016_linkola_et_al.pdf) [URL verificato, contenuto non letto].
- **Generative Agents** (Park et al., UIST 2023): agenti LLM con un *memory stream* (osservazioni con timestamp), un recupero pesato per recency, importance e relevance, una **riflessione** periodica (sintesi di alto livello delle memorie) e una pianificazione. Le ablazioni mostrano che osservazione, pianificazione e riflessione contribuiscono ciascuna alla credibilità del comportamento. — [arXiv 2304.03442](https://arxiv.org/abs/2304.03442) [da memoria].
- **LLM Discussion** (Lu et al., COLM 2024): un framework di discussione in tre fasi con *role-play*, cioè agenti con ruoli e personaggi diversi. Supera sia il singolo LLM sia i framework multi-LLM esistenti su più metriche di creatività (Alternative Uses Test, Scientific Creativity Test), con valutazione LLM e umana. — [arXiv 2405.06373](https://arxiv.org/abs/2405.06373) [verificata via ricerca].
- **Debate-to-Write** (2024): agenti con persona, ciascuno con convinzioni di alto livello da una prospettiva unica, dibattono per pianificare saggi argomentativi. — [arXiv 2406.19643](https://arxiv.org/pdf/2406.19643v2) [verificata via ricerca].
- **LLM Review** (Li et al., gen. 2026): i framework multi-agente che migliorano il ragionamento tramite interazione possono paradossalmente *ostacolare* la creatività per omologazione dei contenuti. Il framework "Blind Peer Review" fa sì che gli agenti si scambino feedback mirati ma *rivedano indipendentemente*, mantenendo ciascuno la propria direzione. Supera le baseline multi-agente nella scrittura creativa, e modelli piccoli con questo framework battono modelli più grandi single-agent. — [arXiv 2601.08003](https://arxiv.org/abs/2601.08003) [verificata].
- **Creative-MAD** (Nguyen et al., EMNLP 2026): il Multi-Agent Debate migliora la qualità su compiti fattuali, ma il design orientato alla convergenza "sopprime attivamente la diversità degli output tra run indipendenti". La soluzione ha due parti:
  - *Cognitive Lens Assignment*: ogni agente ha una modalità di pensiero distinta e persistente.
  - *Embedding-based Peer Selection*: ogni agente vede solo i peer semanticamente più lontani.
  
  Su quattro benchmark creativi migliora la diversità lessicale e semantica mantenendo la qualità. — [arXiv 2609.00683](https://arxiv.org/abs/2609.00683) [verificata].
- **The AI Scientist** (Lu et al., Sakana 2024) è un esempio di pipeline end-to-end in cui un agente genera idee, ne verifica la novità contro la letteratura, esegue, scrive e si fa *revisionare* da un reviewer automatico. — [arXiv 2408.06292](https://arxiv.org/abs/2408.06292) [da memoria].

### Inferences
- **Agenti-artista con "lenti" persistenti.** Ogni artist-agent dovrebbe avere un'identità estetica stabile (riferimenti, ossessioni, palette, regole), da non resettare a ogni task. Serve per evitare la convergenza descritta da Creative-MAD e da Doshi & Hauser.
- **Critica in stile peer review cieca, non dibattito al consenso.** I critici danno feedback, ma ogni artista rivede autonomamente (LLM Review). Ai critici conviene mostrare soprattutto i lavori *più distanti* dal proprio (Creative-MAD).
- **Curva di Wundt come funzione di interesse.** La novità di un candidato si calcola come distanza in embedding dall'archivio o dalla memoria dell'agente, e poi si trasforma in "interesse" con un profilo a campana. In questo modo si premia la sorpresa moderata, che è anche ciò che funziona sui feed: riconoscibile ma non ripetitivo.
- **Società "campo-dominio-individuo".** Un agente-curatore funge da "campo" e decide che cosa entra nel "dominio" (l'archivio pubblico del brand). Gli artisti imparano da ciò che viene accettato, come nel Clockwork Muse, dove gli agenti scelgono che cosa condividere.
- **Memoria e riflessione alla Park et al.** Ogni agente tiene un memory stream di post, feedback dei critici e metriche. Periodicamente produce "riflessioni", per esempio "i caroselli con tipografia grande hanno funzionato quando il tema era X", che diventano regole aggiornate del proprio R (Wiggins). È la versione pratica della creatività trasformazionale.

### Gaps
- Pochi studi misurano la creatività di sistemi multi-agente su output *visivi o musicali* invece che testuali. Quasi tutta la letteratura LLM-multi-agente 2024–2026 trovata riguarda la scrittura.
- Non ho aperto il PDF ICCC 2026 n.177 (formato non leggibile), quindi titolo e autori restano ignoti.

## 5. Curatela e selezione editoriale nell'arte generativa

### Takeaway
Nella pratica degli artisti generativi la **curatela** (generarne molti, sceglierne pochi) è una fase creativa a tutti gli effetti, e secondo Hobbs ne è "la forma più pura". Il passaggio al "long-form", dove ogni output è pubblico, sposta l'enfasi sulla qualità del caso *medio e peggiore* e sull'**unità collettiva** della serie. Entrambe le lezioni si applicano direttamente a un account Instagram, che è di fatto una serie pubblica.

### Cited Findings
- Hobbs, "The Rise of Long-Form Generative Art" (2021):
  - Nella pratica tradizionale gli artisti filtravano gli output fino a un piccolo insieme di preferiti. Nel long-form ogni output è venduto e "the artist has nowhere to hide".
  - Anche gli output peggiori contano, "because they're just as visible".
  - Un algoritmo long-form si giudica per output migliori, peggiori e medi e per la "collective unity".
  - Per *Fidenza* Hobbs ha speso "about two months" a generare ripetutamente grandi set e migliorare i casi più deboli.
  - La varietà deve venire da una singola idea ben costruita, perché aggiungere elementi a caso indebolisce la collezione.
  - Fonte: [tylerxhobbs.com](https://tylerxhobbs.com/words/the-rise-of-long-form-generative-art) [verificata].
- Hobbs, "Direction, Reaction, and Messy Ideas" (25 luglio 2025):
  - Il lavoro generativo è composto da direttive (regole), reazione agli output e curatela. La fase reattiva "can even be the most important phase".
  - Le direttive catturano solo ciò che si sa articolare. L'idea "messy" è uno spazio multidimensionale con "pockets of richness" che non si possono puntare direttamente: si costruiscono direttive che ne approssimano i bordi, come un cercatore d'oro.
  - "The messier the idea, the greater the importance of the artist's work in the curation phase". La selezione reattiva è "the purest form of the artist's work".
  - Per *Day Gardens* Hobbs ha generato e visionato quasi 40.000 output e ne ha tenuti 50 (circa 0,125%), con un primo filtraggio basato su reazioni istantanee.
  - Progetti come QQL e *Sketchbook* di William Mapan rendono la selezione da parte del pubblico parte dell'opera.
  - Fonte: [tylerxhobbs.com](https://www.tylerxhobbs.com/words/direction-reaction-and-messy-ideas) [verificata].
- In QQL (Hobbs con Dandelion Wist) la reintroduzione della curatela, delegata ai collezionisti, ha permesso un algoritmo più rischioso. — [RightClickSave, intervista](https://rightclicksave.com/article/tyler-hobbs-on-qql-and-the-future-of-generative-art) [verificata via ricerca].
- Il V&A sintetizza così il punto: il vincolo non è più l'accesso ma l'*abbondanza*, e la difficoltà sta nel giudicare quali risultati perseguire. — [V&A blog, "Curating Abundance"](https://www.vam.ac.uk/blog/museum-life/curating-abundance-matt-deslaurs-and-william-mapan-part-1) [verificata via ricerca].

### Inferences
- **Rapporto generato/pubblicato esplicito.** Per ogni slot editoriale il sistema dovrebbe generare N candidati (decine), filtrarli con un critico veloce (l'equivalente della "reazione istantanea") e poi con un critico lento basato su rubrica e confronto a coppie. Solo l'ultimo sopravvissuto va pubblicato. Oggi la mera generazione pubblica il primo output.
- **Valutare il sistema per il caso peggiore e per l'unità del feed.** I KPI interni devono includere il percentile più basso della qualità pubblicata e una metrica di coerenza della griglia profilo, cioè quanto la griglia regge come insieme, non solo la qualità media.
- **Idea "messy" + curatela forte.** Per serie sperimentali conviene allargare deliberatamente lo spazio generativo, con prompt e parametri più rischiosi, e affidarsi a una curatela severa. Per serie di brand conviene invece stringere le direttive.
- **Test sistematico dei casi deboli (metodo Fidenza).** Prima di lanciare un nuovo template o format, l'agente genera centinaia di varianti, individua le classi di fallimento (testo illeggibile, crop sbagliati, contrasto insufficiente) e corregge le *regole*, non i singoli output.
- **Curatela delegata al pubblico (QQL).** Le metriche di engagement possono fungere da "collezionisti" che selezionano tra varianti, per esempio in A/B o con storie-sondaggio. Vanno però trattate come un segnale accanto al gusto del curatore, non come unico obiettivo (vedi l'inganno degli obiettivi in §3).

### Gaps
- Non ho trovato studi quantitativi sul rapporto ottimale generati/selezionati in un contesto social, né lavori accademici CC dedicati a "curation as creativity" con esperimenti (esiste dibattito ICCC sulla curatela, ma non l'ho verificato in questa sessione).

## 6. I meccanismi più trasferibili (8–10) e come implementarli

### Takeaway
Dalla letteratura emergono dieci meccanismi trasferibili all'architettura artist-agents, ordinati dal più fondamentale al più avanzato. Ciascuno risponde a un difetto tipico della "mera generazione".

### Cited Findings
1. **Ciclo generate → appreciate → select (tripode + Ventura).** Ogni agente ha un critico interno separato dal generatore e scarta ciò che non supera la soglia. *Implementazione*: un critico VLM con rubrica e confronti a coppie (pairwise) invece di punteggi assoluti, e un rapporto N:1 tra candidati generati e pubblicati. — [Colton 2008](https://www.aaai.org/Papers/Symposia/Spring/2008/SS-08-03/SS08-03-003.pdf); [Ventura 2016](https://axon.cs.byu.edu/~dan/673/papers/ventura_map.pdf).
2. **Intention object / brief auto-generato (Painting Fool, DARCI, COLE).** Prima di generare, l'agente scrive un brief strutturato: stimolo, intento comunicativo, emozione target, vincoli, criteri di successo. Il critico valuta l'aderenza a *quell'*intento. *Implementazione*: uno schema JSON condiviso tra il planner, gli artist-agent e il critico, come l'"intention-to-JSON" di COLE. — [COLE](https://arxiv.org/abs/2311.16974).
3. **Framing generato (Colton, FACE).** Ogni artefatto esce con un razionale (perché queste scelte, riferimenti, che cosa si è scartato). *Implementazione*: il razionale viene salvato in memoria, usato per caption e making-of, e verificato dal critico, che controlla se il razionale è coerente con l'artefatto. — [FACE/IDEA, ICCC 2011, da verificare].
4. **Archivio Quality-Diversity (MAP-Elites/QDAIF).** Le celle sono definite su assi di stile e formato, ciascuna con la propria elite. I brief nascono dalle celle vuote o deboli. *Implementazione*: un VLM assegna le coordinate tramite domande graduali, come in QDAIF, con mutazioni LLM degli spec di design e crossover tra elite. — [QDAIF](https://arxiv.org/abs/2310.13032v4); [MAP-Elites](https://arxiv.org/abs/1504.04909).
5. **Metriche di diversità apprese dal gusto (QDHF).** La "distanza" che conta si impara dai giudizi umani di similarità o dai dati di audience, invece di usare solo la distanza CLIP. *Implementazione*: ogni settimana si mostrano triplette all'operatore ("quale è diversa?") e si addestra una proiezione sull'embedding. — [QDHF](https://arxiv.org/abs/2310.12103).
6. **Generatore di brief open-ended con filtro di interessantezza (OMNI/OMNI-EPIC).** Un agente propone il prossimo progetto o la prossima serie, lo confronta con l'archivio dei progetti riusciti e falliti, lo scarta se è derivativo e verifica che sia "imparabile", cioè realizzabile con le skill attuali. — [OMNI](https://export.arxiv.org/abs/2306.01711); [OMNI-EPIC](https://arxiv.org/abs/2405.15568).
7. **Funzione di interesse a curva di Wundt (Saunders & Gero).** L'interesse si calcola con una funzione a campana sulla novità rispetto alla memoria dell'agente e all'archivio del feed. Si premia la sorpresa moderata e si penalizzano sia la ripetizione sia lo straniamento eccessivo. — [Saunders](https://www.academia.edu/69082345/Achieving_Creative_Behavior_Using_Curious_Learning_Agents).
8. **Critica multi-agente anti-omologazione (LLM Review, Creative-MAD, LLM Discussion).** Gli agenti hanno "lenti" cognitive persistenti e distinte. La review è cieca, la revisione indipendente e il feedback viene dai peer più distanti. Il dibattito che spinge al consenso va evitato. — [LLM Review](https://arxiv.org/abs/2601.08003); [Creative-MAD](https://arxiv.org/abs/2609.00683); [LLM Discussion](https://arxiv.org/abs/2405.06373).
9. **Memoria + riflessione → riscrittura delle proprie regole (Park et al. + Wiggins).** Si mantiene un memory stream di output, critiche e metriche. Riflessioni periodiche producono regole di stile aggiornate. Un meta-agente modifica il design system (R) e la strategia (T) quando emergono "aberrazioni" di valore: è la creatività trasformazionale operativa. — [Generative Agents](https://arxiv.org/abs/2304.03442); Wiggins 2006 (DOI da verificare).
10. **Curatela di serie e test dei casi peggiori (Hobbs).** Il successo si valuta su caso peggiore, caso medio e unità collettiva della griglia. Prima di adottare un nuovo format si fa uno stress test generando centinaia di varianti e correggendo le regole. Le idee "messy" si abbinano a una curatela più severa. — [Hobbs 2021](https://tylerxhobbs.com/words/the-rise-of-long-form-generative-art); [Hobbs 2025](https://www.tylerxhobbs.com/words/direction-reaction-and-messy-ideas).

### Inferences
- Ordine di implementazione suggerito, dal maggiore impatto al minore costo: 1 → 2 → 10 → 3 → 8 → 4 → 7 → 9 → 6 → 5. I primi tre trasformano il sistema da "mera generazione" a "generazione con apprezzamento e intenzione" (salto di gradino nello spettro di Ventura e in FACE). I meccanismi 4–7 aggiungono diversità e apertura. I meccanismi 9 e 6 abilitano la creatività trasformazionale.
- Una valutazione alla SPECS dovrebbe precedere tutto, con una definizione scritta di "creatività" per l'account e componenti misurabili. Senza di essa i critici LLM ottimizzano un gusto generico, con il rischio di omologazione documentato da Doshi & Hauser e da Creative-MAD.
- Per la musica dei reel valgono gli stessi meccanismi, con assi QD come tempo, energia, timbro e mood. Non ho però trovato fonti specifiche verificate in questa sessione.

### Gaps
- Nessuna fonte trovata valuta *end-to-end* un sistema multi-agente di design social con questi meccanismi. La combinazione è una sintesi inferenziale.
- La fiducia nei giudici VLM per l'estetica grafica (accordo con i designer umani) è documentata per il testo (QDAIF) e per la QA di COLE, ma non l'ho verificata quantitativamente per il visual design.
