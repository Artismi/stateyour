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
