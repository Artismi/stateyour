# 12 — Trasporto di sedimento al fondo (Meyer-Peter–Müller) ed equazione di Exner, sesto pezzo compatibile del rapporto

Sostituisce i "tubi virtuali" del rapporto, le cui costanti sono messe a mano (dossier 7 §2.2).

## Leggi [a memoria, da rileggere prima dell'aggancio]

- **Sforzo di Shields:** τ* = τ_b / ((ρ_s − ρ) g D).
- **Trasporto al fondo:** q* = a (τ* − τ*_c)^(3/2), con q_s = q* √(R g D) D, dove R = ρ_s/ρ − 1.
  - Meyer-Peter & Müller 1948: a = 8, τ*_c = 0,047.
  - Correzione di Wong & Parker 2006 (J Hydraul Eng 132:1159): a = 3,97, τ*_c = 0,0495. È quella predefinita.
- **Attrito al fondo:** τ_b = ρ C_f u², con la legge logaritmica di Keulegan 1938, C_f^(−1/2) = (1/κ) ln(11 h / k_s),
  κ = 0,41 e k_s = 2,5 D (Engelund & Hansen 1967).
- **Exner:** (1 − λ_p) ∂z/∂t + ∂q_s/∂x = 0. La porosità λ_p è un dato del materiale e la passa chi chiama.

## Schema

- volumi finiti 1D;
- flusso al lato preso dalla cella a monte (sopravvento), Eulero esplicito;
- Δt = ½ Δx / c, cioè Courant ½, entro il limite di stabilità 1 dello schema sopravvento.

## Prove (fissate prima)

**S1 — Conservazione.** Su un dominio periodico Σz·Δx resta costante entro N·u·Σ|z|, con u = 2⁻⁵³ (somma
telescopica).

**S2 — Celerità.** Con il pelo libero fisso (h = H − z, u = q/h), una sinusoide piccola di z si sposta con la celerità
lineare esatta:

c = (1/(1 − λ_p)) · dq_s/dz

dove la derivata è analitica, per la catena τ_b(h) → τ* → q*.

- Si misura la fase della prima armonica dopo un periodo di transito, su N = 64, 128 e 256 celle.
- Soglia relativa, senza numeri messi a mano: l'errore relativo su c **cala** a ogni raffinamento.

## Esiti [misurato] (`node strumenti/nodo.cjs test/test_sedimenti.mjs`)

Condizioni: D = 2 mm, H = 1 m, q = 2 m²/s, λ_p = 0,4, ε = 10⁻³ m. La celerità esatta è c = 1,5532·10⁻³ m/s.

**S1: passa** (|Δ| = 6·10⁻¹⁸).

**S2: non passa.** L'errore relativo su c vale 2,7·10⁻⁶, 2,9·10⁻⁶ e 3,0·10⁻⁶ a N = 64, 128 e 256: non cala.

**Diagnosi** (dopo la prova, dichiarata): con ε = 10⁻⁴ gli errori diventano 2,7·10⁻⁸, 2,9·10⁻⁸ e 3,0·10⁻⁸, cioè
**100 volte più piccoli**.

- L'errore scala come ε² e non dipende dalla griglia: è l'effetto non lineare dell'ampiezza finita, non lo schema.
- Lo schema non ha un errore di fase visibile perché a Courant ν = ½ il termine dispersivo dello schema sopravvento,
  proporzionale a (1 − ν)(1 − 2ν), si annulla [a memoria, analisi di von Neumann].
- La prova misurava quindi una cosa sbagliata. La celerità lineare è riprodotta entro O(ε²).

**Per una prova futura** (da fissare prima): ν ≠ ½, oppure la verifica esplicita della legge ε².

## Cosa resta

- **Aggancio con le acque basse del progetto.** Lo sforzo al fondo dalla velocità locale di `moto_acqua.js` o dal clima,
  e il franamento all'angolo di riposo del dossier 5. È il lavoro del ramo principale.
- **Il trasporto in sospensione** (Engelund–Hansen o Rouse) non è fatto.

## 2. Trasporto in sospensione (fonti lette, soglie fissate prima)

### Fonti

Parker 2004, e-book "1D Sediment Transport Morphodynamics" (University of Illinois). Le diapositive sono state lette
come immagini dopo la conversione in PDF.

**Cap. 2, diapositive 22–23:**

- velocità di caduta di Dietrich 1982: R_f = v_s/√(RgD) = exp{−b₁ + b₂ ln Re_p − b₃ (ln Re_p)² − b₄ (ln Re_p)³ +
  b₅ (ln Re_p)⁴};
- Re_p = √(RgD)·D/ν;
- b = 2,891394, 0,95296, 0,056835, 0,002892, 0,000245;
- una **tabella di controllo** per g = 9,81, R = 1,65, ν = 10⁻⁶:

| D (mm) | 0,0625 | 0,125 | 0,25 | 0,5 | 1 | 2 |
|---|---|---|---|---|---|---|
| v_s (cm/s) | 0,330 | 1,08 | 3,04 | 7,40 | 15,5 | 28,3 |

**Cap. 10:**

- diapositiva 6: trascinamento di Garcia & Parker 1991, E = A Z_u⁵/(1 + (A/0,3) Z_u⁵), con Z_u = (u*s/v_s)·Re_p^0,6,
  A = 1,3·10⁻⁷ e quota di riferimento b = 0,05 H;
- diapositiva 6: la variante di Wright & Parker 2004 per fiumi grandi a bassa pendenza, Z_u = (u*s/v_s)·Re_p^0,6·S^0,07,
  A = 5,7·10⁻⁷;
- diapositiva 21: profilo di Rouse–Vanoni, c/c_b = [((1−ζ)/ζ)/((1−ζ_b)/ζ_b)]^(v_s/(κu*)), con c_b = E;
- diapositiva 22: legge logaritmica u/u* = (1/κ) ln(30 z/k_s).

**Portata in sospensione:** q_s = ∫_b^H u c dz. È la definizione; l'integrale si calcola con Gauss–Legendre a nodi
raddoppiati.

### Prove

**SS1 — Dietrich contro la tabella di Parker.** Ogni v_s, arrotondata alle cifre stampate, deve essere uguale al valore
della tabella. La soglia è metà dell'unità dell'ultima cifra.

**SS2 — Quadratura.** Raddoppiando i nodi, q_s cambia meno di 10⁻¹⁰ in relativo. È una prova di calcolo, non di
fisica: si fa una volta.

### Esiti [misurato]

**SS1: passa.** Le v_s calcolate, in cm/s, contro la tabella di Parker:

| tabella | 0,330 | 1,08 | 3,04 | 7,40 | 15,5 | 28,3 |
|---|---|---|---|---|---|---|
| calcolata | 0,3305 | 1,0786 | 3,0445 | 7,3977 | 15,5075 | 28,3013 |

Tutte coincidono alle cifre stampate.

**SS2: prima versione non passa, corretta nel codice** (Δ relativo 1,5·10⁻⁷ contro la soglia di 10⁻¹⁰). Il cambio di
variabile addolciva solo il fondo, ma sotto la superficie il profilo va come (1 − ζ)^P. Con t = s³(10 − 15s + 6s²),
che è piatta a entrambi gli estremi, Δ relativo vale 3·10⁻¹⁶. La soglia non è cambiata.

Caso di prova: H = 5 m, u* = 0,08 m/s, D = 0,2 mm, k_s = 0,5 mm. Risultato: q_s = 0,167 m²/s.

**Cosa resta:**

- la stratificazione da densità (Smith & McLean 1977, cap. 10 §33 di Parker), che non è fatta;
- l'aggancio con `erosione()`, che spetta al ramo principale.

## 3. Trasporto totale di Engelund & Hansen 1967 [letto: Parker 2004, cap. 12, diapositiva 3]

**La relazione:** q_t* = (0,05/C_f)·(τ*)^(5/2), con q_t* = q_t/(√(R g D₅₀)·D₅₀) e τ* = u*²/(R g D₅₀).

**Limiti della fonte:**

- vale solo per i fondi di sabbia, non per la ghiaia;
- va usata con la resistenza idraulica di Engelund & Hansen (Parker cap. 9).

**Uso nel mondo.** È la legge in forma chiusa più economica per il trasporto dei fiumi di sabbia "da lontano". Meyer-Peter
e Wong–Parker restano per la ghiaia e il carico al fondo.

**Nessuna prova numerica:** la fonte non dà un caso con numeri, e la formula è solo trascritta.

## 4. Resistenza idraulica di Engelund & Hansen e fiume di sabbia completo [letto: Parker cap. 9, diap. 11 e 13]

**Le relazioni della fonte:**

- τ_s* = 0,06 + 0,4·(τ*)² per le dune del regime basso;
- C_fs^(−1/2) = (1/κ) ln(11 H_s/k_s), con k_s = 2 D₆₅;
- moto uniforme: H = R·D₅₀·τ*/S, U = u*s·C_fs^(−1/2), q_w = U·H.

`fiumeDiSabbia(q_w)` inverte per bisezione e poi dà q_t di Engelund–Hansen.

**Controllo** (fatto una volta, non come prova): con i dati del Fly River di Parker cap. 11 (S = 5,14·10⁻⁵,
D₅₀ = 0,211 mm, D₆₅ ≈ 0,25 mm stimato), H_s = 5,67 m dà H = 9,44 m. La profondità piena misurata è 9,45 m; ritrovarla è
solo un indizio di plausibilità, perché D₆₅ è stimato. L'inversione ritrova H_s esatta.

**Errore mio, corretto.** Nel commit b2efff6 una sequenza "*/" dentro un commento JSDoc chiudeva il commento, e
`sedimenti.js` non si caricava. È corretto qui, e le prove SS1 e SS2 sono state rilanciate.
