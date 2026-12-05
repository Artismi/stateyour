# Compito 4 — I coefficienti di trasporto dell'acqua mW (Green–Kubo ed Einstein), con le barre d'errore

Ramo `claude/dinamica-reversibile`. Segni: **[letto]**, **[a memoria]**, **[misurato]**.

## 0. Fissato prima di misurare (questa sezione è salvata prima delle misure)

**Sistema.** La scatola di `acqua_mw.js`: 1000 molecole, 298,15 K, periodica, dinamica NVE a interi. R corse indipendenti,
con velocità iniziali da serie diverse. La barra d'errore è l'errore standard fra le corse; il riscaldamento è di 500 passi.

| Coefficiente | Metodo | Integrazione o adattamento | Confronto e tolleranza |
|---|---|---|---|
| **D** (diffusione) | Einstein (MSD) e Green–Kubo (VACF) | (già misurato nel compito 2) | 6,5·10⁻⁵ cm²/s (Molinero e Moore 2009, Tab. 1 [letto]); sperimentale 2,3 |
| **η** (viscosità di taglio) | Green–Kubo, η = V/(kT)·∫⟨P_αβ(0)P_αβ(t)⟩dt sulle 5 componenti indipendenti del deviatore (P_xy, P_xz, P_yz, (P_xx − P_yy)/2, (P_yy − P_zz)/2, mediate) | **η = media dell'integrale corrente fra 2 e 4 ps** (≥ 4τ_α, τ_α = 0,46 ps, compito 2) | per mW nessun valore pubblicato trovato: misura, non prova. Sperimentale 0,890 mPa·s a 25 °C [a memoria] |
| **κ_T** (compressibilità isoterma) | dal limite S(k → 0) = ρkTκ_T, con S(k) mediato sui fotogrammi | adattamento S(k) = S₀ + a·k² sui gusci con k < 0,8 Å⁻¹ (forma di Ornstein–Zernike a piccoli k) | **1,9·10⁻⁵ atm⁻¹** (mW a 300 K, Molinero e Moore 2009, p. 8 [letto]); tolleranza: 3σ + 0,05·10⁻⁵ (metà dell'ultima cifra); sperimentale 4,58 [letto, stessa pagina] |

**Il tensore degli sforzi.** È P = (1/V)[Σ m v⊗v + Σ r⊗F]:
- per le coppie si somma r_ij⊗F_j;
- per le triplette, a = r_j − r_i e b = r_k − r_i, e la tripletta dà a⊗F_j + b⊗F_k: è invariante per traslazione, quindi
  vale nella scatola periodica con l'immagine minima.

Le forze sono quelle di `forze()`: la stessa legge, le stesse derivate.

**La conduttività termica** richiede il flusso di calore con la ripartizione dell'energia a tre corpi. Non è in questa
consegna: è una lacuna dichiarata prima.

**Uso a valle** (regole decise ora, i numeri dalle misure):
1. **D corretto per la taglia finita** (Yeh e Hummer 2004, J. Phys. Chem. B 108, 15873 [a memoria]):
   D_∞ = D_PBC + ξ·kT/(6πηL), con ξ = 2,837297. Chiude la lacuna del compito 2.
2. **Il fattore di tempo del bagno.** mW si muove più in fretta dell'acqua vera. Il rapporto s = D_∞(mW)/D_sperimentale è
   il fattore con cui un picosecondo di mW corrisponde a s picosecondi di acqua vera, per la diffusione. È la pratica dei
   modelli a grana grossa [a memoria]. Si dichiara accanto all'orologio del bagno; non lo applico da solo: è una proposta.
