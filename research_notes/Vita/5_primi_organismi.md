# 5 — Primi organismi in forma chiusa: quanta vita regge l'energia del luogo

*Prototipo 5 della chat «vita» (ramo `claude/vita`), 6 dicembre 2026.*

- **Codice:** `src/vita/organismi.js`.
- **Prova:** `test/test_vita_organismi.mjs` (10 controlli, meno di 1 s).

## Fonti

| Fonte | Che cosa dà | Marca |
|---|---|---|
| Wagman et al. 1982, tavole NBS (J. Phys. Chem. Ref. Data 11, suppl. 2) | ΔGf° e ΔHf° | [R]; i ΔG° risultanti sono controllati contro Thauer 1977 |
| Thauer, Jungermann e Decker 1977, Bacteriol. Rev. 41, 100 | ΔG°′ dei catabolismi a idrogeno | [R], usato come bersaglio della prova |
| Amend e Shock 2001, FEMS Microbiol. Rev. 25, 175 | il metodo: ΔG_r con le attività del luogo | [R] |
| Heijnen e van Dijken 1992 (Biotechnol. Bioeng. 39, 833) e Tijhuis, van Loosdrecht e Heijnen 1993 (ivi 42, 509) | formule della dissipazione e del mantenimento, lette nella forma di IOP Conf. Ser. Mater. Sci. Eng. 1143, 012016 (2021), eq. 3 e tab. 4 | [V2], testo estratto dal PDF. Gli originali non sono raggiungibili da qui: l'host EPFL è fuori dalla rete consentita |
| Hoehler et al. (NASA 20010083361) e Schink 1997 | energia minima per vivere: ~10 e ~20 kJ/mol | [Va] |
| Lee e Fuhrman 1987; Neidhardt 1990 | carbonio per cellula | [R] |
| Weiss et al. 2016, Nat. Microbiol. 1, 16116 | LUCA con metabolismo a H₂ e CO₂ (scelta dei catabolismi) | [R] |

## Equazioni

- **Energia libera nel luogo:** ΔG_r = ΔG°_r(T) + RT Σ ν ln a, con ΔG°(T) = ΔG°(T₀)·T/T₀ + ΔH°·(1 − T/T₀).
- **Dissipazione per C-mole di biomassa:** D = 200 + 18(6 − c)^1,8 + exp[((3,8 − γ)²)^0,16·(3,6 + 0,4c)] kJ/C-mol. Per una fonte di CO₂ (c = 1, γ = 0) vale circa 985.
- **Mantenimento:** m = 4,5·exp[−(70 000/R)(1/T − 1/298)] kJ/(C-mol·h).
- **Bilancio:** dX/dt = (P − mX)/D − dX, con P = J·(−ΔG). La biomassa stazionaria è X* = P/(m + dD). Senza ricambio, X* = P/m.
- **Cellule:** il loro numero nel volume è Poisson(X*·12,011·V/carbonio per cellula).

## Parametri e incertezza

| Parametro | Trattamento |
|---|---|
| ΔG minimo | **banda** 10–20 kJ/mol. Sotto 10 non c'è vita; tra 10 e 20 lo stato è «incerto»; sopra 20 è «vivibile» |
| dissipazione degli autotrofi | la formula vale senza trasporto inverso d'elettroni; con il trasporto inverso arriva fino a ~3500 kJ/C-mol [R]. **Da aggiungere come banda** |
| carbonio per cellula | **banda** 20–150 fg C; le cellule si danno ai due estremi |
| ΔCp | trascurato; l'errore su ΔG°(T) cresce lontano da 25 °C. Da correggere con HKF (Amend e Shock) se servono sorgenti calde |
| J (flusso del reagente limitante) | **ingresso dal luogo**: H₂ dalla serpentinizzazione o dai vulcani, O₂ e solfato. Aggancio da chiedere |

## Determinismo

Tutto è in forma chiusa. Le cellule nel volume vengono da `poisson` sulla serie `'vita/cellule'` dell'indirizzo.

## Validazione

Le tolleranze sono fissate prima.

| # | Prova | Tolleranza | Esito |
|---|---|---|---|
| 1 | ΔG°′ contro Thauer 1977: metanogenesi, acetogenesi, solfatoriduzione, ossidazione dell'H₂ | 3 kJ/mol | −130,6, −94,8, −152,0 e −237,1 contro −131, −95, −152 e −237 |
| 2 | a 25 °C Gibbs–Helmholtz restituisce ΔG° | esatto | ok |
| 3 | dissipazione del glucosio | 0,1 | 236,051 contro 236,051 |
| 4 | mantenimento a 310 K, μ = 0,097/h | 0,1 | 138,482 contro 138,491 |
| 5 | biomassa stazionaria chiusa contro RK4 | 10⁻⁹ | 9,6·10⁻¹⁴ |
| 6 | limite energetico a 5, 15 e 40 kJ/mol | stati attesi | no, incerto, vivibile |
| 7 | cellule: media di Poisson su 400 indirizzi; stesso indirizzo, stesso numero | 3 errori standard | ok |

## Alternative

- **Potenza basale** (LaRowe e Amend 2015; Hoehler e Jørgensen 2013). Per le cellule quasi ferme, che vivono sotto il mantenimento di Tijhuis, servirebbe una seconda banda di X*. Va letta prima di usarla.
- **Modelli di popolazione con più specie e competizione.** Spettano al prototipo 8; qui c'è un solo catabolismo per volta.

## Aggancio

- **Dal luogo:** le attività di H₂, CO₂, CH₄, O₂, solfato e il pH (`mare.js`, `chimica.js`, il bagno); il flusso J del reagente limitante, che il modello del pianeta ancora non dà come flusso; la T.
- **Verso la vista:**
  - sotto i ~100 µm, `celluleNelLuogo` dà quante cellule disegnare nel volume;
  - sopra, X* è la densità continua, cioè la regola 2;
  - nel bagno molecolare le cellule portano le loro molecole dall'atlante (`molecole_pdb`).
- **Ramo:** tutto questo vale solo nel ramo `vita/abiogenesi` = 1 (P3). Senza quel ramo, X* è la biomassa *possibile* (un rilevatore), non quella presente.
