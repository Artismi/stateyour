# Rapporto di ricerca per il prototipo 13: valori e verifica

> Rapporto esterno («Quantitative Foundations for Deterministic Multiscale Life Simulation»), incollato dall'utente il 7/12/2026 come risposta al prompt di ricerca del seguito, punto 5 di `CONSEGNA.md`. **È una pista, non una fonte**: come per `compendio_da_verificare.md`, ogni valore va letto sulla primaria prima di entrare nel codice.
>
> Il testo integrale è nella conversazione dell'utente. Qui ci sono le affermazioni che servono al codice, con l'esito di un **primo controllo**: [R] significa ricordato, non riletto. Nessuna primaria è stata letta per intero in questo passaggio.

**Esiti possibili:**
- **plausibile**: fonte esistente e ordine di grandezza coerente; va letta prima dell'uso;
- **errore**: sbagliata nel rapporto;
- **dubbia**: fonte o valore incerti;
- **senza fonte**.

## Errori già trovati (non usare così)

| Affermazione del rapporto | Esito | Perché |
|---|---|---|
| Ediacarano–Cambriano: «O₂ al 10–15% PAL ≈ 20–30 kPa» (Sperling et al. 2013, PNAS 110, 13446) | **errore** | 1 PAL ≈ 21 kPa, quindi il 10–15% PAL vale ≈ 2–3 kPa. La fonte esiste; la conversione è sbagliata di un fattore 10 |
| Tensione corticale «Drosophila embryo / Danio rerio» da Maître et al. 2012 (Science 338, 253) | **errore** | Maître 2012 misura cellule dei foglietti germinali di zebrafish, non Drosophila. I valori in mN/m vanno ripresi dalla fig. 1 originale |
| Perforazione: σ_p ≈ μ[5/3 + ln(E/σ_y)] + 2G_c/r attribuita a Shergold e Fleck 2004 (Proc. R. Soc. A 460, 3037), eq. 4.12 | **dubbia** | Il primo termine è l'espansione di una cavità in un solido elasto-plastico, non il modello di Shergold e Fleck, che è iperelastico (Ogden) con cricca. Usare le loro equazioni originali |
| Fibrille di chitina 41–60 GPa, «Nishino 1999, Macromolecules 32:1621 (10.1021/ma981473p)» | **dubbia** | Il valore di ~41 GPa per l'α-chitina è plausibile [R], ma la citazione e il DOI non sembrano corrispondere. Va ritrovata la fonte |
| «Tycho / BioDynaMo» | **errore** | BioDynaMo non ha alias «Tycho». La licenza Apache-2.0 è plausibile |
| Isometria del metabolismo per tutta la vita attribuita a Hatton et al. 2019 (PNAS 116, 19033) | **dubbia** | Hatton et al. 2019 (PNAS, «Linking scaling laws across eukaryotes») trova esponenti vicini a 3/4 dentro i gruppi e ~1 tra i gruppi, non «isometria per tutta la vita». Pagine da controllare |
| Soglia «N·G ≥ 10⁵–10⁶ valutazioni» per le transizioni di forma, μ ≈ 0,01–0,05, duplicazioni 0,005 | **senza fonte** | È una sintesi del rapporto, non una misura. Non usare come legge |
| «M_crit ≈ 1 mg» in cui la rete vascolare limita il rifornimento | **senza fonte** | Il limite va calcolato con la legge di Krogh (sotto), non preso da qui |
| Spiegazione dell'estinzione sulla terra nel prototipo 13 (costo di trasporto 12–15 volte maggiore) | **interpretazione** | Il rapporto di costo di trasporto dipende dalle due regressioni (righe sotto) ed è da ricalcolare. Non spiega da solo l'estinzione alla prima generazione |

## Valori plausibili da leggere sulla primaria prima dell'uso

### Teoria metabolica e crescita

| Valore | Fonte indicata | Esito |
|---|---|---|
| B = b₀·M^α·e^(−E/kT), E = 0,65 eV (0,60–0,70) | Gillooly et al. 2001, Science 293, 2248 | plausibile [R] |
| α: procarioti 1,72; protisti 0,90; metazoi 0,75 | DeLong et al. 2010, PNAS 107, 12941 | plausibile [R]. I valori di b₀ del rapporto **non** sono verificati: leggere la tab. 1 |
| endotermi ≈ 3,4 W·kg^−0,75 (Kleiber) | Kleiber 1932; White e Seymour 2003 | plausibile [C]: 70 kcal/d corrispondono a 3,39 W |
| crescita ontogenetica dm/dt = a·m^¾[1 − (m/M)^¼] | West, Brown ed Enquist 2001, Nature 413, 628 | plausibile [R]. E_m = 5,5 kJ/g è da verificare: West e colleghi usano un E_c diverso |
| costo di sintesi del CaCO₃ ~1,5–2 kJ/g, dominato dalla matrice organica | Palmer 1992, PNAS 89, 1379 | plausibile [R] |
| tasso cellulare a riposo ~1–3 W/kg | Makarieva et al. 2008, PNAS 105, 16994 | plausibile [R]. Nella fonte l'intervallo è più largo, da leggere |

### Detrito

| Valore | Fonte indicata | Esito |
|---|---|---|
| modello G con frazioni labile e refrattaria; k₁ ≈ 0,065/d, k₂ ≈ 0,0038/d a 20–22 °C | Westrich e Berner 1984, L&O 29, 236 | plausibile [R]. I k esatti stanno nella tab. 2, da leggere |
| lettiera temperata 0,5–1,5 /anno, tropicale 3–6 /anno | Olson 1963, Ecology 44, 322 | plausibile [R] |
| carcasse 0,10–0,35 /d | Parmenter e MacMahon 2009, Ecol. Monogr. 79, 637 | plausibile [R] |

### Tessuti e materiali

| Valore | Fonte indicata | Esito |
|---|---|---|
| osso corticale: E 17,0 GPa lungo l'asse, 11,5 di traverso; σ_ult 130–190 MPa in trazione | Reilly e Burstein 1975, J. Biomech. 8, 393 | plausibile [R] |
| smalto: E 72–94 GPa; K_Ic 0,7–1,3 MPa√m | Cuy et al. 2002; Lawn et al. 2009 | plausibile [R] |
| cervello e organi molli: 0,5–3 kPa | Budday et al. 2015 | plausibile [R] |
| cartilagine: 0,45–1,2 MPa, permeabilità ~10⁻¹⁵ m⁴/(N·s) | Mow et al. 1980 | plausibile [R] |
| cuticola sclerotizzata 1–20 GPa; G_c 0,8–2,5 kJ/m² | Vincent e Wegst 2004, Arthropod Struct. Dev. 33, 187 | plausibile [R] |
| pelle: G_c 1,5–4 kJ/m² | Purslow 1983 | plausibile [R] |
| raggio delle punte: 10–50 µm (canini, zanne), 1–5 µm (artropodi) | Evans e Sanson 1998, J. Zool. | **dubbia**: pagine e DOI da controllare |
| viscosità dei tessuti embrionali: ~10³–10⁵ Pa·s | Bambardekar 2015; Schötz 2008; Blumlein 2017 | **dubbia**: i valori numerici e le condizioni vanno letti su ciascuna. Blumlein 2017 non è stato ritrovato |
| viscoelasticità da divisione e morte: τ = 1/(k_d + k_a), η = G·τ | Ranft et al. 2010, PNAS 107, 20863 | plausibile [R]: è la forma della loro eq. principale. Il termine k_T1 è un'aggiunta del rapporto |
| transizione di rigidità nei modelli a vertici, p₀ ≈ 3,81 | attribuita a Farhadifar 2007 | plausibile, ma la fonte giusta è **Bi et al. 2015, Nat. Phys. 11, 1074** [R] |

### Muscolo

| Valore | Fonte indicata | Esito |
|---|---|---|
| Hill: (F + a)(v + b) = cost., a/F₀ ≈ 0,25 (0,15–0,35) | Hill 1938 | plausibile [R] |
| sforzo isometrico ~200 kPa nei vertebrati | Close 1972 | plausibile [R]. «Fino a 1000 kPa» per i molluschi, attribuito a Taylor 2000, è dubbio |
| v_max per tipo di fibra | Bottinelli et al. 1996, J. Physiol. 495, 573 | plausibile [R] |
| potenza specifica fino a ~400 W/kg (volo della quaglia) | Askew e Marsh 2001, JEB 204, 3587 | plausibile [R] |
| efficienza meccanica ~0,2–0,3 | Barclay 2015 | **dubbia**: verificare la rivista (JEB oppure Compr. Physiol.) |
| costo isometrico per tipo di fibra | Crow e Kushmerick 1982, J. Gen. Physiol. 79, 147 | plausibile [R] |

### Attrito e adesione

| Valore | Fonte indicata | Esito |
|---|---|---|
| attrito anisotropo dei serpenti | Hu et al. 2009, PNAS 106, 10081 | plausibile [R] |
| adesione del geco per van der Waals | Autumn et al. 2002, PNAS 99, 12252 | plausibile [R] |
| muco delle chiocciole come gel con soglia di scorrimento | Denny 1980, Nature 285, 160 | plausibile [R] |

### Locomozione

| Valore | Fonte indicata | Esito |
|---|---|---|
| costo di trasporto della corsa 10,7·M^−0,316 J/(kg·m) | Full e Tu 1991, JEB 156, 215 | plausibile [R] |
| costo di trasporto del volo 3,2·M^−0,24 e del nuoto 1,1·M^−0,25 | Tucker 1970; Schmidt-Nielsen 1972; Videler 1993 | **dubbia**: i coefficienti vanno letti sulle figure originali. Il rapporto corsa/nuoto ne dipende |
| forze a elementi di pala con massa aggiunta | Sane e Dickinson 2002; Lighthill 1971 | plausibile [R]. C_L,max ≈ 1,8 vale per gli insetti, non come valore generale |

### Ecologia ed evoluzione

| Valore | Fonte indicata | Esito |
|---|---|---|
| incontri di Gerritsen e Strickler | Gerritsen e Strickler 1977 | plausibile [R]; è già usato nel prototipo 12 |
| efficienza trofica 10,13% (2–24%) | Pauly e Christensen 1995, Nature 374, 255 | plausibile [R] |
| lunghezza delle catene: corsi d'acqua ~3,5, laghi ~3,9, mare più lunghe | Vander Zanden e Fetzer 2007, Oikos 116, 1378 | plausibile [R]. Il valore 4,5 per il mare è da verificare. È il **bersaglio** per il difetto «catene troppo lunghe» dell'8 |
| colonie di 8 cellule in Chlorella sotto predazione, in 10–20 generazioni | Boraas et al. 1998, Evol. Ecol. 12, 153 | plausibile [R]: è un buon banco di prova per il 10 e il 12 |
| lieviti «a fiocco di neve» in ~60 trasferimenti | Ratcliff et al. 2012, PNAS 109, 1595 | plausibile [R] |
| raggio massimo senza trasporto: R = √(6·D·C₀/q) | Krogh 1941 | plausibile [C]: con i numeri del rapporto fa R ≈ 1,06 mm. È già nel prototipo 8 |
| interferenza clonale | Gerrish e Lenski 1998 | plausibile [R] |
| reti neutre ed evolvibilità | Wagner 2008, Proc. R. Soc. B 275, 91 | plausibile [R] |

### Metodi numerici

| Metodo | Fonte indicata | Esito |
|---|---|---|
| XPBD | Macklin, Müller e Chentanez 2016 | plausibile [R] |
| XPBD per corpi rigidi | Müller et al. 2020 | plausibile [R] |
| IPC | Li et al. 2020, ACM TOG 39(4) | plausibile [R] |
| HMM | E ed Engquist 2003, Commun. Math. Sci. 1, 87 | plausibile [R] |
| campionamento Poisson-disk | Bridson 2007 | plausibile [R] |
| rimodellamento dell'osso | Huiskes et al. 2000, Nature 405, 704 | plausibile [R] |
| Philox | Salmon et al. 2011 | plausibile [R]. In stateyour si usa Threefry, della stessa famiglia |

## Che cosa serve subito al seguito di `CONSEGNA.md`

1. **La prova rossa del baricentro (3,2·10⁻¹² m).**
   - Il rapporto (E.1) ricorda la condizione giusta: in XPBD la quantità di moto si conserva alla precisione di macchina solo se ogni vincolo applica impulsi **simmetrici**, Δx_i = +w_i·Δλ·∇C e Δx_j = −w_j·Δλ·∇C, in un ordine fisso.
   - Da controllare in `src/vita/corpi.js` sulla viscosità e sui contatti appena aggiunti. È una correzione, non un allargamento della soglia.
2. **Cellule ordinate (seguito 1).**
   - La divisione multinomiale condizionata (E.3.1) è ciò che `tessuti.js` fa già, cioè conteggi esatti.
   - Per l'allineamento, il rapporto propone fibre lungo ∇ del segnale o lungo l'asse di trazione principale, e l'osso lungo le traiettorie dello sforzo (Huiskes 2000).
   - La soglia di 25° e il fattore 0,85 del Poisson-disk sono **scelte del rapporto, senza fonte**: vanno dichiarate libere o derivate.
3. **Terra (seguito 3).** Prima di concludere servono i due costi di trasporto letti sulle primarie e l'acqua persa attraverso la pelle (Hadley 1994, da leggere). Il rapporto suggerisce fondatori in una fascia intertidale invece che nati di colpo sulla terra: è un'ipotesi di metodo, non una legge.
