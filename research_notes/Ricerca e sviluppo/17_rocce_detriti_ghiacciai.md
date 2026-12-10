# 17 — Rocce, detriti e ghiacciai: la valle che il ghiaccio scava e la sua immagine

Ramo R&S, solo `src/dinamica/`. Agganci al pianeta e resa finale: coordinatore. Il dossier continua il 15 (ghiaccio SIA,
§8) e il 16 (paesaggio, dettaglio, resa). Etichette delle fonti: [letto] = letto il testo (articolo o riassunto fedele di
un agente che l'ha letto); [a memoria] = da verificare; [misurato] = misurato qui, con la prova che lo misura.

Che cosa si vede alla fine: un massiccio sollevato e scavato dai fiumi, poi una glaciazione. Il ghiaccio scorre e scava,
le pareti sopra il ghiaccio arretrano e cadono, i detriti diventano ghiaioni ai piedi delle pareti o viaggiano sopra il
ghiacciaio fino al fronte, e lì si posano. Il ghiaione si spezza in massi con la distribuzione delle frane da parete. La
resa dà a ogni superficie un'albedo misurata: neve, ghiaccio pulito o sporco, roccia calcarea, ghiaione.

---

## 1. Lo scenario (strumenti/valle.mjs): ingressi, non leggi

| ingresso | valore | perché |
|---|---|---|
| griglia | 128² celle da 50 m (6,4 km) | una valle intera, abbastanza fine per le pareti |
| sollevamento U | 3 mm/anno, a cresta (seno in y, parabola in x), rampa sul bordo sud | ordine delle catene giovani [a memoria] |
| fiumi | E = K·A^0,5·S, K = 1e-5, Braun e Willett 2013 (dossier 16 §1) | come il ramo principale |
| bordo | livello di base 0 | il massiccio è su una costa |
| durata dei fiumi | 2 Ma, dt = 2·10⁴ anni | quasi stazionario |
| ELA | 0,6 × quota massima | scenario: una glaciazione di valle |
| ghiaccio | −5 °C (A di Cuffey e Paterson), scivolamento di Weertman (iSOSIA, Cw = 2e-9) | dossier 15 §8 |
| durata del ghiaccio | 3000 anni, cicli di 1000 | il ghiacciaio si mette in equilibrio in ~H/ḃ ≈ 10² anni |

Risultato del primo stadio [misurato]: quota massima 3121 m dopo 2 Ma (stazionario dal passo ~90 in poi).

### 1.1 Correzione dichiarata dello scenario: versanti a soglia
La prima corsa usava i versanti di Roering 1999 (K = 0,0032 m²/anno, Sc = 1,25) e non finiva: dopo 12 minuti nessun passo.
Diagnosi [misurato]: con U = 3 mm/anno e K = 1e-5 la pendenza di equilibrio vicino alle creste è S = U/(K√A) ≈ 6 su celle
da 50 m, molto sopra Sc. Vicino a Sc la diffusività di Roering D = K(1+r²)/(1−r²)² diverge e il passo esplicito stabile
va a zero (stampato: dtStab = 0,0). Con U = 1 mm/anno e K = 5e-5 il passo regge, ma il rilievo resta 142 m: niente
ghiacciai. Fisica scelta: quando il sollevamento è rapido i versanti stanno all'angolo di soglia e la massa scende per
frane (Burbank e altri 1996, Nature 379; Montgomery e Brandon 2002, EPSL 201 [a memoria]). Qui si tiene solo quel limite:
versanti con K = 0 e Sc = 1,25 (le frane di versanti.js riportano a Sc ogni faccia più ripida). Un passo implicito per
Roering resta da fare (Perron 2011 [a memoria]).

### 1.2 Seconda versione: la forma era «a pixel» (osservazione dell'utente sulle prime foto)
Le prime immagini avevano forme geometriche, a punta, tutte uguali. Le cause, in ordine:
1. **Ogni cella era un fiume.** La legge di incisione valeva anche sulle creste, quindi le valli scendevano fino alla
   cella. Ora c'è la testata di canale A_c: sotto A_c c'è solo versante (Montgomery e Dietrich 1988, Nature 336;
   1992, Science 255 [a memoria]: 10³–10⁵ m²). Scelta: A_c = 5·10⁴ m².
2. **Versanti a sola soglia (K = 0).** Davano facce piane a 51°. Ora i versanti sono quelli di Roering col passo
   implicito (§1.2.1).
3. **Frane solo sui 4 lati.** Davano piramidi allineate alla griglia. Ora le frane agiscono anche sulle diagonali,
   con distanza √2·dx.
4. **La resa ingrandiva a scalini.** L'interpolazione bilineare e la correzione costante per blocco lasciavano gradini
   larghi una cella grossa (§10.1).

#### 1.2.1 Passo implicito di Roering (versanti.js, prova V2)
- Il flusso di faccia si linearizza alla Newton, F(g) ≈ F'(g₀)·g + [F(g₀) − F'(g₀)·g₀].
- Il passo è di Eulero implicito. La matrice è simmetrica definita positiva e si risolve col gradiente coniugato con
  precondizionatore diagonale, fino a residuo 1e-10.
- È stabile per ogni dt, e lo stato stazionario è quello dell'operatore non lineare.

V2 [misurato], stessa soglia di V1 fissata prima: con dt = 1000 volte il passo esplicito, 22 passi contro 87 570.
Rilievo 31,217989 contro 31,215867 chiuso; errore 6,8e-5 sotto la soglia di 4e-4: PASSA.

Correzioni dichiarate prima della prova definitiva:
- (a) congelare D = F/g (Picard) con dt grandi non convergeva: 1e6 passi senza arrivare allo stato;
- (b) Douglas–Rachford (ADI) esplodeva in 2D (quota 10⁸⁵ m);
- (c) con r tagliato a 1 − 10⁻⁶ i coefficienti arrivavano a ~10¹². Ora la retta di Newton passa per il punto tagliato
  a r = 0,999 (scelta numerica), e oltre agiscono le frane.

### 1.3 Strati (paesaggio.js, opzione strati)
- La roccia è a strati fissi nella roccia: si sollevano con lei. Lo strato di una cella si legge a h − sollevamento
  cumulato, più l'immersione.
- Ogni strato ha un moltiplicatore di K e la sua pendenza critica Sc. Su una faccia vale lo Sc della cella più alta:
  è quella che cede.
- Scenario: calcare 100 m (K × 0,2, Sc = 2,75 ≈ 70°) e marna 60 m (K × 3, Sc = 0,6 ≈ 31°), immersione 2°.
- Fonti dei valori [a memoria]: Selby 1980 per pendii di equilibrio fra 35° e 90° secondo la resistenza
  dell'ammasso; Stock e Montgomery 1999 per un K che varia di tre ordini di grandezza.

### 1.4 Deposito dei fiumi (paesaggio.js, opzione G)
- Legge: ∂h/∂t = U − K·A^m·S + (G/A)·Q_s (Yuan, Braun, Guerit e altri 2019, JGR Earth Surface 124 [a memoria]).
- Schema: Braun–Willett iterato alla Gauss–Seidel, fino a un cambio di 1e-9 m.

Prove, con soglie fissate prima:
- **P2 (2D, G = 1): FALLISCE**, residuo 4,2e-2. Lo schema non arriva allo stazionario: un gruppo di celle oscilla di
  0,8 m a ogni passo [misurato]. È un ciclo del D8 col deposito: il ricevitore si alza e il flusso passa al vicino.
  Resta come misura dichiarata. Il rimedio è l'instradamento a flussi multipli, ancora da fare.
- **P2′ (1D, ricevitore unico): PASSA**, residuo 9,8e-10 sotto 1e-6. Lo schema col deposito è giusto; il difetto è
  dell'instradamento.

### 1.5 Altopiano (strumenti/altopiano.mjs)
- Un vecchio piano sollevato a blocco, 1,5 mm/anno per 1 Ma, su 6,4 km di lato.
- Griglia 256² da 25 m. A 128² da 50 m ogni forma nasceva alla scala della cella.
- Rugosità iniziale rossa: 24 onde piane da 3 km a 200 m, con ampiezza proporzionale alla lunghezza d'onda. Il rumore
  bianco per cella dava punte ripetitive.
- K = 4·10⁻⁵, tarato a vista: con 1e-5 l'erosione regressiva non entrava nell'altopiano.

[misurato]: quota massima 1511 m in 357 s.

Ripartizione delle pendenze: metà del rilievo stava fra 50° e 70°, mentre nei versanti veri la moda è 30–35°
[a memoria]. Mancava il sistema parete–ghiaione (§1.6).

### 1.6 Pareti e ghiaioni nel paesaggio (pareti.js, prova K2)
- Stesse leggi della glaciazione, §5–6. La roccia nuda più ripida del riposo arretra di 1 mm/anno lungo la normale,
  ma non oltre metà del salto verso il vicino in un passo. Il materiale scende fino a un pendio sotto i 32° e lì diventa
  ghiaione.
- Il ghiaione ha il K dello strato più tenero e Sc = tan 32°. Fiumi e versanti tolgono prima il ghiaione, poi la roccia.

K2 [misurato], soglie fissate prima. Gradino di 200 m a 70°, 20 passi da 10⁴ anni, 4,26·10⁶ m³ caduti:

| grandezza | misura | soglia | esito |
|---|---|---|---|
| variazione di volume | 2,6e-14 | 1e-9 | PASSA |
| eccesso sul riposo | 3,8e-4 m | 1e-3 m | PASSA |

---

## 2. Il bilancio di massa del ghiacciaio

ḃ = min(γ·(s − ELA), ḃ_max), s quota della superficie del ghiaccio.
- γ = 0,0075 anno⁻¹, ḃ_max = 2 m/anno: Anderson e Anderson 2016, The Cryosphere 10, eq. 2 [letto].
- Altri valori di γ, per confronto [letto]: Ward e altri 2009, 0,010; Holmlund e Schneider 1997, 0,015 marittimo e
  0,005 continentale. Il bilancio dipende dal clima; qui si usa il valore di Anderson perché la loro geometria (valle
  con pareti e detriti) è la nostra.
- Sotto il detrito la fusione cala: ḃ·h*/(h* + h_d), con h* = 0,066 m. Stessa fonte, eq. 3: è la media di 15 studi
  [letto]. Coerente con la curva di Østrem: più di circa 2 cm di detrito sopprime la fusione [letto]. Si trascura
  l'aumento di fusione sotto pochi millimetri di detrito, come fanno loro.

## 3. Il ghiaccio scorre: SIA su letto ripido (ghiaccio.js)

Base nel dossier 15 §8:
- flusso q = −D∇s, con D = 2A(ρg)ⁿHⁿ⁺²|∇s|ⁿ⁻¹/(n+2) + C_w(ρg)²H³|∇s|;
- Glen n = 3, A(T) di Cuffey e Paterson 2010 [letto];
- scivolamento di Weertman u_b = C_w·τ_b² (iSOSIA, Egholm e altri 2011 [letto]).

### 3.1 Passo semi-implicito (Peaceman–Rachford, prova I5)
D si congela per tutto il passo, che si spezza in due mezzi passi: prima implicito in x ed esplicito in y, poi il
contrario. A ogni riga si risolve un sistema tridiagonale.

I5 [misurato], cupola di Halfar con un passo 50 volte quello esplicito stabile:

| grandezza | misura | soglia | esito |
|---|---|---|---|
| passi | 6 | — | — |
| errore al centro | 6,29e-3 | 4e-2 | PASSA |
| errore sul volume | 1,65e-4 | 8e-2 | PASSA |

### 3.2 Correzione dichiarata del codice: spessore di faccia limitato a monte
Sulla valle il passo esplodeva: H_max andava 2 → 55 → 410 → 1,8·10⁷ m in sei anni, poi NaN [misurato]. Le cause sono due.
1. D ∝ H³…H⁵. Dove il ghiaccio cresce in fretta, congelare D per tutto il passo non regge: su un letto ripido che scivola
   D ≈ 10⁴ m²/anno, cioè r·D ≈ 1,6 per dt = 1 anno.
2. Lo spessore di faccia era la media (H_k + H_k+1)/2. Una cella nuda a monte del ghiaccio riceveva D > 0 ed esportava
   ghiaccio che non aveva. Il taglio a zero creava massa: con rMax = 1 e 0,25 il volume a 5 anni era 0,145 contro
   0,214 km³ [misurato]. È il problema noto della massa sui letti ripidi nella SIA (Jarosch, Schoof e Anslow 2013,
   The Cryosphere 7 [a memoria]).

Rimedi:
- spessore di faccia h = min((H_k + H_k+1)/2, H_monte), dove la cella a monte è quella con la superficie più alta: una
  cella senza ghiaccio non esporta;
- sotto-passi adattivi con dt·D_max/dx² ≤ rMax, ricalcolando D a ogni sotto-passo (`passoGhiaccioAdattivo`).

Dopo i rimedi, a 5 anni: volume 0,02108 contro 0,02099 km³ (0,4 %), 28 contro 74 sotto-passi [misurato]. I5 è invariata
(su una cupola liscia la cella a monte e la media coincidono quasi).

I6 [misurato], soglia fissata prima. Un cono di 2000 m con pendenza 0,6, 64² celle da 50 m, ELA 1200 m, bilancio del §2
e scivolamento, per 20 anni. Il volume con rMax = 1 e con rMax = 0,25 differisce di 1,19e-3, sotto la soglia di 2e-2:
PASSA. Nessun NaN. Nella glaciazione rMax = 1.

## 4. Il ghiaccio scava (ghiaccio.js, dossier 15 §8)
ė = K_G·u_s^l con K_G = 1e-4 e l = 0,65 (Cook e altri 2020 [letto]). u_s è lo scivolamento al centro della cella,
C_w·τ_b², con τ_b = ρgH|∇s|. L'erosione si applica una volta per ciclo con le velocità di fine ciclo (§8).

## 5. Le pareti arretrano, la roccia cade (glaciazione.js)
- Una cella di roccia nuda (senza ghiaccio e senza detrito) più ripida di Sc = 1,25 è una parete: oltre Sc il suolo non
  sta (Roering 1999).
- La parete arretra di e = 1 mm/anno lungo la normale. Fonti [letto]:
  - Anderson e Anderson 2016: 0,5–2 mm/anno;
  - Wetterauer e Scherler 2023: 0,6–10 mm/anno misurati sulle pareti alpine.

  Si prende 1 mm/anno, dentro entrambi gli intervalli.
- Volume che cade in un ciclo: e·Δt·dx²·S, perché l'area inclinata di una cella cresce come √(1+S²) ≈ S per S > 1.
- La roccia scende lungo la massima pendenza finché trova una cella meno ripida dell'angolo di riposo, e lì si posa:
  - su ghiaccio diventa detrito sopraglaciale;
  - altrimenti diventa ghiaione.

## 6. Il ghiaione: angolo di riposo
- 32°: Wegner e altri 2021 [letto]. Le medie su quattro coni stanno fra 29° e 36°; la media delle medie è circa 32°.
  Altri studi citati lì danno 33–35°.
- Il ghiaione più ripido di tan 32° scivola a valle: a ogni passata ogni faccia in eccesso cede metà dell'eccesso.

### 6.1 Correzione dichiarata del codice: rilassamento fino a convergenza
Con 4 passate per ciclo il detrito di molte pareti convergeva in una cella e restava un pilastro di 117 m dopo 1000 anni
[misurato]. Ora le passate continuano finché nessuna faccia supera il riposo di più di 1 mm (al massimo 10⁴ passate).

## 7. Il detrito sul ghiaccio e le morene
- Il detrito sopra il ghiaccio viaggia con la velocità di superficie, cioè scivolamento + deformazione di Glen:
  u_s = C_w·τ_b² + 2A(ρg|∇s|)³H⁴/4, diretta lungo −∇s.
- Schema: sopravvento, Courant ≤ 1 con sotto-passi.
- Dove il ghiaccio finisce, il detrito si ferma. Le morene laterali e frontali nascono da sé, nessuna è disegnata.
- Sotto il detrito la fusione cala (§2), quindi la lingua coperta di detrito arriva più in basso: il retroeffetto di
  Anderson e Anderson 2016.

## 8. Approssimazione dichiarata: quasi stazionarietà
Il ghiaccio avanza a passi di 1 anno (con i sotto-passi del §3.2). Una volta per ciclo di 1000 anni, con le velocità di
fine ciclo, si aggiornano:
- erosione del letto;
- arretramento delle pareti;
- trasporto del detrito;
- rilassamento del ghiaione.

Il ghiaccio va in equilibrio in ~H/ḃ ≈ 100 anni, molto meno di un ciclo, mentre letto, pareti e detriti cambiano di
metri in 1000 anni. L'errore è dell'ordine della variazione del ghiaccio nel ciclo: non è misurato qui.

## 9. I massi (massi.js)
- Il ghiaione non è uno strato liscio ma blocchi. Volumi dalla legge delle frane da parete N(>V) ∝ V^(−b),
  b = 0,5 ± 0,2 (Dussauge, Grasso e Helmstetter 2003, JGR 108 [letto]).
- Il volume massimo è saturato dall'altezza della parete (stessa fonte [letto]): V_max = h_parete³, dove h_parete è il
  salto massimo verso l'alto entro 3 celle grosse. Il cubo dell'altezza come tetto è una scelta mia, non della fonte.
- Il volume minimo è la cella fine, dxF³: i blocchi più piccoli restano nello strato liscio.
- Estrazione dalla Pareto troncata: V = V_min·(1 − u·(1 − (V_min/V_max)^b))^(−1/b).
- Forma: semisfera di raggio (3V/2π)^⅓ posata a caso nella cella. Lo strato della cella grossa cala dello stesso volume.

Prova K1 [misurato], soglie fissate prima:
- (a) la massa si conserva: variazione relativa 1,63e-17, sotto 1e-9, PASSA (4814 massi, 48 953 m³);
- (b) su 20 000 estrazioni l'esponente stimato per massima verosimiglianza è 0,5007. La soglia è 0,5 ± 3/√n·b =
  ± 0,0106: PASSA.

**Errore concettuale, dichiarato (seconda versione).** La legge di Dussauge dà la distribuzione dei volumi delle frane,
non la taglia dei blocchi in cui una frana si rompe: una frana da 10⁴ m³ diventa migliaia di blocchi più piccoli. Usata
come taglia dei blocchi, trasformava tutto il ghiaione in blocchi da decine di metri: il «porcospino» delle foto
dell'altopiano. La taglia dei blocchi dipende dalla spaziatura dei giunti e dallo spessore degli strati (frammentazione,
da leggere), e qui quasi tutti i blocchi sono sotto la risoluzione di 3 m. I massi restano spenti (MASSI=1 per
accenderli) finché non c'è una fonte sulla frammentazione. K1 resta valida come prova del codice: conservazione ed
estrazione dalla legge.

Non ancora: lo smistamento per taglia, con i blocchi grandi più in basso nel cono (Statham [a memoria]; Wegner e altri
2021, visto in 3 coni su 4 [letto]).

## 10. La resa dei materiali (resa.js)
Albedo spettrali a 650/550/450 nm (R, G, B).

| superficie | dove | albedo | fonte |
|---|---|---|---|
| neve che fonde | ghiaccio sopra l'ELA | 0,822 / 0,832 / 0,833 | USGS mSnw01a [misurato dalla libreria] |
| ghiaccio pulito | ghiaccio sotto l'ELA, senza detrito | 0,425 | Paterson 1994: 0,34–0,51, centro [letto] |
| ghiaccio coperto | detrito ≥ h* | 0,125 × colore della roccia | Paterson 1994: 0,10–0,15 [letto] |
| ghiaccio di mezzo | detrito fra 0 e h* | lineare fra pulito e coperto in d/h* | scelta: h* è anche la scala di fusione |
| roccia (calcare) | pendenza > Sc, ghiaione, massi | 0,214 / 0,191 / 0,158 | USGS CU02-11A [misurato dalla libreria] |
| suolo | il resto | 0,128 / 0,097 / 0,063 | USGS (dossier 16) |

La libreria USGS non ha granito. Il calcare è la roccia delle valli prealpine; con il basalto o il granito cambia solo
`roccia`. Ancora non ci sono: brillantezza speculare del ghiaccio, crepacci, licheni (USGS 0,169 / 0,155 / 0,104, pronto)
e vegetazione (della chat Vita / del coordinatore).

Il dettaglio sotto griglia (strumenti/resa_valle.mjs):
- il letto prende lo spettro β = 4,5 del dossier 16;
- sotto il ghiaccio il dettaglio si spegne con peso H/(H + dxF): il ghiaccio non porta la rugosità del letto. Il peso è
  una scelta di resa, non una legge;
- ghiaccio e detrito sono interpolati bilineari;
- i massi si aggiungono sul ghiaione con massi.js.

### 10.1 Correzioni della resa (seconda versione)
- **Ingrandimento.** Ora è Catmull–Rom (C¹); la correzione delle medie dei blocchi interpola il residuo e lo aggiunge,
  finché il residuo è sotto 1e-12 della scala. D1 6,3e-13 PASSA, D2 −0,064 PASSA, D3 PASSA.
- **Suolo e roccia.** Si decidono con la pendenza alla scala del versante (una cella grossa), non con quella del
  dettaglio fine, che dava macchie a mimetica.
- **Raggio primario.** Sulle pareti ripide scavalcava il punto d'impatto e finiva dentro la roccia, con macchie nere a
  strisce. Ora c'è una bisezione finale di 16 passi.
- **Ombre.** Il punto di partenza si scosta di 1,5 celle fini, e la marcia arriva a 400 passi.

## 11. Risultati e immagini [misurato]

### 11.1 La corsa (valle.mjs 2e6 3000, circa 15 minuti)

| t | ghiaccio | area | detrito massimo in una cella |
|---|---|---|---|
| 1000 anni | 0,037 km³ | 4,1 km² | 120 m |
| 2000 anni | 0,045 km³ | 4,3 km² | 150 m |
| 3000 anni | 0,048 km³ | 4,4 km² | 172 m |

- Il ghiaccio è quasi in equilibrio: +7 % nell'ultimo ciclo.
- Detrito totale 1,24·10⁸ m³ su 1758 celle. Le pile maggiori sono coni di ghiaione su roccia (H = 0), già all'angolo di
  riposo dopo il §6.1.
- Perché tanto detrito: con i versanti a soglia (§1.1) quasi ogni cella nuda è una parete per il criterio del §5. Il
  criterio usa la pendenza massima sugli 8 vicini, e sulle diagonali una faccia a Sc in x e in y dà √2·Sc. Quindi tutto
  il massiccio arretra di 1 mm/anno e la roccia si raccoglie nei fondovalle. Ordine di grandezza: circa 41 km² × 3 m ≈
  1,2·10⁸ m³, coerente. I coni alti 100 m e più esistono in natura nelle valli postglaciali, ma in 10⁴ anni, non in 3000
  [a memoria]. Qui il tasso di 1 mm/anno vale per tutte le celle ripide, non solo per le pareti vere. Resta da fare:
  pareti definite dal gradiente (non dalle diagonali) e con l'esposizione al gelo (Hales e Roering 2007 [a memoria]).
- Il fronte più basso è a 110 m di quota con 65 m di ghiaccio, 1760 m sotto l'ELA. È una lingua alimentata da un bacino
  che sale fino a 1250 m sopra l'ELA, e coperta di detrito sul tratto finale (6–16 m: fusione quasi spenta, §2). Il caso
  noto è quello dei ghiacciai marittimi della Nuova Zelanda: il Franz Josef arriva a circa 300 m con l'ELA intorno a
  1800 m [a memoria].
- 16 431 massi, 1,1·10⁸ m³ in blocchi: quasi tutto il ghiaione esce come blocchi da più di 30 m³, perché V_min è la cella
  fine da 3,1 m.

### 11.2 Le immagini
strumenti/misure/valle_{alto,valle,circo,morena}.png, 960×540, dettaglio r = 16 (celle fini da 3,1 m), esposizione 0,2,
sole alle spalle della camera, alto 25°. Le prime prove con esposizione 0,42 erano sovraesposte: il calcare sembrava
sabbia.

Cosa si vede:
- la neve sopra l'ELA;
- le lingue grigie di ghiaccio nudo nei canaloni;
- le pareti calcaree;
- macchie di suolo dove la pendenza scende sotto Sc.

Cosa non va ancora:
- La vista della morena ha l'acne delle ombre: strisce nere da autointersezione del raggio d'ombra sui coni ripidi
  lisci. Da correggere con uno scostamento proporzionale al passo fine.
- La roccia è troppo liscia: lo spettro β = 4,5 a 3 m dà superfici morbide. La roccia vera ha giunti e strati, che uno
  spettro isotropo non porta.
- I massi non si distinguono alla distanza delle viste.
- Nessuna brillantezza speculare del ghiaccio.

### 11.3 L'altopiano a strati (alt256g, seconda versione) [misurato]
- 1 Ma su 256² celle da 25 m, quota massima 1321 m, 1204 s.
- Pendenze: moda a 30–40° (26 504 celle), oltre 50° 2473 celle, cioè il 4 % della terra. Nella versione senza ghiaioni
  la moda era a 50–60°.
- Picchi di una sola cella: 222 su 62 797, con sporgenza mediana 1,8 m.

Immagini strumenti/misure/alt256g_{valle,alto,mappa}.png. Si vedono, senza che nessuno le abbia disegnate:
- versanti di ghiaione;
- canaloni;
- bande di parete dove affiora il calcare;
- la sommità ancora piatta;
- conoidi e una piana alluvionale chiara attorno al piede.

Difetti visibili:
- **Solchi diritti e paralleli allineati alla griglia.** Il D8 manda l'acqua solo in 8 direzioni. Rimedio:
  instradamento a flussi multipli (Freeman 1991; Quinn e altri 1991 [a memoria]), che sistema anche P2.
- **Un solo colore di roccia.** Il colore per strato deve ancora entrare nella resa.

## 12. Che cosa resta
- Passo implicito per i versanti di Roering vicino a Sc (§1.1).
- Errore della quasi stazionarietà (§8): confronto con cicli di 250 anni.
- Smistamento dei massi per taglia (§9).
- ELA che cambia nel tempo (cicli glaciali): basta passare un'ELA funzione di t.
- Crepacci, ghiaccio speculare, licheni.
- Le prove I3 e I4 (Vialov) del dossier 15 restano aperte.


## 13. La roccia a blocchi (blocchi.js, stadio fine) — terza versione

Osservazione dell'utente: le punte a ventaglio sono il modo di erodersi delle rocce fini e omogenee, quelle che la
pioggia consuma in modo uniforme (calanchi). Le altre rocce si rompono in blocchi grossi lungo giunti e strati, e i
blocchi col tempo si spaccano e cadono. Le forme devono emergere da questo.

Riferimenti visivi dati dall'utente:
- Sassolungo: dolomia a banchi su rocce tenere, con conoidi di ghiaione;
- Cervino: horn glaciale;
- Rainbow Mountain: strati fini piegati e colorati;
- Teide: paesaggio vulcanico;
- una pietraia di lastre angolose con licheni.

### 13.1 Il modello
**Struttura.**
- Ogni unità dura è fatta di banchi di spessore t_b.
- I giunti verticali sono due famiglie ortogonali (direzione 0,35 rad nello scenario), con spaziatura
  s = FSR·t_b e FSR = 1,3 (Narr e Suppe 1991, J. Struct. Geol. 13 [a memoria, da leggere]).
- A ogni banco la maglia è spostata a caso.
- Un blocco = un banco × una maglia. Nello scenario: calcare a banchi di 10 m, quindi blocchi 13 × 13 × 10 m.

**Distacco.**
- Il danno di un blocco cresce di e_b·A_libera/V per anno, dove A_libera è la faccia libera, contata solo per l'altezza
  del blocco.
- Il blocco cade quando il danno supera una soglia estratta per blocco da un'esponenziale di media 1. Le vite casuali
  senza memoria sono una scelta mia, da leggere.
- Un blocco con più facce libere (spigolo, torre) vive meno.
- Lo scalzamento da sotto non accorcia ancora la vita: manca.

**Caduta.**
- Il blocco intero scende lungo la massima pendenza fino a un pendio sotto i 32° e lì resta come masso: un prisma
  orientato come i giunti.

**Rottura.**
- Ogni masso si spacca in due lungo il lato più lungo con tasso λ = 1/(2·10⁴ anni) [a memoria, DEBOLE].
- I pezzi più piccoli di una cella fine diventano ghiaione liscio.

**Rocce tenere.** Restano un continuo: sopra il riposo si consumano di e·√(1+S²) e il materiale va a ghiaione.

**Due scale.** Il paesaggio grosso (25 m, 1 Ma) dà la forma grande. Lo stadio fine (3,1 m, 5·10⁴ anni) parte dal grosso
portato a celle fini (dettaglio.js) e fa lavorare i blocchi. Il riferimento della roccia (il sollevamento cumulato) è lo
stesso del grosso: scenari.mjs.

### 13.2 Prova K3 [misurato]
Una parete diritta di calcare a banchi di 10 m, alta 120 m, celle da 2 m, 100 passi da 1000 anni.

- **K3a.** La massa si conserva: variazione 0. PASSA.
- **K3b.** Arretramento medio entro ±25 % di e·T: **FALLISCE**, 129,5 m contro 100 (+29,5 %). La causa è essa stessa
  emergente: il fronte si frastaglia e i blocchi rimasti espongono anche i fianchi, quindi la parete arretra più in fretta
  del tasso di alterazione di una faccia. La soglia non si allarga. Lo stadio fine usa come tasso di alterazione del
  blocco e_b = e/1,295, così l'arretramento emergente coincide con quello misurato in natura (1 mm/anno). È una taratura
  dichiarata, non una prova.

Correzione dichiarata prima del giudizio: la prima corsa valida aveva 200 passi, e l'atteso (200 m) era l'intera
larghezza della roccia. La misura saturava (200,0 m, «0 %»), quindi i passi sono stati portati a 100.

### 13.3 Che cosa manca, dalle foto
- Le lastre devono inclinarsi quando si posano: oggi restano piatte.
- Rottura dei blocchi sul posto, per gelo, senza caduta: la pietraia.
- Licheni sulle facce in alto (USGS 0,169 / 0,155 / 0,104, pronto).
- Colore per strato.
- Pieghe (Rainbow Mountain).
- Horn glaciale (Cervino): la glaciazione deve girare sopra il paesaggio a strati.

## 14. Dolomiti: due scale accoppiate

**Grosso** (altopiano.mjs, ALT_SCEN=dolomiti): 128² a 50 m, 1 Ma, K = 4e-5. Piattaforma di dolomia a banchi (facies laterale, ellisse irregolare 900 × 600 m) dentro rocce di bacino tenere alla stessa quota (eteropia, Bosellini 1984 [a memoria]).
**Fine** (dolomiti_fine.mjs): finestra di 512² a 3,125 m (1,6 km) ritagliata dal grosso con dettaglia. Il bordo è fisso alle quote del grosso (nuova opzione `fissi` di passoPaesaggio). Dentro girano fiumi, versanti e blocchi; nella finestra non c'è sollevamento.

### 14.1 Correzioni dichiarate
1. Con 400 m di dolomia, 1 Ma di erosione (circa 800 m di roccia asportata) la attraversava tutta: piattaforma 700 m contro 668 m dell'intorno, nessun rilievo. Spessore portato a 1000 m (lo Sciliar supera i 700 m [a memoria]), scarto 1280.
2. Con arretramento delle pareti e = 1 mm/anno (valore glaciale, Wegner) le pareti avanzano di 1 km in 1 Ma e smantellano la piattaforma dai lati; il ghiaione (che conta come roccia tenera) copriva 267 celle su 684. Per le pareti non glaciali del grosso uso e = 0,1 mm/anno, limite basso dell'intervallo alpino [a memoria, DEBOLE] (ALT_E). Risultato: piattaforma 1109 m di media, massimo 1469 m, anello attorno 727 m.
3. Massi: sui pendii ripidi ricampionati ogni blocco è largo una cella, quindi le cadute sono molte e piccole. Il volume misurato è coerente con e·area vera (circa 5000 m³/anno). Ogni caduta però si spaccava in fino a 32 massi di 3–6 m, cioè punte di una o due celle: 1,06 milioni di massi a 50 000 anni. Nuova opzione `minimo` di passoBlocchi: nella finestra un masso sotto 2·dx per lato diventa ghiaione, perché non si risolve. K3 è invariato (default 1): K3a PASSA, K3b FALLISCE (dichiarato, +29,5 %).

### 14.2 Cosa resta
- Le pareti sono campi di quota: niente strapiombi, solo strisce verticali.
- Ondulazioni sul tetto, dovute al rumore rosso iniziale ricampionato.
- Un solo colore di roccia.
- Instradamento multiplo dell'acqua.

### 14.3 Guglie di una cella (segnalate dall'utente come «glitch»)
- **Misura:** celle che sporgono più di 5 m sopra tutti gli 8 vicini. A t = 0 sono 0; a 40 000 anni 206, alte fino a 20–25 m. Sono tutte in roccia a blocchi, alte un banco intero.
- **Causa:** l'insieme di celle di un blocco (banco × maglia dei giunti) sulla griglia di 3,1 m può essere spezzato in pezzi separati. Un pezzo da una cella resta in piedi perché un'altra parte del blocco tocca roccia, oppure perché il ghiaione attorno lo sostiene finché il rilassamento lo porta via.
- **Correzione (opzione `frammenti`, accesa solo nella finestra):**
  1. un blocco con impronta sotto mezza maglia, e senza roccia più alta accanto, cade subito;
  2. a fine passo, dopo il rilassamento, una cella a blocchi che sporge più di mezzo banco sopra tutti gli 8 vicini crolla fino al vicino più alto, e il volume va a ghiaione nel vicino più basso.

  Motivo: una colonna più stretta della spaziatura dei giunti non è roccia intatta.
- **Prima prova scartata:** con il criterio sul volume (meno di metà blocco) K3b arretrava di 192,5 m, perché il banco superiore già eroso ha poco volume ma è un blocco intero; scartato.
- **Errore corretto:** le chiavi dei blocchi possono essere negative, e un controllo `chiave < 0` le saltava.
- **Risultato:** a 40 000 anni le guglie oltre 5 m passano da 206 a 18 (massimo da 20 a 10 m). K3 resta invariato: K3a PASSA, K3b 129,5 m FALLISCE (dichiarato).
- **Resta:** le pareti a 3 m di cella sono pendii lisci a 70–85°, e il campo di quote le rende come strisce verticali con denti sul bordo. I banchi di 10 m (gradini e cenge) non si vedono, perché a 70° ogni banco è largo una cella. Serve rendere le pareti come gradini di banco (cengia orizzontale e parete verticale), oppure una cella più fine sulle pareti.

### 14.4 Pareti a banchi nella resa (gradini.js)
- **Ricampionamento a gradini:** il campo si ricampiona di 3 (celle da 1,04 m). Dove la roccia è a blocchi, scoperta e ripida, la quota dentro ogni banco segue base + tb·f⁶, cioè una cengia e poi una parete, con le basi dei banchi di bancoDi (le stesse di blocchi.js).
- **Misura:** delle celle ripide (S > 1,6), il 67 % sono roccia a blocchi, il 26 % ghiaione, il 7 % tenera.
- **Limite:** a 80° e oltre un banco è largo 1–2 m in pianta, e un campo di quote non ha rientranze sulle pareti verticali. Le cenge restano invisibili.
- **Stratificazione nello shader:** gd.x < 0 codifica la fase dei banchi. Lo shader trova il banco alla quota vera del punto colpito e gli dà una tinta ± 10 % (parametro di resa, DEBOLE).
- **Prova scartata:** una riga scura di giunto (4 % del banco, albedo × 0,55) faceva carta millimetrata, perché i banchi hanno tutti 10 m esatti; tolta.
- **Resta:** spessori di banco variabili (oggi fissi a 10 m), interstrati marnosi che arretrano e fanno le cenge vere.

### 14.5 Ingombro dei massi
- **Problema:** senza ingombro i massi sono solo una lista e finiscono tutti nella stessa conca (767 in una cella a 40 000 anni). Nel render si impilavano in una torre di 800 m, e la quota massima falsata (1927 m invece di circa 1150) sballava anche le camere.
- **Correzione:** con `ingombro` il masso fermo spalma il suo volume sull'impronta (Z e d), esclusi i bordi. Quando si spacca, il volume si toglie e si rimette con i pezzi. Il render lo ritoglie e disegna la forma del masso.
- **Massa:** il bordo è un pozzo (§13). Nel vecchio K3 non c'era ghiaione (λ = 0), quindi il pozzo non si vedeva; con l'ingombro sì (K3a falliva a 0,67). Il volume uscito ora si conta in `stato.perso`.
- **K3c:** Σ quote + perso si conserva, 1,56e-14, PASSA. L'arretramento scende a 49,6 m (solo misura): la falda di massi al piede copre la base della parete (seppellimento, Fisher–Lehmann [a memoria]).
- **Dopo:** al massimo 45–49 massi per cella, invece di 767.

### 14.6 Punte nel render (segnalate ancora dall'utente)
Punte misurate nel campo che va al render (celle più di 3 m sopra tutti gli 8 vicini, griglia di 1,04 m):
| Caso | > 3 m | > 6 m |
|---|---|---|
| campo fine nudo (3 m) | 114 | 34 |
| gradini | 600 | 196 |
| gradini + massi | 9056 | 6711 |

1. **Massi in piedi.** Il 97 % dei massi era più alto che largo: prismi 3 × 3 × 10 m dei pendii ripidi, cioè colonne. Ora il masso fermo si adagia sulla faccia più larga (minima energia): dimensione minore in verticale. Le punte oltre 6 m scendono a 3059.
2. **Catmull–Rom limitato** tra i 4 valori vicini: da 600 a 560 punte (poco).
3. **Sottrazione nel render.** Togliere il volume spalmato (ingombro) e ridisegnare il masso scavava buche e lasciava picchi dove decine di massi si sovrappongono. Senza sottrazione: 446 punte sopra 3 m e 130 sopra 6 m, come il terreno nudo.

K3: K3a PASSA, K3b invariato (FALLISCE, dichiarato), K3c PASSA (1,89e-14; arretramento 51,2 m).

**Resta:** strisce e denti verticali sulle pareti. Nella finestra la parete parte dal ricampionamento del grosso come superficie liscia a 70–85°. I crolli la intagliano in scanalature larghe una cella, e il campo di quote stira ogni gradino orizzontale in una striscia verticale. Servono pareti iniziali verticali, così che crollino blocchi interi di 13 m, oppure una resa a volume invece del campo di quote.

### 14.7 Squadratura iniziale (squadraBlocchi)
- **Regola:** la finestra ricampionata ha pareti lisce a 70–85°. Ogni blocco (banco × maglia) resta solo se la roccia del campo liscio ne riempie almeno metà del volume; la quota della cella diventa il tetto del banco più alto presente.
- **Bilancio:** ΔV = −27,8 Mm³ (condizione iniziale, dichiarato).
- **Effetto:** pareti a pilastri e diedri lungo i giunti, tavolato piatto.

### 14.8 Lame (frammenti)
- **Regola:** lungo x, y e le diagonali si misura la larghezza della roccia mezzo banco sotto la cima. Se da entrambi i lati scende entro meno di s/2, la roccia è già fratturata e cede. Generalizza la regola delle guglie: una parete ha roccia alle spalle e resta.
- **Prove:** K3a PASSA, K3c PASSA (4e-15; arretramento 48,5 m).

### 14.9 Cause del crollo (proposte dall'utente: vento, urti, terremoti)
- **Terremoti (fatto):** la massima accelerazione del passo si estrae dalla pericolosità λ(a) = (1/475)·(a/a475)^(−k), con a475 = 0,1 g e k = 2,5 [a memoria, DEBOLI]. Una punta larga w che sporge h si ribalta se a > g·w/h (Housner 1963 [a memoria]). La snellezza decide: non c'è una soglia a mano.
- **Urti delle cadute (da fare):** danno proporzionale a m·g·H del blocco che cade rispetto al blocco colpito. Manca una fonte per l'efficienza di trasferimento.
- **Vento (scartato con motivo):** 0,5·ρ·v² ≈ 1 kPa contro i MPa del peso proprio della roccia, un fattore mille. Il vento conta su neve, alberi e abrasione, non sul crollo delle pareti.

### 14.10 Limite della resa
A 40 000 anni le pareti restano a strisce verticali: un campo di quote stira ogni irregolarità orizzontale della parete in verticale. Sulla scala della parete singola la resa a campo di quote è al limite.

## 15. Arretramento parallelo delle pareti a blocchi (pareti.js)
- **Critica dell'utente:** "rocce come quelle non producono punte"; "il modo discontinuo in cui si uniscono".
- **Causa:** crolli() abbassava la cella di parete dall'alto a ogni passo. Due pareti che si incontrano diventavano un cono.
- **Ora:** nella roccia a blocchi la cella tiene la quota del tetto del banco e accumula l'arretramento della faccia, A += e·dt per ogni faccia cardinale esposta. Quando A ≥ dx la colonna crolla fino al piede (più il riposo) e va al ghiaione. È la regola delle coste (Sunamura). In media il volume è e·dt·H·dx per faccia.
  - Le rocce tenere restano con la regola di prima: si arrotondano.
  - Il ghiaione al piede fa da raccordo a 32° tra parete e pendio.
- **Prove (test/test_pareti.mjs, mesa da 210 m, 60 passi da 10⁴ anni):**
  - K2 invariato: PASSA.
  - K2p, volume: variazione 3,5e-15, PASSA.
  - K2p, cima: FALLISCE (dichiarato). Il criterio "celle sopra 150 m a 210" era mal posto: contava anche i coni di ghiaione e le colonne crollate sul ghiaione. Le celle rimaste a 210 m sono 195.
  - K2p′ (scritto dopo, dichiarato): 3 celle abbassate senza ghiaione accanto. FALLISCE (dichiarato): sono crolli a cascata su colonne già crollate.
- **Dolomiti** (dolp, 256² da 50 m, 1 Ma): quote della dolomia al 10/50/90 % pari a 576/986/998 m, contro 239/584/932 m prima. La piattaforma ora è un altopiano a cima piatta con pareti; punte oltre 20 m: 6 (prima 14).
