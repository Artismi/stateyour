# 15 — Zone, vasi, ossa e tendini come soluzioni del contesto

*Prototipo 15 della chat «vita» (ramo `claude/vita`), 7 dicembre 2026. Fissato PRIMA della misura.*

**Richiesta dell'utente.** «I moduli formano zone, organi, ossi o comunque pezzi distinguibili, tendini, vene, liquidi trasportati, ma emergono solo come frutto del contesto: ossigenazione dei tessuti, distribuzione del nutrimento, struttura ossea. Emergono come soluzioni ottimali nei casi necessari, niente è scriptato.»

## Principio

Non si scrive nessun organo. Si scrivono soltanto due cose: le **leggi fisiche del trasporto e del carico dentro il corpo**, e le **regole locali di rimodellamento** che i tessuti veri usano, misurate in letteratura. Ogni modulo vede solo il proprio flusso, la propria deformazione e il proprio ossigeno.

Vasi, ossa e tendini compaiono solo dove servono:
- in un corpo piccolo la diffusione basta, e non compare nessun vaso;
- in un corpo che non porta carico non compare osso.

Questa è la prova che non sono scritti.

## Leggi

| Che cosa | Legge | Fonte | Marca |
|---|---|---|---|
| ossigeno e nutrimento nel tessuto | diffusione fra moduli adiacenti (D_O₂ nel tessuto ~2·10⁻⁹ m²/s) più consumo per modulo (Michaelis–Menten) | Krogh 1919; valori da leggere | [R] / [LIBERO] |
| ipossia | un modulo sotto la soglia di O₂ paga un costo e, se ci resta, muore: il carbonio torna al campo | P10, P12 | — |
| flusso nei condotti | Poiseuille Q = πr⁴Δp/(8μL); conservazione nei nodi; pompa = muscolo che già esiste (P11) | Poiseuille | [R] |
| adattamento dei condotti | dC/dt = f(\|Q\|) − γC: il condotto si allarga dove passa flusso e si atrofizza dove non passa, con costo metabolico ∝ volume | Tero et al. 2007 e 2010; Hu e Cai 2013 | [R] |
| osso | la mineralizzazione segue la densità d'energia di deformazione sentita localmente (legge di Wolff in forma di Huiskes); senza carico si riassorbe | Huiskes et al. 2000; Wolff 1892 | [R] |
| tendine | il collagene si orienta lungo la trazione principale (tensore d'orientamento già in P13); la rigidità diventa anisotropa | P13 (altra chat); da leggere | [R] |
| zone e organi | moduli adiacenti con lo stesso stato GRN formano una zona (componenti connesse per stato). Si misurano, non si impongono | — | — |

## Prove e soglie (fissate prima)

| # | Prova | Soglia |
|---|---|---|
| 1 | massa di O₂ e di nutrimento conservata (ingresso − consumo − scorte) | ≤ 10⁻¹² relativo |
| 2 | un cilindro di Krogh: il profilo radiale stazionario contro la forma chiusa | ≤ 10⁻³ relativo |
| 3 | adattamento dei condotti: in un anello con due vie fra sorgente e pozzo, sopravvive la più corta (Tero 2007) | proprietà |
| 4 | esponente di Murray **misurato** su una rete cresciuta con la regola locale (non imposto). Atteso 3 per il costo di Hu e Cai | 3 ± 0,3; si riporta comunque |
| 5 | osso: una trave caricata a flessione concentra la mineralizzazione sui bordi; a trazione pura la distribuzione è uniforme | rapporto bordo/centro > 1,5 a flessione; < 1,1 a trazione |
| 6 | condizionalità: con corpo piccolo (raggio < √(6DC/M), P8) nessun condotto sopravvive; oltre quel raggio compaiono | proprietà |

## Ordine di lavoro

1. Diffusione dell'O₂ nel corpo a moduli e ipossia (prove 1, 2, 6 senza condotti).
2. Condotti adattivi (prove 3, 4, 6).
3. Osso di Wolff–Huiskes sui corpi di P12 (prova 5).
4. Tendini, quando la ripartizione col lavoro dell'altra chat su P13 è chiara.
5. Zone: misura e immagine.

## Passo 2 fissato prima della misura: condotti adattivi

- **Domanda di flusso.** Un modulo senza ossigeno (C = 0 nello stazionario diffusivo) richiama liquido in proporzione all'O₂ che gli manca: q = (M·V − afflusso diffusivo)/C_s. Il liquido parte dalla superficie, dove è all'equilibrio col mezzo; la superficie è la sorgente, ripartita in parti uguali sui moduli di bordo. È la forma della risposta all'ipossia (HIF/VEGF: Shweiki et al. 1992; Carmeliet 2000). Dichiarata: è un modello, ma vale per tutti i moduli e non sceglie dove.
- **Flusso.** Kirchhoff sul reticolo, con conduttanza C = πr⁴/(8μh). Fra moduli senza condotto c'è un minimo interstiziale (Darcy): C_min = k·h/μ, con k = 10⁻¹⁷ m² [LIBERO, ordine dei tessuti molli].
- **Adattamento** (Hu e Cai 2013). L'energia è E = Σ (Q²/C + c₀C^γ). La pompa paga Q²/C; il liquido costa b·πr²h, quindi γ = ½ e c₀ = b·π·h·√(8μh/π). (Errore di trascrizione corretto prima della misura valida: la prima stesura moltiplicava per h e divideva c₀ per h, sbagliando le unità.) La legge locale è d ln C/dt = α·(Q²/C² − c₀γ·C^{γ−1}), con C ≥ C_min. b [LIBERO]: la prova 6 deve reggere su tutta la banda b ∈ {10², 10⁴, 10⁶} W/m³.
- **Condotto.** Un lato con C > 10·C_min.
- **Accoppiamento non ancora chiuso.** In questo passo i condotti nascono dalla domanda ma non portano ancora O₂ per avvezione; lo fa il passo 2b.

## Risultati

### Passo 1: ossigeno nel corpo a moduli (`src/vita/trasporto.js`, `test/test_vita_trasporto.mjs`)

Scelta fissata prima di misurare: «senza ossigeno» vuol dire C = 0, cioè anossia.

| # | Esito |
|---|---|
| 1 | **prima misura rossa**: 3,9·10⁻¹¹ contro 10⁻¹². Diagnosi: la deriva cresce coi passi, e i bilanci erano sommati in modo ingenuo (35 milioni di addendi in un accumulatore 130 volte la scorta). Correzione: somma compensata di Neumaier per passo. Ora **1,9·10⁻¹⁴**. La soglia non è cambiata; la fisica dello stato non è cambiata |
| 2 | Krogh: 2,4·10⁻⁵ contro la forma chiusa (400 anelli) |
| 6 (senza condotti) | raggio massimo di P8: 0,39 mm. A 0,7 R: nessun modulo senza O₂ su 739, centro a 0,513 Cs contro 0,510 della forma chiusa per la sfera. A 1,5 R: il **17%** dei moduli è senza O₂ |

Il limite di P8 riappare dentro il corpo senza essere scritto. Oltre quel raggio un corpo pieno ha un nucleo anossico: è la pressione da cui, nei casi necessari, devono nascere i condotti.

### Passo 2: condotti adattivi

**Tutte le prove passano.**

| # | Esito |
|---|---|
| 3 | anello di Tero: sopravvive la via corta; la lunga torna al minimo interstiziale |
| 6 | corpo a 0,7 R: **nessun condotto**, per tutti e tre i valori di b. Corpo a 1,5 R: condotti su 922, 898 e 297 dei 2436 lati per b = 10², 10⁴, 10⁶ W/m³ (con liquido più caro, una rete più rada) |
| 4 | esponente di Murray **emergente**: 3,005, mediana su 138 biforcazioni (b = 10⁴); 3,00 a b = 10²; 2,83 a b = 10⁶ |

**Che cosa vuol dire.**
- I vasi non sono scritti. Compaiono solo nel corpo troppo grande per la diffusione e partono dalla domanda dei moduli senza ossigeno.
- La loro forma ramificata obbedisce alla legge di Murray dei vasi veri (r³ si conserva alle biforcazioni), come effetto della legge locale.
- Un corpo piccolo resta senza vasi.

**Ancora aperto (passo 2b).** Il liquido non porta ancora l'O₂ per avvezione, e il corpo non paga ancora la pompa col muscolo. Il ciclo va chiuso: i condotti riducono l'anossia, l'anossia residua cambia la domanda, e così via fino all'equilibrio.

## Passo 2b fissato prima della misura: i condotti portano l'ossigeno

- **Avvezione.** Il liquido entra dai moduli di superficie alla concentrazione C_s (all'equilibrio col mezzo). Lungo ogni lato porta O₂ alla concentrazione del nodo a monte (schema sopravvento). Esce dai moduli che lo richiamano con la concentrazione del modulo (ritorno venoso, fuori dal bilancio del tessuto).
- **Stazionario.** Diffusione + avvezione + consumo, con C ≥ 0 (Gauss–Seidel; lo schema sopravvento dà una matrice M: converge).
- **Ciclo.** Si parte dalla domanda calcolata sulla sola diffusione; si adattano i condotti; si calcola il nuovo stazionario con l'avvezione. Il deficit rimasto si aggiunge alla domanda. Si ripete per 4 giri.
- **Costo della pompa** Σ Q²/C, convertito in O₂ con KJ_PER_O2 (P6b) e con il rendimento del muscolo del 25% (P11): si riporta, senza soglia.

| # | Prova | Soglia |
|---|---|---|
| 7 | bilancio dell'O₂ allo stazionario con avvezione: ingresso per diffusione + ingresso col liquido − consumo − uscita col liquido | ≤ 10⁻⁹ relativo |
| 8 | dopo il ciclo, la frazione di moduli senza O₂ del corpo a 1,5 R è minore di quella con la sola diffusione (17,0%) | strettamente minore; si riporta per giro |
| 9 | il corpo a 0,7 R resta senza condotti | proprietà |

### Passo 2b: risultati

**Tutte le prove passano.**

| # | Esito |
|---|---|
| 7 | bilancio dell'O₂ 2,6·10⁻¹⁵. Allo stazionario il 66,4% entra dalla superficie per diffusione e il 33,6% arriva coi condotti |
| 8 | moduli senza O₂ per giro: 19,4% → 11,2% → 8,6% → 6,2% → **4,1%**, con circa 900–918 condotti. La pompa costa 1,8·10⁻⁸ W, lo 0,85% dell'O₂ consumato |
| 9 | il corpo a 0,7 R resta senza condotti e senza anossia |

**Nota dichiarata.** Il 19,4% del giro 0 è sul reticolo di passo R/4; il 17,0% della prova 6 era su R/8. È la stessa grandezza a una risoluzione diversa.

**Il ciclo non è ancora all'equilibrio dopo 4 giri.** L'anossia scende ancora del 2% per giro. Servono più giri, o un criterio d'arresto, per sapere se arriva a zero o si ferma a un valore residuo. Questo resta aperto.

**Che cosa vuol dire.**
- I vasi nati dalla domanda portano davvero ossigeno.
- Il nucleo anossico si riduce di quasi cinque volte.
- La pompa costa meno dell'1% dell'energia che i vasi rendono disponibile. È il motivo fisico per cui, oltre il raggio di diffusione, avere una circolazione conviene.

### Passo 3: osso dal carico (`src/vita/osso.js`, `test/test_vita_osso.mjs`)

**Modello.** Lamina 40 × 10 elementi Q4 di 0,1 mm, in sforzo piano. E = 17 GPa·ρ³ (Carter e Hayes). Stimolo degli osteociti con portata D = 0,1 mm (Huiskes et al. 2000), riferimento k = stimolo medio iniziale, 80 iterazioni. Le costanti sono indicative, da leggere.

**Controllo del solutore.** Mensola omogenea: freccia −1,563·10⁻⁸ m contro −1,579·10⁻⁸ m di Timoshenko (con taglio) e −1,506·10⁻⁸ m di Eulero–Bernoulli. Scarto dell'1%: il solutore è giusto.

**Prova 5: ROSSA in entrambe le parti.** Le soglie non si toccano.

| Caso | Soglia | Esito |
|---|---|---|
| flessione (mensola) | bordo/centro > 1,5 a metà campata | **1,00**: a metà campata non c'è osso né al bordo né al centro |
| trazione | uniforme: 1/1,1 < bordo/centro < 1,1 (la prima stesura della prova controllava solo il limite superiore e dava «ok» a 0,010: errore di scrittura, corretto per aderire al dossier) | **0,010**: tutto l'osso si raccoglie in un'unica barra lungo l'asse del carico, il resto si riassorbe |

**Che cosa è successo davvero** (mappe di densità nell'uscita della prova):
- In **flessione** la regola costruisce una **struttura a traliccio**: due correnti densi al bordo vicino all'incastro, dove il momento è massimo, che si spostano verso l'interno e diventano diagonali verso il carico. È la forma delle strutture di Michell e delle trabecole, non la trave a I che avevo immaginato. A metà campata, dove misuravo, le righe di bordo sono vuote.
- In **trazione** la regola concentra tutto in una sola barra: ρ = 1 nelle due righe centrali, il minimo altrove. Con E ∝ ρ³ e carico in parallelo, un elemento più denso prende più carico, quindi più stimolo, quindi diventa più denso. L'uniformità è un equilibrio **instabile**. Questa instabilità dei modelli di rimodellamento è nota in letteratura (Weinans et al. 1992 [da leggere]), ma io non l'avevo prevista quando ho fissato la soglia.
- In flessione non c'è ancora convergenza: Δρ medio 5,4·10⁻³ all'ultimo passo.

**L'attesa era sbagliata, non la misura.** La previsione «bordi densi in flessione, uniforme in trazione» veniva dall'intuizione del continuo. La regola locale invece trova strutture discrete, cioè barre e tralicci, che portano il carico con meno materiale. Le due prove restano rosse e dichiarate.

Il prossimo confronto va fissato prima di misurare, contro una previsione letta: la topologia di Michell per la mensola, oppure la distribuzione trabecolare di Huiskes 2000. Va letta prima.

**Immagine** (`immagini/5_osso_dal_carico.png`; griglia 60 × 15, 160 iterazioni; script in `strumenti_immagini/`). La densità è interpolata con continuità e illuminata dal gradiente: il disegno non cambia i dati.
- **Flessione.** Ne esce un osso a traliccio, con aperture arrotondate e correnti che si assottigliano verso il carico. Δρ medio finale 7,1·10⁻³: non ancora fermo.
- **Trazione.** Ne esce un fusto con un'estremità che si allarga a ventaglio dove il carico è distribuito sul bordo, come la diafisi e l'epifisi di un osso lungo. Fermo: Δρ 1,3·10⁻⁵.

Gli scalini sui contorni sono la griglia, non la regola. Una forma più organica richiede una griglia più fine o elementi non allineati.

### Passo 3b fissato prima della misura: forma organica dal reclutamento di superficie

Le cellule che depongono l'osso (osteoblasti) e quelle che lo riassorbono (osteoclasti) agiscono sulla superficie e si reclutano dai vicini. Nel modello questo diventa un termine diffusivo τ·(ℓ/h)²·∇²ρ nella regola, con ℓ = h [LIBERO; modello, da leggere].

Velocità: gradiente coniugato con precondizionatore diagonale e matrici piatte. La prova dell'osso passa da minuti a 3 s.

| # | Prova | Soglia |
|---|---|---|
| 5b | mensola 60 × 15, 160 iterazioni: lunghezza del contorno ρ = 0,5 (quadrati in marcia sui centri) con ℓ = h, divisa per quella con ℓ = 0 | < 0,9 |
| 5c | massa (Σρ) con ℓ = h rispetto a ℓ = 0 | si riporta |

### Passo 3b: risultati

- **5b passa**: contorno ρ = 0,5 da 222,6 a 159,4 elementi, rapporto **0,716**. Il reclutamento di superficie rende i contorni più lisci senza scrivere la forma.
- **5c**: la massa cresce di ×1,255, perché la diffusione allarga i correnti.
- Le prove 5 (flessione e trazione) restano rosse e dichiarate.
- Velocità: la prova intera passa da circa 30 minuti a 31 s.

**Immagine a 120 × 30 con ℓ = h** (`immagini/5_osso_dal_carico.png`, 240 iterazioni).
- **Trazione.** Fusto liscio con l'estremità che si allarga a curva continua. Fermo: Δρ 3,6·10⁻¹⁰.
- **Flessione.** Due correnti lisci che partono dai bordi dell'incastro e si uniscono a forcella in un unico fusto verso il carico. **Non è ancora fermo**: Δρ 2,5·10⁻². Il blocco pieno all'estremità destra è la zona dove si applica il carico (forze sui nodi del bordo); non è una forma che l'osso abbia trovato. Va letto come un artefatto del vincolo.

### Passo 4 fissato prima della misura: l'osso nei corpi fisici (`src/vita/rimodella.js`, `test/test_vita_rimodella.mjs`)

**Regola locale** (meccanostato di Frost 1987 [da leggere]).
- Ogni elemento di un corpo di P11 misura la deformazione quadratica media dei suoi legami durante una finestra di vita: ε_rms.
- Se ε_rms > ε_m = 10⁻³ si mineralizza: b += 0,05 per giro.
- Se ε_rms < ε_r = 10⁻⁴ si riassorbe: b −= 0,05, fino a 0.
- In mezzo, zona pigra: nessun cambiamento.
- La rigidità dei legami si ricalcola con la legge di P12: E = E_molle·(E_osso/E_molle)^{min(b_i, b_j)}.
- Le soglie sono le bande di Frost (1000–1500 µε e 50–200 µε), da leggere.

**Prova di condizionalità.** Una colonna 2 × 2 × 10 di elementi di 1 mm di raggio, tutta molle (b = 0), con legami fra vicini e diagonali.
- **Terra**: sul suolo, aria, g = 9,81.
- **Acqua neutra**: densità del tessuto uguale a quella dell'acqua, senza suolo.
- 30 giri di rimodellamento, ognuno con una finestra di assestamento.

| # | Prova | Soglia |
|---|---|---|
| R1 | terra: b medio dello strato più basso − b medio dello strato più alto | > 0,1 |
| R2 | terra: b medio di tutta la colonna | > 0,05 |
| R3 | acqua neutra: b medio | < 0,01 |

### Passo 4: risultati

**Le tre prove passano.**

| # | Esito |
|---|---|
| R1 | base 1,000, cima 0,000. Per strato dal basso: 1,00 1,00 0,31 0,29 0,00 … 0,00 |
| R2 | b medio 0,260 |
| R3 | acqua neutra: b medio 0,0000 |

**Condizionalità ottenuta.** La stessa colonna fa osso alla base sulla terra, dove porta il proprio peso, e non ne fa affatto in acqua neutra.

**Sospetto dichiarato** (diagnosi dopo la misura). Nei due strati più bassi b = 1 (17 GPa), ma la deformazione misurata resta 2,0–2,5·10⁻³. Con quella rigidità corrisponderebbe a decine di MPa, impossibili sotto circa 200 Pa di peso. Quindi quella deformazione **non è uno sforzo vero**. È un residuo dei vincoli XPBD, che con 8 iterazioni non convergono sui legami molto rigidi, o del contatto col suolo. La saturazione a 1 della base è in parte un **artefatto**. Il gradiente negli strati 2–9 (ε da 9·10⁻⁴ a 4·10⁻⁵) è invece coerente col peso.

**Correzione da fare.** Il meccanostato deve leggere lo sforzo dai moltiplicatori dei vincoli (λ/dt², la forza vera del legame), non dalla lunghezza. Poi la prova va ripetuta. Le prove R1–R3 restano verdi ma, finché non è corretto, valgono solo come indicazione qualitativa.

### Passo 4: rimisura con lo sforzo vero (correzione dichiarata sopra, soglie invariate)

| # | Esito |
|---|---|
| R1 | **ROSSA**: base 0,100, cima 0,000, differenza 0,100, non > 0,1. Per strato: 0,10 0,10 0,06 0,06 0,04 0,00 … 0,00 |
| R2 | **ROSSA**: b medio 0,036 < 0,05 |
| R3 | ok: 0,0000 |

**Che cosa vuol dire.**
- Con lo sforzo vero il gradiente c'è ed è nel verso giusto: più osso in basso, che cala salendo, nessuno in cima e nessuno in acqua.
- Ma è piccolo. Una colonna di 2 cm di tessuto pesa circa 200 Pa alla base, e basta pochissimo osso per portare la deformazione sotto la soglia di Frost.
- Le soglie R1 e R2 erano fissate su una stima grossolana; la prima misura sembrava confermarle, ma era un artefatto. Restano rosse e dichiarate.
- Il risultato fisico è sensato: **un corpo piccolo sulla terra ha bisogno di poco scheletro**. La prova giusta per lo scheletro è la scala (colonne più alte, gravità più forte), da fissare prima e misurare.

### Passo 4b fissato prima della misura: lo scheletro cresce con la taglia

Stessa colonna 2 × 2 sulla terra, con N strati ∈ {10, 20, 40} (altezza 2, 4, 8 cm), 30 giri.

| # | Prova | Soglia |
|---|---|---|
| R4 | b medio dello strato di base strettamente crescente con N | proprietà |
| R5 | b di base a N = 40 almeno doppio di quello a N = 10 | ≥ 2× |

### Passo 4b: risultati

**R4 e R5 ROSSE**: osso di base 0,100 (N = 10), 0,050 (N = 20), 0,050 (N = 40).

**Diagnosi** (dopo la misura). Le colonne alte di tessuto molle (10 kPa) **crollano** nella prima finestra, prima che il rimodellamento possa agire. A N = 40 l'altezza scende da 8,0 a 1,42 cm, con 18 mm di sbandamento laterale. La forza che arriva alla base è il 3% del peso, contro il 62% a N = 10: il peso finisce a terra di lato, non lungo la colonna.

Il crollo è fisica corretta: una colonna molle non sta in piedi. La prova però era mal concepita. Un organismo vero non nasce alto e molle: **cresce mentre si mineralizza**, e il carico aumenta piano piano insieme all'osso.

### Passo 4c fissato prima della misura: crescita e mineralizzazione insieme

- Si parte da N = 4 strati.
- Ogni 3 giri si aggiunge uno strato molle in cima, fino a N = 10, 20 o 40.
- Dopo l'ultimo strato si fanno ancora 15 giri.
- A ogni aggiunta il corpo si ricostruisce: le lunghezze a riposo diventano quelle correnti, che è il rilassamento di P12, dichiarato.
- Prove R4 e R5 con le stesse soglie.

### Passo 4c: risultati

| # | Esito |
|---|---|
| R4 (crescita) | **ROSSA**: base 0,000 / 0,213 / 0,075 |
| R5 (crescita) | formalmente «ok», ma **senza significato**: il rapporto è infinito perché la base a N = 10 è 0. Non lo conto come passato |

**Altezze finali**: 1,9, 0,7 e 0,9 cm, contro i 2, 4 e 8 cm previsti. Anche crescendo, le colonne oltre i 2 cm crollano.

**Perché** (diagnosi). Il limite d'altezza di una colonna sotto il proprio peso è quello di Greenhill (1881): L ≈ 1,986·(E·I/q)^{1/3}. Per un tessuto da 10 kPa con sezione 4 × 4 mm vale circa **2 cm**. Oltre quell'altezza una colonna molle si piega da sola, qualunque cosa faccia dopo. Una mineralizzazione di 0,05 ogni 3 giri arriva troppo tardi rispetto a uno strato ogni 3 giri.

**Il dato fisico emerso.** Sulla terra un corpo di tessuto molle non supera circa 2 cm d'altezza senza un sostegno. Oltre quel limite serve uno scheletro già presente **prima** del carico, non uno che risponde al carico dopo. Il meccanostato da solo non basta: lo scheletro deve essere anche **anticipato dal genoma** (b dello sviluppo, P12), e il rimodellamento lo rifinisce. È la divisione fra sviluppo genetico e adattamento al carico che si osserva negli organismi veri. Prossimo passo, da fissare prima: il b iniziale dal genoma più il meccanostato, in evoluzione.

### Passo 5 fissato prima della misura: osso genetico + meccanostato nei corpi evoluti

- **Aggancio** in `evoluzione.js`: `o.dopoSviluppo?.(W, C)`, dopo lo sviluppo e il rilassamento, prima della finestra di misura. È una sola riga; senza opzione nulla cambia (prove di P12 da rieseguire).
- **Montaggio.** 20 genomi casuali (serie «cosmo 1/prova rimodella/genomi»), terra (aria), s = 1 mm, nmax 64, finestra 5 s.
  - A: solo l'osso del genoma.
  - B: lo stesso, più 10 giri del meccanostato (passo 4, sforzo dai moltiplicatori) dopo lo sviluppo, a muscoli fermi nell'ultimo stato.
  - Dopo il meccanostato le velocità si azzerano.

| # | Prova | Soglia |
|---|---|---|
| M1 | nessun guadagno d'energia nei corpi B (E1 − E0 ≤ 10⁻¹² J, la stessa legge di P12 per i passivi) | si riporta (i muscoli sono attivi) |
| M2 | fra i genomi vitali in A e in B, la quota media del baricentro in B è ≥ quella in A | in almeno il 60% |
| M3 | b medio in B rispetto ad A | si riporta |

### Passo 5: risultati

- **M2 passa formalmente (16/19), ma la soglia era debole.** 11 dei 19 corpi sono piatti o di un elemento solo, con quota 1,00 mm identica in A e in B: «≥» li conta come successi. Fra i 5 corpi in cui la quota cambia, sale in 2 (n. 4 e 8) e scende in 3 (n. 5, 13, 15). **Il sostegno migliore col meccanostato non è dimostrato.** La soglia era scritta male: avrei dovuto contare solo i corpi in cui la quota cambia. Lo dichiaro e non la conto come conferma.
- **M3**: b medio 0,312 → 0,320. Ma l'effetto più visibile è un altro: **i corpi molto mineralizzati dal genoma perdono osso dove non serve** (n. 4: 0,95 → 0,72; n. 5: 0,94 → 0,76; n. 13: 0,88 → 0,63), mentre quelli poveri d'osso ne guadagnano dove serve (n. 0: 0,32 → 0,56; n. 7: 0,24 → 0,55). Il meccanostato **ridistribuisce**: toglie il superfluo e aggiunge dove c'è carico. Nel bilancio di carbonio questo è un risparmio, che conterà quando entrerà nell'evoluzione.
- **M1**: E1 − E0 fino a 2,4·10⁻⁴ J. I muscoli sono attivi, quindi non è una violazione (prova di P12 sui passivi invariata e verde). Si riporta.
- Un corpo (n. 12) diventa non vitale col meccanostato. Causa non indagata.

**Prossimo:** mettere il meccanostato dentro l'evoluzione, con il costo di carbonio dell'osso (P12), e misurare se i lignaggi col meccanostato spendono meno osso a parità di sostegno. Prova da fissare prima, contando solo i corpi che cambiano.

### Passo 6 fissato prima della misura: meccanostato dentro l'evoluzione (esplorativo)

- **Montaggio.** `evolvi` di P12 con 8 generazioni, 10 fondatori, finestra di 2 s, s = 1 mm, flussoArea 10⁻⁶, qCibo 5·10⁻⁶, σ = 0,1.
  - Ambienti: acqua e terra (aria).
  - Con e senza `dopoSviluppo`: 5 giri di meccanostato, poi velocità a zero.
  - Il costo dell'osso è quello di P12. Calcolato sulla b dopo il rimodellamento, paga davvero l'osso tenuto.
- **Che cosa si confronta.** Lo stesso indirizzo, quindi gli stessi fondatori.
  - Per generazione: popolazione, frazione d'elementi con b > 0,5 (`osso`), v media.
- **Natura della misura.** È esplorativa: un solo seme per caso, nessuna soglia di conferma. Si riporta. Se emerge un effetto, la conferma si fissa dopo, con più semi.

### Passo 6: risultati (esplorativi, un seme per caso)

| Caso | Popolazione per generazione | Osso (frazione b > 0,5) | v media |
|---|---|---|---|
| terra, senza | 10 → 20 → 4 → 25 → 3 → 34 → 9 → 14 (oscilla, sopravvive) | 0,13–0,22 | 20–134 mm/s |
| terra, CON | 10 → 20, poi **estinta** alla generazione 2 | 0,21 → 0,13 | 33 → 87 mm/s |
| acqua, senza | 10 → 49 → 60 (tetto) | 0,11–0,20 | 0,34–0,45 mm/s |
| acqua, CON | 10 → 37 → 60 (tetto) | **0,09–0,14** | 0,24–0,53 mm/s |

**Lettura** (prudente: n = 1).
- **In acqua** il meccanostato tiene meno osso (0,11–0,14 contro 0,11–0,20 nelle ultime generazioni), a popolazione uguale e velocità simile o un po' più alta. È coerente col passo 5: l'osso superfluo si toglie.
- **Sulla terra** la stirpe col meccanostato si estingue alla seconda generazione, quella senza sopravvive oscillando. Alla generazione 0, a parità di fondatori, la velocità media è 33 contro 70 mm/s: il rimodellamento a muscoli fermi può irrigidire o ammorbidire proprio gli elementi che servono al moto. Ma con un seme solo non si distingue da un caso.
- **Da guardare a parte.** Le velocità sulla terra (fino a 134 mm/s per corpi di pochi mm) sono alte. È materia di P12 e dell'altra chat, non di questo passo; lo segnalo nella consegna.

**Prossimo** (da fissare prima): più semi (≥ 5 per caso), e il meccanostato applicato **durante** la finestra di moto, coi muscoli attivi, invece che a muscoli fermi.

### Passo 2c fissato prima della misura: il ciclo vasi–anossia fino all'equilibrio

- Corpo a 1,5 R su reticolo R/4, b = 10⁴ W/m³, come il passo 2b.
- **Criterio d'arresto**: la frazione anossica cambia meno di 0,1 punti percentuali fra due giri consecutivi, oppure si arriva a 20 giri.

| # | Prova | Soglia |
|---|---|---|
| 10 | il ciclo si ferma per il criterio, non per il tetto dei 20 giri | proprietà |
| 11 | frazione anossica finale | si riporta (zero o residuo) |
| 12 | bilancio dell'O₂ all'ultimo giro | ≤ 10⁻⁹ |

### Passo 2c: risultati

| # | Esito |
|---|---|
| 10 | ok: il ciclo si ferma per il criterio al **giro 13**, non per il tetto dei 20 |
| 11 | anossia per giro: 19,35% → 11,24 → 8,65 → 6,16 → 4,11 → 2,59 → 2,16 → 1,95 → 1,41 → 1,08 → 0,86 → 0,76 → 0,65 → **0,65%** (circa 913 condotti) |
| 12 | bilancio dell'O₂ 7,9·10⁻¹⁵; il 39,3% dell'O₂ arriva coi condotti |

**Che cosa vuol dire.** Il ciclo vasi–anossia arriva all'equilibrio. Ne resta un **residuo dello 0,65%** di moduli senza O₂: la rete non lo elimina del tutto. Residuo e rete restano stabili negli ultimi giri; la causa del residuo (forse il minimo interstiziale ai margini) non è indagata. Alla fine quasi il 40% dell'ossigeno arriva dai vasi.

### Passo 7 fissato prima della misura: l'ossigeno dentro gli organismi di P10 (opzione `ossigeno` di `forme.js`)

**Modello.** A ogni passo, per ogni organismo, si calcola lo stazionario dell'O₂ sul grafo delle sue unità con `trasporto.js`:
- **nodi**: le unità;
- **lati**: i contatti d'adesione (distanza < 2,4 A), con conduttanza D·πA²/(2A);
- **bordo**: verso il mezzo, 4πD·A·esposizione, con C = O₂ sciolto alla pO₂ del mondo (opzione `pO2`, predefinita 0,21 bar);
- **consumo**: il mantenimento convertito in O₂, 1 mol di O₂ per C-mol ossidata (CH₂O + O₂ → CO₂ + H₂O).

**Costo dell'anossia.** Un'unità senza O₂ paga il mantenimento per fermentazione. La glicolisi rende circa 2 ATP per glucosio contro circa 32 della respirazione (testi di biochimica, Stryer [R]): il carbonio speso dall'unità anossica è 16 volte quello aerobico. Nessuna forma è premiata a mano: il costo viene dalla stechiometria.

| # | Prova | Soglia |
|---|---|---|
| O1 | senza l'opzione, impronta identica a quella di P14 (`caeea38f…`) | uguaglianza esatta |
| O2 | carbonio conservato con l'opzione attiva (`modulo` 8, 2000 passi) | ≤ 10⁻⁹ |
| O3 | a pari numero di unità grandi (modulo 10⁶, A ≈ 0,12 mm): una palla 3 × 3 × 3 ha unità anossiche, una lamina 9 × 3 × 1 nessuna, e la spesa per unità della palla è maggiore | proprietà |

### Passo 7: risultati

| # | Esito |
|---|---|
| O1 | ok: l'impronta è identica |
| O2 | ok: 1,7·10⁻¹⁵, nessuna unità anossica (organismi piccoli) |
| O3 | **ROSSA**: né la palla né la lamina hanno unità anossiche |

**Causa: errore mio nel montaggio, non nella fisica.** Avevo stimato A ≈ 0,12 mm per modulo 10⁶. Con la cellula di P10 (a ≈ 0,48 µm) è invece A = 0,057 mm: la palla 3 × 3 × 3 ha un raggio di circa 0,17 mm, sotto il raggio di diffusione (≈ 0,39 mm), e quindi giustamente non va in anossia.

### Passo 7b fissato prima della misura: la stessa prova alla taglia giusta

- Modulo 10⁸: A ≈ 0,27 mm, palla di raggio ≈ 0,8 mm, oltre il raggio di diffusione.
- Stessa prova O3, stessa soglia.
- O3 resta rossa come registrata.

### Passo 7b: risultati

**O3b ROSSA**: con A = 0,265 mm sono anossiche **tutte** le 27 unità, sia della palla sia della lamina.

**Diagnosi.** Ogni unità è un solo nodo e la sua concentrazione è quella del centro. Per una sfera trattata come un nodo il limite è √(3DC/M) = R_max/√2 ≈ 0,28 mm, cioè già la singola unità da 0,265 mm è al confine. Per di più l'esposizione delle unità della lamina (1 − vicini/12) riduce lo scambio col mezzo. Quando la taglia dell'unità è vicina alla lunghezza di diffusione, **un nodo per unità è troppo grossolano**: l'anossia è dentro l'unità, non fra le unità.

**Cosa ne segue (regola di scala).** Il trasporto va calcolato almeno una scala sotto l'unità, aprendo il modulo nei figli come in `moduli.js`, oppure con un'unità più piccola della lunghezza di diffusione. Cercare adesso un modulo intermedio (10⁷) che faccia passare la prova sarebbe cercare il parametro che dà il risultato: non si fa.

**Stato dell'opzione.** `ossigeno` resta in `forme.js`. Spenta non cambia niente (O1); accesa conserva il carbonio (O2). È valida finché il raggio dell'unità è molto sotto la lunghezza di diffusione: lo si dichiara nel codice.

### Passo 7c fissato prima della misura: il trasporto una scala sotto l'unità

- Opzione `ossigenoLivelli = s`: per il calcolo dell'O₂ ogni unità si apre in 8^s figli di raggio A/2^s, su un reticolo regolare dentro l'unità.
- **Stessa regola a ogni scala**: l'esposizione di un figlio è 1 − (figli vicini entro 2,4 volte il raggio del figlio)/12; il consumo è quello dell'unità diviso fra i figli.
- **Un'unità è anossica nella misura della frazione dei suoi figli senza O₂**: il costo è N + 15·Σ(frazione anossica).

| # | Prova (s = 1) | Soglia |
|---|---|---|
| O4 | modulo 10⁸: frazione anossica della palla > quella della lamina | proprietà |
| O5 | modulo 10⁶: frazione anossica 0 per entrambe | proprietà |
| O6 | con s = 1 e unità piccole (O2 rifatta): carbonio conservato | ≤ 10⁻⁹ |

### Passo 7c: risultati, con due errori del montaggio trovati dopo la prima misura (dichiarati)

**Prima misura.** O4 rossa e assurda: palla 0% di anossia, lamina 100%. Due errori, nessuno dei due di fisica:

1. **Mondo troppo piccolo.** La lamina 9 × 3 di unità da 0,53 mm (4,8 mm) non stava nel mondo periodico di 2 mm: le unità si sovrapponevano a sé stesse attraverso il bordo. Questo vale anche per O3b. Corretto con L = 5 cm nelle prove di forma.
2. **Esposizione sbagliata sul reticolo dei figli.** La regola 1 − vicini/12 è fatta per l'impacchettamento compatto delle unità (fino a 12 vicini). Sul reticolo cubico dei figli un figlio interno ha 6 vicini, quindi non arrivava mai a esposizione 0, e la palla respirava anche dal centro. Corretto con 1 − vicini/6 per i figli.

**Rimisura** (soglie invariate):

| # | Esito |
|---|---|
| O4 | **ok**: palla 74,1% di anossia, lamina 59,3% |
| O5 | ok: nessuna anossia a modulo 10⁶ |
| O6 | ok: carbonio 5,6·10⁻¹⁴ |
| O3, O3b | restano **rosse**: misurate col nodo singolo, che è grossolano (dichiarato al passo 7b) |

**Che cosa vuol dire.** Con il trasporto calcolato una scala sotto l'unità, a pari numero di cellule una forma compatta va in anossia più di una piatta. Il costo della fermentazione la penalizza. È la pressione fisica che, nell'evoluzione, dovrebbe premiare corpi sottili, ramificati o con vasi oltre il raggio di diffusione.

Anche la lamina resta molto anossica (59%), perché un'unità da 0,27 mm è già vicina al limite. Per corpi così servono s ≥ 2 livelli o unità più piccole.
