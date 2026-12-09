# 19 — Strato nervoso: geni → neuroni → calcio → forza

Codice: `src/vita/nervi.js`. Test: `test/test_vita_nervi.mjs` (10 prove). Collegato a `evoluzione.js` (`passo`).
Origine: il progetto «da Creatures in su» (layer con tempi propri, Matsuoka, costanti in log) e il difetto
strutturale del dossier 12. Prima la GRN comandava il muscolo ogni 10 passi (≈25 Hz) senza costante di tempo:
l'attivazione poteva saltare da 0 a 1 in un passo.

## Strati e tempi
| strato | tempo | legge | fonte |
|---|---|---|---|
| geni (GRN) | Dt = 10·dt | tanh dei pesi del genoma | evoluzione.js |
| neurone | τ_r 10–100 ms, τ_a 0,1–1 s | Matsuoka 1985 con uscita saturata y ∈ [0,1] | Koch 1999; Benda e Herz 2003 [R, bande] |
| calcio | τ_att 11 ms, τ_dis 11 ms (fibra veloce) | dc/dt = (e − c)/τ, τ asimmetrico | Konno, Lichtwark e Dick 2026, tab. 1 [C4] |
| forza | — | Hill del calcio, n 2,89, [Ca]₅₀ 0,45, normalizzata a(1) = 1 | idem |

La fibra lenta (soleo: 38/51 ms, n 1,99, [Ca]₅₀ 0,25) è in tabella ma non ancora usata. La riga veloce va con
`LEGGI.vMaxMuscolo` 8,9 (EDL). Lemaire 2025 [C13] misura sul soleo τ 22–90 ms e 53–83 ms, dentro la riga lenta.

I geni non comandano il muscolo: fissano le proprietà dei neuroni.
- g3: spinta tonica
- g7: τ_a (pleiotropico con la punta della bocca)
- g8: τ_r
- g9: β
- g10: w lungo i legami
- g11: guadagno propriocettivo sulla deformazione, in unità di `contrazione`

Codifica: τ e β log-uniformi nella banda, w e k lineari in ±10, cioè un decennio attorno alla scala naturale 1.
Banda dichiarata, peso ignoto. Serve finita perché la GRN satura a ±1: una mappa illimitata dava NaN.

## Integrazione
- Calcio: soluzione esatta dell'esponenziale, valida per qualunque h (provato: 1 passo contro 1024, scarto < 10⁻¹²).
- Neuroni: esponenziale esatto a ingressi fissi, vicini alla Jacobi. Sottopasso binario h = dt/2^k ≤ τ_min/10.
  Lo schema a 2^k sottopassi ricorda il subcycling di phasis (dossier 18), ma qui il ritmo è deciso dalla costante più rapida.
- Deterministico: nessun numero casuale.

## Risultati del controllo (Matsuoka a due neuroni, τ_r 25 ms, τ_a 250 ms, β 2,5)
La teoria (Matsuoka 1985) prevede ritmo per 1 + τ_r/τ_a < a < 1 + β. Il modello rispetta entrambe le soglie a ±10 % e ±5 %.
Periodo misurato contro la frequenza naturale lineare di Matsuoka 2011, ω = (1/τ_a)·√((τ_r+τ_a)β/(τ_r a) − 1):

| a | periodo misurato (s) | lineare (s) |
|---|---|---|
| 1,21 | 0,343 | 0,337 |
| 2,0 | 0,497 | 0,440 |
| 3,33 | 1,484 | 0,583 |

Vicino alla prima soglia (biforcazione di Hopf) la formula è esatta al 2 %. Vicino alla seconda il periodo diverge,
come atteso da un ciclo che passa vicino a un punto fisso. La formula lineare non vale lì, quindi non è usata come test.

## Prove cambiate
- `test_vita_evoluzione` «corpi passivi casuali». Un corpo passivo ora deve spegnere anche accoppiamento e propriocezione
  (righe 10–11 del genoma a zero), oltre alla spinta tonica. Con i nervi un muscolo può essere acceso dalla rete.
  Il significato della prova («nessun muscolo, nessuna energia creata») resta lo stesso, la soglia non cambia (10⁻¹²).

## Aperto
- Fibra lenta o veloce come gene: frazione φ, con vMax, τ, n, [Ca]₅₀ e costo isometrico interpolati.
  Il costo dell'attivazione (pompe ioniche, 25–45 % dell'ATP isometrico) è già dentro `costoIsometrico`.
- Costo energetico dei neuroni: non contato (trascurabile per pochi neuroni; da aggiungere con il cervello).
- Appendici flessibili (bacchette e piastre): senza, il ritmo non si traduce in remata asimmetrica.

## Misura: nuotatori evoluti con i nervi (20 generazioni, acqua, `cosmo 1/seguito 3/acqua`)
58 individui con velocità > 0 nell'ultima generazione. Rapporto con la crociera dei copepodi (Kiørboe 2010, v = 10^0,38·L^0,93 mm/s):
migliori 1,64 (L 6,2 mm, 21 mm/s, 182 W/kg) e 1,44 (L 4,5 mm, 14 mm/s, 11 W/kg); poi 0,70, 0,70, 0,62, 0,61, 0,49, 0,39.
Prima dei nervi, con lo schermo RPY, il rapporto stava fra 0,08 e 0,14.
Riferimenti di controllo: Svetlichny 2020 U = 13,4·L^1,4 cm/s dà 44 mm/s a 4,5 mm; lo scatto U_max = 194,9·L^0,66 cm/s dà
1,15 m/s. I nuotatori stanno quindi fra la crociera e il nuoto attivo dei copepodi, molto sotto lo scatto.
Potenze specifiche tutte ≤ 182 W/kg, sotto il tetto del muscolo (~250 W/kg, Weis-Fogh e Alexander 1977).
Causa del salto: il comando ha ora inerzia vera e un ritmo che può emergere dalla rete. La GRN a passi produceva scatti
che il fluido assorbiva quasi simmetricamente.
Da verificare: frequenza di battito e numero di Reynolds dei migliori, rispetto a F = 16,0·L^−0,53 Hz (Svetlichny 2020).
