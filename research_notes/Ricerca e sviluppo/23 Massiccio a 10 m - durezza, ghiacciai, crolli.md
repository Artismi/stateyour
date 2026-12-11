# 23. Il massiccio a 10 m: durezza, ghiacciai e crolli per snellezza

Questo dossier segue il 22. Lì il confronto col LiDAR del Sassolungo indicava cosa mancava; qui c'è cosa è stato fatto in src/dinamica e cosa ne è uscito.

## 1. Erosione indipendente dalla griglia [misurato]
- **Cosa cambia:** l'alveo ha larghezza w = kw·√A. La cella lavora per la frazione min(1, w/dx); `incisioneDinf(..., kw)` vale sia in D∞ sia in D8, con Ac = 0.
- **Prima:** 25 passi con Ac = 5e4 davano 46, 17 e 2 m di scavo a 100, 50 e 25 m di cella.
- **Ora:** con kw = 0,005 [a memoria, DEBOLE] danno 1,1 m in tutti e tre i casi.

## 2. Roccia tenera: frane fino a Sc [a memoria per Sc = 0,36, DEBOLE]
- **Il problema:** a 10 m l'arretramento di 0,1 mm/a era più lento del sollevamento, e le argilliti facevano pareti.
- **`franeTenere()`:** porta la roccia non a blocchi sotto la pendenza Sc con una proiezione ordinata per quota, al massimo 3 passate. Toglie anche il detrito sopra la cella. La massa non si conserva (dichiarato).
- **Versanti:** dopo il CG un clamp di principio del massimo sui valori vecchi. Toglie i pozzi fino a −1274 m dati dall'eccesso di Newton.

## 3. Durezza degli strati e giunti irregolari
- **Strati:** la durezza D è lognormale per strato, con spessore 10 m e σ dalla variabile DUREZZA, più lenti laterali con σ 0,3 [a memoria, DEBOLE]. È legata alla roccia, quindi sale con SOLLEVATO.
  - K ÷ D, arretramento ÷ D, Sc × D^0,25.
- **Giunti:** due famiglie con ±15° di dispersione e lunghezze a legge di potenza. Nei corridoi K e l'arretramento crescono di (1 + f), Sc cala di (1 + f/2). Valgono solo per la roccia a blocchi.

## 4. Ghiacciai
- **Funzionamento:** `glaciazione.js` gira su una griglia grossa (GLAC_F = 8, cioè 80 m), una fase ogni 100 ka negli ultimi CICLI_GLAC anni.
  - Ogni fase dura 20 ka, con ELA a metà fra il minimo e il massimo.
  - La variazione del letto e il detrito si riportano sulla griglia fine con interpolazione bilineare.
- **Blocco risolto [misurato]:** l'avvezione del detrito andava in stallo con nsub nell'ordine dei milioni, perché il ghiaccio spesso su celle grosse e ripide arrivava a ~1e5 m/a e scavava 488 m in 20 ka.
  - Ora la pendenza è tagliata a 1, la velocità a 200 m/a [a memoria, DEBOLE], con al massimo 50 passi.
  - Una fase dura 5–26 s, con scavo ≤ 63 m.

## 5. Crolli per snellezza (`crolli`, opzione snellezza = λ)
La richiesta: da lontano liscio, da vicino spigoloso; poche punte, niente pile di sabbia. Un pilastro alto H cade se è più sottile di quanto regge (larghezza < H/λ).

**Le due prove:**
1. **Larghezza minima 20 m.** La cella deve stare in un blocco B×B (B = 20 m/dx, almeno 2) tutto alto almeno h − 3H/4.
2. **Disco d'appoggio.** In un disco di raggio H/λ almeno il 30 % delle celle deve essere alto almeno h − H/2.

Dopo i crolli: fino a 6 ripassi a cascata con arretramento nullo, poi di nuovo le frane del terreno tenero.

**Taratura [misurato].** Celle di parete abbattute sullo stato d10gl3 (3200 provate):

| Prova | Celle abbattute |
|---|---|
| 3×3, h − H/2 | 1605 (metà delle pareti vere; bordi d'altopiano frastagliati dai giunti) |
| 3×3, h − 3H/4 | 1118 |
| 2×2, h − H/2 | 1039 |
| **2×2, h − 3H/4 (scelto)** | **701** |

- **Esito:** gli aghi di una cella alti fino a 396 m in mezzo al ghiaione, il falso puntinato del render, ora cadono. Le pareti d'altopiano restano.

## 6. Morfometria contro il LiDAR @10 m (pendenze in % d'area)

| | 0–10 | 10–20 | 20–30 | 30–40 | 40–50 | 50–60 | 60–70 | 70–80 | 80–90 | >60 | >70 | dzP | q5 | q50 | q95 | q99 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| LiDAR | 15,2 | 28,9 | 23,2 | 16,1 | 4,7 | 4,0 | 4,5 | 3,0 | 0,4 | 7,8 | 3,3 | 0,37 | 1708 | 2054 | 2804 | 3006 |
| d10gl3 (vecchio appoggio) | 2,7 | 37,2 | 46,1 | 10,8 | 1,1 | 0,3 | 0,4 | 0,6 | 0,7 | 1,6 | 1,2 | 0,20 | 1345 | 1481 | 1743 | 2013 |
| d10gl5 (≥ 3 vicini) | | | | | | | | | | 1,0 | | 0,07 | | | | 1869 |
| d10gv (2×2, U 1e-3) | 1,8 | 38,6 | 50,5 | 5,5 | 1,0 | 0,5 | 0,7 | 0,8 | 0,5 | 2,1 | 1,3 | 0,20 | 1346 | 1486 | 1731 | 2002 |

dzP è la quota del dislivello percorsa su pareti oltre 60°.

## 7. Cosa resta e fallimenti dichiarati
- **Rilievo troppo basso.** Il simulato ha ~400 m fra q5 e q95, il vero ~1100. Con U 3e-3 (run d10gw) la cima sale oltre 3100 m già a 0,6 Ma.
- **Pochi pendii dolci.** Le pendenze sotto 10° sono quasi assenti: mancano soliflusso e fondi glaciali larghi (dossier 22 §2).
- **test_pareti:**
  - K2p e K2p′ FALLISCONO (dichiarato, invariati).
  - K5 FALLISCE (dichiarato): il muro di 30 × 200 m viola λ = 2, quindi la prova è mal posta.
  - K5′ PASSA.
- **test_paesaggio P2** FALLISCE (dichiarato).
