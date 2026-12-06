# 10 — Organismi in 3D: sviluppo, moto ed evoluzione senza forme scritte

*Prototipo 10 della chat «vita» (ramo `claude/vita`), 6 dicembre 2026. Richiesta dell'utente: «gli organismi devono essere 3D, vivere e muoversi nell'ambiente, assumere forme evolutive, senza che siano esplicitamente scriptate».*

- **Codice:** `src/vita/forme.js`.
- **Prova:** `test/test_vita_forme.mjs`.

## Principio

Nessuna forma, nessun comportamento e nessuna funzione di fitness sono scritti nel codice. Il codice contiene solo tre cose:

1. **Leggi fisiche:**
   - moto viscoso di Stokes;
   - diffusione del carbonio organico;
   - assorbimento limitato dalla diffusione;
   - mantenimento e costo di costruzione di P5.
2. **Una «chimica dello sviluppo» generica.** Ogni cella porta lo stesso genoma: una piccola rete di regolazione genica (GRN) a G = 8 geni, g′ = tanh(W·[g, ingressi, 1]).
   - **Ingressi:**
     - due morfogeni emessi dalle cellule del corpo, ciascuno con il suo gradiente: campo schermato Σ e^{−r/λ}/r, con λ scelta dal genoma;
     - il carbonio locale;
     - l'esposizione della cella all'acqua (vicini);
     - il proprio stato.
   - **Uscite, cioè ciò che la cella può fare:**
     - dividersi, se ha carbonio ed energia, in una direzione data dai gradienti dei morfogeni pesati dai geni;
     - spingere col flagello, con verso dai geni e dai gradienti;
     - emettere i morfogeni;
     - staccarsi come figlio.
3. **Ereditarietà con errore.** Il figlio porta il genoma del genitore, mutato con numeri della serie `serie(indirizzo, 'vita/forme/…')`.

Forma, taglia, moto, chemiotassi e strategia di riproduzione sono quindi **funzioni del genoma**, e il genoma cambia solo per mutazione e selezione. Chi non trova carbonio muore e restituisce il carbonio all'ambiente.

## Dalla chimica alla cellula (`src/vita/cellula.js`)

Su richiesta dell'utente («le cellule devono emergere dalla chimica, tutto collegato tra i livelli») la prima cellula non è inventata. Nasce dai livelli sotto:

1. **Abiogenesi.** Il ramo `<luogo>/vita/abiogenesi` è 1. Per P3 e 3b si può aprire solo dove le catene lunghe ci sono.
2. **Membrana.** L'anfifilica del luogo fa un **doppio strato** con il pH e il sale del luogo, sopra la sua CMC (P4: `anfifilica`, `ripartisci`). Per esempio l'acido decanoico: doppio strato a pH 7, micelle a pH 10.
3. **Contenuto.** Una vescicola di raggio R (dalla banda di P4) chiude dentro almeno una copia di ogni membro della RAF (P4: `rafInVescicola`, campione per indirizzo).
4. **Il genoma è la RAF.** I geni sono i catalizzatori della RAF che non sono cibo, al più G = 8, in ordine fisso: prima chi catalizza più reazioni, poi il nome.
   - La regolazione è la catalisi: W[i][j] = +s se j catalizza una reazione che produce i, −s se ne catalizza una che consuma i.
   - s = log₁₀(g/fondo) quando la RAF viene dalla chimica del luogo (`reteCatalizzata` di P1); altrimenti s = 1.
   - Il cibo entra come ingresso dei geni prodotti direttamente dal cibo.
5. **Taglia e carbonio.** Il raggio della cellula è quello della vescicola; il carbonio viene dal volume.

**Convenzione dichiarata.** Quale gene comanda quale azione (dividersi, spingere, emettere, staccarsi) è fisso per posizione. È l'unica scelta del modello che non viene dalla chimica.

## Leggi e parametri

| Grandezza | Valore | Fonte | Marca |
|---|---|---|---|
| viscosità dell'acqua a 25 °C | 8,9·10⁻⁴ Pa·s | tavole | [R] |
| attrito di una sfera | 6πμa; rotazione 8πμa³ | Stokes; Purcell 1977, Am. J. Phys. 45, 3 («Life at low Reynolds number») | [R] |
| spinta di un flagello batterico | 0,57 pN | Chattopadhyay et al. 2006, PNAS 103, 13712 | [R] |
| efficienza della propulsione | ~1% (banda 0,5–2%) | Purcell 1997, PNAS 94, 11307 | [R] |
| diffusività del glucosio in acqua | 6,7·10⁻¹⁰ m²/s | tavole | [R] |
| assorbimento di una cella | J = 4πDaC (assorbitore perfetto) per la frazione esposta | Berg e Purcell 1977, Biophys. J. 20, 193 | [R] |
| carbonio per cella | 20–150 fg (P5) | Lee e Fuhrman 1987 | [R] |
| densità di carbonio della cella | 0,2 pg C/µm³ (banda 0,1–0,4) | dichiarata | — |
| energia del catabolismo | 478 kJ per C-mol ossidato | NBS, come in P5 | [R] |
| mantenimento e costo di costruzione | m(T) e D(c, γ) di P5, con glucosio c = 6, γ = 4 | Heijnen; Tijhuis | [V2] |
| mutazione | gaussiana σ sui pesi | **parametro del modello senza controparte fisica**: il genoma è astratto (dichiarato) | — |

**Semplificazioni dichiarate:**

- nessuna interazione idrodinamica fra cellule;
- il corpo è rigido nel moto, rilassato per sovrapposizione e adesione;
- l'ossigeno non limita: il catabolismo è aerobico.

## Ambiente

- **Spazio:** un'acqua di lato L, periodica in x e y; il fondo (z = 0) è il tappeto, che rilascia carbonio organico con flusso F_C (ingresso dal luogo), il cielo non lascia passare flusso.
- **Carbonio sciolto:** su una griglia n³, diffusione esplicita (regime C).
- **Il carbonio si conserva esattamente** fra campo, corpi, riserve e CO₂ prodotta; il rilascio dal fondo è contato come ingresso.

## Determinismo

- Ogni numero casuale viene da `serie(indirizzo, 'vita/forme/…')` con contatori espliciti: posa iniziale, mutazioni, rotture di simmetria.
- L'ordine degli organismi è per identità crescente.
- Lo stesso indirizzo dà la stessa storia bit per bit; un indirizzo diverso dà un'altra storia.

## Validazione (tolleranze fissate prima)

| # | Prova | Tolleranza |
|---|---|---|
| 1 | una sola cella che spinge: v = F/(6πμa) | 10⁻¹² relativo |
| 2 | conservazione del carbonio per tutta una corsa (campo + corpi + riserve + CO₂ − ingresso) | 10⁻⁹ relativo |
| 3 | determinismo: due corse con lo stesso indirizzo danno lo stesso JSON; con un altro indirizzo no | uguaglianza |
| 4 | i corpi sono 3D: gli organismi con ≥ 4 cellule hanno tre momenti principali d'inerzia non nulli | proprietà (**attesa sbagliata**: vedi i risultati) |
| 5 | l'evoluzione produce varietà: con mutazione i genomi divergono (più di un genoma distinto); con σ = 0 tutti restano identici al fondatore | proprietà |
| 7 | protocellula: serve il ramo, il doppio strato (pH), la CMC e la RAF chiusa; deterministica | proprietà |
| 8 | genoma da una RAF scritta a mano: segni della catalisi e ingresso del cibo | uguaglianza |
| 9 | il mondo parte dalla protocellula: genomi dei fondatori uguali alla RAF, raggio = R, carbonio conservato | uguaglianza; 10⁻⁹ |
| 6 | esperimento, esito non fissato: popolazione, carbonio nei corpi, taglie e velocità alla fine, con e senza mutazione, su 4 indirizzi presi in fila | si riporta |

## Risultati

*(dopo la misura)*
