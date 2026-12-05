# Compito 2 — Togliere i salti: le finestre dell'acqua (20 ps) e il cubo del gas

Ramo `claude/dinamica-reversibile`. Segni: **[letto]** = testo letto in questa sessione (pagina/tabella); **[a memoria]** = da
riscontrare; **[misurato]** = misura fatta qui con lo strumento indicato.

---

## 0. SOGLIE FISSATE PRIMA DI MISURARE (questa sezione è scritta e salvata nel ramo prima di qualunque misura)

### 0.1 Il salto visivo (acqua e gas)

Un fotogramma del bagno copre Δτ_f = 6 passi = 60 fs (`IMPOSTAZIONI_MW.passiPerFotogramma`·`DT`, la velocità con cui il bagno
anima la dinamica). Per ogni fotogramma si misurano, sulla configurazione MOSTRATA:

| | grandezza | unità |
|---|---|---|
| m1 | spostamento medio delle molecole mobili fra due fotogrammi, d̄ = ⟨\|x(τ+Δτ_f) − x(τ)\|⟩ (immagine minima) | Å |
| m2 | spostamento massimo d_max = max_i \|x_i(τ+Δτ_f) − x_i(τ)\| | Å |
| m3 | energia potenziale mW per molecola mobile U della configurazione mostrata (solo acqua) | kcal/mol |
| m4 | \|ΔU\| fra due fotogrammi (solo acqua) | kcal/mol |

**Riferimento:** la dinamica libera (NVE, interi reversibili) dello STESSO sistema, già all'equilibrio, per F_rif = 10 × F_r
fotogrammi, dove F_r è il numero di fotogrammi del raccordo provato. L'**inviluppo** è [min, max] di ciascuna grandezza su
quei fotogrammi.

**Criterio (non parametrico, fissato ora):** un raccordo PASSA se, per m1…m4, OGNI suo fotogramma (compreso quello del
cambio di finestra) sta dentro l'inviluppo della dinamica libera. Perché così: un fotogramma del raccordo non deve essere
distinguibile da uno qualunque di un tratto di dinamica vera dieci volte più lungo; il criterio non richiede di supporre
una distribuzione. **Controllo di sensibilità (deve FALLIRE):** il salto di oggi (la finestra k+1 riparte dalle case con
nuove velocità) misurato con la stessa prova.

### 0.2 Le misure di rilassamento (acqua mW, 298,15 K, scatola periodica di 1000 molecole di acqua_mw.js)

- **D** dalla pendenza dello spostamento quadratico medio (Einstein, come Molinero e Moore 2009, p. 5 [letto]) e, in
  controprova, dall'integrale della VACF (Green–Kubo). Valore pubblicato: **D(mW, 298 K) = 6,5·10⁻⁵ cm²/s** (Molinero e
  Moore 2009, J. Phys. Chem. B 113, 4008; arXiv:0809.2811 p. 7 e Tabella 1 p. 23 [letto]; sperimentale 2,3·10⁻⁵).
  **Tolleranza fissata ora:** |D_misurato − 6,5| ≤ 3σ_stat + 0,05·6,5 (σ_stat dalla media a blocchi; 0,05 = l'ultima cifra
  pubblicata, 6,5 ha due cifre: ±0,05 relativo è la metà dell'ultima cifra, 0,05/6,5 → uso ±0,05·10⁻⁵ cm²/s assoluto).
  **Dichiarato:** la correzione di taglia finita di Yeh e Hummer (2004) [a memoria] richiede la viscosità di mW, che non ho
  (compito 4): è una lacuna, non la includo nella tolleranza.
- **VACF** e **F_s(k*, t)** (funzione di scattering intermedia incoerente) con k* al primo picco del fattore di struttura
  S(k) misurato sulla stessa scatola; **τ_α** = tempo a cui F_s = 1/e. Per mW a 298 K non ho trovato un τ_α pubblicato:
  sarà riportato come misura, NON come prova superata.

### 0.3 Le regole che decideranno W (fissate ora, i numeri verranno dalle misure)

- **T_x** (durata del raccordo): il più corto, fra 1, 2, 4, 8, 16 ps (raddoppi), che passa il criterio 0.1.
- **t_dec** (decorrelazione strutturale): il primo tempo a cui F_s(k*, t) ≤ 1/√N_mob (sotto il rumore statistico di una
  cella di N_mob molecole: la struttura iniziale non si riconosce più).
- **W = t_dec + T_x**: ogni finestra mostra almeno un rilassamento strutturale completo di dinamica libera, poi il raccordo.

### 0.4 Il metodo di raccordo che sarà provato (deciso prima)

Il compito 1 ha misurato 1/λ = 142 fs: dopo pochi ps la finestra k e la k+1 sono statisticamente indipendenti, quindi
nessuna informazione «vera» si perde se l'ultimo tratto della finestra k viene **guidato** verso la traiettoria della
finestra k+1. Il metodo:
1. la finestra k+1 parte, come oggi, dal suo stato rilassato S_{k+1} all'istante b; con la dinamica reversibile si va
   **all'indietro** da S_{k+1} per T_x: la traiettoria Y(t), t ∈ [b − T_x, b], è dinamica vera di mW;
2. nell'ultimo T_x della finestra k ogni molecola sente, oltre alle forze mW, una molla verso la sua compagna in Y(t)
   (stesso indice: niente scambi d'identità), di costante κ(t) = κ_max·w(u), w(u) = 3u² − 2u³, u = (t − b + T_x)/T_x,
   con il termostato isocinetico (Woodcock 1971, quello del rilassamento) che toglie il calore della guida;
3. κ_max dall'ampiezza termica nella molla: √(3kT/κ_max) = il minimo di m1 nell'inviluppo libero (alla fine il resto da
   colmare è sotto lo spostamento più piccolo di un fotogramma libero); controllo di stabilità: ω·Δt ≪ 2;
4. a b si passa a S_{k+1}. Lo stato a ogni τ resta una funzione pura di (luogo, cella, finestra, τ): il raccordo dipende
   solo da S_k e S_{k+1}, costo limitato (≤ una finestra + T_x).

Per il gas (volo_gas.js): il ripiegamento a dente di sega nel cubo diventa un **ripiegamento a triangolo** (riflessione
speculare sulle facce: la posizione è continua, la distribuzione d'equilibrio resta uniforme); il cambio di finestra si
raccorda costruendo le posizioni ai confini con la costruzione di Lévy (ponte browniano diadico, funzione pura di k) e
una correzione lineare dentro la finestra; stessa prova 0.1 (m1, m2).
