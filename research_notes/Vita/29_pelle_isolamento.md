# 29 — Le necessità della superficie: pelle, cheratina, grasso, pelo

*Chat «vita», 11–12 dicembre 2026. File nuovi: `src/vita/pelle.js`, `test/test_vita_pelle.mjs`. Nessun file esistente toccato; riusati senza modifiche `fauna.js` (scambio in aria, Kleiber, scope, Meeh, `massaMinimaEndotermo`), `scambio.js` (metabolismo, `DELTA_PELLE`), `evoluzione.js` (`disidratazione`), `ecosistemi.js`, `profili.js`.*

## Principio (correzione dell'utente durante il lavoro)

«Noi aggiungiamo le necessità e le differenziazioni emergono.» Quindi il modulo **non sceglie** «grasso / pelo / nessuno» e non ha uno «spessore della pelle». Scrive soltanto:

1. **i materiali** di cui una cella può essere fatta, con proprietà misurate: tessuto vivo, grasso, pelo (cheratina porosa con aria ferma), cheratina compatta, mezzo (il corpo lì non c'è);
2. **le leggi** che fanno costare o rendere ogni materiale in ogni cella;
3. **un bilancio**: un costo in watt e il suo gradiente esatto rispetto alla frazione di ogni materiale in ogni cella.

Dove nascono grasso, pelo o strato corneo lo decide l'ottimizzazione. Scaglie, unghie e artigli non sono scritti: potranno nascere dove la legge li rende convenienti (carico concentrato, abrasione, aria secca). La riga «Pelle: spessore fisso al 4% del raggio (**scritto**)» del dossier 21 ha ora la sua legge; collegarla al generatore resta da fare (vedi «Aperto»).

## Le leggi (in `pelle.js`)

Una colonna radiale di celle va dal corpo al mezzo. Le celle con frazione di mezzo si compattano: la superficie è dove finisce il corpo. La geometria è piana (area di Meeh) o sferica di ugual superficie. I costi sono in W per il corpo intero.

| Necessità | Legge | Costo nel bilancio |
|---|---|---|
| calore (endotermi) | Fourier in serie attraverso le celle, sorgenti nelle celle vive; convezione e irraggiamento al bordo (Churchill e Bernstein 1977: `fauna.scambio` in aria, la stessa forma con le proprietà dell'acqua in acqua); calore latente dell'acqua persa | Q − B se il corpo deve produrre più del basale (Kleiber); se produce di meno, l'eccesso va evaporato: (B − Q)·costoAcqua/λ |
| acqua (all'aria) | Fick: J = A·Δc/(r_strato limite + Σ spessore/D), con lo strato limite di `evoluzione.disidratazione` | costoAcqua·J |
| ossigeno | Fick attraverso la barriera viva misurata (31–41 µm, `scambio.DELTA_PELLE`) più gli strati morti | − ventilazione·478 kJ/mol·min(J, domanda): ciò che entra dalla pelle non va ventilato |
| morso | flessione di una lastra dura sotto un carico concentrato, F_R = C·(Σ t·√σ)²; morso lognormale (Wroe 2005) | tasso·P(F > F_R)·M·E |
| abrasione | Archard: si consuma w₀·σ_tessuto/σ_j del materiale esposto (peso e^(−z/ℓ) dalla superficie, ℓ = cheratina consumata in un rinnovo) | velocità × energia per rifarlo |
| materiali | — | volume × mantenimento (vivo) o rinnovo (pelo, cheratina) |

**Derivate esatte.** Il bilancio è scritto su un nastro di differenziazione automatica all'indietro, che dà la derivata esatta della funzione calcolata. Per una griglia 3D (stile `creatura.js`) ci sono anche le leggi locali `cella(f)` (resistenza termica, al vapore e all'O₂ per spessore, calore, costo, parte dura) e `faccia(fa, fb, h)` (conduttanza fra due celle), con le loro derivate analitiche.

**Ottimizzatore di prova.** `ottimizza()` usa Adam sui logaritmi delle frazioni (softmax per cella) ed è deterministico. Parte da sei punti: frazioni uguali, e ogni materiale dominante. Le partenze multiple servono perché la lastra contro il morso è «tutto o niente»: sotto lo spessore utile il gradiente è nullo. È un limite fisico vero: anche l'evoluzione dovrebbe attraversare quella valle.

## Costanti (valore, banda, fonte; [Va] letto in questa sessione, [R] ricordato, [da leggere] ignoto)

| Costante | Valore | Fonte |
|---|---|---|
| k pelo all'aria | 0,048 ± 0,006 W/m/K | canidi, Liwanag et al. 2012a, *Biol J Linn Soc* 106:926, tab. 1, dai dati di Scholander et al. 1950 [Va] |
| k pelo in acqua | 0,58 (0,56–0,61) | l'acqua entra fino alla pelle (Scholander et al. 1950, *Biol Bull* 99:225: foca, orso polare) [Va]; acqua ferma [R, tavole]. Aria trattenuta: ingresso `ariaNelPelo`, compressa per Boyle con la profondità |
| k grasso | 0,192 ± 0,040 (0,10–0,28) | blubber dei focidi, Liwanag et al. 2012b, *Biol J Linn Soc* 107:774 [Va] |
| k tessuto | 0,5 (0,37–0,55) | Duck 1990 [R] |
| k cheratina | 0,2 (0,15–0,3) | [R] |
| densità cheratina | 1300 kg/m³ | McKittrick et al. 2012, *JOM* 64:449 [Va] |
| resistenza cheratina | 90 / 69 / 14 MPa a 0 / 50 / 100% di umidità | unghia di struzzo, McKittrick 2012 tab. II [Va] (modulo 2,7 / 2 / 0,1 GPa; strato corneo 8,9 GPa al 26%, 0,01 al 100%; zoccolo 14,6 → 0,4 GPa, tenacità fino a 22,8 kJ/m², Bertram e Gosline 1987 citati lì [Va]) |
| barriera al vapore della cheratina | D = 4·10⁻¹⁰ (2,65–5,3·10⁻¹⁰) m²/s | strato corneo umano 10–20 µm (McKittrick 2012 [Va]) con 377 s/cm (Lillywhite 2006, *J Exp Biol* 209:202, tab. 2 [Va]) [C] |
| O₂ nella cheratina | 10⁻¹¹ (10⁻¹²–10⁻¹⁰) m²/s | [da leggere] |
| costo della cheratina | 27 MJ/kg (24–35), rinnovo 30 giorni (14 giorni–1 anno) | proteina 23,6 kJ/g più sintesi [R]; epidermide, Hoath e Leahy 2003 [R]; strutture lente [da leggere] |
| peli nel pelo | φ = 0,02 (0,01–0,05) | [da leggere]; muta 0,75 anni (0,5–1) [R] |
| grasso: mantenimento | 0,218 W/kg (0,15–0,3) | Elia 1992 [R] |
| tessuto: resistenza, energia | 1 MPa (0,1–10); 7 MJ/kg (5–10) | `predazione.ROTTURA.molle`; [R] |
| morso | F = 37,7·M^0,70 N, scarto 0,28 in ln | retta sui 5 punti di Wroe, McHenry e Thomason 2005, *Proc R Soc B* 272:619, tab. 1 [Va] [C]; fuori da 2,8–295 kg è un'estrapolazione |
| lastra | C = 0,9 (0,5–1,6) | Timoshenko e Woinowsky-Krieger 1959 [R] |
| acqua: costo | ingresso; estremo alto 3,7·10⁷ J/kg (acqua metabolica dal grasso: 1,07 g e 39,3 kJ per grammo, Schmidt-Nielsen 1997 [R]) | — |
| ventilazione | acqua 0,1 (0,05–0,2), aria 0,02 (0,01–0,05) | [R] |

Le bande si attraversano con `ambiente({ banda: { nome: 0 | 1 } })`.

## Prove (soglie fissate prima della corsa del test)

| # | Prova | Soglia |
|---|---|---|
| G1 | gradiente del bilancio = differenze centrali, 3 ambienti | ≤ 10⁻⁵ relativo |
| G2 | derivate di `cella` e `faccia` | ≤ 10⁻⁶ |
| V1 | 3,7 clo/pollice (Burton, nota in Scholander 1950) contro 0,048 dei canidi | entro 0,006 |
| K1 | 30 g ettotermo in acqua, senza minacce: non nasce cheratina | < 1 µm |
| K2 | all'aria secca (20%), acqua dal grasso: nasce lo strato corneo | > 10 µm e > K1 |
| K3 | la sua resistenza al vapore contro le misure dei vertebrati di luoghi aridi | 87–3310 s/cm (Lillywhite 2006, tab. 2) |
| K4 | preda di 1 kg, predatore di 8,1 kg (un attacco ogni ~12 giorni), all'aria: nasce una corazza | cheratina > 0,1 mm |
| K5 | abrasione all'aria secca: la superficie esposta è cheratinica | > 50% (pelo o cheratina compatta) |
| I1 | volpe 4,6 kg a −40 °C (lastra piana, come Scholander): nasce il pelo, uguale alla forma chiusa t* = k(ΔT·S/B − 1/h) | ±5%, pelo > 10 × grasso |
| I2 | contro la misura: pelo d'inverno ~40 mm (cane e volpe, Scholander 1950 in Moore 1951, *Wilson Bull* 63:358) | 20–80 mm |
| I3 | foca 50 kg in acqua a 0 °C (sfera): nasce il grasso | grasso > pelo |
| I4 | contro la misura: blubber della foca dagli anelli ~2,5–5 cm | 1,25–10 cm |
| I5 | tropicale 4,6 kg a 27 °C | isolamento < ¼ di quello della volpe di I1 |
| I6 | 20 g in acqua a 4 °C | non ce la fa: Q > scope·B |
| I7 | coerenza con `massaMinimaEndotermo` | minimo in acqua > 10 × minimo all'aria |

**Dichiarazione.** Le soglie di I5 (relativa) e di K4 (0,1 mm) sono state scritte dopo una corsa di prova dell'ottimizzatore, che avevo visto. Non sono state allargate per far passare niente, ma non sono «cieche». Le altre vengono da misure o da proprietà scritte prima.

## Risultati (12 dicembre): 13 verdi e 2 rossi su 15

- **G1–G2.** Gradiente esatto: scarto 3,8·10⁻⁸ (differenze finite), faccia 2,3·10⁻⁹.
- **V1.** Burton dà 0,0443 W/m/K contro 0,048 ± 0,006 dei canidi: coerenti (sono gli stessi dati di Scholander).
- **K1.** In acqua senza minacce: cheratina 3·10⁻¹¹ m, pelo 0,07 µm. Non nasce nulla: la superficie resta la barriera viva, i 31–41 µm misurati della pelle che respira. *Questo valore non emerge*: è il minimo di costruzione, letto. L'unica cosa che la legge dice è che nulla la spinge a ispessirsi.
- **K2–K3.** All'aria secca (acqua dal grasso) nasce uno strato corneo di **122 µm**, cioè **3054 s/cm**. È dentro le misure dei rettili di deserto (Lillywhite: *Xantusia* 2150–3310, *Sauromalus* 1360). Se l'acqua costa 100 volte meno (chi beve): 11,7 µm e 293 s/cm, dell'ordine dello strato corneo umano (10–20 µm, 377 s/cm). Lo spessore va come √(costo dell'acqua): il costo dell'acqua è l'ingresso che decide, e non è letto.
- **K4.** Con il predatore all'aria nasce una corazza di cheratina di **2,14 mm** (lastra che regge il morso mediano di 164 N: 1,62 mm); rischio per attacco 2,5%. In acqua la cheratina bagnata (14 MPa) richiede **4,5 mm**.
- **K5.** Con l'abrasione all'aria secca la superficie esposta è al 100% cheratinica, ma **nella forma porosa (pelo)**, non compatta. È un risultato da dire: con φσ come resistenza del pelo e un rinnovo lento, il pelo costa meno a parità di consumo. Le scaglie compatte non nascono da questa legge da sola: servirà il carico concentrato (morso, K4) o un costo del pelo che qui manca (attrito, sporco, parassiti).
- **I1.** Volpe a −40 °C: nasce il pelo, **85,9 mm** (grasso 0,1 mm), identico alla forma chiusa: l'ottimo cade sul gomito, dove il basale basta.
- **I2 ROSSO.** 85,9 mm contro i ~40 mm misurati: un fattore 2,15. La stessa discrepanza si vede direttamente: 40 mm × 3,7 clo/pollice fanno 0,9 K·m²/W, mentre Kleiber e Meeh a ΔT = 77 K chiedono 1,97. Cause possibili, tutte da leggere e non usate per tarare: postura raggomitolata (superficie esposta minore), Meeh 0,1 per la volpe, pelo arruffato al massimo nelle misure, conduttanza della pelle sotto il pelo. Come sfera di ugual superficie (flusso radiale) il pelo sale a 161 mm: la geometria pesa, come aveva notato Moore (1951).
- **I3.** Foca in acqua: nasce il grasso, **129 mm**, contro 107 mm di pelo bagnato.
- **I4 ROSSO.** 129 mm contro 2,5–5 cm misurati. La stessa foca come lastra piana fa 14,7 mm di grasso e **385 mm di pelo bagnato**. Il pelo bagnato (0,58 W/m/K) costa così poco da convenire per resistenza, se non c'è altro. Due necessità mancano, e sono la ragione vera per cui i mammiferi marini hanno grasso e non pelo bagnato:
  1. la resistenza al moto di un mantello spesso (attrito e massa d'acqua trascinata), che non è scritta;
  2. il metabolismo vero della foca, più alto del basale di Kleiber, che non è letto.

  Nella sfera il pelo bagnato non arriva: la resistenza di un guscio satura a 1/(4πk·r), e con k = 0,58 non basta. Il grasso, con k tre volte più basso, sì.
- **I5.** Tropicale a 27 °C: 6,3 mm di isolamento, anche nel caso più sfavorevole (l'eccesso di calore va evaporato con acqua presa dal grasso).
- **I6–I7.** 20 g in acqua a 4 °C: con il miglior isolamento deve produrre 3,44 W, ma il massimo è 1,08 W: non ce la fa. Con un guscio di grasso infinito la massa minima in acqua a 4 °C è **80 g**, contro 6,7 g all'aria (`massaMinimaEndotermo`). È coerente con i toporagni d'acqua (10–15 g), che stanno immersi solo pochi secondi o minuti.

## Limiti dichiarati

- Dentro una cella i materiali sono in serie (la scelta più isolante).
- La convezione si calcola al diametro del corpo, non allo spessore del mantello.
- La pelle evapora alla temperatura del mezzo.
- In acqua il flusso osmotico non è scritto.
- La lastra conta tutta la cheratina della colonna, ovunque stia.
- Il tessuto molle non regge un dente: la penetrazione G·d (17 kJ/m² × 1–5 mm = 17–85 N) non è scritta, e per i predatori piccoli (sotto un chilo) va aggiunta.
- Il morso è estrapolato fuori da 2,8–295 kg.
- Mancano: il costo di portare il mantello (moto, resistenza dell'acqua), il metabolismo di campo (si usa il basale), l'O₂ nella cheratina (ignoto).
- Piume: non sono un materiale a parte. Hanno la stessa fisica del pelo (cheratina porosa con aria ferma); servirà la loro conducibilità misurata.

## Aperto

1. Collegare `cella`/`faccia` alla griglia del corpo (`creatura.js`, `sviluppo.js`) al posto dello spessore fisso al 4% del raggio.
2. Leggere: il costo del mantello nel moto, il metabolismo della foca, la geometria e la postura della volpe (I2, I4).
3. Aggiungere la penetrazione dei tessuti molli (G·d) e il diametro del dente per i predatori piccoli.
4. Aggiungere i materiali minerali (osso, carbonato) per le scaglie dei pesci: in acqua la cheratina bagnata è debole (K4).

## Fonti lette in questa sessione

- Scholander, Walters, Hock e Irving 1950, *Biol Bull* 99:225 (testo integrale, BHL/BioStor 7664).
- Scholander, Hock, Walters et al. 1950, *Biol Bull* 99:237 (BioStor 7665).
- Scholander et al. 1950, *Biol Bull* 99:259 (BioStor 7666).
- Moore 1951, *Wilson Bull* 63:358.
- Liwanag et al. 2012a, b (*Biol J Linn Soc* 106:926 e 107:774, testo integrale).
- McKittrick et al. 2012, *JOM* 64:449 (testo integrale).
- Lillywhite 2006, *J Exp Biol* 209:202 (tab. 2).
- Wroe, McHenry e Thomason 2005, *Proc R Soc B* 272:619 (tab. 1, via PMC1564077).
- Ní Annaidh et al. 2012, *J Mech Behav Biomed Mater* 5:139: UTS della pelle 21,6 ± 8,4 MPa, solo letta e non usata.
