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

## 3. Suoli (src/dinamica/suoli.js)
- **Produzione:** P = P0·clima·exp(−s/0,5 m) (Heimsath e altri 1997 [a memoria]). Il suolo guadagna P·fres·2,6/1,4; il resto va in soluzione. P0 e fres sono per roccia (litologie.js, DEBOLI); il calcare con fres 0,05 abbassa la superficie quasi senza suolo.
- **Trasporto:** sulla roccia a blocchi il creep pesa 1 − exp(−s/h0), cioè muove il suolo e non la roccia nuda. Le rocce tenere omogenee creepano come prima (dichiarato). Fiumi e versanti tolgono e posano suolo (s = max(0, s + Δh)); il deposito cumulato segna le alluvioni.
- **Tipo (WRB 2015 semplificato [a memoria]):** Leptosol (s < 0,25 m), Fluvisol, Vertisol, Andosol, Calcisol (carbonati in clima arido), terra rossa (carbonati, non arido), Arenosol, Regosol, Cambisol. Colori dai Munsell tipici (DEBOLI).
- **Render:** binding 7 con colore e copertura del suolo, interpolati bilineari. La cella più vicina dava una scacchiera da 100 m.

## 4. Confronto emergente dei suoli
| Scenario | Ingressi | Suoli (celle) |
|---|---|---|
| Grand Canyon (100 m, 5 Ma) | clima arido, produzione × 0,2 | Leptosol 74 %, Regosol 11 %, Arenosol 7 %, Calcisol 5 %, Cambisol 2 %: deserto roccioso, suolo sottile, carbonati che fanno Calcisol |
| Toscana (100 m, 2 Ma) | argille plioceniche 500 m su calcare e flysch; sollevamento 0,3 mm/anno; clima mediterraneo | Cambisol 64 %, Leptosol 20 %, Vertisol 9 %, Fluvisol 3 %, terra rossa 3 % (dove affiora il calcare), Regosol 1 % |

**Limiti:**
- In Toscana il rilievo (colline fino a 330 m) è inciso da una rete D8 troppo fitta, con direzioni della griglia visibili. Serve l'instradamento multiplo (già nei sospesi).
- La vegetazione non c'è: i colori sono suolo nudo.
- Clima come solo moltiplicatore della produzione (DEBOLE).

## 5. Dolomiti a scala di paesaggio (canyon.mjs PAES=dolomiti)
- **Ingressi:** argillite 300 m, dolomia 1000 m, marna 300 m; facies di stratiDolomiti (piattaforma di dolomia al centro, bacino attorno). 256² celle da 50 m, 1 Ma, sollevamento 1 mm/anno, K 5e-6 (DEBOLE), arretramento del ghiaione 1e-4 (DEBOLE).
- **Correzioni dichiarate:**
  - Il bacino in marna era pallido come la dolomia; ora è argillite (più scura e tenera).
  - La bandiera "arido" era vera per tutti gli scenari; ora vale solo per il canyon.
- **Risultato:** la piattaforma resta in rilievo con pareti verticali sopra dossi arrotondati di argillite. Quote 8–999 m. Il dislivello piattaforma–bacino è circa 220 m, contro ~1000 m del Sella. È un limite dichiarato: un milione di anni e il sollevamento uniforme non bastano.
- **Suoli:** Leptosol 58196 celle, Regosol 6046, Cambisol 192, terra rossa 84, Vertisol 19.

## 6. Cervino (PAES=cervino): prima prova
- **Ingressi:** scisto 3000 m sotto gneiss 2000 m; 1 Ma di fiumi, poi glaciazione (glaciazione.js).
- **Prima prova a 50 m:** il ghiaccio richiedeva circa 2 s per anno simulato: troppo lento.
  - Il detrito sul ghiaccio si ammucchiava fino a 4484 m al bordo, che non lo scaricava.
  - **Correzione:** nuova opzione `pozzo` in glaciazione.js: il bordo è un'uscita e il detrito che lo raggiunge esce. Il default resta false, quindi le prove precedenti non cambiano.
- **Seconda prova:** 128² celle da 100 m, 200 anni di ghiaccio per ciclo (erano 1000; DEBOLE, tempo di risposta ~H/b ≈ 100 anni [a memoria]).
  - Con ELA al 55 % della quota massima, il ghiaccio copriva l'87 % del dominio: una calotta, non circhi. Il rilievo fluviale a 1 Ma è un altopiano a ~1000 m.
  - ELA portata al 75 % (DEBOLE), così si glacia solo la parte alta.
- **Terza prova:** il rilievo è portato quasi all'equilibrio prima del ghiaccio (fiumi per 4 Ma). Le quote passano da 1007 m a 2569 m, con mediana ~980 m.
  - Poi 5·10⁴ anni di ghiaccio con ELA 1927 m.
  - Il ghiaccio copre 21–26 km² (circa il 16 % del dominio): ghiacciai di circo e di valle.
  - Sotto il ghiaccio il letto si abbassa in media di 52 m, fino a 648 m.
- **Esito:** emerge una catena alpina con creste innevate e valli glaciali. Un corno isolato come il Cervino **non** emerge (dichiarato).
  - Con 5 cicli l'erosione dei circhi è ancora agli inizi. Il Cervino richiede circhi su 3–4 lati dello stesso picco per milioni di anni di cicli [a memoria].
  - Le valli parallele sono l'artefatto D8 già noto.
  - La vista "bordo" finisce dentro la neve: la camera è da correggere (è nei sospesi con "fiume").
