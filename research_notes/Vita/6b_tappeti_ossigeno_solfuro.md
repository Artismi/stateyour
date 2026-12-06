# 6b — Tappeti microbici: profili di O₂ e H₂S, giorno e notte

*Prototipo 6b della chat «vita» (ramo `claude/vita`), 6 dicembre 2026.*

- **Codice:** `src/vita/profili.js`.
- **Prova:** `test/test_vita_profili.mjs`.

## Fonti

| Fonte | Che cosa dà | Marca |
|---|---|---|
| Revsbech, Jørgensen, Blackburn e Cohen 1983, Limnol. Oceanogr. 28, 1062 ([OSTI](https://www.osti.gov/biblio/6784182)) | Solar Lake: O₂ fino a **1400 µM** di giorno, 0 di notte; solfuro assente dallo strato fotico di giorno, **~50 µM** di notte; O₂ e H₂S convivono in **0,25 mm** con un tempo di ricambio del solfuro di **21 s** | [Va] abstract |
| Boudreau 1997, *Diagenetic models and their implementation* | D(O₂) ≈ 2,1·10⁻⁹ e D(H₂S) ≈ 1,7·10⁻⁹ m²/s in acqua di mare a 25 °C; porosità e tortuosità trascurate (dichiarato) | [R] |
| Wieland e Kühl 2000, Mar. Biol. 137, 71 ([Springer](https://link.springer.com/article/10.1007/s002270000331)) | Solar Lake: inizio della saturazione **E_k = 148–185 µmol fotoni m⁻² s⁻¹**, senza fotoinibizione; nessuna tendenza con T | [Va] abstract |
| Kühl et al. 1997 ([PDF MPG](https://pure.mpg.de/pubman/item/item_3154290_1/component/file_3174835/Kuehl_1997.pdf)) | tappeto ad Aphanothece: zona fotica di circa **0,6 mm** | [Va] abstract nel risultato di ricerca |
| Kühl et al. 1997, Aquat. Microb. Ecol. 13, 197 ([abstract](https://int-res.com/abstracts/ame/v13/n2/p197-207)); Kühl et al. 1996, citato in Dodds et al. 1999, J. Phycol. ([PDF](https://www.k-state.edu/doddslab/epubs/journalarts/dodds%20et%20al%20jphycol%201999.pdf)) | attenuazione della PAR misurata nei tappeti: **K₀ = 6,3 mm⁻¹** (tappeto ipersalino a cianobatteri unicellulari), **4,54 mm⁻¹** (film denso di cianobatteri) | [Va] abstract e citazione; il PDF MPG non è scaricabile da qui |
| 6a (`tappeti.js`) | spettri, fotoni per banda, biomassa X*, mantenimento | già verificato |
| requisito quantico, 8–12 fotoni per O₂ | resa della fotosintesi: n_q = 10 centrale | [R], come in 6a |
| ossidazione completa del glucosio, 478 kJ per mol di O₂ (tavole NBS, come in P5) | O₂ consumato dal mantenimento | [R] |

## Modello (regime B: stazionario; regime A per giorno e notte)

Il tappeto è uno strato di spessore H = X/ρ. Sotto c'è la sorgente di solfuro S_b, che viene dal bagno del luogo.

**Ossigeno sopra il fronte z\*:**

- D_O·O″ = −P(z) + R₀;
- produzione P(z) = Σ_λ E₀(λ)·a_λ·e^{−a_λ z}/n_q, con a_λ = (τ_λ/X)·ρ, il coefficiente d'assorbimento per volume della banda λ;
- respirazione R₀ = m(T)·ρ/(3600·478), il mantenimento di P5 convertito in O₂, uniforme dove c'è O₂ (ordine zero).

**Solfuro sotto z\*:** nessuna reazione, quindi un profilo lineare da 0 in z\* a S_b in H.

**Fronte a reazione istantanea** (2 O₂ + H₂S → SO₄²⁻ + 2 H⁺): O(z\*) = 0 e −D_O·O′(z\*) = 2·D_S·S_b/(H − z\*).

**Forma chiusa:** O(z) = O₀ + c₁z + R₀z²/(2D_O) + Σ_λ E₀·(1 − e^{−a_λ z})/(n_q·D_O·a_λ). L'incognita è solo z\*, trovata per bisezione; c₁ viene da O(z\*) = 0.

**Notte:** P = 0, stesse equazioni. Senza solfuro e se l'O₂ arriva al fondo, il fronte è H.

## Parametri e incertezza

| Parametro | Trattamento |
|---|---|
| ρ, biomassa per volume del tappeto | **ignota, banda dichiarata** 500–5000 C-mol/m³ (6–60 g C/L, cioè dal 3 al 30% del volume in cellule a ~0,2 g C/cm³). Si danno gli estremi |
| saturazione della fotosintesi (Pmax) | trascurata: la produzione è limitata dalla luce, quindi è un **limite superiore** a mezzogiorno (dichiarato) |
| reazione O₂–H₂S | istantanea: lo spessore di convivenza è 0. Il controllo di scala con i numeri misurati è δ ≈ √(D·21 s) contro 0,25 mm |
| strato limite nell'acqua, porosità | trascurati (dichiarati) |

## Determinismo

Forma chiusa più una bisezione a passi fissi: nessun numero casuale.

## Validazione (tolleranze fissate prima)

| # | Prova | Tolleranza |
|---|---|---|
| 1 | forma chiusa contro differenze finite dello stesso problema (2000 nodi, z\* dato) | 10⁻⁴ relativo su O_max |
| 2 | bilancio: flusso uscente in cima + 2·flusso di solfuro al fronte = ∫(P − R₀) sopra z\* | 10⁻⁹ relativo |
| 3 | notte senza solfuro: penetrazione = √(2·D_O·O₀/R₀) | 10⁻⁹ relativo |
| 4 | Solar Lake a mezzogiorno (Sole, I = 1000 W/m², 30 °C, O₀ = 200 µM, S_b = 50 µM): 1400 µM dentro [O_max(ρ = 500), O_max(ρ = 5000)], ciascun estremo allargato di un fattore 2 | intervallo |
| 5 | di notte, a Solar Lake, il solfuro sale più in alto del fronte del giorno | proprietà |

## Risultati

Le prove girano col motore dell'app (`node strumenti/nodo.cjs test/test_vita_profili.mjs`, meno di 1 s): quattro su cinque passano.

| # | Esito |
|---|---|
| 1 | scarto 6,8·10⁻⁶: ok |
| 2 | 0 (esatto): ok |
| 3 | 0,315 mm, scarto 2·10⁻¹⁶: ok |
| 4 | **fallita**: O_max = 7,2–70 mM (a 0,5–5,2 mm), contro 1,4 mM misurati. Il fronte di giorno sta a 2,4–24 mm |
| 5 | ok: di notte il fronte risale a 0,20–0,63 mm, cioè il solfuro entra nello strato fotico, come a Solar Lake |

**Controllo di scala.** √(D·21 s) = 0,21 mm, contro 0,25 mm di convivenza misurata. Il tempo di ricambio e lo spessore misurati sono coerenti con una zona di reazione e diffusione.

**La prova 4 fallita.** Il modello sovrastima l'O₂ di 5–50 volte. La causa attesa è quella dichiarata: la produzione è limitata solo dalla luce, senza saturazione. A mezzogiorno (~2000 µmol fotoni m⁻² s⁻¹ di PAR) la fotosintesi dei tappeti è satura sopra qualche centinaio di µmol m⁻² s⁻¹, e questo da solo spiega un fattore 5–10.

La soglia **non è stata allargata**: la prova resta rossa finché non si aggiunge la curva di Jassby e Platt, P = Pmax·tanh(αE/Pmax), con un E_k = Pmax/α misurato per i tappeti. Per farlo vanno letti Jørgensen e Revsbech 1983 (Limnol. Oceanogr. 28, 1075) o un'altra misura. Con la tanh il profilo non è più in forma chiusa: servirà una quadratura deterministica.

## Seconda iterazione: saturazione e zona fotica

**Saturazione.** È stata aggiunta la curva di Jassby e Platt, P = P_m·tanh(P_lin/P_m), con P_m = (P_lin(0)/E_PAR(0))·E_k. E_k è il valore misurato a Solar Lake, 166 µmol m⁻² s⁻¹ come centro di 148–185. Con E_k finito il profilo si integra per quadratura deterministica, a trapezi su 2·10⁵ intervalli.

**Prove nuove, con le tolleranze fissate prima di misurarle:**

| # | Prova | Tolleranza | Esito |
|---|---|---|---|
| 6 | quadratura con E_k → ∞ contro forma chiusa | 10⁻⁶ | 1,7·10⁻⁹: ok |
| 7 | bilancio con saturazione | 10⁻⁶ | 2·10⁻¹⁶: ok |
| 8 | ρ dalla zona fotica misurata (PAR all'1% a 0,6 mm) invece che dalla banda: O_max di Solar Lake in [0,7, 2,8] mM | intervallo | **fallita** |

- **Prova 4 dopo la saturazione:** O_max = 4,5–43 mM. Lo scarto scende da 5–50× a 3–30× ma resta: è ancora **fallita**.
- **Prova 8:** il vincolo chiede ρ = 81 000 C-mol/m³, cioè circa 1 g C/cm³. È impossibile: le cellule contengono ~0,2 g C/cm³. Con quel ρ l'O_max esce 415 µM, troppo basso.

**Che cosa si impara.** Le due prove falliscono in direzioni opposte e il valore misurato, 1,4 mM, sta fra le due.

- La luce nei tappeti veri **non è attenuata dai soli pigmenti** alla concentrazione data da C:Chl = 63. Per una zona fotica di 0,6 mm servono altro assorbimento (EPS, cellule morte, sedimento, più pigmento per carbonio) e la diffusione, che allunga il cammino dei fotoni.
- Il modello ottico va completato prima di poter confrontare i profili: K_eff = √(K(K + 2S)) a due flussi, con l'assorbimento di fondo misurato.
- Le soglie non sono cambiate. Le prove 4 e 8 restano rosse, quindi `test_vita_profili.mjs` esce con errore e **non va messo in `npm test`** finché non passano.

## Terza iterazione: attenuazione di fondo dal K_PAR misurato

**Modello.** Ogni banda si attenua con b_λ = a_λ + K_bg.

- K_bg ≥ 0 è l'attenuazione non pigmentaria (EPS, cellule morte, sedimento, e il cammino allungato dalla diffusione). Si ricava dal K_PAR misurato: la PAR cala di 1/e a z = 1/K_PAR.
- I pigmenti assorbono e_λ·a_λ·e^{−b_λ z}.
- La forma chiusa resta: G = Σ E·a/(n_q·D·b²)·(1 − e^{−bz}).
- Nessun parametro nuovo senza fonte: K_PAR è misurato, ρ resta nella sua banda.

**Prove** (tolleranze fissate prima di misurarle):

| # | Prova | Tolleranza | Esito |
|---|---|---|---|
| 6b | quadratura contro forma chiusa con K_bg > 0 | 10⁻⁶ | 1,3·10⁻⁸: ok |
| 9 | Solar Lake (stessa regola della 4: estremi allargati di un fattore 2) sui quattro estremi ρ ∈ {500, 5000} × K_PAR ∈ {4,54, 6,3} mm⁻¹ | intervallo | **ok** |

**Risultato della prova 9.**

- O_max = 477, 334, 1884, 1135 µM: il valore misurato, 1400 µM, cade dentro l'intervallo anche **senza** il fattore 2.
- Il fronte di giorno sta a 0,9–1,6 mm.
- K_bg vale 1,2–5,7 mm⁻¹: l'attenuazione non pigmentaria pesa quanto quella dei pigmenti o di più.

**Le prove 4 e 8.** Restano nel file come **registrazione** del modello «solo pigmenti», che è respinto: stampano `DISC` e non entrano nel conteggio. Le loro soglie non sono cambiate.

Ora `test_vita_profili.mjs` passa: si può mettere in `npm test`.

## Alternative e passi successivi

- **Ottica separata:** assorbimento di fondo e diffusione distinti (oggi sono insieme in K_bg). Servono i testi interi di Kühl.
- **Reazione O₂–H₂S finita** al posto di quella istantanea. Darebbe lo spessore di convivenza.
- **Porosità e strato limite diffusivo.**
- **ρ dal luogo** invece che da una banda.

## Aggancio

- **Funzione:** `profilo({ tipo, X, rho, T, Tstella, I, O0, Sb })` restituisce { fronte, O(z), O_max, flussi }.
- **Ingressi:** O₀ dai gas del bagno; S_b dal solfuro del bagno o delle sorgenti; I istantanea (giorno e notte da `istante.js`).
- **Verso l'atmosfera:** il flusso d'O₂ uscente è il termine biologico per i bilanci di P8.
