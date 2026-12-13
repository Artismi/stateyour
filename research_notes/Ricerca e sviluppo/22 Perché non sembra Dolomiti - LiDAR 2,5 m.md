# 22. Perché non sembra Dolomiti: confronto col LiDAR a 2,5 m

Il controllo col DEM Copernicus a 30 m (dossier 16 §13, 20) non bastava: a quella scala anche il vero perde le pareti.

## Dato [letto, misurato]
- **Fonte:** DTM 2,5 m della Provincia di Bolzano, licenza CC0.
  - Servizio WCS `geoservices9.civis.bz.it`, coverage `p_bz-Elevation__DigitalTerrainModel-2.5m`.
  - Ritaglio di 6,4 × 6,4 km sul Sassolungo, centro EPSG:25832 709926 / 5155688. Ne ho usato la parte valida, 1800 × 2360 celle.
- **Strumenti:** strumenti/pendenze_lidar.py e strumenti/misure/lidar_contro_simulato.png.

## Misure (pendenze in %)

| | 0–10 | 10–20 | 20–30 | 30–40 | 40–50 | 50–60 | 60–70 | 70–80 | 80–90 | >60 | >70 | mediana |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| LiDAR @2,5 m | 14,9 | 27,3 | 23,5 | 17,3 | 5,4 | 3,9 | 3,9 | 3,0 | 0,6 | 7,6 | 3,6 | 23° |
| LiDAR @10 m | 15,3 | 29,1 | 23,3 | 16,1 | 4,7 | 3,9 | 4,3 | 2,9 | 0,4 | 7,6 | 3,3 | 22° |
| LiDAR @30 m | 16,5 | 31,7 | 22,2 | 13,8 | 4,4 | 4,6 | 4,7 | 2,0 | 0,0 | 6,8 | 2,0 | 21° |
| LiDAR @100 m | 17,7 | 37,3 | 20,3 | 10,3 | 5,3 | 6,1 | 2,8 | 0,2 | 0,0 | 3,0 | 0,2 | 18° |
| simulato (dossier 21) @100 m | 4,4 | 11,0 | 45,7 | 35,3 | 1,4 | 1,0 | 0,9 | 0,4 | 0,0 | 1,3 | 0,4 | 28° |

- Sul LiDAR il 42 % del dislivello è percorso su pareti oltre 60°, che coprono solo il 7,6 % dell'area.

## Cosa sbagliamo (in ordine di peso)
1. **La griglia non può portare le pareti.** A 100 m anche il vero scende da 3,6 % a 0,2 % di area oltre 70°. A 10 m conserva quasi tutto. La parete dolomitica è un oggetto sotto i 30 m: ogni nostra scena a 100 m è senza pareti per costruzione. La resa non può ricostruirle: coni con l'interpolazione bilineare, tende con le colonne (dossier 21).
2. **Tutto il versante sta sulla soglia.** Il simulato ha l'81 % dell'area fra 20 e 40°. Il vero ha il 42 % sotto 20°: prati e conche lunghi e dolci, molto sotto la soglia (soliflusso e creep, colate di terra nelle argilliti di Wengen e San Cassiano, fondi glaciali) [a memoria per i processi]. Il nostro modello porta ogni versante tenero alla pendenza critica, cioè denti uniformi. Manca il contrasto che fa le Dolomiti: un'isola di pareti chiare su un mare di pendii dolci.
3. **I giunti a griglia ortogonale si vedono** (scacchiera nell'immagine). Nel vero la dissezione è irregolare: canaloni radiali sul bordo del massiccio, larghi 20–100 m, e il plateau interno intatto. Torri lungo fratture tettoniche [letto: UNESCO, Geographia Polonica].
4. **Il massiccio vero è compatto** (Sassolungo-Sassopiatto, circa 3 × 2 km) e circondato da terreno dolce. Il nostro è un tavolo largo spezzato ovunque.
- **Letteratura.**
  - La percezione di realismo dipende dalle forme del rilievo (creste, valli, conche, speroni), più che dal dettaglio fine (Rajasekaran e altri 2022).
  - I campi di quota non sanno tenere le pareti; i modelli che le tengono le trattano come oggetto a parte:
    - fronte della parete che arretra con posizione sotto la cella (Ward e Anderson; LEMming2; Glade e altri 2017, a cui si rifanno i lavori AGU 2021–22);
    - oppure volume (Paris e altri 2019; rassegna di Galin e altri 2019).

## Correzioni proposte
1. Taratura e prove a 10 m sul ritaglio LiDAR: stesse misure, istogramma completo e quota del dislivello su pareti oltre 60°.
2. **Parete come fronte sotto la cella.** In ogni cella di roccia a blocchi, la posizione del ciglio e del piede: arretramento parallelo continuo e non a salti di dx. La resa disegna la parete come superficie verticale vera.
3. **Versanti teneri sotto la soglia.** Creep non lineare con Sc vero, più un trasporto lento a lunga distanza (soliflusso o colate). Larghezza del canale fisica, per togliere la dipendenza dalla griglia.
4. **Fratture irregolari.** Orientazioni disperse e lunghezze a potenza, invece di due famiglie ortogonali.
