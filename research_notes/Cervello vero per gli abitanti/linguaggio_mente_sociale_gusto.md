# Linguaggio, mente sociale e gusto: grounded language, theory of mind and aesthetic judgement for ~200 Creatures-like inhabitants (TypeScript, browser, no LLM)

Scope: what to add to inhabitants who already have needs/chemistry, conjunctive feature concepts with learned action values, weighted S-R-O propositional beliefs spread through trust, a fixed Italian generative grammar, fixed discourse-marker lists, and drawings ("tavole") scored by a fixed image-feature function. For each family: core mechanism, minimal algorithm, cost, observable behaviour. Costs are my estimates (marked as inferences) unless a source gives them.

Note on verification: claims with a link were checked against the linked page or its abstract/search summary in this session. A few classic references (Siskind 1996; Gmytrasiewicz & Doshi 2005; Berlyne 1971; level-k models) are from background knowledge and were **not** fetched; they appear only in Inferences/Gaps and are flagged.

---

## 1. Grounded word learning and emergent communication: which methods are cheap enough for 200 agents and tie words to each agent's own experience (dialects, misunderstandings)?

### Takeaway
The cheapest method that ties words to each agent's own experience is a Steels-style **guessing/naming game on top of each agent's existing concepts**, with **lateral-inhibition score updates** plus **cross-situational counting** for learning by overhearing. It is a sparse word×concept association table per agent with O(1) updates per utterance. Dialects come from local interaction (spatial or social neighbourhoods), and misunderstandings come from agents whose concepts differ. Kirby-style iterated learning (children learning from adults over generations) adds compositional structure over time. Deep multi-agent RL emergent communication (Lazaridou & Baroni) and Roy's CELL (raw audio/video) cost too much and are not needed here.

### Cited Findings
**Naming game / Talking Heads (Steels)**
- Talking Heads: embodied software agents observed scenes through cameras, assigned randomly invented names to objects and negotiated them with other agents. — [Baronchelli, "A gentle introduction to the minimal Naming Game" (arXiv 1701.07419; Belgian J. Linguistics 2016)](https://ar5iv.labs.arxiv.org/html/1701.07419)
- The experiment ran 1999–2001. Agents built a shared vocabulary by playing language games about real scenes and could "teleport" between physical sites over the Internet. The 2015 open-access book covers the mechanisms (chapters on the Discrimination Game with discrimination trees/categorisers, and on the Naming Game). — [Steels, L. (2015). *The Talking Heads Experiment: Origins of Words and Meanings*. Language Science Press (Computational Models of Language Evolution 1)](https://langsci-press.org/catalog/book/49); [OAPEN record](https://library.oapen.org/handle/20.500.12657/33193); TOC via [bookfusion listing](https://www.bookfusion.com/books/139454-the-talking-heads-experiment-origins-of-words-and-meanings)
- Minimal Naming Game algorithm: N agents with empty inventories. At each step a random speaker–hearer pair is drawn. The speaker picks one of its words at random, or invents one if it has none. **On success both agents delete every word except the winning one. On failure the hearer adds the word.** No weights. — [Baronchelli 2016](https://ar5iv.labs.arxiv.org/html/1701.07419)
- Scaling (mean field): convergence time t_conv ~ N^1.5. Peak total number of words N_w^max ~ N^1.5, so **per-agent peak memory ~ N^0.5**. On networks, convergence ~ N^(1.4±0.1). Early on, agents invent about N/2 distinct words. — [Baronchelli 2016](https://ar5iv.labs.arxiv.org/html/1701.07419)
- On lattices convergence is slower (coarsening, d=1 ~ N^3), so spatially local interaction keeps competing words alive for a long time (the paper's text and table disagree on the general-d exponent, N^(1+1/d) vs N^(1+2/d)). — [Baronchelli 2016](https://ar5iv.labs.arxiv.org/html/1701.07419)
- The minimal model ignores homonymy. Whether homonymy survives "depends in general on the size of the meaning and signal spaces". The **Category Game**, built on the minimal NG, reproduces experimental colour-naming data. — [Baronchelli 2016](https://ar5iv.labs.arxiv.org/html/1701.07419)
- "Lateral inhibition": on success, raise the score of the winning word-meaning pair and lower its competitors. Baronchelli et al. (2006)'s minimal strategy is the best-known case. Effective convergence needs only the hearer to update (Baronchelli 2010). — [search summaries of naming-game literature, e.g. arXiv 1603.05350](https://ar5iv.labs.arxiv.org/html/1603.05350), [arXiv physics/0512045](https://arxiv.org/pdf/physics/0512045)
- Fluid Construction Grammar (FCG) runs in Babel2, a Common Lisp toolkit that links FCG and IRL (Incremental Recruitment Language) to multi-agent interaction, robotic embodiment and learning. FCG uses the same constructions for parsing and production. A Python port (PyFCG) appeared in 2025. — [Babel2 wiki, VUB AI Lab](https://ai.vub.ac.be/trac/babel2); [Van Eecke et al. 2025, PyFCG](https://ehai.ai.vub.ac.be/assets/pdfs/vaneecke2025pyfcg.pdf)

**Cross-situational learning**
- Yu & Smith (2007): adults learned word–picture mappings from trials that were each individually ambiguous, using cross-trial statistics, while within-trial uncertainty, number of trials and trial length were varied. — [Yu, C. & Smith, L. B. (2007). Rapid word learning under uncertainty via cross-situational statistics. *Psychological Science* 18(5), 414–420](https://www.psychologicalscience.org/journals/psychological-science/j.1467-9280.2007.01915.x/); [PDF](https://cogdev.sitehost.iu.edu/labwork/PsychSci_Yu07.pdf)
- Extended to infants by Smith & Yu (2008, *Cognition*). Smith, Smith & Blythe (2009) argued that adults' capacity is more limited under high referential uncertainty. — [focused 15-year review of CSWL, PMC10400455](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10400455/); [Smith & Yu 2008 PDF](https://cogdev.sitehost.iu.edu/labwork/Cognition_Smith_Yu2008.pdf)

**Roy's grounded model (CELL)**
- CELL (Cross-channel Early Lexical Learning) learns words directly from raw multimodal input: infant-directed speech plus video. It uses an information-theoretic search for consistent cross-modal structure, needs no transcription, and beat a speech-only learner. — [Roy, D. & Pentland, A. (2002). Learning words from sights and sounds: a computational model. *Cognitive Science* 26(1), 113–146](https://www.media.mit.edu/publications/learning-words-from-sights-and-sounds-a-computational-model-2)

**Iterated learning (Kirby)**
- Artificial languages passed through chains of human learners over 10 "generations" became easier to learn and more structured. Structure emerged without intentional design, "purely as a consequence of the transmission of language over generations". — [Kirby, S., Cornish, H. & Smith, K. (2008). Cumulative cultural evolution in the laboratory. *PNAS* 105(31), 10681–10686, doi:10.1073/pnas.0707835105](https://pmc.ncbi.nlm.nih.gov/articles/PMC2504810)

**Emergent communication in deep MARL**
- Lazaridou & Baroni review language emergence in communities of deep agents along two lines: using a self-induced protocol to help agents with perceptual/navigational skills, and pushing toward more human-like languages for human–machine communication. — [Lazaridou, A. & Baroni, M. (2020). Emergent Multi-Agent Communication in the Deep Learning Era. arXiv:2006.02419](https://arxiv.org/abs/2006.02419)

### Inferences
- **Recommended core: a "guessing game on own concepts".** Each agent keeps a sparse `Lexicon: Map<form, Map<conceptId, {score, uses}>>` (about 50–300 entries, each a short string plus two floats → a few KB per agent, under 1 MB for 200 agents). The concept IDs are the agent's **own** conjunctive feature concepts, which is what grounds the word in its experience.
  1. Topic: the speaker picks something salient in a scene shared with the listener (an object, a person, a need it feels).
  2. Speaker: choose the concept that best tells the topic apart from the other things in view (Steels' discrimination game, which the existing concepts can play directly). Pick the form with the highest score for that concept. If none, invent one from an Italian-phonotactic syllable generator (CV(C) syllables, ending -o/-a/-e so it can be inflected).
  3. Listener: map form → its best concept → find the matching referent in the scene. It "points" (looks at, approaches, or names it back). Success if it is the speaker's referent.
  4. Update (lateral inhibition): on success, speaker and listener do score += δ on the used pair and score −= δ on competing forms for that concept (and competing concepts for that form). On failure, speaker score −= δ. The listener adopts the form with the concept for the referent the speaker reveals.
  5. Cross-situational fallback: when an agent overhears a form with no pointing, add +1/|candidates| to every concept active in its own state at that moment, including needs and chemistry. Over time this ties words like "fame" or "paura" to the agent's own drive states, not to a dictionary.
- Cost: O(k) per utterance (k = candidate concepts in view, about 5–20). At, say, 2 conversations per agent per minute of game time, that is about 400 updates/min, which is negligible.
- **Dialects and misunderstandings follow mechanically.** The naming game converges slowly and stays locally fragmented on spatial lattices (coarsening). A city of neighbourhoods should therefore keep regional synonyms for a long time, especially for low-frequency concepts. Because agents' concepts differ (different experiences produce different conjunctive features), the same form can map to different concepts. That is a real misunderstanding: the listener acts on the wrong referent, which can be shown in the UI ("Ah, intendevi il pozzo, non la fontana!").
- **Keep the Italian.** Learned words should be content words (nouns/adjectives/verb stems) slotted into the existing grammar, which keeps doing morphology. Option A: emergent forms are pseudo-Italian (a "dialect" of invented words). Option B, more readable: the "invented" forms are drawn from a pool of real Italian synonyms and regionalisms (secchio/secchia/mastello; anguria/cocomero/melone d'acqua). The naming game then decides which one each neighbourhood converges on, and words can still drift to non-standard meanings. Option B gives dialects that are readable in Italian.
- Iterated learning is cheap if children (or newcomers) learn the lexicon only from a **bottleneck** of a few dozen observed utterances from adults. Kirby's lab result suggests regularity and compositionality will increase over generations. That needs utterances with at least two slots (e.g. modifier+noun) for structure to have anything to compress.
- FCG/Babel2 is too heavy to port (a Lisp system with unification over feature structures). Borrow its idea instead: bidirectional constructions with scores updated by communicative success. That fits the existing TS grammar.
- Deep MARL emergent communication (neural speakers/listeners trained by RL for many episodes per agent) does not fit 200 agents in a browser tab and gives uninterpretable codes. Not recommended. CELL works on raw audio. Its useful idea (cross-modal co-occurrence) reduces to the cross-situational counter above.
- Background (not fetched this session): Siskind (1996, *Cognition* 61:39–91) gave a cross-situational algorithm that uses constraint elimination over meaning sets. A simplified "possible-meanings intersection" version is an alternative to counting and works well when scenes contain few referents.

### Gaps
- I did not retrieve exact Yu & Smith accuracy figures (the PDF returned 503), nor the Talking Heads quantitative results (lexicon size, success rate) from the 2015 book.
- No source found that benchmarks naming games in JS/TS. The cost figures above are my estimates.
- Whether the 2006 lateral-inhibition variants converge faster than the minimal NG on small (N=200) spatial populations was not checked numerically.

---

## 2. Learned, cheap grammar and pragmatics: making sentence content come from current goals (RSA). Is RSA cheap with small vocabularies?

### Takeaway
Rational Speech Acts (RSA) is a few nested normalised matrix products over |utterances|×|meanings|. With the 10–200 candidate propositions or phrasings an inhabitant considers in one turn, it costs microseconds to milliseconds. It is the right tool to make *what is said* depend on what the listener should come to believe given the speaker's goal. The speaker's goal can come from its needs/drives, and the listener model from the theory-of-mind layer in section 3. Discourse markers can become learned speech-act choices rather than fixed lists.

### Cited Findings
- Frank & Goodman introduced RSA in referential communication games. Listeners reason recursively about what a speaker would say, combining word meaning with contextual salience. The model gave a close, parameter-free fit to human judgements. — [Frank, M. C. & Goodman, N. D. (2012). Predicting pragmatic reasoning in language games. *Science* 336(6084), 998, doi:10.1126/science.1218633](https://web.stanford.edu/~ngoodman/papers/FrankGoodman-Science2012.pdf); [supplement](https://sites.socsci.uci.edu/~lpearl/courses/readings/FrankGoodman2012_LangGamesSuppl.pdf)
- A critical reanalysis argues that the fit is driven largely by non-pragmatic factors, and that follow-up studies found little pragmatic reasoning in the conditions where it should matter most. — [PMC7968720](https://pmc.ncbi.nlm.nih.gov/articles/PMC7968720)
- RSA review: Goodman & Frank, "Pragmatic language interpretation as probabilistic inference", *Trends in Cognitive Sciences*, doi:10.1016/j.tics.2016.08.005 (2016). — [PDF](https://web.stanford.edu/class/psych205/papers/GoodmanFrank17TiCS.pdf) (only the DOI could be extracted from the PDF in this session; the equations below are the standard RSA formulation).

### Inferences
- **Standard RSA (as in the papers above):**
  - Literal listener: L0(m|u) ∝ [[u]](m)·P(m)
  - Speaker: S1(u|m) ∝ exp(α·(log L0(m|u) − cost(u)))
  - Pragmatic listener: L1(m|u) ∝ S1(u|m)·P(m)
  - Cost for |U| utterances × |M| meanings: O(|U|·|M|) per recursion level. With |U|,|M| ≤ 50 that is 2,500 multiply-adds, well under 0.1 ms in JS. RSA is clearly cheap at these sizes.
- **Goal-driven content (the main change).** Replace "pick a proposition I believe" with "pick the utterance that maximises expected utility of the listener's *posterior*":
  - U(u) = α·[informativity about the topic] + β·[how much L's predicted belief change serves my current drive] − cost(u)
  - Example: a hungry speaker gains from L believing "il forno è aperto" if L can bring bread. An angry speaker gains from lowering L's trust in a rival. The belief-change term uses the speaker's model of L's beliefs (section 3), so the same speaker says different things to different listeners.
  - The candidate utterances are just the speaker's own beliefs relevant to the topic plus a few templates (assert / ask / deny / exaggerate). Kept small, the recursion stays cheap.
- **What RSA buys observably:** scalar implicature ("alcuni" understood as "non tutti"), choosing the most distinguishing description ("quello con il cappello rosso"), under-informativeness with close friends whose beliefs it can assume (common ground), and hyperbole/politeness when you add a social-utility term (as RSA extensions do — extensions not fetched here).
- **Learned discourse markers / speech acts.** Treat the choice of "Sì," / "No," / "Ma figurati:" / "Be'," as an action with a learned value per (speech-act, relationship, listener-reaction) context. Use the same TD/bandit learning the brain already uses for action values. Reward: the listener's reaction moves toward the speaker's goal (agreement, trust gain, no conflict escalation). Each character then develops its own verbal tics, which differ by addressee (polite with high-status people, curt with rivals).
- **Cheap learned grammar beyond the lexicon.** Keep the fixed Italian morphology (agreement and conjugation are invisible to most players but needed for correctness). Learn only: (a) which construction to use for a thought shape (score per construction, updated by communicative success as in FCG), and (b) word order or clause preference among Italian-legal alternatives. This gives idiolects without ever producing ungrammatical Italian.

### Gaps
- Exact equations and the list of RSA applications were not extracted from the TiCS review in this session (the PDF was binary). The formulation above is the well-known standard one, not quoted.
- No source found that benchmarks RSA runtime. The cost reasoning is arithmetic.
- How robust RSA's predictions are remains debated (see critique).

---

## 3. Theory of mind in simple agents: minimal implementation to predict what another will do, or know another holds a false belief

### Takeaway
Use two cheap pieces. (1) **Per-other belief tracking (a "nested belief store"):** for each acquaintance, keep a small copy of the propositions I think *they* hold, updated only from what they could have perceived or been told. That alone passes Sally-Anne-style false-belief tests by construction. (2) **Inverse planning with my own policy as the model of theirs (BToM-lite):** to predict or explain another's action, run my own action-value function on my estimate of their needs and beliefs, then Bayes-update the estimate of their goals from what they actually did. Learned neural ToM (ToMnet) is not needed. Recursive I-POMDP and level-k should be capped at depth 1–2.

### Cited Findings
- Bayesian inverse planning: people infer goals by inverting a model of approximately rational planning. Tested on animated agents in simple mazes (3 psychophysical experiments). — [Baker, C. L., Saxe, R. & Tenenbaum, J. B. (2009). Action understanding as inverse planning. *Cognition* 113(3), 329–349, doi:10.1016/j.cognition.2009.07.005](https://dspace.mit.edu/handle/1721.1/60852)
- BToM: beliefs are joint effects of percepts and prior beliefs and also causes of actions, so beliefs can be inferred forwards from percepts or backwards from behaviour. Agents are assumed to pursue desires efficiently given beliefs. Earlier models could not reason jointly about beliefs and percepts. — [Baker, C. L., Jara-Ettinger, J., Saxe, R. & Tenenbaum, J. B. (2017). Rational quantitative attribution of beliefs, desires and percepts in human mentalizing. *Nature Human Behaviour* 1, 0064](https://saxelab.mit.edu/wp-content/uploads/2018/11/Baker.etal_.2017.pdf); [CBMM page](https://cbmm.mit.edu/publications/rational-quantitative-attribution-beliefs-desires-and-percepts-human-mentalizing)
- ToMnet meta-learns models of agents from few observations, models random, algorithmic and deep-RL agents in gridworlds, and passes a Sally-Anne-style false-belief test. — [Rabinowitz, N. et al. (2018). Machine Theory of Mind. *ICML*, PMLR 80:4218–4227; arXiv:1802.07740](https://proceedings.mlr.press/v80/rabinowitz18a.html)
- Review of ToM and preference learning across cognitive science, neuroscience and AI, covering recent neurocognitive and computational ToM models and their limits. — [Langley, C., Cirstea, B. I., Cuzzolin, F. & Sahakian, B. J. (2022). Theory of Mind and Preference Learning at the Interface of Cognitive Science, Neuroscience, and AI: A Review. *Frontiers in AI* 5:778852](https://www.frontiersin.org/journals/artificial-intelligence/articles/10.3389/frai.2022.778852/full)

### Inferences
- **(1) Nested belief store, which gives false-belief understanding for free.** Data per agent: `models: Map<otherId, {beliefs: Map<propKey, {w, conf, lastSeenTick}>, needsEst: Float32Array, trustEst, goalPosterior}>`. Cap at about 15–30 tracked others and about 20–50 propositions each, at roughly 8–16 bytes per entry. That is under 25 KB per agent and about 5 MB for 200 agents, which is affordable. Use LRU eviction.
  - Update rules: (a) when B *tells* or is told P in my presence, set model[B].P. (b) When an event changes world fact P and B is co-present (shared perception: same place, line of sight), update model[B].P. If B is absent, **leave the model unchanged**. (c) Decay confidence over time.
  - False belief = mismatch between model[B].P and my own P. It is detectable at O(1) per proposition. Sally-Anne happens naturally: the baker moves the bread while A is away, so I know A will look in the old place.
  - Observable behaviour: inhabitants say "Lui crede ancora che il ponte sia aperto", warn others ("Non lo sai? Hanno chiuso il mercato"), gossip, deceive (telling P to B while not believing P, because the RSA utility favours B believing P), and surprise reactions when someone acts on a belief they could not have had. Telling becomes targeted: talk about what the listener does **not** already believe (informativity relative to model[L]). This fixes conversations that repeat known facts.
- **(2) Predict actions with BToM-lite (simulation theory).** To predict B: plug needsEst[B] and model[B].beliefs into **my own** concept/action-value machinery and pick the argmax (or a softmax). After observing B's real action a, Bayes-update a small discrete goal posterior: P(g|a) ∝ P(a|g)·P(g), where P(a|g) = softmax_β(Q_self(s_B, a; g)). With 5–10 candidate goals (the existing needs: fame, sonno, socialità…) and the agent's existing action set, this is one forward pass of the brain per hypothesis. Do it only for salient others (in view, in conversation), which keeps the per-tick cost to a few dozen evaluations.
  - Observable behaviour: "Va al forno: avrà fame", prediction errors that make agents curious or suspicious, cooperative anticipation (bringing water to someone who will be thirsty), and inferring trust and preferences from actions as well as words.
- **Recursion.** Level-k / I-POMDP (background, not fetched: Gmytrasiewicz & Doshi 2005, JAIR 24) cost grows exponentially with nesting. Depth 1 ("I think B believes P") covers false belief, gossip and lies. Depth 2 ("I think B thinks I believe P") is useful only for deception detection and secrets. Store depth 2 only as a flag on propositions ("B knows that I know"), not as full nested models.
- **ToMnet:** a learned neural network trained on many episodes. Cheap at inference but needs offline training data and is opaque. Possible as a future offline-trained tiny MLP that predicts "next action category" from observed history, but rule-based nesting plus simulation is cheaper and explainable.

### Gaps
- No source found giving runtime numbers for BToM on small discrete problems. Cost estimates are mine.
- I-POMDP and level-k primary sources were not fetched this session.

---

## 4. Social learning strategies and cultural evolution beyond trust-weighted belief passing

### Takeaway
Replace "always adopt if trusted" with **selective social learning strategies** chosen per agent (and possibly learned): copy when uncertain, copy the successful, copy the majority (conformist), prefer recent information, and copy only behaviour that pays off for the demonstrator. The social learning tournament shows that heavy but *selective* copying, with recency weighting, wins. MusicLab shows that social influence on taste increases inequality and unpredictability, which gives emergent fashions in drawings.

### Cited Findings
- Social Learning Strategies Tournament: 104 entries. The winner, "discountmachine", relied almost entirely on social learning and **weighted information by time since acquisition**. Copying paid because demonstrators tend to display their highest-payoff behaviour, which filters information for copiers. — [Rendell, L. et al. (2010). Why copy others? Insights from the social learning strategies tournament. *Science* 328(5975), 208–213](https://pmc.ncbi.nlm.nih.gov/articles/PMC2989663)
- Caveat: Heyes argued that the tournament encouraged a premature conclusion that social learning is generally better than asocial learning. — [Heyes 2016, "Blackboxing" (PDF)](https://users.ox.ac.uk/~ascch/Celia's%20pdfs/4%20Heyes%202016%20Blackboxing.pdf)
- MusicLab: 14,341 participants downloaded previously unknown songs with or without seeing others' download counts. Stronger social influence increased both **inequality and unpredictability** of success. Quality mattered only partly: the best songs rarely did poorly and the worst rarely did well, but any other outcome was possible. — [Salganik, M. J., Dodds, P. S. & Watts, D. J. (2006). Experimental study of inequality and unpredictability in an artificial cultural market. *Science* 311, 854–856](https://www.cs.toronto.edu/~bor/303s19/docs/salganik_dodds_watts.pdf); replication: [Salganik & Watts 2009](https://pmc.ncbi.nlm.nih.gov/articles/PMC3348939)

### Inferences
- **Cheap strategy set (each a few lines of TS):**
  - *Copy-when-uncertain:* adopt a told proposition only if my own confidence is below a threshold. Otherwise weigh it against my evidence (largely already present).
  - *Payoff-biased:* weight the source's proposition by the source's observed success on related needs. For example, believe "il pozzo nord è migliore" more from a well-fed farmer. This uses the ToM model (section 3) of how the source is doing.
  - *Conformist:* adopt with probability superlinear in the fraction of my contacts who hold P (e.g. p ∝ f^k, k>1). This gives neighbourhood norms and dialect stabilisation (it also speeds up naming-game convergence locally).
  - *Recency discount (discountmachine-like):* weight each belief entry by exp(−λ·age). This gives forgetting and the replacement of old news.
  - *Prestige:* copy those whom others attend to or talk about (track mention counts).
- Give each inhabitant fixed per-character mixing weights over these strategies (a personality trait), or let the weights be learned slowly from outcomes (meta-learning by reinforcement). Visible result: innovators, conformists and sceptics, plus fads and their decay.
- Use the same machinery for words (section 1), beliefs, drawing styles (section 5) and practices. One cultural-transmission engine gives a coherent "culture".

### Gaps
- Boyd & Richerson primary sources (conformist/prestige bias formalism) and Laland 2004 were not fetched in this session. The strategies listed are standard in that literature, but unverified here.

---

## 5. Computational aesthetics and taste formation: how each agent forms its own taste and judges its own drawings

### Takeaway
Build taste as **personal value = f(fluency, learning-progress/novelty, image statistics) + socially learned bias**, with all three parts computed from the agent's own exposure history. (a) Fluency is how well the agent's own perceptual model predicts or compresses the image. It rises with exposure, which gives a mere-exposure effect. (b) Interestingness is novelty passed through a Wundt (inverted-U) curve, or better, Schmidhuber's compression *progress* (the drop in prediction error after learning from the image). (c) A small set of cheap statistical image properties (symmetry, edge density/complexity, Fourier slope, colour harmony) feeds a per-agent linear preference whose weights drift with exposure, social influence (MusicLab dynamics) and the reward of praise. Agents then judge their own tavole with the same function and iterate on them.

### Cited Findings
- **Processing fluency:** the ease with which a perceiver processes an object predicts how positive the aesthetic response is. Fluency is itself hedonically marked (positive). Figural goodness, figure–ground contrast, repetition, symmetry and prototypicality, as well as priming, act through fluency. Pleasure is distinct from judged artistic value. — [Reber, R., Schwarz, N. & Winkielman, P. (2004). Processing fluency and aesthetic pleasure. *Personality and Social Psychology Review* 8(4), 364–382, doi:10.1207/s15327957pspr0804_3](https://pages.ucsd.edu/~pwinkielman/reber-schwarz-winkielman-beauty-PSPR-2004.pdf)
- Extension: pleasure–interest model (Graf & Landwehr 2015) and a commentary on "two routes to aesthetic liking" (pleasure vs interest). — [Consoli 2017 commentary, *Frontiers in Psychology*](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5519602/)
- **Schmidhuber:** intrinsic reward (fun, interestingness, beauty-as-it-is-being-discovered) = **learning progress** of an adaptive predictor/compressor of the observation history, maximised by a reinforcement learner. The aim is to explain attention, science, art, music and humour. — [Schmidhuber, J. (2010). Formal Theory of Creativity, Fun, and Intrinsic Motivation (1990–2010). *IEEE Trans. Autonomous Mental Development* 2(3), 230–247](https://www.ece.uvic.ca/~bctill/papers/ememcog/Schmidhuber_2010.pdf); [Driven by compression progress, arXiv:0812.4360](https://arxiv.org/abs/0812.4360)
- **Wundt curve / curious agents:** Saunders & Gero's design agents compute novelty from their own experience (a habituating, clustering network: novelty = classification error on a new input) and map it to interest with an inverted-U Wundt curve built as the **difference of two sigmoids** (reward for novelty minus punishment for excessive novelty). — [Saunders, R. & Gero, J. S. (2001). Designing for interest and novelty. CAAD Futures 2001, doi:10.1007/978-94-010-0868-6_54](https://rd.springer.com/chapter/10.1007/978-94-010-0868-6_54); description in [Maher, Merrick & Saunders](https://axon.cs.byu.edu/CreativeAI/Accepted/Maher.pdf); [Saunders & Gero, Achieving creative behavior using curious learning agents](https://www.academia.edu/69082345/Achieving_Creative_Behavior_Using_Curious_Learning_Agents)
- **Statistical image properties (Redies group):** Western graphic art and natural scenes have a log-log Fourier spectral slope of about −2 (scale invariance). Museum paintings are self-similar (PHOG). Artworks and advertisements share similar complexity (fractal dimension) and self-similarity. — [Redies group, Frontiers in Psychology 2013](https://www.frontiersin.org/articles/10.3389/fpsyg.2013.00808/full); [Brachmann & Redies 2017 review of computational aesthetics](https://pmc.ncbi.nlm.nih.gov/articles/PMC5694465); [Redies et al., artists' portraits vs face photographs](https://uniklinikum-jena.de/anatomie1_media/Inhalte/Faces-font-5.pdf)
- A 2024 toolbox standardises computation of Fourier spectral features, fractality, self-similarity and entropy measures for aesthetics research. — [arXiv:2408.10616](https://export.arxiv.org/pdf/2408.10616)
- Caveat: no single low-level statistic (e.g. fractal dimension or Fourier slope) has been shown to predict aesthetic ratings universally. — [search summary of Redies-group literature; see Brachmann & Redies 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5694465)
- Social influence on cultural preferences produces inequality and unpredictability (MusicLab, section 4). — [Salganik, Dodds & Watts 2006](https://www.cs.toronto.edu/~bor/303s19/docs/salganik_dodds_watts.pdf)

### Inferences
- **Cheap features from a downscaled tavola (e.g. 64×64 RGB), all under 1 ms in JS:**
  - Mirror symmetry (L/R, U/D): mean |p − mirror(p)|.
  - Edge density / complexity: Sobel magnitude mean, or the compressed size of a quantised bitmap. Simple RLE or LZ in JS works as a compression proxy.
  - Fourier slope: a 64×64 FFT (or a cheaper box-count fractal dimension on an edge map), then the radially averaged power log-log slope. Target near −2.
  - Colour: hue entropy, number of dominant hues, and a harmony score (hue differences near 0/30/120/180°).
  - Figure–ground contrast and balance (centre of mass of "ink").
- **Per-agent taste, fully local:**
  - `fluency = −predictionError_self(image)`. Use the agent's own small model of "typical images", e.g. running means and variances of the feature vector, or a k-means prototype set with k≈8, updated on every image seen. Familiar styles become pleasant, which is mere exposure.
  - `novelty = distance to the nearest prototype`. `interest = Wundt(novelty) = sig(a·(n−n1)) − sig(b·(n−n2))`, using Saunders & Gero's difference-of-sigmoids. n1 and n2 are per-character traits: conservative inhabitants have a low n2, avant-garde ones a high n2.
  - Schmidhuber variant: `progress = error_before − error_after_one_update`. That costs one extra prototype update (a few hundred flops). An image is interesting while it is still teaching the agent something, and boredom follows once it no longer does.
  - `stat = wᵀ·features` with per-agent weights w. Initialise w from a weak shared prior (symmetry+, Fourier near −2, moderate complexity) plus personal noise. Update w by a delta rule toward signals: praise received for one's own tavole, liking expressed by trusted or prestigious others (social learning, section 4), and chemistry (a drawing seen while happy gets a small positive association, evaluative conditioning).
  - Total: `beauty_A(img) = λ1·fluency + λ2·interest + λ3·stat + λ4·social(img)`, with λ as personality traits.
- **Judging their own drawings:** the artist generates K variants (mutating stroke parameters), scores each with its own beauty_A, and keeps the best (hill climbing, like Schmidhuber's low-complexity art). The artist shows it. Others judge with *their* beauty function and express it through the conversation system ("Mi piace la tua tavola", with RSA choosing honesty vs politeness based on the relationship). The artist updates w from that feedback. Over time this produces schools or styles in neighbourhoods, followers of famous artists, fashions that rise and fade (boredom via habituation of prototypes), MusicLab-style unpredictable "hits", and disagreement about taste that can itself be a conversation topic ("la tavola di Gino è troppo confusa").
- Memory per agent: about 8 prototypes × 16 features + 16 weights, under 1 KB. Cost is dominated by feature extraction of each viewed image, so cache features per tavola (computed once, shared).

### Gaps
- No primary source fetched for Berlyne (1971, *Aesthetics and Psychobiology*) on arousal potential. Its use here is via Saunders & Gero's Wundt-curve implementation.
- Effect sizes linking each image statistic to human ratings were not extracted. The Redies findings describe artworks' statistics rather than strong per-image predictive power.
- Colour harmony models (e.g. Ou & Luo, Cohen-Or et al. 2006 "color harmonization") were not researched in this session.
- No source tested these mechanisms in multi-agent artificial societies at this scale beyond Saunders & Gero's curious design agents.

---

## Cross-cutting implementation summary (inference)

| Module | Per-agent memory | Per-event cost | Observable behaviour |
|---|---|---|---|
| Lexicon (naming/guessing game + cross-situational) | ~2–10 KB | O(candidates) ≈ 10–50 ops | regional words, synonyms, misunderstandings, children learning words, drift |
| RSA goal-driven utterance choice | none persistent | O(|U|·|M|) ≈ 10³ ops | informative/strategic talk, implicature, lies, tailoring to listener |
| Learned discourse markers/constructions | <1 KB | bandit update | personal verbal tics that vary by addressee |
| Nested belief store (ToM depth 1) | ≤25 KB | O(1) per observed event per co-present agent | false-belief reasoning, gossip, warnings, deception, surprise |
| BToM-lite inverse planning | goal posterior per tracked other | a few brain evaluations per salient other | predicting actions, inferring motives |
| Social learning strategies | traits + mention counts | O(1) | conformists/innovators, fads, prestige |
| Aesthetic taste | <1 KB | feature extraction once per tavola | personal taste, schools, boredom, unpredictable hits, self-critique |

Total memory is about 40 KB per agent, or about 8 MB for 200 agents. CPU is dominated by ToM simulation, so throttle it to salient others. Everything is pure TS with no network and no LLM. Italian output is preserved because learning operates on lexical choice, construction choice and content selection, while the existing grammar still guarantees morphology.
