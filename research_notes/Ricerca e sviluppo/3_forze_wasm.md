# Compito 3 — Le forze in WebAssembly, con gli stessi bit di JavaScript

Ramo `claude/dinamica-reversibile`. Segni: **[letto]**, **[a memoria]**, **[misurato]** come nei dossier 1 e 2.

## 0. Soglie fissate prima

- **Stessi bit:** posizioni, velocità e forze di WASM identiche a quelle di JS dopo OGNI passo. Soglia esatta.
- **Velocità:** solo misura, nessuna soglia. Per ogni sistema, nucleo e pelle: tempo per passo = mediana di R = 15 blocchi
  da 10 passi, con l'intervallo al 95% della mediana dai ranghi binomiali (n/2 ± 0,98√n), senza supporre una distribuzione.

## 1. Il metodo

- **`src/dinamica/wasm/forze_mw.c`** traduce riga per riga i due cicli di `forze()` (coppie e triplette di
  Stillinger e Weber): stesse operazioni IEEE 754, nello stesso ordine.
  - La Yukawa fra ioni resta in JS, dopo il nucleo, come prima.
  - Le liste dei vicini e le loro cache restano in JS (`mw_reversibile.js`): si copiano nella memoria del modulo solo quando
    cambiano.
- **Perché i bit sono gli stessi:**
  - +, −, ×, ÷ e √ sono arrotondate correttamente per norma, sia in WASM sia in JS;
  - `-ffp-contract=off` vieta a clang di fondere a·b + c in una fma (un solo arrotondamento invece di due);
  - niente `-ffast-math`, che riordinerebbe le somme;
  - `esp` è la stessa `e_exp.c` di fdlibm 5.3 di `mate.js` (dossier 0);
  - `Math.round` di JS (a metà verso +∞) è riscritto come `round_js`, perché il `round()` di C va a metà via dallo zero:
    serve all'immagine minima;
  - `Math.trunc` corrisponde a `__builtin_trunc`.
- **SIMD:** lo stesso sorgente con `-msimd128`. Clang vettorizza solo dove l'ordine delle operazioni non cambia, perché senza
  fast-math non può riassociare: i bit restano gli stessi, ed è verificato.
- **Costruzione:** `strumenti/costruisci_wasm.sh`, con clang 18 e wasm-ld, senza libc. I due `.wasm` sono di circa 3,5 kB.
- **Aggancio dichiarato:** `mw_reversibile.js` esporta `usaNucleo(n)`; senza chiamarla tutto resta in JS. Il lavoratore del
  bagno, del ramo principale, chiamerà una volta `usaNucleo(await caricaForzeWasm(byte))`, con i byte di
  `forze_mw_simd.wasm`.

## 2. La validazione

`test/test_forze_wasm.mjs`, col V8 di Electron:

| Prova | Esito |
|---|---|
| Scatola periodica: 1000 molecole d'acqua, 150 passi; moduli scalare e SIMD | forze identiche a ogni passo; X, V ed E identici alla fine |
| Spazio aperto: 375 particelle, 96 mobili, 11 ioni Na⁺ e Cl⁻ (triplette miste e Yukawa) | identico |
| 150 passi indietro col nucleo WASM | si torna allo stato di partenza, bit per bit |
| Pelle delle liste a 1, 2 e 3 Å | stessi bit |

## 3. Le misure

`strumenti/banco_forze.mjs`, col V8 di Electron 45 su questo contenitore cloud [misurato]. Sono numeri relativi: la macchina
dell'utente sarà diversa.

| Sistema | N | Nucleo migliore (pelle) | t_passo in ms [IC 95%] | Rispetto a JS (pelle 1 Å) | N₆₀ |
|---|---|---|---|---|---|
| Sfera aperta di 8 Å | 70 | WASM SIMD (2 Å) | 0,119 [0,115; 0,142] | ×1,99 | ~1600 (estrapolato) |
| Sfera aperta di 12 Å | 238 | WASM scalare (2 Å) | 0,617 [0,541; 0,727] | ×1,52 | ~1070 |
| Scatola periodica | 1000 | WASM SIMD (2 Å) | 4,66 [4,58; 6,21] | ×1,98 | **~600** |
| Scatola periodica 2×2×2 | 8000 | WASM SIMD (1,5 Å) | 41,8 [40,3; 47,4] | ×1,58 | ~530 |

**N₆₀** è il numero di molecole a 60 Hz con 6 passi per fotogramma: N₆₀ = N·2,78 ms / t_passo. In JS, con la pelle di 1 Å
che c'è oggi, N₆₀ è fra 300 e 380.

**Costo per coppia** (t_passo diviso per coppie entro rc più triplette contate): 80–110 ns in WASM SIMD, 100–160 ns in JS.
Le triplette sono circa il doppio delle coppie.

**Dove va il tempo** (scatola di 1000, pelle 1 Å):

| Nucleo | Passo | Nucleo WASM | Liste |
|---|---|---|---|
| JS | 7,5 ms | — | rifatte ogni ~3,8 passi |
| WASM scalare | 6,4 ms | 3,75 ms | come sopra |
| WASM SIMD | 5,4 ms | 2,9 ms | come sopra |

Il nucleo in WASM è solo ~1,3–1,7 volte più veloce del nucleo JS (≈ 7,5 − 2,6 = 4,9 ms), perché il JIT di V8 sui typed
array è già buono. Il resto, ~2,5 ms per passo, è JS fuori dal nucleo: il rifacimento delle liste, con l'ordinamento e la
cache delle gambe, la conversione delle posizioni e l'aggiornamento.

**L'effetto delle liste.** Una pelle di 1,5–2 Å invece di 1 dà un 10–20% in più: le liste si rifanno ogni ~6–8 passi invece
che ogni ~4. A 3 Å il guadagno sparisce, perché le coppie da controllare crescono come (rc + pelle)³. Gli intervalli si
sovrappongono spesso: è un effetto piccolo, al limite del rumore della macchina.

## 4. Alternative e lacune

- **WebGPU:** non misurato, è una lacuna. Il contenitore non ha GPU, e Electron qui gira come node (`strumenti/nodo.cjs`),
  senza `navigator.gpu`. Va misurato sulla macchina dell'utente, in una finestra di Electron.
  - Il problema dei bit su GPU: WGSL non garantisce né l'assenza di fma né l'ordine delle somme fra thread. Per avere gli
    stessi bit servono somme in ordine fisso per particella (niente atomici sui float) e un controllo che il compilatore
    dello shader non fonda le moltiplicazioni. Si può fare, ma va provato su ogni driver.
- **Il prossimo guadagno grande** è portare in WASM anche le liste: la griglia, la ricerca, l'ordinamento e la cache delle
  gambe. Sono oggi più di un terzo del passo. Stima, non misura: ×2–3 in totale.
- **Vettorizzare a mano** (due coppie per istruzione f64x2) dà gli stessi bit solo se le somme nelle forze restano nello
  stesso ordine: si calcolano le coppie a due a due e si sommano una alla volta. È fattibile; non è fatto.
- **La macchina:** queste misure sono su un contenitore cloud condiviso. I numeri veri per l'app vanno rifatti sulla
  macchina dell'utente, con lo stesso strumento.
