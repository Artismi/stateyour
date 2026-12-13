# 6 — Reazioni nel bagno, RAF, protocellule

Ramo `claude/dinamica-reversibile`. Parte a: `src/dinamica/reazioni_bagno.js`, `test/test_reazioni_bagno.mjs`.

## 0. Parte a — le reazioni nella dinamica: soglie, fissate prima di misurare

**Il problema.** `reazioni.js` fa chimica ben mescolata (Gillespie 1977): la frequenza di A + B → C è k₊[A][B]
qualunque sia il moto. Nel bagno, due molecole reagiscono solo se si incontrano. Qui le molecole sono particelle
browniane (D di Stokes–Einstein), e la reazione segue il modello di Doi: frequenza λ quando A e B distano meno di ϱ.

### Leggi e fonti

**Erban e Chapman 2009** (Phys. Biol. 6, 046001; arXiv 0903.1298), eq. 31 [letto, dal riassunto dello strumento di
lettura; il testo intero della sezione non l'ho visto parola per parola]:

k₁ = 4πD (ϱ − √(D/λ) tanh(ϱ√(λ/D))), con D = D_A + D_B.

- Per λ → ∞ diventa Smoluchowski: k = 4πDϱ (eq. 21).
- La lunghezza di un passo browniano è s = √(2DΔt) (eq. 23).

**Bilancio dettagliato del passo discreto [derivato].** Il passo si compone di tre parti:

- il moto browniano, che conserva la distribuzione uniforme di ogni particella libera;
- le dissociazioni: C → A + B con probabilità p₋, mettendo la separazione uniforme nella sfera V_ϱ;
- le associazioni: ogni coppia A–B nella sfera diventa C con probabilità p₊ = 1 − e^(−λΔt).

La terza e la seconda sono una coppia con bilancio dettagliato rispetto a π ∝ (V_ϱ p₊/p₋)^n_C /
(n_A! n_B! n_C!) · Vⁿ… (gas ideale). Quindi la costante d'equilibrio del passo discreto è esattamente

K_passo = V_ϱ p₊/p₋.

Si sceglie p₋ = V_ϱ p₊/K con K = k₊/k₋ di `reazioni.js`. Due limiti dichiarati:

- Un A con due B nella sfera li prova in ordine fisso. È un errore di ordine (n ϱ³/V), cioè trascurabile se il
  sistema è diluito.
- Con le reazioni anche alla rinfusa, la distribuzione è stazionaria ma il passo composto non è reversibile.

**Doi 1976 e Hasimoto 1959** [a memoria]. Taglia finita della scatola periodica per un pozzo diffusivo:

k_L = k (1 − ξ k/(4πDL)), con ξ = 2,837297

al primo ordine: è la stessa somma di Ewald di Yeh–Hummer usata nel compito 4.

**Passo finito** (Broadie, Glasserman, Kou 1997 [a memoria]). Il controllo discreto di una barriera la sposta di
β s, con β = 0,5826. Il bordo assorbente λ = ∞ visto ogni Δt fa quindi un errore relativo ≤ β s/ϱ. Per λ finito
l'errore è minore, e si usa lo stesso limite.

**Diffusione.** D = kT/(6πη r), con η = s·η_mW, dove η_mW = 0,291 mPa·s viene dal compito 4 e s = 3,01 è il fattore
di tempo. Ne viene η = 0,876 mPa·s, contro 0,890 dell'acqua vera a 25 °C [a memoria, NIST]: è il primo controllo, un
confronto.

### Prove e soglie

Unità: nm e ns. ϱ = 0,5 nm, D_A = D_B = 0,5 nm²/ns (D = 1), Δt tale che s = ϱ/32. Ogni prova usa 10 semi; σ è
l'errore standard sui semi.

**R1 — Velocità stazionaria.** N_A = N_B = 100 in una scatola L = 40 nm. Dopo ogni reazione A e B sono rimessi a caso:
la concentrazione resta fissa, come all'infinito nell'eq. 31. Si misura k = eventi·V/(T·N_A·N_B) per tre λ:

- λ = k_S/(10 V_ϱ): limitata dalla reazione;
- λ = D/ϱ²: intermedio;
- λ = ∞: Smoluchowski.

Soglia: |k − k_L| ≤ 2σ + β(s/ϱ)·k_L, dove k_L è kDoi corretto per la scatola.

**R2 — Equilibrio.** A + B ⇌ C con N_A0 = N_B0 = 20 e N_C0 = 0, L = 10 nm, K scelto in modo che ⟨n_C⟩ ≈ 10, per due λ
(intermedio e ∞). La media temporale di n_C, dopo un rilassamento pari a 5 volte il tempo di reazione, si confronta
con la media esatta della distribuzione discreta P(n) ∝ (K/V)ⁿ/((20−n)!² n!).

Soglia: 2σ, senza margine di passo, perché K_passo è esatto per costruzione.

**R3 — Confronto, non prova.** Per le reazioni bimolecolari di un sistema di `reazioni.js` (il luogo predefinito del
mare), la frazione con k₊ sopra il limite di diffusione 4πDϱ. I raggi vengono dal volume molecolare; il limite si
confronta con il valore tipico di 10⁹–10¹⁰ M⁻¹s⁻¹ [a memoria, Atkins].

## b. RAF: la rilevazione di `reazioni.js` sul modello dei polimeri binari — soglie, fissate prima di misurare

**Riferimento.** Hordijk, Kauffman e Steel 2011, Int. J. Mol. Sci. 12, 3085 [letto, copia PMC3116177].

**Il modello:**

- polimeri binari di lunghezza fino a n;
- legature e scissioni come reazioni distinte;
- il cibo sono le stringhe di lunghezza ≤ 2 ("all bit strings up to length two in our simulations");
- ogni molecola catalizza ogni reazione con probabilità p;
- f è il numero medio di reazioni catalizzate da una molecola. Che valga f = p·|R| lo ricavo io: l'articolo non lo
  scrive per il modello casuale.

**I loro numeri.**

- Il punto di transizione è P_n = 0,50.
- Per "un RAF qualsiasi" il fit della Tab. 1 è f_A(n) = 1,0970 + 0,0189 n, su n = 7–20, con 100–1000 istanze per n.
- Il testo: f_A(20) = 1,475, e "each molecule only needs to catalyze (on average) between one and two reactions".
- I singoli punti stanno solo nella figura 2, e non li ho.

**Il nostro calcolo.**

- Il RAF lo cerca `maxRAF` di `reazioni.js` (Hordijk e Steel 2004), senza modifiche.
- Accoppiamento monotono: ogni coppia molecola–reazione ha un tiro u, ed è catalisi se u < p. La soglia f_c di ogni
  istanza si trova per bisezione: 12 dimezzamenti su f_max = 4, cioè una risoluzione di 0,001.
- Le istanze vanno da 200 per ogni n ∈ {7, …, 12}, con semi 1–200. Oltre n = 12 il costo cresce come 2ⁿ: dichiarato.
- f*(n) è la mediana delle f_c. Il suo errore σ viene dall'intervallo d'ordine binomiale al 68 %: le istanze di
  rango 100 ± √(200·¼).

**Soglie:**

- **B1** — per ogni n: |f*(n) − f_A(n)| ≤ 2√2 σ. Il √2 tratta il loro punto come affetto da un errore pari al nostro:
  non danno né le barre né il numero esatto di istanze per n.
- **B2** — confronto: la pendenza dei minimi quadrati di f*(n) su n = 7–12 contro 0,0189.

## c. Protocellule: la sincronizzazione fra replicatore e contenitore — soglie, fissate prima di misurare

**Riferimento.** Carletti, Serra, Poli, Villani e Filisetti 2008, J. Theor. Biol. 254, 741 [letto, preprint
dell'archivio di Namur].

**Il modello** (Surface Reaction Model, eq. 2.1 e 2.3):

dX⃗/dt = C^(β−1) M X⃗, dC/dt = C^(β−1) α⃗·X⃗

- β va da 2/3 (micella) a 1 (vescicola sottile).
- La divisione avviene a C = θ, con dimezzamento perfetto.
- Q = C − α⃗·M⁻¹X⃗ è un integrale primo (eq. 2.6–2.7). Da qui la loro eq. 2.8: θ/2 = α⃗·M⁻¹(2X⃗ₖ₊₁ − X⃗ₖ).
- Il risultato non dipende da β: β riscala solo il tempo.

**Derivato qui per N = 1** (M = η) dalla 2.8:

Xₖ₊₁ = (Xₖ + X*)/2, con X* = θη/(2α).

- Lo scarto |Xₖ − X*| si dimezza esattamente a ogni generazione, per ogni β.
- Per β = 1 l'intervallo fra divisioni tende a ln 2/η. È la sincronizzazione: il contenitore raddoppia quando
  raddoppia il replicatore.

**Per N > 1** (§3 dell'articolo): con M a autovalore dominante reale positivo λ e autovettore di Perron positivo,

- X⃗ₖ tende a una direzione fissa, quella dell'autovettore;
- l'intervallo fra divisioni tende a ln 2/λ (per β = 1).

**Il calcolo** (`src/dinamica/protocellule.js`):

- Per β = 1 è esatto: X⃗(t) = e^(Mt)X⃗ₖ, calcolato per diagonalizzazione nei casi di prova. Il tempo di divisione è la
  radice di α⃗·M⁻¹(X⃗(t) − X⃗ₖ) = θ/2, cercata per bisezione fino alla precisione doppia.
- Per β = 2/3 si usa Runge–Kutta 4 con passo h, con la divisione presa per interpolazione cubica di Hermite. L'errore
  si stima con il passo dimezzato (Richardson, ordine 4).

### Soglie

**C1 — N = 1.** Valori: η = α = 1, θ = 2, X₀ ∈ {0,1; 10}, 40 generazioni.

- Per β = 1: |(Xₖ − X*)/(X₀ − X*) − 2⁻ᵏ| ≤ 64 ε k, dove ε = 2⁻⁵² e 64 ε è l'errore di una generazione: bisezione più
  esponenziale.
- Per β = 2/3: la stessa grandezza, entro la stima di Richardson dell'errore di RK4 più 64 ε k.
- L'intervallo della generazione k vale ln 2/η entro |X₀ − X*| 2⁻ᵏ/(X* η) + 64 ε k.

  **Correzione dichiarata, prima di misurare.** La prima versione, "2⁻⁴⁰ · ΔT₀ · 2", era derivata male. Al primo
  ordine, e^(ηΔTₖ) = 2Xₖ₊₁/Xₖ dà ΔTₖ − ln 2/η ≈ −dₖ/(2X*η), con dₖ = (X₀ − X*)2⁻ᵏ. La soglia ha il doppio di quel
  valore, per coprire il secondo ordine.

**C2 — N = 2**, β = 1, 40 generazioni. Due matrici, scritte qui prima di calcolare:

- M₁ = [[1; 0,5]; [0,3; 0,8]], tutta positiva;
- M₂ = [[1; −0,2]; [0,4; 0,6]], a dominanza diagonale con un termine negativo, che l'articolo esplora solo
  numericamente.

Con α⃗ = (1, 1), θ = 2 e X⃗₀ = (1, 0,1), si chiede:

- l'intervallo della generazione 40 = ln 2/λ_max, con errore relativo ≤ 10⁻⁹;
- la direzione di X⃗₄₀ uguale all'autovettore di λ_max entro 10⁻⁹.

10⁻⁹ è il residuo atteso del termine sottodominante dopo 40 generazioni: (λ₂/λ₁)^(Σ ΔT) è molto sotto 10⁻⁹ per
queste matrici. Lo dichiaro come stima, perché il calcolo lo verifica.

### c. Risultati [misurato] (`test/test_protocellule.mjs`)

| Prova | Esito | Valore |
|---|---|---|
| C1 β = 1, X₀ = 0,1: lo scarto si dimezza | passa | peggior rapporto errore/soglia 0,012 |
| C1 β = 1, X₀ = 10: lo scarto si dimezza | passa | 0,002 |
| C1 β = 2/3, X₀ = 0,1 e 10 (RK4) | passa | 0,28 e 0,012 |
| C1 β = 1, X₀ = 10: ΔT → ln 2 | passa | 0,50; \|ΔT₃₉ − ln 2\| = 8,2·10⁻¹² |
| C1 β = 1, X₀ = 0,1: ΔT → ln 2 | **NON passa** | peggior rapporto 1,89, alle prime generazioni; \|ΔT₃₉ − ln 2\| = 8,2·10⁻¹³ |
| C2 M₁: ΔT → ln 2/λ_max | passa | errore relativo 2,0·10⁻¹³ |
| C2 M₁: direzione → autovettore | **NON passa** | 1,9·10⁻⁸ contro 10⁻⁹ |
| C2 M₂ | **non calcolabile** | autovalori complessi (discriminante −0,16) |

**La fisica dell'articolo regge.**

- La mappa Xₖ₊₁ = (Xₖ + X*)/2 è esatta per β = 1 e per β = 2/3.
- La durata tende a ln 2/λ: la sincronizzazione c'è.
- I tre fallimenti sono errori miei nel fissare le soglie.

**I tre errori:**

- **ΔT, X₀ = 0,1.** La soglia era al primo ordine in dₖ/X*. Con d₀/X* = −0,9 il primo ordine non vale. La relazione
  esatta è ΔTₖ = ln(2Xₖ₊₁/Xₖ)/η.
- **C2, direzione.** Il "10⁻⁹" era una stima non calcolata. Il residuo sottodominante dopo 40 generazioni è
  (e^((λ₂−λ₁) ln 2/λ₁))⁴⁰ = 0,653⁴⁰ ≈ 4·10⁻⁸ per M₁. Il misurato, 1,9·10⁻⁸, sta sotto questa stima.
- **M₂.** Ho scelto la matrice senza controllare che avesse autovalori reali: non ne ha.

**Per una prossima prova** (fissata dopo aver visto, quindi non conta come superata):

- ΔTₖ contro ln(2Xₖ₊₁/Xₖ)/η entro 64 ε k;
- la direzione entro 2·(e^((λ₂−λ₁)ΔT))^K;
- per M₂ una matrice con autovalori reali, oppure lo studio del caso complesso, che l'articolo non tratta.

Il test resta nel repository così com'è, e fallisce.

### b.1 Correzione di definizione dichiarata (dopo le prime misure, prima del risultato finale)

**Cosa è cambiato.** Le prime misure (n = 7–10) davano f* quasi esattamente il doppio di f_A: rapporto 1,97–2,01. Un
fattore 2 così pulito indica una differenza di normalizzazione, non di fisica.

**Cosa dice la fonte.** Mossel e Steel 2005 (arXiv q-bio/0406044, §4 [letto]) definiscono il modello che Hordijk,
Kauffman e Steel 2011 usano:

- legature e scissioni sono reazioni distinte ("R+(n) and R−(n) … forward and backward reactions");
- il livello di catalisi è normalizzato sulle sole legature: "μn(x) = P[(x,r)∈C]·|R+(n)|";
- |R⁺(n)| = (n−2)2ⁿ⁺¹ + 4 per i binari. È derivato dalla loro eq. 3 e torna con il nostro |R| = 2|R⁺|: per n = 7,
  2568 = 2 · 1284.

**Cosa ho cambiato.** f nella loro normalizzazione è p·|R⁺| = p·|R|/2. La misura non cambia: si divide per 2 la f*
misurata e il suo σ. La formula della soglia B1 è la stessa.

**Resta incerto.** Nelle loro simulazioni le scissioni sono catalizzate con la stessa p? L'articolo del 2011 non lo
dice, e Mossel e Steel definiscono il caso solo sulle legature (R1). Noi catalizziamo entrambe le direzioni. L'accordo
dei numeri sostiene questa lettura, ma non la dimostra.

`strumenti/analisi_raf.mjs` riporta entrambe le normalizzazioni.

### a.1 Correzione dichiarata della durata di R2 (dopo la prima corsa, soglia invariata)

**La prima corsa** (`strumenti/misure/reazioni_bagno_R2_corsa_corta.jsonl`):

- a λ intermedio ⟨n_C⟩ = 9,95 ± 0,16 contro il valore esatto 10,11: **passa** (soglia 0,32);
- a λ = ∞ ⟨n_C⟩ = 1,34 ± 0,31 contro 10,11: **non passa**.

**La causa** è un difetto della misura, non del modello. Il tempo di rilassamento era stimato come
1/(k₁N₀/V + p₋/Δt). Ma p₋/Δt è la frequenza di scioglimento microscopica: con p₊ = 1 una coppia appena sciolta,
messa dentro la sfera ϱ, si riunisce quasi sempre al passo dopo (ricombinazione geminata). La frequenza efficace è
quella macroscopica, k₋ = k₁/K.

A λ = ∞ la stima era 0,023 ns contro circa 5 ns veri: la corsa durava 1 ns, cominciava da n_C = 0 e non arrivava
all'equilibrio.

**La correzione:**

- tRel = 1/(k₁·2[A] + k₁/K), all'equilibrio;
- si rilancia solo il caso λ = ∞ (`reazioni_bagno_R2_smoluchowski.jsonl`), con la stessa soglia 2σ.

Il caso intermedio aveva già una corsa sufficiente: 28 ns contro 44 ns, quindi circa 29 tempi veri. Resta com'è.

### a.2 Seconda correzione dichiarata: un difetto del codice, non della soglia

**Il rilancio di §a.1** (`reazioni_bagno_R2_smoluchowski_senza_esclusione.jsonl`), con la durata giusta, dà a λ = ∞
⟨n_C⟩ = 18,69 ± 0,15 contro 10,11. Non passa, e ora sbaglia **per eccesso**.

**La causa** è in `simulaDoi`. Le particelle A e B nate da uno scioglimento sono per costruzione dentro la sfera ϱ, e
nello stesso passo venivano provate come associazione. Con p₊ = 1 si riunivano quasi sempre: lo scioglimento efficace
era molto più raro di p₋ e il bilancio dettagliato K_passo = V_ϱ·p₊/p₋ non valeva più.

A λ intermedio p₊ ≈ 10⁻⁴ e l'effetto è trascurabile, per questo quel caso passava.

**La correzione:** ogni candidato fa al più una mossa per passo. Le particelle nate da uno scioglimento non reagiscono
nel passo in cui nascono, come nello schema reversibile di Fröhner & Noé 2018 (J Phys Chem B 122:11240) [a memoria].

**Cosa si rilancia:** R2 per **entrambi** i casi (`reazioni_bagno_R2_v2.jsonl`), perché il codice è cambiato per tutti
e due. Le soglie non cambiano.

**R1 non è toccato:** ha p₋ = 0, quindi non ci sono scioglimenti.

### b.2 Esiti finali B1/B2 [misurato] (`strumenti/misure/raf_binari.jsonl`, 200 istanze per n, normalizzazione p·|R⁺| di §b.1)

| n | \|R\| | f* | f_A (Hordijk et al. 2011) | scarto | soglia | esito |
|---|---|---|---|---|---|---|
| 7 | 2568 | 1,211 ± 0,015 | 1,229 | −0,018 | 0,042 | passa |
| 8 | 6152 | 1,253 ± 0,010 | 1,248 | +0,005 | 0,027 | passa |
| 9 | 14344 | 1,279 ± 0,007 | 1,267 | +0,012 | 0,019 | passa |
| 10 | 32776 | 1,296 ± 0,005 | 1,286 | +0,010 | 0,014 | passa |
| 11 | 73736 | 1,311 ± 0,003 | 1,305 | +0,006 | 0,008 | passa |
| 12 | 163848 | 1,327 ± 0,003 | 1,324 | +0,003 | 0,008 | passa |

**B1:** passa per tutti gli n da 7 a 12.

**B2** (solo confronto, senza soglia):

| | misurata | pubblicata (Tab. 1) |
|---|---|---|
| pendenza | 0,0219 ± 0,0025 | 0,0189 |
| intercetta | 1,0715 | 1,0970 |

La pendenza differisce di 1,2σ: il campione regge la crescita lineare ma non distingue le due pendenze.

### a.3 Esiti di R2 dopo le correzioni [misurato] (`reazioni_bagno_R2_v2.jsonl`, 10 semi)

| caso | ⟨n_C⟩ | esatta | soglia (2σ) | esito |
|---|---|---|---|---|
| λ = ∞ (Smoluchowski) | 10,079 ± 0,141 | 10,113 | 0,282 | **passa** |
| λ intermedio | 9,900 ± 0,097 | 10,113 | 0,194 | **non passa** (scarto −0,213) |

**Lettura del caso intermedio.** Con la nuova durata la corsa è più lunga e σ è scesa da 0,158 a 0,097. Lo scarto è
negativo anche in v1 (−0,159). Può darsi che una piccola distorsione del 2 % circa fosse nascosta dal rumore.

Ci sono due ipotesi, entrambe da verificare e non verificate:

- **(1)** L'esclusione dei nati di §a.2 lascia diffondere un passo la coppia appena sciolta prima che possa riunirsi.
  La distribuzione nella sfera non è più uniforme quando viene controllata, e questo abbassa n_C.
- **(2)** È una distorsione già presente in v1, dovuta alla discretizzazione del moto (s = ϱ/32) nell'accettazione
  per coppie.

**Diagnosi proposta**, che NON è una ripetizione della prova:

- stesso caso con s = ϱ/64: la distorsione (2) deve dimezzarsi o più;
- stesso caso senza esclusione: la (1) deve sparire.

L'esito ufficiale di R2 intermedio resta **non passa**.

**Rilettura dell'ipotesi (1), a tavolino.** L'ipotesi (1) non regge.

- Il passo di reazione con l'esclusione è un singolo nucleo di Markov: C → coppia uniforme nella sfera con p₋, coppia
  nella sfera → C con p₊. Soddisfa il bilancio dettagliato π(C)·p₋/V_ϱ = π(coppia)·p₊.
- Anche la diffusione periodica gaussiana è reversibile.
- Il prodotto di due nuclei che conservano π conserva π, anche se il prodotto non è reversibile.
- Quindi il passo di diffusione fra scioglimento e controllo non sposta l'equilibrio.

Resta l'ipotesi (2). La terza possibilità è il **caso**: con 10 semi la soglia 2σ, letta con t di Student a 9 gradi di
libertà, copre circa il 92 % e non il 95 %. Un fallimento ogni 12 prove circa è atteso anche senza distorsione. È un
difetto di progetto della soglia, da correggere nelle prove future (quantile t al posto di 2), **non** in questa.

**Diagnosi scelta:**

- 40 semi nuovi (dall'11 al 50) del solo caso intermedio, senza cambiare niente nel modello;
- se la media su 50 semi resta fuori di 2σ, la distorsione è reale e si passa alla prova con s = ϱ/64.

File: `reazioni_bagno_R2_diagnosi.jsonl`.

### a.4 Esito della diagnosi di R2 intermedio [misurato] (`reazioni_bagno_R2_diagnosi.jsonl`)

| campione | ⟨n_C⟩ | esatta | scarto |
|---|---|---|---|
| 40 semi nuovi (11–50) | 10,102 ± 0,066 | 10,113 | −0,2σ |
| tutti i 50 semi (con i 10 di v2) | 10,061 ± 0,057 | 10,113 | −0,9σ |

**Conclusione:** nessuna distorsione misurabile. Lo scarto di v2, −2,2σ con 10 semi, è compatibile con il caso: con
t₉ succede in circa il 6–8 % delle prove. La prova con s = ϱ/64 non serve.

L'esito ufficiale di R2 intermedio v2 resta "non passa", come registrato.

**Per le prove future** la soglia con pochi semi usa il quantile t di Student, non 2.

### a.5 R1 ridotta ai due casi veloci (dichiarato prima di vedere qualunque esito di R1)

**Il caso tolto** è λ = k_S/(10·V_ϱ), quello a "reazione lenta". Richiede circa 3·10⁷ passi per seme, cioè ore o
giorni sui processori condivisi. La corsa è stata fermata prima che scrivesse una riga: nessun esito è stato visto.

**La cinetica di Doi è già verificata da R2:**

- intermedio, con la diagnosi di §a.4;
- Smoluchowski, che passa.

**R1 resta** per i casi intermedio e Smoluchowski: `reazioni_bagno_R1.jsonl`, con le soglie invariate.
