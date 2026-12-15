# 24 — Resa fotografica delle Dolomiti: rilievo ibrido, componenti di roccia, roccia come campo di distanza

Obiettivo dell'utente: resa fotorealistica e scientificamente leggibile. Vincolo dato a metà lavoro: **solo codice
procedurale**. Le foto e il LiDAR servono a misurare e a capire, non si copiano e non si usano come tessiture.

## 1. Riferimenti
- **Foto (solo confronto)**: 11 foto Openverse/Flickr CC di Sassolungo, Sella e Tre Cime. Sono fuori dal repo, in scratchpad/foto/
  (possono sparire). Note in `strumenti/misure/foto_riferimento.md`.
- **LiDAR**: DTM 2,5 m della Provincia di Bolzano (CC0), servizio WCS
  `geoservices9.civis.bz.it/geoserver/ows`, coverage `p_bz-Elevation__DigitalTerrainModel-2.5m`.
  - Ritagli di 6,4 km, centri in EPSG:25832: Sassolungo 709926/5155688, Odle 710180/5166042, Sella 715956/5154564,
    Catinaccio 702351/5147976.
  - Gli esemplari sono convertiti con `strumenti/esemplari.py`.

## 2. Forma grande: rilievo ibrido (`src/dinamica/amplifica.js`, `strumenti/amplifica.mjs`)
- **Amplificazione** (`amplifica()`): la simulazione decide la forma sopra ~600 m. Sotto si aggiunge il dettaglio da finestre
  LiDAR reali.
  - Le finestre sono scelte per pendenza, curvatura e frazione di parete e ruotate verso valle.
  - Finestre seno·seno con sovrapposizione del 50 %; banda col peso a², dettaglio col peso a.
- **Gradoni** (`gradoniStrati()`): le bande dure (dolomia, dagli strati della simulazione e da U·t) diventano pareti.
  - La mappa è monotona, identica a metà delle bande tenere; contorni spezzati lungo i giunti.
  - DELTA 0,03 dà pareti quasi verticali.
- **Scenografia** (`src/dinamica/scenografia.js`): componenti sul ciglio delle pareti, cioè canalone, nicchia, torre e guglia.
  - Ogni componente è un timbro orientato sui giunti.
  - Il tipo si sceglie con pesi dati dai processi:
    - gelo: finestra fra −3 e −8 °C, quota, esposizione nord;
    - dissoluzione: acqua che arriva dall'altopiano a monte;
    - crollo: altezza della parete;
    - geologia: banco massiccio.
  - Valori a memoria, DEBOLI.
- **Creste di una cella**: tolte (più alte di 30 m di entrambe le vicine).
- **Falde di detrito** (`faldeDetrito()`): ogni parete oltre 60° cede c·salto; il detrito si rilassa a 34° con `rilassa()` di pareti.js.
- **Comando**:
  `GRADONI=1 RITAGLIO=10000 DELTA=0.03 node --max-old-space-size=10000 strumenti/amplifica.mjs strumenti/misure/dolkg_4000000.json <esemplari5.bin> <out.json>`

## 3. Misura della rugosità delle pareti (`strumenti/rugosita_pareti.py`) [misurato]
RMS orizzontale del rilievo per scala L, solo sulle celle di parete (> 60°):

| L (m) | Sassolungo | Odle | Sella | nostro amp31 (5 m) |
|---|---|---|---|---|
| 10 | 1,67 | 1,28 | 1,68 | 2,20 |
| 40 | 7,21 | 7,19 | 7,82 | 8,51 |
| 160 | 21,4 | 20,9 | 20,5 | 27,8 |

- Legge reale: RMS ≈ 0,17·L.
- La forma grande è già vicina; sopra 80 m è più ruvida del 20–35 %.
- Lo shader deve aggiungere solo le scale da 10 m in giù.
- **Non misurato**: la rugosità della parete RESA dallo shader. È la prova che manca: serve un'esportazione della superficie
  di sdRoccia su una griglia.

## 4. Shader (`src/dinamica/resa.js`, solo con `foto=1`)
- **Atmosfera**:
  - Rayleigh/Mie con un termine isotropo di diffusione multipla (coefficienti tarati a occhio, DEBOLI);
  - cumuli volumetrici e ombre delle nuvole;
  - cirri solo con FOTO=2: la prova fallita dà righe dure.
- **Colore della dolomia** (`coloreDolomia`):
  - patina grigio-bruna;
  - ocra dove la roccia è fresca (eta());
  - colature di cianobatteri più fitte a nord e sotto le cenge;
  - licheni secondo l'esposizione;
  - fasce e cenge a tratti.
- **Prati** secchi o umidi dalla curvatura e dall'esposizione; mughi; bosco a chiome.
- **Roccia come campo di distanza** (`sdist` → `sdRoccia`). Metodo: Quilez, "fBm detail in SDFs"; Paris, Galin et al. 2020.
  - **Distanza orizzontale dalle pareti**: 6 passi verso monte. Senza, accanto a una parete verticale la quota sopra il terreno
    vale centinaia di metri e nulla può sporgere.
  - **Placche continue**:
    - ondulazione a 25 e 8 m;
    - fratture principali in due famiglie, passo 28 e 45 m, direzione ±15° per gruppo di strati, tracce curve e deformate a
      4 ottave;
    - giunti di strato a passo 5–25 m, aperti al 15 %.
  - **Fratture di lunghezza finita** (`apertura`): segmenti di 9–50 m con punte; gradino solo entro ~6 m (`gradino`).
  - **Rete minore**: Voronoi 3D a 25, 9, 3,5 e 1,4 m.
    - Si accende secondo una DENSITÀ di fratturazione (rumore + zona di danneggiamento vicino alle fratture grandi).
    - Allungamento, rotazione e inclinazione sono costanti per zona di 150 m.
    - Sfaccettatura fine a 0,6 m.
  - **Età della superficie** (`eta`): fresco = spigoli vivi e colore ocra; vecchio = gradini larghi e bordi sbreccati.
  - **Carattere del banco** (`banco`): massiccio, normale, fratturato o sottile, con confine frastagliato.
- **Telecamera** (`strumenti/resa_dem.mjs`):
  - `CAMERA=piede` guarda la falda più alta e sceglie l'azimut con la vista più libera;
  - `SOLE_AZ` e `SOLE_ALT` impostano il sole;
  - `PATINA` imposta la patina;
  - con FOTO dMax vale 18 m.
- **Comando di riferimento** (circa 8–10 min su SwiftShader; lanciarlo staccato):
  `PATINA=0.48 SOLE_AZ=0.9 SOLE_ALT=0.65 FOTO=1 NUVOLE=0 FOSCHIA=3 CAMERA=piede OFFSET=900 ALZO=350 ESPOSIZIONE=0.18 BOSCO=2050 PRATO=2650 node --max-old-space-size=6000 strumenti/resa_dem.mjs amp31.json out.png`
- **Errori di compilazione WGSL**: `rendi()` ora li solleva. Prima davano un'immagine bianca senza messaggio.

## 5. Tentativi falliti (da non ripetere)
- **Voronoi come mosaico nel colore**: dava fango secco.
- **Rumore stirato nella quota di ingresso dei gradoni**: tratteggio.
- **Quota quantizzata per blocchi**: gradini su tutti i pendii.
- **Blocchi additivi da 45 e 18 m**: pila di scatole; raddoppiavano l'RMS a quelle scale.
- **Celle con rientro indipendente, strati uguali, giunti sfasati**: muro di mattoni.
- **Spostamento cumulativo fra fratture**: gradini che attraversano tutta la parete.
- **Scala, rotazione o allungamento del Voronoi variati con continuità**: rigature e fasce puntinate. Vanno tenuti costanti
  per zona o per banco.
- **Facce che possono sporgere**: pezzi in volo sulle creste.
- **Passo del raggio uguale all'altezza sopra il terreno accanto a pareti verticali**: scavalca le creste. Ora il passo è limitato.
- **Stima quota/pendenza sopra i cigli**: blocchi in volo. Ora la si usa solo entro dMax.
- **Commento WGSL a metà riga**: si mangiò un `else` e i raggi non avanzavano più.

## 6. Giudizio dell'utente all'ultima consegna e lavoro aperto
L'utente vede ancora la resa "troppo morbida e regolare", ma molto migliorata (ultima immagine:
`strumenti/misure/roccia_spigoli_vivi.png`). Aperti, in ordine:
1. **Ondulazione grande della forma di base, 20–100 m**: ancora liscia (pieghe verticali, "tenda").
   - Strada: abbassare la parte liscia dell'amplificazione sulle pareti e lasciare che il livello Voronoi da 25 m e le
     fratture principali facciano anche la forma.
   - Va verificato con rugosita_pareti.py: sopra 80 m il nostro è già più ruvido.
2. **Misurare l'RMS della parete resa**: esportare sdRoccia su una griglia, prova R1 con la soglia fissata prima, cioè
   RMS(L) entro ±30 % del LiDAR per L = 2,5–10 m.
3. **Statistiche delle fratture da misurare** invece che a memoria: spaziature, lunghezze delle tracce, densità.
   Fonti possibili: rilievi strutturali sulle Dolomiti (letteratura), oppure le linee di frattura estratte dal LiDAR 2,5 m.
4. **Cielo, nuvole, orizzonte**: cirri da rifare; cumuli a batuffolo; vista senza orizzonte.
5. **Costo**: il render con sdRoccia è circa 3 volte più lento. Le chiamate a sdist vanno tenute in cicli: la compilazione
   SwiftShader è andata in memoria esaurita con 6+5 chiamate srotolate.
