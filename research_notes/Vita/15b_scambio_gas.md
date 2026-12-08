# 15b — Quando serve un organo di respirazione (polmone, branchia)

*Chat «vita» (ramo `claude/vita`), 8 dicembre 2026. Fissato PRIMA della misura. Solo file nuovi: `src/vita/scambio.js` e `test/test_vita_scambio.mjs`. Nessun file di altre sessioni viene toccato.*

## Principio

Nessun polmone o branchia è scritto. Si scrive soltanto il bilancio fra due grandezze:

- **l'ossigeno che serve**, cioè il metabolismo;
- **quello che può entrare per diffusione** (legge di Fick) attraverso una barriera di spessore δ e area A.

Se la sola pelle (superficie di Meeh) basta, l'organismo respira dalla pelle. Se non basta, serve una superficie in più, ripiegata dentro il corpo. Quanta ne serve lo dice la legge, non una scelta.

È una funzione pura: la sessione dell'anatomia (20b) può usarla per decidere *se* e *quanto* un modulo di scambio deve crescere.

## Leggi e valori

| Grandezza | Forma | Fonte | Marca |
|---|---|---|---|
| metabolismo | B = 3,39·M^0,75 W (Kleiber, mammiferi basali); ectotermi: B/8 [da leggere, banda 1/5–1/20] | `fauna.js` | [R] / [da leggere] |
| O₂ per joule | 1 mol O₂ ogni 478 kJ | `profili.js` (KJ_PER_O2) | [R] |
| flusso di Fick | J = D·A·ΔC/δ, con ΔC = O₂ sciolto alla pO₂ del mezzo (dentro: 0, cioè il limite superiore dello scambio) | Fick; Henry (`ecosistemi.js`); D_O₂ (`profili.js`) | [R] |
| superficie della pelle | S = 0,1·M^{2/3} m² (Meeh) | `fauna.js` | [R] |
| spessore della barriera δ | banda 1–20 µm (barriera aria–sangue dei polmoni ~1 µm; pelle respiratoria degli anfibi decine di µm) | [da leggere] | — |

**Conseguenza.** A_richiesta ∝ M^0,75 cresce più in fretta di S ∝ M^{2/3}. Quindi esiste una massa critica M* oltre la quale la pelle non basta:

M* = (0,1·D·ΔC·E/(B₀·δ))^{12}

L'esponente 12 rende M* **molto sensibile** a δ e a B₀. Per questo si riporta una banda, non un numero.

## Prove (fissate prima)

| # | Prova | Soglia |
|---|---|---|
| S1 | identità di Fick: A_richiesta·D·ΔC/δ·E = B | ≤ 10⁻¹² relativo |
| S2 | la massa critica in forma chiusa coincide con lo zero di A_richiesta − S trovato per bisezione | ≤ 10⁻⁹ relativo |
| S3 | sotto M* `serveOrgano` è falso, sopra è vero (0,5·M* e 2·M*) | proprietà |
| S4 | M* più piccola per gli endotermi che per gli ectotermi (metabolismo più alto, stessa δ) | proprietà |
| S5 | banda di M* per δ ∈ {1, 20} µm, endotermi ed ectotermi, all'aria (pO₂ 0,21 bar, 25 °C) | si riporta |

## Risultati (8 dicembre)

S1–S4 passano: identità 1,1·10⁻¹⁶, forma chiusa contro bisezione 1,3·10⁻¹⁵, condizionalità e ordine endotermi/ectotermi.

**S5, la banda di M\***:

| | δ = 1 µm | δ = 20 µm |
|---|---|---|
| endotermi | 3·10¹⁰ kg | 7,3 mg |
| ectotermi | 2·10²¹ kg | 5·10⁵ kg |

**Che cosa vuol dire.** La legge è giusta, ma con l'esponente 12 la banda di δ (un fattore 20) sposta M* di **diciotto ordini di grandezza**: così com'è non decide niente. Servono due grandezze lette, non scelte:

- lo spessore della pelle respiratoria per gruppo (epidermide e cute degli anfibi, cuticola degli invertebrati);
- la pO₂ interna, che riduce ΔC rispetto al limite superiore usato qui.

Fino ad allora `serveOrgano` va usata **per spessore dato**, non con la banda. Il risultato qualitativo resta: per una stessa pelle, chi ha metabolismo alto ha bisogno prima di un organo di scambio.

## Seguito: lo spessore misurato della pelle (fissato prima: si riporta, nessuna soglia)

**Fonti.** La distanza di diffusione della pelle che respira è stata **letta**:
- salamandra pezzata 31 µm e rana leopardo 41 µm (*J Anat* 2018, doi 10.1111/joa.12843, tab. 3) [Va: letta in un estratto con l'allineamento delle colonne incerto];
- wallaby neonato 30–35 µm.

Banda `DELTA_PELLE` = 31–41 µm.

**Esito.**

| Gruppo | M* |
|---|---|
| endotermi | 0,0013–0,038 mg |
| ectotermi | 91–2600 kg |

**Lettura.**
- **Endotermi**: un mammifero con la pelle di un anfibio dovrebbe respirare con un organo già sotto 0,04 mg. In pratica sempre: coerente, perché nessun mammifero respira dalla pelle.
- **Ectotermi**: la pelle basterebbe fino a 90–2600 kg. È **troppo alto** rispetto alle rane vere, che dalla pelle ricavano solo una parte dell'O₂ e hanno polmoni già a pochi grammi. Le cause probabili, tutte dichiarate:
  1. ΔC è il limite superiore, perché la pO₂ interna è posta a 0;
  2. lo strato limite dell'acqua o dell'aria sulla pelle aggiunge resistenza (con acqua ferma la pO₂ vicino alla pelle è scesa fino a 2 kPa);
  3. il fattore 1/8 degli ectotermi non è letto.

Tutte e tre abbassano M\*. Vanno lette prima di usare il numero.

Fonti della ricerca: PMC6081501 (tab. 3), dalspace 10222/29384 (strato limite), Feder e Burggren 1985 (*Biol Rev*, da leggere).

## Seguito: valori cercati

**Trovato** (Whitford e Hutchison 1965, *Physiol Zool*, Rana pipiens).
- A 15 °C i polmoni forniscono il **54%** dell'O₂ e la pelle il 46%.
- I polmoni crescono con la temperatura più in fretta della pelle.

È il **bersaglio di validazione**: per una rana di qualche decina di grammi a 15 °C, la frazione che la pelle può fornire, divisa per la domanda, dovrebbe essere circa 0,46. Il modello attuale dà una pelle sufficiente fino a 90 kg, cioè sovrastima di ordini di grandezza.

**Non trovato.**
- L'equazione del metabolismo degli anfibi (Gatten, Miller e Full 1992, in Feder e Burggren, *Environmental Physiology of the Amphibians*, pp. 314–377): serve il libro.
- La pO₂ arteriosa della rana a riposo.

**Regola rispettata.** Ricavare il fattore degli ectotermi o la ΔC imponendo il 46% sarebbe adattare il modello al dato: non si fa. Il 46% resta una **prova** da superare quando le due grandezze saranno lette.
