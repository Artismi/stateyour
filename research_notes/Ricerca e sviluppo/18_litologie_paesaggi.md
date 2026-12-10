# 18 — Litologie e paesaggi: la roccia decide la forma

Richiesta dell'utente: «le tipologie di roccia in base alla loro composizione chimica hanno strutture e danno origine a
pattern diversi, forme geologiche diverse dal Grand Canyon alle Ande, all'Himalaya, alle Alpi, ai colli toscani».

## 1. Catalogo (src/dinamica/litologie.js)
- **Erodibilità dei fiumi:** moltiplicatore di K = (10 MPa/σ_T)². L'abrasione del letto va come σ_T⁻² (Sklar e Dietrich 2001 [a memoria]). Valori tipici di σ_T da Goodman 1989 [a memoria].
- **Pendenza critica:** dalle classi di resistenza dell'ammasso (Selby 1980 [a memoria]).
- **Modo di degradarsi:** blocchi (banco × giunti) oppure omogeneo.
- **Colori:** riflettanze 650/550/450 nm [a memoria, DEBOLI, solo resa].
- **Rocce:** calcare massiccio e sottile, dolomia, arenaria eolica e rossa, siltite rossa, argillite, marna, argilla, flysch, granito, gneiss, scisto, basalto.

## 2. Grand Canyon (strumenti/canyon.mjs)
- **Pila:** Vishnu, Tapeats, Bright Angel, Muav, Redwall, Supai (4 × arenaria/siltite), Hermit, Coconino, Toroweap, Kaibab. Spessori da Beus e Morales 2003 [a memoria].
- **Forzanti:** sollevamento 0,3 mm/anno per 5 Ma; unico sbocco a est; un fiume entra da ovest con un bacino di 3,6·10⁵ km².
- **Codice nuovo:** in paesaggio.js le opzioni `uscite` (maschera degli sbocchi) e `apporto` (area drenata che entra da fuori); `riempi` accetta la maschera.
- **Correzione:** in passoVersantiImplicito, con residuo nullo (tutta roccia a blocchi, nessun flusso) il gradiente coniugato faceva 0/0 = NaN. Ora esce prima. V1 e V2 passano.
- **Deposito di Yuan:** spento (G = 0), dichiarato: con G = 1 servivano 18 s per passo, ora 0,1 s.
- **2.1 Prima corsa, K = 2·10⁻⁶ (100 m):** l'altopiano si è consumato tutto a regime, cima a 807 m. I torrenti laterali rispondono in circa 1 Ma, quindi niente canyon.
- **2.2 K = 2·10⁻⁷:** cima a 1505 m. Le fasce delle formazioni si vedono (Supai e Hermit rossi), ma i versanti sono lisci. A 100 m per cella uno strato di 90 m è una cella: niente pareti.
- **Render:** resa.js ha la pila delle formazioni (binding 5) e lo scostamento per cella (binding 6). Il colore si calcola alla quota vera del punto colpito; il suolo arido eredita l'85 % del colore della roccia madre (DEBOLE).
- **2.3 Corsa a 50 m (256², 12,8 km), stato a 4 Ma:**
  - **Cosa compare:** un canyon principale lungo il fiume in ingresso e canyon laterali ad anfiteatro. Le formazioni dure fanno cenge pallide, le tenere pendii rossi, e restano lembi di altopiano agli angoli. Nessuna forma è imposta: escono dalla pila e dal fiume.
  - **Tempi:** circa 10 minuti per Ma (gradiente coniugato dei versanti).
  - **Resta:** i triangoli delle celle da 50 m si vedono nel render (serve dettaglio sotto la cella). I colori sono saturi e chiari (DEBOLI). L'altopiano non è piatto, perché il rumore iniziale è inciso.
