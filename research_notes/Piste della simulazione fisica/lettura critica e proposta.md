# Dal compendio al progetto: la dinamica in stateyour

**Fonte:** il compendio di NotebookLM, «Compendio tecnico… v2». Questa è la mia lettura critica e la proposta che ne ricavo, in bozza da discutere. Non ho toccato il codice.

## 1. Il compendio: cosa tenere e cosa correggere

**Errori o affermazioni da verificare:**
- **XPBD.** Il link `mmacklin.com/EG2015PBD.pdf` porta alla rassegna su PBD di Eurographics 2015, non all'articolo su XPBD (Macklin, Müller, Chentanez, MIG 2016).
- **XPBD e BDF2.** XPBD usa l'Eulero implicito, non BDF2. La formula di BDF2 è giusta, ma il suo «caso d'uso» nella tabella è sbagliato.
- **Verlet.** L'errore O(Δt⁴) è l'errore *locale* sulla posizione. L'errore globale è O(Δt²).
- **«Small Steps».** È stato pubblicato a SCA 2019, non a SIGGRAPH.
- **Red Faction.** «Grafi ad elementi finiti» non è confermato. Le talk descrivono un sistema di sforzi su una rete di connessioni, non elementi finiti veri.
- **Box3D.** «Voxel», «kitbashing» e «coppia giroscopica esatta» non li posso verificare: l'annuncio è di giugno 2026. Vanno letti sulla fonte.
- **GNS.** «Altissima stabilità» è un'esagerazione. I simulatori appresi derivano nel tempo e non garantiscono la conservazione delle grandezze.
- **No Man's Sky.**
  - «300 MB» non è confermato.
  - Chunk da 32 m, 6 livelli di dettaglio, «probe bot»: da verificare.
  - Light No Fire «in scala 1:1 con la Terra» va controllato sulle dichiarazioni di Hello Games.

**Confermato e utile:**
- passo fisso con accumulatore (Fiedler);
- impulsi sequenziali, warm starting, soft step (Catto);
- determinismo multipiattaforma di Box2D v3 e Jolt;
- Levesque e Verlet 1993, sugli integratori reversibili esatti;
- XPBD con cedevolezza fisica, «Small Steps», VBD;
- MPM (Stomakhin 2013);
- HMM ed equation-free;
- la formula cubo→sfera;
- le derivate analitiche del rumore (Quílez);
- l'origine mobile.

**Cosa manca:** la ricerca ha risposto bene ai blocchi 1, 2 e 4. Sono rimasti scoperti:
- frattura e granulari (blocco 3);
- determinismo su WebGPU (blocco 5);
- dinamica molecolare nel navigatore, chimica, protocellule, origine della vita (blocco 7).

In fondo al documento ci sono le domande per un secondo giro.

## 2. Il nodo centrale per stateyour

**La regola 4 dice:** la vista è funzione pura di indirizzo e zoom.

**Il problema:** una simulazione a passi è il contrario. Lo stato dipende da tutta la storia. Se torno in un luogo dopo dieci minuti, cosa vedo? Se zoomo avanti e indietro, il mondo deve restare lo stesso.

**La proposta:** stato = f(indirizzo, zoom, **t**), cioè il tempo diventa una coordinata come le altre. Ogni fenomeno cade in uno di tre regimi. Si sceglie sempre il più alto possibile:

| Regime | Come si calcola lo stato al tempo t | Esempi in stateyour | Fonte del metodo |
|---|---|---|---|
| **A. Forma chiusa** | Direttamente in t, senza passato | Orbite (Kepler), maree, onde del mare da spettro, rotazione, stagioni | Già nel principio 3 del progetto |
| **B. Equilibrio statistico** | Campionamento della distribuzione di equilibrio, con una serie casuale per (indirizzo, epoca) | Bagno molecolare (Maxwell-Boltzmann alla T del luogo), posizioni dei grani, turbolenza da spettro | Meccanica statistica |
| **C. Dinamica locale a finestre** | Stato iniziale deterministico a t₀ = epoca(t), poi integrazione a passo fisso fino a t | Urti, crolli, frane, flussi, molecole in movimento visibile, reazioni | Fiedler; Levesque e Verlet 1993; HMM/equation-free |

**Come funziona il regime C:**
- Lo stato a t₀ viene dal regime B: è l'equilibrio dato dal padre, quindi conserva le medie della scala sopra.
- L'integratore è un leapfrog in **aritmetica intera o a virgola fissa**. Con questo è riproducibile bit per bit su node, Electron e qualunque CPU, ed è reversibile esattamente: lo zoom indietro e il tempo indietro tornano allo stato di partenza senza errori. È il lavoro aperto 4, «stessi bit su ogni motore», risolto alla radice per la dinamica.
- La durata della finestra non va fissata a mano: va ricavata dal tempo di rilassamento fisico del sistema (tempo di correlazione), così che alla fine di una finestra il sistema sia tornato statistico. È una domanda aperta, sotto.
- La dinamica gira nei worker. La fisica è a passo fisso e il disegno interpola, come nell'accumulatore di Fiedler.

## 3. Cosa serve agli altri lavori aperti di `PASSAGGIO.md`

**Nitidezza e scintillio (lavoro 2):**
- **Origine mobile e disegno relativo alla camera.** Il tremolio dei float32 a coordinate grandi è una causa classica di scintillio. Va controllato se stateyour lo fa già a tutte le scale.
- **Interpolazione fra stati fisici.** Evita gli scatti quando il disegno non è sincronizzato con la fisica.

**Omogeneità tra le scale (lavoro 3):**
- **Transvoxel o raccordi di livello di dettaglio.** Evitano le fessure fra blocchi di dettaglio diverso.
- **Derivate analitiche.** Danno la pendenza senza chiedere ai vicini, che è coerente con la regola 3 sugli integrali in forma chiusa.

**Cosa non prendere da No Man's Sky:**
- il terreno da rumore (Uber Noise) e le forme da Superformula. Sono numeri a mano, l'opposto della nostra regola: da noi il rilievo viene dalla tettonica.

**Numeri a mano (lavoro 8):**
- I simulatori differenziabili possono ricavare i parametri dai dati osservati invece di tararli a mano.
- È però una forma di adattamento ai dati, quindi va deciso con te se è ammesso.

## 4. Percorso a piccoli passi

Ogni passo è isolato, su un ramo mio, ed è misurato da una prova senza soglie allentate.

1. **Bagno molecolare reversibile.**
   - Cosa: un leapfrog in virgola fissa per l'acqua mW, che è già nel progetto, dentro il worker del bagno.
   - Prove:
     - N passi avanti e N indietro devono ridare lo stato identico, bit per bit;
     - stessi bit fra node ed Electron;
     - la deriva d'energia non deve crescere nel tempo;
     - la funzione di distribuzione radiale dell'acqua deve tornare con quella pubblicata del modello mW (Molinero e Moore 2009).
2. **Tempo come coordinata nel visore.**
   - Cosa: un orologio del mondo, con i regimi A, B e C scelti per fenomeno. Si parte dalle orbite (A) e dal bagno (B→C).
   - Prova: tornare nello stesso luogo allo stesso t deve dare la stessa immagine; avanti e indietro devono essere identici.
3. **Grani e frane.**
   - Cosa: corpi rigidi deterministici, con Box2D v3 o Box3D o Jolt via WebAssembly, da valutare. Si applicano ai grani del suolo.
   - Prova: l'angolo di riposo della sabbia deve uscire dall'attrito misurato e tornare con i valori sperimentali pubblicati.
4. **Materia continua su GPU.**
   - Cosa: MPM con trasferimento particelle→griglia in **interi** (atomiche intere), per essere deterministici anche su WebGPU. Si applica a fango, neve, lava e magma.
   - Prova: le stesse misure del punto 3, più l'identità bit per bit fra due schede video diverse.
5. **Raccordo tra le scale con HMM.** Il bagno molecolare fornisce i coefficienti (viscosità, diffusione) alla scala dei pori, invece di prenderli da tabelle.

## 5. Decisioni che spettano a te

1. **Il tempo diventa una coordinata del mondo?** Questo cambia la regola 4 da «vista = f(indirizzo, zoom)» a «vista = f(indirizzo, zoom, t)».
2. **Motori esterni.** Ammetti motori esterni con licenza aperta (Box2D v3, Box3D, Jolt in WebAssembly), o tutto va scritto nel progetto?
3. **Parametri dai dati.** Si possono ricavare parametri dai dati osservati, con fonte, usando simulatori differenziabili? O solo dalle leggi?
4. **La vita.** Lenia e Particle Life sono regole inventate, non leggi fisiche. La strada coerente è chimica → reti autocatalitiche → protocellule. Confermi?

## 6. Secondo giro per NotebookLM

Le domande da mandare, una per messaggio:
1. Come si rende deterministico l'MPM, o lo SPH, su GPU? Atomiche intere, virgola fissa nel passaggio particelle→griglia: esistono articoli o codice? E come stanno precisione e atomiche in WebGPU oggi?
2. Dinamica molecolare nel navigatore. Esistono implementazioni JS, WASM o WebGPU? Quante molecole d'acqua (mW, TIP3P) si possono simulare a 60 Hz? Quali integratori reversibili a virgola fissa sono usati in dinamica molecolare (Levesque e Verlet 1993; Anton di D.E. Shaw)?
3. Come si sceglie, da una legge fisica, la durata di una finestra di simulazione dopo la quale un sistema torna all'equilibrio? Tempi di correlazione, tempi di rilassamento: le fonti per acqua, gas e granulari.
4. Come si genera uno stato iniziale di equilibrio deterministico e conservativo (le medie imposte dal livello sopra) per particelle, grani e fluidi? Campionamento, rilassamento, campi casuali condizionati.
5. Frattura e granulari con parametri misurabili: DEM contro MPM contro peridinamica. Angolo di riposo, tenacità. Quali dati sperimentali servono per validare?
6. Dalla chimica alla vita, solo con leggi pubblicate: reti autocatalitiche (Kauffman, Hordijk-Steel RAF), cicli umido-secco, protocellule (Szostak). Cosa si può simulare e quali risultati quantitativi esistono per confrontarsi?
