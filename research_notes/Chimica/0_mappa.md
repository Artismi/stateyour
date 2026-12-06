# 0 — Mappa della chimica: inorganica, organica, eventi nel tempo, animazione

*Chat «chimica», ramo `claude/nice-galileo-diiwk4`, 6 dicembre 2026. Codice in `src/chimica/`.*

Marche delle fonti (come in `research_notes/Vita/0_mappa.md`):
- **[V]** letta qui, testo o dati aperti e controllati riga per riga;
- **[Va]** letta attraverso una fonte [V] che la riporta;
- **[R]** di riferimento, non riletta in questa sessione (equazione nota, citata per autore e anno).

## 1. Che cosa si vuole e che cosa c'è già

**Richiesta.** Chimica inorganica e organica completa; le reazioni si devono **vedere** avvenire, con molecole vere e una resa chiara (il riferimento sono i video di iJEP Studio: strutture vere, luce cinematografica), nel bagno del luogo e in un laboratorio dove si scelgono reagenti e condizioni.

**Che cosa c'è già (solo letto, non toccato):**

| Dove | Che cosa | Come si usa qui |
|---|---|---|
| `camera/chimica.js` | equilibri dei gas (minimo di G), Ellingham, Kubelka–Munk, atmosfere | resta lo strato planetario; la speciazione acquosa nuova sta sotto, a scala di litro |
| `camera/molecole_*.js` | grafo, energia (termini di legame tarati, Sackur–Tetrode, Born), regole di reazione per siti, Marcus con barriere intrinseche di famiglia, rete pigra | il motore «dell'universo» per molecole qualsiasi; `src/chimica/` aggiunge le **basi dati pubbliche** (PHREEQC, RMG) e la **mappatura degli atomi** che serve all'animazione |
| `camera/reazioni.js` | il luogo che reagisce (Gillespie su volume piccolo, flussi dal bordo) | gli eventi nuovi (§5) sono compatibili: stesso formato di reazione di `vita/gillespie.js` |
| `molecole_pdb/costruttore.js` | il 3D di un grafo: openchemlib 9.26 (BSD-3) + MMFF94s | le geometrie dei reagenti e dei prodotti dell'animazione |
| `vita/gillespie.js`, `vita/raf.js` | Gillespie deterministico per indirizzo (Threefry), ibrido, Poisson esatto, RAF | **riusati per import** (§9) |
| `tempo/istante.js` | istante {s, fs} esatto, `finestraDi` | la finestra degli eventi |

## 2. Fonti lette e licenze

| Fonte | Che cosa | Licenza | Uso |
|---|---|---|---|
| **PHREEQC 3, `database/phreeqc.dat`** (Parkhurst e Appelo; file aggiornato 2024) [V] | 61 specie maestre, ~300 specie acquose con log K, ΔH, espressioni analitiche in T, parametri di Debye–Hückel (WATEQ «-gamma a b»); ~120 fasi (minerali e gas) | USGS, «User Rights Notice» (`doc/NOTICE.TXT`, letto): uso, copia e ridistribuzione libere con l'avviso e la dichiarazione delle modifiche | copiato **senza modifiche** in `src/chimica/dati/phreeqc.dat`, con l'avviso accanto |
| **PHREEQC, esempi 1 e 2 con le uscite** (`examples/ex1`, `ex1.out`, `ex2`, `ex2.out`) [V] | acqua di mare di Nordstrom et al. (1979) speciata; gesso e anidrite fra 25 e 75 °C | come sopra | i **casi di prova** (numeri in `test/test_chimica_inorganica.mjs`, con riga di origine) |
| **Parkhurst e Appelo 2013**, USGS Techniques and Methods 6-A43 [R] | le equazioni del modello acquoso (eq. 1–40) | pubblico dominio | §3.1 |
| **Bradley e Pitzer 1979**, J. Phys. Chem. 83, 1599 [R] | costante dielettrica dell'acqua ε(T, P), 9 coefficienti | — | A e B di Debye–Hückel come in PHREEQC; controllo: ε(25 °C) = 78,4 |
| **IAPWS SR1-86 (1992)**, Wagner e Pruss 1993 [R] | densità del liquido saturo, 6 coefficienti | libera | ρ₀(T) per A, B |
| **RMG-database** (Green, West et al., MIT) [V: `input/thermo/groups/group.py`, `ring.py`, `other.py`, `radical.py`, `input/solvation/…`, licenza in `setup.py` e in RMG-Py `LICENSE.txt`] | i valori di gruppo di Benson (H₂₉₈, S₂₉₈, Cp a 300–1500 K, con incertezza), l'albero dei gruppi, le correzioni d'anello; i descrittori di Abraham per gruppi e i parametri dei solventi | **MIT** | estratti in `src/chimica/dati/rmg_*.json` da `strumenti/chimica/estrai_rmg.mjs`, licenza accanto |
| **Mabey e Mill 1978**, J. Phys. Chem. Ref. Data 7, 383 (srd.nist.gov, jpcrd114) [V: pp. 383, 390 tab. 4.1, 396 tab. 4.8, lette sulle immagini delle pagine] | idrolisi misurate: alogenuri alchilici (k_N, ΔH‡, ΔS‡, ΔCp‡), esteri (k_A, k_N, k_B a 25 °C, ΔH‡, ΔS‡) | articolo di terzi: **il pdf non si committa**; si citano i numeri | barriere misurate e prova delle famiglie |
| **Zhu, Thompson e Martínez 2019**, J. Chem. Phys. 150, 164103, codice `geodesic-interpolate` [V: `coord_utils.py`, `interpolation.py`, licenza MIT 2024] | coordinate di distanza riscalate alla Morse w = e^{α(1−r/r_e)} + β r_e/r, α = 0,7, β = 0,01, r_e somma dei raggi covalenti; punto medio ai minimi quadrati con attrito 0,1/√N; lista delle coppie (soglia 4–5 Å, vicini 1–3) | MIT | §6, riscritto in JS (non copiato) |
| **openchemlib-js 9.26** [V: le esportazioni `Reaction`, `Reactor`, `ConformerGenerator`, `ForceFieldMMFF94`] | grafo, SMILES, idcode canonico, 3D | BSD-3 (già in `molecole_pdb/terzi/`) | chiavi canoniche e geometrie |
| Eyring 1935; Evans e Polanyi 1938; Marcus 1956 (forma di Murdoch 1972); Smoluchowski 1917; Collins e Kimball 1949; Stokes–Einstein; Gillespie 1976–77; Pauling 1947 (ordine di legame); Volmer–Weber 1926, Becker–Döring 1935, Nielsen 1964 (nucleazione classica) [R] | le leggi | — | §3–§6 |
| NIST-JANAF (Chase 1998) [R] | Cp, H, S dei gas fino a 6000 K | dati SRD NIST, pubblici | **non usato ora**: RMG copre 300–1500 K; JANAF è l'estensione per la fiamma (§7) |
| SUPCRT92 / HKF (Johnson, Oelkers e Helgeson 1992; Shock e Helgeson 1988) [R] | le specie acquose fino a 1000 °C e 5 kbar | i dati slop sono distribuiti liberamente | **non implementato**: la via scelta per le alte T è `llnl.dat` di PHREEQC (derivato da SUPCRT92 via thermo.com.V8.R6, log K da 0 a 300 °C, stesso avviso USGS; scaricato e letto il formato) (§7) |

## 3. Equazioni

### 3.1 Inorganica (modello acquoso di PHREEQC, ione-associazione)
- **Azione di massa**, per ogni specie s scritta sulle specie maestre m (e l'elettrone e⁻, l'acqua): log a_s = log K_s(T) + Σ_m ν_sm log a_m − ν_se·pe.
- **Bilancio di massa**, per ogni elemento (o stato di valenza) dato: T_E = Σ_s n_Es m_s.
- **Alcalinità** (se data): Alk = Σ_s alk_s m_s, alk_s dalle colonne `alk` delle specie maestre con cui la specie è scritta.
- **Bilancio di carica** (se chiesto per il pH): Σ z_s m_s = 0.
- **Coefficienti di attività** (μ = ½ Σ m z²):
  - specie con «-gamma a b» (WATEQ, Truesdell e Jones 1974): log γ = −A z² √μ/(1 + B a √μ) + b μ;
  - ioni senza: Davies, log γ = −A z² (√μ/(1 + √μ) − 0,3 μ);
  - neutre: log γ = b μ con b da «-gamma 0 b», se no 0,1 μ;
  - acqua: a_w = 1 − 0,017 Σ_s m_s.
- **A e B** dalla costante dielettrica e dalla densità: A = 1,82483·10⁶ √ρ₀/(εT)^{3/2}, B = 50,2916 √ρ₀/√(εT) (B in Å⁻¹); ε di Bradley–Pitzer, ρ₀ IAPWS.
- **log K(T):** l'espressione analitica A₁ + A₂T + A₃/T + A₄ log₁₀T + A₅/T² + A₆T² se c'è, se no van 't Hoff: log K(T) = log K₂₉₈ − ΔH/(R ln10)·(1/T − 1/298,15).
- **Indice di saturazione:** SI = log IAP − log K; per un gas SI = log fugacità (gas ideale, φ = 1: dichiarato, PHREEQC usa Peng–Robinson ad alta P).
- **Fasi all'equilibrio** (precipitazione e dissoluzione): per ogni fase presente un'incognita (le moli sciolte) e l'equazione SI = obiettivo; se la fase si esaurisce esce dall'insieme (complementarità). L'acqua della fase (gesso CaSO₄·2H₂O) entra ed esce dalla massa d'acqua.
- **Redox:** ogni elemento dato come totale prende il pe della coppia scelta (il pe dato, o una coppia come O(0)/O(-2) o N(5)/N(-3) calcolata dalle sue specie); un elemento dato per valenze ha un'incognita per valenza (le specie maestre secondarie).

### 3.2 Organica
- **Termochimica per additività di gruppo** (Benson e Buss 1958; Benson 1976; l'albero di RMG): ΔfH°₂₉₈ = Σ_gruppi H + correzioni (anelli, gauche, 1-5); S°₂₉₈ = Σ S − R ln σ_ext·σ_int + R ln n_ottici; Cp(T) dai 7 punti 300–1500 K, interpolati. L'incertezza di ogni gruppo è nel file (±).
- **Solvatazione** (Abraham 1993; RMG solvation): log K_{g→solv} = c + eE + sS + aA + bB + lL, descrittori del soluto per gruppi, parametri del solvente da libreria; ΔG_solv = −RT ln10 · log K (stato standard 1 mol/L in entrambe le fasi), più RT ln(RT/P°·1 L/mol) per passare a 1 bar.
- **Ioni e acido–base:** pKa per siti (la tabella di `camera/molecole_energia.js` `sitiAcidoBase`, riusata) e gli ioni inorganici da PHREEQC.
- **Velocità (Eyring 1935):** k = (k_B T/h)·e^{−ΔG‡/RT}, ΔG‡ = ΔH‡ − TΔS‡ (+ ΔCp‡ dove misurato).
- **Barriera stimata per famiglia (Marcus 1956 nella forma di Murdoch 1972):** ΔG‡ = ΔG₀‡ (1 + ΔG_r/4ΔG₀‡)², con ΔG₀‡ (barriera intrinseca) ricavata dai membri **misurati** della famiglia (si inverte la formula su ciascuno e se ne fa la media). È la forma quadratica di Evans–Polanyi (pendenza ½ a ΔG_r = 0) e dà alle due direzioni barriere coerenti (bilancio dettagliato).
- **Incontri (Smoluchowski 1917; Collins–Kimball 1949):** k_D = 4π(D_A + D_B)(R_A + R_B)·N_A·10³ L/mol/s, D = k_BT/(6πηR) (Stokes–Einstein), 1/k_oss = 1/k_D + 1/k_att: nessuna reazione in soluzione è più veloce degli incontri.
- **Nucleazione classica** (per i cristalli che si formano dalla speciazione): ΔG* = 16π γ³ v_m²/(3 (k_BT ln Ω)²), Ω = 10^SI, J = J₀ e^{−ΔG*/k_BT}. γ (energia d'interfaccia) misurata per i pochi minerali che servono (calcite, gesso, barite: Nielsen 1964; Söhnel 1982) — **da fare**, dichiarato in §8.

### 3.3 Eventi e animazione
- **Gillespie** (1977): §5.
- **Ordine di legame continuo** (Pauling 1947): r(n) = r₁ − 0,60 Å · log₁₀ n ⇒ n(r) = 10^{(r₁ − r)/0,60}, r₁ = somma dei raggi covalenti (Cordero et al. 2008; per l'interpolazione si usano gli stessi raggi del codice di Zhu).
- **Cammino geodetico** (Zhu et al. 2019): coordinate w_ij = e^{α(1 − r_ij/r_e)} + β r_e/r_ij; il punto medio fra due immagini è il punto cartesiano che minimizza ½ Σ (w_ij(x) − w̄_ij)² + ½ f² |x − x₀|²; si biseca il tratto più lungo finché le immagini sono N; poi si rilassa ogni immagine interna verso il punto medio dei vicini nello spazio w (la condizione discreta della geodetica).
- **Densità elettronica che si sposta:** la promolecola (somma delle densità atomiche sferiche di `camera/quanti.js densitaAtomo`) più, su ogni legame, la carica di legame proporzionale all'ordine di legame n(r) (gaussiana sul punto medio, larghezza dal raggio covalente). È una **rappresentazione dichiarata**, non una densità quantistica: mostra dove gli elettroni condivisi stanno, che è ciò che cambia in una reazione.

## 4. Parametri e incertezza

| Parametro | Valore | Fonte | Incertezza e trattamento |
|---|---|---|---|
| log K, ΔH delle specie acquose | `phreeqc.dat` | Parkhurst e Appelo, fonti per riga | come nel file; nessun numero aggiunto |
| a, b (WATEQ), b delle neutre | `phreeqc.dat` | idem | idem |
| 0,017 (attività dell'acqua) | Garrels e Christ 1965 via PHREEQC | [R] | valida fino a ~1 mol/kg; oltre serve Pitzer (`pitzer.dat`, §7) |
| valori di gruppo di Benson | `rmg_gruppi.json` | RMG-database | ± per gruppo nel file; la prova misura lo scarto su molecole fuori dal file |
| barriere misurate | Mabey e Mill 1978 tab. 4.1, 4.8 | [V] | ±0,1–0,3 in log k fra laboratori (la tabella stessa riporta doppioni: acetato d'etile 0,1077 e 0,111) |
| ΔG₀‡ di famiglia | media sui membri misurati | calcolata | la banda è lo scarto fra i membri; la prova la misura in uscita lasciandone fuori uno alla volta |
| α = 0,7, β = 0,01 dello scalatore | Zhu et al. 2019 (codice) | [V] | parametro di metodo (non fisico): cambia la forma del cammino, non i suoi estremi |
| 0,60 Å di Pauling | Pauling 1947 | [R] | solo resa |

## 5. Eventi nel tempo: algoritmo e determinismo
- **Lo stato all'inizio di una finestra** non si simula da t₀: per una rete aperta all'equilibrio (il bagno del luogo, regime B di `PROGETTO_DINAMICA.md`) è il campione stazionario (prodotto di Poisson delle concentrazioni d'equilibrio, Anderson–Craciun–Kurtz 2010: `vita/gillespie.js campioneStazionario`); per una miscela preparata in laboratorio (lontana dall'equilibrio, regime A) è il valor medio della soluzione delle equazioni cinetiche al tempo t (integrata da 0 a t a passo adattivo, deterministica: solo + − × ÷ ed exp in ordine fisso), estratto con Poisson per (indirizzo, finestra).
- **Dentro la finestra:** Gillespie diretto con le estrazioni di `serie(indirizzo, 'chimica/eventi/' + k)`, k = `finestraDi(istante, W)`: lo stesso istante dà sempre gli stessi eventi, e saltare a un istante costa una finestra sola (regola «ogni istante raggiungibile saltandoci»).
- **Dove:** ogni evento ha una posizione nel volume, estratta dalla stessa serie (uniforme nel liquido: la miscela è ben mescolata sulla scala della finestra se L²/D < W) e un'orientazione; l'avvicinamento dei reagenti dura il tempo di diffusione Smoluchowski fino al contatto.
- **Il ramo** entra nell'indirizzo (come in `cosmo.js`): un ramo diverso è un'altra serie.
- **Larghezza W** della finestra: la più corta fra la durata scelta e 1/(10·a₀) (A MANO, dichiarato: decide solo quanto si ricalcola per un salto, non gli eventi, perché gli eventi di finestre diverse sono indipendenti dato lo stato d'inizio).

## 6. Animazione: algoritmo e determinismo
1. Le geometrie dei reagenti e dei prodotti da `costruttore.js` (geometria di distanza + MMFF94s, **seme fisso 42** come nel costruttore).
2. La **mappatura degli atomi** viene dalla regola di famiglia: le regole modificano un grafo solo, quindi ogni atomo del prodotto è un atomo dei reagenti (come le «recipe» di RMG: BREAK_BOND, FORM_BOND, CHANGE_BOND, GAIN/LOSE_CHARGE).
3. Il complesso dei reagenti: le molecole accostate lungo l'asse dei due atomi che si legano, alla distanza di van der Waals; il complesso dei prodotti allineato a quello dei reagenti con Kabsch sulla mappatura.
4. Il cammino: interpolazione geodetica (§3.3), N immagini; deterministica (nessuna «nudge» casuale: il codice di Zhu ne usa una, qui la si toglie e si parte dai due estremi come lui, 0,02 e 0,98).
5. Ordini di legame continui e densità per ogni immagine; diagramma dell'energia (ΔG_r, ΔG‡ dalla famiglia) con il punto che corre; prima l'avvicinamento per diffusione (moto browniano con la serie dell'evento), poi lo stato di transizione (il massimo dell'energia sul cammino, stimata con la somma delle energie dei legami pesata dagli ordini: Johnston e Parr 1963, BEBO, solo per collocare il TS lungo il cammino), poi il rilassamento.

## 7. Alternative considerate
- **Pitzer** (`pitzer.dat`) invece di ione-associazione: migliore sopra 1 mol/kg (salamoie, evaporiti); più lento. Da aggiungere per le pozze che evaporano.
- **HKF/SUPCRT** per alte T e P: le equazioni di Helgeson richiedono i parametri a₁…a₄, c₁, c₂, ω per specie; `llnl.dat` dà già log K tabulati fino a 300 °C lungo la curva di saturazione: per le sorgenti calde basta, per i camini profondi (> 300 °C, kbar) servono le HKF.
- **Reactor di openchemlib** per applicare le reazioni: c'è, ma non restituisce la mappatura atomo per atomo dei prodotti; le regole proprie (§6.2) la danno per costruzione.
- **Famiglie di RMG** (`kinetics/families`): quasi tutte radicaliche in fase gas (combustione). Per la chimica in acqua servono le famiglie polari (idrolisi, condensazioni, addizioni nucleofile): sono scritte qui come regole, con le barriere misurate di Mabey e Mill.
- **Cammino NEB o IRC** con un campo di forze reattivo (ReaxFF) o semiempirico (xTB): più vero, molto più caro, e con licenze da verificare (xTB è LGPL). La geodetica dà un cammino plausibile in millisecondi.

## 8. Validazione (tolleranze fissate PRIMA di lanciare)
1. **Acqua di mare, esempio 1 di PHREEQC:**
   - log molalità delle specie sopra 10⁻¹² mol/kg: |Δ| ≤ 0,02;
   - indici di saturazione: |ΔSI| ≤ 0,02;
   - forza ionica: |Δμ/μ| ≤ 1 %; attività dell'acqua |Δ| ≤ 0,001;
   - pe delle coppie O(-2)/O(0) e N(-3)/N(5): |Δ| ≤ 0,02.
2. **Gesso e anidrite, esempio 2:** a 25, 50, 75 °C il minerale stabile giusto (gesso a 25, anidrite a 50 e 75), log molalità di Ca entro 0,02, massa d'acqua entro 0,5 %, SI dell'altra fase entro 0,02.
3. **Termochimica organica:** ΔfH°₂₉₈(g) contro le misure (NIST WebBook / Pedley 1994, valori nel file di prova con la fonte) per molecole **non** usate per tarare i gruppi nel loro albero (RMG le taglia da librerie, quindi lo scarto atteso è quello di Benson): scarto medio ≤ 4 kJ/mol, massimo ≤ 10 kJ/mol.
4. **Cinetica per famiglia:** per ogni famiglia con almeno tre membri misurati, ciascun membro predetto dagli altri (lasciato fuori): |Δ log₁₀ k| ≤ 1,0 (un ordine di grandezza). I membri ramificati in α (isopropile, t-butile) sono **fuori dominio dichiarato** (effetto sterico di Taft, non nella termodinamica): si stampano ma non si contano.
5. **Eventi:** stessi eventi a ogni ripetizione (bit per bit); saltare a t dentro la finestra k dà lo stesso stato che arrivarci con i passi; media degli eventi su 40 finestre in fila (semi in fila) entro 3σ di Poisson da a₀·W.
6. **Cammino:** gli estremi del cammino coincidono con le geometrie (RMSD < 0,01 Å dopo Kabsch); nessuna coppia di atomi non legati sotto 0,7·(r_i + r_j) lungo il cammino; ordini di legame monotoni per i legami che si rompono e si formano.

## 9. Raccordo con `src/vita/` (richiesta del coordinatore)
- **Coincide:**
  - il Gillespie deterministico per indirizzo: `vita/gillespie.js finestra` è esattamente l'algoritmo del §5; qui si **importa** (`finestra`, `poisson`, `N_A`), non si riscrive;
  - il formato delle reazioni `{ reagenti: [indici], prodotti: [indici], k }`: `src/chimica/eventi.js` produce reti in quel formato, così Vita le può dare a `finestra`, `finestraIbrida` e (con i catalizzatori) a `raf.js maxRAF`.
- **Diverge:**
  - Vita genera le reazioni con `camera/molecole_reazioni.js` (regole per siti, barriere di Marcus con ΔG₀‡ fissate per famiglia da una sola misura, energie dai termini di legame tarati in casa). `src/chimica/` usa le **basi dati pubbliche** (RMG per l'organica, PHREEQC per l'inorganica) e conserva la **mappatura degli atomi** (serve all'animazione);
  - le concentrazioni degli ioni: Vita prende i sali dal luogo (`bagno_luogo.js`) come totali; qui si speciano (Ca²⁺ libero è il 93 % del calcio del mare, CaSO₄⁰ il 7 %: conta per le velocità e per la catalisi).
- **Come raccordare (proposta, non fatta: `src/vita/` non si tocca):**
  1. `vita/raf.js reteCatalizzata` può prendere le concentrazioni libere da `chimica/speciazione.js` invece dei totali;
  2. dove Vita chiede `camera/molecole_rete.js rete()`, `chimica/organica.js reteOrganica()` dà la stessa forma (`specie`, `reazioni` con `reagenti`, `prodotti`, `k`, `kInversa`) più la mappatura: Vita la può usare quando vuole le barriere misurate;
  3. la protocellula (`vita/cellula.js`) e gli eventi della RAF si possono **vedere** con `chimica/cammino.js` + `chimica/vista_reazione.js`: basta passare l'evento (reazione con mappatura) e l'istante.

## 10. Aggancio a stateyour
- **Il tempo:** `eventi.js` usa `tempo/istante.js` (`finestraDi`) e il ramo dell'indirizzo; `vista_reazione.js` legge e salta l'istante con la stessa interfaccia della fonte di `tempo/quando.js` (`istante`, `salta`, `pausa`, `passo`).
- **Il bagno** (file di un altro agente, non toccati): l'aggancio è una funzione sola, `chimica/bagno_aggancio.js eventiDelBagno(luogo, istante, { lato })` → gli eventi della finestra con posizione (nm, nel cubo del bagno), reagenti, prodotti e la fase dell'animazione a quell'istante; `vista_pieno.js` dovrà solo disegnarli sopra le sue molecole (descritto nel file).
- **Il visore:** menu ≡ → «Il laboratorio di chimica» (`visore/laboratorio_chimica.js`): si scelgono i reagenti, la temperatura, il pH e il solvente, e si guarda la reazione.
