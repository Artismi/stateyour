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

## Interfaccia
Un solo schermo: riga di stato in alto, preview al centro, lettura esposizione (ISO · T · f · WB · EV · FILM) e tre comandi in basso: **▴ MENU · azione della modalità · SALVA**.
Toccando la preview o **MENU** si apre un unico pannello a scomparsa (la preview si riduce sopra), ordinato per flusso:
1. **Modalità** – Pennello luce, Slit-scan, Zone, Fuoco mosso, Scatto a suono, con i soli parametri della modalità scelta e il suo pulsante d'azione.
2. **Esposizione** – ISO, tempo, apertura, bianco, EV: un solo insieme valido per live e per tutte le modalità.
3. **Pellicola** – unica, applicata a pennello, slit, zone e salvataggio.
4. **Tavola** – live sotto la tavola, opacità, salva, svuota.
5. **Fotocamera** – collega, scatto singolo.

Con **Pennello luce → DIPINGI** il menu si chiude e la preview torna a tutto schermo: si dipinge col dito, **FINE** per tornare. Senza fotocamera c'è un'immagine demo per provare pennello e zone. Il tasto Indietro chiude il menu.

## Collegamento alla Fotocamera
1. **GX80:** ghiera dei modi su **M** (tempo e apertura dall'app funzionano solo in M; la compensazione EV solo in P/A/S). MENU/SET → *Setup* (icona chiave inglese) → *Wi-Fi* → *Funzione Wi-Fi* → *Nuova connessione* → *Scatto e visione remoti* (in inglese *Remote Shooting & View*): compare il nome della rete (GX80-xxxxxx) e la password.
2. **Telefono:** Impostazioni Wi-Fi → rete della GX80. Se Android avvisa "nessuna connessione a internet", scegli di **restare connesso**.
3. **App:** ☰ MENU → 5 FOTOCAMERA → **COLLEGA**. La prima volta la GX80 chiede sullo schermo di accettare il dispositivo "GX80 Lab …": conferma (l'app attende fino a 45 s).
4. La riga di stato diventa **● Collegata · live attivo**. Se un valore viene rifiutato la riga lo dice (es. `Tempo err_param`).

Protocollo: `cam.cgi` su 192.168.54.1 (abbinamento `accctrl/req_acc`, `recmode`, `startstream` su UDP 49152 con keep-alive `getstate`, `setsetting` per iso/shtrspeed/focal/whitebalance/exposure in formato APEX×256, `camcmd capture`, `camctrl focus`). Valori presi da progetti di reverse engineering aperti: cleverfox/lumixproto (GX80), peci1/lumix-link-desktop, totoantibes/LumixCameraAscomDriver. Le zone e il pennello usano il fotogramma live (circa 640×480); la foto vera viene salvata sulla scheda SD della fotocamera.
