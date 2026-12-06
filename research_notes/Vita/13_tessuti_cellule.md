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
