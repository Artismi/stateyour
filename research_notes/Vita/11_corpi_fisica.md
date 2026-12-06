# 11 — Corpi e ambiente: le leggi da cui possono emergere nuoto, volo, salto, morso, ossa, nervi

*Prototipo 11 della chat «vita» (ramo `claude/vita`), 6 dicembre 2026. Richiesta dell'utente: «per specializzazione come nuoto, volo, salto, morso e denti, ossa, sistema nervoso, ma qualunque altra cosa, servono le leggi giuste e l'interazione con l'ambiente e i suoi parametri: viscosità dei fluidi e spinta, gravità, repulsione, ecc.».*

- **Codice:** `src/vita/corpi.js`.
- **Prova:** `test/test_vita_corpi.mjs`.

## Principio

Nuoto, volo, salto, morso, scheletro e nervi **non sono scritti**: sono soluzioni che l'evoluzione (P10) può trovare dentro leggi fisiche giuste. Qui si scrivono solo le leggi e i parametri dell'ambiente letti dal luogo.

Il corpo è fatto di **elementi di tessuto**: sfere di raggio s, legate ai vicini.

- Sopra la cellula (s > a) un elemento è la media di molte cellule uguali (regola 2: discreto sopra, continuo sotto).
- Le proprietà del tessuto (rigidità, densità, contrazione, conduzione) sono **espressioni geniche** della GRN di P10, quindi evolvono.

## Leggi e parametri

| Legge | Forma | Fonte | Marca |
|---|---|---|---|
| viscosità dell'acqua | μ = A·10^{B/(T−C)}, A = 2,414·10⁻⁵ Pa·s, B = 247,8 K, C = 140 K | Vogel; forma usata in molte tavole | [R] |
| viscosità dell'aria | Sutherland: μ = μ₀(T/T₀)^{3/2}(T₀ + S)/(T + S), μ₀ = 1,716·10⁻⁵, T₀ = 273,15, S = 110,4 | Sutherland 1893 | [R] |
| densità | acqua 997 kg/m³ (25 °C); aria p·M/(RT) | tavole; gas ideale | [R] |
| resistenza di una sfera | C_d = 24/Re·(1 + 0,15 Re^0,687) per Re < 1000, 0,44 sopra; F = ½ρC_d·A·\|v\|·v | Schiller e Naumann 1933 | [R] |
| pressione su una superficie (pinna, ala) | F = −½ρC_n·A·\|v_n\|·v_n, lungo la normale, con C_n = 1,28 (lastra piana) più il termine viscoso | Hoerner 1965 | [R] |
| galleggiamento | ρ_fluido·V·g verso l'alto | Archimede | — |
| gravità | g del pianeta (ingresso dal luogo) | — | — |
| suolo | z ≥ s senza compenetrazione; attrito di Coulomb μ_f (banda 0,3–0,8) | — | [R] |
| repulsione fra elementi | nessuna compenetrazione (vincolo di contatto) | — | — |
| tessuto molle | E = 1–100 kPa | misure di tessuti molli | [R] |
| osso | E ≈ 17 GPa, densità ~2000 kg/m³; costo di carbonio e d'energia maggiore | Currey 2002 | [R] |
| muscolo | contrazione fino al 30% della lunghezza; stress massimo 0,3 MPa (banda 0,1–0,4); rendimento 25% | Medler 2002; rassegne | [R] |
| conduzione (nervo) | accoppiamento dello stato GRN fra elementi legati, con peso dal gene di conduzione: un segnale passa da un elemento al vicino a ogni passo di controllo | modello | — |

## Integrazione (XPBD: Macklin, Müller e Chentanez 2016)

**Il passo.**

1. Forze esterne: gravità, galleggiamento, resistenza.
2. La resistenza lineare è **implicita**: v = (v + dt·F/m)/(1 + dt·c/m), con c che comprende il termine quadratico al passo prima. Così resta stabile anche per cellule di micron, dove il tempo di rilassamento è di nanosecondi.
3. Posizione prevista.
4. Vincoli con cedevolezza α = L/(E·A): legami, contatti col suolo con attrito, contatti fra elementi.
5. v = Δx/dt.

**Muscoli.** Un legame muscolare accorcia la sua lunghezza a riposo con l'attivazione. La forza (λ/dt²) è limitata dallo stress massimo per l'area. Il lavoro positivo diviso il rendimento è un costo in carbonio.

## Determinismo

Nessun numero casuale nella fisica; le mutazioni e gli sviluppi vengono dalle serie di P10. L'ordine dei vincoli è fisso.

## Validazione delle leggi (tolleranze fissate prima)

| # | Prova | Tolleranza |
|---|---|---|
| 1 | caduta libera senza fluido: z(t) = z₀ − ½gt² (Eulero simplettico: errore ½g·dt·t) | entro ½g·dt·t + 10⁻¹² |
| 2 | velocità limite di una sfera in acqua a Stokes (Re ≪ 1): v = 2(ρ_s − ρ_f)g·s²/(9μ) | 10⁻³ relativo |
| 3 | velocità limite in regime quadratico (sfera di 1 cm di piombo in aria): bilancio di peso e resistenza con C_d(Re), risolto per bisezione | 10⁻³ relativo |
| 4 | galleggiamento neutro: densità uguale a quella del fluido, la sfera resta ferma | \|Δz\| < 10⁻¹² m in 1 s |
| 5 | appoggio: una sfera sul suolo si ferma a z = s | 10⁻⁶ relativo |
| 6 | nel vuoto (senza fluido né suolo) i muscoli non spostano il baricentro | 10⁻¹² m |
| 7 | teorema della capesante (Purcell 1977): due elementi legati da un muscolo con battito reciproco; a Re ≪ 1 (cellule in acqua) lo spostamento netto dopo 10 cicli è < 1% di quello a Re ≫ 1 (corpo di 1 cm in acqua) | rapporto < 10⁻² |
| 8 | una faccia (triangolo di tre elementi) in acqua: la frenata lungo la normale è più del doppio di quella nel piano (l'anisotropia che rende possibili pinne e ali) | proprietà |

## Risultati

Le prove girano col motore dell'app (`node strumenti/nodo.cjs test/test_vita_corpi.mjs`, pochi secondi): tutte e otto passano.

| # | Esito |
|---|---|
| 1 | errore 9,81·10⁻³ m, uguale al limite teorico di Eulero simplettico |
| 2 | 0,2522 µm/s contro 0,2522 (Re = 5,6·10⁻⁷) |
| 3 | 75,460 m/s contro 75,460 |
| 4 | 0 m |
| 5 | z = s esatto |
| 6 | 1,2·10⁻¹⁴ m |
| 7 | **teorema della capesante riprodotto**: micro −8,7·10⁻⁶ lunghezze, macro 2,0 lunghezze in 10 cicli; rapporto 4·10⁻⁶ |
| 8 | frenata lungo la normale 12 volte quella nel piano |

**Errore della prova 6, corretto.** La prima versione lasciava g = 9,81 nel «vuoto» e il baricentro cadeva (4,9 m in 1 s). Il dossier diceva «senza fluido né suolo»: ora g = 0.

**Che cosa vuol dire.** Le leggi sono quelle giuste dai micron ai metri.

- A scala di cellula il moto reciproco non serve: servono flagelli, cioè moti non reciproci. A scala di centimetri un battito asimmetrico basta.
- Le facce danno resistenza anisotropa, la condizione fisica di pinne e ali.
- Nessuna di queste soluzioni è scritta. Sono possibilità della fisica che l'evoluzione (P10) potrà trovare o no.

## Correzioni dopo l'evoluzione (prototipo 12)

Aggiunte, perché la selezione le ha sfruttate:

- **legge di Hill**: accorciamento ≤ 10 L/s;
- **muscolo che solo tira**: molla passiva più elemento contrattile;
- **viscosità del tessuto**: Kelvin–Voigt, η = 10 Pa·s;
- **attrito una volta sola dopo i vincoli**.

Dopo le correzioni:

- passano la caduta libera, Stokes, la velocità quadratica, il galleggiamento, l'appoggio, la faccia;
- la capesante è ancora riprodotta, con rapporto 3·10⁻⁷;
- **la prova 6 (nel vuoto i muscoli non spostano il baricentro) è fallita di poco**: 3,5·10⁻¹² m in 1 s contro la soglia di 10⁻¹² m. È arrotondamento (10⁻¹⁰ relativo) delle operazioni in più della viscosità, non una forza esterna. **La soglia non è stata allargata**: la prova resta rossa e dichiarata. Una forma esattamente conservativa in virgola mobile resta da trovare.

## Passi successivi

- **Aggancio a P10.** Lo sviluppo e la GRN costruiscono il corpo: elementi, legami, facce, tipo di tessuto dal genoma (molle, osso, muscolo, conduzione). I sensori sono contatto, flusso, luce, chimica e deformazione dei legami.
- **Evoluzione in acqua, sul fondo e nell'aria**, con cibo e predazione per contatto. Morso: rottura dei legami della preda quando lo sforzo supera la resistenza del tessuto, dalle misure.
- **Contatti con la griglia di vicinato** per molti corpi.
- **L'interfaccia acqua–aria** (galleggiamento parziale, uscita dall'acqua).
