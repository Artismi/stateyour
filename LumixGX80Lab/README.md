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
Accendi il Wi-Fi sulla DMC-GX80, collega lo smartphone all'hotspot della fotocamera e tocca **Collega GX80** nell'app.