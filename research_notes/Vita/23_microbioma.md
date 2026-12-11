# 23. Il microbioma di un luogo della Terra

Richiesta: in un indirizzo di stateyour ci deve essere tutto, ed è tutto pieno. Il luogo deve produrre da sé, in modo procedurale:
- batteri e archei;
- funghi, protisti e animali (nematodi);
- piante (radici, peli radicali);
- nutrienti e substrati.

Codice:
- `src/vita/microbioma.js` per i conteggi e la chimica;
- `strumenti/suolo3d.mjs` e `vista_suolo.modello.html` per il campione 3D;
- `test/test_vita_microbioma.mjs` per il test.

## 1. Dal luogo ai conteggi (`microbioma(luogo)`)

Il luogo dà:
- il carbonio che entra nel suolo;
- la temperatura e il pH;
- l'aria del suolo;
- l'acqua dei pori;
- la tessitura;
- gli aggregati.

Il primo luogo è un prato temperato, franco, primi 20 cm (`SUOLO_PRATO`). Ogni numero porta il segno [R] o [L].

1. **Ossigeno.** L'ossigeno negli aggregati segue la sfera con consumo uniforme, come in ecosistemi.js. Il nucleo diventa anossico oltre r_c = √(6DC_s/M). La frazione anossica è la media su una lognormale delle dimensioni (Six et al. 2004). Il consumo è concentrato nei frammenti organici, cioè i punti caldi.
2. **Scala redox.** È l'ordine dell'energia, non un elenco:
   - nell'ossico, aerobi sullo zucchero;
   - nell'anossico, prima fermentatori (acetato e H₂);
   - poi denitrificanti (quanto nitrato arriva);
   - poi ferro-riduttori (quanto Fe(III) si rinnova);
   - poi solfato-riduttori (quanto solfato arriva);
   - il resto ai metanogeni.
   - I nitrificanti vivono dell'azoto minerale (C/C:N); i metanotrofi del metano assorbito dall'aria.
3. **Biomassa di ogni gilda.** X = P/(m + d·D), con P = J·(−ΔG). ΔG viene dalle tavole NBS con le attività del luogo; D e m da Heijnen (organismi.js); d è il ricambio [R].
4. **Cellule.** Le cellule sono X diviso il carbonio per cellula. Il carbonio viene dal volume della forma tipica della gilda: C = 0,12·V^0,72 pg (Norland et al. 1987).
5. **Funghi.** Hanno la lignocellulosa.
6. **Protisti e nematodi.** Vivono della mortalità dei batteri, cioè della predazione.
7. **Radici.** Ricevono metà dell'ingresso di carbonio. La densità di lunghezza viene dal carbonio per cm di radice e dalla durata della radice.
8. **Rizosfera.** Gli essudati diffondono e sono consumati: il profilo attorno al cilindro va come K₀(r/L), con L = √(D_s/k). Sul rizoplano il consumo è q·K₀(a/L)/(2π·a·L·K₁(a/L)).

## 2. Risultati per il prato (test con le bande della letteratura)

| Grandezza | Risultato | Banda |
|---|---|---|
| batteri | 7,4·10⁸ per g | 10⁸–10¹⁰ (Whitman 1998) |
| ife | 78 m/g | 1–1000 |
| protisti | 6,8·10⁵ per g | 10³–10⁶ |
| nematodi | 208 per g | 1–300 |
| radici | 15,7 cm/cm³ | 1–30 |

Altri risultati:
- **Frazione anossica:** 0,04%; con l'aria del suolo a 0,002 bar di O₂ sale all'1,1%. I metanogeni sono rari in un suolo ossico (prova).
- **Gilde:** gli aerobi sono il 98%, poi nitrosanti, nitratanti, metanotrofi. Gli anaerobi stanno nei punti caldi anossici.

## 3. Ciò che non torna (da non nascondere)

- **Biomassa microbica:** 75 µg C/g contro 200–1000 misurati. Il mantenimento di Heijnen è quello delle cellule attive; nel suolo la maggior parte delle cellule è dormiente e spende molto meno (Price e Sowers 2004 [R]). Manca la dormienza.
- **Rizoplano/suolo:** 1,3 contro 2–20 misurati. Con un'emivita degli zuccheri di 2 ore la rizosfera è larga 0,8 mm e diluita. Gli zuccheri del pool veloce hanno emivite di minuti (Jones et al. [R]). Manca anche la mucillagine (cellule sfaldate e mucigel).
- **Acqua nel campione 3D:** 49% del volume contro il 30% del luogo. L'apertura capillare a −10 kPa (r = 14 µm) drena solo pori più larghi. Un impaccamento casuale di limo e sabbia non ne ha: mancano gli aggregati e i macropori fra di essi.
- **Nematodi:** 208 per g è al bordo alto della banda.

## 4. Il campione 3D (`strumenti/suolo3d.mjs`)

È un campione di 200×120×50 µm sul fianco della radice più vicina all'indirizzo. Una radice c'è sempre entro circa 1,4 mm, la distanza media che viene dalla densità di lunghezza.

1. **Granelli.** Le dimensioni sono log-uniformi nelle classi USDA di sabbia e limo, con le frazioni della tessitura. L'inserimento è casuale e senza sovrapposizioni, dal più grande, fino al solido 1 − porosità (risultato: 51% contro 50%). Minerali: quarzo, feldspato e mica, questa schiacciata.
2. **Argilla.** È un rivestimento di spessore uguale al volume d'argilla diviso la superficie dei granelli (2,4 µm).
3. **Acqua.** È il complemento dell'apertura morfologica dei pori con sfere di raggio 2σ/|ψ| (Young–Laplace). Si calcola con la trasformata della distanza esatta di Felzenszwalb e Huttenlocher su una griglia di 1 µm. Nel visore è trasparente e tinge d'azzurro per lo spessore attraversato.
4. **Batteri.**
   - Il numero per gilda è cellule per g sul rizoplano × grammi del campione (Poisson).
   - Stanno in microcolonie di taglia geometrica con media 6 [R], sulle superfici bagnate.
   - Gli aerobi vanno dove l'aria è vicina, gli anaerobi nelle sacche d'acqua più lontane dall'aria.
   - Risultato: 1378 batteri.
5. **Ife.** La lunghezza è la densità × grammi (122 µm). Il cammino è persistente (P = 100 µm) e aggira i granelli.
6. **Radice.**
   - Epidermide di cellule allungate e corteccia, con le pareti come bordi di Voronoi: sono cellule vegetali, tagliate al piano.
   - Peli radicali con Poisson a 60 per mm².
7. **Protisti e nematodi.** Il numero è Poisson dall'atteso: 1,06 protisti e 0,0003 nematodi; in questo campione ne sono usciti 0 e 0. Il frammento organico è uscito 0 su 2,7 attesi (probabilità 7%).

## 5. Dormienza, essudati, virus, aggregati, altri luoghi

Bande fissate nel test prima di scrivere il codice (commit separato).

1. **Dormienza.** La cellula è attiva per una frazione a del tempo [R: Lennon e Jones 2011, a ≈ 0,15 nel suolo]. Nel resto del tempo paga solo la sopravvivenza s·m, con s = 0,01 [R: Price e Sowers 2004]. Il bilancio di Heijnen diventa X = P/(a·(m + ricambio·D) + (1 − a)·s·m). La mortalità che nutre protisti, nematodi e virus è solo quella delle cellule attive.
   - Risultato: batteri 4,8·10⁹/g e biomassa 228 µg C/g, contro la banda 100–2000 (prima erano 7,4·10⁸ e 75).
2. **Essudati in tre parti.**
   - Pozza veloce: 60% del diffusibile, emivita 15 min [R: Jones et al. 2009]; larghezza 0,3 mm.
   - Pozza lenta: emivita 2 h; larghezza 0,8 mm.
   - Mucillagine: 40% degli essudati [R/L]; non diffonde e si consuma in uno strato di 30 µm [R: McCully 1999; Carminati 2010].
   - Sul rizoplano le cellule sono attive per a = 0,4 [R].
   - Risultato: rizoplano/suolo 4,3, contro la banda 2–20 (prima 1,3).
3. **Virus.** Virioni liberi = lisi × scoppio ÷ decadimento. La lisi è la quota della mortalità non mangiata (0,3 nel suolo). Scoppio 30 e emivita 2 giorni [R: Williamson et al. 2017].
   - Suolo: 9·10⁸ per g, 0,2 per batterio (banda 10⁷–10¹⁰).
4. **Scala redox comune** (`scalaRedox`). Il nitrato per i denitrificanti nasce dai nitrificanti nella parte ossica e si ripartisce col volume anossico: Nmin·(1 − f)·f. Prima era Nmin·f, che contava come nitrato anche l'azoto che nell'anossico non si nitrifica.
5. **Altri luoghi** (`microbiomaLuogo(nome)`, `LUOGHI`). Stessa fisica, unità del luogo.

| luogo | cellule | banda [R] | virus | banda [R] | gilda prima |
|---|---|---|---|---|---|
| mare, strato rimescolato | 6,2·10⁶/mL | 10⁵–10⁷ | 8,4·10⁶ (1,4 per cellula) | 10⁶–10⁸ | aerobi |
| sedimento costiero | 2,7·10⁹/cm³ | 10⁸–10¹⁰ | 8,7·10⁸ | 10⁸–10¹⁰ | aerobi; poi fermentatori, ferro, denitrificanti, solfato |
| colon umano | 9,2·10¹⁰/g | 10¹⁰–10¹² | 6,8·10¹⁰ | 10⁸–10¹¹ | fermentatori |
| foglia di fagiolo | **2,7·10⁷/cm²** | 10⁴–10⁷ | 1,2·10⁶ | 10³–10⁷ | aerobi |

   - **Sedimento.** L'ossigeno entra per z = √(2·D·Cₛ/M) = 6,4 mm. La sostanza organica decade come e^(−z/λ) con λ = 2 cm, quindi il 72% della mineralizzazione è anossica. Il solfato dell'acqua di mare è in eccesso, e i metanogeni restano a zero perché il solfato viene prima nella scala.
   - **Intestino.** È tutto anossico. Il 95% degli acidi grassi va all'ospite. Il lavaggio (transito di 1,5 giorni) toglie cellule e virus.

## 6. Ciò che ancora non torna

- **Foglia: 2,7·10⁷ cellule per cm², fuori banda.** Il test fallisce e la banda non si allarga. L'ingresso di zucchero, 0,08 µg cm⁻² al giorno, è libero: 2,5 µg per foglia [R: Mercier e Lindow 2000], supposti rinnovati ogni giorno [L]. Probabilmente è troppo, oppure manca che la foglia sia asciutta e lo zucchero irraggiungibile per la gran parte del tempo. Servono misure di flusso, non di scorta.
- **Sedimento.** Gli aerobi superano i solfato-riduttori in cellule (1,8·10⁹ contro 8·10⁷), perché a parità di carbonio la respirazione aerobica regge più biomassa. Nei sedimenti costieri la riduzione del solfato fa circa metà della mineralizzazione [R: Jørgensen 1982]. I conteggi però sono di cellule, non di flussi: va confrontato con le misure FISH.
- **Campione 3D.**
  - Con i microaggregati compare l'aria. L'acqua scende al 14% contro il 30% del luogo: prima era 49%, ora è troppo poca.
  - I grumi sono piccoli (Ø 55–90 µm, 5 nel campione) perché il campione è spesso solo 50 µm. Il limo inserito a caso nei grumi non arriva a riempirli, quindi il solido è 46% e non 50%.
  - Serve un impaccamento più denso dentro i grumi, o un campione più spesso.
- **Batteri nel campione: 31.539** (prima 1378), tutti piazzati senza compenetrarsi. Le colonie crescono di fianco all'ultima cellula e restano in acqua. L'85% dorme, ma nel visore dormienti e attivi sono uguali.

## 8. La varietà: specie, forme, stati (`src/vita/specie.js`)

Una gilda non è più una cellula ripetuta.

- **Quante specie.** S = α·ln(1 + N/α) (serie di Fisher), con α = 300 [R: Curtis et al. 2002, 10²–10³]. Per gli aerobi del prato: 4966 specie per grammo (banda 10³–5·10⁴ [R: Roesch 2007]).
- **Abbondanze.** Lognormali con σ = 2. La specie più comune fa il 5,4%.
- **Tratti dal seme di ogni specie.**
  - Phylum, secondo le quote delle sequenze nei suoli [R: Delgado-Baquerizo et al. 2018]. Le gilde specialiste hanno i loro generi: Nitrosospira e Nitrososphaera; Nitrospira e Nitrobacter; Methylocystis; Clostridium; Geobacter; Desulfovibrio; Methanosarcina e Methanothrix.
  - Genere e nome di ceppo.
  - Forma, dal repertorio del phylum: bastoncello, cocco, vibrione, spirillo, filamento, peduncolato, sarcina, lobato.
  - Taglia lognormale attorno alla forma.
  - Se fa spore.
- **Cellule.**
  - Le attive hanno la lunghezza del ciclo cellulare, L₀·2^a con a distribuito come 2^(−a) [R: Powell 1956].
  - Le dormienti (85%) diventano nane e arrotondate; chi fa spore dorme da spora.
  - Le colonie sono cloni. I filamenti crescono in fila.
- **Campione.** 1469 specie su 31.539 cellule. Le più comuni: un filamentoso dei Chloroflexi, una Burkholderia, un Herpetosiphon, un Caulobacter vibrioide. 28.399 cellule dormono, di cui 2066 come spore.
- **Visore.** Ogni specie ha una tinta vicina a quella della sua gilda. Le dormienti sono spente, le spore chiare e rifrangenti. Vibrioni curvi, spirilli a elica, sarcine a pacchetto, peduncolati con lo stelo.
- **Minerali.** Si aggiungono l'orneblenda (prismi scuri) e la goethite (noduli) [R: Allen e Hajek 1989].
- **Sostanza organica.** Frammenti da 3 a 150 µm, con lo stesso volume per ogni ottava di taglia: i piccoli sono i più numerosi (23 nel campione).
- **Ife.** Ognuna ha il diametro della sua specie e ramifica ogni ≈ 60 µm [R: Trinci 1974]. Le punte che finiscono nell'aria portano catene di conidi.

**Non torna:** le specie grandi danno cellule dormienti fino a 0,76 µm, contro la banda di 0,3–0,6 µm fissata prima [R: Bakken e Olsen 1987]. La regola di rimpicciolimento (diametro × 0,55–0,7) non basta per le cellule grandi. Le cellule ultramicroscopiche (Morita) fanno pensare a un minimo vitale più che a un fattore. Il test fallisce e la banda resta.

## 9. Il campione in ogni contesto (`src/camera/campione.js`)

Il visore del campione (`strumenti/suolo3d.mjs --luogo=prato|pianeta`) non sa più niente di prati: legge un contesto.

- **Prato.** Il luogo di microbioma.js, con la vita.
- **Pianeta.** Il punto di terra di un pianeta qualunque, dal padre del suolo di suolo.js.
  - La roccia di quel pianeta, con i minerali della sua crosta.
  - La granulometria dopo l'alterazione, cioè i cristalli che resistono e la caolinite che lasciano i feldspati.
  - La porosità dell'impacchettamento.
  - La parte dei pori piena d'acqua θ. Il raggio capillare viene dall'inversione di `saturazione`.
  - La temperatura (sotto 0 °C i pori sono di ghiaccio) e l'aria del pianeta, o il vuoto.
  - Il campione ha la taglia dei suoi granelli: lato = 3·d84, fra 0,2 e 3 mm. La scatola è sempre larga 2000 unità del visore, così le grane del disegno restano giuste.
  - I minerali hanno il loro abito: granulo, lamina, prisma, cubo o romboedro, ottaedro.
  - I microaggregati ci sono solo con la vita, perché li tengono insieme ife, radici e mucillagini [R: Six et al. 2004].
  - La vita c'è solo se il ramo dell'abiogenesi del pianeta è deciso (vita.js); finché è ignoto il campione non ha cellule e lo dice.
- **Primo pianeta col mare del catalogo** (cosmo 1, galassia 0, stella 1, pianeta 2; punto −34,22°, 27,76°): suolo su granito spesso 1,5 m, 11 °C, 1961 mm di pioggia. Granelli di quarzo, plagioclasio, pirosseno, ematite e feldspato potassico di ≈ 3 mm, con 67 µm di caolinite attorno; i pori sono saturi. Immagini 44 e 45.
- **Manca ancora.**
  - La roccia nuda: dove il suolo è più sottile di 1 mm il contesto la descrive, ma il visore non la disegna ancora (cristalli intrecciati e crepe).
  - Il mare e i laghi, dove `padreSuolo` dà null.
  - Le salamoie, i sali, i gas sciolti, i ghiacci d'altri volatili.
  - Nel campione del pianeta il solido è 64% contro l'84%: con 8 granelli da 3 mm in una scatola di 3 mm l'inserimento casuale non impacca, e l'argilla del rivestimento non si conta nel solido.

## 10. La vita sui pianeti del catalogo: i rami (`vitaDelSuolo`, campione.js)

- **Rami.** La vita la aprono i rami dell'indirizzo (vita.js), con peso ignoto:
  - `vita/abiogenesi` del pianeta;
  - `vita/eucarioti`, che porta protisti e nematodi e richiede ossigeno sopra lo 0,01 bar [R: Mills 2014];
  - nessun ramo apre ancora le piante.
  - Senza rami il campione è solo minerale. CLI: `--luogo=pianeta --rami=abiogenesi,eucarioti`.
- **Suolo senza piante.** C'è una crosta fototrofa alla superficie, e sotto chi vive di quello che produce.
  - La NPP è quella del tappeto di profili.js (la stessa via di vita.js), alla luce media del punto I = L★/(16π·a²)·(1 − albedo), per la parte dell'anno senza gelo.
  - Lo spessore del tappeto è la biomassa che la luce regge (tappeti.js) divisa per la densità di carbonio del tappeto.
  - Senza radici e senza lignina non c'è rizosfera, non ci sono funghi e non ci sono frammenti vegetali.
- **L'aria del pianeta decide la chimica.**
  - Il primo pianeta col mare ha N₂ 98%, CO₂ 1% e niente ossigeno. La crosta è quindi di batteri porpora e verdi (Rhodopseudomonas, Chromatium, Chloroflexus), anossigenica.
  - Tutta la respirazione è anossica: aerobi, nitrificanti e metanotrofi sono zero. Fermentatori 8·10⁸/g, metanogeni 1,4·10⁸/g, ferro-riduttori, solfato-riduttori.
  - NPP 1262 g C m⁻² l'anno, tappeto di 27 mm, fototrofi 7,7·10¹⁰/g (15% del volume), virus 6·10⁸/g.
- **La finestra (`--finestra=2e-4`).** Il campione da 3 mm avrebbe 10⁸ cellule, troppe da disegnare. Allora si sceglie un punto della superficie dei granelli bagnata vicino al taglio e si ingrandisce di ×15 sugli stessi granelli: la finestra è condizionata dal campione grande, non riestratta.
  - Nella finestra da 200 µm: 212.378 batteri di 2407 specie (immagini 46 e 47).
  - Nel tappeto i fototrofi stanno nella matrice, in tutto il volume bagnato, non solo sulle superfici.
- **Test** `test/test_vita_campione.mjs`, regole fissate prima:
  - senza ramo nessuna cellula;
  - senz'ossigeno niente aerobi, e i fermentatori sono la gilda prima;
  - la crosta non supera la porosità;
  - il risultato è deterministico.
  - Passa.
- **La parte bagnata dell'anno (`frazioneBagnata`).**
  - La crosta lavora solo da bagnata. Piogge di 10 mm [R], N = pioggia/10 mm; ognuna bagna finché l'acqua tenuta dal tappeto (spessore × porosità, al più 10 mm) evapora alla Priestley–Taylor, con Rn = I/2 [L].
  - f = min(1, N·t/anno); suolo saturo (θ ≥ 0,99) sempre bagnato. La NPP è moltiplicata per f.
  - Deserto (100 mm, 25 °C): 6,7% dell'anno, nella banda 1–30% fissata prima.
- **L'aria col ramo `vita/fotosintesi_ossigenica`.** L'O₂ è lo stato stazionario di atmosfera.js (Claire et al. 2006, flussi nominali) diviso 1,8·10⁸ Tmol/bar: 0,206 bar. La crosta diventa di cianobatteri e gli aerobi compaiono (2·10¹⁰/g).
- **Non torna.**
  - Il punto di prova del pianeta 2 ha suolo saturo e 1,96 m di pioggia: bagnato tutto l'anno, così la NPP resta 1262 g C m⁻² (1721 coi cianobatteri). Sopra le croste vere (10–400 [R: Belnap 2003]): lì la luce e il carbonio, non l'acqua, dovrebbero limitare, e il profilo non lo fa abbastanza.
  - L'ossigeno usa i flussi nominali della Terra, non quelli del pianeta (vulcani, seppellimento), e lo stato stazionario, non il tempo dall'apertura del ramo.

## 11. Le piante (`nppPiante`, ramo `vita/piante`)

- **Quando.** Il ramo `vita/piante` del pianeta conta solo con gli eucarioti e con l'ossigeno sopra 0,01 bar [R: le piante di terra vengono dopo l'ossigenazione, Lenton et al. 2016]. Senza ossigeno il ramo non fa nulla (provato).
- **Quanto producono.** Modello di Miami [R: Lieth 1975], in materia secca: min(3000/(1+e^(1,315−0,119·T)), 3000·(1−e^(−0,000664·P))) g m⁻² l'anno, carbonio 0,475 [R]. Non più di quanto regge la luce: ε·PAR, PAR = 0,45·I [R: Monteith 1977], ε = 0,5 g C/MJ [R: Running et al. 2004].
- **Il suolo sotto.** L'ingresso di carbonio è la NPP; radici, lignina, C:N della lettiera e rizosfera sono quelli del prato (microbioma.js). La crosta sparisce (ombra e lettiera).
- **Pianeta 2** (con ossigeno 0,206 bar, 11 °C, 1961 mm): NPP 728 g C m⁻² l'anno, limitata dalla temperatura; radici 28,6 cm/cm³, rizosfera ×2,8, batteri 4,4·10⁹/g.
- **Nel campione 3D.** Sul pianeta (campione di mm) la radice attraversa il campione a metà e il taglio la sega di fianco; i peli radicali sono Poisson su tutta la superficie della radice, tenuti quelli nella scatola. La finestra di 200 µm si apre sul rizoplano. Le misure della radice nel visore (cellule della corteccia, peli Ø 10 µm a passi di 2,5 µm) erano in unità del prato: ora scalano con U. Il biofilm del rizoplano mette fino a ~150 cocci in una cella di 2 µm: il visore ne legge ora 192.
- **Immagini.** `immagini/48_pianeta_piante.png` e `49_pianeta_piante_radice.png` (campione da 3 mm: radice, peli, ife), `50_pianeta_piante_finestra.png` e `51_pianeta_piante_vicino.png` (finestra di 200 µm sul rizoplano: 22566 batteri, 1499 specie, il film sulla radice).
- **Non torna.**
  - Miami è tarato sulla Terra: non vede la CO₂, lo spettro della stella, la gravità. Il limite della luce è l'unico aggancio al pianeta.
- **La forma dal clima (`formaVegetazione`).** Holdridge (1967): biotemperatura Tb (la media annua, sotto zero conta zero) e PET = 58,93·Tb mm. Tb < 3 °C tundra; PET/P < 1 foresta (conifere sotto 6 °C); 1–2 prateria; 2–4 arbusteto; ≥ 4 deserto. Ogni forma ha la sua quota di radici, lignina, C:N della lettiera e pH [R: Gill e Jackson 2000; McGroddy et al. 2004].
  - Pianeta 2: foresta di latifoglie (PET/P 0,33), lettiera C:N 55, radici 17 cm/cm³, rizosfera ×3,7, batteri 3,1·10⁹/g.
  - Una regola sbagliata, corretta: la prima stesura del test chiedeva prateria a 12 °C e 800 mm, ma per Holdridge (e in natura, Europa occidentale) è foresta. Il punto è diventato 18 °C e 600 mm (prateria, PET/P 1,77). La banda non è stata allargata: era sbagliato il punto.
  - Biotemperatura dalla media annua: senza stagioni un clima con inverni gelidi e estati calde sembra temperato.

## 12. Gli altri luoghi in 3D (`contestoLuogo`, campione.js; `--luogo=sedimento|intestino|mare`)

- **Stessa costruzione del suolo.** I LUOGHI di microbioma.js diventano contesti con granelli, acqua e vita, e suolo3d.mjs li costruisce con le stesse regole. Le cellule per unità (cm³, g, mL) diventano per «grammo» del contesto con la massa dell'unità (1; 1,05 g/cm³ il colon [R]).
- **Sedimento costiero.** Fango saturo, porosità 0,7 [R: 0,6–0,8]; limo 10–63 µm e sabbia fine 63–250 µm di quarzo, feldspato, calcite (gusci) e mica; argilla nel rivestimento. 2,5·10⁹ cellule/cm³, quasi tutte attaccate (95% [R: Schmidt et al. 1998]). In 200 µm: 20 granelli, 2984 batteri.
- **Contenuto del colon.** Frammenti di fibra vegetale 10–300 µm (il 15% del volume [R: Rose et al. 2015]) nel liquido; 9,2·10¹⁰ cellule/g, il 60% sospese [L], le altre sulle fibre; niente ossigeno, niente aerobi.
- **Oceano.** Solo acqua: 6,2·10⁶ cellule/mL, in 200 µm ne cadono 7. Il mare a questa scala è quasi vuoto, e il campione lo mostra.
- **I tassoni del luogo (`TASSONI_LUOGO`, specie.js).**
  - Colon: Bacteroides, Prevotella, Alistipes, Faecalibacterium, Roseburia, Blautia, Bifidobacterium, Akkermansia; Desulfovibrio e Bilophila; Methanobrevibacter [R: Qin et al. 2010; Arumugam et al. 2011].
  - Sedimento: Woeseia, Marinobacter, Lutibacter, Rhodopirellula; Desulfosarcina, Desulfobulbus; Dehalococcoides e Anaerolinea; Nitrosopumilus [R: Dyksma et al. 2016; Hoshino et al. 2020].
  - Mare: Pelagibacter (SAR11, 0,1–0,25 µm: «taglia» 0,35), Roseobacter, Polaribacter, SAR86, Prochlorococcus e Synechococcus; Nitrosopumilus [R: Giovannoni 2017; Sunagawa et al. 2015].
  - Dove un luogo non ha tassoni per una gilda restano quelli del suolo (per esempio i denitrificanti del sedimento).
- **Immagini.** `immagini/52_sedimento_campione.png`, `53_sedimento_vicino.png` (20 granelli rivestiti, 2984 batteri di 413 specie, colonie sulle superfici); `54_intestino_campione.png`, `55_intestino_vicino.png` (90 927 batteri di 3537 specie, quasi tutti fermentatori, sospesi e sulle fibre); `56_mare_campione.png`, `57_mare_vicino.png` (7 cellule in 1,2 nL).
  - Nel colon ne sono stati piazzati 90 927 su ~115 000 attesi: il generatore si ferma dopo 20 000 tentativi falliti per gilda (le superfici delle fibre si riempiono). Il conto vero è quello di microbioma.js.
- **Prova:** `test/test_vita_luoghi3d.mjs` (regole fissate prima): saturi, conti coerenti, niente aerobi nel colon e solo generi del colon, Pelagibacter fra i primi 20 aerobi del mare e sotto 0,3 µm. Passa.
- **Non torna.**
  - Il campione di sedimento sta in superficie (ossigeno fino a 6,4 mm): la zona anossica sotto non è un campione suo.
  - Nel colon mancano la parete (epitelio, muco), le bolle di gas, i protisti e i lieviti; nel sedimento i diatomee, i foraminiferi e la meiofauna; nel mare il fitoplancton eucariote e la neve marina.
  - I virus si contano ma non si disegnano.

## 13. Il dettaglio dei luoghi: virus, oggetti, parete, neve marina

- **Virus in ogni campione.** Poisson di (virus per grammo × grammi), capsidi di 50–90 nm con o senza coda [R: Ackermann 2007]. Sono puntini anche alla scala di 50 µm: è la loro taglia. Il visore ora avanza a passi più corti (0,015 µm vicino) per non saltarli.
- **Oggetti del luogo (`C.oggetti`).** Ognuno ha nome, taglia (log-uniforme fra d₁ e d₂), conto (per grammo, o quota di volume) e posto (nell'acqua o adagiato su una superficie, l'asse corto lungo la normale). Quelli solidi sono superfici per le colonie: i batteri crescono su diatomee, gel e amido.
  - Sedimento: diatomee pennate 10⁶/cm³ [R: MacIntyre et al. 1996], frustuli vuoti [L], detrito organico 3% del volume [R: Burdige 2007]. In 200 µm: 1 diatomea, 34 frammenti, 1015 virus.
  - Colon: amido resistente 1% del volume [R: Cummings et al. 1996], gocce di grasso 0,5% [R], cellule epiteliali sfaldate 10⁵/g [L], lieviti 10⁵/g [R: Hallen-Adams e Suhr 2017], bolle di gas 2% [L]; virus 4× più fitti nel muco [R: Barr et al. 2013].
  - Mare aperto: Synechococcus 10⁴/mL, picoeucarioti 3·10³/mL [R: Partensky et al. 1999; Vaulot et al. 2008], diatomee 10/mL. In 1,2 nL l'attesa è 0,01: non ce n'è nessuna, e il campione lo dice.
- **La parete del colon.** Epitelio a 10 µm dal bordo, con le bocche delle cripte (Ø 50 µm ogni 80 µm [R: Potten 1998]) e la trama delle cellule (≈ 7 µm). Sopra, 50 µm di muco interno [R: Johansson et al. 2008], verdino nel visore, dove non entra nessun batterio ma i fagi sì. Poi il lume.
- **La neve marina (`--luogo=neve`).** Il campione è preso dentro un fiocco, come la finestra sul rizoplano.
  - Batteri 10⁹/mL [R: Simon et al. 2002], 161 volte l'acqua intorno, coi generi del mare; il 60% attivi [R].
  - Lamine di TEP 15–70 µm [R: Passow 2002], diatomee pennate e centriche 1,5·10⁶/mL ciascuna [R: Alldredge e Gotschalk 1989], frustuli vuoti, pellet fecali, Synechococcus, flagellati e ciliati [R: Caron et al. 1986], virus 10¹⁰/mL [R: Proctor e Fuhrman 1991].
  - In 200 µm: 26 lamine di gel, 4 diatomee, 1235 batteri di 212 specie (molti sulle lamine), 11 891 virus.
- **Un difetto del visore, corretto.** I minerali dal quarto in poi avevano lo stesso codice di materiale dei batteri e prendevano il loro colore (nelle immagini 44–51 del pianeta, feldspato potassico e pirosseno). Ora i batteri hanno codici da 100 in su.
- **Prova:** `test_vita_luoghi3d.mjs` aggiunge le regole 6–9 (neve 10⁸–10⁹/mL e 10–10⁴ volte il mare; muco del colon 20–200 µm; ogni oggetto con nome, taglia e conto; virus del sedimento 10⁸–10¹⁰/cm³). Passa.
- **Gel trasparente.** Il TEP non si colpisce più: il raggio lo attraversa e prende una tinta che cresce con lo spessore attraversato; il muco del colon ha una tinta fibrosa. Batteri e diatomee dentro il gel restano visibili. Immagini 58–59 e 46–51 del pianeta rifatte.
- **Non torna.**
  - Foraminiferi, nematodi e copepodi hanno attese sotto 10⁻³ in 200 µm: non compaiono, e servirebbe un campione da millimetri con le cellule ancora visibili.

## 7. Prossimo

- Dentro i grumi: impaccamento denso del limo e acqua al 30%.
- Foglia: flusso di zuccheri misurato, umettazione.
- Campioni 3D degli altri luoghi (mare, sedimento, intestino, foglia).
- Dal campione alle molecole: ogni batterio porta al visore molecolare del batterio, la radice al visore della cellula vegetale.
