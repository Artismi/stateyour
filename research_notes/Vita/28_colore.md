# 28 — Il colore della pelle: un disegno che nasce da una legge, una necessità che lo giudica

Codice: `src/vita/colore.js`. Prove: `test/test_vita_colore.mjs`, da lanciare con `node strumenti/nodo.cjs test/test_vita_colore.mjs` (circa 80 s).
Immagini di controllo: `strumenti/vita/colore_png.mjs` → `prove/colore/*.png`.
Pressioni di `21_perche.md` a cui risponde:
- «specializzare la pelle: colorare (macchie e strisce da reazione–diffusione di Turing)»;
- «luce: occhi, colori, mimetismo»;
- «predatori: mimetismo».

Il passo era nato con un'altra impostazione. Una correzione di rotta dell'utente l'ha cambiato: **«noi aggiungiamo le necessità e le differenziazioni emergono»**. Da qui due cose:
- Il mimetismo **non sceglie** il disegno. Diventa una **legge locale di necessità** con derivate esatte, da dare a un ottimizzatore del corpo a celle.
- Controombreggiatura e colorazione disruptiva non sono scritte da nessuna parte: o emergono, o non emergono. Thayer, Kiltie e Cuthill restano solo come **controlli**.

## 1. La legge che fa il disegno: reazione–diffusione

### Equazioni e teoria lineare
Il modello è quello di Schnakenberg (1979), nella forma di Murray (*Mathematical Biology II*, cap. 2–3):

  u_t = a − u + u²v + ∇²u,   v_t = b − u²v + d∇²v

Il tempo è misurato in 1/k e la lunghezza in ℓ = √(D_u/k).

La teoria lineare attorno all'equilibrio (u₀ = a + b, v₀ = b/(a + b)²) fornisce tre cose:
- la soglia di Turing d_c;
- la banda di numeri d'onda instabili [k₁², k₂²];
- il k² che cresce più in fretta, e quindi λ* = 2π/k_m.

`lineare()` le calcola tutte in forma chiusa, tranne il massimo, che trova con una ricerca aurea esatta sulla relazione di dispersione.

### Perché Schnakenberg e non un modello «di pesce zebra»
- **Nakamasu et al. 2009** (PNAS 106:8429) hanno misurato i **segni** delle interazioni fra melanofori e xantofori: la rete ha le proprietà di Turing, e gli xantofori agiscono a distanza di almeno mezza striscia (sommario letto [Va]). Non danno però costanti cinetiche o di diffusione in unità fisiche.
- **Kondo e Asai 1995** (Nature 376:765) mostrano che in *Pomacanthus* nuove strisce si inseriscono mentre il pesce cresce, a spaziatura costante. Il loro modello alla Meinhardt usa numeri di modello [R].

Nessuna delle due fonti dà D e k misurati. Usiamo quindi l'attivatore–inibitore più semplice. Le costanti di Murray sono il punto di partenza; il resto sta nel genoma, entro bande.

### Costanti

| costante | valore | banda | fonte |
|---|---|---|---|
| a, b | 0,1; 0,9 | a 0–0,3; b 0,5–2 (dentro lo spazio di Turing) | Murray II §2.4 [R] |
| d = D_v/D_u | genoma | 1–100 | sotto d_c = 8,5676 non c'è disegno (teoria, verificata) |
| ℓ = √(D_u/k) | genoma | 3·10⁻⁵ – 10⁻² m | dai periodi dei mantelli: pesce zebra ~0,5–1 mm, *Pomacanthus* mm–cm, rosette del leopardo 5–10 cm [R]; λ_fisico = λ̂*·ℓ con λ̂* ≈ 12 |
| rumore iniziale | 1 % | — | scelta; viene da `serie(indirizzo, 'vita/colore')`, mai da Math.random |

Integrazione: Eulero esplicito con dt pari a **metà** del limite di stabilità della diffusione 2D, h²/(4·max(1, d)), e 12 celle per lunghezza d'onda. L'errore del laplaciano discreto vale circa 1 % su λ.

### Prove della legge (soglie fissate prima)

| prova | soglia | esito |
|---|---|---|
| periodo misurato contro λ*, d = 1,5 d_c | entro 15 % | **0,891** |
| periodo misurato contro λ*, d = 2 d_c | entro 15 % | **0,881** |
| periodo misurato contro λ*, d = 3 d_c | entro 15 % | **0,864** |
| sotto la soglia (d = 0,9 d_c) | scarto < 10⁻⁴ u₀ | 2·10⁻¹¹ (partenza 6·10⁻³) |
| corpo piccolo (lato 0,25 λ*): nessun modo permesso | uniforme | scarto 10⁻¹⁴ |
| striscia stretta (0,25 λ* × 6 λ*) | bande (< 5 % di varianza dentro le colonne) | 0,00 % |
| corpo largo 6 λ* × 6 λ* | due dimensioni | 94 % e 94 % (macchie) |
| coda che si assottiglia | bande nel tratto stretto, due dimensioni nel largo | 0,0 %; 99 % e 96 % |

Le tre prove di periodo **passano, ma sempre dallo stesso lato**. Il periodo misurato è più corto di λ* dell'11–14 %, e lo scarto cresce con d. È un fatto, non un errore di griglia (che vale ~1 %). Il disegno non lineare (macchie esagonali) si assesta a un k più alto di quello che cresce più in fretta nella teoria lineare.

**La regola di scala di Murray emerge.** Un corpo piccolo resta uniforme. Una coda più stretta di π/k₂ fa bande attraverso l'asse. Un corpo largo fa macchie. In ogni caso il numero di modi instabili è previsto dalla teoria lineare prima di integrare (`modiInstabili`).

Correzioni alle prove, dichiarate:
1. **Misura del «due dimensioni».** Nella prima stesura era scritto «varianza dentro le colonne fra 20 e 80 %». Ma con molti periodi per colonna le macchie danno ~95 %, perché le medie di colonna si annullano. Era un errore di misura, non di soglia. La misura giusta è: varianza dentro le colonne **e** dentro le righe, entrambe sopra il 20 %.
2. **Coda della prima stesura.** Scendeva solo a 0,30 λ*, con il taglio a 0,31 λ*: la parte stretta quasi non c'era. Ora ha un tratto di 7 λ* largo 0,2 λ*.
   - **Limite**: a 12 celle per λ* quel tratto è largo solo 2 celle, quindi la prova delle bande nella coda è debole. Con una griglia più fine sarebbe più forte.
3. **Coda della vista.** Nella prima stesura era larga 0,22 mm, più del taglio (0,12 mm): era un errore del test, ed è stata portata a 0,1 mm.

## 2. La vista: `pelle(indirizzo, parametri, zoom)`

`pelle` è una funzione pura di indirizzo, parametri e zoom (il lato del pixel in metri). Dà la quota di melanofori in ogni punto.
- La quota si ricava dall'attivatore con una rampa lineare. È una **scelta di vista**, dichiarata.
- A zoom basso il valore è la **media esatta** del pigmento nel pixel, non un campione. Si ottiene da una tabella delle somme: per un campo costante a celle l'integrale è bilineare, quindi esatto. Il pixel grosso coincide con la media dei quattro figli entro 2·10⁻¹⁴; un pixel che copre tutto il corpo dà la media.
- Se il corpo è molto più grande di λ* (più di 160 × 160 celle), si integra una piastrella periodica di 8 λ* e la si ripete. Il bordo del corpo conta solo quando la taglia è vicina a λ*, e lì la griglia intera ci sta sempre. **Limite dichiarato.**
- Il regime è riportato ma solo per leggere i risultati: «uniforme», «bande attraverso l'asse lungo», «bande lungo l'asse», «disegno in due dimensioni».

## 3. La necessità: a che distanza ti vede chi ti mangia

### Luce e acqua

| costante | valore | banda | fonte |
|---|---|---|---|
| assorbimento dell'acqua pura | tabella 380–700 nm (0,0204 m⁻¹ a 500 nm) | ±0,0006 m⁻¹ al minimo, qualche % nel rosso | **Pope e Fry 1997**, Appl. Opt. 36:8710, tabella OMLC [Va] |
| diffusione dell'acqua di mare pura | 0,00288 m⁻¹ a 500 nm, ∝ λ^−4,32 | ±10 % | Morel 1974 [R] |
| attenuazione delle particelle c_p | 0,05 m⁻¹ (oceano limpido) | 0 – 1 m⁻¹ (pura – costa torbida) | [R] |
| albedo e retrodiffusione delle particelle | 0,8; 1,5 % | — | Petzold 1972 [R] |
| coseno medio della luce che scende | 0,75 | 0,65–0,9 | Kirk [R]; K_d ≈ (a + b_b)/μ̄ |
| radianza zenit/orizzonte, orizzonte/nadir | 30; 4 | 10–100; 2–10 | misure del tipo di Tyler 1960 e Denton [R]: **numeri non trovati in rete in questa sessione** |

La forma della radianza è log L quadratico in cos ϑ e passa per i tre punti della tabella. L'irradianza su una faccia di normale θ viene da una quadratura 200 × 200, che con radianza uniforme ridà E = π a 10⁻⁵.

### Occhio e soglia
- **L'occhio del predatore** è calcolato da `occhio.vede`, senza toccare `occhio.js`. È una camera con cristallino 1,52 → 1,38, lente di 2 mm e coni di 3 µm. Retina e bocca sono scelte come la combinazione più nitida su una griglia fissa. Risultato: **Δρ = 0,078°**.
  - È tra gli occhi di pesce più acuti [R]. La bocca stretta che serve a quella nitidezza viene dall'aberrazione della lente a profilo parabolico di occhio.js.
- **Soglia di contrasto**: T₀ = √(Weber² + (1,96/√N)²). N sono i fotoni per elemento di risoluzione nel tempo d'integrazione, contati come in `occhio.vede` (I, resa, dt e saturazione di OTTICA).
  - Weber = 0,02, banda 0,01–0,05: pesce rosso, Hester 1968 [R]; 0,03 nel pesce luna [Va, secondaria].
  - Con questo occhio molto acuto i fotoni contano già a 5 m: T₀ = 0,073. A 150 m T₀ = 1,6.

### La legge di rilevabilità
La legge (`rilevabilita`, `distanzaRilevazione`) somma tre termini, con la somma di probabilità di Quick 1974 e Robson e Graham 1981 (β = 3,5, banda 2–4 [R]):
- **contrasto di luminanza**: l'immagine è sfocata dall'occhio (σ = R·tan Δρ/2,355) e attenuata dall'acqua (C_R = C₀e^{−cR}, Duntley; vista in orizzontale);
- **energia di trama locale contro quella dello sfondo**: conta solo se lo sfondo ha trama;
- **contrasto del contorno mediato con segno lungo il bordo**: integrazione del contorno come in Field, Hayes e Hess 1993 [R]. La finestra vale 2,5 elementi di risoluzione, banda 1–5: è una scelta.

Mascheramento da trama: T = √(T₀² + (0,2·contrasto della trama)²), secondo Legge e Foley 1980 [R] (banda del fattore 0,1–0,4).

R* è la distanza a cui D = 1, cioè a cui la probabilità di essere visti è 1 − e^{−1}.

### Derivate
dR*/dm per ogni cella si ottiene per derivazione implicita:
- ∂D/∂m è esatta. Si ottiene con l'aggiunta della sfocatura (la matrice gaussiana normalizzata è simmetrica), della media a blocchi, della trama e del contorno.
- ∂D/∂R è un solo numero, calcolato per differenze centrali.

Controllo contro le differenze centrali di R*, su un cilindro e su un'ellisse con trama e contorno: errore relativo **4,8·10⁻⁵**.

### Rischio e costo
Il rischio cresce con R*², perché il predatore esplora un tubo di raggio R* (stessa idea di `sezioneVista` in occhio.js). `ottimizzaPigmento` minimizza (R*/R_rif)² + κ·media(m) con Adam sui logit, in modo deterministico.
- **κ, il costo della melanina rispetto al rischio, non è misurato.** Le prove usano κ = 0 (si guarda solo la necessità). Un valore di κ va collegato al bilancio di carbonio di `creatura.js` quando la legge entrerà nel corpo a celle.

### Che cosa la legge dice già, senza ottimizzare
| condizione | R* |
|---|---|
| cilindro grigio di 2 cm, 5 m | 23,1 m |
| stesso, 60 m | 15,5 m |
| stesso, 150 m | 6,2 m |
| acqua pura | 37,8 m |
| costa torbida (c_p = 1) | 3,4 m |

**Thayer quantitativo** (`riflettanzaNulla`): con la luce dall'alto, la riflettanza lambertiana che annulla il contrasto con l'acqua orizzontale sale dal dorso al ventre:
- dorso 0,090, fianco 0,341, ventre 2,85 (con Qh = 30);
- è fattibile, cioè non supera il bianco 0,8, solo in 14 fasce su 22, nella parte dorsale e nei fianchi.

**Il ventre lambertiano non può sparire.** Servono specchi (Denton) o luce propria (controilluminazione). La legge lo dice da sola e la prova lo riporta.

## 4. Che cosa emerge (prove D)

### Controombreggiatura: emerge
L'ottimizzatore parte da un corpo uniforme a metà pigmento e non sa nulla di Thayer. Trova dorso scuro e ventre chiaro.

| Qh | ρ dorso | ρ fianco | ρ ventre | quarto dorsale contro la ρ che annulla | R* emerso | miglior uniforme | esito |
|---|---|---|---|---|---|---|---|
| 30 | 0,098 | 0,569 | 0,791 | entro 11,5 % | 9,4 m | 16,2 m | ok |
| 100 | 0,048 | 0,224 | 0,785 | entro 20,8 % | 6,7 m | 13,9 m | ok |
| 10 | 0,098 | 0,779 | 0,792 | **55,9 %** | 12,7 m | 17,5 m | **ROSSO** |

Con Qh = 10 l'ordine dorso < fianco < ventre e il guadagno ci sono, ma il gradiente emerso è **più forte** di quello di Thayer: dorso 0,098 contro 0,20, fianco già bianco. Il motivo si vede anche a Qh = 30: il ventre non può sparire, e alla distanza di rilevazione l'occhio sfoca insieme fianco e ventre. All'ottimizzatore conviene schiarire troppo il fianco basso e scurire troppo il dorso, per compensare in media il ventre che resta scuro. **L'ottimo della necessità non è l'annullamento cella per cella di Thayer.** Il rosso resta rosso.

Soglie: «dorso < fianco < ventre», «quarto dorsale entro 25 % da ρ nulla» e «R* < 0,75 del miglior uniforme» sono state scritte **dopo** una prima corsa esplorativa ai valori centrali (Qh = 30). Le corse agli estremi della banda (Qh = 10 e 100) sono state fatte **dopo**, a soglie ferme.

### Disruptiva: non emerge, e il controllo di Cuthill è rosso
- **Controllo (Cuthill et al. 2005, Nature 434:72 [R]).** Ellisse di 10 × 5 cm in acqua di costa, sfondo a trama. Si confrontano le stesse macchie di Turing a pari pigmento:

  | periodo (in σ della sfocatura) | R* macchie sul bordo | R* macchie dentro |
  |---|---|---|
  | 2,4 σ | 2,90 m | 2,90 m |
  | 4,5 σ | 3,00 m | 3,06 m |
  | 8,5 σ | 3,20 m | 3,24 m |

  La soglia «almeno il 10 % in meno» non è raggiunta: **ROSSO**.
- **Emersione.** Dalla partenza casuale (da `serie`) l'ottimizzatore abbassa R* da 2,04 a 1,96 m: meglio del corpo uniforme abbinato allo sfondo (2,28 m), perché un po' di trama paga contro uno sfondo a trama. Però il pigmento varia **meno** vicino al bordo (varianza 0,0127) che dentro (0,0255): l'opposto di Cuthill. **ROSSO**.
- Una corsa esplorativa aveva già mostrato l'effetto debole. Le soglie sono quelle della letteratura e non sono state mosse.

Perché la disruptiva non emerge, come ipotesi da verificare:
- Nella legge il contorno è un contrasto **mediato con segno**. Lo stesso risultato si ottiene con una tinta intermedia uniforme sul bordo, che costa lo stesso pigmento e non aggiunge contrasto interno: la legge è convessa nel pigmento.
- L'effetto di Cuthill dipende dal **riconoscimento** della sagoma (bordi falsi che attirano il rivelatore di bordi: Stevens e Cuthill 2006 [R]). Serve un termine non convesso, come il bordo più lungo continuo o la competizione fra bordi veri e falsi.
- Prima di scriverlo servono misure su che cosa i predatori riconoscono.
- Finché non c'è, **la legge non sa spiegare la colorazione disruptiva**: lo dichiariamo.

## 5. Limiti dichiarati
- Il modello di pelle è lambertiano. I pesci argentei usano specchi (Denton 1970 [R]): non è modellato.
- La vista è solo laterale e orizzontale. Mancano la vista dal basso contro la finestra di Snell e quella dall'alto contro il fondo.
- Luce in una sola banda (500 nm); niente colore, cioè niente contrasto cromatico e nessun ruolo dei coni del predatore.
- Il corpo è un cilindro o un'ellisse piatta. La legge però prende qualsiasi corpo dato per pixel, con cella, luce sulla faccia e contorno.
- La trama dello sfondo è un solo numero, invariante di scala come in occhio.js (sfondo 1/f). Non è una trama vera.
- Il periodo di Turing non lineare è più corto di λ* dell'11–14 % (vedi §1).
- Mancano tre collegamenti:
  - i parametri genetici della reazione–diffusione (a, b, d, ℓ) non sono ancora derivati dalla legge di necessità: l'ottimizzatore lavora per cella;
  - **la derivata di R* rispetto ad a, b, d, ℓ passando per l'integrazione** non c'è;
  - il collegamento con `creatura.js` (costo del pigmento in carbonio, κ) non c'è.

## Fonti
- Pope R. M., Fry E. S. 1997, *Absorption spectrum (380–700 nm) of pure water. II. Integrating cavity measurements*, Appl. Opt. 36:8710 — tabella da omlc.org/spectra/water/data/pope97.txt [Va].
- Nakamasu A. et al. 2009, PNAS 106:8429 — segni delle interazioni, raggio lungo ≥ mezza striscia (sommario e citazioni) [Va].
- Kondo S., Asai R. 1995, Nature 376:765 [R]. Murray J. D., *Mathematical Biology II* (Schnakenberg, soglia di Turing, «come si fanno le macchie del leopardo») [R]. Turing A. 1952 [R].
- Johnsen S. 2002, Proc. R. Soc. B 269:243 — campo di luce e cripsi pelagica: abbiamo letto il sommario [Va], i numeri non erano nel sommario.
- Thayer A. H. 1896; Kiltie R. A. 1988; Ruxton G. D., Speed M. P., Kelly D. J. 2004 (controombreggiatura) [R].
- Cuthill I. C. et al. 2005, Nature 434:72; Stevens M., Cuthill I. C. 2006 (rivelatori di bordi) [R].
- Hester F. 1968, Vision Res. 8:1315 (soglie del pesce rosso) [R]; soglia 0,03 nel pesce luna (sommario Visual Neuroscience) [Va, secondaria].
- Quick R. F. 1974; Robson J. G., Graham N. 1981 (somma di probabilità) [R]. Legge G. E., Foley J. M. 1980 (mascheramento) [R]. Field D. J., Hayes A., Hess R. F. 1993 (integrazione del contorno) [R].
- Morel A. 1974; Petzold T. J. 1972; Kirk J. T. O.; Tyler J. E. 1960; Denton E. J. 1970 [R].
