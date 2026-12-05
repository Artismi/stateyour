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

---

## 1. Le misure di rilassamento di mW (scritte dopo §0)

`strumenti/rilassamento_mw.mjs`, 5 corse indipendenti × 60 ps, V8 di Electron [misurato]:

| grandezza | misura | confronto |
|---|---|---|
| D (MSD, 10–30 ps) | **6,24 ± 0,10 ·10⁻⁵ cm²/s** | 6,5 (Molinero e Moore 2009, p. 7 e Tab. 1 [letto]); tolleranza §0.2 ±0,35: **dentro** |
| D (Green–Kubo, VACF fino a 3 ps) | 6,32 ± 0,11 ·10⁻⁵ cm²/s | coerente con l'MSD (differenza 0,6σ) |
| primo picco di S(k) | k* = 1,92 Å⁻¹ (S = 1,17) | (per l'acqua vera ~2,0 Å⁻¹ [a memoria]) |
| τ_α (F_s(k*) = 1/e) | **0,464 ± 0,005 ps** | nessun valore pubblicato trovato a 298 K: misura, non prova |
| t_dec (F_s ≤ 1/√1000) | **1,82 ± 0,03 ps** | regola §0.3 |
| VACF | primo zero a ~80 fs, minimo −0,12 a 100 fs, risalita +0,17 a 200 fs (la gabbia: ~5 THz ≈ 170 cm⁻¹) | coerente con la gabbia di moto_acqua.js (~128 cm⁻¹) come ordine di grandezza |

**Dichiarato:** nella tolleranza di D ho scritto «0,05» in modo confuso nel §0.2 (relativo e assoluto). La prova usa ±(3σ + 0,05·10⁻⁵),
cioè la metà dell'ultima cifra pubblicata in assoluto; anche usando solo 3σ = 0,30 il valore 6,24 resta dentro (scarto 0,26).
La correzione di taglia finita (Yeh e Hummer 2004) resta una lacuna (serve la viscosità, compito 4): alzerebbe D di qualche
per cento [a memoria], verso 6,5.

**Uso a valle:** τ_α ≈ 0,46 ps e t_dec ≈ 1,8 ps sono 3 e 13 volte il tempo di Ljapunov (0,142 ps, compito 1): la struttura
locale si rinnova in pochi ps, quindi due finestre sono indipendenti già dopo ~2 ps. Per la regola §0.3,
**W = t_dec + T_x ≈ 1,8 ps + T_x**: le finestre di oggi (20 ps) sono più lunghe del necessario per la fisica; il loro
costo è il salto, non la fedeltà.

## 2. Il raccordo

### 2.1 Il gas: RISOLTO

`strumenti/salto_gas.mjs` (400 molecole d'azoto, 100 atm, τc = 2,12 ps, fotogrammi di 60 fs) [misurato]:

| volo | esito |
|---|---|
| di prima (dente di sega, finestre di 20 ps che ripartono) — controllo di sensibilità | **FALLISCE**: m1 fino a 5,0 Å contro ≤ 0,30 (667 fotogrammi fuori: ogni uscita dal cubo è un salto) |
| triangolo + ponte di Lévy, W = 4·τc | fallisce (143 fotogrammi) |
| W = 16·τc | fallisce di 1 fotogramma |
| W = 64·τc | fallisce di 1 fotogramma (m2) |
| **W = 256·τc** | **PASSA** (18126 fotogrammi, tutti nell'inviluppo) |

Il primo tentativo falliva solo nel fotogramma a cavallo del confine: ogni finestra ridava una velocità nuova a tutte le
molecole insieme (un «urto» simultaneo; lo spostamento medio di quel fotogramma scendeva a 0,73 del libero). Ora il tratto
che attraversa il confine ha UNA velocità, da una serie del confine condivisa dalle due finestre: è esatto, perché gli urti
sono un processo di Poisson senza memoria. **Dichiarato:** la griglia n = 4, 16, 64, 256 l'ho scelta dopo aver salvato il §0
(il §0 non fissava n per il gas), prima di misurare il gas. 16 e 64 falliscono di un fotogramma su migliaia: il criterio
sugli estremi è rumoroso a quella distanza; vale la regola «il primo che passa»: **n = 256** (`FINESTRE_GAS_TC`). A 1 atm
τc ≈ 0,2 ns, quindi W ≈ 50 ns: ~256 tratti per finestra, costo trascurabile.

Prove: `test_volo_gas.mjs` (5) continuo ai confini e alle facce: salto massimo in 1 fs 8,6·10⁻³ Å contro 8σ_v = 2,4·10⁻²
(soglia fissata prima); le prove (1)–(4) di prima passano ancora.

### 2.2 L'acqua: NON RISOLTO (i tentativi, tutti con il criterio §0.1)

`strumenti/salto_finestre.mjs`, scatola di 1000 molecole, T_x = 1, 2, 4, 8, 16 ps [misurato]. Controllo di sensibilità:
il salto di oggi **FALLISCE** (m1 = 5,4 Å nel fotogramma del cambio, contro ≤ 0,34).

| metodo | esito migliore (T_x = 16 ps) | perché |
|---|---|---|
| a. molla verso la stessa molecola + termostato isocinetico a T fissa (§0.4 com'era) | m3 U ∈ [−10,29; −9,68] contro [−10,12; −10,00] | tragitto ≈ 9 Å nel liquido; il campionamento vincolato dalla molla abbassa U |
| b. come a., molla verso la compagna più vicina (accoppiamento avido) | U fino a −10,40 e −9,28 (a 1–2 ps) | il tragitto scende a ~2,4 Å, l'abbassamento di U resta |
| c. accoppiamento + molla + attrito sulla velocità relativa, senza termostato | U fino a −10,9 | l'attrito fra velocità indipendenti raffredda (varianza 2γ(1−γ)(1−c)σ²) |
| d. c. + rumore di fluttuazione–dissipazione | U fino a −9,41 (8 ps) | la sincronizzazione riesce, ma il lavoro delle molle scalda (T fino a 400 K) |
| **e. c. + termostato isocinetico alla T istantanea di Y (oggi in raccordo.js)** | **m3 U ∈ [−10,19; −9,69]: 70 fotogrammi fuori; m1, m2, m4 quasi dentro** | vedi sotto |

**Seguito (le strade 1 e 2 del §2.3, provate dopo):**

| metodo | T_x = 8 ps | T_x = 16 ps |
|---|---|---|
| f. e. con l'**accoppiamento ottimo** (metodo ungherese; tragitto medio 1,65 Å, quadratico medio 1,75, massimo 3,5 contro 1,84, 2,33 e 18,1 dell'avido) | U ∈ [−10,17; −9,66]; **m2 passa** | U ∈ [−10,18; −9,79]; m2 passa |
| g. f. con il **fronte** (ogni molecola si sincronizza in 2 ps, un piano attraversa la cella) | peggio: U fino a −9,54, m2 fuori in 46 | peggio: U fino a −9,42 |
| h. f. con la **sincronia lenta** (molla tenuta a ω = c·λ, c = 1,2 o 1,5, poi κ_max nell'ultimo decimo) | U fino a −9,64/−9,74 | U fino a −9,76/−9,77 |

Le due finestre libere hanno inviluppi simili (U ∈ [−10,11; −10,01] e [−10,13; −10,02]): quel che esce è proprio del
raccordo. Con f., l'eccesso di U resta **~+0,2–0,3 kcal/mol** (più ~−0,07 sotto, dal termostato con le molle) e non scende
più allungando T_x. Il fronte peggiora, perché lo strato fra la parte sincronizzata e il resto resta deformato per tutto il
raccordo. La sincronia lenta non cambia nulla: la convergenza avviene comunque quando ω supera λ. **Conclusione:** il
raccordo con le molle ha raggiunto il suo limite: ~5 volte la mezza larghezza dell'inviluppo. Il predefinito di
`raccorda` è ora l'accoppiamento ottimo, che sta meglio in tutte le grandezze; il raccordo resta non agganciato.

Che cosa funziona del metodo e.:
- **la sincronizzazione**: la copia guidata diventa la traiettoria vera Y, molecola per molecola. Lo scarto finale è
  ≤ 6 unità intere ≈ 4·10⁻⁸ Å, il rumore d'arrotondamento (`test_raccordo.mjs`, soglia derivata 1/(ωΔt)² = 25 unità);
- la temperatura resta quella di Y; m1, m2 e m4 passano o mancano di poco;
- il fotogramma del cambio di finestra non si vede più: è sotto lo spostamento di un fotogramma.

Che cosa non funziona: per portare 1000 molecole per ~2,4 Å ciascuna, la rete dei legami si deforma. **U sale di
0,3–0,5 kcal/mol per molecola** a metà del raccordo, e scende poco allungando T_x (eccesso 0,66 a 2 ps, 0,50 a 4 ps,
0,40 a 8 ps, 0,31 a 16 ps). L'inviluppo di U è largo ±0,05: è la media di 1000 molecole. Per stare dentro servirebbe un
T_x di centinaia di ps, cioè finestre lunghe che costano più passi dell'esagerazione che tolgono. Questa è
un'estrapolazione, non una misura.

**Il §0.4 non è rispettato alla lettera.** Il metodo provato oggi non è quello deciso prima: l'accoppiamento, l'attrito e il
termostato alla T di Y sono venuti dopo aver visto fallire il primo. Il criterio §0.1 e le soglie non sono cambiati.
L'unica cosa nuova sulla misura: dal cambio in poi il posto i mostra la molecola p[i] della finestra dopo. Le molecole
d'acqua sono indistinguibili nel disegno, perché gli idrogeni sono una funzione pura delle posizioni; i Na⁺ e i Cl⁻ si
accoppiano solo col proprio tipo.

### 2.3 Strade rimaste per l'acqua (proposte, non provate)

1. **Un fronte che avanza.** Sincronizzare la cella un pezzo alla volta, con un fronte che la attraversa, invece che
   tutta insieme. In ogni fotogramma si deforma solo lo strato del fronte, quindi l'eccesso di U medio scala come
   superficie/volume. Il costo è lo stesso.
2. ~~L'accoppiamento ottimo~~: provato, è la riga f. sopra (migliora m2, non U); il fronte (strada 1) è la riga g.
3. **Finestre più corte, che la fisica permette** (W ≈ t_dec + T_x, §1): non tolgono il salto, ma cambiano il bilancio
   costo/salto.
4. **Il criterio per cella.** Le celle del bagno hanno ~10²–10³ molecole e l'inviluppo si allarga come 1/√N. È lecito
   solo se il visore mostra una cella alla volta: da decidere col coordinamento. Non abbasso la soglia da solo.

### 2.4 Che cosa resta da decidere per l'acqua

Senza abbassare la soglia, restano due vie:
- **la strada 3**: finestre corte (~2 ps + T_x) con il salto dichiarato. Il salto resta, ma ogni finestra mostra già un
  rilassamento completo;
- **la strada 4**: il criterio per cella, con la decisione del coordinamento.

Ci sarebbe anche una terza via, fuori dalle molle: mostrare nel visore, durante T_x, una dissolvenza fra le due finestre
(ogni strato disegnato è dinamica vera). Tocca però la resa, che non è mia.

## 3. Che cosa si aggancia, che cosa no

- **Il gas:** `moto_bagno.js` (mio) usa già `finestraGas(V)` al posto di `IMPOSTAZIONI_MW.finestraFs`. Il worker chiama
  `moto_bagno` e non cambia. Effetto visibile: niente salti del gas.
- **L'acqua:** `raccordo.js` è pronto e provato (sincronizzazione esatta, funzione pura), ma **non è agganciato** a
  `bagno_mw.js` finché non passa il criterio. Le finestre restano di 20 ps, col salto dichiarato.
- **Le impronte** (`test_stessi_bit`): il gas cambia valori, ma i due motori danno ancora gli stessi bit.

## 4. Lacune

- τ_α pubblicato di mW a 298 K (non trovato);
- la correzione di taglia finita di D (serve η, compito 4);
- il raccordo dell'acqua (§2.2–2.3).
