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

---

## 1. Validazione del tensore degli sforzi

`test/test_sforzi_mw.mjs`. In un grappolo aperto di 137 molecole, con sola acqua e con un Na⁺ e un Cl⁻, il viriale deve
essere W_αβ = −dU/dγ sotto la deformazione x_α → x_α + γx_β, per tutte le 9 componenti.

**Esito:** scarto massimo 2,2·10⁻⁶ e 3,3·10⁻⁶ del |W| più grande. La soglia era 10⁻⁵, fissata prima.

**Dichiarato:** nella stessa prova ho corretto due volte la derivazione dell'errore della differenza finita, senza cambiare
la soglia:
1. la prima stesura dimenticava la griglia intera delle posizioni (2⁻²⁴ Å): a γ = 10⁻⁶ lo scarto era 3·10⁻³;
2. a γ = 10⁻³ lo scarto era 3·10⁻⁵ e scalava come γ² (misurato a tre γ): il troncamento era sottostimato.

Ora si usa l'estrapolazione di Richardson a γ = 4·10⁻³ e γ/2.

## 2. Risultati (8 corse × 100 ps, 1000 molecole, 298,15 K) [misurato]

| Coefficiente | Misura | mW pubblicato | Acqua vera | Esito |
|---|---|---|---|---|
| D (Einstein, compito 2) | 6,24 ± 0,10·10⁻⁵ cm²/s | 6,5 [letto] | 2,3 [letto, Tab. 1] | dentro |
| **D_∞** (con Yeh e Hummer) | **6,92 ± 0,11**·10⁻⁵ cm²/s | — | — | (vedi sotto) |
| **η** (Green–Kubo, plateau 2–4 ps) | **0,291 ± 0,021 mPa·s** | non trovato | 0,890 [a memoria, IAPWS] | misura, non prova |
| **κ_T** (da S(0) = 0,0261 ± 0,0002) | **1,926 ± 0,017**·10⁻⁵ atm⁻¹ | 1,9 [letto, p. 8] | 4,58 [letto] | **dentro** (±0,10) |
| conduttività termica | — | — | 0,607 W/m/K [a memoria] | lacuna (§0) |

**η(t)**, l'integrale corrente della media sulle corse, in mPa·s:

| t (ps) | 0,1 | 0,2 | 0,5 | 1 | 1,5 | 2 | 3 | 4 |
|---|---|---|---|---|---|---|---|---|
| η(t) | 0,178 | 0,224 | 0,290 | 0,309 | 0,314 | 0,305 | 0,285 | 0,291 |

Il plateau c'è già da ~0,5 ps; fra 2 e 4 ps oscilla entro la barra d'errore. Le singole corse vanno da 0,19 a 0,36: è il
rumore noto di Green–Kubo sulla coda, che la media su 8 corse riduce a ±7%.

**Coerenza interna** (non è una prova). Stokes–Einstein vuole D·η all'incirca costante fra due liquidi simili:
- mW: 6,24·10⁻⁹ × 2,91·10⁻⁴ = 1,8·10⁻¹² N;
- acqua vera: 2,3·10⁻⁹ × 8,9·10⁻⁴ = 2,0·10⁻¹² N.

mW è ~3 volte più veloce e ~3 volte meno viscosa, per lo stesso motivo: mancano gli idrogeni che frenano la rotazione
(Molinero e Moore 2009, p. 7 [letto]).

**D_∞.** La correzione di taglia finita è ξkT/(6πηL) = 0,685 ± 0,049·10⁻⁵ cm²/s, quindi D_∞ = 6,92 ± 0,11. Il valore
pubblicato, 6,5, non dichiara la taglia né la correzione nel testo che ho letto. Un D senza correzione dipende dalla
scatola: il nostro 6,24 a L = 31 Å si accorderebbe con 6,5 a L ≈ 50 Å, cioè ~4000 molecole. È una congettura sulla
loro taglia, non verificata.

## 3. Uso a valle

1. **`src/dinamica/trasporto_mw.js`** raccoglie D, D_∞, η e κ_T con errore, metodo, confronto e lo strumento che li
   misura. Sono dati misurati, non scritti a mano.
2. **Il fattore di tempo di mW** è s = D_∞/D_sperimentale = **3,01 ± 0,05**; la viscosità dà 3,06 ± 0,22, coerente. Nel
   bagno, 1 ps di mW vale ~3 ps d'acqua vera per la diffusione. È **una proposta, non applicata**: l'orologio del bagno
   (`orologio_bagno.js`) potrebbe far avanzare τ di mW più piano di s volte, così che quel che si vede abbia i tempi
   dell'acqua vera. La decisione è del coordinamento: tocca il modo in cui il visore mostra il tempo.
3. **La compressibilità:** κ_T di mW è 2,4 volte più piccola di quella vera, come dichiarano gli autori. Chi usa il bagno
   per le onde di pressione deve saperlo: la velocità del suono di mW è più alta.
4. **Per `mare.js`,** che usa la viscosità vera (Vogel) e lo scalare di Stokes–Einstein fT = (T/298,15)·(η₂₉₈/η), queste
   misure non sostituiscono nulla: là si vuole l'acqua vera. Servono a dire di quanto il bagno mW si discosta, ed è
   quello che fa il fattore s.

## 4. Lacune

- La **conduttività termica** (flusso di calore a tre corpi).
- La **dipendenza da T** dei coefficienti: oggi c'è solo 298,15 K, e il bagno ha la T del luogo. Lo strumento accetta la
  scatola d'equilibrio di `acqua_mw.js`, che è a 298 K: servono scatole d'equilibrio a più T.
- La **taglia del valore pubblicato** di D.
