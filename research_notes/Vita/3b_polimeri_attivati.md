# 3b — Polimerizzazione da monomeri attivati, lontano dall'equilibrio

*Prototipo 3b della chat «vita» (ramo `claude/vita`), 6 dicembre 2026.*

- **Codice:** `src/vita/attivati.js`.
- **Prova:** `test/test_vita_attivati.mjs`.

Il prototipo 3 ha mostrato che all'equilibrio il fosfodiestere non dà 20-meri se non quasi all'anidro. Qui la via **attivata**: nucleotidi con il fosfato attivato (fosfoimidazolidi, 2-MeImpG) che si uniscono in modo irreversibile mentre l'attivazione si perde per idrolisi.

## Fonti

| Fonte | Che cosa dà | Marca |
|---|---|---|
| Kanavarioti, Chang, Alberas 1990, J. Mol. Evol. 31, 470 ([abstract](https://pubmed.ncbi.nlm.nih.gov/2176694/)) | k₂ = 0,45 ± 0,06 M⁻¹ h⁻¹ (dimerizzazione senza stampo, 37 °C, pH 7,95); con poly(C) 0,45 ≤ k₂ ≤ 0,97. **Concentrazione limite** (monomero iniziale per cui idrolisi ed elongazione consumano lo stesso): 1,7 mM a 37 °C, 0,36 mM a 1 °C | [Va] abstract; testo intero a pagamento, non letto |
| Kanavarioti, Bernasconi, Alberas 1992, rapporto NASA N92-13667 ([PDF](https://ntrs.nasa.gov/citations/19920004449), letto per intero: una pagina) | k_n/k₂ ≈ 200 (k_n elongazione su stampo, n ≥ 5; k₂ dimerizzazione senza stampo), **costante fra 6 e 37 °C**: stesse energie d'attivazione. Senza stampo, a > 0,02 M, «solo poco dinucleotide»; con poly(C) si vedono (pG)_n con 2 ≤ n ≤ 40 (Inoue e Orgel 1982) | [V] |
| Heuberger et al. 2015, JACS 137, 2769 ([PMC4985000](https://pmc.ncbi.nlm.nih.gov/articles/PMC4985000)) | mezza vita d'idrolisi dei nucleotidi attivati 2–5 giorni (in ghiaccio, pH 7) | [V], solo controllo d'ordine |
| Walton e Szostak 2016, JACS 138, 11996 ([PMC6326528](https://pmc.ncbi.nlm.nih.gov/articles/PMC6326528)) | la vera specie che allunga è il dinucleotide a ponte imidazolio: il modello a monomero è una semplificazione efficace | [V] |
| Ferris et al. 1996, Nature 381, 59 | su montmorillonite, con aggiunte ripetute, fino a ~50-meri: la superficie fa da catalizzatore come lo stampo | [R], qualitativo |

## Modello (campo medio, lotto chiuso)

Monomero attivato M, catene C (n ≥ 2), tutte le catene allungano con la stessa k_n (k₃, k₄ intermedie: semplificazione dichiarata):

- dM/dt = −k_h·M − 2k₂·M² − k_n·M·C
- dC/dt = k₂·M²

**Adimensionale.** s = k_h·t, m = M/M₀, Ĉ = C/M₀, u = k₂M₀/k_h, r = k_n/k₂:

- dm/ds = −m − 2u·m² − r·u·m·Ĉ, dĈ/ds = u·m².

La distribuzione finale dipende **solo da u e r**: non servono i valori assoluti delle costanti.

**Lunghezze esatte nel campo medio.** Per una catena nata al tempo s, le aggiunte sono un processo di Poisson d'intensità k_n·M(t). Quindi il numero d'aggiunte è Poisson(Λ(s)), con Λ(s) = τ_∞ − τ(s) e τ(s) = r·u∫₀ˢ m. Ne segue c_{2+j}/M₀ = ∫ u·m(s)²·Pois(j; Λ(s)) ds.

**Forma chiusa nel limite diluito** (2u ≪ 1 e consumo per elongazione trascurabile), dove m = e^{−s}:

- c_{2+j}/M₀ = (u/Λ²)·(j + 1)·P(j + 2, Λ);
- Λ = r·u;
- P è la gamma incompleta regolarizzata.

**Temperatura.** Poiché la distribuzione dipende da u, la concentrazione limite misurata vale c_lim = u*/(k₂/k_h), dove u* è il valore adimensionale che pareggia i consumi (calcolato dal modello con r = 200). Quindi k_h/k₂ ∝ c_lim(T). I due punti misurati danno, con la forma di Arrhenius, ΔE = E_h − E₂ = R·ln(1,7/0,36)/(1/274,15 − 1/310,15) ≈ 30 kJ/mol. A ogni T: u(T) = M₀·u*/c_lim(T).

## Parametri e incertezza

| Parametro | Trattamento |
|---|---|
| r = k_n/k₂ | 200 su stampo o superficie (misurato, costante in T); 1 senza catalizzatore (**ipotesi**: stessa chimica della dimerizzazione) |
| c_lim(T) | due punti (1 e 37 °C) e Arrhenius; fuori da [1, 37] °C è un'estrapolazione dichiarata |
| definizione di c_lim | testo intero non letto: «consumo per elongazione» è inteso come tutto il monomero che finisce in catene (dimerizzazione compresa). Ambiguità dichiarata |
| k_h assoluto | non serve per la distribuzione; si riporta il valore implicito a 37 °C, k_h = k₂·c_lim/u*, solo come controllo d'ordine |
| stampo | saturante (concentrazione dello stampo non modellata) |
| M₀ | ingresso dal luogo: monomeri **attivati**. La sorgente d'attivazione nel luogo (per esempio il 2-amminoimidazolo della chimica cianosolfidica) non è ancora nella chimica di P1/P2: finché non c'è, M₀ = 0 e la via non si apre |

## Algoritmo e determinismo

- **Integrazione.** RK4 a passo fisso in s, finché m < 10⁻¹⁴·(valore iniziale). Lungo la via si accumulano, con la regola dei trapezi, ∫u·m²·Pois(j; Λ) per ogni j e ∫m (frazione idrolizzata).
- **Due passate.** La prima dà τ_∞; la seconda le lunghezze.
- **Determinismo.** Non ci sono numeri casuali: il risultato è funzione pura di (u, r). Regime B: è il prodotto finale del lotto, sotto il pixel.

## Validazione (tolleranze fissate prima di misurare)

| # | Prova | Tolleranza |
|---|---|---|
| 1 | limite diluito (u = 10⁻⁴, r = 200): numerico contro forma chiusa, c₂…c₆ | 10⁻³ relativo |
| 2 | conservazione: Σ n·c_n/M₀ + frazione idrolizzata = 1, per u ∈ {10⁻³, 0,1, 10} | 10⁻⁶ |
| 3 | convergenza: passo dimezzato, Σ_{n≥20} c_n | 10⁻⁴ relativo |
| 4 | senza stampo (r = 1), M₀ = 0,1 M, 37 °C: monomero finito in catene | < 0,1 («solo poco dinucleotide») |
| 5 | con stampo (r = 200), M₀ = 0,1 M, 37 °C: la catena più lunga con c_n ≥ 10⁻⁶·M₀ (soglia di rivelazione supposta) | in [27, 60], cioè 40 a meno di un fattore 1,5 |
| 6 | ramo: con M₀ = 0 non apribile; esito dai rami; peso null | proprietà |

## Risultati

Le prove girano col motore dell'app (`node strumenti/nodo.cjs test/test_vita_attivati.mjs`, circa 3 s).

| # | Esito |
|---|---|
| 1 | scarto 5,0·10⁻⁴: ok |
| 2 | 2,8·10⁻⁷: ok |
| 3 | 1,2·10⁻⁸: ok |
| 4 | **fallita**: 0,90 del monomero finisce in catene (u = 9,0) |
| 5 | n_max = 40: ok |
| 6 | ok; con M₀ = 0,1 M su stampo, 1,1·10¹⁸ catene ≥ 20 in 1 mL |

**Grandezze derivate:**

- u* = 0,153;
- ΔE = E_h − E₂ = 30,5 kJ/mol;
- k_h(37 °C) implicito = 5,0·10⁻³ h⁻¹, cioè t½ ≈ 139 h (5,8 giorni). È dello stesso ordine dei 2–5 giorni di Heuberger et al. (che però li danno in ghiaccio).

**La prova 4 fallita.** La discrepanza non è del modello ma tra i dati: con k₂ = 0,45 M⁻¹ h⁻¹ e M₀ = 0,1 M, la dimerizzazione (0,045 h⁻¹) supera l'idrolisi anche con t½ = 2 giorni (0,014 h⁻¹). Il «solo poco dinucleotide» dell'abstract del 1992 non è conciliabile con questi numeri, se non con una di queste letture:

- tempi di reazione brevi;
- la sola frazione 3′,5′;
- un k₂ misurato in altre condizioni.

La soglia non è stata allargata. La prova resta registrata come **discrepanza** (`DISC`), fuori dal conteggio, finché non si leggono i testi interi di Kanavarioti et al. 1990 e di Inoue e Orgel 1982 (a pagamento).

**Conseguenza per il ramo.** Con monomeri attivati a 0,1 M e uno stampo o una superficie catalitica, i 20-meri ci sono in abbondanza: la via attivata apre il ramo dove l'equilibrio (P3) non può. Il collo di bottiglia si sposta sulla **sorgente d'attivazione** nel luogo, che manca ancora: finché non c'è, M₀ = 0.

## Alternative e passi successivi

- **Sorgente d'attivazione dal luogo.** Per esempio il 2-amminoimidazolo e l'attivazione con metil isocianuro (Mariani et al. 2018). Serve per avere un M₀ non nullo dalla chimica di P1/P2; senza, la via resta chiusa.
- **Specie reale.** La specie che allunga davvero è il dinucleotide a ponte imidazolio (Walton e Szostak 2016); k₃ e k₄ sono distinte.
- **Rifornimento ripetuto** (Ferris, aggiunte giornaliere). Serve il ciclo di P2 come forzante.

## Aggancio

- **Funzione nuova.** `abiogenesiAttivata(luogo, rami)` usa la stessa chiave e lo stesso peso null di `abiogenesi` (P3). Il ramo è apribile se **una delle due vie** dà almeno un esemplare atteso di catena ≥ 20.
- **Ingressi.** T dal luogo; V da `volumeLiquido` (P1b); `stampo` dalla presenza di argille (`minerali_celle.js`: montmorillonite) o di catene già presenti; M₀ dalla sorgente d'attivazione, che per ora vale 0.
