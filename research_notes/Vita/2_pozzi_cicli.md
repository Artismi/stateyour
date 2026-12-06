# 2 — Pozzi e cicli umido–secco

*Prototipo 2 della chat «vita» (ramo `claude/vita`), 6 dicembre 2026.*

- **Codice:** `src/vita/ciclo.js`.
- **Prova:** `test/test_vita_ciclo.mjs` (6 controlli, sotto 1 s col motore dell'app).

## Fonti

Le marche sono quelle di `0_mappa.md`.

- **Pearce, Pudritz, Semenov e Henning 2017**, PNAS 114, 11327 [V nel rapporto «Regole per la vita in potenza»]. Ne vengono:
  - la forma del modello di pozza: sorgente, pozzi del primo ordine, filtrazione e fasi umida e secca;
  - la legge delle basi k = 10^(−B/T + A), dalle misure di Levy e Miller 1998.
- **Pozzi del codice** (`molecole_pozzi.js`, `molecole.js pozzi()`): Ross e Deamer 2016; Schroeder et al. 2006; Larralde et al. 1995 [V nelle intestazioni]. Qui non entra nessuna vita nuova.
- **Teoria di Floquet** delle equazioni lineari a coefficienti periodici. Per una specie sola si riduce alla mappa affine n ↦ M·n + b, con M = e^(−∫k dt) [teorema, nessun parametro].
- **Solubilità del salgemma**: 36,0 g su 100 g d'acqua a 25 °C (CRC Handbook) [R]. È usata solo nella prova.
- **Legge di Raoult** per a_w, nella forma ideale [teorema nel limite diluito].

## Equazioni

- **Bilancio.** dn/dt = Φ(t) − k(t)·n, con n in mol/m² e c = n/(1000·h).
  - In fase umida: k_u = k_idr(T_u, pH) + v/h.
  - In fase secca: k_s = f_esposta·J_fotolisi.
- **Regime B:** n* = Φ/k, c* = Φ/(1000·h·k).
- **Una fase:** n(τ) = n₀·e^(−kτ) + Φ·τ·(1 − e^(−kτ))/(kτ).
- **Regime A** (ciclo di periodo P, frazione secca s):
  - M = e^(−k_u(1−s)P − k_s·sP);
  - b = b_u·e^(−k_s·sP) + b_s;
  - stato periodico n_p = b/(1 − M);
  - dopo m cicli n_m = n_p + M^m(n₀ − n_p).

  n(t) a qualsiasi istante si ottiene senza integrare. Anche la media periodica è chiusa.
- **Evapora/congela:**
  - h ↦ h′, con i soluti conservati;
  - per un sale 1:1, il precipitato p è la radice piccola di (A − p)(B − p) = Ksp·L², calcolata nella forma stabile 2(AB − Ksp·L²)/(A + B + √D);
  - a_w = n_acqua/(n_acqua + Σ n_soluti).

## Parametri e incertezza

| Parametro | Da dove | Trattamento |
|---|---|---|
| k_idr(T, pH) | `pozzi()` del codice | incertezza delle misure (per la citosina, Levy e Miller: circa ×2 nell'estrapolazione a 25 °C [R]) |
| v (filtrazione) | **aggancio**: il suolo (`suolo.js`) | ingresso |
| P, s (ciclo), T_u, T_s | **aggancio**: il clima non li espone ancora | ingresso; nelle prove sono estratti in fila dalla serie |
| f_esposta | **PARAMETRO LIBERO** in [0, 1] | da usare come banda: 0 e 1 |
| Ksp | da fonte, per sale | ideale, senza coefficienti d'attività (Pitzer mancante, dichiarato) |
| a_w | Raoult ideale | sovrastima a_w nelle salamoie concentrate (dichiarato) |

## Algoritmo e determinismo

- Solo forme chiuse.
- e^x è `expEsatto`, fatto di sole operazioni esatte di IEEE 754.
- (1 − e^(−x))/x usa la serie sotto 10⁻³, così non perde cifre quando k → 0, cioè quando la fase secca è senza luce.
- 1 − M = K·em1x(K) resta esatto anche con M → 1.
- Nessun numero casuale.

## Validazione

Le tolleranze sono fissate prima del codice. Esiti col motore dell'app:

| # | Prova | Tolleranza | Esito |
|---|---|---|---|
| 1 | forma chiusa contro RK4 a passo fine (k·h ≤ 0,01), 20 cicli dalla serie (P tra 10³ e 10⁶ s, s in [0,1), k tra 10⁻⁸ e 10⁻³ 1/s), a t = 5,3·P | relativa < 10⁻⁸ | 1,0·10⁻¹⁰ |
| 2 | senza fase secca: media periodica e stato periodico = Φ/k | 10⁻¹² | 0 |
| 3a | evapora in 12 altezze in fila (da 0,1 mm a 10 cm), poi riempi: Na⁺, Cl⁻, Mg²⁺ conservati, e il precipitato si ridiscioglie | 10⁻¹² | 0 |
| 3b | con il sale precipitato, [Na⁺][Cl⁻] = Ksp | 10⁻⁹ | 2,7·10⁻¹⁴ |
| 3c | Raoult: 1 mol/L di soluto | 10⁻¹⁵ | ok (a_w 0,98225) |
| 4 | il pozzo della citosina dal codice coincide con la legge di Pearce a 25 °C | 10% | uguale (6,93·10⁻¹¹ 1/s, t½ 317 anni) |

## Alternative

- **Bimolecolari dentro il ciclo** (k₂·c·c′). Il ciclo diventa non lineare e non c'è più una forma chiusa: si passa al regime C, con RK4 o Gillespie a finestre (`gillespie.js`), partendo dallo stato periodico di qui come campione d'inizio.
- **Ciclo con T e h che variano con continuità dentro la fase.** La mappa resta affine, M = e^(−∫k dt), ma ∫k dt e b chiedono una quadratura. Le fasi costanti a tratti bastano finché il clima dà due stati.
- **Pitzer per a_w e per i Ksp delle salamoie.** È necessario per le evaporiti vere: ferrocianuri, borati, fosfati.

## Aggancio (da chiedere alla chat principale)

1. **Il clima deve dare il ciclo del luogo:** periodo, frazione secca, T delle due fasi. Serve anche il ciclo gelo–disgelo, con la frazione d'acqua che congela.
2. **Il suolo deve dare la velocità di filtrazione v.**
3. **Lo spettro al suolo per la fotolisi a secco.** C'è già `fotoni()`, ma non è esposto (vedi la mappa, § 2.0).
4. **Che cosa ne esce:** lo stato periodico c(t) di ogni mattone. Diventa la concentrazione di partenza di `reteDelLuogo` e della RAF (prototipo 1), al posto di `scalaPrebiotica`.
