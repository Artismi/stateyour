# 9 — Riempimento delle depressioni (Priority-Flood) e direzioni di flusso D∞, secondo pezzo compatibile del rapporto

## Fonti

Riempimento delle depressioni:

- **Barnes, Lehman & Mulla 2014**, Computers & Geosciences 62:117–127, "Priority-Flood" [a memoria]:
  - Alg. 1: riempimento esatto con una coda di priorità che parte dai bordi;
  - Alg. 3: variante +ε, che dà una superficie a pendenza strettamente positiva usando il successivo numero in virgola
    mobile (nextafter).
- **Planchon & Darboux 2001**, Catena 46:159–176 [a memoria]: il riempimento iterativo. Qui serve **solo come
  riferimento indipendente**.

Direzioni di flusso:

- **Tarboton 1997**, Water Resources Research 33(2):309–319, D∞ [a memoria]:
  - otto faccette triangolari;
  - s₁ = (e₀ − e₁)/d₁, s₂ = (e₁ − e₂)/d₂, r = atan2(s₂, s₁), con r ristretto a [0, atan(d₂/d₁)];
  - angolo = a_f·r + a_c·π/2 (Tab. 1);
  - il flusso si divide tra i due vicini della faccetta in proporzione lineare all'angolo.
- La prova del cono (area specifica a = r/2 per flusso divergente) è quella del lavoro, ricavata qui dalla geometria.

Il progetto ha già D8 in `src/camera/geologia.js`. Quel file non si tocca; il D8 di confronto è riscritto dentro il test.

## Prove e soglie (fissate prima)

**PF1 — Riempimento esatto.** Su 50 rilievi casuali 64×64 (seme fisso, 8 vicini, bordi come uscite), Priority-Flood
deve coincidere **bit per bit** con Planchon–Darboux a ε = 0. I due metodi scelgono valori fra quelli presenti, quindi
l'uguaglianza esatta è la soglia giusta.

**PF2 — Proprietà del riempimento:** Z' ≥ Z ovunque, e ogni cella interna ha un vicino con Z' ≤ Z'(cella).
Soglia: nessuna eccezione.

**PF3 — Variante +ε:** ogni cella interna ha un vicino **strettamente** più basso, e Z'' ≥ Z'.
Soglia: nessuna eccezione.

**D1 — Piani.** Su z = −(cos θ·x + sin θ·y), per 64 angoli θ ∈ [0, 2π) a passo fisso, l'angolo D∞ di una cella interna
è θ entro 16 ulp di 2π, cioè 16·2⁻⁵²·2π.

**D2 — Conservazione.** Su ciascun rilievo di PF1 riempito con ε, la somma delle aree uscite dai bordi è uguale al
numero di celle. Tolleranza: N·2⁻⁵²·N, con N = numero di celle (errore di arrotondamento delle somme).

**D3 — Cono divergente** z = −r, griglie 64² e 128².

- Errore medio relativo di a contro r/2, nell'anello R/4 ≤ r ≤ R/2 (R = semilato). L'anello evita il vertice e il bordo.
- Soglie relative, senza numeri messi a mano:
  - (i) l'errore di D∞ è minore di quello di D8 a entrambe le risoluzioni;
  - (ii) l'errore di D∞ a 128 è minore che a 64.

**D4 — Determinismo:** l'impronta FNV-1a delle aree D∞ dei 50 rilievi è uguale in due esecuzioni.

## Esiti [misurato] (`node strumenti/nodo.cjs test/test_idrologia.mjs`, 3 s)

**Riempimento:**

| Prova | Esito |
|---|---|
| **PF1** | 50 rilievi su 50 uguali bit per bit a Planchon–Darboux. Passa. |
| **PF2** | Nessuna eccezione. Passa. |
| **PF3** | Nessuna eccezione. Passa. |

**Flusso:**

| Prova | Esito |
|---|---|
| **D1** | Scarto massimo 8,9·10⁻¹⁶ rad, soglia 2,2·10⁻¹⁴. Passa. |
| **D2** | Peggior errore pari a 4,9·10⁻⁴ della tolleranza. Passa. |
| **D3(i)** | Errore medio relativo D∞ 0,055 (64) e 0,089 (128), contro D8 0,444 e 0,446. Passa. |
| **D3(ii)** | **Non passa.** L'errore di D∞ cresce raffinando la griglia. |
| **D4** | Impronta `f1b1e819`. Passa. |

**Lettura di D3(ii).** La soglia presupponeva che l'errore di D∞ calasse con h, e la misura dice di no. Per un flusso
divergente l'errore di D∞ non è di troncamento: è la **dispersione** dovuta alla divisione lineare fra i due vicini, e
si accumula con il numero di celle attraversate. A 128 ogni linea di flusso attraversa il doppio delle celle.

Tarboton 1997 parla di dispersione "piccola", non nulla [a memoria]. Non lo correggo e non cambio la soglia. Resta un
limite noto di D∞, da tenere presente se si usano le aree a risoluzioni diverse.

Un'alternativa che riduce la dispersione è il flusso multiplo a ripartizione triangolare MD∞ (Seibert & McGlynn 2007).
Non letto: va in un prompt di indagine.

## Cosa resta

- **Aggancio con `geologia.js`.** Il file ha già D8 e la legge di potenza della corrente. Sostituirvi D8 con D∞ e
  premettere il riempimento è un aggancio del ramo principale.
- **Sedimenti.** Il trasporto è il pezzo 6 del rapporto, ancora da fare.
