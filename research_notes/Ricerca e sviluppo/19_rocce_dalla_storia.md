# 19 — La roccia dalla storia del luogo: minerali, colore, forma

**Principio (indicazione dell'utente).** Composizione, colore e forma della roccia non si scelgono: dipendono dall'indirizzo spaziotemporale, cioè dalla storia del luogo. La catena è:

storia (ambiente di deposizione, magma, pressione e temperatura) → minerali e grana → colore, resistenza, giunti → forma.

Oggi il catalogo (litologie.js) dà le rocce già fatte. Questo dossier lo smonta un anello alla volta.

## 1. Riflettanze dei minerali [letto]
- **Fonte:** USGS Spectral Library v7, file ASCII splib07a (spettrometro Beckman, riflettanza assoluta), presi da un mirror GitHub del rilascio ufficiale; il sito USGS e ScienceBase erano irraggiungibili.
- **Metodo:** mediana dei campioni di ogni minerale, media su ±25 nm attorno a 650, 550 e 450 nm. Valori in minerali.js.
- **Scelte:** per l'ematite pigmento uso GDS27 (0,196 / 0,032 / 0,020), la più rossa; le altre ematiti sono grossolane e scure. La materia organica è Carbon Black GDS68 (0,016).
- **Limite:** sono polveri; una superficie di roccia è più scura.

## 2. Miscela di Hapke [a memoria]
- R = (1 − γ)/(1 + γ), con γ = √(1 − w). Si media w con peso f/(ρ·d).
- Pigmenti e argille hanno diametro fisso (1–2 µm, DEBOLE). Per gli altri minerali vale la grana della roccia.
- I modi delle 14 rocce del catalogo sono [a memoria, DEBOLI]; vedi strumenti/colori_minerali.mjs.

| Roccia | R 650/550/450 dai minerali | Prima (a mano) |
|---|---|---|
| Dolomia | 0,78 / 0,76 / 0,72 | 0,48 / 0,45 / 0,40 |
| Calcare massiccio | 0,64 / 0,65 / 0,62 | 0,42 / 0,39 / 0,34 |
| Arenaria rossa | 0,32 / 0,28 / 0,22 | 0,44 / 0,25 / 0,16 |
| Argillite | 0,33 / 0,35 / 0,28 | 0,27 / 0,28 / 0,23 |
| Gneiss | 0,43 / 0,42 / 0,41 | 0,27 / 0,25 / 0,23 |
| Basalto | 0,25 / 0,23 / 0,21 | 0,10 / 0,10 / 0,10 |

**Esito.** I carbonati vengono chiari, come i "monti pallidi". Due difetti dichiarati:
1. **Le rocce rosse vengono brune.** L'illite fine (USGS IMt-1, verdastra) pesa più dell'ematite. Nelle red beds l'ematite riveste i grani, mentre la miscela intima presume grani separati.
2. **Gneiss e basalto vengono troppo chiari.** La polvere schiarisce. Serve la correzione per la grana (lastra equivalente di Hapke, Θ = exp(−αd), α ricavato dalla polvere).

Per questi due motivi il catalogo non usa ancora questi colori.

## 2.1 Correzione per la grana (prova M1, test/test_minerali.mjs)
- **Modello:** lastra equivalente di Hapke [a memoria]. Da w della polvere si ricava la trasmissione interna Θ del grano, poi la si riporta alla grana della roccia.
- **Prova:** tre serie granulometriche USGS [letto], prevedendo i grani grossi da quelli fini. Soglia fissata prima: errore su R550 sotto il 25 %.
- **M1, lastra pura (Θ^(d/dP)):** clorite −26,9 %, antigorite −36,7 %, iperstene −28,1 %. FALLISCE (dichiarato): scurisce troppo.
- **M1b, esponente tarato:** Θ^((d/dP)^q), con q = 0,6455 tarato sulla sola clorite. Sulle altre due serie: antigorite −4,1 %, iperstene +13,8 %. PASSA.
- **M2:** la calcite pura alla grana della polvere restituisce la misura (scarto 2e-15). PASSA.
- **Ipotesi dichiarate:**
  - Polvere di riferimento: 100 µm (DEBOLE).
  - Argille e pigmenti si usano senza correzione, perché sono misurati alla loro grana naturale; estrapolarli a 2 µm li faceva quasi bianchi.
  - Le grane della roccia (5–2000 µm) escono in parte dall'intervallo verificato (23–180 µm).

## 2.2 Il velo di ematite
- **Modello:** il pigmento riveste i grani. Spessore t = volume del pigmento / superficie dei grani (6/(ρd)). Trasmissione exp(−2αt) con α = 4πk/λ.
- **Valori di k [a memoria, DEBOLI]:** ematite 0,1 / 0,5 / 0,9 a 650 / 550 / 450 nm (Querry 1985); goethite stimata 0,05 / 0,2 / 0,4.
- **Esito:** arenaria rossa 0,28 / 0,12 / 0,04; siltite rossa 0,32 / 0,21 / 0,10.
  - Coerente con il fatto noto che l'1–3 % di ematite basta a fare rossa una roccia [a memoria, Schwertmann].
  - L'arenaria eolica era arancio intenso con lo 0,8 % di ossidi; portata allo 0,2 % (modo DEBOLE, come gli altri).

## 2.3 Nel catalogo
- litologie.js ora calcola colore = coloreRoccia(modi, grana, velo). Nessun colore è più scritto a mano.
- resa_canyon ricalcola i colori per nome anche sugli stati salvati.
- **Valori:**

| Gruppo | Rocce e riflettanza 650/550/450 |
|---|---|
| Carbonati | dolomia 0,78 / 0,76 / 0,72; calcare massiccio 0,65 / 0,66 / 0,64 |
| Cristalline | granito 0,38 / 0,36 / 0,33; gneiss 0,32 / 0,31 / 0,30; scisto 0,31 / 0,30 / 0,27 |
| Vulcaniche | basalto 0,19 / 0,17 / 0,15 |

- **Limite:** i carbonati restano chiari. Mancano la rugosità della superficie (ombre millimetriche, Hapke) e la patina d'alterazione.

## 3. Prossimi anelli
- **Deposizione.** La simulazione registra l'ambiente in cui ogni strato si deposita: profondità dell'acqua, clima, ossigeno, sorgente dei grani. Da questo vengono i modi:
  - mare basso e caldo: carbonati;
  - continente arido e ossidante: ematite;
  - bacino profondo e anossico: carbonio e pirite;
  - clima umido: caolinite al posto dei feldspati.
- **Rocce ignee:** minerali dalla composizione del magma (norma CIPW; magma.js ha già gli ossidi).
- **Rocce metamorfiche:** assemblaggio dalla roccia d'origine e dalla pressione e temperatura (metamorfismo.js).
- **Forma:** resistenza e spaziatura dei giunti dai minerali e dalla grana, al posto dei valori del catalogo.
- **Confini:** la chimica di base (AlChemy) è della chat Vita; qui si usano minerali come specie già formate.
