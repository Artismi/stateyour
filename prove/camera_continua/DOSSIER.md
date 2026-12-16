# La camera continua: dossier delle misure

Il codice sta in `src/continua/`, la prova in `prove/camera_continua/discesa.mjs`. Le prove senza tela sono in `test/test_camera_continua.mjs`.

## Che cosa si misura (fissato prima di misurare, 14/12/2026)

- **La soglia del filo principale: 16 ms.** Durante la discesa nessun compito sul filo principale deve superare 16 ms, cioè un fotogramma a 60 Hz (1000/60 = 16,7 ms, arrotondato per difetto come chiesto dall'utente).
  - La Long Tasks API vede solo i compiti da 50 ms in su. Per questo c'è anche un *monitor dei buchi*: un messaggio dopo l'altro su un `MessageChannel`. Un buco di più di 16 ms fra due messaggi è un compito, o un aggiornamento della pagina, lungo almeno tanto. Si contano entrambi.
  - La soglia non si allarga. Se la misura non torna, si riferisce.
- **La velocità: 10 scatti di rotella al secondo.** Uno scatto vale un decimo di decade (`navigazione.js` PASSO), quindi si scende di una decade al secondo.
  - La discesa va da 10⁷ m a 10⁻¹⁰ m: 170 scatti verso il centro dello schermo.
  - Poi ci sono 170 scatti di risalita.
- **La reversibilità, a tolleranza 0.** Dopo la risalita lo stato è quello di partenza, campo per campo, con `Object.is`.
- **Il tempo di CPU per fotogramma, per decade di distanza.**
  - La *logica*: il piano dei prodotti, la vista dallo stato, i guadagni.
  - A parte, le *chiamate GL*, cioè la consegna dei comandi alla scheda.
  - A parte ancora, l'*intervallo* fra due fotogrammi.
- **Il costo della scheda grafica.** Il navigatore della prova non ha una scheda grafica: swiftshader la emula sulla CPU. Per questo il tempo delle chiamate GL e l'intervallo fra i fotogrammi *non sono rappresentativi* e si riportano separati.
  - Un buco oltre 16 ms che cade in un fotogramma con chiamate GL lunghe è attribuito alla scheda emulata (il filo principale aspetta che il canale dei comandi si svuoti). Si dichiara, non si toglie dal conto.
- **La risoluzione.** Le misure usano una tela di 320×200 pixel, perché il costo della CPU non dipende dai pixel. Le foto sono a 1280×800, cioè 640×400 a deviceScaleFactor 2.
- **I dati in ritardo.** Un prodotto è *in ritardo* se la scala è già nella sua fascia e non è pronto. La vista non lo aspetta: lo strato mostra il continuo. Si contano.
- **L'inizio.** Prima della discesa si aspetta che sia pronto ciò che serve alla scala d'inizio. È il caricamento della vista di partenza, non la discesa.
  - Mentre si aspetta, fermi, i fili preparano la colonna sotto il punto (`anticipo.js` FERMO).

## Le scelte dichiarate (A MANO)

- **Il punto.** È la cella di terra della superficie (256×128) più vicina al punto che lo spazio 3D guarda all'avvio, sul pianeta 309721.
- **L'istante.** È il primo, a passi di 1/96 di giorno, in cui la stella sta fra 35° e 45° sull'orizzonte del punto, salendo. La ragione è fotografica: luce radente, ombre visibili.
- **Lo sguardo.** Azimut 30° e altezza −0,9 rad (51,6° sotto l'orizzonte): si vede il suolo, e da lontano il bordo del pianeta.
- **Il tetto della memoria dei prodotti.** Un ottavo del mucchio di JavaScript del motore (`performance.memory.jsHeapSizeLimit`), al più 512 MiB. Lascia posto al resto dell'app; il bagno da solo riserva 13 MB (250 000 atomi, il tetto di `bagno_pieno.js`).
- **Il margine dell'anticipo.** Il doppio del costo stimato, più il lavoro già in coda sul filo. La stima parte da valori dichiarati in `camera_continua.js` STIME e poi è la media mobile dei tempi veri.

## I risultati (16/12/2026: le viste vere)

Chromium di Playwright con swiftshader (WebGL e WebGPU emulati sulla CPU), 4 CPU. Il punto è la cima più alta con cos(lat) ≥ 0,5: lon −3,1293, lat −0,0368 rad.
Le foto si ottengono con `SOLO_FOTO=1 node strumenti/nodo.cjs prove/camera_continua/discesa.mjs` (`DA=e` per cominciare dalla decade e). Una corsa intera dura 76 min.

Per ogni decade ci sono tre file:
- `d_*.png`: la camera;
- `e_*.png`: la vista esistente da sola, alla stessa scala;
- `confronto_*.png`: le due affiancate.

`foglio.png` raccoglie tutte le decadi.

| decade (m) | strato | che cosa si vede |
|---|---|---|
| 10⁷ | mondo3d | il pianeta intero; identica a mondo3d da solo |
| 10⁶–10⁴ | mondo3d | il suolo grigio della tessera; identica |
| 10³ | montagna (resa.js) | il terreno della cima simulato: valli e conche, senza cielo (lo sguardo è a −52°). Uguale a `rendi()` sullo stesso terreno; più chiara perché conserva la luce media di mondo3d |
| 10² | montagna | i versanti a 100 m; uguale a `rendi()` |
| 10¹ | montagna | il livello fine del terreno (dettaglia ×8); uguale a `rendi()` |
| 10⁰ | montagna | il livello di 2,4 cm attorno al punto; uguale a `rendi()` |
| 10⁻¹ | suolo (mappa.js, livello 4) | la nebbia dei granelli di `immagineSuolo` |
| 10⁻² | suolo | i granelli e i pori, grigio scuro; prima del correttivo di Delesse erano neri |
| 10⁻³–10⁻⁶ | micro (vista_micro) | i granelli in 3D della scena micro; identica a vista_micro da sola |
| 10⁻⁷–10⁻¹⁰ | bagno (vista_pieno) | gli atomi del bagno; identica |
| 10⁻¹¹ | bagno → quanti | la fusione: i quanti pesano 0,74 |
| 10⁻¹² | quanti | nero con la didascalia: con il tempo in pausa non si accumulano misure, ed è nera anche la vista dei quanti da sola |

- **Reversibilità:** sì, a tolleranza 0 (`test/test_camera_continua.mjs`, 4 prove passate).
- **Montagna sulla scheda emulata.** Un pixel calcolato dallo shader di resa.js costa 1,0–1,7 ms. La riduzione si sceglie dal costo misurato perché la stima stia nei 16 ms, ma lì non basta neppure la riduzione massima (16: 80×50 pixel, 5–7 s per fotogramma). Le foto della montagna sono a 320×200 pixel calcolati: circa 100 s ciascuna.
  - La compilazione dello shader dura 107 s, in asincrono.
  - Sull'adattatore di ripiego la tela `webgpu` fa perdere la scheda («A valid external Instance reference no longer exists»). Lì l'immagine passa per `mapAsync`, che non fa aspettare il filo principale. Su una scheda vera resta sulla scheda.
- **Soglia dei 16 ms.** La logica della camera costa 0,1–1,7 ms di CPU per fotogramma (`misure*.json`, misurati con la prima versione, la resa propria). Con le viste vere la discesa misurata non si è rifatta. Con swiftshader ogni chiamata GL sincrona delle viste (il `gl.finish` di vista_micro, i fotogrammi di mondo3d da 1,5–8 s) aspetta il processo della GPU, occupato dalla montagna. Quanto supera i 16 ms dipende tutto dall'emulazione.

Che cosa non va ancora:
- La cima di questo pianeta è un rilievo morbido: mancano le pareti, le fratture e il cielo delle foto di `strumenti/misure` (Dolomiti). Lo shader li disegna solo dove il terreno li ha.
- Il suolo di mappa.js è una vista dall'alto, girata con lo sguardo, posata sotto la camera obliqua.
- Il livello 5 di mappa.js (la roccia: cristallizza, sedimento) e la chimica (speciazione, `reazioni.sistema`) non sono ancora strati della camera.
