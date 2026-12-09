# Compendio «Climatologia, circolazione geofisica ed ecologia emergente» (incollato dall'utente, 9/12/2026)

> Per la **chat principale** (il clima non è della chat «vita»). È una pista, non una fonte. Il testo integrale è nella conversazione; qui c'è la sintesi, con le fonti da leggere.

## Clima

- **Equazioni primitive in forma vettoriale invariante** (coordinata di pressione, vorticità, geopotenziale, temperatura potenziale) sul **cubo-sfera espanso**: Adcroft, Campin, Hill e Marshall 2004, Mon. Weather Rev. 132, 2845, DOI 10.1175/MWR2819.1.
  - Senza poli singolari, con griglia C di Arakawa.
  - Vorticità ai vertici per circolazione sui 6 lati.
- **Fluidi su GPU** (Stam, «stable fluids»; Harris 2004, *GPU Gems* cap. 38): avvezione semi-lagrangiana, diffusione implicita, proiezione di Helmholtz–Hodge con Poisson (Jacobi o multigrid).
  - Avvertenza per il progetto: l'avvezione semi-lagrangiana è dissipativa e non conserva esattamente. Va confrontata con le regole di conservazione.
- **Celle di Hadley, Ferrel e polare; Clausius–Clapeyron** (e₀ = 6,11 hPa, L_v ≈ 2,5·10⁶ J/kg, R_v = 461,5 J/(kg·K)); calore latente; sollevamento e ombra pluviometrica; bilancio P − E = R + ΔS.

## Ecologia (riguarda anche la chat «vita», prototipi 8 e 17)

- **Lotka–Volterra generalizzato spaziale e stocastico**, con diffusione e rumore demografico.
- **Galla 2018** (EPL 123, 48004; arXiv:1808.06660): fasi con punto fisso unico, molti equilibri o caos, al variare di σ e della reciprocità γ. La predazione (γ < 0) stabilizza.
- **Täuber 2024** (arXiv:2405.05006): estinzione locale nella classe della percolazione diretta; i rifugi stabilizzano.
- **Web-gLV** (Kuntal, Gadgil e Mande 2019, Front. Microbiol. 10, 288; PMC6394339): stima dei parametri con minimi quadrati vincolati.
- **FLAME GPU** (Richmond et al.): agenti su GPU, dati SoA, griglie hash, nascite e morti con scan.
- **Efficienze:** l'«assimilativa 10–20%» degli erbivori citata nel compendio è **sospetta**. L'assimilazione degli erbivori è ~50%; il 10% è l'efficienza trofica (Pauly e Christensen 1995).
