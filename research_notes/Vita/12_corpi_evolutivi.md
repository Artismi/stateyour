# 12 — Corpi dal genoma dentro le leggi fisiche

*Prototipo 12 della chat «vita» (ramo `claude/vita`), 6 dicembre 2026. Seguito indicato nella consegna: collegare i corpi (11) all'evoluzione delle cellule (10).*

- **Codice:** `src/vita/evoluzione.js`.
- **Prova:** `test/test_vita_evoluzione.mjs`.

## Che cosa c'è

Un organismo è un corpo di **elementi di tessuto** (raggio s = 1 mm: ognuno è la media di molte cellule, regola 2). Vive nel mondo fisico di 11: fluido del luogo (acqua o aria), gravità, galleggiamento, suolo con attrito, contatti fra corpi, XPBD.

Ogni elemento porta una GRN di 12 geni.

**Ingressi:**

- il proprio stato;
- la **media degli stati degli elementi legati**: la comunicazione fra elementi, la via fisica di un nervo, se l'evoluzione la usa;
- il cibo vicino;
- il contatto col suolo;
- la velocità;
- la deformazione dei legami (propriocezione);
- l'altezza.

**Uscite** (la posizione del gene decide l'effetto: convenzione dichiarata):

| Gene | Effetto |
|---|---|
| 0 | adesione della figlia: resta nel corpo, oppure è un nuovo organismo con il genoma mutato |
| 1 | segnale d'asse: la figlia nasce dove il segnale cresce |
| 2 | crescita verso l'alto o il basso |
| 3 | contrazione dei legami molli (muscolo) |
| 4 | mineralizzazione alla nascita (osso: più rigido e più denso, costa di più) |
| 5 | bocca: mangia il cibo toccato e morde elementi di organismi più leggeri |
| 6 | crescita permessa |
| 7–11 | nascosti, per oscillatori e circuiti |

**Leggi** (da P5, P8 e 11):

- mantenimento sul carbonio del corpo (P5);
- costo di costruzione (P5);
- lavoro muscolare diviso il rendimento (11);
- efficienza trofica TE = 10% nel morso (P8);
- carbonio dell'elemento: 10% della massa umida (banda 5–18%, dichiarata).

**Ecologia.**

- Il cibo arriva dal luogo con un flusso (C-mol/s) e si posa sul fondo.
- Chi non paga i costi muore: corpo e riserva diventano cibo sul posto.
- Il carbonio si conserva fra cibo, corpi, riserve e CO₂, più l'ingresso.

**Nessuna andatura, forma o fitness è scritta.**

## Limiti dichiarati

- **Metabolismo degli animali.** Il mantenimento è quello microbico di P5. Per gli animali la teoria metabolica (Gillooly et al. 2001) dà valori più alti, ma le costanti sono solo nei grafici dell'articolo, non nel testo letto: da leggere. Con un costo basso la fame seleziona poco, e il moto conviene solo se il cibo vicino finisce.
- **Quale gene fa che cosa** è una convenzione di posizione.
- **Il cibo non si riavvolge** nel mondo periodico (solo i corpi lo fanno): un effetto di bordo minore.
- **Morso semplificato:** basta il contatto con un organismo più leggero. Manca la rottura del legame per sforzo sopra la resistenza del tessuto (passo successivo, con resistenze misurate).

## Validazione (tolleranze fissate prima)

| # | Prova | Tolleranza |
|---|---|---|
| 1 | carbonio conservato in una corsa | 10⁻⁹ relativo |
| 2 | determinismo: stesso indirizzo, stessa storia; indirizzo diverso, storia diversa | uguaglianza |
| 3 | un corpo senza muscoli nell'acqua ferma non deriva in orizzontale | \|v_xy\| < 10⁻⁹ m/s |
| 4 | esperimento (si riporta): acqua e terra, statistiche di taglia, osso, bocche, muscoli, velocità | — |

## Metodo a due scale (aggiunto dopo le prime corse)

Le prime corse a un solo tempo mostrano il problema: la fisica va a passi di 2 ms, mentre una vita dura giorni (riserva di ~20 giorni al mantenimento di P5, che per 4 mg di tessuto vale ~5·10⁻⁵ W, lo stesso ordine del metabolismo a riposo degli invertebrati). Simulare generazioni a passi di ms non è possibile. Si separano le scale:

1. **Sviluppo** del genoma nel mondo fisico, solitario, pagato dal genitore: 2 s.
2. **Finestra fisica** di 10 s. Si misurano la velocità del baricentro sul piano, il lavoro muscolare diviso il rendimento e l'estensione R.
3. **Vita in forma chiusa** (regime B):
   - incontri col cibo sul fondo = n·2R·v (Gerritsen e Strickler 1977, [R]);
   - cibo che cade sull'impronta = flusso·πR²;
   - guadagno = assimilazione (0,8, dichiarata) × incontri − mantenimento − lavoro.
   - Figli attesi λ = guadagno·T_gen/costo del corpo (T_gen = 1 giorno, dichiarato); campione di Poisson dalla serie.
4. **Densità del cibo:** apporto = consumo + decadimento del detrito (k_dec = 1/giorno, banda 0,1–1, dichiarata; Westrich e Berner 1984 da leggere). È lineare in n, quindi in forma chiusa.
   - Questo corregge un difetto trovato dalla prova 6: senza decadimento, quando nessuno mangia abbastanza, n cresceva senza limite.
5. **Popolazione:** al più 60 genomi per generazione (tetto di calcolo).

L'ambiente usato: flusso di cibo 10⁻⁶ C-mol m⁻² s⁻¹ (~1 g C m⁻² al giorno, un'acqua produttiva) su un habitat di 1 m².

## Tre errori di fisica trovati dall'evoluzione stessa, e corretti

La selezione sfrutta ogni difetto delle leggi.

1. **Muscoli senza limite di velocità.** Accelerazioni di ~10⁵ m/s² e un corpo esploso (raggio 4·10²⁶ mm). Aggiunta la **legge di Hill**: accorciamento ≤ 10 lunghezze al secondo (banda 2–20). Aggiunta anche la guardia: un corpo non finito o più grande del mondo è non vitale.
2. **Moto perpetuo** (sulla terra un corpo a 41 mm/s con lavoro zero). Le cause, e le correzioni:
   - il muscolo spingeva anche: ora è molla passiva più elemento contrattile **che solo tira**;
   - i legami nascevano precompressi: ora nascono alla distanza reale;
   - **mancava la viscosità del tessuto**: aggiunta, Kelvin–Voigt, η = 10 Pa·s (banda 1–100), conserva la quantità di moto;
   - l'attrito era applicato a ogni iterazione: ora una volta sola, dopo i vincoli (Müller et al. 2007).

   Nuova prova 8: un corpo di 24 elementi con muscoli spenti resta fermo (v = 0).
3. **Velocità di 330 mm/s per corpi di 5 mm** nella corsa precedente. Erano in parte quel moto perpetuo. Con la fisica corretta nessun genoma casuale supera i 10 mm/s senza lavoro.

## Risultati

Le prove (`node strumenti/nodo.cjs test/test_vita_evoluzione.mjs`) passano tutte.

| # | Esito |
|---|---|
| 1 | carbonio conservato a ~10⁻¹⁴ |
| 2 | determinismo: ok |
| 3 | nessuna deriva senza muscoli: ok |
| 5 | due scale: deterministica |
| 6 | bilancio del cibo: 0 |
| 7 | senza muscoli velocità nulla: ok |
| 8 | corpo passivo fermo: ok |

**Evoluzione con la fisica corretta** (40 generazioni previste; le righe sono quelle arrivate):

| | gen. 0 | gen. 4 | gen. 9 | gen. 19 | gen. 30 |
|---|---|---|---|---|---|
| **terra**, velocità media (mm/s) | 0,03 | 2,2 | 7,6 | 4,8 | 10,9 |
| terra, velocità massima | 0,22 | 19 | 45 | 20 | 60 |
| terra, frazione d'osso | 0,21 | 0,01 | 0,01 | 0,03 | 0,02 |
| **acqua**, velocità media (mm/s) | 0,23 | 0,87 | 1,4 | 0,97 | — |
| acqua, velocità massima | 2,0 | 2,6 | 17 | 6,1 | — |
| acqua, frazione d'osso | 0,32 | 0,34 | 0,17 | 0,09 | — |

**Che cosa emerge senza essere scritto:**

- **la locomozione**: la velocità cresce di due ordini di grandezza sulla terra e di quasi uno in acqua, perché porta più incontri col cibo;
- **i corpi molli e muscolari**: l'osso viene abbandonato. Costa e appesantisce, e a questa taglia (mm) e con questi compiti (strisciare per il cibo) non serve. Uno scheletro dovrebbe emergere dove la rigidità paga, per esempio sotto la gravità a taglie maggiori o nel morso, che qui è ancora semplificato;
- **le bocche**: quasi tutti gli elementi ne hanno una (0,95–1,00).

**Limiti dichiarati.**

- I corpi arrivano al tetto di calcolo di 24 elementi: **il tetto frena l'evoluzione della taglia**.
- Una generazione costa ~1 minuto di calcolo.
- La forma del moto (strisciare, rotolare, saltare) non è ancora classificata: serve una misura dalla traiettoria del baricentro e dei contatti col suolo.

## Il morso con rottura dei tessuti (aggiunto)

**Leggi.**

| Legge | Forma | Fonte | Marca |
|---|---|---|---|
| forza del morso | Σ σ_muscolo·A·attivazione media dei legami muscolari dell'elemento-bocca nella finestra | 11 | — |
| pressione di contatto | Hertz: p₀ = (6F·E*²/(π³R*²))^{1/3}, R* = r_punta·s/(r_punta + s), 1/E* = (1 − ν₁²)/E₁ + (1 − ν₂²)/E₂ | Hertz 1882; Johnson 1985 | [R] |
| affilatura | una punta stretta si tiene solo con materiale duro: per una bocca mineralizzata (b > 0,5) il raggio va da s a 1 µm secondo il gene 7; una bocca molle ha punta s | ordine dei bordi dello smalto, dichiarato | — |
| resistenza dei tessuti | molle 1 MPa (banda 0,1–10, dichiarata); osso 150 MPa (Currey 2002); interpolazione logaritmica con b | Currey 2002 | [R] |
| taglio | l'elemento più debole della superficie della preda si strappa se p₀ > σ_preda **e** σ_dente > σ_preda (altrimenti si rompe prima il dente) | Hertz e resistenza dei materiali | — |
| incontri | i e j si incontrano a ritmo 2(R_i + R_j)·max(v)/A; la cattura riesce se v_i ≥ v_j; il predatore guadagna TE·carbonio dell'elemento, la preda lo perde | Gerritsen e Strickler 1977; P8 | [R] |

**Prove** (tolleranze fissate prima):

| # | Prova | Esito |
|---|---|---|
| 9 | Hertz in due forme algebriche (p₀ e 3F/(2πa²)) entro 10⁻¹² | 0 |
| 10 | con F = 1 N: dente d'osso affilato (1 µm) contro tessuto molle | 3,25 MPa > 1 MPa: taglia |
| 10 | con F = 1 N: bocca molle contro tessuto molle | 0,033 MPa: non taglia |
| 11 | osso contro osso: il dente non vince | ok, ma è quasi una **tautologia** (un materiale non è più resistente di sé stesso): dichiarato |

**Che cosa ci si aspetta, senza scriverlo.**

- **Denti:** su prede molli può pagare una bocca mineralizzata e affilata, con muscoli forti attorno.
- **Corazza:** a sua volta può pagare una superficie mineralizzata, che rende il dente inutile.
- **Velocità:** la fuga (v_preda > v_predatore) annulla la cattura.

Chi vince lo dice la corsa.

### Quattro difetti trovati facendo girare il morso, e corretti

1. **Mineralizzazione di partenza.** b = (g₄ + 1)/2 dava a un gene «muto» un tessuto mezzo mineralizzato (~7 MPa): tutti nascevano corazzati. Ora b = max(0, g₄): un gene spento lascia il tessuto molle (convenzione dichiarata).
2. **Superficie della preda.** «Esposto» voleva dire meno di 6 legami, ma nei corpi compatti quasi nessuno lo era e la preda risultava osso pieno. A questa taglia quasi ogni elemento è in superficie: si prende il più debole di tutti.
3. **Muscoli sull'osso.** Un legame era muscolare solo se entrambi i capi erano molli, così un dente non aveva muscoli e mordeva con forza zero. Ora basta un capo molle: il muscolo si inserisce sull'osso (mascelle, leve).
4. **Due errori di battitura miei**, con commenti che inghiottivano codice: trovati dalle prove e corretti prima di registrare.

### Risultati con il morso (corse di 40 generazioni, righe arrivate)

**Acqua: compaiono i predatori con i denti.**

| | gen. 0 | gen. 2 | gen. 5 | gen. 8 | gen. 12 |
|---|---|---|---|---|---|
| frazione con denti (bocca mineralizzata, punta < 0,1 mm) | 0,44 | 0,90 | 0,97 | 0,83 | 0,93 |
| catture per generazione | 43 | 364 | 390 | 224 | 754 |
| frazione d'osso | 0,37 | 0,52 | 0,59 | 0,46 | 0,45 |
| velocità media (mm/s) | 0,50 | 0,77 | 1,1 | 1,2 | 1,1 |

**Terra: vince la fuga.**

| | gen. 0 | gen. 2 | gen. 5 | gen. 8 | gen. 10 |
|---|---|---|---|---|---|
| velocità media (mm/s) | 1,9 | 11,9 | 16,5 | 24,4 | 10,3 |
| velocità massima | 22 | 87 | 102 | 301 | 51 |
| frazione con denti | 0,29 | 0,12 | 0,03 | 0,05 | 0,00 |
| catture | 47 | 1 | 0 | 8 | 0 |

**Controllo contro gli artefatti.** Per il più veloce di ogni generazione (terra, 10 generazioni) il costo di trasporto adimensionale E/(M·g·d) sta fra 15 e 160. È l'ordine misurato negli animali di ~0,1 g (alcune decine). Anche i 301 mm/s sono pagati (costo di trasporto 14,6): non è moto perpetuo.

**Che cosa emerge senza essere scritto.**

- **In acqua** i corpi sono lenti (Stokes e Archimede frenano). Conviene mordere: denti d'osso affilati mossi da muscoli inseriti sull'osso. Lo scheletro sale a metà del corpo.
- **Sulla terra** i corpi sono rapidi. Conviene fuggire: la cattura richiede v_predatore ≥ v_preda, la velocità annulla la predazione e i denti spariscono.
- **La corazza non compare.** Basta un elemento molle in superficie per essere vulnerabili, e mineralizzare tutto il corpo costa e appesantisce.

**Limiti dichiarati.**

- Le regole di cattura sono semplici: la velocità decide l'inseguimento, la pressione di Hertz decide il taglio.
- Il tetto di 24 elementi resta.
- Le corse sono a metà.

### Corpi più grandi (tetto 64 elementi) e andature

**Andatura misurata, non comandata.**

- Si misurano tre cose: il tempo in volo (nessun elemento sul suolo), la rotazione del corpo per distanza percorsa e la quota del baricentro.
- Le classi sono: fermo (< 0,1 mm/s); nuoto (in acqua, staccato dal fondo più del 5% del tempo, o baricentro oltre 3R); salto (in aria, in volo più del 5%); rotolamento (angolo > metà di quello del rotolamento senza slittamento); strisciamento.
- Le soglie sono di classificazione, non di fisica: dichiarate.

**Instabilità numerica che ha sterminato una popolazione.**

- In acqua, alla generazione 7, un corpo instabile (costo di trasporto 8·10²⁰) ha predato tutti: la popolazione si è estinta.
- Aggiunta una **guardia fisica**: la potenza meccanica specifica del muscolo non supera ~250 W/kg (Weis-Fogh e Alexander 1977; tetto 500, dichiarato), e nessun elemento supera 10 m/s. Oltre, il corpo è non vitale.
- **La causa dell'instabilità resta da trovare** (sospetto: convergenza dei vincoli rigidi d'osso nei corpi grandi).

**Risultati** (righe arrivate; terra dalla corsa senza guardia, in cui l'anomalia non era comparsa):

| | acqua g0 | acqua g6 | acqua g11 | terra g0 | terra g4 | terra g13 |
|---|---|---|---|---|---|---|
| elementi medi | 36 | 15 | 16 | 35 | 58 | 37 |
| frazione d'osso | 0,40 | 0,62 | 0,60 | 0,30 | 0,62 | 0,50 |
| frazione con denti | 0,38 | 0,98 | 0,98 | 0,22 | 0,00 | 0,12 |
| catture | 41 | 936 | 952 | 24 | 0 | 12 |
| andatura più frequente | fermo | nuoto (37) | nuoto (31) | fermo | salto | salto (17) |
| costo di trasporto del più veloce | 240 | 30 | 85 | 21 | 15 | 91 |

**Che cosa emerge senza essere scritto.**

- **In acqua: piccoli nuotatori con i denti.** I corpi restano piccoli (15–18 elementi) pur potendo arrivare a 64. Nuotano a scatti e mordono.
- **Sulla terra: grandi saltatori con lo scheletro.** I corpi crescono (35–64 elementi) e lo scheletro sale fino al 74%. Saltano; i denti spariscono perché la fuga vince.
- La differenza viene dalle leggi: in aria la gravità pesa tutta (serve rigidità per un corpo grande che salta), in acqua Archimede la annulla quasi e la resistenza viscosa penalizza i corpi grandi e lenti.

### La caccia al moto gratuito (dopo la correzione del muscolo)

Con il muscolo corretto (forza attiva ∝ attivazione) la guardia non scattava quasi più, ma sulla terra il più veloce aveva **costo di trasporto zero**: corpi che si muovevano senza lavoro. Diagnosi, passo per passo, con interruttori diagnostici in `corpi.js` (`DIAG`):

1. **Raddrizzatore: l'attrito sulle posizioni.** Spento, la velocità dei corpi passivi crollava di 100–1000 volte.
   - Sostituito con l'**attrito di Coulomb a livello di velocità** (Macklin et al. 2016), dissipativo per costruzione.
2. **Sorgente: corpi precompressi.** I legami nascevano con la lunghezza del momento; con la crescita le lunghezze a riposo diventavano incompatibili (dal 20% al 250%). Restava un serbatoio elastico di ~10⁻³ J che non trovava quiete.
   - Aggiunto il **rimodellamento a fine crescita** (rilassamento delle tensioni dei tessuti, viscoelasticità alla Maxwell, Fung 1993): ogni legame prende come lunghezza a riposo la distanza raggiunta.
3. **Sfere compenetrate.** Gli elementi dello stesso corpo potevano sovrapporsi, e il rimodellamento fissava legami fra sfere sovrapposte: il contatto le separava di scatto.
   - Aggiunti il **contatto solido dentro il corpo** (a ogni iterazione) e un **rilassamento statico** delle posizioni prima del rimodellamento.
   - Dopo: energia cinetica di un corpo di 64 elementi, isolato e partito da fermo, 6·10⁻¹⁷ J; appoggiato al suolo, 3·10⁻¹² J.
4. **Tentativi falliti, lasciati spenti e dichiarati:**
   - contatto anelastico per sottrazione della spinta (gonfiava l'attrito);
   - contatto anelastico per limite di velocità;
   - più iterazioni del risolutore (effetto non monotono: non era convergenza).

**Prove nuove** (dopo il fatto, dichiarato):

| # | Prova | Esito |
|---|---|---|
| 8 | corpo passivo di 24 elementi | v = 3,8·10⁻¹⁵ m/s |
| 12, prima forma | «v < 10⁻⁶ m/s» su 20 corpi passivi casuali | **attesa sbagliata**: un corpo passivo può cadere su un fianco. I 7 che si muovevano ancora perdevano tutti energia meccanica (Δ da −7,6·10⁻⁸ a −1,1·10⁻⁶ J, lavoro zero) |
| 12, legge giusta | un corpo passivo non guadagna energia meccanica: ΔE ≤ 10⁻¹² J | massimo 0: passa. Riscritta dopo aver visto i dati |

**Conseguenza.** I risultati sulla terra di questa sezione e delle precedenti vanno rifatti: le velocità erano in parte gonfiate dal moto gratuito.

## Seguito 3 — la terra: risultato o limite del modello? (8 dicembre)

### Fonti

- **Costo di trasporto della corsa.** Taylor, Heglund e Maloiy 1982 (JEB 97, 1): costo netto 0,533·M^−0,316 ml O₂ g⁻¹ h⁻¹ per km/h. Convertito con 20,1 J/ml dà **10,7·M^−0,316 J kg⁻¹ m⁻¹** [C da un valore R]. Full e Tu (1990, 1991) e Full 1991 estendono la stessa funzione a più di 150 animali con zampe, artropodi compresi [Va, da recensioni che li citano]. La primaria non è stata letta.
- **Nuoto.** Schmidt-Nielsen 1972 (Science 177, 222) è letto sul PDF: per una stessa massa il costo decresce da corsa a volo a nuoto, ma la retta del nuoto sta solo in figura (Fig. 1 e 4), senza coefficienti nel testo [V].
  - Per la corsa nei mammiferi il testo dà la pendenza −0,40.
  - I coefficienti del nuoto e del volo del rapporto esterno restano **non verificati** e non sono usati.
- **Disidratazione.** Le fonti sono elencate nella testata di `disidratazione()` in `evoluzione.js`: Maxwell, Ranz–Marshall, Massman per D_v, `vaporeSaturo` di leggi.js, Thorson 1955 per la perdita letale. Tutte [R], tranne `vaporeSaturo` che è codice del progetto.

### Che cosa è stato aggiunto (`src/vita/evoluzione.js`)

1. **`disidratazione()`.**
   - Un tessuto senza cuticola evapora come acqua libera.
   - Flusso J = 2π·s·Sh·D_v·Δc per elemento, con Sh di Ranz–Marshall che dipende dalla velocità.
   - Δc viene dalla pressione di vapore saturo del progetto e dall'umidità del luogo, `o.umidita`, che è **un ingresso**.
   - Tempo di sopravvivenza all'asciutto: t_d = f·m_acqua/J, con f in banda 0,3–0,5; si usa l'estremo favorevole.
   - Se la parte asciutta della generazione, `o.asciutto` (di suo tutta la generazione), supera t_d, l'individuo non lascia figli.
2. **La fascia intertidale non è inventata.** È `o.asciutto`, la parte fuori dall'acqua, e va presa dal ciclo delle maree o del bagnato del luogo (`maree.js` esiste: **aggancio** da cablare).
3. **`o.alBilancio`.** Un aggancio di sola misura: il bilancio di carbonio per individuo, cioè cibo, mantenimento, moto, predazione, perdite.
4. **Script `strumenti/vita/terra.mjs`.** Lancia acqua e terra con la configurazione delle prove e stampa i bilanci.

### Prove (tolleranze fissate prima; `test_vita_evoluzione.mjs`: 13 su 13 verdi, `test_vita_corpi.mjs` verde)

| # | Prova | Tolleranza | Esito |
|---|---|---|---|
| 13 | a v = 0 il flusso è la legge di Maxwell n·4π·s·D·Δc | 10⁻¹² | 0; t_d = 250–416 s a 25 °C e umidità 0,5 |
| 14 | con l'aria satura (U = 1) il flusso è 0 e una generazione sulla terra è identica a quella senza disidratazione | identità | ok |

### Esiti

Sono primi segnali, non conclusioni. Le scelte di calcolo sono dichiarate e non tarate:
- 20 fondatori;
- finestra di 10 s;
- popolazione al più 60;
- 12 generazioni;
- flussoArea 10⁻⁶ C-mol m⁻² s⁻¹, la configurazione delle prove.

1. **Senza disidratazione la terra NON si estingue.** Con 20 fondatori la popolazione sulla terra regge 12 generazioni (20 → 28 → 60 → 26 → 20 → 40 → … → 60). Il salto cresce da 3 a 36–40 individui su 60. Già alla generazione 0 sei individui su 11 hanno un bilancio positivo.
   - **L'estinzione alla prima generazione riportata il 7 dicembre dipendeva quindi dalla configurazione della corsa** (fondatori, flusso di cibo), che non è registrata nel repository. Non dipendeva dalla fisica corretta.
   - L'acqua, nella stessa configurazione, regge 12 generazioni con il nuoto in maggioranza (23–44 individui).
2. **Con la disidratazione la terra si estingue subito,** con umidità 0,5 e nessun bagnato: 11 individui con bocca su 11 sono disidratati alla generazione 0. È un risultato delle leggi, non un limite del modello: un tessuto bagnato di 1 mm perde l'acqua letale in 4–7 minuti, molto meno di una generazione. Per vivere sulla terra a questa taglia servono:
   - aria quasi satura;
   - un bagnato frequente: periodi asciutti più corti di t_d;
   - oppure una cuticola, che il genoma oggi non può fare.
3. **Il costo di trasporto simulato non è quello degli animali.**
   - Sulla terra il più economico (18,6 mg, 9,6 cm/s) costa **36 J kg⁻¹ m⁻¹**. La legge di Taylor a quella massa dà **≈ 335**: il modello è circa **9 volte più economico**.
   - Causa probabile: nel modello si paga solo il lavoro positivo del muscolo diviso per il rendimento. Manca il costo di **generare forza**, cioè sostenere il peso e le contrazioni isometriche (Kram e Taylor 1990, Nature 346, 265 [R]), che negli animali piccoli domina.
   - In acqua i nuotatori della generazione 0 costano ≈ 2·10³ J kg⁻¹ m⁻¹: il nuoto simulato è **più caro** della corsa simulata. Nella realtà è l'opposto (Schmidt-Nielsen 1972). Quindi oggi il modello favorisce la terra per un difetto energetico, non per la fisica.

### Che cosa resta

- **Il costo di generare forza.** Va aggiunto al muscolo con una legge misurata: costo isometrico per tipo di fibra (Crow e Kushmerick 1982, da leggere); il costo ∝ peso/tempo di contatto (Kram e Taylor 1990). Poi va rifatto il confronto con la legge di Taylor.
- **I coefficienti del nuoto da una primaria** (Videler 1993; Videler e Nolet 1990) per il confronto in acqua.
- **Gli agganci:** l'umidità e il ciclo del bagnato del luogo, da `meteo.js` e `maree.js`.
- **Un gene di cuticola** con la resistenza all'evaporazione misurata (Hadley 1994, da leggere). Senza, la terra asciutta resta inabitabile per corpi di 1 mm, ed è giusto così.
- **Corse più lunghe** (40 generazioni) e più indirizzi, prima di trarre conclusioni.

## Costo isometrico del muscolo e costi di trasporto (8 dicembre)

- **Che cosa è stato aggiunto** (`src/vita/corpi.js`, `LEGGI.costoIsometrico`): tenere una forza ora costa anche senza lavoro, in proporzione ad attivazione e volume del muscolo.
  - Banda 15–140 W/kg a piena attivazione (Crow e Kushmerick 1982, come riportati dal rapporto esterno; **primaria non letta**: Nature, JEB e il PDF di PMC non sono raggiungibili da qui).
  - Valore usato: il centro geometrico della banda, 46 W/kg (**scelta dichiarata**).
  - Prova: il costo vale esattamente q·ρ·V·∫a dt (scarto 10⁻¹²).
- **Effetto sui costi di trasporto adimensionali, P/(M·g·v).** Una generazione, 20 fondatori, `strumenti/vita/terra.mjs`.
  - **Terra:** il più economico vale 70, cioè ≈ 690 J/(kg·m), a 18,6 mg. La legge di Taylor dà circa 335 (valore riportato a memoria, non letto). Prima della correzione il costo era circa 9 volte sotto la legge; ora è circa 2 volte sopra. La direzione è giusta, l'entità va verificata sulla primaria.
  - **Acqua:** il più economico vale ancora 1754: nuotare costa ~25 volte più che camminare, l'opposto della realtà. Il costo isometrico non è la causa. I nuotatori vanno a 10⁻⁴–10⁻³ m/s, cioè la **spinta** è troppo debole.
- **Causa probabile in acqua:** le facce danno solo la pressione quadratica normale. Mancano la **massa aggiunta** (Lighthill 1971) e la forza circolatoria delle pinne (Sane e Dickinson 2002). È la prossima correzione del fluido, da fare con le fonti lette.

## Resistenza viscosa delle facce e il confronto con i copepodi (8 dicembre)

- **Dato misurato, letto sulla fonte:** la velocità di crociera dei copepodi vale v = 10^0,38·L^0,93 mm/s, con L in mm (Kiørboe et al. 2010, J. R. Soc. Interface, fig. 5, r² = 0,85) [V].
  - Per L = 4 mm fa ≈ 8,6 mm/s, a Re ≈ 30.
  - Nella stessa fonte, lo sforzo di propulsione b = F/(πR²) vale 101 ± 40 N/m² e il C_D di una sfera è 24/Re + 5/√Re + 0,4 (eq. 2.5).
- **Correzione al fluido** (`src/vita/corpi.js`, `forzaFaccia`): alla pressione quadratica ora si somma il termine viscoso esatto di un disco di piatto, 16·μ·a·U (Oberbeck; Lamb §339), con a il raggio del disco di pari area. Prova: Stokes a Re → 0 entro 10⁻³ (1,000008); quadratica ad alto Re entro il 2% (1,0001).
- **Effetto su una generazione: quasi nullo.**
  - I nuotatori vanno a 0,2–0,5 mm/s, contro i ~8 mm/s della legge dei copepodi a pari lunghezza.
  - Ma la generazione 0 è fatta di **fondatori casuali**, non evoluti: il confronto onesto si fa con nuotatori **selezionati** per molte generazioni.
- **Prossimo passo:** misurare v contro la legge di Kiørboe sui migliori nuotatori dopo ≥ 20 generazioni, con più semi. Solo se il difetto resta si cerca la causa nel motore: frequenza e ampiezza del battito, contrazione massima 0,3, rapporto fra pinna e corpo.

## Curva forza–velocità di Hill e potenza dei muscoli (8 dicembre)

Corsa in acqua: 20 generazioni, 40 fondatori, un seme. È deterministica e si ripete uguale.

- **Prima della correzione.** I migliori nuotatori raggiungevano la legge dei copepodi: v/v_legge = 0,13–1,6, con L ≈ 8 mm e v fino a 26 mm/s. Ma lo facevano con una potenza meccanica specifica di **1100–1500 W/kg**, contro circa 400 nei muscoli veri (Askew e Marsh 2001 [R]).
- **La causa.** Il muscolo aveva un limite di velocità, ma la forza non calava con la velocità: mancava la curva forza–velocità. La potenza poteva arrivare a σ·v_max/ρ ≈ 2800 W/kg.
- **La correzione** (`src/vita/corpi.js`). Curva di Hill (1938) f_V = (1 − u)/(1 + u/k), con k = a/F₀ = 0,25 (banda 0,15–0,35).
  - È **implicita**: u è l'accorciamento già avvenuto nel passo, aggiornato a ogni iterazione.
  - La prima versione esplicita, con u preso dal passo precedente, lasciava passare 12 214 W/kg, perché un muscolo rigido scatta in un solo passo.
  - Prova nuova: potenza ≤ 1,05 × il massimo della curva (≈ 270 W/kg con σ = 0,3 MPa e v_max = 10 L/s). Esito: verde.
- **Dopo la correzione.** La potenza è realistica (15–139 W/kg), ma i nuotatori selezionati vanno a **0,46–0,67 mm/s**, cioè **4–5%** della legge dei copepodi a pari lunghezza.
  - Quindi il raggiungimento della legge di prima veniva da una potenza impossibile.
  - **Il difetto vero è il rendimento della propulsione**, circa 20 volte sotto.
- **Cause da studiare,** senza tarare nulla:
  - le «zampe» sono elementi di 1 mm (le zampe dei copepodi sono di 0,1–0,5 mm e battono a decine di Hz);
  - v_max = 10 L/s può essere basso per i muscoli dei crostacei: è da leggere sulle fonti;
  - la contrazione massima di 0,3;
  - 20 generazioni potrebbero non bastare.

## Schermo idrodinamico fra le sfere (9 dicembre)

- **La semplificazione trovata.** Ogni sfera pagava la resistenza come se fosse sola. In un corpo di N sfere le vicine si schermano: un doppietto a contatto che va lungo l'asse sente ciascuna sfera a 0,645 della resistenza isolata (Stimson e Jeffery 1926).
- **Correzione** (`schermo()` in `corpi.js`).
  - Fattori λ_i dalla geometria con il tensore di Rotne–Prager–Yamakawa, per la traslazione del corpo. Il sistema (C⁻¹ + T)F = U si risolve con gradienti coniugati, mediando sulle tre direzioni. La resistenza resta implicita, ×λ_i.
  - Doppietto: λ = 0,670 (media fra 0,615 lungo l'asse e 0,696 di traverso), entro il 5% di 0,645.
  - La prima versione, esplicita con u di un passo prima, **divergeva** nei grumi compatti (la somma delle influenze supera 1) e faceva fallire la prova «corpo passivo». Sostituita.
  - **Limite:** è lo schermo del corpo che trasla, non quello fra parti in moto relativo.
- **Esito** (20 generazioni, 40 fondatori, un seme): con muscoli realistici (18–114 W/kg) i migliori nuotatori vanno a **0,9–1,6 mm/s**, cioè all'**8–14% della legge dei copepodi**. Prima erano al 4–5%: la correzione triplica la velocità. Il divario rimanente è ~7–12 volte.
- **Prossimo:**
  - lo schermo fra le parti in moto relativo, cioè la soluzione accoppiata completa;
  - le appendici che si piegano nel colpo di ritorno;
  - le proporzioni pinna/corpo.

  Queste e altre domande sono nel prompt di ricerca dato all'utente.

## Fonti lette (9 dicembre): leggi dei copepodi e un difetto di struttura

- **Svetlichny, Larsen e Kiørboe 2020, Fluids 5, 68**, letto sul PDF in `fonti/fluids-05-00068.pdf`, fig. 5, 37 specie di calanoidi, L in cm:
  - velocità di crociera U = 13,4·L^1,4 cm/s (R² 0,69);
  - frequenza delle appendici della testa F = 16,0·L^−0,53 Hz (R² 0,59);
  - passo per battito S = 2,03·L^1,36 cm (R² 0,73);
  - fuga U_max = 194,9·L^0,66 cm/s (R² 0,87).

  Le forze di propulsione scalano come L^2–3 e la potenza come L³. Il costo di trasporto dei salti è 3–7 volte quello della crociera. Le specie misurate arrivano a L ≈ 2,7 mm: **i nostri nuotatori (5–9 mm) sono fuori dal loro intervallo**, quindi il confronto deve usare animali di quella taglia. La potenza dei muscoli dei copepodi è «estrema per gli animali, insetti in volo compresi» (pag. con fig. 3).
- **DIFETTO DI STRUTTURA nel motore.** L'attivazione dei muscoli (`l.att`) è lo stato g[3] della **rete genica**, ricalcolato a mappa discreta ogni `ogni` = 10 passi (0,02 s), **senza costante di tempo**.
  - La frequenza massima di battito è quindi fissata dal passo numerico (~25 Hz al più), non dalla fisiologia.
  - Geni (minuti–ore) e controllo motorio (ms) sono nella stessa rete.
  - **Correzione prevista:** uno strato neurale separato, con un generatore di ritmo (CPG) e costanti di tempo misurate di neuroni e attivazione e disattivazione del muscolo, integrato al passo della fisica. La rete genica resta per lo sviluppo e per i parametri del generatore. Le costanti vanno lette (attivazione muscolare di crostacei e insetti: Josephson; Stokes 1994 per *Carcinus*).

## Muscolo dalle fonti caricate (9 dicembre)

- **Dall'indice delle fonti** (`fonti/INDICE.md`): Barclay e Curtin 2023, tab. 2, una riga sola per coerenza, muscolo veloce di topo (EDL, 30 °C):
  - F₀ = 193 kPa (prima 300);
  - v_max = 8,9 L/s (prima 10);
  - a/F₀ = 0,47 (prima 0,25);
  - rendimento meccanico 30% (prima 25%);
  - calore isometrico 195 W/kg (prima 46, banda non letta).

  Prove di corpi ed evoluzione verdi. **La scelta per gruppo e per temperatura (Q₁₀) resta da fare.**
- **Piegamento delle appendici nel ritorno: misurato, non applicato.** Krill: area 10 contro 5 mm² (Alben 2010). Gamberetto: resistenza del ritorno −30…−76% con rami flessibili, e rigidezza 1,7 volte maggiore nel verso del colpo (Tack 2025).
  - Le nostre facce sono interfacce fra elementi del corpo, non lamine: un'asimmetria messa lì sarebbe un trucco senza anatomia.
  - **Servono appendici vere** (aste o lamine flessibili con rigidezza anisotropa). È la domanda sulla rappresentazione del corpo nel prompt di ricerca.
- **Articolazioni:** k = 0,3–1,0 nell'indice osteogenico OI = Σ(σ_s + k·σ_h), «trovato per tentativi» (Carter e Wong 2003, pag. 6). È una banda, non un valore. Il 16a va provato agli estremi: prossimo passo.

## Worker paralleli (8 dicembre; seguito 4 della CONSEGNA)

- **Purezza verificata.** `prestazione(o, gen)` costruisce un mondo suo e prende i numeri casuali da `serie(indirizzo, 'vita/…')`. Lo stato di modulo è fatto di cache deterministiche (`eventi.js`, `leggi.js`) e delle bandiere `DIAG` di `corpi.js`, che si copiano nel worker a ogni genoma.
- **Uso.** `await evolvi(o, { …, worker: true })` usa `os.availableParallelism() − 1` worker (`worker: n` per sceglierne n) e restituisce una Promise della stessa storia. Senza `worker` nulla cambia: `evolvi` resta sincrono.
  - Un solo corpo dell'evoluzione (il generatore `generazioniDi`) per i due modi: cambia solo chi calcola le prestazioni.
  - `alPrestazione` e `alNonVitale` restano nel thread principale e si chiamano dopo, nell'ordine della popolazione, con gli stessi argomenti. `dopoSviluppo` agisce dentro `prestazione()`: con i worker è un errore dichiarato.
  - Worker: `src/vita/prestazione.worker.js`.
- **Prova** (`test/test_vita_worker.mjs`, soglia 0 fissata prima): storia e argomenti delle callback **identici bit per bit** fra serie e parallelo (3 generazioni, popolazione 20/41/32, finestra 10 s, 93 prestazioni). Verde.
- **Misura** (i7-1165G7: 4 core fisici, 8 logici; 7 worker): **54,7 s per generazione in serie, 30,6 s in parallelo: ×1,79.**
  - Il tetto viene dai 4 core fisici e dallo sbilanciamento: un genoma costa da 0,0 a 5,2 s (corpi da 1 a 24 elementi), e con 20 genomi il più lento è un quinto della generazione.
  - Con popolazioni più grandi lo sbilanciamento pesa meno; su una macchina con più core fisici il guadagno cresce.

## Controlli nulli e semi multipli (8 dicembre)

Un risultato evolutivo vale solo se si ripete su più semi e se **non** compare anche senza selezione (metodo di flywire-fly-lab: ogni effetto contro un controllo nullo).

- **`o.selezione = false`** in `evolvi()`: ogni individuo riceve la prole attesa **media** della generazione invece della propria. Stesse mutazioni e stesse serie casuali; il successo non dipende più dal corpo. Ciò che compare anche così è deriva. Senza l'opzione, o con `true`, la storia è identica a prima.
- **`src/vita/controlli.js`**: `confronta(o, opzioni, { semi })` fa girare i due bracci su semi presi in fila (`<indirizzo>/seme k`) e confronta l'ultima generazione con la t di Welch (Welch 1947). Il criterio |t| ≥ 2 è una soglia di **diagnosi** dichiarata, non di fisica; con pochi semi va letto con prudenza. `tabella()` dà la tabella per i dossier.
- **Prova** (`test/test_vita_controlli.mjs`, soglie fissate prima): Welch come a mano (1e-12); `selezione: true` identica bit per bit al comportamento di prima; senza selezione la storia cambia; `confronta` su 2 semi dà un verdetto per ogni metrica. Verde (circa 1,5 minuti).
- **Da rifare con questo controllo**: i risultati già dichiarati come primi segnali (denti e predazione, nuotatori con i nervi del 19, meno osso in acqua del 15), con almeno 5 semi per braccio.

### Primo confronto (acqua, 5 semi per braccio, 6 generazioni, popolazione iniziale 16, finestra 3 s, worker)

Indirizzo `cosmo 1/controlli/acqua/seme 0…4`; 12,5 minuti in tutto. Ultima generazione, media ± ds:

| metrica | con selezione | senza selezione | t di Welch | verdetto |
|---|---|---|---|---|
| v media (mm/s) | 2,21 ± 1,45 | 0,70 ± 0,64 | 2,14 | selezione |
| v massima (mm/s) | 20 ± 16 | 4,1 ± 2,8 | 2,15 | selezione |
| elementi | 8,0 ± 2,2 | 9,0 ± 4,3 | −0,44 | non distinguibile |
| osso (frazione) | 0,29 ± 0,08 | 0,27 ± 0,11 | 0,30 | non distinguibile |
| denti | 0,47 ± 0,26 | 0,34 ± 0,18 | 0,89 | non distinguibile |
| catture | 300 ± 218 | 205 ± 183 | 0,74 | non distinguibile |

- **La velocità è selezionata**: circa 3 volte la deriva, |t| appena sopra 2 con 5 semi, quindi da confermare con più semi o più generazioni.
- **Denti, osso, taglia e catture non si distinguono dalla deriva** in 6 generazioni. Le tendenze su denti e osso viste finora (12, 15) non vanno quindi lette come adattamenti finché un confronto più lungo non le separa.

- **Cicli caldi senza vettori temporanei (stesso giorno).** In `corpi.js` (legami, contatti interni, facce, viscosità, schermo) e nella GRN di `evoluzione.js` le operazioni sono le stesse, nello stesso ordine, ma a scalari. Ai contatti interni si aggiunge un filtro: se |Δx|, |Δy| o |Δz| ≥ somma dei raggi la coppia si salta, perché `hypot` non è mai minore della componente più grande.
  - **Identità:** 32 prestazioni (16 in acqua, 16 in aria, stato del corpo compreso) danno lo stesso JSON, byte per byte, prima e dopo.
  - **Misura:** una prestazione da 24 elementi passa da 5,97 a 3,06 s. La generazione in serie da 54,7 a 24,3 s; con 7 worker 14,9 s. In tutto 54,7 → 14,9 s, ×3,7. Restano calde le chiamate a `Math.hypot`, che non si toccano senza cambiare i bit.
  - **Prove:** worker, evoluzione, corpi, nervi, tessuti e rimodella_corpi verdi. `test_vita_rimodella` ha 5 rossi (R1, R2, R4, R5, R4 crescita), **identici sul codice di prima**: preesistenti, non nati qui.

## Fluido inerziale: massa aggiunta e portanza (8 dicembre; dietro `DIAG.fluidoInerziale`, spento di norma)

- **Fonti:** MuJoCo, `doc/computation/fluid.rst` e `engine_passive.c` (`mj_addedMassForces`, `mj_viscousForces`; Apache-2.0); Lamb 1932 (§92 sfera ½ρV, §108 disco (8/3)ρa³); Andersen, Pesavento e Wang 2005 (portanza); Maxey e Riley 1983 (massa aggiunta anche a basso Re). BAAIWorm (`Worm.cpp` 859–1004) **scartato**: usa una tabella C_L(α) scritta a mano e taglia le forze a 10³ N.
- **Che cosa fa (`corpi.js`):**
  - sfere: m + ½ρV nell'inerzia (velocità, vincoli, proiezioni di conservazione), non nel peso;
  - facce (disco di pari area): forza giroscopica −ρ·m_A·(n̂·v)·ṅ **con la sua coppia** ρ·m_A·(n̂·v)·(n̂×v), distribuita sui vertici a somma nulla; ṅ dalle velocità dei vertici, senza stato;
  - portanza C_K·ρ·A·(c/U)·(c·v − U²·n̂), perpendicolare a v. **C_K: banda 0–1** (0 a Re ≪ 1; ~1 a Re ~ 10³).
  - Il termine in accelerazione delle facce (−m_A·dv/dt) è omesso, come in MuJoCo. `contatti()` fra corpi usa ancora la massa nuda.
- **Prova** (`test/test_vita_fluido.mjs`, soglie fissate prima, verde): accelerazione iniziale della sfera = (ρV−m)g/(m+½ρV) entro 10⁻⁶ (scarto 2·10⁻⁷); nel vuoto acceso e spento identici bit per bit, baricentro fermo (8·10⁻¹⁵ m); portanza ⊥ v; corpo passivo che non crea energia. Spento, 32 prestazioni identiche byte per byte a prima.
- **Errore trovato e corretto.** La prima versione aveva la forza giroscopica senza la coppia: in Kirchhoff le due insieme non fanno lavoro, la forza da sola crea energia. Ne uscivano «rotolanti» a 3,3 volte la legge.
- **Misura** (`strumenti/vita/nuotatori_fluido.mjs`, 6 generazioni, `cosmo 1/seguito 3/acqua`, worker; rapporto con v = 10^0,38·L^0,93 mm/s, L = 2R, ultima generazione):

  | fluido | mediano | migliori |
  |---|---|---|
  | spento | 0,06 | 0,90; 0,81; 0,74 (nuoto) |
  | acceso, C_K = 0 | 0,05 | **1,68** (L 6,0 mm, 21 mm/s); 1,15; 0,77 (nuoto) |
  | acceso, C_K = 1 | 0,01 | 3,29; 3,27; 2,75 (rotolamento); 1,25 (nuoto) |

  - Con la sola massa aggiunta il migliore nuotatore sale da 0,90 a 1,68 della legge.
  - A C_K = 1 vincono di nuovo i rotolanti a 38 mm/s (Re delle facce ~50). Il corpo passivo non crea energia, ma **il bilancio energetico dei rotolanti va controllato** prima di crederci: C_K = 1 è l'estremo alto della banda a quel Re.
  - Il fluido acceso costa ~2,5 volte in tempo (100 s contro 40 per 6 generazioni).

## Chemiotassi (9 dicembre; opzione `o.chemiotassi`, spenta di norma)

- **Fonti:** Berg e Brown 1972 (il senso è temporale, d(ln C)/dt); Block, Segall e Berg 1982 (memoria del confronto 1–4 s: **τ_c = 1 s, dichiarato**); Berg 1993 (campo di una sorgente sul fondo, C = Q/(2πD·r)); Clark e Evans 1954 (distanza media dal vicino 1/(2√N)).
- **Che cosa fa (`evoluzione.js`):**
  - un ingresso in più alla GRN, τ_c·d(ln C)/dt per elemento: in ln C, Q e D si elidono, quindi nessun numero del cibo entra nel segnale. I genomi diventano lunghi NG·(NI+1). I neuroni lo ricevono solo attraverso i geni che la GRN regola (spinta tonica e gli altri): **un ingresso diretto ai neuroni richiede un gene nuovo, non fatto**;
  - nella finestra di `prestazione()` la sorgente sta al centro del mondo (convenzione: il punto di partenza viene già dalla serie). Si misura la deriva sul piano v_c e il **controllo nullo** v_c,0: la stessa distanza percorsa in direzione a caso, media esatta su 360 direzioni. Andando dritti a caso ci si allontana in media (|r₀ + d| ≥ r₀);
  - nel bilancio di `evolvi()`, accanto a 2R·v·n, c'è l'incontro diretto 2·max(0, v_c − v_c,0)·√(n·q): l'apporto diventa a·n + b·√n + cadute, risolto in forma chiusa in √n.
- **Prova** (`test/test_vita_chemiotassi.mjs`, verde): spenta, genomi di NGEN2 e storia senza grandezze nuove; prestazioni ed `evolvi` identici byte per byte a prima. Accesa, il bilancio si chiude entro 10⁻⁹ (2·10⁻¹⁶).
- **Misura** (`strumenti/vita/chemiotassi.mjs`, 8 generazioni, `cosmo 1/seguito 3/acqua`, 76 s con i worker):
  - la deriva grezza è negativa (fino a −1,2 mm/s), ma il nullo la spiega quasi tutta;
  - **la deriva oltre il caso vale in media da −0,03 a +0,09 mm/s, senza tendenza.** Il massimo individuale sale a 1,6 mm/s, ma è una sola traiettoria: può essere caso.
  - **Nessuna prova, per ora, che la chemiotassi emerga.** Servono più generazioni, più semi e il nullo per individuo su più partenze (o una finestra più lunga).
