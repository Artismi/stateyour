# 13 — Il corpo fatto di cellule: lo zoom dentro i tessuti

*Prototipo 13 della chat «vita» (ramo `claude/vita`), 6 dicembre 2026. Richiesta dell'utente: la forma degli animali deve emergere dalle cellule, dal genoma e dalla differenziazione; il corpo non è fatto di palline simulate, ma se zoomi è fatto di cellule, con un'interdipendenza logica e lo stesso rapporto di scala di tutto il resto.*

- **Codice:** `src/vita/tessuti.js`.
- **Prova:** `test/test_vita_tessuti.mjs`.

## Principio (regola 2 del progetto)

Un elemento di tessuto del prototipo 12 (raggio s ≈ 1 mm) è **la media delle sue cellule**. I due livelli dipendono l'uno dall'altro in entrambi i versi.

**Verso il basso** (il padre condiziona i figli):

- **Tipi di cellula dallo stato dell'elemento** (differenziazione):
  - muscolo ∝ attivazione media dei suoi legami muscolari;
  - osso = mineralizzazione b;
  - epitelio duro della bocca se il gene 5 è acceso;
  - nervo ∝ accoppiamento con i vicini (quanto il suo stato segue quello dei vicini legati: la via del segnale);
  - il resto è connettivo.
- **Zoom ad albero a ottanti:**
  - conteggio di cellule e conteggi per tipo del padre ripartiti fra gli 8 figli con una multinomiale condizionata, dalla serie dell'indirizzo: **la somma dei figli è esattamente il padre**;
  - stato genico di ogni cella = stato dell'elemento + correzione a **media nulla esatta** («il figlio è il padre più una correzione a media nulla»).

**Verso l'alto** (le cellule fanno l'elemento):

- **Rigidità:** legge logaritmica di Lichtenecker, ln E = Σ fᵢ ln Eᵢ, una legge di miscela dei compositi compresa fra i limiti di Voigt e Reuss. Con le cellule molli a E_molle e l'osso a E_osso dà **esattamente** E_molle^(1−b)·E_osso^b, la legge già usata da `evoluzione.js`.
- **Densità:** media in volume, la stessa forma lineare usata da `evoluzione.js`.

La fisica dei corpi e le cellule sono quindi la stessa cosa vista a due scale.

## Parametri

| Parametro | Valore | Trattamento |
|---|---|---|
| raggio della cellula | 5 µm | banda 5–10 µm per cellule animali, dichiarata |
| impacchettamento | 0,64 | impacchettamento casuale di sfere (Scott e Kilgour 1969) [R] |
| cellule in un elemento di 1 mm | 0,64·(s/a)³ = 5,12·10⁶ | conseguenza dei due parametri sopra |
| variabilità cellula-cellula dello stato genico | σ = 0,1 | dichiarata |
| frazione massima di nervo | 20% del tessuto non osseo e non muscolare | dichiarata |
| frazione massima di bocca | 20% del non osseo | dichiarata |

## Validazione (tolleranze fissate prima)

| # | Prova | Tolleranza | Esito |
|---|---|---|---|
| 1 | rigidità dalle cellule = rigidità della fisica (30 combinazioni) | 10⁻¹² | 3·10⁻¹⁵ |
| 2 | conteggi per tipo: somma esatta, scarto da N·f < 1 | esatto | ok; 5,12·10⁶ cellule in 1 mm |
| 3 | zoom a 3 livelli: figli = padre per tipo | uguaglianza intera | ok, 512 nodi |
| 4 | foglia di 1329 cellule: media genica = padre; cellule dentro il cubo | 10⁻¹² | 1,2·10⁻¹⁵ |
| 5 | determinismo | uguaglianza | ok |

## Limiti e passi successivi

- **La forma interna è statistica.** Oggi le cellule di una foglia sono disposte a caso nel cubo, con i tipi giusti e lo stato giusto. Il passo successivo: dentro l'elemento la posizione dei tipi segue i gradienti (lo stesso segnale d'asse della crescita, gene 1, campionato ai vertici dell'ottante), così che le fibre muscolari si allineino ai legami muscolari e l'osso stia dove il segnale lo vuole.
- **Lo sviluppo dovrebbe partire dalle cellule.** Oggi la crescita del corpo avviene per elementi. Più coerente: una crescita di cellule (P10) che, sopra il pixel, si riassume in elementi (regola 2), con le stesse leggi di divisione.
- **Agganci per la vista (chat principale):** `radice`, `figli` e `cellule` danno, per ogni nodo dello zoom, posizioni, raggi e tipi delle cellule nel formato di `FORMATO.md`. `descriviElemento(B, i, s)` collega un elemento di un corpo vivo al suo zoom.

## Seguito 1 — cellule ordinate dentro i tessuti

*Fatto il 7 dicembre 2026; codice in `src/vita/tessuti.js`, prove 6–10 in `test/test_vita_tessuti.mjs`.*

Prima le cellule di una foglia dello zoom erano disposte a caso. Ora la disposizione segue tre campi dell'elemento: il campo dell'osso, l'orientamento dei muscoli e quello del carico. Le regole del progetto restano intatte.

### Osso dove lo vuole il campo

La frazione d'osso nell'elemento è un campo lineare, b(x) = b + ∇b·(x − centro). Il gradiente ∇b viene dai vicini del corpo, con la formula (3/N)·Σ Δb·r/|r|², che è esatta per vicini disposti in modo isotropo: è una scelta dichiarata.

Nei figli le cellule d'osso si ripartiscono con probabilità ∝ b(centro del figlio), le altre con probabilità ∝ 1 − b(centro). Le conseguenze:
- la multinomiale condizionata resta esatta;
- senza tagli a [0, 1], la media di b sui figli è il padre;
- nessuna soglia: è l'idea di Huiskes et al. 2000 (l'osso segue il segnale), qui con il segnale b stesso.

### Orientamento

Ogni nodo porta due tensori d'orientamento a traccia 1: Q = ⟨n⊗n⟩ per le cellule muscolari e Qo per quelle d'osso.

- **Alla radice:** Q viene dalle direzioni dei legami muscolari dell'elemento (nematico: il segno non conta); Qo dalla sollecitazione dei legami, con peso E·|deformazione|.
- **Nei figli:** Q_c = Q + δ_c, con δ_c simmetrica a traccia nulla, scarto σ/√n_c (la fluttuazione della media di n_c cellule) e Σ n_c·δ_c = 0 esatta.
- **Nelle cellule:** q_i = Q + δ_i, con Σ δ_i = 0 esatta. L'asse disegnato è l'autovettore principale di q_i.

### Posizioni

Le posizioni sono dischi di Poisson, generati con il lancio di freccette sulla griglia di Bridson (2007) e tiri dalla serie dell'indirizzo.

- **Diametro d'esclusione:** d = (6η·lato³/(π·n))^(1/3), scalato con la densità vera della foglia.
- **Perché η è basso:** le cellule vere (φ = 0,64, Scott e Kilgour 1969) sono deformabili e si toccano. Un processo d'esclusione sequenziale invece si blocca a η_J = 0,3841 (Torquato, Uche e Stillinger 2006) [R].
- **Valore usato:** η = 0,25, **libero**, scelto sotto il blocco. Se i tiri si esaurissero, l'errore è dichiarato e non nascosto.

### Anisotropia

ln E(ê) = Σ_t f_t ln E_t + f_muscolo·ln A·(3/2)(ê·Q·ê − 1/3).

- È Lichtenecker sulle cellule: lineare in n⊗n, quindi esatta sulla media.
- Si annulla da sola se le cellule non sono orientate (Q = I/3).
- A, il rapporto fra E lungo la fibra e E di traverso del muscolo passivo, vale 2 ed è **libero**. L'ordine di grandezza viene dal rapporto esterno (Takaza et al. 2013), che va letto: non è verificato.

### Parametri liberi dichiarati

- A = 2;
- η = 0,25;
- σ dell'orientamento = 0,1 (come σ dei geni).

### Prove

Le tolleranze sono fissate prima.

| # | Prova | Tolleranza | Esito |
|---|---|---|---|
| 6 | media pesata di Q e Qo sui figli = padre, 3 livelli | 10⁻¹² | 3,3·10⁻¹⁶ |
| 7 | foglia di 1260 cellule (550 muscolari): tensore medio = nodo; esclusione; dentro il cubo | 10⁻¹²; d·(1 − 10⁻¹²) | 2,2·10⁻¹⁶; distanza minima 9,05 µm ≥ 9,05 µm; asse (0,99, 0,13, −0,01) lungo la fibra imposta |
| 8 | cellule identiche bit per bit con lo stesso indirizzo | esatto | ok |
| 9 | anisotropia | nulla con Q = I/3 (10⁻¹⁵); E lungo > E di traverso con fibra allineata | 0; E_x/E_y = 1,945 |
| 10 | campo d'osso | media di b sui figli = padre (10⁻¹⁵); più osso dalla parte del gradiente | 0,3000 = 0,3000; 895 715 contro 640 285 |

### Note

- **Aritmetica dei tiri.** `ripartisci` ora usa `logEsatto` e `cosGiro` invece di `Math.log` e `Math.cos`: gli stessi bit su ogni motore. Per n ≥ 64 la binomiale è ancora la sua approssimazione normale arrotondata, ereditata dal 13. La somma resta esatta, ma la legge della fluttuazione è approssimata: **da sostituire con una binomiale esatta** (per esempio BTPE, Kachitvichyanukul e Schmeiser 1988).
- **Bordi fra foglie vicine.** L'esclusione vale dentro una foglia; ai bordi fra foglie due cellule possono stare più vicine di d.

### Che cosa resta

- Le fibre continue da una foglia all'altra, cioè i fascicoli: oggi l'asse è coerente perché tutti ereditano lo stesso Q, ma le cellule non sono legate fra loro.
- L'osso lungo le traiettorie di sforzo dentro l'elemento: Qo viene dai legami, non da un campo di sforzo interno.
- La crescita del corpo a partire dalle cellule (seguito 2).

## Binomiale esatta nella ripartizione (8 dicembre)

- **Che cosa cambia.** La ripartizione multinomiale fra gli ottanti usava, oltre le 64 cellule, un'approssimazione normale: la somma era esatta, ma la legge della fluttuazione no. Ora è esatta.
  - `binomiale(n, p, u, k)` usa il rigetto trasformato BTRS di Hörmann (1993, J. Stat. Comput. Simul. 46, 101) [R] quando n·p ≥ 10.
  - Negli altri casi usa l'inversione della cumulata. Per p > ½ vale la simmetria.
  - Usa solo `logEsatto` ed `expEsatto`, quindi dà gli stessi bit ovunque.
- **Prove** (tolleranze fissate prima):
  - media e varianza entro 3 errori standard per (n, p) = (1000; 0,3), (200; 0,02), (5 120 000; 0,125) e (100; 0,9);
  - χ² sulla legge esatta con n = 40 e p = 0,5: 21,8 con 22 gradi, contro una soglia al 99% di 40,3.
- **Che cosa resta:** l'esclusione ai bordi fra foglie vicine; le fibre continue da una foglia all'altra.
