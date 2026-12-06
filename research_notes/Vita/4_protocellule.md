# 4 — Protocellule: anfifili, vescicole, la RAF dentro

*Prototipo 4 della chat «vita» (ramo `claude/vita`), 6 dicembre 2026.*

- **Codice:** `src/vita/protocellule.js`.
- **Prova:** `test/test_vita_protocellule.mjs` (7 controlli più 2 difetti noti segnalati, circa 2 s col motore dell'app).

## Fonti

- **Mukerjee e Mysels 1971**, NSRDS-NBS 36 ([NIST](https://nvlpubs.nist.gov/nistpubs/Legacy/NSRDS/nbsnsrds36.pdf)): CMC del decanoato di sodio 94 mmol/L e del dodecanoato 23 mmol/L [Va, attraverso la tabella di una fonte secondaria; la temperatura non è letta].
- **Tanford 1980**, *The Hydrophobic Effect*: CMC dal trasferimento della catena; volume e lunghezza della catena [R, sono le leggi di `molecole_forze.js aggregazione()`].
- **Israelachvili, Mitchell e Ninham 1976**, J. Chem. Soc. Faraday II 72, 1525: p = v/(a0·l) [R].
- **Shinoda e Hutchinson 1962**: modello a pseudofase [R].
- **Corrin e Harkins 1947**, JACS 69, 683: ln CMC lineare in ln(controioni) [R].
- **Gánti 2003**, *The Principles of Life*: divisione a superficie raddoppiata [R].
- **Monnard et al. 2002**, Astrobiology 2, 139: le vescicole di acidi grassi non reggono il Mg²⁺ e il Ca²⁺ marini [R, solo qualitativo qui].

## Equazioni

- **Pseudofase.** Sotto la CMC tutto è monomero: c_mono = c_tot. Sopra, c_mono = CMC e c_agg = c_tot − CMC. Nel codice il monomero si calcola come totale meno aggregato, così la somma torna esatta.
- **Sale 1:1.** CMC = CMC₀·(CMC₀/(CMC + c_s))^β, con β = 0,6, la stessa di `aggregazione()`. Si risolve con 200 bisezioni su ln CMC.
- **Cationi doppi.** Q = [M²⁺]·[RCOO⁻]², confrontato con Ksp. Senza Ksp l'esito è «ignoto».
- **Vescicola di raggio R.** Lo spessore è d = 2l (Tanford). Le molecole per vescicola sono n = 4π(R² + (R − d)²)/a0; il volume interno è 4/3·π·(R − d)³.
- **Permeazione (Fick).** c_in(t) = c_out + (c_in0 − c_out)·e^(−3P t/R′), con R′ = R − d.
- **Crescita e divisione.** Con un'incorporazione proporzionale all'area, il raddoppio avviene a t₂ = ln 2/k_inc e lì la vescicola si divide.
- **RAF in vescicola.** Ogni membro i entra con un numero di Poisson di media λ_i = c_i·N_A·V. La probabilità che ci siano tutti è P = Π(1 − e^(−λ_i)).

## Parametri e incertezza

| Parametro | Stato |
|---|---|
| CMC, a0, l, v | dalla legge del codice, verificata sotto (§ Validazione) |
| β | 0,6, misurata sui saponi di sodio (già nel codice); la banda va da 0,5 a 0,7 [R] |
| Ksp dei saponi di Mg e Ca | **manca**: è un ingresso con la sua fonte; senza, «ignoto» |
| raggio delle vescicole | **non è d'equilibrio** (dipende da come si formano): si dà come banda, da qualche decina di nm a qualche µm, mai come un valore solo |
| P (permeabilità) per soluto | **manca nel progetto**: è un ingresso con la sua fonte (Mansy et al. 2008 per i nucleotidi, da leggere) |
| k_inc (incorporazione) | **manca**: è un ingresso (Chen e Szostak 2004, da leggere) |

## Algoritmo e determinismo

Tutte le funzioni sono pure. I campioni per indirizzo usano `poisson()` di `gillespie.js` con la serie `vita/poisson/vescicola/<specie>`; i logaritmi e gli esponenziali degli esiti sono `logEsatto` ed `expEsatto`. `aggregazione()` usa `Math`, ma dà una CMC e non un campione.

## Validazione

Le tolleranze sono state fissate prima, con un'eccezione dichiarata sotto.

| # | Prova | Tolleranza | Esito |
|---|---|---|---|
| 1 | CMC del decanoato di sodio (pH 10) | entro un fattore 2 | 71,4 contro 94 mmol/L: ok |
| 1′ | CMC del dodecanoato | entro un fattore 2 | **11,0 contro 23 (×2,08): difetto noto** |
| 1″ | pendenza per CH₂ (ln CMC) | 20% | **0,93 contro 0,70 misurata: difetto noto** |
| 2 | massa tra monomero e aggregato | esatta | ok |
| 3 | Corrin–Harkins, residuo del punto fisso | 10⁻¹² | 6,7·10⁻¹⁶; la CMC scende a 21,7 mmol/L con 0,5 M di NaCl |
| 4 | acido decanoico: doppio strato a pH 7, micelle a pH 10 | proprietà | p = 0,51 e 0,35 |
| 5 | permeazione chiusa contro Eulero con 10⁶ passi | 10⁻⁶ | ok |
| 6 | P(RAF in vescicola) chiusa contro frequenza di 2000 campioni | 3 errori standard | 0,304 contro 0,301 ± 0,010 |
| 7 | stesso indirizzo dà lo stesso campione | bit per bit | ok |

**Eccezione dichiarata.** Il valore del dodecanoato l'ho visto prima di scrivere la tolleranza del fattore 2. Per questo non lo conto come prova superata o fallita del modulo: lo riporto come **difetto della legge esistente** (`molecole_forze.js`).

**I tre difetti di `aggregazione()` trovati qui:**

1. La pendenza per CH₂ è troppo ripida: −3,7 kJ/mol divisi per (1 + β), contro 0,70 in unità di ln misurato, che corrisponde a circa −2,7 kJ/mol per CH₂ con β = 0,6.
2. La CMC non dipende dal pH: `carica0` e la CMC escono uguali a pH 7, 8,5 e 10.
3. a0 è una regola a tratti (60 o 35 Å²) senza fonte.

Li propongo alla chat principale: questo modulo non li corregge, perché il file non è suo.

## Alternative considerate

- **Modello molecolare di Nagarajan e Ruckenstein (1991)** per la CMC e la forma, con la curvatura. È più fedele e senza tarature, ed è il candidato per sostituire `aggregazione()`.
- **Dinamica di crescita e divisione con filamenti (Zhu e Szostak 2009).** È cinetica e non in forma chiusa: andrebbe in regime C, quando ci saranno le costanti misurate.

## Aggancio

- **Ingresso dal luogo.** Le concentrazioni delle anfifiliche vengono dallo stazionario o dal ciclo di `ciclo.js` (`stazionario`, `mediaPeriodica`); i cationi uno per uno vengono da `cambiaAcqua`/`concentrazioni`.
- **Il volume della RAF.** `rafInVescicola(membri, volumeInterno, indirizzo)` prende i membri da `rafDelLuogo` di `raf.js` (specie non di cibo, con le loro concentrazioni) e il volume da `vescicole()`.
- **Il ramo.** L'esito «tutti presenti» è l'evento che apre il ramo `vita/abiogenesi` (mappa § 2.3); il ramo stesso è del prototipo 3.
- **Da chiedere alla chat principale:** i Ksp dei saponi di Mg e Ca, le permeabilità e la correzione dei tre difetti di `aggregazione()`.
