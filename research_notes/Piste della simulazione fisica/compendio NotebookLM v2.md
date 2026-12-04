# Compendio Tecnico di Architettura dei Game Engine: Simulazione Fisica e Generazione Procedurale Planetary-Scale

## 1. Orientamento Architetturale nei Motori Grafico-Fisici

L'ingegneria moderna dei game engine si fonda sul costante bilanciamento tra verosimiglianza fisica, determinismo computazionale e vincoli di framerate in tempo reale (comunemente $60\text{ Hz}$, ovvero un budget temporale totale di $16.67\text{ ms}$ per fotogramma). La simulazione del mondo virtuale richiede di risolvere equazioni differenziali ordinarie e alle derivate parziali sotto vincoli cinematici e dinamici, mantenendo al contempo un'impronta di memoria prevedibile e scalabile.

I motori di gioco si dividono tradizionalmente in due filosofie architetturali distinte:
1. **Motori commercial-generalisti** (come Unreal Engine o Unity): progettati per la versatilità e l'assemblaggio di asset artistici pre-calcolati o cotti su disco, ma spesso limitati da astrazioni rigide quando si affrontano isosuperfici volumetriche, coordinate sferiche non cartesiane o mondi procedurali continui.
2. **Motori proprietari C++ ad hoc**: sviluppati per domini specifici dove l'architettura dei dati guida l'intero ciclo di esecuzione, come nel caso di *No Man's Sky* (Hello Games), dove l'intero universo di $18.4 \times 10^{18}$ pianeti viene generato in tempo reale da un'impronta di codice e parametri di soli $\sim 300\text{ MB}$, escludendo audio e UI.

Il successo di un'architettura di simulazione dipende dalla rigorosa separazione delle responsabilità: la logica della fisica aggiorna lo stato numerico del mondo a intervalli deterministici, mentre il sottosistema di rendering interpola gli stati matematici per garantire la fluidità visiva.

---

## 2. Discretizzazione del Tempo, Integratori e Determinismo

### 2.1 Limiti degli Integratori Espliciti e Spazio delle Fasi

La simulazione del moto di un punto materiale o di un corpo rigido deriva dal secondo principio della dinamica di Newton:

$$\mathbf{F} = m \mathbf{a} = m \frac{d\mathbf{v}}{dt} = m \frac{d^2\mathbf{x}}{dt^2}$$

I sistemi informatici non possono risolvere la continuità temporale analiticamente e devono ricorrere all'integrazione numerica a passi discreti $\Delta t$. L'approccio più ingenuo è l'**Integrazione di Eulero Esplicito (Eulero Cartesiano)**:

$$\mathbf{v}_{t+\Delta t} = \mathbf{v}_t + \mathbf{a}_t \Delta t$$
$$\mathbf{x}_{t+\Delta t} = \mathbf{x}_t + \mathbf{v}_t \Delta t$$

Questo schema valuta le forze e le accelerazioni esclusivamente all'inizio dell'intervallo $t$. Per sistemi oscillatori, molecolari o per orbite gravitazionali, l'errore di troncamento locale è $O(\Delta t^2)$ e l'errore globale è $O(\Delta t)$. Poiché l'integratore esplicito non conserva la misura simplettica nello spazio delle fasi, introduce **energia artificiale ad ogni passo**: nei sistemi orbitali le orbite spiraleggiano verso l'esterno; nei sistemi elastici o a molla l'ampiezza dell'oscillazione cresce fino all'esplosione numerica.

### 2.2 Tassonomia e Comparazione degli Integratori Numerici

La scelta dell'integratore numerico dipende dal regime fisico target (orbite astronomiche, dinamica molecolare o corpi rigidi a contatto).

| Integratore Numerico | Formulazione Matematica | Proprietà Simplettiche / Conservazione | Caso d'Uso Ottimale |
| :--- | :--- | :--- | :--- |
| **Eulero Simplettico (Semi-Implicito)** | $\mathbf{v}_{t+\Delta t} = \mathbf{v}_t + \mathbf{a}_t \Delta t$<br>$\mathbf{x}_{t+\Delta t} = \mathbf{x}_t + \mathbf{v}_{t+\Delta t} \Delta t$ | Simplettico di $1^\circ$ ordine. Conserva l'energia su lunghi tempi di integrazione. | Corpi rigidi standard, giochi 2D/3D in tempo reale, sistemi PBD. |
| **Verlet / Leapfrog** | $\mathbf{x}_{t+\Delta t} = 2\mathbf{x}_t - \mathbf{x}_{t-\Delta t} + \mathbf{a}_t \Delta t^2$<br>$\mathbf{v}_t = \frac{\mathbf{x}_{t+\Delta t} - \mathbf{x}_{t-\Delta t}}{2\Delta t}$ | Simplettico di $2^\circ$ ordine, reversibile nel tempo. Errore di posizione $O(\Delta t^4)$. | Dinamica molecolare, teli/tessuti basati su particelle, orbite stabili. |
| **Runge-Kutta di $4^\circ$ ordine (RK4)** | Quattro valutazioni intermedie della funzione derivata ad ogni passo $\Delta t$. | Non simplettico di $4^\circ$ ordine. Alta accuratezza locale, ma dissipa/accumula energia nel lungo periodo. | Astrodinamica ad alta precisione senza contatti frequenti, traiettorie balistiche isolate. |
| **Yoshida / Wisdom-Holman** | Integratori integrati di ordine elevato ($4^\circ, 6^\circ, 8^\circ$) con coefficienti ponderati. | Simplettico di ordine superiore. Conservazione rigorosa dell'hamiltoniana. | Simulazione di gravità a $N$-corpi e meccanica celeste a lungo termine. |
| **Backward Differentiation Formula (BDF2)** | $\mathbf{x}_{t+\Delta t} = \frac{4}{3}\mathbf{x}_t - \frac{1}{3}\mathbf{x}_{t-\Delta t} + \frac{2}{3}\Delta t \mathbf{v}_{t+\Delta t}$ | Implicito di $2^\circ$ ordine, incondizionatamente stabile. | Solutori di vincoli rigidi e deformabili (XPBD). |

### 2.3 Il Pattern dell'Accumulatore Temporale e Interpolazione

Nei videogiochi, la frequenza di rendering ($Hz$) fluttua a seconda del carico della GPU, mentre le equazioni della fisica richiedono un passo temporale fisso $\Delta t_{\text{physics}}$ per mantenere la stabilità e la riproducibilità. L'architettura standard de facto, formalizzata da Glenn Fiedler ([*Fix Your Timestep!*](https://gafferongames.com/post/fix_your_timestep/)), impiega un **accumulatore di tempo**:

1. Il tempo reale trascorso dall'ultimo fotogramma $\Delta t_{\text{frame}}$ viene aggiunto all'accumulatore: $\text{accumulator} \gets \text{accumulator} + \min(\Delta t_{\text{frame}}, \Delta t_{\text{max}})$.
2. Finchè $\text{accumulator} \ge \Delta t_{\text{physics}}$, si esegue un passo discreto di simulazione e si sottrae il valore: $\text{accumulator} \gets \text{accumulator} - \Delta t_{\text{physics}}$.
3. Lo stato visivo renderizzato a schermo viene calcolato interpolando tra la posizione precedente $\mathbf{x}_{\text{prev}}$ e la posizione attuale $\mathbf{x}_{\text{curr}}$ mediante il fattore residuo $\alpha$:

$$\alpha = \frac{\text{accumulator}}{\Delta t_{\text{physics}}}$$
$$\mathbf{x}_{\text{render}} = (1 - \alpha) \mathbf{x}_{\text{prev}} + \alpha \mathbf{x}_{\text{curr}}$$

Questo approccio elimina lo stuttering visivo disaccoppiando completamente il ciclo di simulazione dalla frequenza di refresh del monitor.

### 2.4 Determinismo Bit-per-Bit e Reversibilità Temporale

Per consentire l'architettura multiplayer *lockstep* (in cui solo gli input dei giocatori vengono trasmessi in rete) o per garantire la riproducibilità assoluta nei test QA, i motori fisici moderni (come **Box2D v3** e **Box3D** di Erin Catto, consultabili su [*Announcing Box3D*](https://box2d.org/posts/2026/06/announcing-box3d/), e **Jolt Physics** di Jorrit Rouwe su [*Jolt Physics Documentation Archive*](https://jrouwe.github.io/JoltPhysicsDocs/)) implementano strategie rigorose contro il non-determinismo della virgola mobile IEEE 754:
* **Matematica a virgola fissa o floating-point ristretto**: Eliminazione delle istruzioni FMA (*Fused Multiply-Add*) che variano la precisione a seconda del supporto hardware (AVX-512 vs. NEON).
* **Librerie trascendenti deterministiche**: Sostituzione delle funzioni trigonometriche di sistema (`sin`, `cos`, `sqrt`) con approssimazioni polinomiali proprietarie identiche su x86 e ARM.
* **Ordinamento rigido delle operazioni di riduzione**: Nel calcolo multi-threaded, la somma parallela di forze o impulsi viene eseguita su alberi di riduzione ad ordine fisso anziché atomiche non deterministiche.

Inoltre, applicando integratori reversibili con aritmetica intera (come mostrato da Levesque e Verlet, 1993), è possibile invertire il segno di $\Delta t$ ed eseguire la simulazione all'indietro ricavando lo stato esatto del passato senza perdita di informazioni.

---

## 3. Collisioni, Vincoli e Solutori per Corpi Rigidi e Deformabili

### 3.1 Tunneling, Continuous Collision Detection (CCD) e Contatti Speculativi

Quando un oggetto si muove ad alta velocità, la distanza percorsa in un singolo time step $\Delta t$ può superare lo spessore dell'ostacolo. L'integratore calcola la posizione dell'oggetto al tempo $t$ prima della parete e al tempo $t+\Delta t$ oltre la parete, mancando la collisione (**tunneling**) o incastrando la geometria (**clipping**).

Per risolvere questo problema si adottano tre metodologie:
1. **Continuous Collision Detection (CCD) sweep-based**: Calcola il *Time of Impact* (TOI) interpolando la geometria continua lungo il raggio di movimento e fermando l'integrazione all'istante di contatto esatto.
2. **Contatti Speculativi**: Generano vincoli di contatto preventivi quando la distanza tra due superfici in avvicinamento scende sotto una soglia di sicurezza, applicando impulsi frenanti prima dell'interpenetrazione.
3. **Substepping (Sottopassi Temporali)**: Suddivide il fotogramma principale in $n$ frazioni di tempo microscopiche $\Delta t_s = \Delta t / n$. Riduce la distanza percorsa ad ogni sotto-passo, eliminando il tunneling per via geometrica.

### 3.2 Impulsi Sequenziali e l'Architettura di Box2D/Box3D

I solutori tradizionali a matrici globali (come la Linear Complementarity Problem - LCP) richiedono l'inversione di matrici sparse di dimensioni $3N \times 3N$, con costi di calcolo $O(N^3)$ o $O(N^2)$ inaccettabili per il tempo reale. 

Erin Catto ha rivoluzionato il settore introducendo il metodo degli **Impulsi Sequenziali** (equivalente al solutore iterativo di **Gauss-Seidel Proiettato - PGS**). Il solutore modella ogni contatto o giunto come un vincolo scalare $C(\mathbf{x}) \ge 0$. La derivata temporale del vincolo stabilisce la relazione tra le velocità:

$$\dot{C} = \mathbf{J} \mathbf{v} = 0$$

dove $\mathbf{J} = \nabla_{\mathbf{x}} C$ è la matrice Jacobiana del vincolo. L'impulso correttivo $\mathbf{P} = \mathbf{J}^T \lambda$ viene applicato iterativamente a ciascun contatto separatamente:

$$\Delta \lambda = -\frac{\mathbf{J} \mathbf{v} + \beta C}{\mathbf{J} \mathbf{M}^{-1} \mathbf{J}^T}$$

dove $\mathbf{M}$ è la matrice di massa e $\beta$ è il termine di stabilizzazione di Baumgarte.

* **Warm Starting**: Salva l'impulso accumulato $\lambda$ al termine del fotogramma corrente e lo applica come stima iniziale al fotogramma successivo. Riduce le iterazioni necessarie da centinaia a 4–8 cicli.
* **Soft Step**: Sostituisce la stabilizzazione rigida di Baumgarte introducendo elasticità $m$ e smorzamento $d$ parametrizzati come una molla-smorzatore implicita, rendendo stabili le pile di centinaia di oggetti.
* **Box3D (2026)**: Rilasciato da Erin Catto come estensione 3D deterministica e open-source (consultabile su [*Announcing Box3D :: Box2D*](https://box2d.org/posts/2026/06/announcing-box3d/)), introduce solutori SIMD avanzati, calcolo esatto della coppia giroscopica e alberi BVH dinamici ottimizzati per terreni voxel e kitbashing multilivello.

### 3.3 Position-Based Dynamics (PBD), XPBD e Vertex Block Descent (VBD)

Mentre i solutori classici calcolano forze e accelerazioni, il framework **Position-Based Dynamics (PBD)** (Müller et al., 2007; cfr. [*Position Based Dynamics PDF*](https://www.cs.toronto.edu/~jacobson/seminar/mueller-et-al-2007.pdf)) omette il livello delle forze e manipola direttamente le posizioni dei vertici.

Algoritmo base di PBD:
1. Calcolo delle posizioni predette: $\mathbf{p}_i = \mathbf{x}_i + \Delta t \mathbf{v}_i + \Delta t^2 \mathbf{M}^{-1} \mathbf{f}_{\text{ext}}$.
2. Correzione iterativa dei vincoli: Proiezione diretta delle posizioni $\mathbf{p}_i$ per soddisfare $C(\mathbf{p}) = 0$.
3. Aggiornamento finale delle velocità: $\mathbf{v}_i = (\mathbf{p}_i - \mathbf{x}_i) / \Delta t$.

#### Extended PBD (XPBD - Macklin et al., 2016)
PBD standard soffriva di una rigidità dipendente dal numero di iterazioni e dal passo temporale. XPBD (cfr. [*XPBD: Position-Based Simulation of Compliant Constrained Dynamics PDF*](https://mmacklin.com/EG2015PBD.pdf)) ha introdotto la **cedevolezza fisica (compliance $\alpha = 1/k$)** e i moltiplicatori di Lagrange $\lambda$, formulando la proiezione come una minimizzazione di energia potenziale:

$$\Delta \lambda = \frac{-C(\mathbf{p}) - \tilde{\alpha} \lambda}{\mathbf{J} \mathbf{M}^{-1} \mathbf{J}^T + \tilde{\alpha}}$$

dove $\tilde{\alpha} = \frac{\alpha}{\Delta t^2}$. La rigidità del materiale diventa così una proprietà fisica reale del materiale espresso in Pascal ($\text{Pa}^{-1}$), del tutto indipendente dalla frequenza di aggiornamento.

#### La rivoluzione "Small Steps" (Macklin et al., 2019)
Nel paper [*Small Steps in Physics Simulation*](https://mmacklin.com/smallsteps.pdf), NVIDIA e i suoi ricercatori hanno dimostrato che eseguire $n$ **sotto-passi temporali con $1$ sola iterazione XPBD** garantisce un'accuratezza e una stabilità drasticamente superiori rispetto a $1$ passo grande con $n$ iterazioni. Poiché l'errore di posizione dovuto alle forze esterne scala quadraticamente con la dimensione del time step ($\propto \Delta t^2$), dimezzare $\Delta t$ riduce l'errore di un fattore $4$. La tecnica abbatte il finto smorzamento numerico e consente di simulare tessuti e cavi inestensibili con costi computazionali ridotti.

#### Vertex Block Descent (VBD - Chen et al., 2024)
L'algoritmo **Vertex Block Descent** (pubblicato in [*Vertex Block Descent Paper*](https://arxiv.org/abs/2403.06321)) formula l'integrazione di Eulero Implicito come un problema di ottimizzazione variazionale non vincolata. Applicando iterazioni di Gauss-Seidel a livello di singoli blocchi di vertici, VBD garantisce una convergenza incondizionata su GPU senza divergenze, superando i limiti di stabilità dei solutori tradizionali per corpi elastici ad alta risoluzione.

### 3.4 Analisi dei Casi Studio dell'Industria

* **Jurassic Park Trespasser (1998)**: Sviluppato da Seamus Blackley, tentò di eliminare le animazioni pre-calcolate guidando arti, braccia e dinosauri tramite fisica e giunti rigidi. Il progetto fallì a causa dell'assenza di solutori di vincoli stabili e per la limitazione dell'hardware dell'epoca (CPU 300 MHz, 32 MB RAM), che non riusciva a gestire le equazioni differenziali in tempo reale.
* **Half-Life 2 (2004) e Havok**: Ha consacrato l'uso delle dinamiche dei corpi rigidi e dei ragdoll dinamici (scheletri articolati sotto vincoli di rotazione angolare) integrando la Gravity Gun nella struttura stessa del gameplay.
* **Red Faction: Guerrilla (2009) e Geo-Mod 2.0**: Ha introdotto la distruzione strutturale calcolando i carichi di compressione e tensione su grafi ad elementi finiti. Se una colonna portante cede, i carichi vengono ridistribuiti sugli elementi adiacenti; se lo sforzo supera il limite del materiale, l'intero edificio crolla.
* **Zelda: Tears of the Kingdom (2023)**: Come documentato da Dohta e Takayama, trasforma ogni oggetto assemblato dal giocatore in un corpo rigido dinamico reale. Il motore evita comportamenti pre-programmati calcolando la resistenza delle masse, congelando (*sleep*) i corpi a riposo e applicando tolleranze sui solutori per rientrare nel budget di $33.3\text{ ms}$.

---

## 4. Metodi al Continuo, Fluidi e Parallelismo GPU

### 4.1 Material Point Method (MPM)

Il **Material Point Method (MPM)** è una tecnica ibrida Euleriana/Lagrangiana progettata per simulare materiali con comportamenti transitori tra solido, elastoplastico e fluido (neve, fango, sabbia, schiuma).

Il ciclo di esecuzione MPM si articola in quattro fasi:
1. **P2G (Particles to Grid)**: Le masse e le quantità di moto delle particelle Lagrangiane vengono trasferite sui nodi di una griglia Cartesiana Euleriana di supporto tramite funzioni di forma (B-spline):

$$m_i^g = \sum_p m_p w_{ip}, \quad \mathbf{v}_i^g = \frac{\sum_p m_p \mathbf{v}_p w_{ip}}{m_i^g}$$

2. **Aggiornamento Nodi Griglia**: Sulla griglia si calcolano i gradienti di tensione e le forze interne basate sul gradiente di deformazione $\mathbf{F} = \mathbf{F}_e \mathbf{F}_p$, risolvendo la conservazione della quantità di moto ed eliminando le auto-collisioni.
3. **G2P (Grid to Particles)**: Le velocità aggiornate sulla griglia vengono ritrasferite sulle particelle con schemi **APIC** (*Affine Particle-In-Cell*) che conservano il momento angolare numerico.
4. **Advezione Particelle**: Le particelle vengono traslate nello spazio continuo con la nuova velocità aggiornata.

Questa tecnica è stata resa celebre da Disney Animation per la simulazione della neve elastoplastica (pubblicata in [*A Material Point Method For Snow Simulation*](https://disneyanimation.com/publications/a-material-point-method-for-snow-simulation/)) e costituisce la base per i solutori di materia complessa nei motori moderni.

### 4.2 Simulazione dei Fluidi

I fluidi in tempo reale vengono modellati secondo due approcci formulativi principali:
* **Position-Based Fluids (PBF / SPH)**: Metodo particellare Lagrangiano basato su Smoothed Particle Hydrodynamics. L'incomprimibilità del fluido viene imposta tramite vincoli di densità $C_i(\mathbf{x}) = \frac{\rho_i}{\rho_0} - 1 = 0$, dove la densità locale $\rho_i$ è valutata tramite kernel interpolanti.
* **FLIP / APIC (Grid-Particle Hybrids)**: Combinano particelle prive di massa per l'advezione con una griglia stazionaria per la risoluzione dell'equazione di Poisson della pressione $\nabla^2 p = \frac{\rho}{\Delta t} \nabla \cdot \mathbf{v}^*$, garantendo fluidi privi di divergenza ($\nabla \cdot \mathbf{v} = 0$).

### 4.3 Decomposizione di Dominio su GPU e Strutture Spaziali

Per simulare centinaia di migliaia di nodi di tessuto o fluido su Compute Shader GPU, si utilizza la **Decomposizione di Dominio** (sviluppata da Hermann Amandus Schwarz nel 1870). La griglia globale viene suddivisa in blocchi locali assegnati a singoli Thread Block della GPU. Ogni blocco risolve la fisica interna sfruttando la memoria condivisa ad altissima velocità (*L1/LDS*), sincronizzando i vincoli solo lungo i confini di intersezione (*seams*).

La ricerca dei vicini tra milioni di particelle a costo $O(1)$ viene effettuata tramite **Griglie Hash Spaziali** o **Octree Gerarchici**, consentendo di concentrare la densità di calcolo e il dettaglio visivo solo all'interno del cono di visione dell'osservatore.

---

## 5. Architettura dell'Engine e Generazione Procedurale Planetary-Scale (*No Man's Sky*)

### 5.1 Determinismo Pseudocasuale e Seed a 64-bit

L'engine proprietario di *No Man's Sky* genera un universo intero privo di memorizzazione su disco mediante una cascata deterministica di **Generatori di Numeri Pseudocasuali (PRNG)**. L'intero cosmo scaturisce da un singolo numero intero a 64-bit (il seed radice):

1. **Seed Radice (64-bit)** $\to$ Posizione della stella nello spazio galattico.
2. **Posizione Stella** $\to$ Classe spettrale, numero di pianeti, presenza di anelli.
3. **Seed Pianeta** $\to$ Generazione del rilievo, bioma, composizione atmosferica, tavola periodica procedurale.
4. **Coordinate Locali $(x,y,z)$** $\to$ Struttura dei voxel, posizionamento della flora, fauna e strutture.

Poiché le funzioni di rumore non mantengono uno stato globale in memoria, l'universo viene calcolato *on-demand* al passaggio della camera ed eliminato dai buffer GPU non appena esce dal raggio visivo.

### 5.2 Sovrapposizione del Limite di Precisione: Floating Origin

Sulle scale planetarie e interstellari, le coordinate spaziali superano rapidamente i limiti di precisione dei float IEEE 754 a 32-bit ($23\text{ bit}$ di mantissa, pari a $6\text{--}7$ cifre decimali significative). A distanze superiori a $100.000\text{ km}$, l'errore di quantizzazione causa il fenomeno del *jittering* (tremolio dei vertici) e il collasso del rilevamento delle collisioni.

Per risolvere questo vincolo, l'engine impiega la tecnica dell'**Origine Mobile (Floating Origin)**:
* La camera del giocatore è posizionata in modo permanente all'origine locale $(0,0,0)$ del sistema di coordinate di rendering.
* Quando il giocatore si sposta, è l'intero universo ad essere traslato in direzione opposta.
* Su scala astronomica (tra pianeti diversi), l'engine gestisce alberi di coordinate gerarchiche a 64-bit (Double Precision) o coordinate intere a blocchi, convertendole in float32 locali solo all'interno della matrice di vista della GPU (*Camera-Relative Rendering*).

### 5.3 Geometria del Terreno: Proiezione da Cubo a Sfera e Octree Voxel

Il terreno dei pianeti in *No Man's Sky* non è rappresentato da una semplice heightmap 2D (che impedirebbe la presenza di caverne o archi di roccia), ma da un campo di densità scalare Voxel 3D.

Per evitare le singolarità e le distorsioni polari tipiche delle sfere UV tradizionali, l'engine adotta la **Proiezione da Cubo a Sfera (Normalized Cube-to-Sphere Mapping)** (cfr. [*Building A Galaxy: Procedural Generation in No Man's Sky*](https://procedural-generation.isaackarth.com/2016/06/22/building-a-galaxy-procedural-generation-in-no.html)):
1. Una griglia tridimensionale viene costruita sulle 6 facce di un cubo d'origine.
2. Ogni punto $\mathbf{x}_{\text{cube}}$ del cubo viene proiettato sulla superficie sferica mediante la trasformazione:

$$\mathbf{x}_{\text{sphere}} = \mathbf{x}_{\text{cube}} \sqrt{1 - \frac{y^2}{2} - \frac{z^2}{2} + \frac{y^2 z^2}{3}}$$

3. Ciascuna faccia del cubo è organizzata tramite una struttura ad albero **Octree** che suddivide lo spazio in regioni volumetriche (chunk di $32 \times 32 \times 32\text{ metri}$).
4. I chunk adottano $6$ livelli di dettaglio (LOD): a grande distanza, la densità dei voxel viene dimezzata e interpolata, consentendo di renderizzare l'orizzonte planetario continuo con un consumo di memoria ridotto.

```
                  +-----------------------+
                  |    Seed Radice (64b)  |
                  +-----------+-----------+
                              |
                              v
                  +-----------------------+
                  |  Proiezione Cubo-Sfera|
                  +-----------+-----------+
                              |
                              v
                  +-----------------------+
                  | Octree 3D Voxel Grid  |
                  +-----------+-----------+
                              |
                              v
                  +-----------------------+
                  | Dual Contouring / LOD |
                  +-----------+-----------+
                              |
                              v
                  +-----------------------+
                  | Mesh Poligonale Smooth|
                  +-----------------------+
```

### 5.4 Estrazione di Isosuperfici: Dual Contouring e Transvoxel

Per convertire il campo di densità Voxel 3D in una mesh poligonale renderizzabile, l'uso di Marching Cubes genererebbe spigoli smussati e sfaccettati inadatti a rappresentare pareti verticali o scanalature. L'engine adotta varianti di **Dual Contouring** e **Transvoxel**:
* **Dual Contouring**: Minimizza la *Quadratic Error Function* (QEF) all'interno di ciascuna cella voxel per calcolare la posizione esatta dei vertici lungo i gradienti di densità, preservando spigoli vivi e caratteristiche geometriche brusche.
* **Transvoxel**: Risolve la discontinuità geometrica (fessure o *cracks*) che si verifica sul confine tra due chunk caratterizzati da livelli di LOD differenti, generando una transizione poligonale senza spazi vuoti.

### 5.5 Evoluzione dei Modelli di Rumore per la Generazione del Paesaggio

L'evoluzione delle tecniche di sintesi del terreno descritta da Sean Murray nel talk GDC ([*Building Worlds Using Math(s)*](https://www.gdcvault.com/play/1024514/Building-Worlds-Using)) evidenzia i limiti storici dei singoli algoritmi:

1. **Rumore Perlin a Bassa Densità con Filtro Trilineare (Stile *Minecraft*)**: Adatto per mondi a blocchi discreti. Quando viene poligonizzato con superfici continue smooth, produce un spiacevole **"effetto lenzuolo drappeggiato su piramidi"**, privo di scarpate o gole naturali.
2. **Rumore Perlin / fBm ad Alta Densità**: Produce paesaggi uniformi e isotropi, dove i gradienti delle pendenze sono costanti e le forme montuosa risultano ripetitive e prive di carattere.
3. **Dati DEM (Digital Elevation Maps) del Mondo Reale**: Presentano la distribuzione statistica reale delle pendenze (distribuzione esponenziale), ma applicati al gameplay si rivelano monotoni, piatti e privi di eventi esplorativi interessanti.

### 5.6 L'Architettura "Uber Noise" e Derivate Analitiche

Per superare i limiti precedenti, Hello Games ha sviluppato **Uber Noise**, un generatore di rumore modulare unificato che combina trasformazioni non lineari e maschere dinamiche.

Controlli di Uber Noise:
* **Billow Noise**: $f_{\text{billow}}(\mathbf{x}) = |f(\mathbf{x})|$, crea forme collinari arrotondate.
* **Ridged Noise**: $f_{\text{ridged}}(\mathbf{x}) = 1 - |f(\mathbf{x})|$, genera creste affilate e cime montuose.
* **Domain Warping (Distorsione di Dominio)**: Applica la funzione di rumore alle coordinate di input di un'altra funzione di rumore:

$$\mathbf{p}' = \mathbf{p} + \gamma \cdot \text{noise}(\mathbf{p})$$
$$f_{\text{warped}}(\mathbf{p}) = \text{noise}(\mathbf{p}')$$

Questa tecnica genera coste frastagliate, bacini idrografici e valli fluviali senza l'uso di mappe pre-calcolate.

#### Il Problema dei Vicini e le Derivate Analitiche
Durante la generazione di un singolo voxel $(x,y,z)$, interrogare i voxel adiacenti per valutare l'erosione o la pendenza genererebbe una cascata di dipendenze ricorsive ad alto costo computazionale.

Per evitare accessi ai vicini, Uber Noise calcola le **derivate analitiche locali** $\nabla f(\mathbf{p}) = \left(\frac{\partial f}{\partial x}, \frac{\partial f}{\partial y}, \frac{\partial f}{\partial z}\right)$ direttamente all'interno dell'equazione del rumore (come documentato da Íñigo Quílez). La norma del gradiente $\|\nabla f(\mathbf{p})\|$ fornisce istantaneamente la pendenza locale del terreno, consentendo di:
* Aumentare la rugosità solo sui pendii scoscesi (simulando l'erosione).
* Mappare automaticamente la texture della roccia sulle pareti verticali e la texture dell'erba sulle aree pianeggianti.

```
                                  +-------------------+
                                  | Coordinate (x,y,z)|
                                  +---------+---------+
                                            |
                                            v
                                  +-------------------+
                                  |   Domain Warping  |
                                  | p' = p + noise(p) |
                                  +---------+---------+
                                            |
                                            v
                                  +-------------------+
                                  | Uber Noise Core   |
                                  | (Billow + Ridged) |
                                  +----+---------+----+
                                       |         |
                  +--------------------+         +--------------------+
                  |                                                   |
                  v                                                   v
      +------------------------+                          +------------------------+
      | Campo Scalare Densità  |                          |   Derivate Analitiche  |
      |       f(p')            |                          |       grad f(p')       |
      +-----------+------------+                          +-----------+------------+
                  |                                                   |
                  +--------------------+------------------------------+
                                       |
                                       v
                          +--------------------------+
                          | Pendenza e Finta Erosione|
                          |  senza Accesso ai Vicini |
                          +--------------------------+
```

### 5.7 Generazione Procedurale della Fauna, Kinematics (IK) e Stile Sci-Fi '70

* **Grafi di Descrittori Modulari**: Flora e fauna sono costruite da un sistema ad archetipi (dissecato nell'articolo [*What the code of No Man's Sky says about procedural generation*](https://www.gamedeveloper.com/programming/what-the-code-of-i-no-man-s-sky-i-says-about-procedural-generation)). Gli artisti modellano blocchi anatomici modulari (teste, uditi, zampe, ali); il sistema assembla le parti in base a grammatiche probabilistiche legate al seed locale.
* **Superformula di Johan Gielis**: Equazione polare usata per generare forme geometriche ed organiche complesse variando pochi parametri (cfr. [*The algorithms of No Man's Sky - Rambus*](https://www.rambus.com/blogs/the-algorithms-of-no-mans-sky-2/)):

$$r(\varphi) = \left( \left| \frac{1}{a} \cos\left( \frac{m}{4} \varphi \right) \right|^{n_2} + \left| \frac{1}{b} \sin\left( \frac{m}{4} \varphi \right) \right|^{n_3} \right)^{-\frac{1}{n_1}}$$

* **Cinematica Inversa (IK) e Gait Generation**: Gli animali non utilizzano animazioni rigide. La velocità e la falcata sono determinate dalla massa e dalla lunghezza delle zampe generate, mentre un solutore IK adatta gli arti alla pendenza del terreno in tempo reale.
* **Procedural Periodic Table e Triplanar Texturing**: I minerali e le atmosfere sono mappati su palette cromatiche procedurali che riproducono lo stile illustrato delle copertine sci-fi classiche degli anni '70 (Chris Foss, John Harris). Il texturing del terreno adotta la proiezioni triplanare senza coordinate UV statiche.

### 5.8 Pipeline di Streaming, Job System e l'Evoluzione verso *Light No Fire*

L'architettura di runtime (progettata da Innes McKendrick, presentata in [*Continuous World Generation in No Man's Sky*](https://www.youtube.com/watch?v=sCRzxEEcO2Y)) gestisce lo streaming dei terreni mediante un **Job System asincrono multi-thread**:
1. **Generazione Voxel**: Eseguita in background su thread secondari o compute shader GPU.
2. **Poligonizzazione & Sferificazione**: Trasformazione della densità in vertici proiettati.
3. **Generazione Mesh di Fisica e NavMesh**: Costruzione delle collisioni rigide per i contatti.
4. **Instanziazione di Flora e Punti di Interesse**: Posizionamento guidato da griglie offset e mappe di rumore.

Per convalidare la qualità dei miliardi di pianeti generati senza intervento umano, Hello Games ha impiegato **Probe Bots (QA Automatico)**: bot automatizzati che volano in background scattando screenshot per rilevare buchi nella geometria o errori di bilanciamento.

#### Evoluzione verso *Light No Fire*
L'evoluzione dal motore originale basato su OpenGL al refactoring **Vulkan** ha introdotto nuvole volumetriche ray-marched, fluidi fisici con onde dinamiche e simulazioni atmosferiche avanzate. Queste tecnologie sono confluite nel nuovo progetto [**Light No Fire**](https://en.wikipedia.org/wiki/Light_No_Fire), che applica la generazione procedurale dell'engine a un **singolo pianeta fantasy continuo in scala 1:1 (dimensione reale della Terra)**.

---

## 6. Simulatori Differenziabili, IA e Modelli Multiscala Emergenti

### 6.1 Simulatori Apprendibili con Reti su Grafo (GNS)

I **Graph Network-based Simulators (GNS)** (DeepMind, Sanchez-Gonzalez et al., 2020; cfr. [*Learning to Simulate Complex Physics with Graph Networks*](https://arxiv.org/abs/2002.09405)) sostituiscono i solutori numerici classici rappresentando lo stato fisico come un grafo dinamico $G = (V, E)$. Le particelle costituiscono i nodi $V$ e i contatti locali costituiscono gli archi $E$. 

L'architettura apprende le interazioni tramite *Message Passing*:
1. **Encoder**: Mappa le posizioni e le velocità delle particelle in uno spazio latente sui nodi e sugli archi.
2. **Processor**: Esegue $M$ passaggi di propagazione dei messaggi lungo i grafi per modellare le forze interne e le pressioni.
3. **Decoder**: Estrae l'accelerazione futura $\mathbf{a}_i$, consentendo di simulare fluidi, sabbia e corpi elastici con altissima stabilità temporale.

### 6.2 Programmazione Differenziabile per la Fisica (DiffTaichi / ChainQueen)

I simulatori differenziabili (come **DiffTaichi**, disponibile nel repository [*GitHub - taichi-dev/difftaichi*](https://github.com/taichi-dev/difftaichi), e **ChainQueen**, sviluppati da Yuanming Hu consultabile su [*Publications | Yuanming Hu*](https://yuanming.taichi.graphics/publication/)) calcolano i gradienti esatti $\frac{\partial \mathbf{x}_{t+1}}{\partial \mathbf{x}_t}$ dell'intera catena di integrazione fisica tramite differenziazione automatica inversa (*Reverse-Mode Autodiff*).

Questo consente di:
* Ottimizzare la forma e la traiettoria di controllori per robotica morbida (*soft robotics*) tramite discesa di gradiente anziché reinforcement learning.
* Riconoscere i parametri fisici reali di un materiale (modulo di Young, viscosità) direttamente da riprese video o dati empirici.

### 6.3 Simulazione Multiscala Eterogenea (HMM) ed "Equation-Free"

Nelle simulazioni a scala universale o molecolare, è impossibile simulare ogni singolo atomo a $60\text{ Hz}$. I metodi **Heterogeneous Multiscale Methods (HMM)** (Weinan E & Engquist, 2007; cfr. [*Heterogeneous multiscale methods: A review*](https://pure.psu.edu/en/publications/heterogeneous-multiscale-methods-a-review/)) e la computazione **Equation-Free** (Kevrekidis, 2003; cfr. [*Equation-Free Multiscale Computation*](https://arxiv.org/abs/physics/0209043)) collegano scale differenti:
* Un modello continuo macroscopico guida l'evoluzione globale del sistema.
* Nelle regioni critiche, vengono eseguite micro-simulazioni molecolari o stocastiche per brevissimi intervalli di tempo.
* I risultati microscopici vengono estratti tramite operatori di media per aggiornare i coefficienti del modello macroscopico, garantendo la conservazione esatta di massa, quantità di moto ed energia tra le scale.

### 6.4 Vita Artificiale ed Emergenza: Lenia

**Lenia** (Bert Chan, 2019; cfr. [*Lenia - Biology of Artificial Life*](https://arxiv.org/abs/1812.05433)) rappresenta l'estensione continua del Gioco della Vita di Conway. Lenia opera in uno spazio, tempo e stato continui $[0, 1]$, applicando funzioni di convoluzione spaziale $K$ e funzioni di crescita $g$:

$$A^{t+\Delta t} = \left[ A^t + \Delta t \cdot g(K * A^t) \right]_0^1$$

Da regole matematiche locali estremamente semplici emergono oltre 400 specie di "organismi" artificiali autonomi e autoregolanti dotati di simmetria bilaterale, locomozione e capacità di reazione all'ambiente, offrendo un modello matematico per l'emersione della complessità biologica.

---

## 7. Bibliografia Comprensiva e Guida alle Reference Scientifiche

Questa sezione raccoglie le pubblicazioni fondamentali, i talk GDC e la documentazione tecnica citata nel compendio, organizzati per ambito d'indagine con i relativi collegamenti ipertestuali diretti.

### A. Integrazione Temporale, Determinismo e Middleware Rigidi
1. **[Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/)** — Fiedler, G. (2004). *Gaffer On Games*.
   * Riferimento fondamentale per l'implementazione dell'accumulatore di tempo e l'interpolazione dello stato tra fisica e rendering.
2. **[Announcing Box3D :: Box2D](https://box2d.org/posts/2026/06/announcing-box3d/)** — Catto, E. (2005–2026). *Box2D.org*.
   * La documentazione teorica e pratica sugli Impulsi Sequenziali, Baumgarte, Soft Step e l'architettura del nuovo motore 3D deterministico Box3D.
3. **[Jolt Physics Documentation Archive](https://jrouwe.github.io/JoltPhysicsDocs/)** — Rouwe, J. (2024–2026).
   * Manuale dell'architettura multi-thread deterministica utilizzata in titoli AAA come *Horizon Forbidden West*.

### B. Position-Based Dynamics, XPBD e Solutori GPU
4. **[Position Based Dynamics (PDF)](https://www.cs.toronto.edu/~jacobson/seminar/mueller-et-al-2007.pdf)** — Müller, M., Heidelberger, B., Hennix, M., & Ratcliff, J. (2007). *Journal of Visual Communication and Image Representation*, 18(2), 109-118.
   * Articolo pionieristico sul metodo PBD per la simulazione condizionatamente stabile di corpi deformabili e tessuti.
5. **[XPBD: Position-Based Simulation of Compliant Constrained Dynamics (PDF)](https://mmacklin.com/EG2015PBD.pdf)** — Macklin, M., Müller, M., & Chentanez, N. (2016). *Proceedings of the 9th International Conference on Motion in Games*.
   * Formulazione di PBD esteso con cedevolezza (compliance) e moltiplicatori di Lagrange indipendenti dal time step.
6. **[Small Steps in Physics Simulation (PDF)](https://mmacklin.com/smallsteps.pdf)** — Macklin, M., Storey, K., Lu, M., Terdiman, P., Chentanez, N., Jeschke, S., & Müller, M. (2019). *ACM Transactions on Graphics (SIGGRAPH / SCA)*.
   * Dimostrazione matematica ed empirica della superiorità dei sottopassi temporali a singola iterazione per la riduzione dell'errore quadratico.
7. **[Vertex Block Descent (arXiv)](https://arxiv.org/abs/2403.06321)** — Chen, A. H., Liu, Z., Yang, Y., & Yuksel, C. (2024). *arXiv preprint arXiv:2403.06321*.
   * Solutore a discesa di blocchi di vertici per l'Eulero implicito variazionale su GPU.

### C. Metodi al Continuo, Snow & Fluid Dynamics
8. **[A Material Point Method For Snow Simulation](https://disneyanimation.com/publications/a-material-point-method-for-snow-simulation/)** — Stomakhin, A., Schroeder, C., Chai, L., Teran, J., & Selle, A. (2013). *ACM Transactions on Graphics (SIGGRAPH 2013)*, Walt Disney Animation Studios.
   * Articolo di riferimento sulla simulazione ibrida MPM per materiali elastoplastici, fratture e transizioni di fase.
9. **Bridson, R. (2015).** *Fluid Simulation for Computer Graphics.* CRC Press.
   * Testo di riferimento per i metodi Euleriani, SPH, FLIP e la risoluzione dell'equazione di Poisson.

### D. Generazione Procedurale e Architettura Engine (*No Man's Sky* / Hello Games / *Light No Fire*)
10. **[GDC Vault - Building Worlds Using Math(s)](https://www.gdcvault.com/play/1024514/Building-Worlds-Using)** — Murray, S. (2017). *GDC Vault*, Hello Games.
    * Presentazione ufficiale sulla matematica del rumore, la Superformula e l'architettura dei terreni di *No Man's Sky*.
11. **[Continuous World Generation in No Man's Sky (GDC Talk)](https://www.youtube.com/watch?v=sCRzxEEcO2Y)** — McKendrick, I. (GDC 2017).
    * Analisi dettagliata dell'architettura Octree su cubi proiettati a sfere, streaming multi-thread e Job System.
12. **[Building A Galaxy: Procedural Generation in No Man's Sky](https://procedural-generation.isaackarth.com/2016/06/22/building-a-galaxy-procedural-generation-in-no.html)** — McKendrick, I. (nucl.ai 2015 / Procedural Generation).
    * Approfondimento sui descrittori procedurali, texturing triplanare e composizione sferica.
13. **[What the code of No Man's Sky says about procedural generation](https://www.gamedeveloper.com/programming/what-the-code-of-i-no-man-s-sky-i-says-about-procedural-generation)** — Game Developer.
    * Studio dei descrittori grafici e della modularità degli archetipi di flora e fauna.
14. **[The algorithms of No Man's Sky](https://www.rambus.com/blogs/the-algorithms-of-no-mans-sky-2/)** — Rambus Blog.
    * Analisi della sequenza di algoritmi e della Superformula di Johan Gielis.
15. **[Light No Fire](https://en.wikipedia.org/wiki/Light_No_Fire)** — Wikipedia / Hello Games.
    * Evoluzione del motore di Hello Games verso il nuovo pianeta fantasy in scala 1:1.
16. **Quílez, Í. (IQ).** *Articles on Noise, Analytical Derivatives, and Domain Warping.* iquilezles.org.
    * Risorsa tecnica per il calcolo delle derivate analitiche del rumore e la distorsione di dominio.
17. **Gielis, J. (2003).** *A generic geometric transformation that unifies a wide range of natural and abstract shapes.* American Journal of Botany.

### E. Simulatori Differenziabili, IA e Vita Emergente
18. **[Learning to Simulate Complex Physics with Graph Networks (arXiv)](https://arxiv.org/abs/2002.09405)** — Sanchez-Gonzalez, A., Godwin, J., Pfaff, T., Ying, R., Leskovec, J., & Battaglia, P. (2020). *DeepMind / ICML 2020*.
    * Architettura GNS per l'apprendimento delle dinamiche fisiche complesse tramite message passing su grafi.
19. **[GitHub - taichi-dev/difftaichi](https://github.com/taichi-dev/difftaichi)** — Hu, Y., Anderson, L., Li, T.-M., Sun, Q., Carr, N., Ragan-Kelley, J., & Durand, F. (2020). *ICLR 2020*.
    * Framework open-source di programmazione differenziabile ad alte prestazioni per solutori fisici.
20. **[Publications | Yuanming Hu](https://yuanming.taichi.graphics/publication/)** — Hu, Y. (MIT / Harvard).
    * Portfolio completo di pubblicazioni su ChainQueen, DiffTaichi e grafica computazionale.
21. **[Heterogeneous multiscale methods: A review](https://pure.psu.edu/en/publications/heterogeneous-multiscale-methods-a-review/)** — E, W., Engquist, B., Li, X., Ren, W., & Vanden-Eijnden, E. (2007). *Communications in Computational Physics*.
    * Quadro teorico sui metodi multiscala eterogenei per il collegamento tra micro e macro fisica.
22. **[Equation-Free Multiscale Computation (arXiv)](https://arxiv.org/abs/physics/0209043)** — Kevrekidis, I. G. et al. (2003). *Communications in Mathematical Sciences*.
    * Metodologia per l'estrapolazione di dinamiche macrosistemiche da simulazioni microscopiche.
23. **[Lenia - Biology of Artificial Life (arXiv)](https://arxiv.org/abs/1812.05433)** — Chan, B. W.-C. (2019). *Complex Systems*.
    * Formulazione dell'automa cellulare continuo nello spazio-tempo per la generazione di specie biologiche artificiali.
