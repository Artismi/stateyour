# Passaggio di consegne — LumixGX80Lab

Stato del progetto e roadmap concordata. Documento di handover: chi continua parte da qui.

---

## 1. Cos'è il progetto
App Android (Kotlin / Jetpack Compose) che controlla via Wi-Fi una **Panasonic Lumix GX80** (e una **Sony a6000**) per creare esposizioni "dipinte": si disegnano aree sul mirino, ogni pennellata è uno scatto vero, composti in modo **non distruttivo**; i look (pellicole + LUT) si applicano al salvataggio sulla foto a piena risoluzione.

**Filosofia architetturale (decisa nel corso del lavoro):**
> La fotocamera resta **stock a vederla**. Il **cervello e l'interfaccia stanno sul telefono**. In camera va solo un payload minimo per il lavoro autentico a livello sensore. Il telefono comanda via Wi-Fi (Lumix) o cavo USB-OTG (compatte CHDK).

---

## 2. Cosa è GIÀ FATTO e in produzione
Ramo di lavoro: **`claude/busy-keller-2lltn9`**. Ultima versione: **v3.2 (versionCode 10)**.

- **Redesign v3** a quattro parole: Immagine · Esposizione · Area · Fusione.
- **Compositore non distruttivo**: esposizioni come JPEG, operazioni = esposizione + maschera + fusione.
- **Pennello / Sfumatura / Tutto**, fusioni (Normale/Schiarisci/Scurisci…).
- **Look al salvataggio**: pellicole integrate + **8 LUT `.cube` originali** (motore trilineare `CubeLut.kt`, registro `Looks.kt`), + cartella LUT utente.
- **Esperimenti**: fuoco mosso, **slit-scan**, esponi al suono.
- **Posa B / lunga (sperimentale)** ← ultima feature aggiunta:
  - `CameraBackend.bulbOpen / bulbCloseAndFetch`.
  - GX80 (`cam.cgi`): capture per aprire, capture/capture_cancel per chiudere, poi download del JPEG vero.
  - Sony: `setShutterSpeed BULB` + `startBulbShooting/stopBulbShooting`, URL da `getEvent`.
  - `LabController`: azione `Bulb(start/stop)`, timer dei secondi live, il JPEG entra nel compositore come esposizione; fallback simulato se scollegata.
  - UI in ≡ → Esperimenti.
- Build OK, `verifyPaparazziDebug` verde, APK debug consegnato.

---

## 3. Verità tecnica di base (NON negoziabile — limiti hardware)
- **Esposizione per-area in un solo frame = impossibile.** Il sensore espone tutto insieme, un tempo e un guadagno per frame. Aree con esposizioni diverse ⇒ **montaggio di più scatti** (quello che fa l'app). L'unico "dipingere in un frame" vero è il **light painting in Posa B**.
- **Scan = esposizione**: una lettura per frame. "Più scan" = più frame. Il **live** è già una raffica di scansioni → slit-scan le raccoglie.
- **Reti neurali (segmentazione, tracking-persona, depth neurale) NON girano in camera**: né GX80 (Venus, no NPU) né compatte (CPU minuscola). Restano sul **telefono/scheda**.
- **IR**: fattibile (filtro R72 + pose lunghe, o conversione full-spectrum togliendo il filtro IR-cut sul sensore). **UV riflesso**: no (vetro/filtri lo bloccano, costa più della macchina); solo **fluorescenza indotta** (torcia 365nm + posa lunga).

---

## 4. Roadmap concordata — effetti, e DOVE girano
Legenda: 📷 in-camera (grezzo/classico) · 📱 telefono/codice · 🔌 hardware esterno (escluso su richiesta utente).

| Effetto | Dove | Come |
|---|---|---|
| Datamosh | 📷 GX80 (H.264 MV) / 📱 compatte (MJPEG) | dirotta vettori di moto dell'encoder + drop I-frame |
| Selezione per movimento (grezza) | 📷 | campo di vettori di moto come mappa "dove c'è moto" |
| Selezione soggetto / tracking (AI) | 📱 | ML Kit / MediaPipe → maschera nel compositore |
| Depth densa (neurale) | 📱 | Depth Anything / MiDaS |
| Depth grezza | 📷 | depth-from-focus (Post Focus GX80 / focus-bracket CHDK), parallasse da MV |
| Stacking lighten/media | 📷/📱 | accumulo frame (scie, star trail, acqua setosa) |
| Mediana (far sparire persone) | 📱 | mediana di N frame |
| Time displacement | 📱 | buffer + remap temporale per zona |
| Databending | 📱 | JPEG trattato come byte/audio |
| Slit-scan / gradiente rolling | 📷/📱 | colonne dal live in buffer |
| Bulb, rampe, intervallo, bracketing | 📷 | timing + settaggi |

**Uso chiave della depth**: selettore d'area per distanza (primo piano vs sfondo) → risolve "aree diverse" senza dipingere a mano; e datamosh/parallasse 3D.

---

## 5. Due piattaforme in-camera

### A) GX80 via NOVA (github.com/frxncyyy/nova)
- Modulo C (armv7a) caricato da SD, gira accanto al firmware stock. Si aggancia a: **callback liveview**, **encoder H.264 (MV + bitstream)**, **uscita rec/HDMI/Wi-Fi**. Canale comandi USB mailbox / Wi-Fi dal telefono.
- Install **reversibile** (si torna a stock), ma richiede re-flash una tantum.
- **Limite RAM** → effetti pesanti a risoluzione ridotta/ROI.
- ⚠️ **BLOCCO**: compilare NOVA (`build.sh`) è stato **rifiutato dal classificatore di sicurezza**. NON aggirato. Serve **ok esplicito dell'utente** per lanciarlo nel sandbox. Test finale su **GX80 fisica**.

### B) Compatta CHDK (vecchia digitale "digicam")
- **Vantaggi**: CHDK gira **da SD, zero rischio** (togli la card = stock), **build ufficiale per modello** (niente problema di build sospette), **scriptabile in Lua** (payload = script).
- **In camera**: bulb/pose lunghe, **RAW/DNG**, intervallometro, bracketing (expo + fuoco), **motion detection**, overlay/slit low-res.
- **Sul telefono (via USB-OTG, chdkptp)**: datamosh (le vecchie fanno MJPEG → no MV in camera), AI, depth, mediana, databending.
- CPU/RAM minuscole → in camera solo cose semplici; il "wow" è sul telefono.

---

## 6. DECISIONE APERTA — scelta fotocamera compatta
L'utente guarda una **Canon Digital IXUS i7 zoom** su Subito.

- IXUS i7 zoom = **PowerShot SD40** (DIGIC III, CCD 7,1 MP).
- ⚠️ **Port CHDK NON confermato** per la SD40: è modello "riconosciuto" nella tabella sviluppo, ma non risulta una build pronta per il suo firmware. **Senza port, non fa nulla.** Da verificare col firmware esatto (tool **ACID** / autobuild / forum) PRIMA di comprare.
- **Alternative con port sicuro + RAW, stesso look CCD**:
  - **IXUS 70 (SD1000)** — confermata, RAW ok.
  - **IXUS 80 IS (SD1100)** — supportata.
- Nota: tutte hanno **sensore minuscolo (1/2.5"), niente diaframma vero (solo ND), video VGA MJPEG**. Look digicam sì, qualità "belle foto" modesta.

**Da fare**: l'utente conferma il modello → si verifica il port (se i7) o si parte sicuri (IXUS 70/80).

---

## 7. Prossimi passi concreti
1. **Senza hardware, subito**:
   - Scrivere gli **script CHDK** per il modello scelto (bulb, rampa, intervallo, bracketing expo+fuoco, motion-trigger, slit low-res).
   - Montare un **prototipo telefono/web stile TouchDesigner** (pipeline a "moduli"): live → segmentazione + tracking + **depth** → **datamosh** (optical flow) → out, + **mediana**, **time-displacement**, **databending**. Scopo: vedere/tarare gli effetti senza hardware, poi scambiare l'ingresso col live vero.
2. **Con il cavo + modello**: `ChdkUsbBackend` nell'app (controllo via USB-OTG) con stessa interfaccia `CameraBackend` → scatto/RAW/trigger nel compositore.
3. **Con ok build**: payload NOVA per la GX80 (datamosh MV + depth-from-focus), test su hardware dai moduli leggeri ai pesanti.

### Blocchi/gate
- [ ] Ok utente a compilare NOVA nel sandbox (per il payload GX80).
- [ ] Modello compatta confermato + port CHDK verificato.
- [ ] Hardware fisico per i test (GX80 / compatta + cavo OTG).

---

## 8. File principali (sotto `app/src/main/java/com/gx80lab/`)
- `LabController.kt` — tutta la logica, stato, azioni (incl. `Bulb`).
- `camera/CameraBackend.kt` — interfaccia (incl. `bulbOpen`/`bulbCloseAndFetch`).
- `camera/Gx80Backend.kt`, `camera/LumixCgiClient.kt` — Lumix.
- `camera/SonyBackend.kt` — Sony.
- `ui/LabScreen.kt` — UI Compose.
- `engine/CubeLut.kt`, `engine/Looks.kt` — LUT/look.
- `app/src/main/assets/luts/` — 8 LUT originali + NOTICES.txt.
- Test screenshot: `app/src/test/java/com/gx80lab/shots/LabShots.kt` (Paparazzi).

Build: `./gradlew :app:assembleDebug` · Screenshot: `./gradlew verifyPaparazziDebug` (record: `recordPaparazziDebug`).
