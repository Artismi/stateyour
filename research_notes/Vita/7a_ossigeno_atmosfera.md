# 7a — La biosfera cambia l'aria: l'ossigeno atmosferico come serbatoio

*Prototipo 7a della chat «vita» (ramo `claude/vita`), 6 dicembre 2026.*

- **Codice:** `src/vita/atmosfera.js`.
- **Prova:** `test/test_vita_atmosfera.mjs`.

## Fonti (lette per intero, testo estratto dai PDF)

| Fonte | Che cosa dà | Marca |
|---|---|---|
| Catling e Claire 2005, Earth Planet. Sci. Lett. 237, 1 ([PDF](https://faculty.washington.edu/dcatling/papers_mine/Catling2005-EPSL.pdf)) | § 2.1–2.2: sepoltura di C organico 10,0 ± 3,3 e di pirite 7,8 ± 4,0 Tmol O₂/anno; sorgente totale 18,4 ± 7,8. Gli alteramenti ossidativi consumano ~5/6 (~15 Tmol), i gas riducenti ~1/6 (~3 Tmol). Serbatoio atmosfera più oceano 3,8·10⁷ Tmol. Eq. 11: K_oxy = F_source/(F_metamorfico + F_vulcanico); oggi K_oxy ≈ 6; K_oxy < 1 vuol dire aria anossica | [V] |
| Claire, Catling e Zahnle 2006, Geobiology 4, 239 ([PDF](https://faculty.washington.edu/dcatling/Claire2006-Geobiology.pdf)) | alterazione ossidativa F_W = k_W[O₂]^β con β = 1/3 (forma di Walker 1977, calibrata come per la CO₂, Holland 1978); valori nominali F_B = 10, F_W = 7, F_V = F_M = 1,5 Tmol/anno; eq. 16: [O₂] = ((F_B − F_V − F_M)/k_W)^{1/β}, con k_W = 0,021 Tmol^{2/3}/anno. Nel modello di riferimento K_oxy supera 1 a 2,425 Ga (con β = 0,4) | [V] |

## Equazioni (regime A: il tempo è una coordinata)

- **Bilancio:** dO/dt = F_B − F_R − k_W·O^β, con F_R = F_V + F_M (riducenti), in Tmol e anni. La fuga d'idrogeno è trascurata nello stato ossico (come nell'eq. 16).
- **Parametro d'ossigenazione:** K_oxy = F_B/F_R.
  - Se K_oxy ≤ 1, lo stato è anossico: O* = 0 a questo livello di modello. Le tracce fotochimiche non sono modellate.
  - Se K_oxy > 1, O* = ((F_B − F_R)/k_W)^{1/β}.
- **Tempo in forma chiusa** (β = 1/3). Con x = O^{1/3} e S = F_B − F_R: 3x²·dx/dt = S − k_W·x, quindi t(x) = −(3/k_W)·[x²/2 + (S/k_W)·x + (S²/k_W²)·ln(S − k_W·x)] + cost. L'O₂ all'istante t si ottiene invertendo t(x), che è monotona, per bisezione: nessuna integrazione a passi.
- **Aggancio alla vita.** F_B è la sepoltura di carbonio organico prodotto per fotosintesi ossigenica.
  - Se il ramo `vita/fotosintesi_ossigenica` (6a) è 0, allora F_B = 0: la sepoltura di carbonio dei fototrofi anossigenici non libera O₂ (dichiarato).
  - Se il ramo è 1, F_B è un **ingresso** dalla biosfera. Il suo legame con la produzione primaria globale (frazione sepolta) resta un passo successivo.

## Parametri e incertezza

| Parametro | Trattamento |
|---|---|
| β | 1/3 (riferimento analitico); il modello numerico di Claire usa 0,4 (dichiarato) |
| F_B, F_V, F_M | valori nominali di Claire et al. 2006; bande di Catling e Claire 2005 (F_B 10 ± 3,3; F_V 2,4 ± 1,8) |
| k_W | dalla Terra moderna (eq. 16), con O_moderno = 3,7·10⁷ Tmol (serbatoio atmosferico) |

## Determinismo

Forme chiuse e bisezione a passi fissi: nessun numero casuale.

## Validazione (tolleranze fissate prima)

| # | Prova | Tolleranza |
|---|---|---|
| 1 | k_W dalla Terra moderna contro 0,021 di Claire et al. 2006 | ±0,0005 (le cifre date) |
| 2 | stazionario: O* con i valori moderni torna a 3,7·10⁷ Tmol | 10⁻¹² relativo |
| 3 | O(t) in forma chiusa contro RK4 a passo fine, da O = 0 per 50 Ma | 10⁻⁶ relativo |
| 4 | K_oxy moderno = 10/3 ≈ 3,3 con i valori nominali; ≈ 6 con quelli di Catling (F_source 18,4, F_R ~3) | ±10% |
| 5 | rami: senza fotosintesi ossigenica F_B = 0, quindi anossico; con K_oxy < 1 anossico | proprietà |

## Risultati

Le prove girano col motore dell'app (`node strumenti/nodo.cjs test/test_vita_atmosfera.mjs`, circa 1 s): tutte e cinque passano.

| # | Esito |
|---|---|
| 1 | k_W = 0,0210 |
| 2 | scarto 1,2·10⁻¹⁵ |
| 3 | scarto 1,9·10⁻⁸ |
| 4 | 3,33 e 6,13 |
| 5 | ok |

- **Il tempo dell'ossigenazione.** Partendo da O = 0 con i flussi moderni, dopo 50 Ma l'O₂ è al 97% del valore stazionario. Una volta superato K_oxy = 1, l'aria si ossigena in decine di milioni d'anni: «un tempo geologicamente breve», come dicono Claire et al.
- **Limite della prova 4.** Controlla solo l'aritmetica dei flussi pubblicati, non una misura indipendente (dichiarato).

## Alternative e passi successivi

- **F_B dalla biosfera:** produzione primaria globale (6a per area, per le coperture) per la frazione sepolta. Va letta la frazione moderna (sepoltura su produzione primaria) con la sua fonte.
- **Lo stato anossico:** CH₄, H₂ e fuga d'idrogeno (Claire et al. 2006, eq. 13–15). Serve per la «Terra a metano» prima del GOE e per l'ossidazione lenta della crosta che fa salire K_oxy nel tempo (F_M che cala).
- **β = 0,4** del modello numerico e le bande dei flussi, per dare la banda di O*.
- **7b:** il colore del pianeta dalle coperture (riflettanze di 6a pesate per area) e il bordo rosso. Servono bande oltre i 700 nm in `colore_acqua.js`, quindi un aggancio della chat principale.

## Aggancio

- **Funzione:** `ossigenoDelPianeta(indirizzo, flussi, rami)` restituisce { Koxy, ossico, O*, O(t) }.
- **Il tempo:** O(t) va letto all'istante t di `istante.js` (regime A).
- **I flussi riducenti** F_V e F_M vengono dalla geologia del pianeta (degassamento), che è della chat principale.
- **Verso il resto del progetto:** O₂ e i suoi effetti (ozono, colore del cielo) vanno all'atmosfera del pianeta.
