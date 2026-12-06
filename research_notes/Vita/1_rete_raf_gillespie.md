# 1 — Rete del luogo, RAF di Hordijk–Steel, Gillespie deterministico per indirizzo

*Prototipo 1 della chat «vita» (ramo `claude/vita`), 5 dicembre 2026.*

- **Codice:**
  - `src/vita/raf.js`;
  - `src/vita/gillespie.js`.
- **Prova:** `test/test_vita.mjs` (15 controlli, circa 20 s col motore dell'app).

## Fonti

Le marche sono quelle di `0_mappa.md`.

- **Hordijk e Steel 2016**, «Autocatalytic sets in polymer networks with variable catalysis distributions», [arXiv:1605.03919](https://arxiv.org/abs/1605.03919) [V, testo intero estratto dal PDF]. Ne vengono:
  - la definizione del modello del polimero binario e l'esempio n = 5, t = 2: |X| = 62, |R| = 196 (Fig. 2);
  - f = p·|R|;
  - la regola di potatura della maxRAF (§2);
  - «n = 10, t = 2, p = 0,0000792 [giving a probability Pn of 0,50]» (§6.1);
  - la pendenza sperimentale di f(n) a P = 0,5, «just under 0,02», contro 1,63 della teoria (Tab. 1).
- **Hordijk e Steel 2004**, J. Theor. Biol. 227, 451: definizione di RAF e algoritmo [Va, attraverso la fonte del 2016, che la cita come [7]].
- **Gillespie 1977**, J. Phys. Chem. 81, 2340 (algoritmo diretto) e **1976**, J. Comput. Phys. 22, 403 (propensioni) [R].
- **Anderson, Craciun e Kurtz 2010**, Bull. Math. Biol. 72, 1947; **Jahnke e Huisinga 2007**, J. Math. Biol. 54, 1: il prodotto di Poisson come stato stazionario [R].
- **Hörmann 1993**, Insurance Math. Econ. 12, 39 (PTRS) [R]: le costanti sono quelle dell'articolo e la prova le controlla.
- **Brønsted e Pedersen 1924**; **Jencks 1969**, cap. 3: catalisi acido–base generale [R].

## Equazioni

- **RAF.** R′ ⊆ R non vuoto, e per ogni r ∈ R′ valgono due condizioni:
  - (RA) un catalizzatore di r sta in F ∪ prodotti(R′);
  - (F) i reagenti di r stanno in cl_R′(F).

  La **maxRAF** è il punto fisso di R′ ← {r ∈ R′ che soddisfano (RA) e (F) rispetto a cl_R′(F)}.
- **Gillespie.**
  - Tempo all'evento: τ = −ln(1 − u₁)/a₀.
  - Reazione μ: Σ_{j<μ} a_j < u₂·a₀ ≤ Σ_{j≤μ} a_j.
  - Propensioni: k·N_A·V, poi k·x, poi k·x_A·x_B/(N_A·V), poi k·x(x − 1)/(N_A·V).
- **Catalisi generale nel luogo**, sulla scala di `catalisi()`, dove l'acqua solvente vale 1:
  - base: g_x = c·φ_b·10^(8,4 − 0,6·(15,7 − pK));
  - acido: g_x = c·φ_a·10^(7,6 − 0,6·(pK + 1,74)).

  Le rette di Brønsted sono ancorate ai punti di OH⁻ e H₃O⁺ che il codice usa già, con la stessa pendenza 0,6. **x catalizza r** se g_x ≥ il fondo del luogo per r, cioè se x almeno raddoppia la velocità. Per gli ioni, g è la differenza di `catalisi()` con e senza lo ione. Una specie non catalizza una reazione di cui è reagente o prodotto.

## Parametri e incertezza

| Parametro | Valore | Incertezza e trattamento |
|---|---|---|
| pendenza di Brønsted | 0,6 (già in `molecole_reazioni.js`) | scarto tipico ×10 attorno alla retta → **banda**: maxRAF con g ÷ 10 («robusta»), g («centrale»), g × 10 («larga») |
| superficie minerale | ×30 (**parametro libero** del codice esistente) | i minerali catalizzano **solo** con `minerali: true`; di suo sono esclusi |
| volume del poro | da `minerali_celle.js` (aggancio da fare) | nessun numero nuovo qui |

## Determinismo

- **Gillespie:** l'evento e usa le estrazioni 2e e 2e+1 di `serie(indirizzo, 'vita/gillespie/' + nome)`, con il contatore Threefry senza stato. Le somme vanno in ordine d'indice. Il logaritmo è `logEsatto`; l'esponenziale è `expEsatto` (Cody–Waite più una serie di Taylor), entro 2,2·10⁻¹⁶ da `Math.exp`.
- **Polimero binario:** le coppie catalizzatore–reazione si estraggono con salti geometrici sulla serie `'vita/polimero binario/catalisi'`.
- **Nessuno stato globale:** la stessa chiamata dà gli stessi bit, e la prova 4 lo controlla.

## Validazione

Le tolleranze sono fissate prima e i semi sono presi in fila. Esiti col motore dell'app:

| # | Prova | Tolleranza | Esito |
|---|---|---|---|
| 1 | maxRAF contro la definizione, per forza bruta su tutti i sottoinsiemi, 200 reti da 9 reazioni | uguaglianza esatta | 200/200 (103 con una RAF) |
| 2a | polimero binario con n = 5 | \|X\| = 62, \|R\| = 196 | esatto |
| 2b | P(RAF) con n = 10, t = 2, p = 7,92·10⁻⁵, 400 istanze | 0,50 ± 3·0,025 | 0,485 |
| 3 | Gillespie nascita–morte, Poisson esatto λ = 20(1 − e⁻¹), 400 finestre | media e varianza entro 3 errori standard | 12,89 e 13,63 contro 12,64 (errori standard 0,18 e 0,91) |
| 4 | stesso indirizzo dà la stessa traiettoria; nome diverso ne dà un'altra | bit per bit | ok |
| 5 | Poisson con λ = 7,5 (inversione) e λ = 3000 (PTRS), 2000 estrazioni; expEsatto | 3 errori standard; 4·10⁻¹⁶ | ok; 2,2·10⁻¹⁶ |
| 6 | luogo di prova (CO₂ 0,9, H₂, H₂CO e HCN, Mg²⁺ 0,05 M): la catalisi è specifica, e la banda è ordinata robusta ⊆ centrale ⊆ larga | proprietà | 4 reazioni catalizzate su 42; RAF 0 ≤ 0 ≤ 26 |

**Correzione nel corso del lavoro.** La prima versione di `expEsatto` riduceva l'argomento con ln 2 in un pezzo solo e sbagliava di 8·10⁻¹⁴ vicino a |x| = 700. È stata corretta nel codice con la riduzione di Cody e Waite; la tolleranza è rimasta quella fissata.

**Che cosa dice il luogo di prova.** Nella banda larga Mg²⁺ catalizza le idratazioni, quindi c'è una RAF, ma è catalizzata dal **cibo**: il campo `autocatalitica` è falso. Nella banda centrale non ce n'è nessuna. È il risultato atteso per una rete di due generazioni da gas e da HCN/H₂CO: la vecchia `raf()` invece dava sempre una RAF appena c'era uno ione.

## Passo 1b: volume del luogo e ibrido (6 dicembre)

- **Volume.** `volumeLiquido(luogo)` è la somma delle fasi liquide di `luogoDelModello` × lato³. Non è un numero nuovo, e cambia con lo zoom: con 1 µm di lato e porosità 0,1 fa 10⁻¹⁶ L.
- **Ibrido** (`finestraIbrida`, nello spirito di Haseltine e Rawlings 2002, J. Chem. Phys. 117, 6959) [R]:
  - una reazione è **veloce** se i suoi reagenti sono continui e nella finestra scatterebbe almeno «soglia» volte, sullo stato di scala; allora diventa un'equazione differenziale (RK4);
  - le altre restano eventi, con ∫a₀ dt = −ln(1 − u);
  - senza reazioni veloci si torna al Gillespie esatto.

  La soglia è una scelta di precisione, come il pixel.
- **Errore trovato e corretto.** La prima partizione per specie lasciava discreta una specie che parte da zero (B in A ⇌ B), e il calcolo cadeva su milioni di eventi. Ora la partizione è per reazione, al punto fisso.
- **Prove** (tolleranze fissate prima):

| Prova | Tolleranza | Esito |
|---|---|---|
| continuo contro A(t) esatta | 10⁻⁹ | 6,7·10⁻¹⁶ |
| X Poisson, 400 finestre | 3 errori standard | media 10,26 e varianza 10,28 contro 10,00 |
| ibrido contro Gillespie esatto, 200 + 200 finestre | 3 errori standard della differenza | 4,87 contro 4,89 ± 0,21 |
| volume del luogo | 10⁻¹² | esatto |

## Alternative considerate

- **Catalisi a probabilità p (Kauffman, Hordijk–Steel).** Usata solo per la validazione: nel luogo la catalisi viene dalla chimica.
- **Algoritmo «next reaction» (Gibson e Bruck 2000)** o τ-leaping. Il primo è più veloce su reti grandi; il secondo è approssimato. Si passa al primo se il profilo lo chiede, con lo stesso schema di estrazioni.
- **Sotto-RAF irriducibili (Hordijk, Smith e Steel 2015).** Rimandate: servono quando le RAF del luogo saranno non banali.

## Aggancio a stateyour

Restano proposte per la chat principale, già elencate nella mappa al § 5:

- **`molecole_rete.raf`.** Può delegare a `rafDelLuogo` di `src/vita/raf.js`; la vecchia versione conta qualunque ione come catalizzatore di tutto.
- **`test/test_vita.mjs`.** Va aggiunto a `npm test`.
- **Il tempo.** `finestra()` è il regime C di una finestra, e `campioneStazionario()` il regime B per il suo stato d'inizio; l'orologio di `src/tempo/orologio.js` sceglie la finestra.
