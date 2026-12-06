# 5 — Grani e frane: Box2D v3 in WebAssembly, convalidato sull'angolo di riposo

Ramo `claude/dinamica-reversibile`. Codice: `src/dinamica/granelli.js`, `src/dinamica/mucchio.js`,
`src/dinamica/wasm/granelli/` (involucro C e libc minima), `strumenti/costruisci_granelli.sh`, `strumenti/mucchio.mjs`.

## 0. Soglie, fissate prima di misurare

Questa sezione è stata scritta e committata prima delle misure di §2. Prima di scriverla ho fatto solo due prove di
funzionamento, dichiarate qui perché ho visto dei numeri:

- il blocco sul piano inclinato con μ = 0,5 e θ = θc ± 0,5° e ± 2°. Sotto θc resta fermo (|v| ≈ 10⁻⁸ m/s); sopra,
  l'accelerazione coincide con la teoria in tutte le 5 cifre stampate;
- un mucchio di 300 pentagoni con μ = 0,6 e seme 1, con fianchi di 20,5° ± 4,0° e 24,6° ± 3,2°. Poi altre due corse
  (N = 1000 e N = 3000) solo per misurare i tempi, senza leggere gli angoli: N = 1000 si ferma in 30 s simulati
  (16 s di calcolo); N = 3000 non si ferma in 60 s.

Scelta di conseguenza: N = 1000 grani e T massimo = 120 s simulati. Una corsa che allo scadere ha ancora corpi svegli
è scartata e dichiarata, non misurata.

### Riferimento

El Shourbagy e Matuttis 2005, RIMS Kokyuroku 1413, pp. 75–83 [letto], si trova su
https://www.kurims.kyoto-u.ac.jp/~kyodo/kokyuroku/contents/pdf/1413-10.pdf.

**Le loro simulazioni:**

- poligoni 2D "quasi regolari" inscritti in un cerchio;
- aree distribuite in modo quasi uniforme fra circa 4,5 e circa 10,3 (in unità di 10⁻⁵ m², Fig. 5);
- forze proporzionali all'area di sovrapposizione, con restituzione < 1 e Coulomb μ;
- integratore di Gear (BDF);
- grani versati da una tramoggia su un pavimento liscio con lo stesso μ.

**La loro misura:** fit ai minimi quadrati dei centri di massa dei grani più alti in tratti di ≈ ½ diametro. Le barre
di errore sono calcolate su 6 fianchi, cioè 3 configurazioni con 2 lati ciascuna.

**I numeri stanno solo nelle figure;** li ho letti io [misurato dalla figura]. L'errore di lettura è ±0,3°: con
36 px/° a 200 dpi è circa 10 px.

| Figura | Forma | μ | θ_M (°) | barra (°) |
|---|---|---|---|---|
| 7 | pentagoni | 0,2 | 19,0 | ±1,55 |
| 7 | pentagoni | 0,3 | 23,0 | ±1,1 |
| 7 | pentagoni | 0,4 | 26,4 | ±0,2 |
| 7 | pentagoni | 0,5 | 27,1 | ±0,75 |
| 7 | pentagoni | 0,6 | 26,7 | ±0,7 |
| 8 | 5 vertici | 0,6 | 26,7 | ±1,2 |
| 8 | 6 vertici | 0,6 | 24,8 | ±0,5 |
| 8 | 7 vertici | 0,6 | 20,3 | ±0,9 |
| 8 | 8 vertici | 0,6 | 16,9 | ±1,3 |

Nella Fig. 8 i casi a 10 e 15 vertici (16,7 e 16,6) restano fuori: Box2D ha al massimo 8 vertici per poligono
(`B2_MAX_POLYGON_VERTICES`).

### Prove e soglie

**P1 — Determinismo.**

- La stessa scena con lo stesso seme, ripetuta due volte nello stesso processo e in due processi, deve dare la stessa
  impronta FNV-1a dei byte dello stato.
- L'impronta di una scena fissa è scritta nel test come valore misurato. Se cambia su un'altra macchina o con un altro
  V8, la prova fallisce.
- Soglia: uguaglianza bit per bit.

**P2 — Coulomb sul piano inclinato.** Il blocco quadrato ha lato 0,2 m e μ = 0,5; il piano è inclinato ruotando la
gravità.

- A θ = θc − 0,5°, dopo 3 s il blocco deve avere |v| ≤ g·Δt·ε₃₂ per passo, cioè fermo entro un arrotondamento di
  float.
- A θ = θc + 0,5° e θc + 2°, l'accelerazione misurata fra 1 e 3 s deve coincidere con g(sin θ − μ cos θ) entro
  l'errore relativo dell'accumulo di n passi in float32: n · sotto · ε₃₂ = 240 · 4 · 1,19·10⁻⁷ = 1,1·10⁻⁴.
- Nota: i valori di P2 li ho già visti, quindi questa prova è una conferma, non una scoperta.

**P3 — Angolo di riposo.** Per ognuna delle 9 righe della tabella si fanno 5 semi, cioè 10 fianchi.

- θ_B è la media dei 10 fianchi e σ_B il suo errore standard (deviazione standard/√10).
- La prova passa se

  |θ_B − θ_M| ≤ 2 √(σ_B² + σ_M² + 0,3²)

  dove σ_M è la barra di Matuttis presa come errore della media (l'articolo non dice se sia deviazione o errore; la
  lettura come errore della media è la più severa per noi).

**P4 — Gli andamenti** (con σ dello scarto = √ della somma dei quadrati dei due σ_B):

- (a) crescita: θ_B(0,4) − θ_B(0,2) > 2σ;
- (b) saturazione: |θ_B(0,6) − θ_B(0,5)| ≤ 2σ;
- (c) calo con il numero di vertici: θ_B(5) − θ_B(8) > 2σ.

Le differenze di modello, dichiarate, sono queste:

- **Contatto.** Box2D ha corpi rigidi con contatto "soft step" (Catto 2024: molla-smorzatore sulla compenetrazione,
  30 Hz, rapporto di smorzamento 10), un attrito di Coulomb sull'impulso e la media geometrica √(μ₁μ₂) per l'attrito
  (qui uguale per tutti i corpi, quindi μ). Matuttis ha corpi morbidi con forza ∝ area di sovrapposizione.
- **Restituzione:** 0 contro "< 1".
- **N:** 1000 contro circa 3000.
- **Diametro medio:** 0,2 m (Box2D lavora fra 0,1 e 10 m; l'angolo non dipende dalla scala per grani rigidi senza
  coesione).
- **Tramoggia:** pareti a 60° per svuotarla del tutto. Nella loro Fig. 6 pareti più dolci trattengono uno strato di
  grani.

Un fallimento di P3 o P4 sarà un risultato da riportare, non un motivo per cambiare la scena dopo.

**Finestra del fit (fissata qui):**

- tratti di ½ d;
- per ogni tratto il grano più alto;
- solo i tratti con altezza fra il 20 % e l'80 % della cima, dove la cima è il tratto più alto;
- le pareti del mucchio a destra e a sinistra della cima.

Fuori finestra restano il piede, che si raccorda al pavimento, e la punta, che è arrotondata e sta sotto la bocca.

## 3. MPM su GPU con atomici interi: soglie, fissate prima di misurare

Questa sezione è stata committata prima delle misure di §4.

**Prova di funzionamento già fatta (dichiarata):** una corsa a a = 1 con risoluzione 8, φ = 30° e E = 10⁶ Pa, durata
4 s. Ha dato (L∞ − L0)/L0 = 1,67 e H∞/L0 = 0,48, con zero saturazioni. Quei valori di E e φ non sono quelli della serie
qui sotto.

**Dove gira.** Nel contenitore non c'è una GPU. WebGPU gira nel Chromium di Playwright con l'adattatore SwiftShader
(Vulkan in software, `strumenti/gpu_banco.mjs`), lo stesso codice WGSL che girerebbe su una GPU vera. Questo chiude
anche la lacuna "WebGPU non provabile" del compito 3.

**Leggi:**

- MLS-MPM con APIC: Hu et al. 2018, ACM TOG 37(4):150 [a memoria].
- Sabbia di Drucker–Prager nella deformazione di Hencky, con il ritorno di Klár et al. 2016, ACM TOG 35(4):103 §5
  [a memoria, confrontato con l'esempio sand di Taichi]:
  - α = √(2/3) · 2 sin φ/(3 − sin φ);
  - in trazione (tr ε > 0) → ε = 0;
  - se δγ = ‖ε̂‖ + (2λ + 2μ)/(2μ) · tr ε · α > 0 → ε ← ε − δγ ε̂/‖ε̂‖.
- Senza incrudimento e senza correzione di volume (dichiarato).
- Attrito di Coulomb tan φ sulla base e sulla parete.

**Atomici interi.** La massa e la quantità di moto si sommano sulla griglia con `atomicAdd` su i32 in virgola fissa.

- Scale: 2³¹/(4·(3·ppc)²·m) per la massa e 2³¹/(4·(3·ppc)²·m·v_max) per la quantità di moto, con v_max = dx/dt (CFL).
- La somma intera è associativa: il risultato non dipende dall'ordine dei fili né da quello delle particelle.
- Non garantito: l'uguaglianza fra GPU diverse, perché WGSL non impone log, exp e sqrt arrotondati correttamente.

**Il riferimento** [letto: Staron e Hinch 2005, arXiv physics/0501022, §III–IV]. Per la colonna quasi-2D che crolla
contro una parete (Lube, Huppert, Sparks, Freundt 2005, Phys. Rev. E 72, 041301, come riportata da Staron e Hinch):

- (L∞ − L0)/L0 = 1,2 a per a ≲ 2,3;
- (L∞ − L0)/L0 = 1,9 a^(2/3) per a ≳ 2,3.

Le simulazioni DEM di Staron e Hinch danno 2,5 a e 3,25 a^(2/3), con la transizione verso a ≈ 2–2,5. Il prefattore
dipende dal materiale (Balmforth e Kerswell 2005); la forma della legge (lineare, poi esponente 2/3) no.

**Parametri:**

- Colonna di larghezza L0 = 0,1 m, ρ = 1500 kg/m³, ν = 0,3 [a memoria, valore tipico per la sabbia], 2×2 particelle
  per cella.
- φ = θ_B(pentagoni, μ = 0,6) misurato in §2, arrotondato al decimo di grado: la frizione macroscopica del materiale
  presa dai grani di Box2D. La base e la parete hanno tan φ.
- E = ρ g (8 L0)²/(L0/16), cioè il cedimento elastico della colonna più alta, alla risoluzione 16, vale mezza cella.
- dt = dx/(3c), con c = √((λ + 2μ)/ρ).
- Durata T = 40 √(max(H0, L0)/g).
- La corsa si misura dal fronte, la x massima delle particelle.

**Serie:**

- a ∈ {0,5; 1; 1,5; 2; 3; 4; 6; 8} alla risoluzione 16 (L0 = 16 celle);
- a = 2 anche alle risoluzioni 8 e 32;
- a = 2 anche con E ×4.

### Soglie

**M1 — Determinismo.**

- Due corse uguali (a = 1, risoluzione 8) danno la stessa impronta FNV-1a dello stato finale.
- La stessa corsa con l'ordine delle particelle mescolato (semi 1 e 2), riportata all'ordine originale, dà la stessa
  impronta.
- Soglia: uguaglianza bit per bit.

**M2 — Aritmetica intera.** Zero saturazioni della virgola fissa e zero tagli di v_max in ogni corsa della serie.

**M3 — Forma della legge.** Si confrontano due modelli che passano per l'origine, k₁ a e k₂ a^(2/3), con i minimi
quadrati e senza soglie numeriche:

- per a ≤ 1,5 il modello lineare ha lo scarto quadratico medio minore;
- per a ≥ 3 lo ha il modello con esponente 2/3.

**M4 — Fronte fermo.** In ogni corsa il fronte si sposta meno di ½ cella nell'ultimo quarto della durata.

**Confronti** (riportati, non prove superate o fallite):

- k₁ contro [1,2 di Lube; 2,5 di Staron e Hinch];
- k₂ contro [1,9; 3,25];
- la transizione a* = (k₂/k₁)³ contro 2,3;
- l'esponente libero del fit a ≥ 3 contro 2/3;
- la convergenza in risoluzione (8, 16, 32) con la stima di Richardson;
- la sensibilità a E ×4.

## 2. Misure Box2D

### 2.0 Correzione dichiarata (dopo la prima serie, prima della seconda)

**Cosa è successo.** La prima serie (40 corse, `strumenti/misure/mucchio_n1000_bocca6.jsonl`) usava una bocca della
tramoggia di 6 d. Era un numero scelto a mano, non derivato. In 9 corse su 40 (8 delle 15 a μ ≥ 0,5 con 5–6 vertici, e
una a 7 vertici) la tramoggia si è intasata per archi: è il blocco noto delle tramogge 2D con bocca di pochi diametri
(To, Lai e Pak 2001, Phys. Rev. Lett. 86, 71 [a memoria]). Il "grano più alto" era allora un grano rimasto in
tramoggia (h = 9–15 m invece di ≈ 4 m), e il fit dei fianchi era vuoto o assurdo.

C'era anche un difetto dell'analisi: i fit vuoti (NaN, scritti `null` nel JSON) entravano nelle medie come 0. Da qui
le deviazioni standard di 10–20° a μ ≥ 0,5.

**Correzioni:**

- bocca a 12 d;
- una corsa è valida solo se, alla fine, nessun grano è sopra la bocca meno un diametro (`intasati` = 0, contati da
  `angoloFianchi`);
- l'analisi scarta i fianchi senza fit.

**Restano uguali:** le soglie P1–P4, la finestra del fit, N, T e i semi. La serie grezza resta nel repository; il suo
esito, con i difetti, è in §2.2.

### 2.1 P1 e P2 [misurato] (`test/test_granelli.mjs`)

**P1 — passa.**

- Due motori distinti nello stesso processo danno la stessa impronta.
- L'impronta della scena fissa (60 pentagoni, 2 s) è `2cc048f1` sia nel V8 di Electron sia in Node 22.
- Dopo la correzione della bocca l'impronta è cambiata, da `27ebd98d`: la scena era diversa.

**P2 — passa.**

| Inclinazione | Risultato | Soglia |
|---|---|---|
| θc − 0,5° | \|v\| = 9,1·10⁻⁹ m/s | 9,75·10⁻⁹ |
| θc + 0,5° | errore relativo su a = 1,4·10⁻⁶ | 1,1·10⁻⁴ |
| θc + 2° | errore relativo su a = 2,3·10⁻⁵ | 1,1·10⁻⁴ |

Box2D riproduce Coulomb: l'attrito è applicato sull'impulso, con la stessa soglia statica e dinamica.

### 2.2 Angolo di riposo [misurato] (N = 1000, 5 semi, 10 fianchi per riga)

Per ogni riga, θ_M ± barra è il valore di Matuttis e la soglia P3 è 2√(σ_B² + σ_M² + 0,3²).

| Vertici | μ | θ_M | Serie 1: bocca 6 d (solo le corse non intasate) | Serie 2: bocca 12 d (ufficiale) | Soglia P3 (serie 2) | P3 (serie 2) |
|---|---|---|---|---|---|---|
| 5 | 0,2 | 19,0 ± 1,55 | 13,1 ± 0,4 | 0,8 ± 0,3 | 3,2 | no |
| 5 | 0,3 | 23,0 ± 1,1 | 23,0 ± 0,5 | 9,5 ± 0,4 | 2,4 | no |
| 5 | 0,4 | 26,4 ± 0,2 | 25,1 ± 1,4 | 21,3 ± 0,6 | 1,5 | no |
| 5 | 0,5 | 27,1 ± 0,75 | 27,8 ± 0,9 (4 fianchi) | 21,6 ± 0,7 | 2,1 | no |
| 5 | 0,6 | 26,7 ± 0,7 | 29,0 ± 1,8 (4 fianchi) | 21,3 ± 0,9 | 2,3 | no |
| 6 | 0,6 | 24,8 ± 0,5 | 28,1 ± 1,3 (6 fianchi) | 20,8 ± 0,5 | 1,6 | no |
| 7 | 0,6 | 20,3 ± 0,9 | 25,2 ± 1,3 (8 fianchi) | 18,4 ± 0,9 | 2,7 | sì |
| 8 | 0,6 | 16,9 ± 1,3 | 23,3 ± 0,9 | 17,6 ± 0,8 | 3,1 | sì |

**P4, serie 2 — passano tutte e tre:**

- (a) crescita: θ(0,4) − θ(0,2) = 20,5 ± 0,7;
- (b) saturazione: |θ(0,6) − θ(0,5)| = 0,3 ± 1,1;
- (c) calo con i vertici: θ(5) − θ(8) = 3,7 ± 1,2.

**Esito: P3 fallisce in 6 righe su 8.** Le due serie insieme dicono il perché.

- L'angolo misurato dipende dalla **portata** della tramoggia, cioè da come il mucchio si prepara.
  - Con la bocca larga la tramoggia si svuota in 7–12 s e il mucchio si forma per scarico e spandimento: a μ = 0,2 resta uno strato quasi piatto, alto 1,5 m su una base di circa 30 m.
  - Con la bocca stretta la tramoggia si svuota in 14–30 s, il mucchio cresce per valanghe sulla superficie, come in Matuttis ("the buildup of the heaps takes only place via avalanches"), e per μ = 0,3–0,6 i pentagoni tornano sui loro valori. Ma la tramoggia si intasa.
- L'articolo non dà la larghezza della bocca, quindi la portata di riferimento non è nota. Il confronto quantitativo resta aperto.
- La forma della dipendenza (crescita poi saturazione con μ, calo con il numero di vertici) è riprodotta in entrambe le serie.
- In nessuna delle due serie si riproduce il valore a μ = 0,2: Box2D è più basso. Una spiegazione possibile [ipotesi]: Box2D usa un unico μ per attrito statico e dinamico e non ha resistenza al rotolamento.

**Esperimento successivo (non fatto):** l'angolo contro la bocca (6, 8, 10 d) a μ = 0,6, con le corse intasate scartate, oppure un versamento a portata fissa (un grano ogni Δt da una sorgente puntiforme), che non si intasa. Le soglie vanno fissate prima.

## 4. Misure MPM [misurato] (φ = 21,3°, E = 1,51 MPa, dt = 5,7·10⁻⁵ s, SwiftShader)

**M1 — passa.**

- Due corse (a = 1, risoluzione 8) e due con l'ordine delle particelle mescolato (semi 1 e 2) danno lo stesso stato finale bit per bit: impronta `a86d0c13`.
- La somma intera è indipendente dall'ordine anche in pratica, non solo per costruzione.

**M2 — passa:** zero saturazioni e zero tagli di v_max in tutte le 15 corse.

**M4 — passa:** il fronte è fermo nell'ultimo quarto in tutte le corse.

| a | (L∞ − L0)/L0 | H∞/L0 | Particelle | Tempo di calcolo |
|---|---|---|---|---|
| 0,5 | 1,38 | 0,30 | 512 | 39 s |
| 1 | 3,16 | 0,41 | 1024 | 57 s |
| 1,5 | 4,84 | 0,47 | 1536 | 97 s |
| 2 | 6,53 | 0,54 | 2048 | 140 s |
| 3 | 10,49 | 0,59 | 3072 | 246 s |
| 4 | 13,65 | 0,63 | 4096 | 418 s |
| 6 | 19,06 | 0,63 | 6144 | 761 s |
| 8 | 23,72 | 0,63 | 8192 | 1137 s |

**M3 — passa, ma di misura per a ≥ 3:**

- per a ≤ 1,5 il lineare scarta meno (rms 0,13 contro 0,51);
- per a ≥ 3 vince a^(2/3) (rms 0,90 contro 1,04).

**Confronti:**

| Grandezza | MPM | Riferimento |
|---|---|---|
| k₁ | 3,17 | 1,2 (Lube); 2,5 (Staron e Hinch) |
| k₂ | 5,70 | 1,9; 3,25 |
| a* = (k₂/k₁)³ | 5,8 | 2,3 |
| esponente libero per a ≥ 3 | 0,83 ± 0,02 | 2/3 |
| E ×4 a a = 2 | −3,6 % sulla corsa | — |
| H∞/L0 per a ≥ 4 | ≈ 0,63, costante | — |

- k₁ e k₂ stanno sopra entrambi i riferimenti. È atteso con φ = 21,3°, più basso dei materiali di laboratorio, e con il fronte preso come x massima.
- La costanza di H∞/L0 per a ≥ 4 è il comportamento noto: la cima non sente la colonna sopra circa 2,5 L0 (Staron e Hinch §V).

**Convergenza: NON c'è.** A a = 2 le risoluzioni 8, 16 e 32 danno 5,79, 6,53 e 7,70: la corsa cresce con la risoluzione, l'ordine osservato è negativo e Richardson non si applica.

- Causa probabile: il fronte è la x massima di una particella. Un continuo di Drucker–Prager senza coesione si assottiglia in una lingua spessa una particella, che a risoluzione più fine arriva più lontano.
- Una definizione del fronte a spessore finito (dove l'altezza scende sotto un decimo di L0, per esempio) va fissata prima di rimisurare.
- Il numero della corsa MPM quindi non è ancora una grandezza convergente; la forma della legge sì, nei limiti di M3.

## 5. Lacune

**Box2D:**

- il confronto quantitativo dell'angolo di riposo dipende dalla portata, che il riferimento non dà (§2.2);
- non si possono provare 10 e 15 vertici (al massimo 8);
- manca l'attrito statico distinto da quello dinamico.

**MPM:**

- la corsa non converge in risoluzione con il fronte come x massima (§4);
- manca l'incrudimento e la correzione di volume di Klár;
- φ viene dalla serie Box2D, con le riserve di §2.2;
- l'uguaglianza fra GPU diverse non è garantita: è provata solo su SwiftShader;
- la velocità su una GPU vera non è misurata.

## 6. Collegamenti

- **Ganci dichiarati, non fatti:**
  - una vista che voglia frane a grani crea il mondo con `caricaGranelli(byte)` e a ogni fotogramma chiama `passo(1/120, 4)` e `leggi()`;
  - la sabbia continua passa per `creaMPM(device, parametriMPM(…), pos)` con un `GPUDevice`.
- Nessun file esistente è toccato; i tre file della resa restano intatti.
- `src/camera/geologia.js` dichiara "niente frane": qui c'è il motore, l'aggancio alla geologia spetta al coordinatore.
- **Provare:**
  - `node strumenti/nodo.cjs test/test_granelli.mjs`, circa 5 s;
  - `node test/test_mpm_gpu.mjs`, circa 1 min, con Chromium di Playwright.
- **Ricostruire:** `strumenti/costruisci_granelli.sh` scarica Box2D al commit fissato.

## 7. Le due misure aperte: soglie, fissate prima di misurare

### 7.1 Angolo di riposo contro la portata (Box2D)

**Scena nuova** (`mucchioVersato`, `strumenti/versa.mjs`), senza tramoggia.

- Un grano ogni 1/Q s parte fermo da una sorgente puntiforme, x = ±d/4 dal seme, a 2 d sopra il grano più alto entro
  2 d dall'asse.
- La caduta resta di circa 2 d. Non può intasarsi.
- Pavimento, pareti, forme, N = 1000, semi, finestra del fit e P3 sono gli stessi di §0.

**Prove già fatte (dichiarate):**

- 60 grani a Q = 40/s, solo per vedere che la scena funziona;
- 1000 grani a Q = 40/s (5 vertici, μ = 0,6, seme 1), solo per il tempo: 7 s di calcolo, h = 3,3 m. L'angolo non
  l'ho letto.

**Portate:** Q ∈ {40, 20, 10, 5} grani/s per tutte le 8 righe (5 semi, 10 fianchi ciascuna).

**P5 — convergenza in portata.** Per ogni riga, Q* è la portata più alta tale che |θ(Q*) − θ(Q*/2)| ≤ 2σ, con
σ = √(σ²(Q*) + σ²(Q*/2)). Se nessuna coppia converge, la riga è dichiarata non convergente.

**P3** si applica a θ(Q*/2), con la stessa formula di §0.

**P4** come in §0, sui θ(Q*/2).

### 7.2 Il fronte dell'MPM a spessore finito

**Definizione.** Il profilo è la cima delle particelle per colonna larga dx. Il fronte a soglia h_f è il bordo
destro dell'ultima colonna con cima ≥ h_f·L0.

**Candidati:** h_f ∈ {1/8, 1/16, 1/32}.

- L'estremo alto 1/8 viene dalla condizione h_f ≤ H∞/2 per tutti gli a della serie, con H∞/L0 minimo = 0,30 (a = 0,5,
  §4).
- 1/4 escluso: in una prova a a = 0,5 e risoluzione 8 è risultato sopra il deposito (fronte −0,75). L'ho visto prima
  di scrivere questa regola, e lo dichiaro.

**Serie.** Si ripete tutta la serie di §4 (gli stessi parametri e gli stessi a), perché gli stati finali non erano
stati salvati. Ora il profilo è scritto nel JSON.

**M5 — convergenza in risoluzione** (a = 2, risoluzioni 8, 16 e 32). Un h_f converge se |f₃₂ − f₁₆| < |f₁₆ − f₈|,
cioè se l'ordine osservato è positivo. Si usa il più piccolo h_f che converge; se nessuno converge, la corsa MPM resta
dichiarata non convergente.

**Con l'h_f scelto** si rifanno M3 e i confronti di §4. M1, M2 e M4 restano come prima.

### 7.3 Esiti della serie a portata variabile [misurato] (`strumenti/misure/versa_n1000.jsonl`, 160 corse; `node strumenti/nodo.cjs strumenti/analisi_versa.mjs`)

θ in gradi, media ± σ su 5 semi × 2 fianchi.

| vertici, μ | Q=40 | Q=20 | Q=10 | Q=5 | Q* (P5) | θ(Q*/2) | θ_M | P3 |
|---|---|---|---|---|---|---|---|---|
| 5, 0,2 | 4,9 ± 0,7 | 4,9 ± 0,6 | 6,0 ± 0,5 | 11,3 ± 0,6 | 40 | 4,9 | 19 ± 1,6 | no |
| 5, 0,3 | 6,4 ± 1,0 | 8,8 ± 1,0 | 14,3 ± 1,4 | 19,5 ± 0,9 | 40 | 8,8 | 23 ± 1,1 | no |
| 5, 0,4 | 10,0 ± 1,2 | 16,8 ± 2,0 | 20,0 ± 1,7 | 25,6 ± 1,4 | 20 | 20,0 | 26,4 ± 0,2 | no |
| 5, 0,5 | 16,0 ± 2,5 | 20,0 ± 2,0 | 23,0 ± 2,1 | 27,5 ± 1,3 | 40 | 20,0 | 27,1 ± 0,8 | no |
| 5, 0,6 | 17,1 ± 2,7 | 21,3 ± 3,0 | 25,0 ± 2,2 | 27,0 ± 1,7 | 40 | 21,3 | 26,7 ± 0,7 | sì |
| 6, 0,6 | 15,8 ± 2,9 | 17,7 ± 2,1 | 21,9 ± 1,6 | 26,3 ± 1,8 | 40 | 17,7 | 24,8 ± 0,5 | no |
| 7, 0,6 | 14,2 ± 2,3 | 15,9 ± 2,0 | 20,3 ± 1,9 | 25,6 ± 1,7 | 40 | 15,9 | 20,3 ± 0,9 | sì |
| 8, 0,6 | 13,9 ± 2,6 | 14,4 ± 2,1 | 19,1 ± 1,7 | 22,4 ± 1,0 | 40 | 14,4 | 16,9 ± 1,3 | sì |

**P3 passa in 3 righe su 8.**

**P4:**

| | misura | esito |
|---|---|---|
| P4a | 15,1 ± 1,8 | passa |
| P4b | 1,3 ± 3,6 | passa |
| P4c | 6,9 ± 3,6 | non passa |

**Lettura.** P5, scritta prima di misurare, trova la "convergenza" fra Q = 40 e Q = 20, dove gli errori sono grandi.
Ma θ cresce ancora in modo netto da 10 a 5 in **tutte** le righe. La convergenza di P5 è quindi spuria: la regola
prende la prima coppia compatibile entro 2σ, e con σ di 2–3° questo succede anche lontano dal plateau.

L'esito ufficiale resta quello della regola. In sostanza **l'angolo non è convergente in portata a Q ≥ 5**.

Solo come confronto, non come prova:

- θ(5) si avvicina a θ_M per μ ≥ 0,4 con 5 vertici;
- θ(5) supera θ_M per 7 e 8 vertici.

Il prossimo passo sarebbe Q ∈ {2,5; 1,25}, con una P5 riscritta che chieda due coppie consecutive compatibili. La
nuova regola va fissata prima della nuova serie.

### 7.4 Seconda serie: portate più basse e P5 più severa (regola fissata PRIMA della serie)

**Portate aggiunte:** Q ∈ {2,5; 1,25} grani/s. Righe, semi, N e T sono gli stessi di §7.1. I dati di Q ∈ {40, 20, 10, 5}
si riusano.

**P5′.** Q* è la portata più alta tale che **entrambe** le coppie consecutive (Q*, Q*/2) e (Q*/2, Q*/4) soddisfano
|Δθ| ≤ 2σ, con σ come in P5. Due coppie consecutive compatibili escludono la convergenza spuria di §7.3, dove una sola
coppia ad alta portata, con σ larga, bastava.

**P3 e P4** si applicano a θ(Q*/4), cioè al valore più lento della terna. Se nessuna terna converge, la riga resta
dichiarata non convergente.

### 7.4.1 Esito della seconda serie [misurato] (`strumenti/analisi_versa_7b.mjs`)

| riga | 40 | 20 | 10 | 5 | 2,5 | 1,25 | θ_M |
|---|---|---|---|---|---|---|---|
| 5 0,2 | 4,9 | 4,9 | 6,0 | 11,3 | 18,9 | 17,5 | 19,0 |
| 5 0,3 | 6,4 | 8,8 | 14,3 | 19,5 | 28,2 | 27,8 | 23,0 |
| 5 0,4 | 10,0 | 16,8 | 20,0 | 25,6 | 31,7 | 30,6 | 26,4 |
| 5 0,5 | 16,0 | 20,0 | 23,0 | 27,5 | 32,1 | 37,2 | 27,1 |
| 5 0,6 | 17,1 | 21,3 | 25,0 | 27,0 | 34,0 | 35,8 | 26,7 |
| 6 0,6 | 15,8 | 17,7 | 21,9 | 26,3 | 33,1 | 33,0 | 24,8 |
| 7 0,6 | 14,2 | 15,9 | 20,3 | 25,6 | 29,1 | 31,2 | 20,3 |
| 8 0,6 | 13,9 | 14,4 | 19,1 | 22,4 | 25,3 | 27,0 | 16,9 |

Errori standard 0,5–3°. **Esito ufficiale di P5′:** convergono 6 righe su 8, tutte con Q* = 40; P3 passa in 5 su 8;
P4a non calcolabile (5 0,4 non converge), P4b e P4c passano.
**Lettura:** anche P5′ è ingannata. A Q = 40, 20, 10 le σ sono di 2–3° e due coppie compatibili arrivano per caso, mentre
θ sale ancora di 8–10° fino a Q = 2,5. Il piano vero si vede solo a Q ≤ 2,5 (2,5 e 1,25 coincidono entro 2σ in 6 righe
su 8), e lì l'angolo SUPERA θ_M di 4–9° in tutte le righe tranne μ = 0,2. Lezione per le regole future: chiedere anche
che la σ della coppia sia sotto lo scarto che si vuole risolvere, o un test di tendenza. Non riscrivo P5′ dopo aver
visto i dati: l'esito ufficiale resta questo. Non apro altre serie senza una domanda del coordinatore.

### 7.5 Esiti del fronte MPM a spessore finito [misurato] (`strumenti/misure/collasso_mpm_fronti.jsonl`, 10 corse)

**M5.** Corsa (L∞ − L0)/L0 a a = 2, risoluzioni 8/16/32:

| h_f | 8 | 16 | 32 | \|f₁₆−f₈\| | \|f₃₂−f₁₆\| | ordine | converge? |
|---|---|---|---|---|---|---|---|
| 1/8 | 2,625 | 2,938 | 3,500 | 0,313 | 0,562 | −0,85 | no |
| 1/16 | 3,000 | 3,750 | 4,406 | 0,750 | 0,656 | 0,19 | sì |
| 1/32 | 3,250 | 4,375 | 5,250 | 1,125 | 0,875 | 0,36 | sì |

Secondo la regola si sceglie il più piccolo h_f che converge: **h_f = 1/32**. La convergenza è però debole: con ordine
0,36 l'estrapolazione di Richardson dà 8,3, quasi il doppio del valore a 32.

**M3 con h_f = 1/32:**

| regime | esito | dettagli |
|---|---|---|
| a ≤ 1,5 | passa | rms lineare 0,086 contro 0,328 di a^(2/3); k₁ = 2,11 |
| a ≥ 3 | non passa | a^(2/3) scarta più del lineare (rms 1,072 contro 0,244); esponente libero 0,97 ± 0,03 contro 2/3 |

**Confronto con la letteratura** (Lube 1,2 / 1,9; Staron & Hinch DEM 2,5 / 3,25): k₁ = 2,11, k₂ = 3,74, a* = 5,6
(pubblicato circa 2,3).

**M4:** passa.

**Lettura.** Il fronte a spessore finito toglie la divergenza peggiore, ma il risultato resta questo:

- la corsa MPM converge appena;
- l'MPM in questa forma (Drucker–Prager in deformazione di Hencky, attrito costante) **non riproduce il regime a^(2/3)**
  dei collassi alti: cresce quasi linearmente fino ad a = 8.

È coerente con quanto si sa del collasso di colonne con reologia ad attrito costante [a memoria]:

- Lagrée, Staron & Popinet 2011 (J Fluid Mech 686:378) trovano che μ costante sovrastima la corsa delle colonne alte;
- ci vuole la reologia μ(I) di Jop, Forterre & Pouliquen 2006.

Il passo successivo sarebbe μ(I) nell'MPM. Va nei prompt di indagine, non si improvvisa.

## 8. Reologia μ(I) nell'MPM (soglie fissate prima di misurare)

### 8.1 Fonte e metodo

**Dunatunga & Kamrin 2015**, J Fluid Mech 779:483 (arXiv 1411.5447) [letto: §2–§4, Tab. 1 e 3].

**La legge:**

- μ(I) = μ_s + (μ₂ − μ_s)/(I₀/I + 1);
- la proiezione implicita in forma chiusa delle eq. 3.11–3.16: x² − Bx + H = 0, con B = S₂ + τ̄ᵗʳ + α e
  α = ξGΔt√p, prendendo la radice minore.
- **H = S₂τ̄ᵗʳ + S₀α.** Nella resa HTML il termine α di H sembrava un refuso; rifacendo il conto da τ̄ = p·μ(I) e
  γ̇ᵖ = (τ̄ᵗʳ − τ̄)/(GΔt) il termine c'è davvero.

**I parametri** sono quelli della Tab. 1, cioè le sfere di vetro di Jop et al. 2006: μ_s = 0,3819, μ₂ = 0,6435,
ξ = 1,1233 √(m/kg), ρ_c = 1500 kg/m³.

**L'innesto nel nostro MPM:**

- si sostituisce il cono di Drucker–Prager a φ fisso;
- si lavora sul Kirchhoff di Hencky in 2D: τ̄ = √2·μ_L·|ê|, p = −(μ_L + λ)·tr e;
- la trazione (tr e > 0) resta senza sforzo, come lo stato "disconnesso" della fonte;
- l'attrito ai bordi è tan φ con φ = arctan μ_s = 20,9°.

**Differenze dichiarate rispetto alla fonte:**

- loro usano un'elasticità ipoelastica con E = 1 GPa, noi Hencky con l'E di §4;
- G compare solo nel termine di velocità α ed entra in modo coerente nel passo implicito.

### 8.2 Prove

**Serie:** la serie di §4 (a = 0,5…8) a risoluzione 16, con fronte h_f = 1/32 (scelto in §7.5).

**M3′:** gli stessi criteri di M3.

- a ≤ 1,5: il lineare scarta meno di a^(2/3);
- a ≥ 3: a^(2/3) scarta meno del lineare.

**Confronto, senza soglia:** k₁ e k₂ contro l'MPM di Dunatunga & Kamrin (Tab. 3: 2,28·a per a ≲ 2,83 e 3,24·a^0,66
per a ≳ 2,83), contro Lube (1,2 / 1,9) e contro Staron & Hinch (2,5 / 3,25).

**M4:** come prima.

### 8.3 Esito (7 corse su 8; a = 8 rilanciata dopo l'arresto per limite di tempo) [misurato]

| a | 0,5 | 1 | 1,5 | 2 | 3 | 4 | 6 |
|---|---|---|---|---|---|---|---|
| (L∞−L0)/L0 | 0,875 | 1,750 | 2,688 | 3,688 | 5,563 | 7,250 | 10,813 |

- M2 e M4 passano. M3′ a ≤ 1,5 passa (k₁ = 1,78; Dunatunga e Kamrin 2,28).
- **M3′ a ≥ 3 NON passa**: l'esponente libero è 0,961 ± 0,018, non 2/3; il lineare scarta 0,081, a^(2/3) 0,670.
- Conclusione: μ(I) da sola, a risoluzione 16, non dà il regime a^(2/3) che Dunatunga e Kamrin ottengono con la stessa
  legge. Restano due cause possibili, non distinte da questa serie: la risoluzione (loro ≥ 4 volte più fine) e la
  coesione numerica al fronte. Non apro altre serie senza una domanda del coordinatore: per il pianeta basta il
  regime a ≤ 1,5, che passa.
