# 25 — La rete del mare: dal batterio alla creatura, e ritorno

Data: 11 dicembre 2026.

- **Codice:** `src/vita/rete.js`.
- **Prova:** `test/test_vita_rete.mjs`.
- **Lega** il dossier 23 (microbioma, campioni 3D) e il dossier 24 (la creatura).

## Perché

Finora i due livelli vivevano separati:

- il mare dei batteri aveva un flusso di carbonio fisso (metà della produzione primaria);
- la creatura nuotava in un'acqua a 25 °C, con ossigeno e viscosità fissi, e con cibo misurato solo in rapporto al proprio R*.

Ora ciascuno legge dall'altro ciò che gli serve.

## In salita: dal piccolo al grande

- **La produzione primaria si divide** (oceano aperto, 150 g C m⁻² a⁻¹ in 50 m [R: Field et al. 1998]):
  - 13% sciolto [R: Baines e Pace 1991];
  - 67% mangiato dai protisti [R: Calbet e Landry 2004];
  - 12% mangiato dai copepodi [R: Calbet 2001];
  - il resto muore: l'80% lisato, il 20% in aggregati che affondano [L].
- **Copepodi.** Assimilano il 70% [R: Conover 1966], crescono il 30% di ciò che ingeriscono [R: Straile 1997] e ne sbriciolano il 16% [R: Møller 2005].
- **Sopra i copepodi.** Ogni livello trofico è 10³ volte più pesante [R: Jennings et al. 2002] e riceve il 10% [R: Pauly e Christensen 1995].
  - Biomassa = produzione / crescita specifica.
  - Crescita specifica: g = 0,2 d⁻¹·(M/1 µg C)^−¼·e^{E/k(1/T₀−1/T)} [R: Brown et al. 2004; Hirst e Lampitt 1998].
- **La creatura caccia con le leggi di `creatura.js`.**
  - Volume esplorato: ½π(rd·R₀)²·U. Presa: u²/(u²+Vp²). Preda di raggio rp·R₀ (1,7 mg C, livello trofico 2,7).
  - Fabbisogno: la potenza pagata nel dossier 24, passo 3 (3,2·10⁻⁴ W).
  - R* = fabbisogno / (assimilazione·volume esplorato).
  - Se le prede superano R*, la creatura vive, le riporta a R*, e il suo numero è quello che la crescita delle prede regge: N = g_preda/Q, l'equilibrio di un chemostato.
- **Dal pianeta.** `condizioniCreatura({T, pO2})` dà a `creatura()`:
  - la temperatura;
  - l'ossigeno sciolto (Henry), in parti di VITA.O0;
  - la viscosità dell'acqua di mare [R: Vogel; Sharqawy et al. 2010].

## In discesa: dal grande al piccolo

- **Carbonio sciolto ai batteri.** Viene da essudato, perdite dei protisti (25% [L]), sbriciolato dei copepodi e lisi. Il campione 3D del mare (`contestoLuogo('mare')`) e la neve marina prendono ora il loro microbioma dalla rete.
- **Ammonio.** Ciò che chi mangia assimila e non trattiene come crescita esce come NH₄⁺ (C/N 6,6 il cibo, 5,5 lo zooplancton [R: Walve e Larsson 1999]). Entra nei nitrificanti attraverso il nuovo campo `ammonio` di `microbiomaLuogo`.
- **Pellet fecali.** Un pellet contiene 16 ng C [R: González e Smetacek 1994] e affonda a 100 m/d [R: Turner 2002]. Ne risultano pellet sospesi, che ora compaiono fra gli oggetti del campione del mare, e un flusso verso il fondo (curva di Martin sotto lo strato [R: Martin et al. 1987]).
- **Lo stomaco della creatura è un luogo.** È il 5% del corpo [L], con transito di 4 h [R: Govoni et al. 1986]. Ci entra il 30% non assimilato; l'ossigeno arriva dalla parete (nucleo anossico, `nucleoAnossico`). La sua flora si calcola con `microbiomaLuogo('intestino')` alla temperatura del mare.

## Risultati: oceano aperto, 15 °C, aria di oggi

| Grandezza | Valore | Atteso | Esito |
|---|---|---|---|
| carbonio sciolto ai batteri | 38% della NPP | 30–60% [R: Ducklow 2000] | passa |
| copepodi | 2,2 mg C/m³ | 1–50 [R: Hernández-León e Ikeda 2005] | passa |
| prede della creatura | 1,46 mg C/m³; R* 0,34 | prede > R* | passa: vive, margine ×4 |
| creature | 0,011 per m³ | 10⁻³–1 [R: larve di pesce, Houde 2008] | passa |
| pellet sospesi | 7,8 per L | 0,1–1000 [R: Turner 2002] | passa |
| batteri nello stomaco | 2,1·10⁹ (61% anossico) | 10³–10⁸ [R: Rawls et al. 2004; Nayak 2010] | **non passa** |
| nitrificanti con gli animali | 5,4·10⁴ contro 5,7·10⁴ per mL senza | di più | **non passa** |
| al sedimento della piattaforma (NPP 300, 50 m) | 14 g C m⁻² a⁻¹ | 50–200 [R: Middelburg 2019] | **non passa** |
| ossigeno della creatura sul pianeta | ×1,18; μ 1,23 mPa·s | 0,8–1,3; 1,1–1,3 | passa |
| senza ossigeno né eucarioti | nessuna creatura | nessuna | passa |

I batteri del mare scendono da 6,2·10⁶ a 4,7·10⁶ per mL, perché ricevono il 38% della NPP invece del 50% fisso.

## Che cosa dicono i tre che non passano

- **Lo stomaco è troppo ricco.** Il 30% non assimilato arriva tutto come zucchero: per volume è quanto riceve un colon umano, e si popola come un colon. Nel cibo vero di un pesce gran parte di ciò che non si assimila è refrattario (chitina, cuticole). Manca la quota refrattaria.
- **I copepodi tolgono carbonio ai batteri più di quanto restituiscano in ammonio.**
  - Senza copepodi il fitoplancton non mangiato si lisa e diventa carbonio sciolto.
  - Con i copepodi, una parte cresce, una parte affonda nei pellet.
  - L'ammonio escreto (0,005 NPP/C:N) non compensa il carbonio perso dai batteri (0,012).
  - La previsione era sbagliata, o manca un limite d'azoto per i batteri. Resta da capire quale.
- **La piattaforma non è l'oceano aperto.** La ripartizione del pascolo (67% ai protisti) è quella dell'oceano aperto. Sulle piattaforme dominano diatomee che affondano e il pascolo è più basso. Il sedimento resta col suo flusso del catalogo: non l'ho collegato, perché il numero della rete non regge.

## Un'incoerenza trovata nella creatura

- **Il calcolo.** La creatura è stata calcolata con le condizioni del pianeta (griglia grezza, 40 giri, solo per provare il collegamento).
- **Il risultato.** Il suo R* interno è 0,07–0,12 mol C/m³, cioè circa 1000 volte le prede che il mare le offre (1,2·10⁻⁴ mol C/m³).
  - Con le stesse leggi d'incontro e la sua potenza, la rete trova invece R* = 2,9·10⁻⁵ mol C/m³.
  - Secondo il proprio modello, la creatura morirebbe di fame nel mare vero; secondo la sua spesa di energia, vivrebbe.
- **La causa più probabile.** Il cibo entra in bocca a 1 mm/s (`Ui`) su poche maglie, invece che col volume esplorato a 0,15 m/s.
- **Prossimo passo.** Va chiarito nel modello della creatura (dossier 24) prima di usare il suo R* nella rete.

Calcolo di prova, `creatura('cosmo 1/creatura/2', {fini: [5], giri: [40]})`:

| Condizioni | O₂ | R* | U |
|---|---|---|---|
| modello (25 °C) | 1 | 0,124 | 16 mm/s |
| mare del pianeta 2 (11 °C, 0,206 bar) | 1,27 | 0,074 | 14 mm/s |
| aria povera (0,02 bar) | 0,12 | 0,071 | 9 mm/s |

Sono 40 giri su griglia grezza, lontani dalla convergenza: servono solo a mostrare che le condizioni entrano nel calcolo, non a confrontare i numeri.

## Limiti

- **Stato stazionario e un solo strato.** Nessuna stagione, nessuna fioritura.
- **Doppi conti dichiarati.** I copepodi mangiano anche i protisti: qui la loro presa è solo sulla NPP.
- **La creatura è l'unico predatore della sua taglia**, e la sua potenza non dipende dalla temperatura.
- **Il sedimento non è collegato**: vedi sopra.
