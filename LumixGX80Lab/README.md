# Lumix GX80 Lab — APK Android per Fotografia Sperimentale

Progetto Android Studio (Kotlin + Jetpack Compose) progettato per trasformare la **Panasonic Lumix DMC-GX80** in un laboratorio di fotografia computazionale e d'avanguardia.

## Requisiti
- Android Studio Ladybug o successivo (JDK 17) — oppure un repository GitHub gratuito per compilare l'APK nel cloud
- Smartphone Android 10+ (API 29+)
- Panasonic Lumix DMC-GX80 in modalità Wi-Fi Direct (`192.168.54.1`)

## Metodo 1: Compilazione Locale in Android Studio (Consigliato)
1. Estrai questo archivio ZIP in una cartella locale (es. `LumixGX80Lab/`).
2. Apri la cartella in **Android Studio** (*File > Open*).
3. Attendi la sincronizzazione Gradle (`Build > Sync Project with Gradle Files`).
4. Genera il file `.apk` da *Build > Build Bundle(s) / APK(s) > Build APK(s)* (oppure premi **Run** con Debug USB attivo sullo smartphone).
5. Il pacchetto pronto si troverà in `app/build/outputs/apk/debug/app-debug.apk`.

## Metodo 2: Compilazione Cloud Automatica (.apk senza Android Studio)
Questo archivio include già `.github/workflows/build-apk.yml`:
1. Carica la cartella estratta su un nuovo repository GitHub (anche privato).
2. Apri la scheda **Actions > Build Lumix GX80 Lab APK** ed esegui il workflow.
3. Scarica l'artifact `LumixGX80Lab-debug-apk` contenente `app-debug.apk` da installare sullo smartphone.

## Gesto di luce (modalità principale)
Dipingi col dito sul live dove vuoi la luce. Quando alzi il dito la fotocamera scatta con l'esposizione impostata, l'app scarica la foto vera e nella tavola entra **solo la parte dipinta**, in alta qualità e con bordo morbido. Cambi esposizione, dipingi un'altra zona: un'altra esposizione si aggiunge. Le parti mai dipinte restano nere; **SALVA** registra l'insieme in alta risoluzione. Con l'interruttore "Scatta quando alzi il dito" spento puoi fare più tratti e scattarli insieme con ◉ ESPONI. "ESPONI TUTTO" espone l'intero fotogramma (ad esempio come fondo).

## Interfaccia
Un solo schermo: riga di stato in alto, preview al centro, lettura esposizione e quattro comandi in basso: **▴ MENU · azione della modalità · ◉ SCATTA · SALVA**.
Toccando la preview o MENU si apre un unico pannello a scomparsa (la preview si riduce sopra):
1. **Strati** – ogni ◉ SCATTA fa una foto vera e la scarica a piena qualità (fino a 3072 px di lato). Il primo scatto è la base; pennello e zone prendono la luce dallo *strato attivo*. Annulla, usa come base, elimina.
2. **Modalità** – Pennello (dimensione, durezza del bordo, intensità per passata, fusione Normale/Schiarisci/Scurisci/Somma luce), Zone (con sfumatura del bordo, come un filtro graduato), Slit-scan, Fuoco mosso (solo GX80), Scatto a suono.
3. **Esposizione** – ISO, tempo, apertura, bianco, EV inviati alla fotocamera, con i valori riletti dalla fotocamera.
4. **Pellicola** – unica per pennello, zone, slit e salvataggio.
5. **Tavola** – vista Risultato / Strato attivo / Live, salva (JPEG 95), riparti dalla base.
6. **Fotocamera** – Panasonic GX80 o Sony a6000, collega, scatto su scheda, registro dei comandi con le risposte della fotocamera.

Esempio: scatto 1 esposto per lo sfondo, scatto 2 esposto per il soggetto in primo piano; con il pennello morbido (durezza bassa, intensità 40–60 %) si dipinge il soggetto dallo strato 2 senza stacchi netti.

## Collegamento alla Fotocamera
1. **GX80:** ghiera dei modi su **M** (tempo e apertura dall'app funzionano solo in M; la compensazione EV solo in P/A/S). MENU/SET → *Setup* (icona chiave inglese) → *Wi-Fi* → *Funzione Wi-Fi* → *Nuova connessione* → *Scatto e visione remoti* (in inglese *Remote Shooting & View*): compare il nome della rete (GX80-xxxxxx) e la password.
2. **Telefono:** Impostazioni Wi-Fi → rete della GX80. Se Android avvisa "nessuna connessione a internet", scegli di **restare connesso**.
3. **App:** ☰ MENU → 5 FOTOCAMERA → **COLLEGA**. La prima volta la GX80 chiede sullo schermo di accettare il dispositivo "GX80 Lab …": conferma (l'app attende fino a 45 s).
4. La riga di stato diventa **● Collegata · live attivo**. Se un valore viene rifiutato la riga lo dice (es. `Tempo err_param`).

Protocollo: `cam.cgi` su 192.168.54.1 (abbinamento `accctrl/req_acc`, `recmode`, `startstream` su UDP 49152 con keep-alive `getstate`, `setsetting` per iso/shtrspeed/focal/whitebalance/exposure in formato APEX×256, `camcmd capture`, `camctrl focus`). Valori presi da progetti di reverse engineering aperti: cleverfox/lumixproto (GX80), peci1/lumix-link-desktop, totoantibes/LumixCameraAscomDriver. Gli strati vengono scaricati dal server DLNA della GX80 (porta 60606, in playmode; poi l'app torna in ripresa).

## Sony a6000
Sulla a6000: ghiera su M, MENU → Applicazione → *Smart Remote Embedded* (o *Smart Remote Control*). Sul telefono: Wi-Fi → rete `DIRECT-…:ILCE-6000` con la password mostrata dalla fotocamera. Nell'app: 6 FOTOCAMERA → Sony a6000 → COLLEGA. Protocollo: Sony Camera Remote API (JSON-RPC su 192.168.122.1:8080/sony/camera), live da `startLiveview`, scatto con `actTakePicture` e download dell'immagine (`setPostviewImageSize Original`). Il fuoco mosso non è disponibile.
