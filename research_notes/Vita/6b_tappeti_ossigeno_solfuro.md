# 6b — Tappeti microbici: profili di O₂ e H₂S, giorno e notte

*Prototipo 6b della chat «vita» (ramo `claude/vita`), 6 dicembre 2026.*

- **Codice:** `src/vita/profili.js`.
- **Prova:** `test/test_vita_profili.mjs`.

## Fonti

| Fonte | Che cosa dà | Marca |
|---|---|---|
| Revsbech, Jørgensen, Blackburn e Cohen 1983, Limnol. Oceanogr. 28, 1062 ([OSTI](https://www.osti.gov/biblio/6784182)) | Solar Lake: O₂ fino a **1400 µM** di giorno, 0 di notte; solfuro assente dallo strato fotico di giorno, **~50 µM** di notte; O₂ e H₂S convivono in **0,25 mm** con un tempo di ricambio del solfuro di **21 s** | [Va] abstract |
| Boudreau 1997, *Diagenetic models and their implementation* | D(O₂) ≈ 2,1·10⁻⁹ e D(H₂S) ≈ 1,7·10⁻⁹ m²/s in acqua di mare a 25 °C; porosità e tortuosità trascurate (dichiarato) | [R] |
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

## Alternative e passi successivi

- **Saturazione della fotosintesi** (sopra): è il primo passo.
- **Reazione O₂–H₂S finita** al posto di quella istantanea. Darebbe lo spessore di convivenza.
- **Porosità e strato limite diffusivo.**
- **ρ dal luogo** invece che da una banda.

## Aggancio

- **Funzione:** `profilo({ tipo, X, rho, T, Tstella, I, O0, Sb })` restituisce { fronte, O(z), O_max, flussi }.
- **Ingressi:** O₀ dai gas del bagno; S_b dal solfuro del bagno o delle sorgenti; I istantanea (giorno e notte da `istante.js`).
- **Verso l'atmosfera:** il flusso d'O₂ uscente è il termine biologico per i bilanci di P8.
