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

## Come funziona (v3) — quattro parole
Vedi **DESIGN.md** per l'analisi completa. Tutto ruota attorno a quattro concetti:
- **Immagine** – quella che stai costruendo e che salverai. Parte nera.
- **Esposizione** – uno scatto vero della fotocamera (ISO, tempo, diaframma, bianco, EV).
- **Area** – dove quell'esposizione entra: *Pennello*, *Sfumatura* (come un filtro graduato) o *Tutto*. Bordo morbido regolabile.
- **Fusione** – come entra: Normale, Schiarisci, Scurisci, Somma luce.

Il ciclo è uno solo: **regola l'esposizione → dipingi l'area → la luce entra solo lì.** Quando alzi il dito la fotocamera scatta, l'app scarica il JPEG originale e lo applica solo nell'area dipinta. La riga con la freccia (→) sotto i comandi dice sempre cosa succederà.

## Interfaccia
Dall'alto verso il basso, in ordine di importanza:
1. **Stato** – collegata/offline e ultimo messaggio (tocca per il menu).
2. **Mirino** – IMMAGINE (quello che salverai, con l'area in arancio) o MIRINO (solo il live).
3. **Luce da** – ◉ NUOVO SCATTO oppure un'esposizione già fatta (E1, E2…) da riusare in un'altra area, senza riscattare.
4. **Esposizione** – i valori inviati alla fotocamera; in rosso "cam: …" se la fotocamera ha un valore diverso (ghiera non su M?).
5. **Area** – strumento e pennello (dimensione, bordo, intensità, fusione).
6. **Azioni** – ≡ altro · ↶ annulla (prima l'area, poi l'ultima esposizione) · ◉ ESPONI · SALVA.

Ogni valore si tocca e si apre un solo pannello in basso, con una spiegazione dell'effetto; il pennello mostra un campione sul mirino. **≡** contiene: fotocamera (GX80/Sony, collega, valori letti, registro), immagine (esponi al rilascio, nuova immagine) ed esperimenti (fuoco mosso, slit-scan, esponi al suono, posa B/lunga). La pellicola si sceglie solo al **SALVA**, con anteprima: il file viene ricalcolato dai JPEG originali a piena risoluzione e le annullate non costano nulla (motore non distruttivo).

Esempio: E1 esposta per il cielo con *Tutto*; poi tempo più lungo e pennello morbido sul soggetto in primo piano; poi *Sfumatura* dall'alto con fusione *Scurisci* per recuperare il cielo.

## Look e LUT (al salvataggio, sul telefono)
Oltre ai film integrati (Kodachrome, Portra, Tri-X, Cianotipia, Negativo, Glitch), l'app include 9 look LUT `.cube` originali — Aerochrome (finto IR), Bleach Bypass, Teal & Orange, Gold 200, Tungsten 800, Faded, Blue Hour, Infrarosso B/N, Rosa Magenta (IR chrome) — applicati alla **foto vera** a piena risoluzione, non all'anteprima. Si scelgono nel pannello **SALVA**, con anteprima nel mirino.

Puoi aggiungere le **tue LUT `.cube`**: copiale nella cartella `Android/data/com.gx80lab/files/LUTS` del telefono; compaiono nel selettore contrassegnate con “·”. Le LUT incluse sono creazioni originali (vedi `assets/luts/NOTICES.txt`); i nomi delle pellicole indicano solo lo stile approssimato e non implicano alcun marchio.

## Posa B / lunga dal telefono (sperimentale)
Un vero fotogramma lungo, comandato dal telefono senza installare nulla in fotocamera. In **≡ → Esperimenti → Posa B** premi **● APRI OTTURATORE**, dipingi la scena con la luce per il tempo che vuoi (i secondi scorrono a schermo) e premi **■ CHIUDI**: l'app scarica il JPEG autentico e lo fa entrare nell'immagine come una normale esposizione (poi lo puoi mascherare col pennello). Richiede la fotocamera in **M con la ghiera su B**; è sperimentale perché il comando B via Wi-Fi non è garantito su ogni firmware GX80. Non collegata, la posa viene simulata per provare il flusso.

## Collegamento alla Fotocamera
1. **GX80:** ghiera dei modi su **M** (tempo e apertura dall'app funzionano solo in M; la compensazione EV solo in P/A/S). MENU/SET → *Setup* (icona chiave inglese) → *Wi-Fi* → *Funzione Wi-Fi* → *Nuova connessione* → *Scatto e visione remoti* (in inglese *Remote Shooting & View*): compare il nome della rete (GX80-xxxxxx) e la password.
2. **Telefono:** Impostazioni Wi-Fi → rete della GX80. Se Android avvisa "nessuna connessione a internet", scegli di **restare connesso**.
3. **App:** ☰ MENU → 5 FOTOCAMERA → **COLLEGA**. La prima volta la GX80 chiede sullo schermo di accettare il dispositivo "GX80 Lab …": conferma (l'app attende fino a 45 s).
4. La riga di stato diventa **● Collegata · live attivo**. Se un valore viene rifiutato la riga lo dice (es. `Tempo err_param`).

Protocollo: `cam.cgi` su 192.168.54.1 (abbinamento `accctrl/req_acc`, `recmode`, `startstream` su UDP 49152 con keep-alive `getstate`, `setsetting` per iso/shtrspeed/focal/whitebalance/exposure in formato APEX×256, `camcmd capture`, `camctrl focus`). Valori presi da progetti di reverse engineering aperti: cleverfox/lumixproto (GX80), peci1/lumix-link-desktop, totoantibes/LumixCameraAscomDriver. Gli strati vengono scaricati dal server DLNA della GX80 (porta 60606, in playmode; poi l'app torna in ripresa).

## Sony a6000
Sulla a6000: ghiera su M, MENU → Applicazione → *Smart Remote Embedded* (o *Smart Remote Control*). Sul telefono: Wi-Fi → rete `DIRECT-…:ILCE-6000` con la password mostrata dalla fotocamera. Nell'app: ≡ → FOTOCAMERA → Sony a6000 → COLLEGA. Protocollo: Sony Camera Remote API (JSON-RPC su 192.168.122.1:8080/sony/camera), live da `startLiveview`, scatto con `actTakePicture` e download dell'immagine (`setPostviewImageSize Original`). Il fuoco mosso non è disponibile.
