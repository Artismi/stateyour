# 6a — Tappeti microbici: la luce, la biomassa che regge e il primo colore dalla vita

*Prototipo 6a della chat «vita» (ramo `claude/vita`), 6 dicembre 2026.*

- **Codice:** `src/vita/tappeti.js`.
- **Prova:** `test/test_vita_tappeti.mjs`.

Il prototipo 6 della mappa è diviso in due:

- **6a (questo):** spettri dei pigmenti, attenuazione della luce, biomassa del tappeto dal bilancio fra luce assorbita e mantenimento, colore visto da sopra;
- **6b:** profili stazionari di O₂ e H₂S per reazione e diffusione.

## Fonti

| Fonte | Che cosa dà | Marca |
|---|---|---|
| PhotochemCAD 2.1a (Taniguchi e Lindsey), tabelle su [omlc.org](https://omlc.org/spectra/PhotochemCAD/): n. 123 clorofilla a in etere dietilico (scalata a 111 700 M⁻¹ cm⁻¹ a 427,8 nm, Strain 1963); n. 135 batterioclorofilla a in toluene (92 000 a 781 nm, Connolly 1982); n. 041 β-carotene in esano (139 500 a 451 nm, Zechmeister) | spettri molari letti per intero e mediati sulle 21 bande di `colore_acqua.js` (400–700 nm ogni 15 nm, finestra ±7,5 nm) | [V] dati |
| Wyman, Sloan e Shirley 2013; IEC 61966-2-1 | dallo spettro ai tre colori: si usa `pesiStella(T)` di `colore_acqua.js`, importato e non modificato | già nel progetto |
| Jassby e Platt 1976; Geider 1987 | rapporto C:Chl a = 20–200 g/g (banda) | [R] |
| Requisito quantico della fotosintesi ossigenica, 8–12 fotoni per CO₂ (Emerson; rassegne) e ΔG°(CO₂ + H₂O → ⅙ glucosio + O₂) = +478 kJ/mol (stesse tavole NBS di P5) | energia catturata per fotone assorbito: banda 40–60 kJ/mol | [R] |
| Vaillancourt et al. 2004, J. Plankton Res. 26, 191 (doi 10.1093/plankt/fbh012; [scheda](https://scilit.com/publications/639af29a82d32328446600e7250f324a)) | retrodiffusione delle cellule per carbonio a 510 nm: 4·10⁻⁶ m²/mg C, ±57%, su 29 specie | [Va] abstract; testo intero non raggiunto |
| Kubelka 1948, J. Opt. Soc. Am. 38, 448 | riflettanza di uno strato diffondente e assorbente su un fondo, a due flussi | [R] |
| P5 (`organismi.js`) | mantenimento m(T) di Tijhuis et al. 1993 | già verificato |

## Equazioni

- **Luce.** Spettro della stella: corpo nero a T, normalizzato all'irradianza media del luogo, I (W/m², media sul giorno: regime A, giorno e notte mediati). Fotoni per banda: E₀(λ).
- **Profondità ottica del tappeto.** τ(λ) = ln10·Σᵢ εᵢ(λ)·σᵢ, con σᵢ la densità areale del pigmento i (mol/m²) ed ε in m²/mol.
- **Fotoni assorbiti.** Φ = Σ_λ E₀(λ)·(1 − e^{−τ(λ)}). Il substrato è supposto opaco; la diffusione delle cellule è trascurata (dichiarato).
- **Biomassa del tappeto (forma chiusa più una radice).** σ = θ·X, con X in C-mol/m² e θ in mol di pigmento per C-mol (da C:Chl). La biomassa che regge è la radice di e_γ·Φ(X) = m(T)·X.
  - Φ è concava e crescente in X, quindi la radice è unica se e_γ·Φ′(0) > m; altrimenti il tappeto non regge e X* = 0.
- **Colore visto da sopra.** Riflettanza R(λ) = R_s(λ)·e^{−2τ(λ)}, cioè il substrato visto attraverso il velo di pigmento due volte (andata e ritorno; il fattore 2 vale per luce collimata ed è dichiarato).
  - R_s è il substrato del luogo: la sabbia nelle tre bande di `colore_acqua.js`.
  - I tre colori: Σ_λ pesiStella(T)·R(λ).
  - Con una copertura f il pixel vale f·R_tappeto + (1 − f)·R_s: è lineare, e il padre è la media dei figli (regola 2).

## Tipi di tappeto e rami

| Tipo | Pigmenti | Quando |
|---|---|---|
| ossigenico (cianobatteri) | Chl a, carotenoidi (1:0,3 molare, banda) | ramo `vita/fotosintesi_ossigenica` = 1 |
| anossigenico (batteri rossi) | Bchl a, carotenoidi (β-carotene come sostituto della spirillossantina: dichiarato) | serve un riducente nel luogo (H₂S o Fe²⁺) |

- Tutto richiede il ramo `vita/abiogenesi` = 1 (P3).
- **La nascita della fotosintesi ossigenica è un ramo con peso ignoto (null).** Sulla Terra c'è un solo campione (fra 3,0 e 2,7 Ga).
- **Il pigmento sotto altre stelle** è un ramo con peso ignoto finché non si implementa la legge di Kiang et al. 2007.

## Parametri e incertezza

| Parametro | Trattamento |
|---|---|
| spettri | in solvente, non in vivo: picco rosso della Chl a a 662 nm invece di ~678; effetto «pacchetto» trascurato (dichiarati) |
| bande | solo 400–700 nm: la Bchl a in vivo assorbe soprattutto a 800–870 nm, quindi la luce utile ai batteri rossi è **sottostimata** |
| C:Chl | banda 20–200 g/g; si danno gli estremi |
| e_γ | banda 40–60 kJ/mol di fotoni, usata per entrambi i tipi (dichiarato) |

## Determinismo

Tutto è funzione pura del luogo e dei rami, senza numeri casuali. La radice si trova per bisezione con un numero fisso di passi.

## Validazione (tolleranze fissate prima)

| # | Prova | Tolleranza |
|---|---|---|
| 1 | spettro grigio R = 0,3 → tre colori uguali a 0,3 sotto qualunque T | 10⁻⁹ |
| 2 | regola 2: copertura f contro la media di figli a copertura 0 e 1 | 10⁻¹² |
| 3 | radice: residuo relativo di e_γ·Φ(X*) − m·X* | 10⁻¹⁰ |
| 4 | senza luce, o senza il ramo dell'abiogenesi, nessun tappeto | proprietà |
| 5 | sotto il Sole (5772 K, I = 340 W/m²), il tappeto ossigenico su sabbia è verde: G è il canale massimo | proprietà |
| 6 | il tappeto anossigenico su sabbia: G non è il canale massimo (rossastro o porpora) | proprietà |
| 7 | i dati spettrali: banda del picco di Soret della Chl a a 430 nm e banda del picco rosso a 655–670 nm | proprietà |

## Risultati

Le prove girano col motore dell'app (`node strumenti/nodo.cjs test/test_vita_tappeti.mjs`, meno di 1 s): tutte e otto passano.

**Biomassa del tappeto** (Sole, I = 340 W/m², 25 °C, valori centrali C:Chl = 63 e e_γ = 50): ossigenico 22,7 C-mol/m² (273 g C/m²), anossigenico 23,3 C-mol/m².

**Prima misura fallita, e correzione del modello.** Con R = R_s·e^{−2τ} (velo senza diffusione) il tappeto risultava **nero**: rgb ≈ 2·10⁻⁴. Con ~4 g/m² di clorofilla la profondità ottica supera 2 anche a 550 nm.

- L'ipotesi «diffusione trascurabile» cade per tappeti spessi. La luce che si vede è quella rimandata dalle cellule dei primi strati, non dal substrato.
- La prova 6 passava solo perché il nero non è verde: era vuota.
- **Correzione.** Kubelka–Munk a due flussi per uno strato finito sul substrato, con K/S = a/b_b e b_b delle cellule da Vaillancourt et al. 2004 (costante in λ: dichiarato).
- Le soglie non sono cambiate. È stata aggiunta la prova 8 (limiti dello strato sottile e spesso, entro 10⁻⁹), con tolleranza fissata prima di misurarla.

**Dopo la correzione** (rgb lineari):

| Tappeto | rgb | Colore |
|---|---|---|
| ossigenico | 0,035, 0,092, 0,002 | verde oliva scuro |
| anossigenico | 0,073, 0,065, 0,008 | bruno rossastro |

Il colore dell'anossigenico è meno porpora del vero per tre motivi: le bande si fermano a 700 nm, il β-carotene sostituisce la spirillossantina, e gli spettri sono in solvente.

## Alternative e passi successivi

- **6b:** profili di O₂ e H₂S per reazione e diffusione (Revsbech e Jørgensen 1986), con la curva di Jassby e Platt.
- **Spettri in vivo** (picco rosso a ~678 nm, Bchl a a 800–870 nm). Servono bande oltre i 700 nm, cioè un aggancio con `colore_acqua.js`, che è della chat principale.
- **Pigmento sotto altre stelle:** la legge di Kiang et al. 2007.
- **Assorbimento di fondo** di EPS e sedimento organico. Scurirebbe il tappeto verso il nero-verde dei tappeti veri.

## Aggancio

- **Funzione:** `tappeto(luogo, rami)` restituisce { tipo, X, riflettanza a 21 bande, rgb lineari }. Gli rgb hanno la stessa convenzione di `colore_acqua.riflettanza`: vanno moltiplicati per la luce della stella.
- **Ingressi:** T, Tstella e I medi del luogo; `riducente` (H₂S o Fe²⁺ dal bagno); `copertura` f.
- **Regola 2.** La riflettanza è lineare in f, quindi il padre è la media dei figli.
- **Da cablare** (chat principale): mescolare la riflettanza del tappeto nel colore del suolo e dei bassi fondali.
