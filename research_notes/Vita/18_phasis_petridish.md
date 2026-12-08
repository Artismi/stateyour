# 18 — Analisi: reel Petri Dish Games (30/11/2026) e motore «phasis»

Fonte: reel Instagram di petridish.games (Max Pliskin, autore di *Substrate: Emergence*).
Il video non è leggibile senza login. La didascalia annuncia il «core framework» su GitHub con licenza Apache 2.0.
Il repo corrispondente è `mr-maxo-PDG/phasis`, che ha un solo commit e nessuna data di rilascio visibile.
Contenuti letti come dati, non verificati eseguendoli. Il collegamento tra reel e repo è probabile ma non certo.

## Cosa fa phasis
Simula campi continui in 3D, sparsi e su più scale, con conservazione esatta in quanti interi.
- Spazio Z³ illimitato a mattoni 8³, piramide multiscala, hash di Morton, fino a 16 ottave.
- Ogni cella ha 4 canali `i64`, quantità di moto 3D, energia, carica e una fase `u32`. I totali del mondo sono `i128`.
- **Padre ← figli** (`graduate_octant`): somma intera degli 8 figli. La fase è la media circolare (atan2 di Σsin, Σcos).
  I dettagli, cioè le «wavelet di Haar intere» (WaveletSigma), sono `figlio − baseline(padre, m)` e hanno somma zero.
- **Figli ← padre** (`reify_octant`): `q = div_euclid(P, 8)`, `r = rem_euclid(P, 8)`, baseline(m) = q + (m < r ? 1 : 0).
  Senza dettagli si ottengono figli uniformi. Con i dettagli si ricostruiscono i figli esatti.
  Per canali ed energia c'è un riscalamento razionale che evita i valori negativi, più un giro round-robin di ±1.
- Tempo: subcycling di Berger–Colella con dt_k = 2^k e reflux dei flussi alle interfacce tra grossolano e fine.
- Dinamica: un unico «LocalKernel» a 4 canali, con termini polinomiali, gusci esterni e fino a 8 reazioni stechiometriche che conservano la massa.
  I quattro regimi (attivatore-inibitore, visco-elastoplastico, onde eccitabili, «glider» non reciproco) sono solo insiemi di parametri.
- «Graduation»: una struttura che persiste (rapporto ≥ 10) riceve una legge grossolana adattata con SINDy/STLSQ (10 termini, prior analitico).
  La legge viene accettata se l'errore L1 rispetto al fine riportato alla scala grossolana è ≤ 0,10 su 4 passi.
- Ricerca: MAP-Elites 6×6 (motilità × complessità) su programmi di kernel salvati come «cartucce» di testo.
- Resa grafica: wgpu/WGSL, raymarcher con B-spline tricubica, visualizzatore WebGPU nel browser.

### Limiti dichiarati o visibili nel codice
- L'autore stesso scrive che non è un risolutore fisico validato. Le leggi grossolane sono confrontate con il motore stesso, non con esperimenti.
- Soglie e punteggi sono fissati a mano, le forme iniziali (giroide, spirale, archi, dipoli) non sono emergenti, il fattore «conformal wrap» 0,9–1,1 è arbitrario.
- La GPU lavora in f32 con deriva tollerata di 1e-4, e tra un'ottava e l'altra manca il reflux.
- Ricostruzione: con un padre negativo il clamp a `max(P, 0)` rompe la somma, e il ciclo di correzione è limitato a 64 iterazioni.
  In questi casi la conservazione dichiarata non è garantita.
- Nessun genoma biologico: «evoluzione» significa mutare parametri del kernel.

## Cosa ci serve (confronto con le 5 regole di stateyour)
| phasis | stateyour | Utilità |
|---|---|---|
| figli = baseline + wavelet a somma zero | figlio = genitore + correzione a media zero | **identico nello spirito**: conferma la regola 1. Da prendere: la ripartizione intera `q + (m < r)` è deterministica e senza float. Da noi però l'ordine dei resti va pescato da `serie(indirizzo)`, non dato sempre agli slot bassi, che sarebbe un bias sistematico. |
| quanti interi i64, totali i128 | discreto sopra il pixel, totali conservati | utile per il **discreto**: popolazioni, individui e cellule si ripartiscono già con binomiali esatte. Il loro schema intero conferma che serve la somma esatta, non la sola media. |
| graduation: legge grossolana adattata | forme chiuse sotto il pixel | **diverso**: loro *adattano* la legge (SINDy, soglie a mano), noi la *deriviamo*. Ci serve solo come **controllo**: «grossolano(t) ≈ media del fine(t)» con errore misurato è un buon test per i nostri passaggi di scala, ad esempio cellule → tessuto in tessuti.js e individui → popolazione in fauna.js. |
| Berger–Colella dt_k = 2^k + reflux | strati con passi propri (progetto nervi/chimica/corpo) | **utile subito**: è proprio lo schema che serve allo strato nervoso a 1 ms accoppiato a XPBD e geni. Fa il subcycling e conserva ciò che passa tra gli strati, cioè l'energia ATP. |
| kernel unico, regimi = parametri | leggi uniche, specie = parametri | coerente con «tutto emergente». |
| MAP-Elites con punteggio a mano | selezione da limiti fisici | da **non** adottare: il punteggio è scelto a mano. |

### Estetica e rappresentazione (articoli «Learn» del sito)
- *Sprite da regole a parti*: maschera con nucleo fisso e bordo variabile (30 %), prese (socket) per le parti, luce e contorno ricavati dalla silhouette.
  Cinque toni da un colore base, con rotazione di 14° per tono (scuri verso il blu, chiari verso il giallo).
  Una sola oscillazione di gamba riusata con sfasamento del 18 % tra gambe successive, e un solo seme per tutte le regole.
  Per noi: la **vista** dei nostri individui (`fauna.individuo`) può essere una sprite pura funzione di indirizzo e zoom.
  Le prese corrispondono ai nostri moduli e arti, lo sfasamento delle gambe va preso dall'andatura (Froude e fase aerea di forma_animali), non fissato a 18 %.
  La rampa di toni a tinta ruotata è una regola estetica dichiarata, ammessa perché riguarda solo la vista.
- *Sprite minuscole*: in 8×8 ogni pixel è una forma. Il budget di pixel per occhi, spazi e contorno si calcola, e un pixel isolato si legge come un granello.
  Per noi: a zoom basso la vista deve **unire** i dettagli in macchie coerenti, non campionarli. È la stessa regola del grossolano come somma dei figli.
- *Turing (Gray–Scott)*: le macchie richiedono che il «cibo» diffonda più del pigmento. Con un gradiente testa–coda il labirinto diventa macchie.
  Per noi: i mantelli (pigmento) possono venire da reazione-diffusione con costanti prese dal genoma e dalle misure, senza numeri inventati.

## Decisioni
1. **Adotto**: ripartizione intera esatta con resto assegnato da `serie`, subcycling 2^k con conto dell'energia scambiata tra strati, test «grossolano vs fine riportato alla scala grossolana» come controllo di scala.
2. **Non adotto**: leggi adattate al posto di quelle derivate, soglie e punteggi a mano, forme iniziali imposte.
3. **Per la chat principale (vista)**: sprite procedurali da regole a parti come resa degli individui a zoom basso, con fusione in macchie e niente pixel isolati.
