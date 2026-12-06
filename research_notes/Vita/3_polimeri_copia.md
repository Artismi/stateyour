# 3 — Polimeri, copia su stampo, soglia d'errore e il ramo dell'abiogenesi

*Prototipo 3 della chat «vita» (ramo `claude/vita`), 6 dicembre 2026.*

- **Codice:** `src/vita/polimeri.js`.
- **Prova:** `test/test_vita_polimeri.mjs` (8 controlli, meno di 1 s).

## Fonti

| Fonte | Che cosa dà | Marca |
|---|---|---|
| Flory 1936, J. Am. Chem. Soc. 58, 1877 | distribuzione «più probabile» della condensazione a reattività uguale | [R] |
| Ross e Deamer 2016, Life 6, 28 | ΔG°′ di condensazione in acqua: peptide +9,2, fosfodiestere +13,8, glicosidico +15,9 kJ/mol | [V], già in `molecole_pozzi.js` |
| Eigen 1971, Naturwissenschaften 58, 465 | soglia d'errore σq^L > 1 | [R] |
| Swetina e Schuster 1982, Biophys. Chem. 16, 329 | modello a classi d'errore, usato per la validazione | [R] |
| Duzdevich et al. 2024, Nucleic Acids Res. ([testo](https://par.nsf.gov/servlets/purl/10615096)) | errore della copia senza enzimi: 0,11 per base, 0,073 con l'attivazione all'isocianuro; 7–26% in altri sistemi (rassegna ivi) | [Va] |
| Duzdevich et al. 2021 ([PMC8053118](https://pmc.ncbi.nlm.nih.gov/articles/PMC8053118)) | meccanismo degli errori | [Va] |
| Mizuuchi et al. 2023 ([PMC10355099](https://pmc.ncbi.nlm.nih.gov/articles/PMC10355099)) | il più corto RNA che si riproduce noto: 20 nt, per legatura di due 10-meri | [Va] |

## Equazioni

- **Equilibrio di condensazione:**
  - relazione d'equilibrio: K·c₀·(1 − p)² = a_w·p, con ρ = a_w/(K·c₀);
  - forma stabile: p = 2/(2 + ρ + √(ρ(4 + ρ))) e q = 1 − p = 2ρ/(√(ρ(4 + ρ)) + ρ);
  - concentrazioni per lunghezza: c_n = c₀·q²·p^(n−1);
  - catene lunghe almeno L: c₀·q·p^(L−1).
- **Soglia d'errore:**
  - lunghezza massima: L_max(σ) = ln σ/(−ln(1 − e));
  - vantaggio minimo per tenere una sequenza di lunghezza L: σ_min(L) = (1 − e)^(−L).
- **Ramo:** l'evento è `<indirizzo>/vita/abiogenesi`, con esito 0 o 1 letto dai rami e **peso null**, cioè ignoto. È apribile se nel volume del luogo è atteso almeno un esemplare di catena ≥ 20 unità: N_A·V·c₀·q·p¹⁹ ≥ 1. Il criterio «almeno un esemplare» non è un numero scelto: è il confine tra il discreto e il niente.

## Parametri e incertezza

| Parametro | Trattamento |
|---|---|
| ΔG°′ per classe di legame | misurato a 25 °C e preso **costante in T**, perché manca il ΔH misurato per classe (dichiarato) |
| errore e | **banda** [0,073, 0,26]; σ_min si dà ai due estremi |
| σ (vantaggio della maestra) | **ignoto**: non si sceglie; si riporta σ_min |
| Lmin = 20 nt | il più corto replicatore noto; un valore più piccolo non è escluso dalla fisica (dichiarato) |

## Determinismo

Tutto è in forma chiusa, senza numeri casuali. L'esito del ramo viene solo dall'indirizzo (i rami), mai da un tiro.

## Validazione

Le tolleranze sono fissate prima.

| # | Prova | Tolleranza | Esito |
|---|---|---|---|
| 1 | Flory contro l'equilibrio risolto per bisezione, n ≤ 30, quattro luoghi da diluito ad anidro | 10⁻¹⁰ relativo | 2,9·10⁻¹⁵ |
| 2 | conservazione della massa | 10⁻¹² | 6,7·10⁻¹⁶ |
| 3 | Eigen: maestra dall'autovettore a classi (L = 50, σ = 10, 4 lettere) contro (σq^L − 1)/(σ − 1) a σq^L = 3 | 0,01 | 0,2226 contro 0,2222 |
| 4 | sotto la soglia (σq^L = 0,5) | maestra < 0,01 | 1,5·10⁻³⁰ |
| 5 | L_max e σ_min sono inverse | 10⁻¹² | ok |
| 6–8 | ramo: non apribile dove non ci sono catene, apribile dove ci sono; esito dai rami; peso null | proprietà | ok |

- **Errore trovato e corretto.** La prima formula di p, (b − √(b² − 4))/2, perdeva cifre per cancellazione quando ρ è piccolo: scarto 4,9·10⁻⁵. Ora la forma è stabile; la tolleranza non è cambiata.
- **Un'attesa sbagliata, corretta dalla fisica.** Nella prova 6 avevo previsto che una pozza secca con a_w = 0,05 potesse aprire il ramo. All'equilibrio non può: il fosfodiestere ha K ≈ 4·10⁻³ M⁻¹ e si attendono 2,7·10⁻²¹ catene da 20. Il caso resta nelle prove come «non apribile». Il ramo si apre solo con un residuo quasi anidro (a_w = 10⁻⁴, c₀ = 1 M): 4·10¹⁸ catene in 1 mL. È ciò che dice la letteratura: senza **attivazione** o essiccamento spinto i polimeri lunghi non si fanno.

## Alternative e passi successivi

- **3b, la via attivata, lontano dall'equilibrio.** Monomeri attivati (imidazolidi) su argilla (Ferris et al. 1996, fino a ~50-meri) o in soluzione. La lunghezza diventa una geometrica con p = k_est·c_att/(k_est·c_att + k_idr), con costanti misurate (da leggere: le cinetiche di 2-MeImpN del gruppo Szostak). Serve anche una sorgente d'attivazione nel luogo, cioè un aggancio con la chimica di P1 e P2.
- **Reattività diversa per lunghezza, anelli, stampi.** Rimandati: la distribuzione di Flory è il caso di riferimento.

## Aggancio

- **Ingressi:** c₀, a_w e T vengono dallo stato periodico di `ciclo.js` (P2); il volume da `volumeLiquido` (P1b).
- **Ramo:** l'evento usa la sintassi dei rami di `lingua.js` («#{…}»). Per la vista serve l'aggancio già proposto: in `misura.js`, un esito **senza peso** che la vista non media.
