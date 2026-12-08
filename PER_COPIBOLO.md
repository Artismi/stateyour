# stateyour per Copibolo: che cosa fotografare e come

Risposta alla richiesta di Copibolo (repo `artista-osservatore`). Data: 8 dicembre 2026. Ramo `claude/nice-galileo-diiwk4`.

Tutto ciò che segue è stato letto nel codice: nomi, firme e righe. Ci sono due limiti:
- **I tempi in ms e la memoria non sono misurati** in questa risposta. Il modo per misurarli è nel §2.
- **Le inquadrature belle non le ho scelte io.** Il modo giusto per trovarle è la misura del §4.

## 1. Versione

- **Da ricopiare:** il commit `28d492e`. È l'ultimo su cui le 65 prove passano tutte col motore di Electron.
  - Prendere invece la cima del ramo significa includere anche:
    - `6b3683a`: il tempo nel visore;
    - `511826d`: la rotella reversibile;
    - `5c85d33`: la chimica inorganica.

    Su questi tre il giro completo delle prove non è ancora stato rifatto.
- **Da `e613882` in `src/camera/` sono cambiati solo cinque file.** Le firme per voi restano tutte compatibili.
  - **`mappa.js`**
    - `disegnaMappa(ctx, W, H, cam, { sopra, evidenzia, dpr, nudo })`: stessa firma di prima.
    - Nuova `mappaDopo(cam0, fx, fy, s, W, H)`: lo zoom come funzione pura, che dà la camera dopo s passi di rotella.
    - Nuova `luogoBagnoRoccia(cam, S, r)`.
    - **Cambio che conta:** `scenaAtomi(cam, m)` in fondo allo zoom non restituisce più una scena di `atomi3d` con `crea()`. Restituisce `{ acqua, chiave, che, luogo }`: `luogo()` è la descrizione del mezzo per il bagno molecolare pieno (`src/molecole_pdb/`, fuori da `src/camera/`). Riconoscete la scena nuova dalla chiave `…|pieno|…`; la vecchia era `…|pori3d|…`.
  - **`atomi3d.js`:** è ancora utilizzabile direttamente (`scenaAcqua`, `scenaCristallo`). L'app però non lo monta più.
  - **`eredita.js`:** `pesoDiscreto` ora dà gli estremi della rampa in modo esatto. Prima dava 3,7·10⁻³² invece di 0.
  - **`laboratorio.js`:** l'interfaccia dell'app. A voi non serve.
  - **`navigazione.js` (nuovo):** la rotella reversibile (`creaRotella`, `zoomVerso`, `PASSO = ln10/10`). Serve solo se volete muovervi come l'app.
- **Fuori da `src/camera/` ci sono moduli nuovi utili per le immagini:**
  - `src/molecole_pdb/`: il bagno molecolare pieno, il colore dal materiale di sopra, le frange del reticolo, i legami e la nube di elettroni;
  - `src/vita/forme.js`, con `scenaVita(W)`;
  - `src/chimica/`, con la speciazione acquosa.

  Se li volete, copiateli insieme a `src/camera/`: dipendono da essa.
- **`fotocosmo` non è un modulo di stateyour:** non esiste nel nostro repo. È vostro.

## 2. Le scale e i dati

### Livelli della mappa

La camera è `{ livello, via, cx, cy, z }`:
- `via` è `{ cosmo, galassia, stella, pianeta }`, con indici numerici;
- `cx` e `cy` sono il centro in unità del livello;
- `z` è in pixel per unità.

| Livello | Che cosa è | Dati puri (da `cosmo.js`, `mappa.js`) |
|---|---|---|
| 0 | il cosmo, toroidale: `cx` e `cy` si leggono modulo 1 | `cosmo(n).galassie`: `pos`, `r`, `id` |
| 1 | la galassia | `galassia(n, gid).stelle`: `pos`; `raggioSistema(n, gid)` |
| 2 | il sistema | `sistema(n, gid, sid).pianeti`: `pos`, `r` |
| 3 | il pianeta, come disco | `pianeta(…)`; `discoPianeta(v, P)` |
| 4 | la superficie | `superficieDi(v)`, che si prepara in un worker con `preparaSuperficie(v)`; `quandoSuperficiePronta(f)` |
| 5 | roccia, suolo, acqua | `rocciaDi(cam)` → `{ cv, nome, larghezzaM, frase, … }`; `finestraDelPunto(cam, { tracce })`, `campoDelPunto(cam)`, `popolazioneDelPunto(cam)` |

- **Dal livello 4 al 5:** il passaggio avviene quando `z > Z4_ROCCIA` (6·10⁶). Allora `cam.roccia = { cx, cy }`, il centro diventa 0,5 e `z` si moltiplica per `Z5_ROCCIA / Z4_ROCCIA`.
- **Il suolo:** `LATI_SUOLO = [10, 1, 0.1, 0.01, 1e-3, 1e-4, 1e-5]` m. Si sceglie con `cam.latoSuolo`.
- **La roccia:**
  - la sequenza dei passi è `sequenzaRoccia(cam)`: cristallo, lamina, reticolo;
  - il lato di un passo è `latoPasso(cam, p)`;
  - si sceglie con `cam.passoRoccia`;
  - `sottoIlSuolo(cam)` dà i passi sotto l'ultimo lato del suolo.
- **In fondo allo zoom:** `scenaAtomi(cam, m)` dà il luogo del bagno molecolare, descritto sopra.

### Andare dritti a un soggetto

Costruite la camera a mano e poi chiamate `disegnaMappa`. Un esempio:

```js
const cam = { livello: 3, via: { cosmo: n, galassia: g, stella: s, pianeta: p }, cx: 0, cy: 0, z: Math.min(W, H) / 2 };
```

- **Livello 3:** `camSuRegione(a, W, H)` costruisce la camera su una regione del pianeta; `a` contiene `cosmo`, `galassia`, `stella`, `pianeta`.
- **Livello 5:** partite da una camera di livello 4 sul punto voluto e alzate `z` oltre `Z4_ROCCIA` con `zoomMappa(cam, fx, fy, k, W, H)`. In questo modo si costruisce anche `cam.roccia`.

### Costi

**Non misurati qui.** Il modo è cronometrare la chiamata dentro Electron: `node strumenti/nodo.cjs vostro_script.mjs` con `performance.now()`.

Che cosa so dalle prove:
- la superficie e le finestre del suolo vanno in worker, e `statoFinestre` dice cosa è in coda;
- una finestra del suolo da 128 a 210 punti si crea in 30–110 ms e si disegna in 20–30 ms per immagine.

## 3. Cose fotografabili

| Che cosa | Funzione (file) | Parametri |
|---|---|---|
| Ragnatela, vuoti, nodi, aloni | `scenaRagnatela(cosmo, regione, t, opz)`; `classiSuGriglia`, `vuoti`, `scheletro`, `aloniIn`, `contenutoCosmico` (`ragnatela.js`) | `regione`, `t`, `scala`, `soglia`, `dettaglio` |
| Fondo cosmico | `fondoCosmico(cosmo, osservatore, { raggioM, doppler, ellMax })`, `spettroAtteso` (`ragnatela.js`) | posizione dell'osservatore, `ellMax` |
| Galassie | `galassia(n, id)` (`cosmo.js`); `galassiaAlTempo(forma, tGa)` (`galassie.js`) | `tGa`: l'età |
| Rami (universi paralleli) | `cosmoRamo(n, evento, ramo)`, `cosmoCon(n, rami)` (`cosmo.js`) | l'esito di ogni evento |
| Mare | `immagineAcqua(campione, { N, t })` (`mare.js`); `coloreMare(stato, lon, lat, { profonditaM, … })` | `t`: onde e vortici nel tempo; `N`: risoluzione |
| Suolo | `immagineSuolo(fin, { luce })` (`suolo.js`) | la finestra di `finestraDelPunto` |
| Rocce | `cristallizza({ N, raffreddamento, minerali, seme })` (`rocce.js`) | `raffreddamento`: grana dei cristalli; `minerali` |
| Neve | `fioccoDiNeve({ N, T, umidita, seme })` (`rocce.js`) | `T` e `umidita` decidono la forma (Nakaya) |
| Sedimenti | `sedimento({ N, energia, seme })` (`rocce.js`) | `energia`: cernita dei grani |
| Atomi | `scenaAcqua({ latoNm, salinita, T, ioni })`, `scenaCristallo({ minerale, latoNm, T })` (`atomi3d.js`) | vedi la nota sotto la tabella |
| Bagno molecolare | `src/molecole_pdb/vista_pieno.js` `creaVistaPieno(tela, { luogo })`; luogo da `scenaAtomi(cam).luogo()` | il luogo decide fasi, minerali, pori e acqua |
| Reazioni chimiche | `sistema(luogo, { profondita, atomiMassimi })` (`reazioni.js`) | il luogo, cioè gli elementi disponibili |
| Vita | `scenaVita(W)` (`src/vita/forme.js`) | lo stato del mondo `W` |

**Nota su `scenaCristallo`:** `RETICOLI` contiene solo `salgemma`, `ghiaccio` e `quarzo`. Per gli altri minerali di `materia.js` manca la cella elementare, e la scena lancia un errore. Al loro posto usate `src/molecole_pdb/minerali_celle.js`, che ha 13 minerali, dentro il bagno pieno.

Stelle, dischi, anelli, lune, maree, magnetosfere e fasce sono nei dati del livello 2 (`sistema`, `pianeta`, `magnetosfera`, `fascia` da `cosmo.js`). Non li ho ricontrollati campo per campo in questa risposta.

## 4. Gli scatti migliori

Non c'è un elenco di indirizzi belli: sceglierli a mano violerebbe le regole. Ci sono le misure:
- `bellezzaImmagine(px, W, H)` e `bellezza(segmenti, lato)` in `sezione.js`;
- `cercaFinestra(cam, W, H, { prove = 28 })` in `mappa.js`. Prova delle varianti della camera, le disegna nude e tiene la migliore secondo la misura.

Il metodo: date una camera di partenza, lasciate fare `cercaFinestra` e prendete i candidati in fila, senza scartare quelli brutti per poi ritentare.

Difetti noti da evitare, dalle prove e dalle segnalazioni dell'utente:
- **Tra circa 1 km e 500 m** sulla superficie si vede poco: è una zona di passaggio.
- **Il mare da lontano** può mostrare un motivo ripetuto fino a circa 20 m.
- **Atomi:**
  - nel bagno, a 200 pm la nube di elettroni ha poco contrasto;
  - nel liquido, attorno a 10 nm la grana è al limite.
- **Griglie:** sono gli orli delle celle e delle tessere. Inquadrate dentro una cella.

## 5. Senza interfaccia

- **Mappa, livelli 0–5:** `disegnaMappa(ctx, W, H, cam, { nudo: true, dpr })`.
  - Toglie le stelle di sfondo fisse. È la stessa opzione che usa `cercaFinestra`.
  - Riquadri ed etichette compaiono solo se passate `sopra` o `evidenzia`.
- **Le scritte sul tempo** (per esempio «il tempo scorre…») sono del laboratorio e del visore, non di `mappa.js`. Se non montate il laboratorio, non ci sono.
- **Solo dati:** usate le funzioni pure del §2 e §3 (`galassia`, `sistema`, `rocciaDi`, `finestraDelPunto`, `scenaRagnatela`, `scenaAcqua`) e disegnate a modo vostro.
- **Bagno molecolare:** per ora esiste solo come vista WebGL (`vista_pieno.js`). I dati per cella si possono avere da `cella(M, i, j, k)` di `src/molecole_pdb/bagno_pieno.js`, dopo `preparaMezzo(luogo)`. Contengono posizioni, elementi e raggi.

## 6. Colori veri

- **Stelle:** `corpoNeroVisibile(T)` in `src/tre/buconero.js`; `pesiStella(T)` in `colore_acqua.js`.
- **Mare e acqua:** `coloreMare(…)` in `mare.js`; `riflettanza({ C, bianco, Fe, d, fondo, T })` e `acquaNelPunto` in `colore_acqua.js`.
- **Rocce:** `coloreRoccia(lista)` in `chimica.js`.
- **Gas e nebulose:** `coloreVero(righe, continuo)` in `vuoto_mezzo.js`, dalle righe d'emissione.
- **Atomi e molecole nel bagno:** `tavolozzaOttica(M, coloreSopra)` in `src/molecole_pdb/bagno_pieno.js`. Il colore di ogni elemento è centrato sul colore del materiale di sopra, e la media è esatta.

Usare colori del vostro tono va bene, purché lo dichiariate nello scatto: «colori dell'abitante, non veri».

## 7. Regole

1. **La copia non si modifica.** Se serve qualcosa, chiedetelo a noi.
2. **Niente numeri a mano.** Ogni parametro che passate deve avere una ragione dichiarata: una misura, una fonte, la scelta dichiarata di un abitante.
3. **Tutto è determinato dall'indirizzo e dal ramo.**
   - Lo stesso indirizzo dà la stessa immagine.
   - I numeri casuali vengono dalle serie con nome: `serie(indirizzo, nome)`, `sorgenteEvento`. Non usate `Math.random`.
4. **I soggetti belli si trovano con la misura** (`bellezzaImmagine`, `cercaFinestra`), con i candidati presi in fila. Scegliere a mano i semi belli non va bene.
5. **Ciò che vedete in un punto è funzione dell'indirizzo e dello zoom.** Non ritoccate i dati: cambiate l'inquadratura o il ramo.

Che cosa del vostro uso tocca queste regole:
- **Disegnare da soli `galassia`, `scenaRagnatela`, `scenaAcqua` e `scenaCristallo`** va bene, se i dati passano intatti.
- **`scenaCristallo` con un minerale fuori da `RETICOLI`** non funziona. Inventarne la cella sarebbe un numero a mano: usate `minerali_celle.js`.
