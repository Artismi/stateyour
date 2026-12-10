# 21. Giunti, torri e Dolomia Principale

Domanda dell'utente: il nostro Sella è piatto sopra; il vero ha molte cime disposte in modo naturale.

## Diagnosi [misurato]
- Quote 90/99/99,9 % e massimo:
  - vero: 2552/2917/3074, massimo 3209, cioè una coda continua di cime;
  - simulato (K 2,5e-7): 2644/3289/3292, massimo 3299. Il 99 % coincide col massimo: un tavolo.
- Cause:
  1. in cima alla pila c'erano 300 m di marne (Raibl) senza la Dolomia Principale sopra;
  2. nella roccia a blocchi nessun processo distingue un punto da un altro: niente giunti;
  3. nessun processo abbassa il tetto (ghiacciai, carsismo).

## Codice
- **campoGiunti** (paesaggio.js): due famiglie ortogonali di fratture verticali.
  - Passo medio (300–400 m) ± 10 % da un campo liscio. Linee ondulate ±15 % del passo. Persistenza 60 % dei tratti.
  - Nei corridoi: K e arretramento delle pareti × (1 + fattore); Sc / (1 + fattore/2).
  - Vale solo nella roccia a blocchi (le rocce tenere sono già fratturate ovunque).
  - Valori [a memoria, DEBOLI]. Opzione `giunti`; in canyon.mjs GIUNTI = passo, GIUNTI_F = fattore.
- **pareti.crolli**: nuovo `eMolt`, il moltiplicatore per cella dell'arretramento.
- **Pila delle Dolomiti** (canyon.mjs, DP = spessore):
  - Dolomia Cassiana 1000 − DP, poi la cengia di Raibl (RAIBL, 80 m), poi la Dolomia Principale DP [a memoria, DEBOLI];
  - Raibl e Principale solo sopra la piattaforma (fuori, erose prima del sollevamento: DEBOLE).
  - Prima prova: Principale regionale ovunque → area oltre 45° al 25 % contro l'8 % del vero. Scartata.
- **strumenti/cime.py**: conta le cime. Massimo nel disco di 300 m e almeno 150 m sopra il minimo nel disco di 600 m, a 100 m.
- **resa_dem.mjs**:
  - CAMERA=auto: punto più basso del cerchio attorno al 2 % più alto.
  - COLONNE=f: la cella alta di un salto oltre 60° resa come colonna. Prova solo di resa, vedi sotto.

## Risultati (256² × 100 m, 4 Ma, U 5e-4, K 2,5e-7, D∞, scVar 0,15, BASE 1300)

| | vero | senza giunti | giunti 300, f 6, DP 400 |
|---|---|---|---|
| quote 5/50/95 % (m) | 1534/2026/2747 | 1444/1986/3007 | 1450/1969/3016 |
| quote 90/99 % (m) | 2552/2917 | 2644/3289 | 2676/3274 |
| ipsometria | 0,40 | 0,38 | 0,38 |
| area > 45° (%) | 8,2 | 1,6 | 2,8 |
| area > 60° (%) | 1,4 | 1,0 | 1,3 |
| β | 4,62 | 4,38 | 3,51 |
| cime / 100 km² sopra la mediana | 54,5 | 60,4 | 63,5 |

- **Immagine** (strumenti/misure/vero_contro_torri.png):
  - il plateau ora è spezzato in decine di torri e creste lungo i giunti;
  - interpolate in modo bilineare a 100 m, le torri larghe una cella diventano coni;
  - rese come colonne, diventano tende con frange: la marcia del raggio sulle pareti verticali sbaglia.
- **Pareti oltre 45°**: salgono da 1,6 a 2,8 %, ancora lontane dall'8,2 %.
- **β scende** (3,5 contro 4,6): troppa energia alle scale corte, cioè le torri sono troppo fitte e uguali. Passo e fattore sono DEBOLI e non ancora tarati.

## Limiti aperti
- **Dipendenza dalla griglia** [misurato]: su una cupola di prova, a 50 m l'erosione in 20 passi è metà di quella a 100 m (7,6 contro 3,8 m in D8; 9,2 contro 4,0 in D∞). Il canale è largo una cella, quindi ogni fiume toglie metà volume. A 50 m la scena intera resta alta (mediana 3023 m contro 1986). K tarato a 100 m vale solo a 100 m.
  - Serve una larghezza del canale fisica (Leopold: w ∝ Q^0,5), indipendente dalla cella.
  - Le torri vere (100–500 m) chiedono celle da 25–50 m.
- **Il tetto resta la superficie del sollevamento**: fase glaciale (GLAC=1e5, ELA 0,65 × massimo) in corso.
