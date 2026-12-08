# Indice delle fonti (research_notes/Vita/fonti/)

## Tema → file più utili

| Tema (parametro del codice) | File più utili |
|---|---|
| 1. Nuoto: frequenza/ampiezza appendici, velocità, Re, potenza, efficienza | `fluids-05-00068.pdf` (leggi di scala copepodi, forze, potenza, costo di trasporto); `fbaf027.pdf` (tabelle per stadio N1–C6); `fbae030.pdf`; `pone.0047486.pdf` (naupli); `2020.06.30.180851.full.pdf` (tab. krill vs robot); `icac067.pdf` (krill, G/L); `paper_w_a39b4ccd-….pdf` (aree colpo/ritorno 10:5 mm², C_D); `jeb249330.pdf` (piegamento nel ritorno, −30…−76 % C_D); `paper_w_059415fd-….pdf` (potenza cipride, C_D = 28 Re^−0,9) |
| 2. Articolazioni e osso: indice osteogenico, k, soglie, crescita, moduli | `paper_w_a879f7ba-….pdf` (Carter & Wong 2003: OI = Σ(σ_s + k σ_h), k = 0,3–1,0); `Mechanobiological-simulations…` (Giorgi 2014, legge di crescita); `JBiomech_post_review.pdf` (stimolo S = γ_oct/a + v/b; moduli embrionali); `joa0214-0768.pdf` (soglie di pressione 1–10 MPa); `Dynamic patterns.pdf`; `main.pdf`; `Penetration-of-cutting-tool…` (osso corticale anisotropo) |
| 3. Muscolo: σ max, v max, curvatura di Hill, costo metabolico, rendimento | `Advances-in-understanding-the-energetics…` (Barclay & Curtin 2023, tab. 2 per specie e tipo di fibra); `The-energetics-of-muscle-contractions-resembling…` (rendimento nei work-loop); `jeb249966.pdf` e `2026.06.24.734405v1.full.pdf` (Konno: parametri lento/veloce); `2501.00723v1.pdf` (costo ∝ F^1,36 + Ḟ^2,5); `2020.08.25.266965.full.pdf` (costo della velocità di forza); `jeb199158.pdf` (0,058 W/N isometrico); `paper_w_bd375321-….pdf` (modello di Huxley, topo) |
| 4. Tessuti: moduli, viscosità, anisotropia, densità, Poisson | `paper_w_f189bb0d-….pdf` (tab. 3 intervalli per cartilagine, menisco, legamento, osso, condrocita, liquido sinoviale); `Penetration-of-cutting-tool…` (E1/E2, ν, G, densità osso); `paper_w_a879f7ba-….pdf`; `Effects-of-leaflet-curvature…` (pericardio, Fung anisotropo); `jeb249966.pdf` (densità muscolo) |
| 5. Evoluzione/sviluppo di forme in simulazione | Nessun articolo su evoluzione con popolazioni/generazioni/operatori genetici. Solo morfogenesi e progetto generativo deterministici: `1-s2.0-S0264127522010899-main.pdf` (Marquez-Florez 2023), `main_hernandez-aristizaba…pdf`, `joa0214-0768.pdf`, `Mechanobiological-simulations…`, `2021.08.28.458034.full.pdf` / `rspb.2022.0621.pdf` |

Convenzioni: «pag.» indica la pagina del PDF (non quella della rivista); i valori sono trascritti come compaiono nel testo, nelle unità originali (anche CGS: cm, dyn, erg); «±» indica DS o ES secondo l'articolo, specificato quando dichiarato. «Nessun valore utile» significa che il documento non contiene numeri per i cinque temi. Il testo è stato estratto con `pdftotext -layout`. I due zip sono stati decompressi fuori dal repository. Ci sono 49 PDF nella cartella e 11 negli zip; due coppie di PDF «(1)» sono duplicati con testo identico. In totale le voci sono 58 documenti unici più 2 CSV.

---

## A. Nuoto e idrodinamica

### A1. `fluids-05-00068.pdf`
Svetlichny L., Larsen P.S., Kiørboe T. (2020) «Kinematic and Dynamic Scaling of Copepod Swimming». Fluids 5:68. DOI 10.3390/fluids5020068.
Argomento: leggi di scala di velocità, frequenza, forze, potenza e costo di trasporto nei copepodi, sia in crociera sia nel salto.
Nota: L è la lunghezza del prosoma (cm), U è in cm s⁻¹, F in Hz, le forze sono in dyn e le potenze in erg s⁻¹, a 20 °C.
- velocità di crociera U = 13,4 L^1,4 (cm s⁻¹; R² = 0,69) — pag. 8, fig. 4; tab. 2 (dati per specie, pag. 6–7)
- frequenza delle appendici cefaliche F = 16,0 L^−0,53 (Hz; R² = 0,59) — pag. 8, fig. 4
- passo locomotorio S_loc = 1,36 L^2,03 (cm; R² = 0,73) — pag. 8
- frequenza delle appendici in crociera = 20–40 Hz (fino a 70–80 Hz; arti fino a 200 Hz) — pag. 2
- velocità di fuga U_max = 194,9 L^0,66 (R² = 0,87); U_min = 70,0 L^0,83 (R² = 0,70); U_mean = 82,0 L^0,60 (R² = 0,62) — pag. 11, fig. 7, tab. 3
- durata del colpo nella fuga D_kick = 0,021 L^0,34 (s; R² = 0,51) — pag. 11
- distanza percorsa ∝ L^0,8 (fase di colpo) e ∝ L^0,88 (calcio intero) — pag. 11–12
- forza propulsiva di individui legati, crociera: R_p,cr,att ≈ 3,7 L^2,03 (dyn) — pag. 13, fig. 11
- forza propulsiva di individui legati, fuga: R_p,esc,att = 384 L^2,2 (dyn) — pag. 13, eq. 2
- forza di fuga misurata in P. parvus = 0,62 ± 0,2 dyn; in E. messinensis = 87 ± 9 dyn — pag. 23
- coefficiente di resistenza C_d = c Re^−n, con n = 0,74 per 1 < Re < 30 — pag. 16–18, eq. 4, fig. 12
- intervalli di Re: 0,1–30 in crociera e 0,15–1200 nel salto — pag. 16
- resistenza del corpo R_d = 59,7 ν^0,74 ρ_w d^1,26 U^1,26 — pag. 17, eq. 10
- resistenza del corpo in crociera R_d = 11,5 L^2,82 (R² = 0,86) — pag. 17
- coefficiente di forza della zampa C_d,leg,att = 34,5 Re_l^−0,88 (R² = 0,91), con Re_l = U_a l_a/ν — pag. 18
- forza propulsiva R_p = 5,46 L^2,36 — pag. 18, fig. 15
- velocità della punta U_a = 2π(α/180) F l_a; potenza N_legs,att = 3 R_p U_a (k = 3 per C. helgolandicus) — pag. 17, eq. 6–8
- esponenti m in L^m, crociera (U; R_d; R_p; potenza) = 1,4; 2,82; 2,36; 3,1 — pag. 22, tab. 5
- esponenti m in L^m, fuga (U; R_d; R_p; potenza) = 0,7; 2,15; 2,55; 3,05; per individui legati R_p ~ L^2,2 e potenza ~ L^2,94 — pag. 22, tab. 5
- potenza totale di crociera = 0,05–5 erg s⁻¹ (= 0,05–5 × 10⁻⁷ W) per 0,06 < L < 0,3 cm, ∝ L^3,1 ~ M^1,0 — pag. 22
- efficienza di locomozione N_d/N_sum = 5 % (P. parvus) fino a 20 % (pontellidi) — pag. 22
- potenze massime di letteratura nel salto = 1,1 × 10⁻⁶ W (A. tonsa, L = 0,069 cm); 6,3 × 10⁻⁵ W (C. finmarchicus, L = 0,3 cm) — pag. 23
- costo meccanico di trasporto, copepodi grandi (L = 0,2–0,3 cm): salto = 45,2 ± 15 e crociera = 6,7 ± 3,1 (cal g⁻¹ km⁻¹) — pag. 23
- costo meccanico di trasporto, copepodi piccoli (L = 0,06 cm): salto = 74,4 ± 24 e crociera = 25,1 ± 16 (cal g⁻¹ km⁻¹) — pag. 23, fig. 19
- rendimento muscolare: massimo teorico = 0,5; muscolo aerobico in crociera prolungata ≤ 0,25; fino a 0,4 nella fuga breve — pag. 24

### A2. `fbae030.pdf`
Svetlichny L., Uttieri M. (2025) «Kinematic characteristics of calanoid copepod appendage motion». J. Plankton Res. 47:fbae030. DOI 10.1093/plankt/fbae030.
Argomento: cinematica delle appendici di Eurytemora affinis (femmine, 20 °C, 1200 fps).
- frequenza delle appendici cefaliche in nuoto di routine = 68,4 ± 3,2 Hz (intervallo 63,2–80,0) — pag. 2
- ampiezza angolare in routine = 40–50° — pag. 1
- velocità di routine = 0,54 ± 0,17 cm s⁻¹ (intervallo 0,30–0,82); verso il basso 1,10 ± 0,17; verso l'alto 0,38 ± 0,08; affondamento 0,14 ± 0,02 (cm s⁻¹) — pag. 2
- salto di riposizionamento: velocità media 4,28 ± 1,01 cm s⁻¹, distanza 0,10 ± 0,02 cm, durata 23,76 ± 3,27 ms, velocità massima 14,43 ± 1,95 cm s⁻¹ (raggiunta a 9,73 ± 1,40 ms) — pag. 3, tab. III
- colpo di A1 = 9,20 ± 2,13 ms — pag. 3, tab. III
- fuga, fase di colpo: velocità 26,75 ± 3,48 cm s⁻¹, distanza 0,13 ± 0,02 cm, durata 5,32 ± 0,80 ms — pag. 4
- fuga, salto intero: velocità 21,94 ± 2,68 cm s⁻¹, distanza 0,18 ± 0,03 cm, durata 8,33 ± 1,18 ms — pag. 4
- velocità massima di fuga = 38,71 ± 5,20 cm s⁻¹ (a 4,17 ± 0,59 ms) — pag. 4
- accelerazione fino a 24 000 cm s⁻² — pag. 3
- ampiezza delle zampe toraciche fino a 150° — pag. 3
- lunghezza del prosoma = 0,08 cm (E. affinis), 0,06 (T. oithonoides), 0,11 (C. vicinus); rapporto lunghezza totale/prosoma = 1,72 / 1,57 / 1,84 — pag. 7, tab. IV
- distanza relativa del salto = 1,24 ± 0,21 (riposizionamento) e 2,27 ± 0,34 (fuga) lunghezze di prosoma — pag. 7, tab. IV

### A3. `fbaf027.pdf`
Svetlichny L., Kiørboe T., Obertegger U. (2025) «Ontogenetic changes in swimming performance of a freshwater calanoid copepod». J. Plankton Res. 47:fbaf027. DOI 10.1093/plankt/fbaf027.
Argomento: velocità e frequenze di Sinodiaptomus sarsi dagli stadi N1 a C6 (23 ± 0,5 °C).
- lunghezza dei naupli L_n (N1→N6) = 0,17 ± 0,02 → 0,43 ± 0,01 mm — pag. 4, tab. I
- frequenza di A2 nei naupli = 76,7–82,3 Hz (es. N1 78,9 ± 19,2) — pag. 4, tab. I
- ampiezza di A2 nei naupli = 34,5–41,9° — pag. 4, tab. I
- velocità angolare di A2 nei naupli ≈ 95–108 rad s⁻¹ — pag. 4, tab. I
- velocità di routine nei naupli = 0,059 ± 0,041 → 0,038 ± 0,015 cm s⁻¹ — pag. 4, tab. I
- salto base dei naupli: velocità massima da 11,9 ± 2,2 a 19,7 ± 3,6 cm s⁻¹; durata 5,1–7,2 ms — pag. 4, tab. I
- prosoma dei copepoditi L_pr (C1→C6) = 0,40 ± 0,02 → 1,43 ± 0,09 mm; A2 da 0,077 a 0,210 mm — pag. 5, tab. II
- frequenza di A2 in crociera nei copepoditi = 62,9–74,4 Hz — pag. 5, tab. II
- velocità di routine nei copepoditi = 0,015 ± 0,003 (C1) → 0,172 ± 0,055 (C6) cm s⁻¹ — pag. 5, tab. II
- fuga nei copepoditi: velocità massima 18,3 ± 4,3 → 48,6 ± 8,9 cm s⁻¹; colpo 3,7–6,6 ms; salto intero 6,6–10,4 ms — pag. 5, tab. II
- frequenza dei salti di fuga = 143,7 ± 28,4 → 98,7 ± 15,4 Hz — pag. 5, tab. II
- velocità relativa di fuga fino a 300 lunghezze del corpo s⁻¹ — pag. 1
- allometria delle appendici: log10(A1/prosoma) = 0,13 + 0,28·log10(L_pr) (R² = 0,62) — pag. 3

### A4. `pone.0047486.pdf`
Andersen Borg C.M., Bruno E., Kiørboe T. (2012) «The Kinematics of Swimming and Relocation Jumps in Copepod Nauplii». PLoS ONE 7:e47486. DOI 10.1371/journal.pone.0047486.
Argomento: salti e nuoto dei naupli di Temora longicornis, Oithona davisae e Acartia tonsa (0,1–0,4 mm; 16 o 22 °C).
- frequenza del ciclo di battito: T. longicornis ≈ 90 Hz (indipendente dalla taglia); O. davisae ≈ doppia; A. tonsa da ≈ 50 a ≈ 80 Hz al crescere della taglia; nuoto lento di T. longicornis ≈ 40 Hz — pag. 5, fig. 3
- avanzamento netto per battito = 0,8–2,0 lunghezze del corpo nel salto; 0,06 nel nuoto lento — pag. 5, fig. 4
- velocità relativa massima nel salto: T. longicornis da ≈ 550 a ≈ 250 lunghezze s⁻¹ — pag. 6
- velocità del salto ≈ 16 mm s⁻¹ (40–100 lunghezze s⁻¹) — pag. 6
- velocità media del nuoto lento = 0,44 mm s⁻¹ — pag. 6
- Re dei salti = 0,3–6 — pag. 6
- «jump number» = 3,4 → 0,2 (T. l.), 2,4 → 0,6 (O. d.), 2,9 → 0,4 (A. t.) — pag. 7
- efficienza propulsiva dei naupli = «pochi per cento», contro > 90 % nei copepoditi (citazione) — pag. 7

### A5. `rsos.230347.pdf`
Jiang H. (2023) «The swim-and-sink behaviour of copepods: a revisit to mechanical power requirement and a new hypothesis on function». R. Soc. Open Sci. 10:230347. DOI 10.1098/rsos.230347.
Argomento: potenza meccanica del ciclo nuoto-e-affondamento rispetto al librarsi (CFD) e cinematica di Centropages sp.
- potenza per librarsi P_hover (CFD) = 1,199 × 10⁻¹⁰ W (L = 0,67 mm); 1,789 × 10⁻¹⁰ W (L = 1,135 mm); 1,907 × 10⁻⁸ W (L = 1,2 mm); 8,539 × 10⁻¹⁰ W (L = 2,5 mm) — pag. 4, tab. 1
- rapporto P_swim-and-sink/P_hover > 1 sempre; per Centropages ≈ 2–4 — pag. 5 e 10
- prosoma di Centropages sp. = 0,95 ± 0,15 mm — pag. 7–9, tab. 2
- frequenza delle appendici cefaliche nella salita = 52 ± 9 Hz (20 °C); 47 ± 7 Hz (17 °C); 57 ± 7 Hz (20 °C con particelle) — pag. 7–8
- velocità di salita = 5,07 ± 3,79 mm s⁻¹ (5,06 ± 3,38 L s⁻¹), per 0,24 ± 0,15 s — pag. 7, tab. 2
- affondamento libero = 2,05 ± 0,54 mm s⁻¹ (2,08 ± 0,43 L s⁻¹), per 0,53 ± 0,34 s — pag. 8, tab. 2

### A6. `rspb.2020.1360.pdf`
Wong J.Y., Chan B.K.K., Chan K.Y.K. (2020) «Swimming kinematics and hydrodynamics of barnacle larvae throughout development». Proc. R. Soc. B 287:20201360. DOI 10.1098/rspb.2020.1360.
Argomento: naupli e cipridi di Capitulum mitella (25 °C).
- velocità dei naupli = 1,2 ± 0,1 (N II) → 2,9 ± 0,3 (N VI) mm s⁻¹; cipridi = 6,4 ± 1,4 mm s⁻¹ (media ± ES) — pag. 4
- velocità relativa = 2,6 ± 0,2 → 3,7 ± 0,3 lunghezze s⁻¹ (naupli); 15,2 ± 3,6 lunghezze s⁻¹ (cipridi) — pag. 4
- frequenza del battito = 15,4 ± 1,8 Hz (cipridi); ≈ 6 Hz (naupli) — pag. 5
- Strouhal: St > 1 (naupli); St = 0,74 (cipridi) — pag. 5
- Re del nauplio VI con antennule = 3,4 ± 0,7; regime Re ~ 10⁰–10¹ — pag. 1 e 5
- durata colpo/ritorno nei naupli ≈ simmetrica; nei cipridi il rapporto TP:TR è maggiore (valori nella tab. S1, non inclusa) — pag. 5
- viscosità cinematica dell'acqua di mare (33 psu, 25 °C) = 0,934 × 10⁻⁶ m² s⁻¹ — pag. 2

### A7. `paper_w_059415fd-7e13-40b1-a4dd-4d669d753691.pdf`
Forstadt E., DeFrancesco C., Kellogg A.B., Belden J., Orihuela B., Rittschof D., Bird J.C. (2026) «Measurement and hydrodynamic modelling quantifies the mechanical cost of cyprid locomotion». J. R. Soc. Interface 23:20260344. DOI 10.1098/rsif.2026.0344.
Argomento: potenza meccanica del nuoto del cipride di Amphibalanus amphitrite (modello BBO, 14–34 °C).
- C_D = A Re^m, con A = 28 e m = −0,9 (approssimazione di Schiller–Naumann vicino a Re = 1) — pag. 4
- potenza P = a U^b, con a = 2,5 × 10⁻¹² W (mm s⁻¹)^−2,1 e b = 2,1 (20 °C); limite di Stokes a = 2,9 × 10⁻¹², b = 2 — pag. 4
- durata del colpo t_p = 59,8 ms (media); ritorno t_r = 37,4 ms; attesa t_w = 431 ms (distribuzioni Gamma: α = 5,01 / 2,45 / 0,56) — pag. 8, tab. 2
- dipendenza dalla temperatura t_p(T) = 75,2 ms · e^(−0,071 (T−20)) — pag. 9, eq. 3.4
- pendenza di t_p con la temperatura = −4,76 ms °C⁻¹ (IC 95 % −6,28…−3,24) — pag. 12–13
- potenza per colpo: da centinaia a oltre 1000 pW; ≈ 630 pW a 15 °C → 490 pW (modello con sola viscosità) — pag. 1 e 9
- potenza media sul ciclo = 30–120 pW; la potenza raddoppia circa ogni +5 °C — pag. 1 e 12
- U di letteratura = 0,64 cm s⁻¹ (C. mitella, 429 µm) – 4,73 cm s⁻¹ (S. balanoides, 1000 µm) — pag. 1

### A8. `paper_w_a39b4ccd-3a0b-4022-9e82-f7f6a24a2be7.pdf`
Alben S., Spears K., Garth S., Murphy D., Yen J. (2010) «Coordination of multiple appendages in drag-based swimming». J. R. Soc. Interface 7:1545–1557. DOI 10.1098/rsif.2010.0171.
Argomento: cinematica dei pleopodi del krill e modello di resistenza: metacronale contro sincrono.
- periodo del colpo = 0,092 s (libero) e 0,096 s (legato) — pag. 3
- Re del pleopodo = 770 (L = 0,5 cm, U di punta = 20 cm s⁻¹, ν = 0,013 cm² s⁻¹ a 12 °C) — pag. 3
- coefficienti di resistenza del modello: C_Dp = 2 (pleopodo nel colpo), C_Dr = 2 (nel ritorno), C_Db = 1 (corpo) — pag. 12, app. A
- aree: corpo A₀b = 100 mm²; pleopodo nel colpo A₀p = 10 mm²; nel ritorno A₀r = 5 mm² (rapporto colpo/ritorno = 2); T = 100 ms; L = 3 cm — pag. 12, app. A
- coefficienti adimensionali risultanti: c_b = 0,3, c_p = 0,06, c_r = 0,03 — pag. 12
- risultato: a parità di ampiezza di velocità delle zampe, la cinematica metacronale dà la velocità media massima (sia con resistenza lineare sia quadratica) — pag. 1, fig. 9–10

### A9. `paper_w_a59d8ec9-6e6c-44c6-9709-3ef848b0de46.pdf`
Mohaghar M., Webster D.R. (2024) «Hydrodynamics of cruise swimming and turning maneuvers in Euchaeta antarctica». Sci. Rep. 14:28217. DOI 10.1038/s41598-024-76439-1.
Argomento: flusso (tomo-PIV) attorno a E. antarctica in crociera e in virata.
- frequenza delle appendici cefaliche = 20 Hz (rettilineo) e 34 Hz (virata) — pag. 4
- prosoma del campione = 8,3 mm (specie ≈ 9 mm; E. rimana ≈ 2,5 mm a 23 °C; E. elongata ≈ 4 mm a 8 °C; E. norvegica ≈ 6 mm a 6 °C) — pag. 2 e 6
- Re = 145 (E. antarctica adulta) e 17 (E. rimana) — pag. 11
- velocità del fluido di picco = 21–23 mm s⁻¹ (rettilineo) e 31–33 mm s⁻¹ (virata) — pag. 11
- velocità di crociera ∝ prosoma (lineare fra le specie di Euchaeta) — pag. 10, fig. 3

### A10. `paper_w_e844f3ba-d6e9-463f-b17a-4f5ba326f4c7.pdf`
Uttieri M., Svetlichny L. (2024) «Escape performance in the cyclopoid copepod Oithona davisae». Sci. Rep. 14:1078. DOI 10.1038/s41598-024-51288-0.
Argomento: fuga degli adulti a 6 e 22 °C; Re e Strouhal.
- colpo di una coppia di zampe = 2,62 ± 0,54 ms; sequenza dei 4 paia = 7,32 ± 1,89 (scritto «s» nel testo, verosimilmente ms) a 22 °C — pag. 2
- ritardo fra le zampe = 0,14 della fase di colpo — pag. 2
- velocità di fuga da letteratura (20 °C): V_max = 198 ± 42 e V_media = 101 ± 21 mm s⁻¹, distanza 0,58 ± 0,12 mm — pag. 6
- velocità di fuga di femmine ovigere (questo studio): 152,76 ± 49,36 e 78,50 ± 30,89 mm s⁻¹ — pag. 6
- Q10 della velocità di fuga = 1,2 (♀) e 1,4 (♂) fra 6 e 22 °C — pag. 5
- intervallo ottimale di St citato = 0,20–0,40 (Taylor) e 0,15–0,80 (Eloy) — pag. 3, fig. 2
- la tab. 1 (mediane per condizione) è un'immagine e non si può estrarre come testo — pag. 3

### A11. `icab112.pdf`
Ford M.P., Santhanakrishnan A. (2021) «Closer Appendage Spacing Augments Metachronal Swimming Speed by Promoting Tip Vortex Interactions». Integr. Comp. Biol. 61:1608–1618. DOI 10.1093/icb/icab112.
Argomento: robot a remi; effetto della spaziatura G/L.
- G/L biologico = 0,2–0,65 (da alcuni copepodi al krill del Pacifico) — pag. 1–2
- intervallo provato G/L = 0,4–1,5 — pag. 1
- frequenza del robot = 2,5 Hz; fluido 85 % glicerina — pag. 2 e 4
- Re dei metacronali in natura = 10⁰–10⁴ — pag. 2
- risultato: il vantaggio metacronale è netto per G/L < 1; per 1,0–1,5 si ha solo con ampiezza grande — pag. 1

### A12. `icac067.pdf` e `icac067 (1).pdf` (duplicati identici)
Ruszczyk M., Webster D.R., Yen J. (2022) «Trends in Stroke Kinematics, Reynolds Number, and Swimming Mode in Shrimp-Like Organisms». Integr. Comp. Biol. 62:791–804. DOI 10.1093/icb/icac067.
Argomento: frequenza, ampiezza e fase di Euphausia pacifica rispetto a E. superba, misidi e stomatopodi.
- modi di nuoto: librarsi < 1 BL/s; transizione 1–2 BL/s; avanti veloce > 2 BL/s — pag. 2
- frequenza di E. pacifica = 7,9 ± 0,3 Hz (librarsi), 11,9 ± 0,6 (avanti veloce), 10,6 ± 0,6 (capovolto) (± ES) — pag. 6
- frequenza di E. superba = 3,0 ± 0,1 (librarsi), 5,7 ± 0,5 (avanti veloce), 3,7 ± 0,4 (capovolto) Hz — pag. 7
- ampiezza nell'avanti veloce = 65,5 ± 2,9° (E. pacifica) contro 99,0 ± 2,5° (E. superba) — pag. 7
- ampiezza nel librarsi = 28,7 ± 3,0° contro 67,3 ± 2,1° — pag. 7
- ampiezza da capovolto = 66,1 ± 5,2° contro 89,6 ± 2,5° — pag. 7
- G/L = 0,59 ± 0,01 (E. pacifica) e 0,30 ± 0,04 (E. superba) — pag. 5 e 7
- pleopodi di E. pacifica, lunghezza totale (P1…P5) = 1,78 / 1,80 / 1,78 / 1,72 / 1,44 mm (± 0,06–0,07) — pag. 5, tab. 2
- Re osservato = 10–10⁴ — pag. 1

### A13. `rsif.2024.0822.pdf`
Ford M.P., Santhanakrishnan A. (2025) «Metachronal rowing provides robust propulsive performance across four orders of magnitude variation in Reynolds number». J. R. Soc. Interface 22:20240822. DOI 10.1098/rsif.2024.0822.
Argomento: robot metacronale con Re_L da 21 a 54 724.
- Re_L = U_L L/ν, con U_L = 2fθL — pag. 3, eq. 2.1–2.2
- ampiezza θ = π/2 rad; ritardo di fase φ = 0,15 del ciclo; G = 0,5 L; giunto a metà paletta — pag. 3
- frequenze 1,0–3,0 Hz; viscosità ν = 1, 100, 860 mm² s⁻¹ — pag. 3, tab. 1
- Strouhal di scia St_w ≈ 0,26, costante per Re_L > 42 — pag. 1 e 9
- risultato: la velocità adimensionale cresce linearmente con Re_L — pag. 1
- dimensioni corporee dei metacronali = 10⁻⁵–10⁻¹ m; Re_L ~ 10⁻²–10⁵ — pag. 1

### A14. `2020.06.30.180851.full.pdf`
Ford M.P., Santhanakrishnan A. (preprint bioRxiv 2020; pubblicato 2021 in Bioinspir. Biomim., DOI 10.1088/1748-3190/abc930 secondo il CSV) «On the role of phase lag in multi-appendage metachronal swimming of euphausiids». DOI del preprint 10.1101/2020.06.30.180851.
Argomento: robot «krillbot»; ritardo di fase fra i pleopodi.
- ritardo di fase ottimo φ (avanti veloce) = 15–25 % del ciclo — pag. 2
- lunghezza del corpo = 2,7 cm (E. pacifica), 1,0–5,5 cm (E. superba), 46,4 cm (robot) — pag. 22, tab. 2
- lunghezza del pleopodo = 0,25 cm (E. pacifica), 0,65 cm (E. superba), 7,62 cm (robot) — pag. 22, tab. 2
- ampiezza massima = 111° (Ep, avanti veloce); E. superba 76° (librarsi) e 105° (avanti veloce) — pag. 22, tab. 2
- frequenza: E. pacifica 5,6 (librarsi) e 10,9 (avanti veloce) Hz; E. superba 3 e 6,2 Hz; robot 2,5 Hz — pag. 22, tab. 2
- velocità: E. pacifica 2,6 e 15,5 cm s⁻¹ (1 e 4,84 BL/s); E. superba 1 e 12,6 cm s⁻¹ (0,26 e 4,0 BL/s) — pag. 22, tab. 2
- avanzamento per colpo: E. pacifica 0,46 e 0,44 BL; E. superba 0,09 e 0,65 BL — pag. 22, tab. 2
- rapporto di avanzamento: E. pacifica 0,096 e 0,29; E. superba 0,039 e 0,19 — pag. 22, tab. 2
- Re: E. pacifica 135 e 264; E. superba 310–360 e 380–1400 — pag. 22, tab. 2
- St di E. superba = 0,37 (librarsi) e 0,38 (avanti veloce) — pag. 22, tab. 2
- fluido del robot: ρ = 1225 kg m⁻³, ν = 100 mm² s⁻¹ — pag. 10

### A15. `jeb249330.pdf`
Tack N.B., Santos S.O., Wilhelmus M.M. (2025) «Going around the bend to understand the role of leg coalescence in metachronal swimming». J. Exp. Biol. (manoscritto accettato). DOI 10.1242/jeb.249330.
Argomento: piegamento passivo e aggregazione dei pleopodi nel colpo di ritorno (Palaemonetes vulgaris e robot).
- lunghezza del corpo = 3,11 ± 0,25 cm; acqua a 21 °C, 30 ‰ — pag. 5
- Re dell'appendice = U_tip,max L/ν ≈ 1720 (ν = 1,019 × 10⁻⁶ m² s⁻¹); nuoto stazionario Re ≈ 310 — pag. 9 e app.
- rigidezza flessionale delle rami: 1,7 volte maggiore con forza applicata posteriormente (verso del colpo) che anteriormente — pag. 16
- curvatura normalizzata W/R = 1,26 ± 0,21 (endopodite) e 1,11 ± 0,14 (esopodite) — pag. 16, tab. 1
- curvatura κ/L nel ritorno ∝ ω (legge di potenza: 5,84 × 10⁻⁷ ω^1,66 + 0,04; R² = 0,78); nel colpo è lineare (1,39 × 10⁻⁵ ω + 0,04) — app. (testo grezzo, figura S4)
- riduzione di C_D nel ritorno con rami flessibili rispetto a rigidi (P1…P5) = 30,2; 41,0; 66,4; 75,8; 42,6 % — pag. 17
- il coefficiente di spinta nel colpo non cambia — pag. 17
- aggregazione fra zampe adiacenti = 43,6 ± 4,7; 34,8 ± 4,8; 28,6 ± 4,2 % del ritorno — pag. 19
- spinta netta durante l'aggregazione = +30,2 % — pag. 1

### A16. `s00227-024-04531-1.pdf`
Tack N.B., Oliveira Santos S., Gemmell B.J., Wilhelmus M.M. (2024) «Ups and downs: copepods reverse the near-body flow to cruise in the water column». Mar. Biol. 171:207. DOI 10.1007/s00227-024-04531-1.
Argomento: crociera verso l'alto («puller») e verso il basso («pusher») in Temora longicornis (21 °C).
- prosoma = 6,34–7,76 × 10⁻⁴ m; larghezza 4,41–4,52 × 10⁻⁴ m — pag. 3, tab. 1
- Re = 0,93 e 2,96 (verso l'alto); 7,37 e 6,02 (verso il basso) — pag. 3, tab. 1
- velocità = 2,37 e 6,99 BL s⁻¹ (alto); 12,54 e 10,78 BL s⁻¹ (basso) — pag. 3, tab. 1
- frequenza delle zampe = 57,69–61,22 s⁻¹ — pag. 3, tab. 1
- angolo di partenza del colpo (normalizzato a 180°) = 0,23–0,28 (alto) e 0,47–0,57 (basso) — pag. 3, tab. 1

### A17. `s00227-025-04680-x.pdf`
Connor A.A., Mohaghar M., Webster D.R. (2025) «Hydrodynamics of active metachronal swimming modes in Antarctic krill, Euphausia superba». Mar. Biol. 172:135. DOI 10.1007/s00227-025-04680-x.
Argomento: tomo-PIV del krill antartico in avanti veloce e capovolto.
- avanti veloce: 5,9 ± 1,0 cm s⁻¹ = 2,1 ± 0,4 BL s⁻¹; periodo metacronale 0,2 s — pag. 4 e 9
- capovolto: 7,8 ± 2,1 cm s⁻¹ = 2,8 ± 0,8 BL s⁻¹ (BL = 2,8 cm); periodo 0,15 s — pag. 4 e 9
- confronto con Murphy 2011 (citato): 1,6 BL s⁻¹ e 0,26 s in media; il più veloce 2,1 BL s⁻¹ e 0,2 s — pag. 9
- velocità da letteratura: fino a decine di cm s⁻¹ nella fuga; 0,4 cm s⁻¹ nel librarsi — pag. 8

### A18. `s40736-018-0036-9.pdf`
Bonnard B., Chyba M., Rouot J., Takagi D. (2018) «Sub-Riemannian geometry, Hamiltonian dynamics, micro-swimmers, copepod nauplii and copepod robot». Pacific J. Math. Ind. 10:2. DOI 10.1186/s40736-018-0036-9.
Argomento: modello matematico (forza resistiva, simile al nuotatore di Purcell) del colpo ottimo nei naupli.
Nessun valore biologico utile (solo formalismo ed efficienza geometrica del colpo).

---

## B. Articolazioni, cartilagine, osso, morfogenesi

### B1. `paper_w_a879f7ba-7e75-4119-b55c-5e72a50816e5.pdf`
Carter D.R., Wong M. (2003) «Modelling cartilage mechanobiology». Phil. Trans. R. Soc. Lond. B 358:1461–1471. DOI 10.1098/rstb.2003.1346.
Argomento: modelli FE della cartilagine; l'indice osteogenico (OI).
- forma esatta dell'indice: OI = Σ_i (σ_s + k σ_h), sommato sui cicli di carico; σ_s è lo sforzo di taglio ottaedrico (sempre positivo), σ_h lo sforzo idrostatico (negativo in compressione) — pag. 6 (pag. 1466 della rivista), eq. 3.1
- costante k = 0,3–1,0, «trovata per tentativi»; il valore originale è in Carter & Wong 1988, che non è nella cartella — pag. 6
- modulo di taglio dinamico della cartilagine bovina ≈ 2–3 MPa — pag. 2
- modello elastico: E = 2G(1+ν), ν = 0,47–0,50, E = 6 MPa (G = 2 MPa) — pag. 2, eq. 2.1
- composizione: acqua ≈ 70 %, collagene II 20 %, proteoglicani 6 %, altro 4 % — pag. 2
- matrice solida drenata ≈ 10 volte più rigida in trazione che in compressione — pag. 3
- cartilagine fetale poroelastica: H_a = 1,8 MPa, ν_s = 0,058, k = 1 × 10⁻¹⁵ m⁴ N⁻¹ s⁻¹; osso neoformato E = 500 MPa, ν = 0,2 — pag. 5, fig. 4
- pressione idrostatica intermittente 2,8–10 MPa: aumenta l'espressione della matrice (citazione) — pag. 9
- regole qualitative: la pressione idrostatica inibisce crescita e ossificazione; il taglio ottaedrico (o la trazione) le accelera — pag. 4 e 8
- non c'è un valore numerico di soglia del meccanostato

### B2. `Mechanobiological-simulations-of-prenatal-joint-mor_2014_Journal-of-Biomecha.pdf` (zip 00-52-58)
Giorgi M., Carriero A., Shefelbine S.J., Nowlan N.C. (2014) «Mechanobiological simulations of prenatal joint morphogenesis». J. Biomech. 47:989–995. DOI 10.1016/j.jbiomech.2014.01.002.
Argomento: crescita 3D di articolazioni a cerniera e sferiche guidata dalla pressione idrostatica.
- crescita totale dε/dt = ε̇_b + ε̇_m — pag. 3
- crescita biologica ε̇_b = C_d = k(0,14 − 0,87ξ + 4,40ξ² − 2,66ξ³), con k = 11 × 10^(±3) (il segno dell'esponente si è perso nell'estrazione; i segni del polinomio sono ricostruiti, i glifi mancano); vale il 75–85 % della crescita totale — pag. 3
- crescita meccanica ε̇_m = C_d (Σσ_h/N) per carichi statici e −C_d (Σσ_h/N) per carichi dinamici: la compressione statica inibisce, quella dinamica promuove — pag. 3
- cartilagine E = 1,1 MPa, ν = 0,49; capsula sinoviale E = 0,287 kPa, ν = 0,4 — pag. 2
- spostamento imposto = 10 µm (forza ≈ 0,1 mN); sforzo muscolare embrionale S = 1,11 mN mm⁻² — pag. 2
- iterazioni: 2 statiche e 8 dinamiche; escursione della cerniera 45°→120°; sferica ±40° su due piani — pag. 2–3

### B3. `JBiomech_post_review.pdf`
Nowlan N.C., Murphy P., Prendergast P.J. «A dynamic pattern of mechanical stimulation promotes ossification in avian embryonic long bones». Manoscritto post-revisione, J. Biomech. (2007 secondo il CSV Undermind, DOI 10.1016/j.jbiomech.2007.09.031).
Argomento: FE dei rudimenti dell'arto di pollo (HH32–HH34) attorno alla prima ossificazione.
- cartilagine non mineralizzata / mineralizzata: E = 1,1 / 117 MPa; k = 6,7 × 10⁻¹⁵ / 6,7 × 10⁻¹⁶ m⁴ N⁻¹ s⁻¹; ν = 0,25 / 0,30 — pag. 8
- stimolo (da Prendergast 1997) S = γ_oct/a + v/b, con a = 0,0375 e b = 3 µm s⁻¹ — pag. 9
- forza muscolare per unità di area (pollo embrionale) = 1,11 mN mm⁻² — pag. 7
- risoluzione OPT = 15 µm; collare osseo 1–1,5 giorni dopo; stadi ≈ 7, 8, 9 giorni di incubazione — pag. 5 e 11

### B4. `Dynamic patterns.pdf`
Roddy K.A., Kelly G.M., van Es M.H., Murphy P., Prendergast P.J. (2010, articolo in stampa; il PDF non riporta volume e pagine) «Dynamic patterns of mechanical stimulation co-localise with growth and cell proliferation during morphogenesis in the avian embryonic knee joint». J. Biomech. DOI 10.1016/j.jbiomech.2010.08.039.
Argomento: stimoli biofisici e crescita dei condili del ginocchio di pollo.
- modulo di Young da AFM = 0,535 ± 0,072 kPa (cartilagine embrionale) e 0,287 ± 0,066 kPa (interzona) — pag. 2 e 6
- valore di letteratura citato = 1,11 ± 0,62 MPa — pag. 6
- porosità = 0,8; ν = 0,25 — pag. 2
- permeabilità = 6,7 × 10^? m⁴/Ns (esponente perso nell'estrazione; la stessa fonte Tanck 2000 dà 10⁻¹⁵ in B3) — pag. 2
- forza muscolare per unità di area = 1,11 mN mm⁻² — pag. 2–3
- il condilo mediale cresce ≈ 6,5 % più del laterale (HH30–HH34) — pag. 4

### B5. `paper_w_5258683f-3373-40ce-9993-1401a064d841.pdf`
Roddy K.A., Prendergast P.J., Murphy P. (2011) «Mechanical Influences on Morphogenesis of the Knee Joint Revealed through Morphological, Molecular and Computational Analysis of Immobilised Embryos». PLoS ONE 6:e17526. DOI 10.1371/journal.pone.0017526.
Argomento: effetto dell'immobilizzazione (decametonio, 0,5 %) sulla forma del ginocchio di pollo.
- dopo 4 e 5 giorni di immobilizzazione la separazione fra femore e tibiotarso si riduce del 30,1 % e 35,6 % (anche 30,2 % e 36 %, p < 0,001) — pag. 4, tab. 2
- nel testo non ci sono parametri del materiale né costanti di crescita

### B6. `paper_w_064eec2a-3e9b-4f07-8040-977b6e8eca0d.pdf`
Khatib N., Parisi C., Nowlan N.C. (2021) «Differential effect of frequency and duration of mechanical loading on fetal chick cartilage and bone development». Eur. Cells Mater. 41:531–545. DOI 10.22203/eCM.v041a34.
Argomento: carico ciclico in vitro su arti di embrione di pollo (giorno 7).
- frequenze di flesso-estensione = 0,33 Hz (bassa) e 0,67 Hz (alta); in vivo ≈ 0,5 Hz — pag. 1 e 3
- durata = periodi di 2 h, 1, 2 o 3 volte al giorno — pag. 1
- citato: effetto crescente fino a circa 12 h al giorno, poi plateau — pag. 11
- il carico 3 volte al giorno aumenta la forma dei condili più di 1 volta al giorno (risultati come p-value e figure) — pag. 5–9

### B7. `joa0214-0768.pdf`
Plochocki J.H., Ward C.V., Smith D.E. (2009) «Evaluation of the chondral modeling theory using fe-simulation and numeric shape optimization». J. Anat. 214:768–777. DOI 10.1111/j.1469-7580.2009.01070.x.
Argomento: ottimizzazione di forma 2D del ginocchio guidata dalla pressione idrostatica.
- soglie di pressione idrostatica (citate): 1–10 MPa intermittente mantiene i condrociti; > 10 MPa rallenta o arresta la differenziazione — pag. 1–2
- cartilagine E = 6,0 MPa, ν = 0,49; menisco E = 20 MPa, ν = 0,20 — pag. 2
- obiettivo f(x) = 1,34 → 1,76 MPa in 5 iterazioni BFGS (convergenza Δf < 0,0001) — pag. 4
- incongruenze articolari dell'ordine dello 0,3 % aumentano molto le concentrazioni di contatto (citazione) — pag. 1

### B8. `main.pdf`
Brunt L.H., Norton J.L., Bright J.A., Rayfield E.J., Hammond C.L. (2015) «Finite element modelling predicts changes in joint shape and cell behaviour due to loss of muscle strain in jaw development». J. Biomech. 48:3112–3122. DOI 10.1016/j.jbiomech.2015.07.017.
Argomento: mandibola di zebrafish (3–5 dpf) senza muscoli; FE delle deformazioni.
- cartilagine E provata = 1,1, 3,1 e 6,1 MPa; scelta 1,1 MPa (fisiologica); interzona E = 0,25 o 0,75 MPa; ν = 0,25 — pag. 2 e 5, fig. 1, tab. 1
- deformazioni nell'interzona entro ±3500 µε — pag. 6 e 9

### B9. `rspb.2022.0621.pdf` e `2021.08.28.458034.full.pdf` (versione pubblicata e preprint)
Comellas E., Farkas J.E., Kleinberg G., Lloyd K., Mueller T., Duerr T.J., Muñoz J.J., Monaghan J.R., Shefelbine S.J. (2022) «Local mechanical stimuli correlate with tissue growth in axolotl salamander joint morphogenesis». Proc. R. Soc. B 289:20220621. DOI 10.1098/rspb.2022.0621. Preprint: DOI 10.1101/2021.08.28.458034.
Argomento: modello poroelastico di crescita del gomito di axolotl.
- crescita = velocità di stiramento biologica costante ϑ̇_b + componente meccanica proporzionale alla pressione di poro del fluido — preprint pag. 7–8
- ciclo di flesso-estensione di ≈ 1 s con incrementi di 0,01 s; contorno di pressione 1 kPa — rspb pag. 5; preprint pag. 8
- trattamento: dosi da 50 µg kg⁻¹ da 22 a 32 dpa; animale di 3 cm a 17 dpa — rspb pag. 2
- i parametri del materiale (permeabilità adattata da prove di rilassamento) sono nel materiale supplementare, che non è nella cartella

### B10. `154_OESG2024_bone_growth_figure.pdf`
Figura senza autori né DOI (didascalia «OESG2024»). 1 pagina: crescita delle piastre di accrescimento del femore in bambini a sviluppo tipico e con PCI.
- unica informazione: OI espresso in mesi⁻¹ (mappa a colori) — pag. 1
- nessun valore numerico

### B11. `1-s2.0-S1751616126001451-main.pdf`
Mukherjee S., Wilson W., Geris L. (2026) «From human joints to bioreactor setups: Quantifying mechanical stimuli in cartilage physiology and regeneration». J. Mech. Behav. Biomed. Mater. 180:107476. DOI 10.1016/j.jmbbm.2026.107476.
Argomento: FE del ginocchio in appoggio confrontato con i bioreattori.
- ginocchio nativo durante il passo: sforzo principale massimo ≈ 4,5 MPa; pressione di poro ≈ 5 MPa — pag. 1
- tappo osteocondrale con compressione non confinata al 10 %: sforzo ≈ 7,5 MPa e pressione di poro ≈ 4 MPa — pag. 1
- costrutti TE: sforzi ≈ 100 volte inferiori a quelli fisiologici e velocità del fluido 10 volte superiori; la pressione idrostatica di 5 MPa eguaglia la pressione di poro nativa — pag. 1
- geometria: cartilagine 2 mm; cartilagine calcificata 0,2 mm; corticale subcondrale 0,36 mm; trabecolare 3,64 mm; tappo di 8 mm — pag. 2
- i parametri del materiale sono nella tab. S1, che non è inclusa

### B12. `paper_w_f189bb0d-674a-41e7-9ae8-ad0ea3e9f51f.pdf`
Stańczak M., Kacprzak B., Hagner-Derengowska M. (2026) «From Joint Loading to Osteoarthritis: A Multiscale Review of Knee Mechanobiology and Digital Modelling». Int. J. Mol. Sci. 27:7462. DOI 10.3390/ijms27167462.
Argomento: rassegna sulla meccanobiologia del ginocchio.
- cartilagine: modulo aggregato/di equilibrio ≈ 0,1–2 MPa; permeabilità ≈ 0,1–10 × 10⁻¹⁵ m⁴ (N s)⁻¹; frazione di fluido ≈ 65–85 %; modulo in trazione ≈ 5–25 MPa — pag. 10, tab. 3
- menisco: modulo circonferenziale ≈ 100–300 MPa — pag. 10, tab. 3
- legamento: modulo tangente lineare ≈ 100–300 MPa — pag. 10, tab. 3
- osso trabecolare: E apparente ≈ 0,05–2 GPa — pag. 10, tab. 3
- condrocita E ≈ 0,3–1 kPa; matrice pericellulare E ≈ 20–70 kPa (23–24 kPa nel cane, 62–69 kPa nell'uomo) — pag. 10, tab. 3; pag. 17
- liquido sinoviale: viscosità apparente ≈ 0,01–1 Pa·s — pag. 10, tab. 3
- rimodellamento: dρ/dt = B(U/ρ − k), con U = ½σ:ε e una «zona pigra» (Huiskes); B e k non hanno valori numerici — pag. 9; app. A, eq. A10
- meccanostato di Frost descritto solo in modo qualitativo, senza soglie numeriche — pag. 8–9

### B13. `1-s2.0-S0264127522010899-main.pdf`
Marquez-Florez K., Arroyave-Tobón S., Linares J.-M. (2023) «From biological morphogenesis to engineering joint design: A bio-inspired algorithm». Mater. Des. 225:111466. DOI 10.1016/j.matdes.2022.111466.
Argomento: regole di crescita della cartilagine (inibizione idrostatica) per dare forma a superfici di contatto; anche tema 5.
- regola: crescita G_f = β·σ̄_h solo se σ_h ≤ 0 e σ_vm ≤ σ_lim nella zona di lunghezza κl; la crescita è applicata come espansione termica — pag. 6, algoritmo
- parametri fissati: ν dei corpi = 0,3; ν della capsula = 0,49; F = 100 N/mm²; E = 100 GPa; l = 5 mm — pag. 7 e 9
- ottimo trovato con superficie di risposta: σ̄_lim = 0,2829; E/E_c = 8028; a₀ = 0,0560; 20 passi di crescita — pag. 8
- risultato: von Mises massimo = 25,8 % dell'iniziale (16,1 % con profilo levigato); previsione Y_opt = 21,28 ± 4,96 % — pag. 8–9
- costo di calcolo ≈ 20 min per 20 passi — pag. 7

### B14. `main_hernandez-aristizaba_etal_2023-_hal.pdf`
Hernandez-Aristizabal D., Arroyave-Tobón S., Linares J.-M. (2024) «Bio-inspired Generative Design for Contact Interfaces». Procedia CIRP (34th CIRP Design Conf.), pp. 245–249. DOI 10.1016/j.procir.2024.03.011 (HAL hal-04922862).
Argomento: progetto generativo dei profili di contatto con crescita bio-ispirata e usura; anche tema 5.
- materiale: E = 210 GPa; ν = 0,3; coefficiente di usura κ = 5 × 10⁻¹³ Pa⁻¹ — pag. 5, tab. 1
- crescita: α_g = 5 GPa; τ_lim = 0,5; σ_lim = 0,5; β = 3,6; R = 45,87 — pag. 5, tab. 2
- lunghezza di contatto iniziale = 4,5 mm (metà di quella voluta) — pag. 5
- velocità asintotica della profondità di usura = 55,55 µm/mm³ — pag. 5, fig. 5

### B15. `Penetration-of-cutting-tool-into-cortical-bone--Experimental_2014_Journal-of.pdf` (zip 00-52-58)
Li S., Abdel-Wahab A., Demirci E., Silberschmidt V.V. (2014) «Penetration of cutting tool into cortical bone: Experimental and numerical investigation of anisotropic mechanical behaviour». J. Biomech. 47:1117–1126. DOI 10.1016/j.jbiomech.2013.12.019.
Argomento: osso corticale bovino (femore) trasversalmente isotropo.
- E1 (lungo gli osteoni) = 23,2 / 19,3 / 21,1 / 15,1 GPa (anteriore / posteriore / mediale / laterale) — pag. 3, tab. 1
- E2 = E3 = 13,2 / 9,9 / 14,7 / 11,2 GPa — pag. 3, tab. 1
- ν12 = ν13 = 0,27; ν23 = 0,39; G12 = G13 = 6,1 GPa — pag. 3, tab. 1
- densità = «2» con unità «kg/m³» nella tabella (verosimilmente 2 g cm⁻³) — pag. 3, tab. 1
- deformazione di snervamento εy1 = 1 %; di rottura 2 % — pag. 3, tab. 1
- tenacità J_IC1 = 1534–2664 N/m; J_IC2 = 3029–4765 N/m — pag. 3, tab. 1
- parametri di Hill: F = 2,8, G = 0,5, H = 0,5, L = 3, M = 6, N = 6 — pag. 4, tab. 2
- anisotropia della forza di penetrazione (perpendicolare/parallela agli osteoni) = 1,43–2,15 — pag. 4, tab. 4

### B16. `Patellar-mechanics-during-simulated-kneeling-in-the-nat_2014_Journal-of-Biom.pdf` (zip 00-52-58)
Abo-Alhol T.R., Fitzpatrick C.K., Clary C.W., Cyr A.J., Maletsky L.P., Laz P.J., Rullkoetter P.J. (2014) «Patellar mechanics during simulated kneeling in the natural and implanted knee». J. Biomech. 47:1045–1051. DOI 10.1016/j.jbiomech.2013.12.040.
Argomento: rotula nell'inginocchiamento, naturale e con protesi.
- cartilagine articolare E = 12 MPa, ν = 0,45; cemento osseo E = 3400 MPa, ν = 0,3 — pag. 2
- osso: E = 1990 ρ^3,46 (ρ = densità apparente dalla TC) — pag. 3
- carico sul quadricipite = 90 N — pag. 2

---

## C. Muscolo: meccanica e costo metabolico

### C1. `Advances-in-understanding-the-energetics-of-muscle-c_2023_Journal-of-Biomech.pdf` (zip 01-10-07)
Barclay C.J., Curtin N.A. (2023) «Advances in understanding the energetics of muscle contraction». J. Biomech. 156:111669. DOI 10.1016/j.jbiomech.2023.111669.
Argomento: rassegna sull'energetica muscolare; tabella per specie e tipo di fibra.
I valori seguenti sono tutti dalla pag. 5, tab. 2, nell'ordine rana sartorio (veloce, 0 °C) / tartaruga retto femorale (lenta, 0 °C) / gattuccio bianco (veloce, 12 °C) / topo soleo (lento, 30 °C) / topo EDL (veloce, 30 °C) / ratto soleo (lento, 27 °C) / ratto EDL (veloce, 27 °C):
- F0 = 200 / 188 / 241 / 226 / 193 / 205 / 209 (kPa)
- v_max = 1,3 / 0,28 / 3,8 / 5,2 / 8,9 / 2,8 / 7,8 (lunghezze di fibra s⁻¹)
- curvatura di Hill a/F0 = 0,25 / 0,07 / 0,24 / 0,16 / 0,47 / 0,19 / 0,27
- calore isometrico stazionario ḣ_I = 14 / 0,35 / 70 / 49 / 195 / 73 / 133 (mW g⁻¹)
- potenza massima = 20 / 2,3 / 91 / 60 / 100 / 16 / 22 (mW g⁻¹)
- potenza normalizzata massima = 0,096 / 0,042 / 0,093 / 0,073 / 0,13 / 0,085 / 0,096
- rendimento meccanico = 45 / 75 / 33 / 45 / 30 / 36 / 27 (%)
- rendimento dei ponti trasversali = 29 / 47 / 22 / 31 / 21 / 34 / 24 (%)
- rendimento complessivo = 22 / 35 / 15 / 21 / 13 / 19 / 14 (%)
Altri valori:
- l'attivazione (pompe ioniche) vale il 25–45 % del consumo di ATP in isometria — pag. 1; nella rana semitendinoso h_A = 26 % del calore iniziale — pag. 5
- il 30–40 % dei ponti è attaccato in isometria — pag. 7
- potenza massima a ≈ 30–35 % di v_max; rendimento massimo a 20–30 % di v_max — pag. 6 e 8
- rendimento mitocondriale ≈ 80 %; per la rana: 0,26 × 0,8 = 21 % complessivo — pag. 8
- in allungamento fino al 57 % del lavoro in ingresso viene immagazzinato — pag. 7

### C2. `The-energetics-of-muscle-contractions-resembling-in-v_2023_Journal-of-Biomec.pdf` (zip 01-10-07)
Curtin N.A., Barclay C.J. (2023) «The energetics of muscle contractions resembling in vivo performance». J. Biomech. 156:111665. DOI 10.1016/j.jbiomech.2023.111665.
Argomento: rendimento nei work-loop.
I valori seguenti sono tutti dalla pag. 3, tab. 1, nell'ordine gattuccio bianco (12 °C; due studi) / gattuccio rosso (12 °C) / topo EDL (31 °C) / topo soleo (31 °C) / coniglio peroneo (25 °C) / mucca FCU (25 °C) / gnu FCU (25 °C):
- rendimento massimo osservato = 41 e 37,5 / 50,7 / 34 / 52 / 27 / 42 / 63 (%)
- frequenza a rendimento massimo = 2,0–2,5 e 1,25 / 0,78 / 6–12 / 2–3 / 1,8 / 0,5 / 0,5 (Hz)
- potenza massima osservata = 46,9 e 42,2 / 3,23 / 70 / 18 / 4,87 / n.d. / 4 (mW g⁻¹)
- frequenza a potenza massima = 3,5 e 5,0 / 1,02 / 6 / 2–3 / 1,7 / 0,5 (Hz)
- ampiezza di deformazione = ±3,35–9 % di l0
- fase dello stimolo a potenza massima = da −7 a −15 % del ciclo
- duty cycle a potenza massima ≈ 0,3–0,43

### C3. `jeb249966.pdf`
Konno R.N., Lichtwark G.A., Dick T.J.M. (2025) «Using physiologically-based models to predict in vivo skeletal muscle energetics». J. Exp. Biol. (manoscritto accettato). DOI 10.1242/jeb.249966.
Argomento: modello di Hill con calori di mantenimento, accorciamento e recupero, confrontato con 3 esperimenti sull'uomo.
- calore Q̇ = r₂ ε̇ + r₁ (normalizzato a F0 l0), dopo scala a 35 °C: r₁ = 0,618 s⁻¹ e r₂ = 0,234 per il lento (soleo); r₁ = 2,792 s⁻¹ e r₂ = 0,697 per il veloce (EDL) — pag. 39, tab. 2
- r₁ per dataset (SOL / EDL): Barclay 1996 = 0,62 / 2,79; Barclay 2010 = 0,38 / 1,13; Lichtwark 2010 = 0,74 / n.d. (s⁻¹) — pag. 40, tab. S1
- r₂ per dataset (SOL / EDL): Barclay 1996 = 0,23 / 0,70; Barclay 2010 = 0,11 / 0,07; Lichtwark 2010 = 0,09 / n.d. — pag. 40, tab. S1
- topo SOL: ε̇_max = 3,15 s⁻¹; κ (curvatura forza-velocità) = 0,20; F0 = 90,6 mN; m = 0,87 mg; l0 = 9,7 mm — pag. 41, tab. S2
- topo EDL: ε̇_max = 5,61 s⁻¹ (prima della correzione per la temperatura); κ = 0,37; F0 = 136,5 mN; m = 1,04 mg; l0 = 9,75 mm — pag. 41, tab. S2
- σ0 = 20,6 × 10⁵ N m⁻² (SOL) e 22,6 × 10⁵ N m⁻² (EDL); densità del muscolo ρ = 1,06 × 10⁶ g m⁻³ — pag. 41, tab. S2
- Q10 = 4 (calore), 3,5 (potenza), 2 (ε̇_max) — pag. 8; pag. 40
- r_rec = 1 (calore di recupero = energia iniziale) — pag. 8
- F0 = 4775 N per il vasto (50 % di fibre lente) e 3100 N per il soleo; l0 = 0,095 m (vasto laterale) e 0,0386 m (soleo) — pag. 10–11
- il modello sottostima i costi: per esempio ≈ 54 % previsto contro ≈ 200 % misurato al variare della lunghezza; ≈ 7 % della variazione con la frequenza — pag. 14 e 17

### C4. `2026.06.24.734405v1.full.pdf`
Konno R.N., Lichtwark G.A., Dick T.J.M. (2026, preprint bioRxiv) «A time-dependent mechano-bioenergetics model of muscle contraction». DOI 10.64898/2026.06.24.734405.
Argomento: Ca²⁺, ponti trasversali e recupero ATP–PCr nel tempo; topo soleo e EDL.
- τ_act = 0,038 s (lento) e 0,011 s (veloce); τ_deact = 0,051 e 0,011 s; Hill n = 1,99 e 2,89; [Ca]₅₀ = 0,25 e 0,45 — pag. 7, tab. 1
- ε̇_ce,max = 6 l0 s⁻¹ (lento) e 11 l0 s⁻¹ (veloce) — pag. 7, tab. 1
- valori sperimentali di ε̇_max = 5,2 s⁻¹ (soleo) e 8,9 s⁻¹ (EDL) — pag. 9
- ΔG_ATP = 60 × 10³ J mol⁻¹ — pag. 5 e 7
- concentrazioni iniziali: [ATP]₀ = 5,3 mM; [PCr]₀ = 21,1 mM; Cr totale = 29,5 mM — pag. 7, tab. 1
- K_ADP = 0,058 mM; V_CK = 100 mM s⁻¹; K_eq = 1,77 × 10² — pag. 7, tab. 1
- costanti ottimizzate, lento (soleo): r_cxb = 0,247 W (F0 l0)⁻¹; r_cat = 0,0295 J (F0 l0)⁻¹; r_short = 0,126; s_cxb = 0,567 — pag. 10, tab. 3
- costanti ottimizzate, veloce (EDL): r_cxb = 0,763; r_cat = 0,0199; r_short = 0,105; s_cxb = 0,257 — pag. 10, tab. 3
- recupero: r_rec = 0,0825 J µmol⁻¹; n_ox = 0,742; φ_ox,max = 4,051 mmol s⁻¹ — pag. 10, tab. 4
- 35 °C, soleo (esperimento / modello): τ_r = 11,1 ± 0,8 / 11,6 s; ε_init = 0,30 ± 0,01 / 0,346; ε_tot = 0,126 ± 0,007 / 0,144; R = 1,3 ± 0,1 / 1,40 — pag. 11, tab. 5
- 35 °C, EDL (esperimento / modello): τ_r = 10,8 ± 1,2 / 11,5 s; ε_init = 0,23 ± 0,01 / 0,233; ε_tot = 0,117 ± 0,005 / 0,097; R = 1,00 ± 0,07 / 1,405 — pag. 11, tab. 5
- si assume che il 60 % del calore isometrico venga dai ponti trasversali — pag. 9

### C5. `2501.00723v1.pdf`
Muralidhar S.S., Heitman K., Walcott S.C., Srinivasan M. (2025, arXiv:2501.00723) «Metabolic energy expenditure for time-varying isometric forces».
Argomento: costo metabolico di coppie isometriche sinusoidali nell'uomo.
- modello Ė = a₀ + a₁F^γ₁ + a₂(Ḟ⁺)^γ₂ + a₃(Ḟ⁻)^γ₂ — pag. 3–4, eq. 3
- esponenti γ₁ = 1,36 (forza o coppia) e γ₂ = 2,55 (velocità di forza); R² = 79,4 % — pag. 4, fig. 3
- coefficienti a₃ = 0,0155 (forza che cala) e a₂ = 0,0049 (forza che sale), circa 3 volte; nel riassunto «≈ 4 volte» — pag. 1 e 4
- l'esclusione del termine di velocità aumenta l'errore del 5 % — pag. 4

### C6. `2020.08.25.266965.full.pdf`
van der Zee T.J., Kuo A.D. (preprint bioRxiv 2020; pubblicato in J. Exp. Biol. 2021 secondo il CSV) «The high energetic cost of rapid force development in cyclic muscle contraction». DOI 10.1101/2020.08.25.266965.
Argomento: costo della velocità di forza nell'estensione ciclica del ginocchio (N = 9, 22 N·m, 0,5–2,5 Hz).
- metabolismo netto = 10,5 → 46,7 W fra 0,5 e 2,5 Hz — pag. 1
- Ė_net = c₂f² + c₁f + c₀; c₁ = 3,33 (= 1/(0,6 × 0,5): resa ATP dal cibo ≈ 60 %, ponti ≈ 50 %) — pag. 7
- coefficiente per la velocità di forza = 3,2 ± 1,4 J·s; per la forza nel tempo = 7,9 ± 10,2 W — pag. 9
- costo per contrazione ∝ velocità di forza di picco: 2,6 ± 1,9 × 10⁻³ m·s — pag. 9
- a 2,5 Hz il costo si divide in velocità di forza 19,1 W (41 %), lavoro 19,7 W (42 %), forza 7,9 W (17 %) — pag. 9

### C7. `2021.02.10.430661.full.pdf` e `2021.02.10.430661.full (1).pdf` (duplicati)
Beck O.N., Schroeder J.N., Trejo L.H., Franz J.R., Sawicki G.S. (preprint bioRxiv 2021; pubblicato in J. Appl. Physiol. 2022 secondo il CSV) «Relatively Shorter Muscle Lengths Increase the Metabolic Rate of Cyclic Force Production». DOI 10.1101/2021.02.10.430661.
Argomento: soleo a 90°, 105° e 120° di caviglia; lunghezza del fascicolo e costo.
- passando da 90° a 120° di caviglia la lunghezza minima del fascicolo cala del 17 % e il costo metabolico sale in media del 208 % (189 % e 228 % ai due momenti) — pag. 2 e testo
- citato (Hilber 2001): la forza è meno economica del 127 % a 0,8 L0 e del 177 % a 0,6 L0 — pag. 3
- metronomo = 1,5 Hz — testo

### C8. `jeb199158.pdf`
van der Zee T.J., Lemaire K.K., van Soest A.J. (2019) «The metabolic cost of in vivo constant muscle force production at zero net mechanical work». J. Exp. Biol. 222:jeb199158. DOI 10.1242/jeb.199158.
Argomento: compito dinamico contro isometrico a coppia di ginocchio quasi costante.
- coppia = 15,2 ± 1,7 N·m (dinamico) e 15,7 ± 1,7 N·m (isometrico) — pag. 1
- potenza positiva al ginocchio = 4,3 ± 0,5 W e 0,1 ± 0,1 W per gamba — pag. 1
- metabolismo lordo = 3,22 ± 0,46 W kg⁻¹ (dinamico) e 2,13 ± 0,36 W kg⁻¹ (isometrico) — pag. 1; pag. 7, tab.
- costo netto per unità di forza in isometria = 0,058 W N⁻¹ (contro 0,020 W N⁻¹ di Ortega 2015) — pag. 7

### C9. `jeb150284.pdf`
Gutmann A.K., Bertram J.E.A. (2017) «Metabolic cost of human hopping». J. Exp. Biol. 220:1654–1662. DOI 10.1242/jeb.150284.
Argomento: funzioni di costo (lavoro, forza, velocità di forza, impulso) nel saltellare.
- con il solo impulso muscolare si spiega il 92 % della varianza del costo per salto e il 66 % del costo per tempo per unità di peso — pag. 1
- modello a impulso: C/tempo = 0,0673 + 0,188·I_M/T (R² = 0,655) — pag. 5, tab. 2
- modello a lavoro: a₀ = 0,298, a₁ = 3,024, a₂ = 0,00263 (R² = 0,481) — pag. 5, tab. 2
- la nota della tab. 2 dice che le unità sono J hop⁻¹ N⁻¹
- costo misurato = 0,2–0,9 J hop⁻¹ N⁻¹; per altezza 2–6 J m⁻¹ N⁻¹ — testo, fig. 4

### C10. `jeb245614.pdf`
Jessup L.N., Kelly L.A., Cresswell A.G., Lichtwark G.A. (2023) «Linking muscle mechanics to the metabolic cost of human hopping». J. Exp. Biol. 226:jeb245614. DOI 10.1242/jeb.245614.
Argomento: frequenza e altezza del salto, EMG e fascicoli.
- frequenze provate = 1,9; 2,2; 2,5; 2,8 Hz (intervallo sostenibile secondo Gutmann & Bertram 2013: 1,4–3,2 Hz) — pag. 3
- risultato qualitativo: la potenza metabolica cresce al calare della frequenza e al crescere dell'altezza; nel testo estratto non ci sono altri valori per i parametri

### C11. `jeb117622.pdf`
Joumaa V., Fitzowich A., Herzog W. (2017) «Energy cost of isometric force production after active shortening in skinned muscle fibres». J. Exp. Biol. 220:1509–1515. DOI 10.1242/jeb.117622.
Argomento: fibre demembranate di psoas di coniglio a ≈ 15 °C, sarcomero da 3,0 a 2,4 µm.
- ATPasi per unità di forza = 30,9 ± 2,8 (isometrico) e 28,7 ± 2,4 (dopo accorciamento) mmol l⁻¹ mN⁻¹ s mm³ — pag. 1 e 3
- dopo accorciamento: forza −10,0 ± 1,8 %, rigidezza −11,0 ± 2,2 %, ATPasi assoluta −15,6 ± 3,0 % — pag. 1

### C12. `paper_w_84bed7b2-cb20-4ceb-b0cb-361add26ae3b.pdf`
Joumaa V., Fukutani A., Herzog W. (2021) «Energy Cost of Force Production After a Stretch-Shortening Cycle in Skinned Muscle Fibers: Does Muscle Efficiency Increase?». Front. Physiol. 11:567538. DOI 10.3389/fphys.2020.567538.
Argomento: costo per unità di forza dopo un ciclo allungamento-accorciamento (SSC).
- aumento di forza dopo SSC = 29,8 ± 3,2 % (sarcomero 2,6 µm) e 17,9 ± 1,8 % (3,0 µm) (± ES) — pag. 4
- aumento di rigidezza = 16 ± 1 % e 18 ± 2 % — pag. 4
- ATP per unità di forza: non cambia dopo SSC; dopo potenziamento residuo cala di oltre il 15 % (citato) — testo

### C13. `paper_w_bd375321-a35b-4d71-92d9-432a163e5763.pdf`
Lemaire K.K., Kistemaker D.A., Jaspers R.T., van der Laarse W.J., van Soest A.J. (2025) «Validation of the energetics of a Huxley muscle–tendon complex model using experimental data obtained from mouse soleus muscle». J. Exp. Biol. 228:jeb249242. DOI 10.1242/jeb.249242.
Argomento: modello di Huxley con O₂ misurato su fasci di soleo di topo a 32 °C.
- parametri fissi: sarcomero ottimo s_opt = 2,4 × 10⁻⁶ m; legame h = 1 × 10⁻⁸ m; g₁ = 100 Hz; deformazione SEE a F_max = 4 %; lunghezza di riposo PEE = 0,9 l_opt — pag. 5, tab. 1
- valori fittati per animale: F_max = 12–24 mN; l_CE,opt = 5,3–7,3 mm; lunghezza SEE = 2,1–2,9 mm — pag. 6, tab. 2
- costanti di velocità fittate: f₁ = 3,4 × 10² – 1,4 × 10³ Hz; g₂ = 1,6 × 10³ – 1,4 × 10⁵ Hz; g₃ = 1,3 × 10² – 3,9 × 10³ Hz — pag. 6, tab. 3
- tempi di attivazione: τ_act = 0,022–0,090 s; τ_deact = 0,053–0,083 s — pag. 6, tab. 3
- fibre di tipo I nei fasci = 37 ± 12 % (22–53 %), dato preso da Lemaire 2019 — pag. 6
- errore della previsione metabolica = 20,3 % (DS 12,6 %), pari a 4,3 W kg⁻¹ — pag. 1 e 8
- ampiezze di lunghezza = 4,0 ± 0,5 % di l_opt; stimolo 5 impulsi a 100 Hz — pag. 5

### C14. `journal.pcbi.1012411.pdf`
Luis I., Afschrift M., De Groote F., Gutierrez-Farewik E.M. (2024) «Insights into muscle metabolic energetics: Modelling muscle-tendon mechanics and metabolic rates during walking across speeds». PLoS Comput. Biol. DOI 10.1371/journal.pcbi.1012411.
Argomento: sei modelli metabolici nella simulazione del cammino.
- metabolismo del cammino da letteratura = 5,8 W/kg (1,36 m/s, BH04); 4,4 (1,2 m/s, UM03); ≈ 5 (1,3 m/s, UM10); 4 (1,46 m/s) — pag. 3
- metabolismo basale assunto = 1,2 W/kg — pag. 9
- rigidezza personalizzata del tendine d'Achille ≈ 160 N/mm (in vivo 141–170 N/mm) — pag. 10
- velocità provate = 55–145 % della preferita — pag. 4

### C15. `paper_w_1b9c3d1f-9c92-4ad3-acfe-3cfa0860fc0b.pdf`
Fletcher J.R., MacIntosh B.R. (2017) «Running Economy from a Muscle Energetics Perspective». Front. Physiol. 8:433. DOI 10.3389/fphys.2017.00433.
Argomento: rassegna sul costo della corsa dal punto di vista muscolare.
- pompe del Ca²⁺ = 30–40 % dell'energia in contrazione — pag. 2
- 1,5 ATP s⁻¹ per ponte trasversale (sartorio di rana); turnover ≈ 1 mmol kg⁻¹ s⁻¹; ciclo dell'ATP ≈ 180 ms — pag. 3
- V/V_max del gastrocnemio laterale in corsa ≈ 0,05; in salita ≈ 0,12 (citato) — pag. 9

### C16. `paper_w_78b80e9b-8695-4ad6-8461-5e855a358084.pdf`
Marchenko S.V. (2025/2026, arXiv:2512.13720v2) «Absement: Quantitative Assessment of Metabolic Cost during Quasi-Isometric Muscle Loading».
Argomento: espansione teorica del costo per piccole deviazioni di lunghezza.
- forma: E_met = P₀T + C₁ΔA_ℓ + C₂M₂,ℓ + R₃, con ΔA_ℓ = ∫x dt e M₂ = ∫x² dt; Π = Π_b + αa + βF_act — pag. 1 e 4
- nessun valore numerico sperimentale

### C17. `1940.pdf`
Seebacher F., Tallis J.A., James R.S. (2014) «The cost of muscle power production: muscle oxygen consumption per unit work increases at low temperatures in Xenopus laevis». J. Exp. Biol. 217:1940–1945. DOI 10.1242/jeb.101147.
Argomento: gastrocnemio di Xenopus, work-loop e O₂ a 15 e 25 °C.
- frequenza di potenza massima = 3 Hz (15 °C) e 7 Hz (25 °C); escursione ±5,5 % della lunghezza (11 % picco-picco) — pag. 5
- preparato: 0,13 ± 0,0068 g; 14,06 mm — pag. 5
- stimolo = 95–120 Hz — pag. 5
- risultato: a 15 °C serve più O₂ per unità di lavoro che a 25 °C; i valori assoluti sono solo nelle figure 2–5 (W kg⁻¹, kN m⁻², µmol O₂) — pag. 2–4

---

## D. Altri documenti dagli zip ScienceDirect

### D1. `Effects-of-leaflet-curvature-and-thickness-on-the-crimpin_2023_Journal-of-Bi.pdf` (zip 01-10-07)
Karakoç A., Aksoy O., Taciroğlu E. (2023) «Effects of leaflet curvature and thickness on the crimping stresses in transcatheter heart valve». J. Biomech. 156:111663. DOI 10.1016/j.jbiomech.2023.111663.
Argomento: valvola percutanea; utile solo come tessuto molle anisotropo (tema 4).
- pericardio bovino, modello di Fung: ρ = 1,06 × 10⁻⁹ t mm⁻³ (= 1060 kg m⁻³) — pag. 4, tab. 1
- coefficienti di Fung: b₁₁₁₁ = 62,28; b₂₂₂₂ = 132,12 (anisotropia ≈ 2,1); b₁₁₂₂ = 26,97; b₁₂₁₂ = 31,14; c = 5,01; D = 1 × 10⁻⁶ — pag. 4, tab. 1
- tessuto PET: E = 1,66 GPa; ν = 0,43 — pag. 4, tab. 1

### D2. `Differences-in-lower-extremity-joint-stiffness-during-dro_2023_Journal-of-Bi.pdf` (zip 01-10-07)
Chun Y., McGowan C.P., Seegmiller J.G., Baker R.T., Bailey J.P. (2023) «Differences in lower extremity joint stiffness during drop jump between healthy males and females». J. Biomech. 156:111667. DOI 10.1016/j.jbiomech.2023.111667.
Argomento: rigidezza articolare nel salto in basso; marginale per il tema 2.
- rigidezza nella fase di carico, ginocchio = 0,079–0,412 N·m kg⁻¹ °⁻¹ — pag. 3, tab. 1
- rigidezza nella fase di carico, caviglia = 0,003–0,069 N·m kg⁻¹ °⁻¹ — pag. 3, tab. 1
- rigidezza nell'assorbimento, anca = 0,025–0,040; ginocchio = 0,010–0,025 N·m kg⁻¹ °⁻¹ — pag. 4, tab. 2

### D3. `A-regression-based-3-D-shoulder-rhythm_2014_Journal-of-Biomechanics.pdf` (zip 00-52-58)
Xu X., Lin J., McGorry R.W. (2014) «A regression-based 3-D shoulder rhythm». J. Biomech. 47:1206–1210. DOI 10.1016/j.jbiomech.2014.01.043.
Argomento: regressioni per l'orientamento di clavicola e scapola. Nessun valore utile.

### D4. `Evaluation-of-lower-limb-cross-planar-kinetic-connectiv_2014_Journal-of-Biom.pdf` (zip 00-52-58)
Tan A.Q., Dhaher Y.Y. (2014) «Evaluation of lower limb cross planar kinetic connectivity signatures post-stroke». J. Biomech. 47:949–956. DOI 10.1016/j.jbiomech.2014.01.025.
Argomento: accoppiamenti di coppie articolari dopo ictus. Nessun valore utile.

### D5. `Editorial-Board-and-Publication-Information_2014_Journal-of-Biomechanics.pdf` e `Editorial-Board_2023_Journal-of-Biomechanics.pdf`
Comitati editoriali di J. Biomech. (2014 e 2023), 1 pagina ciascuno. Non sono articoli; nessun valore.

---

## E. Tema 5: evoluzione e sviluppo di forme in simulazione

Nessun documento della cartella tratta di evoluzione artificiale: non ci sono popolazioni, generazioni, operatori di mutazione o incrocio, né costi di fitness. I lavori più vicini sono di morfogenesi o progetto generativo deterministico:
- Marquez-Florez 2023 (B13): 20 passi di crescita; l'ottimizzazione esterna dei 3 parametri chiave (σ_lim, E/E_c, a₀) usa una superficie di risposta; ≈ 20 min per corsa; von Mises ridotto al 25,8 %
- Hernandez-Aristizabal 2024 (B14): crescita più usura
- Plochocki 2009 (B7): 5 iterazioni BFGS
- Giorgi 2014 (B2): 2 iterazioni statiche e 8 dinamiche; con la sola crescita biologica non si ottiene la forma
- Comellas 2022 (B9)

Indispensabile secondo gli autori:
- Giorgi: il carico dinamico rispetto allo statico decide fra crescita e inibizione (pag. 3)
- Comellas: la componente meccanica di crescita, senza la quale si ottiene la forma dell'animale con meccanosensibilità ridotta (rspb, pag. 5–6)
- Marquez-Florez: σ_lim, E/E_c e a₀ sono i fattori di maggiore influenza (pag. 7)

---

## F. File CSV

### F1. `Undermind_A_Nuoto_swimming.csv` (30 articoli; colonne: titolo, sintesi, autori, anno, citazioni, abstract, tipo, rivista, quartile, DOI)

| # | Articolo (anno) | DOI | PDF presente? |
|---|---|---|---|
| 1 | Luis et al., Insights into muscle metabolic energetics (2024) | 10.1371/journal.pcbi.1012411 | sì — `journal.pcbi.1012411.pdf` |
| 2 | Lamont & Emlet, Swimming kinematics of cyprids of Balanus glandula (2021) | 10.1093/icb/icab028 | no |
| 3 | Cyclical compression loading is the dominant mechanoregulator of synovial joint morphogenesis (2023) | 10.1101/2023.02.09.527957 | no |
| 4 | Sih & Stuhmiller, The metabolic cost of force generation (2003) | 10.1249/01.mss.0000058435.67376.49 | no |
| 5 | Ford & Santhanakrishnan, Metachronal rowing … four orders of magnitude (2025) | 10.1098/rsif.2024.0822 | sì — `rsif.2024.0822.pdf` |
| 6 | Roddy, Prendergast, Murphy, Mechanical influences on morphogenesis of the knee joint (2011) | 10.1371/journal.pone.0017526 | sì — `paper_w_5258683f-….pdf` |
| 7 | Lemaire et al., Validation of the energetics of a Huxley MTC model (2025) | 10.1242/jeb.249242 | sì — `paper_w_bd375321-….pdf` |
| 8 | Ruszczyk, Webster, Yen, Dual phase-shifted ipsilateral metachrony in Americamysis bahia (2021) | 10.1093/icb/icab119 | no (`icac067.pdf` è un altro articolo degli stessi autori) |
| 9 | Nowlan, Murphy, Prendergast, A dynamic pattern of mechanical stimulation promotes ossification (2007) | 10.1016/j.jbiomech.2007.09.031 | sì — `JBiomech_post_review.pdf` (manoscritto) |
| 10 | Marchenko, Absement (2025) | 10.48550/arxiv.2512.13720 | sì — `paper_w_78b80e9b-….pdf` |
| 11 | Ford & Santhanakrishnan, On the role of phase lag … euphausiids (2021) | 10.1088/1748-3190/abc930 | sì, come preprint — `2020.06.30.180851.full.pdf` |
| 12 | Roddy et al., Dynamic patterns of mechanical stimulation … avian knee (2010) | 10.1016/j.jbiomech.2010.08.039 | sì — `Dynamic patterns.pdf` |
| 13 | Seebacher, Tallis, James, The cost of muscle power production (2014) | 10.1242/jeb.101147 | sì — `1940.pdf` |
| 14 | Ford et al., Hybrid metachronal rowing augments swimming speed (2021) | 10.1093/icb/icab141 | no |
| 15 | Arroyave-Tobón et al., Generative design of joint contact surfaces (2022) | 10.1016/j.cirp.2022.04.006 | no (ci sono B13 e B14 dello stesso gruppo) |
| 16 | Barclay & Curtin, Advances in understanding the energetics of muscle contraction (2023) | 10.1016/j.jbiomech.2023.111669 | sì — nello zip 01-10-07 |
| 17 | Connor, Mohaghar, Webster, Hydrodynamics of … Antarctic krill (2025) | 10.1007/s00227-025-04680-x | sì — `s00227-025-04680-x.pdf` |
| 18 | Sarin & Carter, Mechanobiology and joint conformity … sesamoids (2000) | 10.1002/jor.1100180505 | no |
| 19 | Allen, Beck, Grabowski, Evaluating the 'cost of generating force' hypothesis (2022) | 10.1242/jeb.244755 | no |
| 20 | van Duren & Videler, Escape from viscosity (2002) | 10.1242/jeb.00079 | no |
| 21 | Carter & Wong, Modelling cartilage mechanobiology (2003) | 10.1098/rstb.2003.1346 | sì — `paper_w_a879f7ba-….pdf` |
| 22 | Arellano & Kram, Partitioning the metabolic cost of human running (2014) | 10.1093/icb/icu033 | no |
| 23 | Forstadt et al., Mechanical cost of cyprid locomotion (2026) | 10.1098/rsif.2026.0344 | sì — `paper_w_059415fd-….pdf` |
| 24 | Mech & Rizvi, Fluid flow-induced … collagen architecture in articular cartilage (2026) | 10.1098/rsif.2025.0782 | no |
| 25 | Joumaa, Fukutani, Herzog, Energy cost … after a stretch-shortening cycle (2021) | 10.3389/fphys.2020.567538 | sì — `paper_w_84bed7b2-….pdf` |
| 26 | Shanbrom et al., Geometric methods for efficient planar swimming of copepod nauplii (2021) | 10.3390/mi12060706 | no (`s40736-018-0036-9.pdf` è Bonnard et al. 2018, un altro articolo) |
| 27 | Stańczak et al., From joint loading to osteoarthritis (2026) | 10.3390/ijms27167462 | sì — `paper_w_f189bb0d-….pdf` |
| 28 | Fletcher & MacIntosh, Running economy from a muscle energetics perspective (2017) | 10.3389/fphys.2017.00433 | sì — `paper_w_1b9c3d1f-….pdf` |
| 29 | Jiang, The swim-and-sink behaviour of copepods (2023) | 10.1098/rsos.230347 | sì — `rsos.230347.pdf` |
| 30 | Sadeghian, Shapiro, Shefelbine, Computational model of endochondral ossification (2021) | 10.1016/j.bone.2021.116132 | no |

Presenti 18 su 30.

### F2. `Quick summary - 08 dic 2026.csv` (20 articoli; colonne: titolo, sintesi, anno, rivista, autori; nessun DOI)

| # | Articolo (anno, rivista) | PDF presente? |
|---|---|---|
| 1 | Svetlichny, Larsen, Kiørboe, Kinematic and dynamic scaling of copepod swimming (2020, Fluids) | sì — `fluids-05-00068.pdf` |
| 2 | Svetlichny & Uttieri, Kinematic characteristics of calanoid copepod appendage motion (2024, J. Plankton Res.) | sì — `fbae030.pdf` |
| 3 | Svetlichny, Strickler, Obertegger, Swimming and respiration in cyclopoid copepods … (2022, J. Exp. Zool. A) | no |
| 4 | Andersen Borg et al., Kinematics of swimming and relocation jumps in copepod nauplii (2012, PLoS ONE) | sì — `pone.0047486.pdf` |
| 5 | Svetlichny, Kiørboe, Obertegger, Ontogenetic changes in swimming performance … (2025, J. Plankton Res.) | sì — `fbaf027.pdf` |
| 6 | Carter & Wong, The role of mechanical loading histories in the development of diarthrodial joints (1988, J. Orthop. Res.), fonte originale di k | no |
| 7 | Beaupré, Stevens, Carter, Mechanobiology in the development, maintenance, and degeneration of articular cartilage (2000, J. Rehabil. Res. Dev.) | no |
| 8 | Heegaard, Beaupré, Carter, Mechanically modulated cartilage growth may regulate joint surface morphogenesis (2000, J. Bone Joint Surg.) | no |
| 9 | Giorgi et al., Mechanobiological simulations of prenatal joint morphogenesis (2014, J. Biomech.) | sì — nello zip 00-52-58 |
| 10 | Carrera-Pinzón et al., Computational model of a synovial joint morphogenesis (2019, BMMB) | no |
| 11 | Hernandez-Aristizabal et al., Bio-inspired generative design for contact interfaces (2024, Procedia CIRP) | sì — `main_hernandez-aristizaba_etal_2023-_hal.pdf` |
| 12 | Marquez-Florez et al., From biological morphogenesis to engineering joint design (2022, Mater. Des.) | sì — `1-s2.0-S0264127522010899-main.pdf` |
| 13 | Muralidhar et al., Metabolic energy expenditure for time-varying isometric forces (2025, arXiv) | sì — `2501.00723v1.pdf` |
| 14 | Muralidhar et al., Metabolic cost for isometric force scales nonlinearly … (2023, bioRxiv) | no |
| 15 | van der Zee & Kuo, The high energetic cost of rapid force development in muscle (2021, JEB) | sì, come preprint — `2020.08.25.266965.full.pdf` |
| 16 | Beck et al., Shorter muscle fascicle operating lengths increase the metabolic cost … (2022, J. Appl. Physiol.) | sì, come preprint — `2021.02.10.430661.full.pdf` (due copie) |
| 17 | Joumaa, Fitzowich, Herzog, Energy cost of isometric force production after active shortening (2017, JEB) | sì — `jeb117622.pdf` |
| 18 | Konno, Lichtwark, Dick, Using physiologically based models to predict in vivo skeletal muscle energetics (2025, JEB) | sì — `jeb249966.pdf` |
| 19 | van der Zee, Lemaire, van Soest, The metabolic cost of in vivo constant muscle force production … (2019, JEB) | sì — `jeb199158.pdf` |
| 20 | Tack, Santos, Wilhelmus, Going around the bend … leg coalescence (2025, JEB) | sì — `jeb249330.pdf` |

Presenti 14 su 20.

---

## Documenti illeggibili o letti solo in parte

Nessun PDF è del tutto illeggibile: tutti hanno testo estraibile. Ci sono però dei limiti:
- `154_OESG2024_bone_growth_figure.pdf`: è solo una figura con didascalia, senza autori, anno né numeri.
- `paper_w_e844f3ba-….pdf`: la tab. 1 è un'immagine.
- `1940.pdf`: i valori assoluti sono solo nelle figure.
- `Mechanobiological-simulations…` (esponente di k) e `Dynamic patterns.pdf` (esponente della permeabilità): alcuni glifi si sono persi nell'estrazione.
- Il materiale supplementare non è incluso: tab. S1 di Mukherjee, SI di Comellas, tab. S1 di Wong 2020.
