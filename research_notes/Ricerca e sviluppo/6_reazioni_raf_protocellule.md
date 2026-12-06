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
