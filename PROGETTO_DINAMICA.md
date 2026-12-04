# Progetto: la dinamica (far muovere davvero il mondo)

Ramo `claude/dinamica-reversibile`, che parte da `fb89165` di `claude/nice-galileo-diiwk4`. Non tocca il lavoro di quel ramo: aggiunge solo file nuovi. Le fonti sono in `research_notes/Piste della simulazione fisica/`: il compendio di NotebookLM e la mia lettura critica.

## Decisioni dell'utente (4 dicembre 2026)
1. **Il tempo è una coordinata del mondo:** vista = f(indirizzo, zoom, t). Per ogni fenomeno si sceglie il regime più alto possibile:
   - **A. forma chiusa in t;**
   - **B. equilibrio statistico** campionato per (indirizzo, epoca);
   - **C. dinamica locale a finestre.** Parte da B, procede a passo fisso, con interi, reversibile e riproducibile bit per bit.
2. **Motori fisici esterni con licenza aperta ammessi:** Box2D v3, Box3D, Jolt in WebAssembly.
3. **Parametri ricavati dai dati osservati, con fonte, ammessi,** anche con simulatori differenziabili.
4. **La vita** si cerca per la strada chimica → reti autocatalitiche → protocellule, non con regole inventate (Lenia, Particle Life).

## Passi
1. **Fatto: bagno molecolare reversibile.** È in `src/dinamica/mw_reversibile.js`:
   - acqua mW (Molinero e Moore 2009) con le forze esatte;
   - leapfrog a interi di Levesque e Verlet (1993);
   - passo di 10 fs, quello della fonte;
   - stato iniziale preso dalla scatola d'equilibrio già nel progetto, con velocità di Maxwell–Boltzmann dal nome del luogo.

   La prova è `test/test_dinamica_reversibile.mjs` e controlla:
   - forze uguali al gradiente dell'energia;
   - 100 passi avanti e 100 indietro danno uno stato identico bit per bit;
   - stessi bit per lo stesso luogo;
   - deriva dell'energia sotto la fluttuazione termica;
   - temperatura entro 3σ canonici.

   Costo: circa 24 ms per passo con 1000 molecole su un filo (node 22).

   **Non è ancora collegato all'app.** Il moto attuale del bagno (`bagno_pieno.worker.js`) è un'agitazione di Langevin attorno a posizioni fisse, con numeri messi a mano (σ = 0,3 Å, attrito 1/100 fs…). Va sostituito con questa dinamica nelle celle liquide d'acqua.
2. **Da fare: la prova col motore dell'app.** Lanciare `node strumenti/nodo.cjs test/test_dinamica_reversibile.mjs`; qui non è stato possibile perché mancava `node_modules`. `Math.exp` può cambiare nell'ultimo bit fra motori: la reversibilità resta esatta, ma per avere gli stessi bit su motori diversi serve il lavoro aperto 4 di `PASSAGGIO.md` (funzioni matematiche in JS puro).
3. **Tempo come coordinata nel visore:** l'orologio del mondo, partendo dalle orbite (regime A) e dal bagno (da B a C).
4. **Grani e frane** con un motore rigido deterministico (Box2D v3, Box3D o Jolt in WebAssembly). Prova: l'angolo di riposo deve uscire dall'attrito misurato.
5. **Materia continua su GPU:** MPM con atomiche intere (deterministico).
6. **Raccordo tra le scale (HMM):** viscosità e diffusione misurate dal bagno e passate ai pori.
