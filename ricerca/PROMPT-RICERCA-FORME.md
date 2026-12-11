# Ricerca: l'indirizzo delle forme e il cervello del moscerino

## Il contesto
Stiamo costruendo un sistema in cui ogni forma modellabile (una casa, una tazza, una faccia, un grattacielo) ha un "indirizzo": un breve programma di primitive e operazioni (blocco, colonna, palla, cono, tetto; unione, sottrazione, specchio; in un linguaggio CSG tipo Sculta-Pipe) che la genera. Il problema è trovare quell'indirizzo partendo da una parola o da un disegno.

Cosa c'è già (in JavaScript, deterministico, senza dipendenze; codice in `src/forme/`, descrizione in `FORME.md`):
- un decodificatore che ricostruisce l'indirizzo per descrizione minima (MDL: bit del programma + bit dell'errore);
- un "occhio" che dal disegno 2D immagina un solido 3D (asse mediale di Blum, unione di cubi, tornio). La categoria della parola nel lessico decide quale modo usare;
- un lettore procedurale che scompone un disegno in pezzi combinati, per MDL e ricerca a passi;
- un "moscerino": un modello del corpo a fungo della Drosophila. Gli odori sono i synset della parola in MultiWordNet, proiettati su 51 glomeruli; 2000 cellule di Kenyon ricevono 7 ingressi a caso ciascuna; l'inibizione APL lascia accese le migliori 5%; le sinapsi Kenyon→uscita imparano. Le uscite vengono lette come una lista di pezzi;
- l'apprendimento ha due vie: strategie evolutive stocastiche ("come uno scienziato del 1942") e la regola del delta, che scrive nelle sinapsi le letture del lettore (distillazione dal maestro procedurale);
- un "collasso": il cervello che guarda la cosa giusta tiene solo le perturbazioni (rami) che lo migliorano. Il pensiero si può ripetere esattamente;
- i dati: i disegni di Quick, Draw! (Google, CC BY 4.0), un lessico con categorie e un file di parti per parola (parti, strati, composizione).

Dove siamo: su 10 parole l'istinto del moscerino eguaglia il lettore (circa 669 contro 665 bit, IoU da 0,83 a 0,99). Su parole mai viste non generalizza.

Già verificato: CSGNet (Sharma et al., CVPR 2018), sia 2D sia 3D, non ha una licenza nei suoi repository, quindi non si può usare come maestro.

## I vincoli (non negoziabili)
- Niente AI esterne dentro il prodotto (Copibolo). Un modello esterno può fare al massimo da maestro offline, una volta sola, se la licenza lo permette; poi si butta, e restano solo le sinapsi.
- Tutto nasce da leggi con una fonte: niente numeri messi a mano senza una citazione o una derivazione.
- L'unica sorgente di casualità è un generatore con seme, riproducibile.
- Gira nel browser, in JavaScript puro, in pochi MB.
- Una licenza assente vale come "tutti i diritti riservati": quel lavoro non si usa.

## Le domande, divise per filone
Ogni filone deve portare le fonti primarie (articoli, codice, dataset con licenza), distinguere i fatti stabiliti dalle ipotesi, e dire cosa si può tradurre nei nostri vincoli e cosa no.

### 1. Neurobiologia del corpo a fungo
- Numeri reali: glomeruli, cellule di Kenyon, ingressi per cellula, sparsità, le classi γ/α'β'/αβ, MBON, DAN, APL. Citare il connettoma FlyWire e hemibrain.
- Quanto è davvero casuale il cablaggio PN→KC? Ci sono strutture che conviene copiare?
- Come impara: plasticità con la dopamina, compartimenti, tracce di eleggibilità, apprendimento a un colpo. Cosa corrisponde alla nostra regola del delta e cosa no?
- I modelli computazionali più fedeli (Dasgupta 2017 "fly hashing", Litwin-Kumar e altri): cosa cambierebbero nel nostro?
- Esiste qualcosa di simile in insetti che costruiscono forme (vespe, termiti, api con i favi)? Quale circuito c'è dietro?

### 2. Sintesi inversa di programmi da forme (inverse CSG/CAD)
- Lo stato dell'arte da CSGNet (2018) a oggi: UCSG-Net, CSG-Stump, CAPRI-Net, ShapeAssembly, ShapeCoder, DeepCAD, Text2CAD, SketchGraphs, Free2CAD, i modelli linguistici per CadQuery e OpenSCAD. Per ognuno: dimensione, ingressi (disegno, voxel, testo), linguaggio di uscita, licenza del codice e dei pesi, risultati.
- Ricerca simbolica senza reti neurali: e-graph, Szalinski, InverseCSG (Du et al. 2018), sintesi con SMT. Quanto sono veloci?
- Come si impara una libreria di astrazioni (DreamCoder, ShapeCoder, LILO): si può usare per far crescere il vocabolario dei pezzi da solo?
- Esiste un maestro con licenza libera usabile offline? Una tabella con la licenza verificata.

### 3. MDL, Kolmogorov e la misura dell'indirizzo
- Il nostro costo (codici γ di Elias più residuo combinatorio) è una scelta difendibile? Alternative: MDL a due parti o normalizzato, codifica aritmetica del residuo, prior sui programmi.
- Come pesare le rotazioni, le simmetrie e le ripetizioni (array, specchi) in modo coerente?
- Il legame con la "simplicity theory" della percezione (Chater, Feldman): gli esseri umani vedono davvero la descrizione più corta?

### 4. Percezione: dal disegno al 3D
- Profondità da un'immagine singola, prospettiva, viste isometriche, figure-sfondo, strati e occlusione: le leggi della Gestalt e dei geoni (Biederman, il riconoscimento per componenti).
- Come gli esseri umani gonfiano un contorno: Koenderink, Marr con i cilindri generalizzati, Teddy e Monster Mash nei sistemi interattivi. Quali regole sono scritte in forma di legge, quindi usabili da noi?
- L'immaginazione mentale (Kosslyn, Shepard e la rotazione mentale): esistono vincoli misurabili da copiare?
- Leggere un disegno composto (casa = corpo + tetto + porta): segmentazione in parti, grammatiche di forma (Stiny), grammatiche procedurali per edifici (CGA shape, Müller 2006).

### 5. Generalizzazione a parole nuove
- Perché un corpo a fungo con 10 parole non generalizza, e quanti esempi servono? Cosa dice la teoria (capacità, sparsità, interferenza)?
- Usare la struttura semantica (iperonimi, meronimi di WordNet) come odore: la parte di una cosa (il "tetto" di "casa") può guidare i pezzi?
- Curriculum, ripetizione nel sonno e consolidamento: qual è l'analogo biologico, e come lo implementeremmo?
- Composizionalità: "torre" + "campana" → "campanile"?

### 6. Il collasso e il pensiero come stato
- Formalizzare l'idea: tanti moscerini paralleli (rami) dentro un cervello; guardare la cosa giusta seleziona un ramo; i pesi cambiano a seconda del pensiero. Collegamenti utili: reti di Hopfield e attrattori, inferenza bayesiana e campionamento (l'ipotesi del cervello che campiona), selezione di popolazione (Edelman, il darwinismo neurale), la neuromodulazione che cambia i pesi effettivi (gating contestuale, ipereti).
- Cosa è metafora e cosa è meccanismo? Evitare la retorica quantistica, a meno che non porti una struttura matematica utile.
- L'osservatore che è anche l'osservato: esistono modelli in cui il generatore e il riconoscitore sono lo stesso circuito (analisi per sintesi, codifica predittiva, macchina di Helmholtz)?

### 7. Apprendimento senza gradienti (lo scienziato del 1942)
- Strategie evolutive, CMA-ES, la regola 1/5, la perturbazione dei pesi, il node perturbation, l'apprendimento hebbiano a tre fattori. Quale scala meglio su 2000×84 sinapsi senza retropropagazione?
- Confronto onesto con la regola del delta e con la distillazione: quando conviene lo stocastico?

### 8. Dati, licenze, valutazione
- Dataset di disegni e forme con licenza usabile: Quick, Draw!, TU-Berlin sketch, ShapeNet, ABC, Objaverse, PartNet. Indicare la licenza precisa e cosa ci serve di ciascuno.
- Metriche: IoU 2D/3D, distanza di Chamfer, bit MDL, valutazione umana ("è una casa?"). Proporre un banco di prova riproducibile con parole viste e mai viste.

## Cosa consegnare
1. Per ogni filone: una sintesi di 1–2 pagine, poi una tabella con fonte, cosa dice, quanto è affidabile, se si traduce nei nostri vincoli (sì / no / con modifiche) e la licenza.
2. Una mappa delle idee in ordine di guadagno atteso sulla generalizzazione rispetto al costo di implementazione.
3. Tre esperimenti concreti e piccoli da fare subito, ognuno con un'ipotesi, una misura e la soglia di successo decisa prima.
4. I punti in cui l'idea del progetto (indirizzo, istinto, collasso) è sbagliata o ingenua, scritti senza addolcirli.
5. Le domande aperte che la ricerca non ha chiuso.

## Il metodo
- Fonti primarie prima di tutto; segnalare le affermazioni senza una fonte.
- Verificare le licenze direttamente nei repository e nelle pagine dei dataset, non per sentito dire.
- Quando due fonti si contraddicono, riportarle entrambe.
- Niente codice esterno da integrare: al massimo pseudocodice con la citazione della fonte.
