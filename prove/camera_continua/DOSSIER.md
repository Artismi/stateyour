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

## I risultati

Misure del 15/12/2026, Chromium di Playwright con swiftshader, 4 CPU; file `misure.json` (con la resa) e `misure_senza_disegno.json` (controllo: la stessa discesa con la resa spenta).

- **Reversibilità: sì**, a tolleranza 0, in entrambe le corse (170 + 170 scatti, da 10⁷ m a 10⁻¹⁰ m e ritorno). Prova senza tela: `test/test_camera_continua.mjs`, 4 prove passate (l'origine mobile: errore peggiore 3,3·10⁻⁶·d su 17 decadi).
- **Prodotti in ritardo: 0** in entrambe le corse. A freddo, fermi, la colonna è pronta in circa 23 s (le tessere 2,7–18,6 s, i campi 11,8 s, la finestra fine 2,7–22,7 s, la scena micro 22,7 s, il bagno 0,8 s).
- **CPU della logica per fotogramma (mediana per decade): 0,1–0,3 ms** in tutte le 18 decadi; le chiamate GL 0,1–0,2 ms.
- **Soglia dei 16 ms: NON rispettata.**
  - Controllo senza resa: 0 compiti ≥ 50 ms, ma 15 buchi fra 17 e 45 ms in 35 s. La traccia di Chromium (`TRACCIA=`) li attribuisce alle raccolte della memoria dentro il fotogramma (MinorGC fino a 22 ms, MajorGC 16 ms, col mucchio della pagina a ~165 MB, quasi tutto dell'app: i prodotti sono 16,5 MB) e alla contesa delle 4 CPU coi fili di lavoro. Una pagina vuota con 4 fili occupati fa da sola 4 buchi fino a 32 ms.
  - Con la resa: 400 compiti ≥ 50 ms (fino a 533 ms) dove si disegna il terreno: è la scheda emulata (intervallo fra fotogrammi 83–200 ms sul terreno e sui quanti, 17 ms fra 10⁻⁴ e 10⁻⁸ m dove ci sono solo ellissoidi). Non è rappresentativo di una scheda vera, ma non si toglie dal conto.
- **Memoria:** prodotti 16,5 MB su un tetto di 512 MiB.
- **Foto:** `d_1e+07.png` … `d_1e-10.png`, una per decade, a 1280×800; `foglio.png` è la sequenza in un foglio solo.

Che cosa non va ancora, visto nelle foto:
- La tinta della finestra fine che arriva da `tessere.worker.js` (`immagineSuolo`, `luce: false`) è nera in questo punto (media 0,0,0). La camera allora la ignora e il suolo resta della riflettanza della tessera, uniforme: fra 10³ e 10⁻¹ m non c'è dettaglio.
- A 10⁻² m il rilievo grosso, in 32 bit, fa anelli (precisione dello scarto in longitudine e latitudine a un centimetro).
- Fra 10⁻⁴ e 10⁻⁸ m si vede la superficie liscia di un granello della scena micro: gli ellissoidi non hanno grana sotto la loro scala. Il bagno entra solo quando lo schermo sta nel suo campione (~5 nm: 1200 celle, contro i 200 nm di laboratorio.js).
- Il dettaglio di roccia e fratture di `src/dinamica/resa.js` non è portato (solo la soglia Sc della roccia nuda).
