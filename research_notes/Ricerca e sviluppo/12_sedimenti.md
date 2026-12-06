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
