# Integrated cognitive architectures: which components can realistically make the inhabitants' brains more brain-like

Constraints used for every assessment: pure TypeScript in the browser, no network and no LLM at runtime, about 200 agents, about 16 s of wall-clock time per simulated day for all agents (about 80 ms per agent per day, or about 3 ms per agent per simulated hour, of which the brain should take at most about 1 ms), and about 50 KB of saved state per agent. The baseline is the existing Creatures-style brain: drives, chemistry, 1–3-feature concepts, three-factor learning, nightly dreaming with credit assignment, a genome, social propositional beliefs, an Italian grammar, the free hand and per-object need-drop imagination.

Note on evidence: findings marked with a link were checked this session. Items in "Inferences" that describe mechanisms come from the primary literature as I know it but were **not** re-fetched this session (several sites, including act-r.psy.cmu.edu, alexpetrov.com and the AAAI OJS site, returned 503 or bot-blocks). The report writer should treat them as standard background, not as verified quotations.

## Q1. Core mechanisms of each architecture (memory, decision cycle, learning, motivation and emotion)

### Takeaway
Every mainstream symbolic or hybrid architecture (ACT-R, Soar, Sigma, CLARION, LIDA) shares one skeleton. A small working memory or workspace is read by a procedural matcher once per roughly 50 ms cycle (LIDA: 200–500 ms). Long-term declarative or episodic memory items carry numeric metadata (activation, utility, truth value), and that metadata is learned online. Motivation and emotion are first-class only in Psi/MicroPsi, CLARION's motivational subsystem and, partly, LIDA. The neural architectures (Leabra, Spaun) are biologically closer but far too expensive per agent.

### Cited Findings
- **Standard/Common Model (Laird, Lebiere & Rosenbloom 2017).** Assumptions: processing exists "to support bounded rationality, not optimality". Behaviour is "driven by sequential action selection via a cognitive cycle that runs at ~50 ms per cycle", and complex behaviour arises from sequences of cycles "without a separate architectural module for global optimization (or planning)". Declarative and procedural LTM hold "symbol structures and associated quantitative metadata" (ACT-R: chunks with activations and rules with utilities; Soar: triples with activations and rules with utilities). A short-term working memory gives "global communication" across modules. Procedural memory gives "global control … by altering contents of working memory". All LTM content and metadata are learnable "online and incrementally, as a side effect of performance". Procedural learning involves "at least reinforcement learning and procedural composition" (ACT-R rule composition, Soar chunking). Perception has "an attentional bottleneck" and can receive "top-down information … from working memory". — [Laird, Lebiere & Rosenbloom 2017, AI Magazine 38(4):13–26, Table 1, doi:10.1609/aimag.v38i4.2744](https://ojs.aaai.org/index.php/aimagazine/article/view/2744) (full text read via [typeset.io copy](https://typeset.io/pdf/a-standard-model-of-the-mind-toward-a-common-computational-f5mhxm3hk5.pdf))
- The same paper says the model "is silent … concerning metacognition, emotion, mental imagery, direct communication and learning across modules, the distinction between semantic and episodic memory, and mechanisms necessary for social cognition". It names CHREST, Clarion, Companions, EPIC, ICARUS, Leabra, LIDA, MicroPsi, MIDCA and Spaun as architectures to fold in next. — [Laird et al. 2017](https://typeset.io/pdf/a-standard-model-of-the-mind-toward-a-common-computational-f5mhxm3hk5.pdf)
- Working-memory capacity differs sharply: "ACT-R has a well-known limit of one chunk" per buffer, while "Soar … has an unbounded working memory". In recent Soar, working-memory elements have ACT-R-like activation dynamics. — [Bello & Bringsjord 2017, "Two Problems Afflicting the Search for a Standard Model of the Mind", AAAI FS-17-05](https://cdn.aaai.org/ocs/15961/15961-69899-1-PB.pdf)
- **ACT-R base-level activation:** B_i = ln(Σ_j t_j^(−d)), where t_j is the time since the j-th use and d is about 0.5. Petrov (2006) notes that the exact equation "consumes a lot of memory and CPU cycles". He proposes a hybrid approximation that keeps the k most recent timestamps exact and handles the rest in closed form, used in the ANCHOR model. ACT-R 5/6 support it through the optimized-learning parameter. — [Petrov 2006, ICCM, "Computationally efficient approximation of the base-level learning equation in ACT-R"](https://alexpetrov.com/pub/iccm06); [ACT-R users list, Feb 2006](https://mailman.srv.cs.cmu.edu/pipermail/act-r-users/2006-February/001098.html)
- Fisher, Houpt & Gunzelmann (2018) compared the standard and hybrid approximations. Both are "equally more computationally efficient" than the exact equation, and the hybrid largely preserves monotonicity. — [Computational Brain & Behavior, doi:10.1007/s42113-018-0015-3](https://rd.springer.com/content/pdf/10.1007%2Fs42113-018-0015-3.pdf)
- **LIDA (Franklin):** an implementation of Baars' Global Workspace Theory. The cognitive cycle has three phases: understanding, consciousness, and action selection with learning. A cycle takes about 200–500 ms in humans. Attention codelets ("special purpose, relatively independent, mini-agent[s]") form coalitions that compete for the global workspace. The winner is broadcast to all modules, and the broadcast drives learning. — [LIDA, Wikipedia](https://en.wikipedia.org/wiki/LIDA_(cognitive_architecture)); [Franklin et al., CCRG Memphis, LIDA paper (AAAI Fall Symposium)](https://ccrg.cs.memphis.edu/assets/papers/LIDA%20paper%20Fall%20AI%20Symposium%20Final.pdf)
- **CLARION (Ron Sun):** every subsystem has two levels. The top level is explicit and localist (chunks and rules); the bottom level is implicit and distributed (microfeature networks). It has four subsystems: action-centered, non-action-centered (semantic and episodic), motivational (implicit drives at the bottom, explicit goals at the top) and meta-cognitive. Bottom-up learning extracts explicit rules from implicit associations, and top-down learning has rules guide implicit learning. One study models anxiety-driven performance degradation as an imbalance between the implicit and explicit levels. — [CLARION, Wikipedia](https://en.wikipedia.org/wiki/CLARION_(cognitive_architecture)); primary: Sun 2016, *Anatomy of the Mind*, OUP (cited in Laird et al. 2017)
- **NARS (Pei Wang):** each statement carries evidence w+ (positive) and w (total). Frequency f = w+/w, and confidence c = w/(w+k), usually with k = 1. Revision pools evidence: w+ = w+₁ + w+₂ and w = w₁ + w₂. Example: bird→swimmer ⟨1.00, 0.62⟩ revised with ⟨0.00, 0.45⟩ gives ⟨0.67, 0.71⟩. Confidence measures how stable the frequency is against future evidence. — [Wang, AGI-16 NARS tutorial](https://cis.temple.edu/~pwang/Talks/AGI16-NARS-Tutorial.pdf); [Wang, NARS 2015 lecture "Evidence"](https://cis.temple.edu/~pwang/AGI-NARS/2015-KFU/02-Evidence.html); [PLN and NARS comparison, arXiv:2412.19524](https://arxiv.org/html/2412.19524v1)
- **Spaun (Eliasmith et al. 2012):** 2.5 million spiking neurons, using only visual input and drawing its outputs with a modelled arm. It was not real-time; a teaching slide puts the cost at about 2.5 h of compute per 1 s simulated (a secondary source, unverified against the supplement). — [Eliasmith et al. 2012, Science 338:1202](https://compneuro.uwaterloo.ca/files/publications/eliasmith.2012.pdf); [Nature news 2012](https://www.nature.com/doifinder/10.1038/nature.2012.11914); [U. Miami slides](https://www.cs.miami.edu/home/odelia/teaching/compneuro2019/syllabus/EliasmithDiscussion.pdf)
- **Survey scale:** Kotseruba & Tsotsos survey 84 architectures (49 still active), compile more than 900 practical projects, and estimate that about 300 architectures exist in total. They exclude large-scale brain modelling. — [Kotseruba & Tsotsos 2020, "40 years of cognitive architectures", Artif. Intell. Rev. 53:17–94](https://link.springer.com/article/10.1007/s10462-018-9646-y); [arXiv:1610.08602](https://arxiv.org/abs/1610.08602v2)

### Inferences
(Mechanism summaries from the primary literature, not re-fetched this session.)
- **ACT-R** (Anderson 2007, *How Can the Human Mind Occur in the Physical Universe?*, OUP):
  - Each module has a one-chunk buffer, and production rules match the buffers.
  - Conflict resolution picks the rule with the highest utility plus noise. Utility is learned by a delta rule: U ← U + α(R − U), where R is the reward discounted by the time since the rule fired.
  - Retrieval activation is A = B + Σ W·S_ji (spreading activation from buffer contents) + partial-match penalty + logistic noise. A chunk is retrieved only if A > τ, and retrieval latency is F·e^(−A).
  - Production compilation merges consecutive rules into one.
- **Soar** (Laird 2012, *The Soar Cognitive Architecture*, MIT Press):
  - Working memory is a graph. Rules propose and evaluate operators through preferences, and the decision procedure picks one operator per cycle.
  - When knowledge is insufficient, an impasse creates a substate for subgoaling or lookahead. Chunking compiles the substate result into a new rule.
  - Further learning comes from RL on numeric preferences (Soar-RL), semantic memory, and episodic memory: automatic snapshots of working memory, retrieved by cue with recency as tie-breaker.
  - Appraisal-based emotion (Marinier, Laird & Lewis 2009) uses appraisals such as novelty, goal relevance, conduciveness and control.
- **Sigma** (Rosenbloom, Demski & Ustun 2016, *Journal of Artificial General Intelligence* 7(1)): a "graphical architecture" in which everything (rules, memories, perception) compiles to factor graphs solved by message passing. Learning is gradient descent on factor functions. Elegant, but the factor-graph overhead is heavy for 200 agents.
- **OpenCog / Hyperon** (Goertzel):
  - Knowledge lives in an AtomSpace hypergraph, with PLN probabilistic truth values (strength, confidence).
  - ECAN economic attention allocates STI/LTI "currency": atoms pay rent, receive wages when useful, and spread importance.
  - OpenPsi is a simplified Psi motivational layer, and MOSES is evolutionary program learning.
  - Hyperon/MeTTa is a rewrite under way. The ECAN "attention as currency" idea is the transferable part.
- **Leabra / emergent** (O'Reilly et al., *Computational Cognitive Neuroscience*, online textbook):
  - Rate-coded point neurons with k-winners-take-all inhibition, and a mix of error-driven learning (contrastive Hebbian/GeneRec, XCAL) and Hebbian learning.
  - PBWM: prefrontal–basal-ganglia gating of working memory, trained by the PVLV dopamine model.
  - Biologically strong, but a useful network has thousands of units, so it is expensive.
- **Psi / MicroPsi** (Dörner; Bach): see Q3.

### Gaps
- I could not open the ACT-R tutorial (503) to quote the exact default parameter values (d = 0.5, s ≈ 0.25–0.5, τ) or Petrov's closed-form term. The author's PDF is at the alexpetrov.com URL above.
- I did not re-verify the Sigma, OpenCog/ECAN, Leabra or Soar episodic-memory details in primary sources this session.

## Q2. Which mechanisms are cheap enough per agent under these constraints

### Takeaway
The cheap, high-value modules are symbolic or metadata mechanisms that use O(N) or O(k) arithmetic over a few hundred items per agent:
- ACT-R-style base-level activation with the Petrov/hybrid approximation
- An episodic store scored by recency, importance and similarity (the Generative Agents retrieval formula, with an engineered importance in place of an LLM)
- A global-workspace competition with a broadcast of one winner per tick
- NARS (w+, w) truth values for beliefs
- Psi modulators
- ECAN-like importance budgets

Soar-style impasse plus chunking is feasible only as bounded one-to-three-step lookahead over the existing per-object model. Leabra, Spaun/Nengo and Sigma's factor graphs are out of budget per agent.

### Cited Findings
- The Standard Model itself does not require a planner. Complex behaviour comes from sequences of local cycles "without a separate architectural module for global optimization (or planning)". So a minimal brain-like agent can do without heavy search. — [Laird et al. 2017](https://typeset.io/pdf/a-standard-model-of-the-mind-toward-a-common-computational-f5mhxm3hk5.pdf)
- The exact base-level equation is expensive in memory and CPU because it stores every timestamp. Approximations that keep a few recent timestamps plus a count and the creation time are "equally more computationally efficient". — [Petrov 2006](https://alexpetrov.com/pub/iccm06); [Fisher et al. 2018](https://rd.springer.com/content/pdf/10.1007%2Fs42113-018-0015-3.pdf)
- NARS revision is pure addition over two evidence counters, and truth values are recomputed from those counters. — [Wang AGI-16 tutorial](https://cis.temple.edu/~pwang/Talks/AGI16-NARS-Tutorial.pdf)
- Generative Agents retrieval sums recency, importance and relevance:
  - Recency is "an exponential decay function over the number of sandbox game hours since the memory was last retrieved. Our decay factor is 0.995".
  - Reflections are triggered "when the sum of the importance scores for the latest events … exceeds a threshold (150 in our implementation)", which happened "roughly two or three times a day".
  - Importance and relevance come from the LLM: an importance integer, and embedding similarity. Both can be replaced by hand-crafted proxies.
  — [Park et al. 2023, "Generative Agents: Interactive Simulacra of Human Behavior", UIST '23, arXiv:2304.03442](https://arxiv.org/abs/2304.03442)
- The Generative Agents run itself was costly: 25 agents over two game days cost "thousands of dollars in token credits" and took "multiple days to complete". The LLM version is therefore infeasible here, and only the memory scheduling scheme transfers. — [Park et al. 2023](https://arxiv.org/abs/2304.03442)
- Spaun's roughly 2.5 h per simulated second (secondary source) rules out neural whole-brain models per agent by many orders of magnitude. — [U. Miami slides](https://www.cs.miami.edu/home/odelia/teaching/compneuro2019/syllabus/EliasmithDiscussion.pdf)

### Inferences
(Back-of-envelope cost estimates, mine.)
- **Budget:** about 1 ms per agent per simulated hour in JS is roughly 10⁵–10⁶ simple float operations. With decisions every few simulated minutes (10–20 per hour), each decision can afford about 10⁴ operations.
- **Episodic memory (ACT-R activation and Generative Agents scoring).** Store episodes as fixed-size records: time, place, object or person ids, action, need deltas, valence, importance, use count, last-use time, and a few recent use times. That is about 64 bytes each, so 500 episodes ≈ 32 KB.
  - Retrieval: score = ln-approx base-level + Σ cue-overlap spreading + importance, then softmax with noise. That is O(500·cues) ≈ 5k ops.
  - Importance can be |Δneeds| + novelty + social salience. This fills the gap "episodic memory used in decisions": retrieved episodes bias action utilities and feed imagination with specific rather than averaged outcomes.
  - Nightly dreaming can consolidate episodes, analogous to the Generative Agents reflection trigger at Σimportance > θ. Frequent co-occurring episode features become new concepts or beliefs, and low-activation episodes are forgotten, which keeps the 50 KB cap.
- **Global workspace and attention.** Each tick, candidate contents compete on salience × relevance to the dominant urge × novelty, with a capacity of 1–4 slots: percepts, retrieved episodes, beliefs, utterances heard.
  - The winner is broadcast to the concept layer, the speech generator and episodic encoding, so only attended items are learned or encoded. That is LIDA's learning-through-consciousness, in O(candidates).
  - This gives working memory and attention almost free, and yields plausible inattentional effects: agents miss things while busy.
- **NARS truth values.** Replacing or augmenting source-trust belief weights with (w+, w) per belief costs 8 bytes and an addition per revision. It makes "certainty" a principled quantity that drives the Psi certainty need, plus speech hedges ("forse", "sicuramente").
  - Trust in a source can itself be a NARS belief: "X is reliable" ⟨f, c⟩.
- **Soar impasse plus chunking, lite version.** An impasse occurs when the top-two action utilities are within ε, or when no concept matches. On an impasse, run a 1–3-step lookahead using the per-object need-drop model and (optionally) learned transition counts of the form "in place P after action A → place Q, object O available".
  - Cache the result as a new concept (conjunction → action weight): that is chunking.
  - Cost is roughly branching^depth ≈ 10³ evaluations, only on impasse, so it fits. It addresses "multi-step planning" in a brain-like way: deliberation only when habit fails, with habits compiled from deliberation.
- **ACT-R utility learning (U += α(R − U))** is essentially already present in the three-factor rule. Little to add except time-discounting R and adding noise in selection.
- **ECAN-like attention budget.** A fixed per-agent "importance currency" spread among concepts and episodes, with rent paid each hour, is a cheap forgetting and pruning policy that bounds memory size deterministically.
- **Infeasible per agent:**
  - Leabra/emergent networks (thousands of units with settling iterations per decision)
  - Spaun/Nengo (neural spiking)
  - Sigma factor-graph solving
  - OpenCog PLN forward chaining over large AtomSpaces
  - MOSES evolutionary program search

  A tiny Leabra-style PBWM gate (a few units deciding whether to update a WM slot, trained by a dopamine-like RPE) could be borrowed as an idea but adds little over the workspace above.

### Gaps
- I found no published benchmark of ACT-R or Soar in JavaScript per agent. The costs above are my estimates.
- I found no primary source quantifying LIDA cycle compute cost.

## Q3. Psi theory / MicroPsi: what it adds to a Creatures-style brain, and whether it can be implemented

### Takeaway
Psi is the most directly compatible architecture, since it is also needs → urges → motive selection, and it adds four things Creatures lacks:
- **Cognitive needs:** certainty (uncertainty reduction) and competence (efficacy), plus social affiliation or legitimacy as a homeostatic need.
- **Expectancy × value motive selection with a selection threshold:** hysteresis against dithering, while still allowing opportunistic satisfaction of other urges.
- **Global modulators:** arousal, resolution level, selection threshold, and securing (sampling) rate. These are derived from urges and in turn parametrize cognition.
- **Emotions as emergent modulator configurations:** not separate emotion variables.

All of these are a few dozen floating-point operations per tick and fully implementable.

### Cited Findings
- Psi distinguishes three classes of drives. Physiological drives cover food, water and physical integrity. The social drive is affiliation, which needs regular "legitimacy signals" from others or from fulfilling social norms, with individual set-points shaped by early experience. The cognitive drives are uncertainty reduction and competence (both task-specific and general). — [Psi-theory, Wikipedia](https://en.wikipedia.org/wiki/Psi-theory)
- Uncertainty reduction is maintained through exploration and frustrated by mismatches with expectations or failures to form anticipations. Competence is frustrated by actual and anticipated failures to reach goals. — [Psi-theory, Wikipedia](https://en.wikipedia.org/wiki/Psi-theory)
- An urge signal is proportional to the deviation of a demand from its target value. — [Psi-theory, Wikipedia](https://en.wikipedia.org/wiki/Psi-theory)
- Motive selection: a motive is a drive paired with a goal situation. The dominant motive depends on the anticipated probability of satisfying it and on urge strength. A selection threshold stabilises the dominant motive against competitors, but opportunistic satisfaction of other urges remains possible. The threshold depends on urgency and on individual variance. — [Psi-theory, Wikipedia](https://en.wikipedia.org/wiki/Psi-theory)
- The modulators work as follows:
  - **Arousal:** action readiness.
  - **Selection threshold:** stability of the chosen goal.
  - **Sampling or securing rate:** frequency of orientation behaviour (checking the environment).
  - **Resolution level:** width and depth of activation spreading in perception, memory retrieval and planning.

  Emotion is an emergent configuration of these modulators plus the pleasure/distress dimension. — [Psi-theory, Wikipedia](https://en.wikipedia.org/wiki/Psi-theory); [Bach, MicroPsi slides, MIT Media Lab 2016](https://courses.media.mit.edu/2016spring/mass63/wp-content/uploads/sites/40/2015/09/MicroPsi-FutureAI-Spring-2016.pdf)
- Representation in Psi uses hierarchical spreading-activation networks with a small set of link types for sequence or causality and part–whole hierarchy. The agent maintains a situation image, an expectation horizon and a hypothetical world model, and episodic memory ("protocol") is built from the situation image. Plans are condition–operator–outcome triplets. — [Psi-theory, Wikipedia](https://en.wikipedia.org/wiki/Psi-theory), citing [Bach 2009, *Principles of Synthetic Intelligence*, OUP](https://global.oup.com/academic/product/principles-of-synthetic-intelligence-psi-an-architecture-of-motivated-cognition-9780195370676)
- On evidence: most Psi predictions are qualitative, and many parameters (e.g. decay rates) are engineering choices. The emotion model has the most support, through simulations fitted to human behavioural data in a complex task and compared across personality types (Detje 2000; Dörner 2003). Evolutionary simulations ("The Mice' War and Peace", Dörner & Gerdes 2005) reproduced individual variation. — [Psi-theory, Wikipedia](https://en.wikipedia.org/wiki/Psi-theory); primary review: Dörner & Güss 2013, "PSI: A computational architecture of cognition, motivation, and emotion", *Review of General Psychology* 17:297–317
- Implementations: MicroPsi (Java, 2003–2009) for simulated agents and robots; MicroPsi 2 (Python, 2012); OpenPsi in OpenCog (used with Hanson Robotics). — [Psi-theory, Wikipedia](https://en.wikipedia.org/wiki/Psi-theory)
- The Standard Model is explicitly silent on emotion and names MicroPsi as an architecture to fold in. — [Laird et al. 2017](https://typeset.io/pdf/a-standard-model-of-the-mind-toward-a-common-computational-f5mhxm3hk5.pdf)

### Inferences
(Concrete mapping to the existing brain.)
- **Certainty need.** Its tank fills when imagination predictions match outcomes (low |prediction error| on need drops) and empties on surprise. The existing per-object need-drop model already yields a prediction error each time an object is used, so the signal is free.
  - A high certainty urge produces exploration: approach the unknown, ask others, raising the value of the information carried by social propositions. If uncertainty is too high, it produces retreat to familiar places, which is Dörner's "anxiety".
- **Competence need.** It fills on successful goal attainment (the need actually dropped as imagined), on successful free-hand drawings and on being understood in speech. It empties on failure. Low competence lowers the expectancy term in motive selection and raises the selection threshold, which reads as cautious or "depressed" behaviour.
- **Affiliation/legitimacy need.** Signals come from greetings, agreement with one's propositions, and gifts. It fits the existing social-belief system.
- **Modulators as a function of urges.** Indicative formulas, not Dörner's exact ones:
  - arousal = Σ weighted urges
  - resolution = 1 − arousal (high arousal gives coarse, fast processing, which here means fewer episodes retrieved, shallower lookahead and shorter sentences)
  - selection threshold ∝ arousal × urgency of the dominant motive
  - securing rate ∝ (1 − certainty)

  These can map onto existing chemistry: modulators become substances with emitters and receptors, so the genome sets individual set-points and gains. That gives inheritable temperament and partly covers "inheritance of the way of learning".
- **Emotion labels for speech and animation** are read off modulator vectors plus pleasure/distress. For example, anger ≈ high arousal, low resolution, high selection threshold, blocked goal with high competence; fear ≈ high arousal, low certainty, low competence. This gives the Italian grammar emotional predicates without new state.
- **Aesthetic evaluation (a listed gap).** In Bach's MicroPsi, aesthetics relates to the uncertainty and competence drives (pleasure from discovering better representations or structure). A cheap proxy for drawings: reward the free hand when a drawing is compressible yet novel relative to the agent's memory, for example symmetry, repetition and low description length relative to the strokes seen. This is consistent with the Psi "uncertainty-reduction pleasure" idea (my inference; not verified in Bach's text this session).
- **Cost:** about 4 modulators and 3 extra needs ≈ 30 floats, which is negligible. The main risk is tuning: Psi parameters are acknowledged to be engineering choices.

### Gaps
- I could not retrieve Bach 2009 or the Dörner 2002 equations for modulator dynamics (the MIT slides PDF was over 10 MB). The exact functional forms should be taken from Bach 2009, ch. 4–5, or from Dörner & Güss 2013.
- The Wikipedia article does not list aesthetics or "certainty" as separate needs. The MicroPsi draft's table of contents reportedly lists certainty and competence as motive categories, but I did not confirm this in a primary source.

## Q4. What a minimal complete cognitive agent needs, according to common-model reviews

### Takeaway
According to the Standard Model, a minimal complete agent needs:
- perception modules with an attentional bottleneck and top-down influence
- a global short-term working memory
- procedural memory that selects one deliberate act per cycle, learned by RL and composition
- declarative memory (facts plus metadata, learned online)
- motor modules

Episodic memory, metacognition, emotion and social cognition are acknowledged gaps, so they are open questions rather than consensus. The inhabitants already cover procedural memory with RL, perception and motor (including motor learning in the free hand), and partly declarative memory (beliefs). They lack an explicit capacity-limited working memory with an attentional bottleneck, metadata-driven declarative retrieval, and composition (chunking).

### Cited Findings
- The Table 1 assumptions are A1–A5, B1–B4, C1–C5 and D1–D2, quoted in Q1. They require an "attentional bottleneck" (D1c), "top-down information … from working memory" (D1d), "perceptual learning" (D1b), "motor learning" (D2b), learnable metadata (C1) and online, incremental learning (C2). — [Laird et al. 2017](https://typeset.io/pdf/a-standard-model-of-the-mind-toward-a-common-computational-f5mhxm3hk5.pdf)
- The model is silent on metacognition, emotion, mental imagery, the semantic/episodic distinction and social cognition. — [Laird et al. 2017](https://typeset.io/pdf/a-standard-model-of-the-mind-toward-a-common-computational-f5mhxm3hk5.pdf)
- Kotseruba & Tsotsos organise core abilities as perception, attention, action selection, memory, learning and reasoning (plus metacognition), as the axes for comparing 84 architectures. — [Kotseruba & Tsotsos 2020](https://link.springer.com/article/10.1007/s10462-018-9646-y)
- CLARION includes an explicit meta-cognitive subsystem alongside motivational, action-centered and non-action-centered subsystems. — [CLARION, Wikipedia](https://en.wikipedia.org/wiki/CLARION_(cognitive_architecture))

### Inferences
Checklist for the inhabitants:

| Common-model component | Inhabitants now | Cheapest addition |
|---|---|---|
| Perception + attentional bottleneck | features perceived, no bottleneck | GW competition with 1–4 slots (Q2) |
| Working memory | implicit (current concepts) | explicit slots, with episodes or beliefs retrieved into them |
| Procedural + RL | concepts → actions, three-factor | time-discounted reward; selection noise |
| Procedural composition | none (dreams do credit) | Soar-lite chunking on impasse |
| Declarative + metadata | beliefs with source trust | NARS ⟨w+, w⟩ plus ACT-R base-level activation |
| Episodic | none in decisions | scored episode store (Q2) |
| Motor + learning | free hand (node perturbation) | already there |
| Metacognition (gap in SM) | none | track own prediction error and competence; CLARION-style: when confidence is low, switch from habit (implicit) to deliberation (lookahead) or ask others |
| Emotion (gap in SM) | chemistry | Psi modulators (Q3) |

- **Development.** CLARION's bottom-up rule extraction maps onto dreaming: concepts consistently rewarded become explicit beliefs that can be spoken ("il pane toglie la fame"). That gives a developmental path from implicit skill to verbalizable knowledge, and grounded language where words are tied to the features of learned concepts.
- **Inheriting the way of learning.** The genome can encode meta-parameters: learning rates, decay d, workspace capacity, modulator gains, need set-points and exploration temperature. Evolution then tunes learning itself (Baldwin-style). This matches Dörner & Gerdes' evolutionary reproduction of individual variation (Q3).

### Gaps
- No common-model paper specifies a minimal metacognition mechanism; the 2017 paper explicitly leaves it out.

## Q5. Large-scale agent simulations with real cognitive architectures, and what made them convincing

### Takeaway
Believability in populated simulations has come mostly from memory plus reflection plus planning (Generative Agents' ablation is the only rigorous measurement), and from legible motivation: needs and utility in The Sims, learned desires in Black & White, rich personality and history in Dwarf Fortress. It has not come from cognitive-architecture fidelity. Architectures like Soar and ACT-R have been used for virtual humans and military simulations, but for few agents.

### Cited Findings
- **Generative Agents (25 agents, Sims-like town).** In a human ranking evaluation (TrueSkill), the full architecture scored μ = 29.89, against:
  - no reflection: 26.88
  - no reflection or planning: 25.64
  - human crowdworkers role-playing: 22.95
  - no memory, planning or reflection: 21.21

  The full architecture versus the no-memory baseline gives Cohen's d = 8.16. Every component, memory included, contributed to believability. — [Park et al. 2023](https://arxiv.org/abs/2304.03442)
- **Black & White.** The creature learned from player feedback; a lecture calls it the "most prominent example where decision trees were learnt". A Slashdot commenter (unverified) describes decision trees selecting perceptrons for desires. Commenters also criticised the credit assignment, saying players couldn't tell what was being rewarded — relevant to the inhabitants' dreaming credit assignment. — [Liverpool lecture 22](https://cgi.csc.liv.ac.uk/~tsakalid/game_materials/lecture22.pdf); [Slashdot 2001 thread](https://developers.slashdot.org/story/01/04/20/1321203/talking-bout-game-ais)
- **Soar and Sigma** have been used for virtual humans, and both ACT-R and Soar in robotics. — [Laird et al. 2017](https://typeset.io/pdf/a-standard-model-of-the-mind-toward-a-common-computational-f5mhxm3hk5.pdf)
- **Kotseruba & Tsotsos** list more than 900 practical projects across 84 architectures, including games and virtual agents. — [Kotseruba & Tsotsos 2020](https://link.springer.com/article/10.1007/s10462-018-9646-y)

### Inferences
(From the domain literature, not verified this session.)
- **Black & White.** Richard Evans described the creature as a BDI agent: desires come from perceptrons over drive inputs, opinions about objects are learned as decision trees, and player slaps and strokes act as reward. Source: Evans, "Varieties of Learning", *AI Game Programming Wisdom* (2002). The legible part was "the creature learned that X is good to eat" — a per-object opinion, like the inhabitants' new imagination.
- **The Sims.** Utility AI with "advertisements": objects broadcast how much they satisfy each motive, and agents score them with motive-dependent curves. It is convincing through legibility and personality weights, and very cheap. The inhabitants' imagination is already a learned version of this.
- **Dwarf Fortress.** Convincing through deep per-agent history, personality facets, values, relationships and memories that alter stress and needs. The architecture is shallow, the content is rich, and the memories are reported to the player. A brain-like episodic store would provide the same "story" surface.
- **What made them convincing:**
  - visible memory of specific events that changes later behaviour
  - stable individual differences
  - goal persistence with occasional opportunism (Psi selection threshold)
  - legible emotions
  - social diffusion of information

  All are achievable with the cheap modules in Q2 and Q3.

### Gaps
- I did not retrieve primary sources for The Sims (Will Wright / Ken Forbus talks), Dwarf Fortress (Tarn Adams interviews) or Evans' Black & White chapter in this session. The claims above are from background knowledge and should be verified before citation.
- No found study rigorously measures believability for non-LLM architectures at the scale of 200 agents.
