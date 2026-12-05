# Consegna 0: rebase sul ramo principale e prova «stessi bit» col V8 di Electron

**Data:** 5 dicembre 2026.
**Ramo:** `claude/dinamica-reversibile`, ribasato su `claude/nice-galileo-diiwk4` a `98e76c8`.

## 1. Il rebase

Il ramo principale, da `fb89165`, aveva aggiunto solo documenti e un diff sospeso. Il rebase non ha avuto conflitti.

Per rispettare i confini (la resa è del ramo principale), ho spostato il codice della dinamica in `src/dinamica/`. Nei file del bagno restano solo agganci:

| File del ramo principale | Righe cambiate | Aggancio |
|---|---|---|
| `bagno_pieno.worker.js` | +7 −34 | `creaMotoBagno()` (`dinamica/moto_bagno.js`) per i messaggi luogo, moto e passo; via il vecchio `muovi` |
| `bagno_pieno.js` | +6 | `conAcqua` e `sitiAcqua` (`dinamica/siti_acqua.js`) in `cellaIniziale` |
| `vista_pieno.js` | +18 −10 | `creaOrologio()` (`dinamica/orologio_bagno.js`) e i fili del moto divisi |

**Il diff sospeso della resa** (`lavori_in_sospeso/resa_molecole/modifiche.diff`) tocca le stesse funzioni in tre punti:
- `bagno_pieno.worker.js`, intorno alla riga 25;
- `vista_pieno.js`, alle righe del filo del moto, cioè `filoMoto` e `passo`;
- `bagno_pieno.js`, in `cella()`.

Va riapplicato a mano sopra questa versione, come già consiglia `PASSAGGIO.md`.

## 2. Il problema: bit diversi fra i motori

**La misura.** L'impronta SHA-1 dello stato della dinamica (X e V interi dopo passi noti) è diversa fra il V8 di Electron 45.6.1 (15.6.75) e quello di node 22.23.5 (12.4.254). La differenza c'è in tutte le parti:
- la scatola periodica;
- lo spazio aperto;
- il volo dei gas;
- il moto in forma chiusa.

**La causa.** ECMA-262 (§21.3.2) lascia «implementation-approximated» `Math.exp`, `log`, `sin`, `cos`, `cbrt`, `pow` e quindi `**`. Solo `+ − × ÷ √` e gli arrotondamenti sono vincolati da IEEE 754. [a memoria]

Basta un ulp diverso in una forza perché il passo intero `round(F·…)` cambi, e la traiettoria si separa in modo caotico.

## 3. La soluzione: `src/dinamica/mate.js`

**Le funzioni.** `esp`, `ln`, `sen`, `cosen`, `pot`, `rad3`, scritte con sole operazioni IEEE esatte e letture o scritture esatte dei bit.

**Gli algoritmi.** Sono quelli di fdlibm 5.3 (Sun Microsystems 1993) [a memoria; il codice sorgente non è stato riletto in questa sessione]:

| Funzione | Riduzione | Approssimazione | Errore dichiarato |
|---|---|---|---|
| e^x (`e_exp.c`) | x = k·ln2 + r, \|r\| ≤ ln2/2, ln2 in due parti (Cody e Waite 1980) | e^r = 1 + 2r/(R(r) − r), R di Remez di grado 5 in r² | < 1 ulp |
| ln x (`e_log.c`) | x = 2^k(1+f), √2/2 < 1+f < √2 | s = f/(2+f), ln(1+f) = 2s + s·R(s²), R di grado 7 in s² | < 1 ulp |
| sin, cos (`k_sin.c`, `k_cos.c`, `e_rem_pio2.c`) | x = nπ/2 + y, π/2 in tre parti (33+33+53 bit) | polinomi di grado 13 (sin) e 14 (cos) su [−π/4, π/4] | < 1 ulp per \|x\| < 2²⁰·π/2 |

**Limite dichiarato.** La riduzione di Payne e Hanek non è scritta. Per |x| > 1,6·10⁶ il risultato resta deterministico ma perde precisione. Nella dinamica gli argomenti sono ω·τ e restano sotto questa soglia per ore di bagno.

**Determinismo.** Ogni operazione è IEEE 754 binary64 con arrotondamento al più vicino:
- l'arrotondamento all'intero usa il trucco (v + 1,5·2⁵²) − 1,5·2⁵², che è esatto;
- la scalatura per 2^k si fa costruendo i bit, che è esatto;
- in JavaScript non c'è contrazione in FMA (la norma la vieta);
- in C o WASM la contrazione va vietata con `-ffp-contract=off`, che servirà per la consegna 3.

**Sostituzioni in `src/dinamica/`:**
- `Math.exp`, `log`, `sin`, `cos`, `cbrt` e `**` sono stati sostituiti;
- `(σ/r)**4` ora è (σ/r)²·(σ/r)²;
- `(x − m)**2` nel criterio di rilassamento ora è (x − m)·(x − m).

**Cosa resta fuori.** `Math.hypot` e `Math.sin`/`Math.cos` restano solo nel disegno: la rampa e i quaternioni in `moto_bagno.js`. Non entrano nello stato della dinamica.

## 4. Validazione (soglie scelte prima)

**`test/test_mate.mjs`.** Le funzioni del progetto contro `Math.*` di Electron, con argomenti presi da una serie deterministica. La soglia è ≤ 1 ulp, quella dichiarata da fdlibm.

| Funzione e campo | Peggiore | Identici a Math |
|---|---|---|
| esp su [−745, 709] | 1 ulp | 90,5 % |
| ln su (0, 10³⁰⁰) | 1 ulp | 99,9 % |
| sen su [−10⁶, 10⁶] | 1 ulp | 96,9 % |
| cosen su [−10⁶, 10⁶] | 1 ulp | 96,8 % |
| rad3 su (0, 10³⁰) | 1 ulp | 88,3 % |

**`test/test_stessi_bit.mjs`.** Calcola l'impronta di `test/impronta_dinamica.mjs` col motore corrente e con un secondo motore diverso, e verifica che il secondo motore sia davvero diverso.

| Parte | Esito |
|---|---|
| periodica | stessi bit su Electron 45.6.1 e node 22.23.5 |
| aperta (con rilassamento di 599 passi) | stessi bit |
| volo dei gas | stessi bit |
| gabbia in forma chiusa | stessi bit |

L'impronta non genera il mondo, che usa ancora `Math` ed è del ramo principale: misura solo la dinamica.

**Tutte le prove della dinamica sono verdi con `node strumenti/nodo.cjs`:**
- `test_mate`
- `test_stessi_bit`
- `test_dinamica_reversibile`
- `test_bagno_mw`
- `test_ioni_mw`
- `test_tempo_bagno`
- `test_volo_gas`
- `test_debye_minerali`
- `test_bagno_pieno`

## 5. Alternative scartate

- **Pretendere un solo motore, come fa oggi il resto del progetto.** Il navigatore, gli altri sistemi operativi e le versioni future di Electron cambierebbero i bit.
- **Tabelle precalcolate di exp.** Hanno bisogno di interpolazione, perdono precisione e non tolgono il problema di ln e cos.
- **Aritmetica a virgola fissa per tutte le forze.** È lenta in JavaScript e non serve: con funzioni deterministiche il binary64 basta.

## 6. Lacune

- I coefficienti di fdlibm sono trascritti a memoria. La prova ≤ 1 ulp li conferma indirettamente: un coefficiente sbagliato darebbe errori di molti ulp. Va comunque fatto un confronto col sorgente: `netlib.org/fdlibm`, oppure FreeBSD `lib/msun/src`.
- La generazione del mondo (clima, tettonica) usa ancora `Math`. Se si vuole l'indipendenza dal motore anche lì, `mate.js` si può usare in tutto il progetto, ma è una decisione del coordinamento.
