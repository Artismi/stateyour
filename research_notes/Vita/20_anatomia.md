# 20 — Anatomia dal genoma: tessuti con forma, pelle, suddivisione (8 dicembre)

**Richiesta dell'utente.** «Non sono animali, al massimo colonie di batteri.» «I moduli, muscoli, ossa, grasso prendono forma, non sono sempre sfere; e poi la pelle sopra; sono componenti suddivisibili in parti.» «Hanno una forma dipendente dall'evoluzione.» Riferimento di livello: Ecosystem (Slug Disco).

## Perché P11 dà grumi
Elementi sferici da 1 mm, al massimo 24 (`NMAX`), divisione cellulare senza piano corporeo: il massimo è un grumo di ~3 mm. Gli operatori di simmetria del dossier 16 non erano nel codice.

## Prototipo 20a (`src/vita/anatomia.js`, `test/test_vita_anatomia.mjs`)
- **Componente = tubo**: asse con stazioni, sezione ellittica (semiassi a, b, orientamento u) per stazione, lineare fra le stazioni. Volume e baricentro in forma chiusa (∫ π·a(t)·b(t) dt). Tessuti: osso, muscolo, grasso; la pelle avvolge tutto.
- **Forma dal genoma**: una rete posizionale (8 → 10 → 13, tanh), come i geni Hox, legge (posizione nel tronco, nel segmento, lato con segno, posizione lungo l'arto, livello) e dà raggio, schiacciamento, curvatura, quantità di osso, muscolo e grasso, presenza, lunghezza, piega, numero di segmenti, appiattimento (pinna) e rastremazione degli arti. 3 geni globali: lunghezza, numero di segmenti, curvatura. 233 geni.
- **Simmetrie del dossier 16 come operatori**: traslazione (segmenti del tronco e degli arti), specchio (coppie sinistra–destra); il lato entra con segno, quindi l'asimmetria è possibile.
- **Suddivisione (regola 2)**: `suddividi(T, k)` spezza un tubo in k figli lungo l'asse; somma dei volumi = volume del padre (verificato a 1e-9).
- **Masse**: densità muscolo e osso da LEGGI; grasso 900,7 kg/m³ (Brožek et al. 1963) [R, valore noto, fonte non riletta]. Il grasso è l'involucro meno il contenuto.
- **Vista** (`strumenti/vista_anatomia.html`, dati da `strumenti/esporta_anatomia.mjs`): campo di distanza con unione liscia delle primitive, pelle = involucro − spessore; modalità pelle, sezione (pelle e grasso tagliati sul lato y > 0), ossa e muscoli. Pura funzione dell'anatomia (regola 4). Tinta della pelle dal genoma, solo vista.

## Risultati sui 12 fondatori (`cosmo 1/prova anatomia/0…11`)
Tronco 13–167 mm, 5–11 segmenti, da 0 a 11 paia di arti, massa 0,1 g – 3,2 kg, frazione d'osso 0–39 %, densità 961–1214 kg/m³ (alcuni galleggiano). Forme diverse: corpo a bruco con zampe, corpo piatto con pinne, corpi senza arti.

## Limiti dichiarati
- **Bande** delle mappe gene → parametro (BANDE e costanti 0,9 / 0,7 / 0,45 … in `anatomia`) sono scelte del modello, non misure: decidono solo l'intervallo esplorabile.
- I muscoli del tronco sono sempre 4 fasci per segmento (dorsale/ventrale × lati): la loro forma evolve, il loro numero no.
- Il fondatore 5 (3,2 kg) mostra che il raggio può esplodere: va legato alla lunghezza con un vincolo fisico (sostegno, 20c).
- Nessun moto: 20b collega i fasci muscolari alle ossa (attacchi alle estremità dei segmenti) e porta il corpo nella fisica di `corpi.js` con il fluido. Poi 20c: `evolvi` sul nuovo genoma.

## Prototipo 20b: dall'anatomia al moto (`src/vita/locomozione.js`, 9 dicembre)
Nessuna fisica nuova: l'anatomia diventa un corpo di `corpi.js` (XPBD, muscoli di Hill che solo tirano, acqua, fondo con attrito).
- **Tronco**: un punto d'asse per stazione; ogni vertebra è rigida (legami d'osso fra le 3 stazioni e i 4 punti d'attacco della stazione di mezzo); due vertebre condividono il punto di confine, quindi il giunto è sferico. Senza osso stesso schema col modulo del tessuto molle (idrostato).
- **Muscoli del tronco**: dagli attacchi di una vertebra a quelli della successiva, a cavallo del giunto (come i miomeri). Sezione = π·a·b del fascio di 20a.
- **Arti**: catena di segmenti; 4 attacchi attorno al mezzo di ogni segmento (su, giù, avanti, indietro; avanti–indietro con la larghezza della pinna) e 4 muscoli per giunto: elevazione e remata. Sezione: metà del fascio per capo.
- **Superficie**: facce di fianchi, dorso, ventre e pinne con la pressione di `forzaFaccia`.
- **Masse**: volume esatto × densità per tubo, metà al punto più vicino alle estremità e metà in parti uguali fra i punti (un punto 10⁶ volte più leggero dei vicini legati con l'osso rendeva instabile il passo). Massa totale esatta (verificato a 1e-12).
- **Controllo provvisorio**: un oscillatore per muscolo, att = A·max(0, sin(2πft + φ)); f, φ, A da una seconda rete posizionale nel genoma (8 → 8 → 3, più un gene di frequenza in BANDA_F = 0,5–8 Hz, scelta dichiarata). I geni del moto sono in coda: la forma dei fondatori non cambia (verificato). In 20c i neuroni di Matsuoka (nervi.js) prendono il posto dell'oscillatore.

### Modifiche a `corpi.js` (facoltative, risultati precedenti invariati: `test_vita_corpi` passa)
`c.m` (masse esplicite), `c.vol` (volumi per la spinta), `legame.A` (sezione esplicita), `contattoInterno: false` (punti d'attacco di un corpo continuo, sovrapposti per costruzione), `B.ogniIdro` (passi fra due calcoli dello schermo idrodinamico, 200 di norma) e lo schermo riscritto senza allocazioni (stessi conti, ~50 volte più veloce).

### Errore trovato con il controllo nullo (corretto)
La prima corsa dava al fondatore 2 52,9 mm/s, ma il corpo saliva di ~1 m/s pur essendo più denso dell'acqua. Con i muscoli
spenti saliva allo stesso modo: la spinta di Archimede di `corpi.js` usa 4πs³/3 per punto, e qui le sfere dei punti si
sovrappongono per costruzione (volume sommato ≫ volume del corpo). Ora `c.vol` dà a ogni punto un volume ∝ massa, con totale
= volume esatto dell'anatomia; il corpo affonda come deve. **Ogni velocità di 20b va confrontata con lo stesso corpo a muscoli
spenti** (`vivi(..., { muscoli: false })`), che misura l'assestamento.

### Risultati: 12 fondatori, 2 s in acqua, dt = 5·10⁻⁵ s, ritmo muscolare casuale (non selezionato)
Velocità orizzontale del baricentro dopo 0,5 s; «spenti» = stesso corpo senza attivazione.

| fondatore | velocità (mm/s) | muscoli spenti (mm/s) | note |
|---|---|---|---|
| 1 | 2,27 | 0,08 | |
| 2 | 4,53 | 0,22 | |
| 5 | 7,37 | 0,22 | |
| 7 | 4,36 | 0,17 | |
| 8 | 1,30 | 0,03 | |
| 6 | 27,0 | 12,7 | 3,2 kg: assestamento grande, non leggibile |
| 3, 4, 9 | — | — | diverge (NaN) con i muscoli |
| 10 | 2,78 | diverge | |
| 11, 12 | — | — | corsa interrotta |

- Nei 5 corpi stabili i muscoli danno 10–40 volte la velocità dell'assestamento: è moto vero, ma lento (0,02–0,05 lunghezze del corpo al secondo), come ci si aspetta da un ritmo casuale.
- 4 corpi su 11 divergono ancora: il passo va reso stabile (sotto-passi per i muscoli o vincoli d'osso come corpi rigidi) prima di 20c.

### Problemi aperti (dichiarati)
- **Passo**: a dt = 2·10⁻⁴ s alcuni corpi divergono quando i muscoli tirano; a 5·10⁻⁵ s restano stabili. Costo: 30 s – qualche minuto per 2 s di vita.
- **Indicatore di potenza** `potenzaSpecificaMax`: in questi corpi segna 10³–10⁶ W/kg anche quando sono stabili, perché conta come lavoro muscolare anche l'accorciamento imposto dai vincoli d'osso. Non va letto come risultato finché non si separa il lavoro del muscolo da quello dei vincoli.
- Facce sui punti d'attacco, dentro la pelle: area sottostimata.
- Lo schermo idrodinamico si ricalcola ogni 0,5 s (la forma cambia poco in quel tempo).

## 20c: stabilità ed evoluzione (9 dicembre)

### Causa delle divergenze (diagnosi per esclusione, `DIAG`)
1. **Schermo idrodinamico** (causa principale, fondatori 3, 4, 9, 10): con punti sovrapposti di raggi molto diversi `schermo()` dava λ da −161 a +205; una resistenza negativa spinge invece di frenare.
   - (a) Per dd < 2ā ora si usa la forma di sovrapposizione di Rotne–Prager–Yamakawa, (1 − 9r/32ā)·I + (3r/32ā)·r̂r̂ su 6πμā. Prima restava la forma lontana con r fermato a 2ā. I corpi di P11 (sfere in contatto, dd ≥ 2ā) non cambiano: `test_vita_corpi` passa.
   - (b) Anche così una sfera sepolta in una più grande porta forza negativa. Per i corpi anatomici (`B.schermoMedio`) si usa quindi un solo λ, la media pesata sui raggi: la resistenza totale resta quella di Rotne–Prager, si perde la sua ripartizione fra i punti (dichiarato).
2. **Passo troppo lungo per i muscoli più veloci** (fondatore 8): diverge solo con i muscoli attivi, anche spegnendo acqua, attrito e viscosità. Triplicare le iterazioni non serve, un passo 3 volte più corto sì.
   - Non si accorcia il passo per tutti (costo ×3). Come in `prestazione()`, un corpo che diverge è **non vitale**: arresto anticipato a 10 m/s.
   - È una selezione contro i corpi che il risolutore non regge (dichiarata); se ne conta la frazione per generazione (`vitali` contro `popolazione`).

### Evoluzione (`src/vita/evoluzione_anatomia.js`, worker `prestazione_anatomia.worker.js`)
- Stesso schema a due scale di `evoluzione.js`: finestra fisica, poi bilancio di carbonio in forma chiusa (incontri n·2R·v, cadute π R², mantenimento, lavoro/478 kJ, costo del corpo figlio).
- Carbonio dalla massa esatta dell'anatomia: la taglia la decide il bilancio.
- Controllo senza selezione: `o.selezione = false`.
- Nessuna predazione: questi corpi non hanno bocche (limite dichiarato).
- **Tetto di calcolo** `popMax`: oltre, campione uniforme dalla serie, che non guarda il corpo.
- **Prima corsa, fallita in modo istruttivo**: con il mondo dei test di `evolvi` (flussoArea 10⁻⁶ C-mol m⁻² s⁻¹, area 1 m²) tutti i 15 fondatori vitali hanno bilancio negativo e la popolazione si estingue alla generazione 0.
  - Per individuo: cibo 5·10⁻⁸, mantenimento 2,8·10⁻⁶, moto 7,9·10⁻⁶ C-mol/s.
  - Il moto è dominato dal costo isometrico (195 W per kg di muscolo attivo), perché il ritmo casuale tiene i muscoli spesso contratti: è fisiologia, non l'artefatto della potenza.
  - 1 m² era tarato sui corpi da mg di P11.
- **Habitat alla capacità portante** (`areaHabitat: 'equilibrio'`): alla generazione 0 l'area si fissa perché l'apporto eguagli il consumo dei fondatori, A = Σ(mant + P/478 kJ)/flussoArea. Qui viene 160 m², con 9 fondatori su 15 in positivo. Poi l'area resta fissa.
- **Seconda corsa**: 12 generazioni, 16 fondatori, finestra 0,5 s, `popMax` 24, T 1 giorno; due bracci, selezione e deriva, stessi fondatori.

### 20c — prima corsa: la selezione sfrutta l'ingombro (rosso dichiarato, corretto)

Corsa con selezione, 12 generazioni, habitat 160 m² (stessi fondatori della deriva). La massa media crolla da 126 g a 0,33 g, la velocità non sale (13,5 → 10,9 mm/s), i muscoli salgono dal 43% al 69%. Il migliore dell'ultima generazione: tronco di 22 mm, 70 mg, due fruste lunghe e sottilissime.
**Causa:** la cattura usava il disco πR² con R = punto più lontano dal baricentro. Le fruste allargano R quasi senza massa: l'area di cattura era 3213 mm² contro un'impronta vera di 58,5 mm² (55 volte). È un errore del modello, non un risultato.
**Correzione:** `impronta(an)` rasterizza la proiezione orizzontale vera dei tubi (prova esatta sulla capsula: errore 0,6%, soglia 2%). Il raggio di cattura e di incontro è quello del disco con la stessa impronta. `o.impronta === false` ripristina il vecchio calcolo solo per riprodurre la corsa vecchia.
Nuova corsa: braccio `selezione_impronta`, poi la deriva con la stessa regola.

### 20c — legamenti articolari (rosso dichiarato, corretto)

L'utente: «sembrano stecchi vorticanti». Misura: le articolazioni degli arti erano sfere libere (la molla passiva del muscolo, `Emolle` 10 kPa, non trattiene niente); scarto massimo dell'angolo articolare dal riposo, migliori delle generazioni 6 e 11: fino a 134°.
**Correzione:** legamenti di collagene solo in trazione (`legamento: true` in `corpi.js`, E = 1,2 GPa, Bennett e altri 1986), tesi a ±75° (gomito umano 0–150°, AAOS 1965; limite largo, dichiarato). Per ognuna di 8 direzioni di piega e per la torsione nei due versi, la coppia di punti che a 75° si allunga di più. Una lunghezza sola per tutte le direzioni lasciava piegare fino a 101°.
**Esito:** scarto massimo 32–78° (78 = 4% oltre, lo spazio fra direzioni è di 45°); gli animali avanzano ancora, 5,0–5,2 mm/s contro 0,2–1,7 a muscoli spenti. Il tronco non ha ancora dischi intervertebrali: aperto.
