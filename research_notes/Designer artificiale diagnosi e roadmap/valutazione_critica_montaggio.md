# Valutazione estetica automatica, cicli critica-revisione e montaggio motion/musica per un designer generativo autonomo

Nota di metodo: ricerca con circa 18 chiamate (ricerche web e lettura di abstract). Molti paper 2025-2026 sono stati verificati solo a livello di abstract o snippet: dove i numeri non erano visibili lo indico in "Gaps". Alcune citazioni classiche (Birkhoff, Reber, Rosenholtz, NIMA, AVA, Self-Refine, Reflexion, MT-Bench, DeepGaze) le riporto da conoscenza consolidata con URL canonico, segnalate con [non riverificato in questa sessione].

## (a) Misure estetiche e modelli appresi per giudicare automaticamente un design

### Takeaway
Le misure formali (Birkhoff O/C, misure informazionali, clutter) sono utili come *vincoli/diagnostici* economici e calcolabili su canvas, non come predittori di qualità. I predittori appresi generici (NIMA, LAION aesthetic) sono tarati su foto, non su grafica tipografica. Per il design grafico conviene combinare: (1) check deterministici (leggibilità, contrasto, margini, sovrapposizioni), (2) mappe di salienza/importanza specifiche per il design (UMSI), (3) un VLM-giudice in modalità pairwise.

### Cited Findings
- Birkhoff propone la misura estetica M = O/C (ordine su complessità) — G. D. Birkhoff, *Aesthetic Measure*, Harvard University Press, 1933 [non riverificato]. Rigau, Feixas e Sbert la rileggono in chiave di teoria dell'informazione (entropia di Shannon e complessità di Kolmogorov), costruendo una famiglia di rapporti ordine/complessità — [Rigau, Feixas, Sbert, "Informational Aesthetics Measures", IEEE CG&A 28(2):24-34, 2008, DOI 10.1109/MCG.2008.34](https://dblp.dagstuhl.de/rec/journals/cga/RigauFS08.html); versione precedente applicata a Mondrian, Pollock, van Gogh — [Rigau et al., "Conceptualizing Birkhoff's Aesthetic Measure Using Shannon Entropy and Kolmogorov Complexity", Computational Aesthetics 2007](https://diglib.eg.org/items/930abb61-b6b2-42e1-b9b4-c00996ebb08b).
- Teoria della fluenza di elaborazione: lo stimolo elaborato più facilmente (simmetria, contrasto figura/sfondo, chiarezza, prototipicità) è giudicato più piacevole — [Reber, Schwarz, Winkielman, "Processing Fluency and Aesthetic Pleasure", Personality and Social Psychology Review 8(4), 2004](https://doi.org/10.1207/s15327957pspr0804_3) [non riverificato].
- Misure di clutter visivo calcolabili (Feature Congestion, Subband Entropy) — [Rosenholtz, Li, Nakano, "Measuring visual clutter", Journal of Vision 7(2), 2007](https://doi.org/10.1167/7.2.17) [non riverificato].
- NIMA predice la *distribuzione* dei voti (1-10) invece di un solo punteggio, con backbone CNN addestrato su AVA — [Talebi & Milanfar, "NIMA: Neural Image Assessment", IEEE TIP 27(8), 2018, arXiv 1709.05424](https://arxiv.org/abs/1709.05424) [non riverificato]; altri lavori lo usano come baseline con backbone Inception-ResNet-v2 su AVA — [VILA, Ke et al., CVPR 2023](https://arxiv.org/pdf/2303.14302). AVA: ~250k foto da DPChallenge con voti — [Murray, Marchesotti, Perronnin, CVPR 2012](https://doi.org/10.1109/CVPR.2012.6247954) [non riverificato].
- LAION Aesthetic Predictor: testa lineare/MLP su embedding CLIP ViT-L/14; V2 addestrato su SAC, LAION-Logos e AVA — [LAION blog "LAION-Aesthetics"](https://laion.ai/blog/laion-aesthetics/); [improved-aesthetic-predictor](https://huggingface.co/camenduru/improved-aesthetic-predictor). Una regressione lineare su feature CLIP batte feature ImageNet su AVA — [Hentschel et al., "CLIP Brings Better Features to Visual Aesthetics Learners", arXiv 2307.15640](https://arxiv.org/pdf/2307.15640).
- UMSI: modello unico di importanza visiva addestrato su poster, infografiche, UI mobile e immagini naturali, con classificatore del tipo di design; dataset Imp1k; demo di riformattazione per nuovi aspect ratio preservando gli elementi importanti — [Fosco, Casser, Bedi, O'Donovan, Hertzmann, Bylinskii, "Predicting Visual Importance Across Graphic Design Types", UIST 2020, arXiv 2008.02912](https://arxiv.org/abs/2008.02912); predecessore — [Bylinskii et al., "Learning Visual Importance for Graphic Designs and Data Visualizations", UIST 2017](https://arxiv.org/pdf/1708.02660). DeepGaze IIE è lo stato dell'arte classico di salienza su immagini naturali — [Linardos et al., ICCV 2021](https://arxiv.org/abs/2105.12441) [non riverificato].
- Benchmark design-specifici: DesignProbe (8 task su elementi fini e design complessivo, 9 MLLM testati incl. GPT-4V e Gemini Pro Vision) — [Lin et al., arXiv 2404.14801, 2024](https://arxiv.org/pdf/2404.14801); DRS-BENCH con 15 attributi di design su 4 dataset e il sistema multi-agente AgenticDRS (meta-agente che orchestra agenti specializzati su allineamento, composizione, estetica, colore; esempi in-context selezionati via graph matching) — [Nag, Joseph, Goswami, Morariu, Srinivasan (Adobe), "Agentic Design Review System", arXiv 2508.10745, 2025/2026](https://arxiv.org/abs/2508.10745); Graphic-Design-Bench usa un giudice MLLM pairwise ("M-Judge") su estetica, chiarezza, usabilità, creatività, coerenza, perché le metriche a livello di coordinate non catturano la qualità — [arXiv 2604.04192, 2026](https://arxiv.org/pdf/2604.04192).

### Inferences
- In un sistema TS/canvas, le misure "Birkhoff-like" sono implementabili: entropia dell'istogramma colore, densità di bordi (Sobel), rapporto di compressione PNG/JPEG come proxy della complessità di Kolmogorov, conteggio elementi/allineamenti come "ordine". Vanno usate come *bande accettabili* (né troppo vuoto né troppo affollato) e non da massimizzare.
- La fluenza suggerisce regole dure verificabili: contrasto WCAG, numero limitato di font/pesi, griglia, gerarchia chiara (1 elemento dominante).
- I predittori tipo LAION premiano l'"estetica fotografica"; su board tipografiche rischiano di favorire immagini di sfondo patinate. Utili solo per filtrare asset immagine generati, non per giudicare il layout.

### Gaps
- Non ho verificato numeri di correlazione (SRCC/PLCC) di NIMA/LAION su grafica/poster né i risultati quantitativi di DesignProbe, DRS-BENCH e Graphic-Design-Bench (solo abstract/snippet). "GDI-Bench" non è stato trovato/verificato.

## (b) VLM/LLM-as-judge per il design: affidabilità, bias, rubriche, pairwise

### Takeaway
I giudici multimodali sono affidabili soprattutto in **confronto a coppie**, molto meno nel dare voti assoluti o nel ranking di batch; hanno bias noti (posizione, verbosità, auto-preferenza) e allucinano. Su UI approssimano le preferenze umane solo su alcune dimensioni e meglio quando le alternative differiscono molto.

### Cited Findings
- MLLM-as-a-Judge: buona concordanza con umani nel pairwise; "significant divergence from human preferences in Scoring Evaluation and Batch Ranking"; bias, risposte allucinate e giudizi incoerenti anche in GPT-4V — [Chen et al., "MLLM-as-a-Judge", ICML 2024 (oral), arXiv 2402.04788](https://arxiv.org/abs/2402.04788).
- Su 30 interfacce, GPT-4o, Claude e Llama "approximate human preferences on some dimensions but diverge on others"; secondo lo snippet di ricerca, rendono meglio quando le due schermate differiscono di più — [Luera et al. (Adobe), "MLLM as a UI Judge", arXiv 2510.08783, 2025](https://arxiv.org/abs/2510.08783).
- Bias dei giudici LLM: position bias, verbosity bias, self-enhancement; mitigazioni con scambio di posizione e few-shot/rubriche — [Zheng et al., "Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena", NeurIPS 2023 D&B, arXiv 2306.05685](https://arxiv.org/abs/2306.05685) [non riverificato].
- Graphic-Design-Bench adotta proprio il formato pairwise "migliore tra A e B" contro ground truth su più criteri — [arXiv 2604.04192](https://arxiv.org/pdf/2604.04192).
- AgenticDRS scompone la critica in agenti per attributo e usa esempi in-context selezionati per somiglianza strutturale — [arXiv 2508.10745](https://arxiv.org/abs/2508.10745).

### Inferences
- Rubrica consigliata: criteri separati e osservabili (gerarchia, allineamento/griglia, leggibilità, contrasto, coerenza palette, spazio negativo, aderenza al brief), ognuno con giudizio pairwise o con checklist binaria ("il titolo è leggibile a 1/3 della dimensione?") anziché voto 1-10.
- Mitigazione bias: valutare A-B e B-A e accettare solo verdetti coerenti; temperatura bassa; chiedere prima l'evidenza (bounding area / descrizione del difetto) poi il verdetto; non far giudicare dallo stesso prompt/modello che ha generato (auto-preferenza).
- Torneo: con N candidati, usare un torneo a eliminazione o Elo/Bradley-Terry su confronti a coppie invece di un ranking in un solo prompt.

### Gaps
- Mancano dati verificati su quanto i VLM vedano difetti fini (disallineamenti di pochi px, kerning, testo tagliato); DesignProbe lo tratta ma non ho letto i risultati.

## (b2) Cicli di critica e revisione

### Takeaway
I loop funzionano quando il feedback è **esterno e ancorato al render** (immagine renderizzata, OCR, metriche, giudice separato); l'auto-correzione puramente intrinseca può peggiorare. Pattern migliori: genera N → filtra con check deterministici → ranking pairwise → 1-3 giri di revisione mirata con criterio di arresto.

### Cited Findings
- Self-Refine: lo stesso LLM genera, critica e rifinisce iterativamente, miglioramenti su 7 task — [Madaan et al., NeurIPS 2023, arXiv 2303.17651](https://arxiv.org/abs/2303.17651) [non riverificato]. Reflexion: riflessioni verbali memorizzate tra tentativi — [Shinn et al., NeurIPS 2023, arXiv 2303.11366](https://arxiv.org/abs/2303.11366) [non riverificato].
- Senza feedback esterno gli LLM faticano ad autocorreggersi e a volte peggiorano dopo la self-correction — [Huang et al., "Large Language Models Cannot Self-Correct Reasoning Yet", ICLR 2024, arXiv 2310.01798](https://arxiv.org/abs/2310.01798).
- Idea2Img: GPT-4V cicla tra (1) revisione del prompt T2I, (2) generazione di bozze, (3) feedback direzionale sulla bozza, (4) memoria delle caratteristiche del modello T2I sondato; validato con studio di preferenza utenti — [Yang et al., ECCV 2024, arXiv 2310.08541](https://arxiv.org/abs/2310.08541).
- VFLM: i metodi "code-only" sono "blind to the rendered visual outcome"; il modello genera layout, riflette sui problemi visibili nel render e itera; RL con reward visivo che include l'accuratezza OCR, ricompensando solo l'esito finale; supera MLLM e baseline code-only — [Guo, Fang, Qu, Xie, "Seeing is Improving", CVPR 2026, arXiv 2603.22187](https://arxiv.org/abs/2603.22187).
- Altri sistemi design con loop critico multimodale: PosterCraft (critica VLM opzionale per estetica e armonia dello sfondo) — [arXiv 2506.10741](https://arxiv.org/pdf/2506.10741); PosterCopilot (editing multi-round controllabile) — [arXiv 2512.04082](https://arxiv.org/pdf/2512.04082); MIMO (banner pubblicitari, multi-agente con feedback multimodale) — [arXiv 2507.03326](https://arxiv.org/pdf/2507.03326); BannerAgency — [arXiv 2503.11060](https://arxiv.org/pdf/2503.11060); PosterGen (multi-agente "aesthetic-aware") — [arXiv 2508.17188](https://arxiv.org/pdf/2508.17188). Dettagli metodologici verificati solo da snippet.
- CutClaw usa un agente editor e un agente reviewer per rifinire il montaggio su musica — [Zhao et al., arXiv 2603.29664, 2026](https://arxiv.org/abs/2603.29664).

### Inferences
- Il critic deve vedere il PNG renderizzato (non solo JSON/SVG del layout), più un report deterministico (overflow testo, collisioni bbox, contrasto, fuori safe-zone) iniettato nel prompt: così il feedback è "esterno".
- Output del critic strutturato (JSON: problema, elemento, azione proposta, severità) e mappato su operazioni di edit parametriche (sposta, scala, cambia peso, riduci testo), non su rigenerazione libera.
- Arresto: massimo 2-3 giri; accettare una revisione solo se vince il confronto pairwise contro la versione precedente (altrimenti rollback). Evita deriva e "regressione verso il medio".
- Modi di fallimento attesi: critiche generiche ("aggiungi più contrasto") ripetute ogni giro, oscillazioni tra due stati, perdita di identità del brief, allucinazioni di difetti inesistenti.

### Gaps
- Nessun dato verificato sul numero ottimale di iterazioni per il design grafico.

## (c) Montaggio da motion designer e sincronizzazione con la musica; efficacia dei reel

### Takeaway
La ricerca fornisce tre leve trasferibili: (1) allineare tagli ed eventi visivi ai beat/onset (con programmazione dinamica o warping temporale), (2) codificare "idiomi" di montaggio come vincoli/costi selezionabili, (3) agente editor + reviewer. Per i reel, le regole operative (hook immediato, safe-zone, 1080×1920 9:16) vengono soprattutto da fonti di settore non primarie e discordanti.

### Cited Findings
- "Visual Rhythm and Beat": il movimento video ha "visual beats"; deformarli temporalmente per allinearli ai beat musicali crea l'apparenza di danza; codice visbeat — [Davis & Agrawala, SIGGRAPH 2018, ACM TOG 37(4), DOI 10.1145/3197517.3201371](https://openaccess.thecvf.com/content_cvpr_2018_workshops/papers/w49/Davis_Visual_Rhythm_and_CVPR_2018_paper.pdf); [visbeat GitHub](https://github.com/abedavis/visbeat).
- Montaggio per idiomi: per ogni battuta si sceglie una ripresa secondo idiomi selezionati dall'utente (start wide, speaker visible, intensify emotion, emphasize character); sequenza generata in 2-3 s — [Leake, Davis, Truong, Agrawala, "Computational Video Editing for Dialogue-Driven Scenes", SIGGRAPH 2017 / ACM TOG 36(4)](https://graphics.stanford.edu/papers/roughcut).
- Write-A-Video: montaggio da testo tematico, matching testo-shot (keyword + embedding visivo-semantico) e ottimizzazione dell'assemblaggio; i novizi producono più velocemente di montatori esperti con software frame-based — [Wang, Yang, Hu, Yau, Shamir, ACM TOG 38(6) art. 177, SIGGRAPH Asia 2019](https://faculty.runi.ac.il/arik/site/includes/papers/WriteAVideo.pdf).
- MVAA: estrazione dei beat e poi allineamento beat-aware del movimento del video tramite editing controllato — [Zhang, Gong, Duan, van den Hengel, Liu, "Let Your Video Listen to Your Music!", arXiv 2506.18881, 2025](https://arxiv.org/pdf/2506.18881).
- MV-Crafter: modulo di sincronizzazione con "dynamic beat matching" via programmazione dinamica e warping monotono senza ripetizioni di frame — [arXiv 2504.17267, 2025](https://arxiv.org/html/2504.17267).
- CutClaw: editing agentico di footage lungo sincronizzato alla musica, con agente editor e reviewer — [arXiv 2603.29664](https://arxiv.org/abs/2603.29664); [codice](https://github.com/GVCLab/CutClaw).
- Easing: Material 3 distingue easing standard (funzionale, durate brevi) da emphasized (più espressivo, durate lunghe, es. 650 ms); durate token da 50 ms a 1000 ms; curva emphasized ≈ cubic-bezier(0.2,0,0,1), emphasized-accelerate (0.3,0,0.8,0.15) per le uscite, emphasized-decelerate per le entrate — fonti di implementazione terze, valori di decelerate discordanti: [Atlassian/Camoa motion tokens](https://camoa.github.io/dev-guides/css/css-craft/motion-design-tokens); [Compose easing tokens](https://skill-wiki.github.io/atom/android-compose/rule-motion-easing-tokens); [Material 1 duration & easing](https://m1.material.io/motion/duration-easing.html).
- Reel: 1080×1920, 9:16; durata max portata a 3 minuti (gen. 2025); hook nei primi 1-3 s (fonti discordanti: 0,5 s per ads, 1-2 s, 3 s); safe-zone per Reels ads spesso citata come 14% alto, 35% basso, 6% lati, ma un articolo sostiene che la pagina attuale del Business Help Center non dà percentuali; con disclaimer lasciare libero il 40% inferiore — fonti terze: [Lilach Bullock](https://www.lilachbullock.com/instagram-reels-safe-zone/); [Billo, Meta Ads Safe Zones 2026](https://billo.app/blog/meta-ads-safe-zones); [Opus, hook formulas](https://www.opus.pro/blog/instagram-reels-hook-formulas); guida Meta per sviluppatori sui Reels ads — [Meta for Developers](https://developers.facebook.com/blog/post/2024/11/07/unlock-the-power-of-reel-ads/).

### Inferences
- Per musica generata il sistema conosce già BPM e struttura: la griglia di beat è "ground truth" gratis. Tagli sui downbeat (1 ogni 1-2 battute), micro-animazioni sugli onset, cambio di sezione (drop/ritornello) = cambio di scena maggiore. Senza metadata, Web Audio + spectral flux per onset detection è sufficiente.
- Assegnare le scene ai beat con programmazione dinamica: costo = |durata scena - durata ideale per leggibilità del testo| + penalità per tagli fuori beat + penalità per ritmo monotono; vincolo durata minima per leggere il testo (es. stima parole/secondo).
- Idiomi come costi, alla Leake: "hook entro 1 s", "titolo in safe-zone", "continuità di colore/posizione tra scene adiacenti (match cut)", "accelera il ritmo verso il climax", "ultima scena = CTA tenuta 1,5-2 beat".
- Le entrate con decelerate e uscite con accelerate, con durate in multipli/frazioni del beat (es. 1/2 o 1/4 di battuta), danno coerenza "musicale" al motion.

### Gaps
- Non ho trovato guida ufficiale primaria di Instagram/Meta su hook e safe-zone per Reels organici: le percentuali sono da verificare nella pagina Meta del Business Help Center / overlay di Ads Manager.
- Non verificati: AutoCut, lavori "music-driven video montage" pre-2020 (es. Liao et al.) e dettagli quantitativi di MVAA/CutClaw.

## Le 8-10 tecniche più trasferibili a un sistema browser/canvas TypeScript (con VLM via API)

### Takeaway
Combinare check deterministici economici, salienza, e VLM pairwise dentro un loop "genera N → filtra → torneo → revisione mirata → accetta solo se migliora", e per i reel una timeline quantizzata sui beat con idiomi espressi come costi.

### Cited Findings
- Base empirica per pairwise > scoring: [MLLM-as-a-Judge, ICML 2024](https://arxiv.org/abs/2402.04788); feedback ancorato al render: [VFLM, CVPR 2026](https://arxiv.org/abs/2603.22187); limiti dell'autocorrezione intrinseca: [Huang et al., ICLR 2024](https://arxiv.org/abs/2310.01798); salienza design-specifica: [UMSI, UIST 2020](https://arxiv.org/abs/2008.02912); idiomi: [Leake et al. 2017](https://graphics.stanford.edu/papers/roughcut); beat matching con DP: [MV-Crafter](https://arxiv.org/html/2504.17267); editor+reviewer: [CutClaw](https://arxiv.org/abs/2603.29664); critica multi-agente per attributo: [AgenticDRS](https://arxiv.org/abs/2508.10745).

### Inferences
1. **Linter deterministico di layout** (sul DOM/scene graph e sul canvas): overflow/troncamento testo, collisioni bbox, contrasto WCAG via getImageData, margini/griglia, dimensione minima testo, safe-zone 9:16. Gate duro prima di qualsiasi VLM.
2. **Metriche formali in bande**: entropia colore, densità di bordi, rapporto di compressione (canvas.toBlob) come proxy di complessità, numero di elementi; scartare outlier (troppo vuoto/affollato).
3. **Mappa di importanza/salienza**: UMSI via ONNX Runtime Web/TF.js (verificare licenza/peso), o in fallback chiedere al VLM "dove guardi per primo?"; verificare che il punto caldo coincida con titolo/oggetto chiave.
4. **Genera N, torneo pairwise col VLM**: 4-8 varianti, confronti A/B con scambio d'ordine, Bradley-Terry/Elo; rubrica per criterio.
5. **Critica strutturata → edit parametrici**: il VLM restituisce JSON (elemento, difetto, azione da vocabolario chiuso), applicato dal motore; niente rigenerazione libera.
6. **Accetta solo se vince**: ogni revisione deve battere la precedente in pairwise, max 2-3 giri, rollback e memoria dei fallimenti (alla Reflexion) per non ripetere critiche.
7. **Critic separati per attributo** (tipografia, colore, composizione, aderenza al brief) con un aggregatore, alla AgenticDRS; esempi di riferimento scelti per somiglianza.
8. **Timeline quantizzata sui beat**: dai metadata della musica generata (BPM, sezioni) o da onset detection Web Audio; tagli su downbeat, cambi scena sui cambi di sezione, assegnazione scene→beat con DP.
9. **Libreria di easing/durate legate al tempo**: entrate decelerate, uscite accelerate, durate come frazioni di battuta; match cut via continuità di posizione/colore tra scene.
10. **Idiomi reel come costi verificabili**: hook visivo entro il primo secondo (movimento + testo grande), testo nella safe-zone, durata minima di lettura per riga, CTA finale; validare con un critic VLM sui frame-chiave (primo frame, 1 s, frame di ogni taglio).

### Gaps
- Nessuna validazione empirica, nelle fonti trovate, di queste combinazioni specifiche su carousel/reel Instagram; l'efficacia va misurata con A/B interni.
