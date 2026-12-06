# 8 — Pluricellulari ed ecosistemi: taglia limite dall'ossigeno e piramide trofica

*Prototipo 8 della chat «vita» (ramo `claude/vita`), 6 dicembre 2026.*

- **Codice:** `src/vita/ecosistemi.js`.
- **Prova:** `test/test_vita_ecosistemi.mjs`.

## Fonti

| Fonte | Che cosa dà | Marca |
|---|---|---|
| Soluzione esatta della diffusione con consumo uniforme in una sfera (Crank, *The Mathematics of Diffusion*; il «raggio massimo √(6DC/M)» del rapporto) | C(r) = C_s − M(R² − r²)/(6D); il centro arriva a 0 per R² = 6·D·C_s/M | matematica |
| Sander 2015, Atmos. Chem. Phys. 15, 4399 (compilazione delle costanti di Henry) | O₂: H = 1,2·10⁻⁵ mol m⁻³ Pa⁻¹ a 298 K, d ln H/d(1/T) = 1500 K | [R] |
| Claire et al. 2006, eq. 11 (letto per 7a) | 1,8·10⁸ Tmol per bar: dall'inventario di 7a alla pressione parziale | [V] |
| Catling e Claire 2005, § 2.4 (letto per 7a) | O₂ del Fanerozoico 0,2 ± 0,1 bar, con animali sempre presenti | [V] |
| Pauly e Christensen 1995, Nature 374, 255 ([riassunto FishBase](https://fishbase.se/Ecopath/PPRnatur.htm)) | efficienza di trasferimento media fra livelli trofici del 10%, stimata da 48 modelli; la deviazione non è nel riassunto | [Va] |
| P5 (`organismi.js`), 6a–6b (`tappeti.js`, `profili.js`) | mantenimento m(T); produzione lorda del luogo | già verificati |

## Equazioni

**Taglia limite senza circolazione.**

- r_max = √(6·D·C_s/M).
- C_s = H(T)·pO₂, con pO₂ = O₂(t)/(1,8·10⁸ Tmol/bar) da 7a.
- M = m(T)·ρ_C/(478·3600): il **consumo minimo**, cioè il mantenimento di P5. Quindi r_max è un **limite superiore** (dichiarato): gli animali consumano più del mantenimento.
- ρ_C, carbonio per volume di tessuto: banda dichiarata del 5–18% della massa umida a 1000 kg/m³, cioè 4200–15 000 C-mol/m³.

**Piramide trofica.**

- Produzione del livello n: P_n = NPP·TE^{n−1}.
- Lunghezza della catena: il livello n esiste se, sull'area A del luogo, P_n·A basta a mantenere almeno un individuo della taglia limite. Il fabbisogno è q = m(T)·X_ind/(478·3600) C-mol/s, con X_ind = ρ_C·(4/3)π·r_max³.
- Forma chiusa: n_max = 1 + ⌊ln(q/(NPP·A))/ln TE⌋, e n_max ≥ 1 se c'è produzione.

**NPP.** È un ingresso, dato dal luogo. Il limite superiore è la produzione lorda del tappeto (6b) meno la respirazione: una banda, non un numero (dichiarato).

## Determinismo

Formule chiuse, nessun numero casuale.

## Validazione (tolleranze fissate prima)

| # | Prova | Tolleranza |
|---|---|---|
| 1 | la sfera: differenze finite radiali (2000 nodi) con R = r_max danno C(0) = 0 | |C(0)| ≤ 10⁻³·C_s |
| 2 | scala: r_max ∝ √pO₂ (rapporto per pO₂ moltiplicata per 10⁵) | 10⁻¹² |
| 3 | conversione: O₂ moderno 3,7·10⁷ Tmol → pO₂ dentro 0,2 ± 0,1 bar (Catling e Claire 2005) | intervallo |
| 4 | n_max in forma chiusa contro il conteggio diretto dei livelli, su 50 valori di A da 1 m² a 10¹⁴ m² | uguaglianza |
| 5 | n_max non decresce con A, con NPP e con pO₂ | proprietà (vedi sotto: l'attesa su pO₂ era sbagliata) |

**Nessuna validazione indipendente** del valore assoluto di r_max: manca una misura letta di taglia di organismi senza circolazione contro pO₂ (dichiarato).

## Risultati

Le prove girano col motore dell'app (`node strumenti/nodo.cjs test/test_vita_ecosistemi.mjs`, meno di 1 s): tutte e cinque passano.

| # | Esito |
|---|---|
| 1 | C(0)/C_s = −1,2·10⁻¹⁵ |
| 2 | esatto |
| 3 | 0,206 bar |
| 4 | uguali su tutti i 50 valori |
| 5 | ok, con la correzione sotto |

**Taglia limite.** Con l'O₂ moderno, a 25 °C e ρ_C = 8000, r_max = 0,38 mm.

- È un limite superiore, perché il consumo usato è il solo mantenimento.
- Scala come √pO₂: con l'O₂ dell'Archeano (~4·10⁻⁹ bar, 7a-bis) il raggio scende di un fattore ~7000, a circa 0,05 µm, cioè sotto la taglia di una cellula. Gli organismi aerobi pluricellulari senza circolazione richiedono l'aria ossigenata: l'ordine «prima l'ossigeno, poi gli animali» emerge dalle leggi.

**Un'attesa sbagliata, corretta prima della misura.** Il dossier diceva «n_max non decresce con pO₂». È sbagliato: con meno O₂ gli individui sono più piccoli, il fabbisogno è minore e la catena può essere più lunga. Con O₂ ×10⁻³ si passa da 12 a 16 livelli. La prova controlla la proprietà giusta: non si accorcia.

**Discrepanza dichiarata: catene troppo lunghe.** Con NPP = 10⁻⁶ C-mol m⁻² s⁻¹ su 1 km² escono 12 livelli. Nella stessa fonte (Pauly e Christensen 1995) le catene marine arrivano al livello trofico 4,2 (i tonni). Due limiti superiori si sommano:

- individui minuscoli, alla taglia limite senza circolazione;
- un fabbisogno di solo mantenimento.

Mancano la crescita, la riproduzione, la circolazione (che permette individui più grandi) e i metabolismi reali degli animali (Brown et al. 2004, da leggere). n_max va letto come **limite superiore**, non come previsione.

## Alternative e passi successivi

- **Metabolismo degli animali:** la teoria metabolica (Brown et al. 2004, B = B₀·M^{3/4}·e^{−E/kT}) al posto del mantenimento batterico.
- **Circolazione e respirazione attiva** oltre il limite di diffusione: la taglia diventa un ramo, la «pluricellularità complessa», con peso ignoto.
- **La banda di TE**, dal testo intero di Pauly e Christensen.
- **Specie** da `albero_vita.js`: il numero di specie per livello.

## Aggancio

- **Funzioni:** `raggioMassimo({ pO2, T })` e `piramide({ NPP, A, T, r })`.
- **Ingressi:** pO₂ da 7a all'istante t; NPP dal luogo (6b); A dall'area del pixel o della regione.
- **Regola 2:** la piramide è per area, quindi un padre somma le aree dei figli.
