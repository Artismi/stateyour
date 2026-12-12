# 26 — Olfatto e udito come leggi locali (`src/vita/sensi.js`, prova `test/test_vita_sensi.mjs`)

Nel registro dei perché (21) udito e olfatto erano segnati «manca». Questo passo non aggiunge organi. Aggiunge la **fisica della necessità**: che cosa ricava una cella del corpo da molecole e onde, quanto rumore c'è, quanto costa. Correzione di rotta dell'utente (11 dicembre): «noi aggiungiamo le necessità e le differenziazioni emergono». Per questo nel modulo non c'è nessuna funzione che decida «serve un naso», «due narici», «un orecchio, dove». Le domande «conviene?» compaiono solo come **controlli a posteriori** nella prova.

## Che cosa c'è nel modulo

Le leggi sono pensate per l'ottimizzatore a celle (stile `creatura.js`), dove ogni cella ha frazioni di tipi cellulari. Per ogni cella danno il valore, le derivate esatte (in forma chiusa) rispetto alle frazioni e alla posizione, e il costo con la sua derivata.

### 1. Chemiorecettori: `cattura`, `olfatto`
- **Conteggio.** Una faccia di pelle di lato h, con una quota φ di membrana a recettori, cattura molecole con conduttanza k = 4 D r · N s/(N s + π r) · Sh(Pe)/2, dove r = h/2 e N = φ π r² σR.
  - 4 D r è il disco assorbente su un piano inerte (Berg 1993 [R]).
  - Il fattore in N è la forma di Berg e Purcell 1977 (Biophys J 20:193) per la sfera, presa per il disco: è un'approssimazione dichiarata. Con a = 1 µm e s = 1 nm la cattura arriva a metà del massimo con 3142 recettori. E. coli ne ha circa 10⁴ (Li e Hazelbauer 2004 [R]), cioè il 76% del massimo.
  - Sh = 1 + (1+Pe)^⅓, con Pe = U·h/D, è la correlazione per la sfera di Clift, Grace e Weber 1978 [R], presa per la toppa (dichiarato). Più acqua scorre sulla pelle, più molecole si contano: è il motivo fisico per cui muovere acqua (ciglia, nuoto, battito delle antennule) può pagare. Che lo faccia lo decide l'ottimizzatore.
- **Rumore.** È quello di Poisson del conteggio, moltiplicato per fBP ∈ [1; 2,4]: 1 per la stima ottima dell'assorbitore, 12/5 per il recettore che «sorveglia» alla Berg e Purcell (Endres e Wingreen 2008 [R]).
- **Combinazione** (`dispersione`, comune ai due sensi):
  - Modello: ln c(p) = ln c₀ + g·p. Informazione di Fisher: I = Σ wᵢ [1, pᵢ][1, pᵢ]ᵀ + Σ wᵢ v vᵀ T²/12 + prior, con wᵢ = T kᵢ c(pᵢ)/fBP.
  - Il secondo termine è il percorso: il corpo che avanza a velocità v confronta nel tempo.
  - Errore sulla direzione: σ² = tr(P I⁻¹), dove P proietta sul piano perpendicolare al gradiente vero. Derivata esatta: dσ² = −tr(I⁻¹ P I⁻¹ dI).
  - La **separazione fra le celle** non è scritta: sta nella matrice, attraverso la dispersione pesata delle posizioni. Anche spazio contro tempo emerge da qui.
- **Costo.** Potenza del tessuto sensoriale per volume: φ h³ · [10³; 3·10⁴] W/m³. Il valore basso è la media del corpo umano (Kleiber [R]), quello alto la materia grigia (Attwell e Laughlin 2001 [R]).
- `pennacchio`: soluzione esatta per una sorgente continua in corrente uniforme, che dà c e ∇c a chi usa la legge.

### 2. Cellule ciliate con un collettore: `sentiCella`, `udito`
- **Onda piana.** L'accelerazione del mezzo è a = ωP/(ρc). Il corpo, trattato come sfera libera in onda lunga, si muove con β a, dove β = 3ρ/(ρ + 2ρcorpo) (Landau e Lifšic, §24 [R]). In acqua β ≈ 0,97: il corpo segue l'acqua. In aria β ≈ 1,7·10⁻³: il suono quasi non muove il corpo.
- **Due collettori, con quote continue.**
  - Deposito denso (quota ψO, aragonite 2930 kg/m³ [R]): F = (ρO − ρcorpo) V β a.
  - Lamina (quota ψM della faccia) davanti a ciò che sta dietro (quota ψC di gas): F = P·A.
  - Dietro la lamina c'è una cedevolezza C = V_gas/(γP₀) + (V − V_gas)/B, con B = 2,2 GPa. Senza gas la lamina resta quasi bloccata, ma il passaggio è continuo.
  - Le due forze sono in quadratura e si sommano in quadrato.
  - Otolite, vescica natatoria e timpano su una cavità sono zone dello stesso spazio. Nessuna ha un nome nel codice.
- **Oscillatore.**
  - Massa m = ρO V ψO.
  - Rigidezza K = n Kb + (ψM A)²/C, con Kb = 0,35 mN/m (Denk, Webb e Hudspeth 1989, PNAS 86:5371 [Va, riassunto]).
  - Attrito γ = n γb + 6πμ h/2, con γb = Kb/(2π fc) e fc tra 200 e 800 Hz (stessa fonte).
  - n = φ V/vCellula è il numero di cellule ciliate.
- **Rumore di forza.** 4kTγ (Nyquist) più |Z|² Sr/n. Sr è il rumore dei canali di trasduzione di un fascio riportato in spostamento: 4τ(kT)²/(Nch p(1−p) z²), con z, Nch e τ in banda (Howard e Hudspeth 1988 [R]).
  - Le cellule ciliate fanno da sole un compromesso, che non è scritto. Più fasci mediano il rumore dei canali, ma aggiungono attrito (rumore termico) e rigidezza.
  - **d² = F² T / N₀** è la detettabilità (2E/N₀) nel tempo T.
- **Direzione.** Per la combinazione si usa la stessa `dispersione`, con x = p/c e θ = s (direzione di propagazione).
  - Tempo d'arrivo: wᵢ = 1/(1/(ω² dᵢ²) + σN²/(nᵢ ν T)). Il primo termine è il limite di Cramér–Rao per il ritardo di una sinusoide, il secondo il tremolio di nᵢ fibre agganciate alla fase (σN tra 20 e 100 µs, Köppl 1997 [R]).
  - Asse: una cella con deposito denso misura la componente dell'accelerazione lungo il proprio asse n (peso uᵢ = d² della sola forza inerziale). È il modo in cui i pesci senza differenze di tempo utili (c = 1482 m/s) possono sapere da dove viene il suono. L'ambiguità ± non è contata.
- **Costo.** Come per l'olfatto. Il modulo riporta anche la massa del deposito (kg) e il volume di gas (m³), perché l'ottimizzatore li pesi nel nuoto e nel galleggiamento.

### Formule di controllo (fisica pura, nessuna decisione)
`bergPurcell`, `sherwood`, `trasmissione` (4Z₁Z₂/(Z₁+Z₂)²), `trasformatore` (aree × leva), `woodworth` ((a/c)(θ + sin θ)), `rumoreTermicoPressione` (4πkTρf²/c, Mellen 1952 [R]).

## Prove (soglie fissate prima di calcolare, scritte in testa alla prova)

| prova | calcolato | misurato / atteso | soglia | |
|---|---|---|---|---|
| derivate dell'olfatto (φ, posizione) | scarto 4·10⁻⁸ | — | < 1e-4 | verde |
| derivate dell'udito in aria | 4·10⁻⁶ | — | < 1e-4 | verde |
| derivate dell'udito in acqua | 4,4·10⁻⁴ | — | < 1e-4 | **rosso** (vedi sotto) |
| derivate di d² di una cella, acqua e aria (aggiunta dopo) | 1,5·10⁻¹¹ e 3,3·10⁻¹¹ | — | < 1e-4 | verde |
| E. coli a 3,2 nM, SNR del gradiente in una corsa | 22 (caso favorevole), 0,06 (sfavorevole) | risponde (Mao, Cremer e Manson 2003, PNAS 100:5449 [Va, riassunto]) | ≥ 1 nel favorevole | verde |
| E. coli: informazione dallo spazio / dal percorso | 0,030 | il tempo vince (Berg e Purcell 1977) | < 1 | verde |
| Sherwood a Pe = 0 | 2 | 2 (esatto) | 1e-12 | verde |
| E. coli che nuota a 30 µm/s: guadagno di cattura | 1,02 | nuotare non aiuta a contare (Berg e Purcell 1977) | < 1,05 | verde |
| antennula d'aragosta (peli di 15 µm a 3 cm/s) | 4,3 | il battito serve (Koehl et al. 2001 [R]) | > 2 | verde |
| due toppe libere su una sfera nel gradiente | 68° | — | > 150° | **rosso** (vedi sotto) |
| aria → acqua senza timpano | −29,5 dB | −29,5 (esatto) | ± 0,5 | verde |
| trasformatore ideale umano | 27,0 dB | 20–25 (Aibara et al. 2001 [R]) | ≥ misurato e ≤ misurato + 10 | verde |
| spostamento dell'aria a 20 µPa, 1 kHz | 1,09·10⁻¹¹ m | timpano ~10⁻¹¹ [R] | fattore 3 | verde |
| rumore termico dell'aria in banda critica (160 Hz) | 0,17 µPa | soglia umana 20 µPa | sotto | verde: 41 dB di margine |
| angolo minimo udibile, uomo | 1,1–2,2° | 1° (Mills 1958 [R]) | [min/1,5; max·1,5] | verde |
| ITD massima, uomo (a = 8,75 cm) | 655 µs | 640–700 [R] | 10% | verde |
| barbagianni: pendenza ITD dalla testa di 45 mm | 2,29 µs/° | 2,5–4 (Keller et al. 1998, via Krumm et al. 2019 [Va]) | [2,5/1,5; 4·1,5] | verde, ma sotto la banda: la diffrazione non è contata |
| barbagianni: angolo minimo con δt = 8–20 µs | 3,5–8,6° | 4,9 ± 0,3° (Krumm et al. 2019, PLoS ONE 14:e0220652 [Va]) | [min/1,5; max·1,5] | verde |
| passera di mare alla soglia (4·10⁻⁵ m/s², 100 Hz, 1 s) | d' fino a 200 | la sente (Karlsen 1992, J Exp Biol 171:173 [Va, riassunto]) | d' ≥ 1 nel favorevole | verde |
| passera di mare: risonanza | 67–942 Hz | ~100 Hz (Karlsen 1992) | dentro la banda | verde, ma **prova debole**: massa dell'otolite (1–20 mg) e numero di cellule (10⁴–10⁵) sono ignoti |
| due celle ciliate libere sulla testa del barbagianni | 45,0 mm, coseno con la sorgente 0,0007 | testa 44–45 mm | > 0,95·2R e \|cos\| < 0,2 | verde |

**Esito: 2 rossi su 22 righe** (20 verdi). Uscita 1.

### I rossi, senza sconti
1. **Derivate dell'udito in acqua (4,4·10⁻⁴).** Lo scarto viene dalla derivata in ψM di una cella. In acqua quella derivata vale circa 2·10⁻⁹ su un errore s² di circa 1,8, che il prior domina. Con un passo di 10⁻⁴ la differenza di s² è di circa 10⁻¹³, poche centinaia di unità di arrotondamento: le differenze finite non la risolvono. Lo stesso pezzo, controllato su d² di una cella dove le grandezze sono ben scalate, dà uno scarto di 10⁻¹¹ in acqua e in aria. Il controllo su d² è stato **aggiunto dopo** aver visto il rosso. Il rosso originale resta in elenco.
2. **Due toppe libere nel gradiente (68° invece di > 150°).** L'attesa scritta prima era sbagliata nella direzione, non solo nel numero.
   - Per conoscere la *direzione* del gradiente bisogna misurare le sue componenti perpendicolari. Una base *lungo* il gradiente ne misura solo il modulo. La legge mette quindi la base **perpendicolare** al gradiente (coseno 0,0007), come fa con le orecchie rispetto alla sorgente.
   - La separazione si ferma a 68°, e non a 180°, perché le due toppe salgono insieme verso la concentrazione più alta, dove contano più molecole.
   - Il risultato è di fisica, non un difetto. La soglia era però fissata male e resta rossa.

### Cambiamenti fatti dopo il primo giro (da dichiarare)
- La lamina **senza gas** dava rigidezza infinita: l'errore saltava in modo discontinuo appena ψM > 0 (scarto delle derivate 10¹²). Ora dietro la lamina c'è la cedevolezza del gas più quella, piccolissima, del liquido (B = 2,2 GPa). È fisica più giusta, non una taratura, ma è stata introdotta dopo aver visto il rosso.
- Nella prova delle derivate: in ψ = 0 si usa la differenza centrale (le formule valgono anche sotto zero), e in ψ si applica l'estrapolazione di Richardson con passi 10⁻⁴ e 2·10⁻⁴. Nessuna soglia è stata cambiata.

## Che cosa dicono i controlli a posteriori (non sono regole del corpo)
- **E. coli** non ha bisogno di due «narici»: con 2 µm di corpo e 20 µm/s, il percorso dà 33 volte l'informazione dello spazio. Anche nuotare per contare più molecole non serve (Pe ≈ 0,1). È quanto avevano concluso Berg e Purcell.
- **Ciò che vale per E. coli non vale in grande.** Un'antennula che batte a pochi cm/s conta più di 4 volte le molecole di una ferma: per un animale grande la legge rende utile muovere l'acqua sulla pelle sensoriale.
- **Orecchie.** La legge preferisce sempre la base più lunga che il corpo permette, perpendicolare alla sorgente. Due celle lasciate libere sulla testa di un barbagianni finiscono agli antipodi: 45,0 mm, contro una testa di 44–45 mm.
- **La «distanza minima fra le orecchie»** non è scritta da nessuna parte: è δt·c/Δθ. Con δt tra 8 e 20 µs e la testa di 45 mm, l'angolo previsto per il barbagianni è 3,5–8,6°; quello misurato, 4,9°.
- **In acqua**, con c = 1482 m/s, le differenze di tempo su un corpo di centimetri sono di decine di ns. La direzione allora deve venire dall'asse delle celle con deposito denso (il termine u), non dalla separazione. Che succeda va visto nell'ottimizzatore.
- **I limiti fisici non spiegano le soglie misurate.**
  - Uomo: il rumore termico dell'aria sta 41 dB sotto la soglia.
  - Passera di mare: alla sua soglia il limite termico più quello dei canali darebbe d' fino a 200.
  - Le soglie vere sono decise da rumori interni (nervi, canali, rumore del corpo) che qui sono solo in banda. La legge dà un **pavimento**, non la soglia.

## Limiti dichiarati
- **Olfatto.**
  - Il campo è localmente esponenziale. Il pennacchio turbolento e intermittente, che decide molto del fiutare vero (Gardiner e Atema 2010 [R]), non c'è.
  - La toppa è un disco. Sherwood e Berg–Purcell sono presi dalla sfera.
  - L'adattamento e la memoria del confronto nel tempo sono ideali (Fisher lungo tutto il percorso).
- **Udito.**
  - L'onda è piana e lontana: mancano il campo vicino e il moto delle particelle vicino alla sorgente, che per i pesci conta.
  - Il corpo è una sfera libera (β).
  - Nessuna diffrazione attorno alla testa: la pendenza dell'ITD del barbagianni esce 2,29 µs/° contro 2,5–4.
  - Nessun guadagno attivo delle cellule ciliate (amplificatore cocleare) e nessuna catena di ossicini: il trasformatore è solo una formula di controllo.
  - Le differenze di livello fra le orecchie (ILD) non sono contate.
- **Prior.** Varianza 1 (in unità della scala del gradiente, o rad² per l'udito): impedisce che la matrice diventi singolare con poche celle. Domina s² quando le celle sono poche, come nella prova delle derivate.
- **Bande senza misura diretta.**
  - σR, vCellula, z, Nch, τ, σN, frequenza degli impulsi e potenza del tessuto sono in banda e [R].
  - Il gradiente di Mao et al. non è riportato: la banda 1/1,5–1/0,15 mm⁻¹ è ricavata dalla geometria del canale.
  - Per questo la prova su E. coli è **debole**: anche a 3,2 pM il caso favorevole dà SNR 0,7.
- **Fonti lette e ricordate.**
  - [Va] Denk et al. 1989 e Karlsen 1992 sono stati letti solo nel riassunto, Krumm et al. 2019 nel testo, Mao et al. 2003 nel testo (per il canale).
  - [R] Aibara et al. 2001: i valori di guadagno a 1 kHz non sono stati letti; la banda 20–25 dB è ricordata.
  - [R] Anche le altre voci sono ricordate: Mills 1958, Feddersen 1957, Woodworth, Klumpp e Eady 1956, Clift et al. 1978, Endres e Wingreen 2008, Li e Hazelbauer 2004, Koehl et al. 2001, Howard e Hudspeth 1988, Köppl 1997, Mellen 1952.
- **Prossimo passo.** Inserire `olfatto` e `udito` nell'ottimizzatore di `creatura.js`, con un campo chimico o sonoro e un beneficio dell'informazione (per esempio: prede trovate prima). Poi guardare se e dove compaiono quote sensoriali, depositi densi e cavità di gas.
