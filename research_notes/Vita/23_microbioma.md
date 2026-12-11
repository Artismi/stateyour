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

## 5. Prossimo

- Dormienza.
- Mucillagine e pool veloce degli essudati.
- Aggregati e macropori, per avere l'aria.
- Virus (10⁸–10⁹ per g).
- Altri luoghi: mare, sedimento, intestino, foglia.
- Dal campione alle molecole: ogni batterio porta al visore molecolare del batterio, la radice al visore della cellula vegetale.
