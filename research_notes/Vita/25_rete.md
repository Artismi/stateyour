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
| prede della creatura | 1,46 mg C/m³; R* 0,34 (fabbisogno dalla letteratura, vedi sotto) | prede > R* | passa: vive, margine ×4 |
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

## La creatura nel mare vero: muore di fame, e perché

**Il primo confronto era sbagliato.** Come fabbisogno avevo preso i 3,2·10⁻⁴ W del dossier 24, passo 3, che sono **solo il lavoro del nuoto**. La spesa intera del modello è 10 volte di più. Corretto: la rete accetta ora `creatura: { da }`, con `da` = il riassunto di un calcolo di `creatura()`, e usa la sua spesa (Rl·G) e la sua resa (G/entra).

**Due creature complete** (stirpe 2, griglie 5 e 8, giri 160 e 80, residuo 10⁻¹⁰) con `esperimenti/rete/creatura_nel_mare.mjs`:

| Condizioni | R* | Spesa | Resa | Crociera | Scatto |
|---|---|---|---|---|---|
| modello (25 °C, O₂ 1, μ 1,0 mPa·s) | 2,1·10⁻³ mol C/m³ | 5,4·10⁻⁹ mol C/s | 8,4% | 151 mm/s | 172 |
| mare del pianeta 2 (11 °C, O₂ ×1,27, μ 1,37) | 1,2·10⁻³ | 2,7·10⁻⁹ | 9,8% | 128 mm/s | 151 |

- **Il pianeta conta.** Il freddo dimezza la spesa (il mantenimento scende di quattro volte). L'acqua più viscosa rallenta di un sesto. Il cibo minimo scende del 43%.
- **Coerenza.** Con questi numeri la rete ritrova l'R* del modello entro l'1% (prova 11, passa).
- **Ma la creatura non vive.** Il mare a 11 °C le offre 1,76·10⁻⁴ mol C/m³ di prede: **7 volte meno** di quanto le serve.
- **Le due cause, misurate:**
  - **spesa:** 2,7·10⁻⁹ mol C/s su 1,1·10⁻³ mol C di corpo sono il 21% del corpo al giorno. È alto ma dentro i valori delle larve di pesce, che mangiano il 20–60% del loro peso al giorno [R: Houde 1989];
  - **resa:** il corpo trattiene il 10% di ciò che entra in bocca; il resto scivola via. Un pesce ne assimila il 70% [R: Conover 1966]. Con il 70%, R* sarebbe 1,7·10⁻⁴: la creatura sarebbe al pareggio.
- **Il messaggio per il dossier 24:** è la bocca che perde le prede, non il nuoto né il respiro, a tenere la creatura fuori dal mare vero. Trattenere la preda (denti, gola che si chiude, muco) vale un fattore 7.

## Limiti

- **Stato stazionario e un solo strato.** Nessuna stagione, nessuna fioritura.
- **Doppi conti dichiarati.** I copepodi mangiano anche i protisti: qui la loro presa è solo sulla NPP.
- **La creatura è l'unico predatore della sua taglia**, e la sua potenza non dipende dalla temperatura.
- **Il sedimento non è collegato**: vedi sopra.

# La sandbox: un'isola e il suo mare

- **Pagina:** `esperimenti/rete/sandbox.html`, un solo file che si apre nel browser.
- **Si costruisce** con `node esperimenti/rete/costruisci_sandbox.mjs <esbuild>`.

## Che cosa c'è dentro

- **Il seme.** Il seme s è l's-esimo pianeta del catalogo con mare, venti e aria che circola. Su di esso, una delle sue isole piccole (4–20 celle della mappa, |lat| ≤ 60°), scelta con la serie «sandbox/isola». Il pianeta del seme 5 non ha isole piccole: la pagina usa i semi 1, 2, 3, 4, 6 e 7.
- **La fisica, calcolata prima** (`sandbox_pianeta.mjs`, `sandbox_dati.mjs`, 2–4 minuti per seme):
  - pianeta, superficie, clima, venti ed erosione (`geologia.js`, `meteo.js`);
  - il mare: temperatura, risalita, ghiaccio, fondali (`mare.js`);
  - le tessere fini dell'isola (livello 2);
  - per ogni punto di terra e per ogni gradino dei rami, il suolo, la vita e la vegetazione (`campione.js`);
  - gli animali di terra dell'isola (`fauna.js`), che dipendono da energia e area.
- **La vita del mare, dal vivo nella pagina:**
  - la produzione del plancton (`nppMare`);
  - l'azoto dei fiumi dell'isola: il 15% dell'azoto mineralizzato dalla terra [L dentro Galloway et al. 2004], sparso lungo la costa con scala 20 km [R: Gove et al. 2016];
  - la rete (`reteDelMare`) e il sedimento dove il fondale è sotto i 200 m.
- **La creatura.** La spesa segue Arrhenius fra i due calcoli completi (284 e 298 K). Velocità e presa sono interpolate in linea. La quota di prede trattenute dalla bocca si regola: 10% è la creatura calcolata, 70% un pesce.
- **Comandi:**
  - il seme;
  - il gradino della vita (nessuna, abiogenesi, fotosintesi ossigenica, eucarioti, piante, animali);
  - la bocca della creatura;
  - gli strati da mostrare: aspetto, produzione, batteri, creature, flusso al fondo, temperatura, pioggia.
- **Cliccando un punto** si vede la sua vita. Sulla terra: suolo, clima, piante, batteri per gilda, protisti, funghi, nematodi. Nel mare: plancton, batteri, copepodi, creatura e il suo stomaco, pellet, flusso al fondo, sedimento.

## La produzione del mare (`nppMare`)

- È limitata dal fattore più scarso fra azoto e luce.
- Le fonti di azoto sono quattro:
  - risalita × nitrato del termoclino;
  - diffusione attraverso il termoclino;
  - fissazione sopra 20 °C;
  - fiumi.
- La produzione totale è la nuova divisa per f = 0,25.
- **Prova 12: non passa.** Sul pianeta del seme 1 la mediana è 17 g C m⁻² a⁻¹ (banda 30–300). Dove l'acqua sale arriva a 237, dove scende a 16. Manca il rimescolamento d'inverno, che `mare.js` non calcola: nei giri subtropicali è la fonte d'azoto principale.

## Che cosa si vede

- **Isole deserte.** Le isole dei semi 1 e 6 non hanno pioggia nel modello del clima (su metà delle celle del pianeta 2 piove meno di 84 mm l'anno): restano senza piante e senza animali.
- **Isole con animali.** Sulle isole dei semi 3, 4 e 7 la terra produce (69–169 g C m⁻² a⁻¹) e reggono 12, 32 e 41 specie di animali di terra.
- **La creatura con la sua bocca (10%)** non vive in nessun punto.
- **La creatura con il 70%** vive solo lungo le coste, dove l'azoto dei fiumi dell'isola fa crescere il plancton: è la terra che le dà da mangiare.

## Difetti corretti in corsa

- La temperatura della terra, in kelvin, era stata trattata come gradi: passava a `fauna.js` 580 K e nessun animale nasceva. Corretto, fauna ricalcolata con `rifai_fauna.mjs`.
