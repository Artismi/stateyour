# Learning, memory, prediction and intrinsic motivation for brain-like city inhabitants (implementation-oriented review)

Scope: mechanisms from computational neuroscience and RL that could upgrade the current Creatures-like brain (needs/drives, chemistry, 1–3-feature "concepts" with fast and slow Q-values, three-factor eligibility-trace learning, nightly whole-day replay with credit up to 6 h back, per-object "average need drop" model used for model-based re-evaluation arbitrated by reliability).

**Budget assumed throughout.** 16 s per simulated day / 200 agents / 24 h is about 3.3 ms of total wall-clock per agent-hour, and the brief asks for well under 1 ms of brain compute. Budget for the brain about 0.3–0.5 ms per agent-hour, which is roughly 10^5–10^6 simple typed-array operations in modern JS JITs (my estimate, not a sourced benchmark). Memory is 50 KB per agent. Float32Array costs 4 B/entry, so 50 KB holds about 12,800 floats; Uint8 quantisation holds about 51,000 entries. Cost figures below are my own arithmetic from the algorithms' definitions unless a source is given.

**Sourcing note.** I verified citations marked (v) by search or fetch during this session. Citations marked (k) are well-known canonical references given from bibliographic knowledge with DOIs. Their bibliographic details are standard, but I did not re-fetch them, so the writer may want to spot-check the DOIs.

---

## 1. Model-based vs model-free arbitration, Dyna, prioritized sweeping, tabular planning, MCTS-lite

### Takeaway
The cheapest high-value step is to turn the existing per-object "need-drop" model into a small tabular world model T(s'|s,a) plus R(s,a, needs) over an abstract state such as (place, time-block). Then plan over it with Dyna-style or prioritized-sweeping backups: a few dozen per agent-hour, plus a bigger sweep in the nightly replay. Arbitrate MB vs MF by uncertainty or reliability (Daw 2005; Lee 2014), with a cost-of-thinking term (Keramati 2011). This costs microseconds to a fraction of a millisecond and adds multi-step "go to A in order to then do B" behaviour, fast revaluation after outcome changes, and context-dependent habits vs deliberation.

### Cited Findings
- **Daw, Niv & Dayan (2005)** propose that the prefrontal (tree-search, model-based) and dorsolateral-striatal (cached, model-free) controllers compete. Each controller's influence is set by its relative uncertainty: the MB system is favoured early in training and the MF system once its cached values become reliable. This explains why habits form after extensive training and why outcome devaluation stops working. Nature Neuroscience 8:1704–1711. https://doi.org/10.1038/nn1560 (k)
- **Lee, Shimojo & O'Doherty (2014)** present a two-layer arbitrator. Layer 1 holds an MB learner driven by state prediction errors (SPE) and an MF learner driven by reward prediction errors (RPE). Layer 2 estimates each system's reliability from accumulated prediction errors and sets the MB/MF mixing weight. They localise reliability signals to inferior lateral PFC and frontopolar cortex, and report that arbitration works by modulating MF valuation. Neuron 81(3):687–699. https://doi.org/10.1016/j.neuron.2013.11.028; free text https://pmc.ncbi.nlm.nih.gov/articles/PMC3968946 (v)
- **Keramati, Dezfouli & Piray (2011)** add a speed/accuracy trade-off. The agent deliberates (MB) only when the value of information from planning exceeds the opportunity cost of time spent thinking. This predicts more habitual behaviour under time pressure and after overtraining. PLoS Comput Biol 7(5):e1002055. https://doi.org/10.1371/journal.pcbi.1002055 (k)
- **Keramati et al. (2016)** propose plan-until-habit: the agent plans k steps with the model and then plugs in cached MF values at the leaves. Humans adapt depth k to time pressure. PNAS 113(45):12868–12873. https://doi.org/10.1073/pnas.1609094113 (k)
- **Dyna (Sutton 1990)** interleaves real experience with simulated one-step backups drawn from a learned model. Each real step does: (1) a Q-update from real experience, (2) a model update, then (3) n simulated (s,a) → (r,s') updates from the model. Larger n speeds learning on small tabular mazes by large factors. Sutton, "Integrated architectures for learning, planning, and reacting based on approximating dynamic programming", ICML 1990, pp. 216–224. https://doi.org/10.1016/B978-1-55860-141-3.50030-4 (k). Textbook treatment, including Dyna-Q+ (exploration bonus κ·√τ for time τ since last visit, for non-stationary worlds) and prioritized sweeping: Sutton & Barto (2018), Reinforcement Learning: An Introduction, 2nd ed., ch. 8. http://incompleteideas.net/book/the-book-2nd.html (k)
- **Prioritized sweeping (Moore & Atkeson 1993)** keeps a priority queue of states ranked by |Bellman error|. After a surprising update, it pushes predecessors whose priority exceeds a threshold and backs up the highest-priority states first. This focuses limited planning budget where values just changed. Machine Learning 13:103–130. https://doi.org/10.1007/BF00993104 (k)
- **Mattar & Daw (2018)** define the normative priority of a backup as Expected Value of Backup (EVB) = Gain × Need. Gain is the policy improvement at the target state, and it is zero if the greedy action doesn't change. Need is the discounted expected future occupancy of the target state from the current state, i.e. a row of the successor representation (I−γT)⁻¹, or the stationary distribution when "offline/asleep". Simulation parameters: softmax β=5, α=1, γ=0.9, and 20 planning steps at the start and end of each episode. Nature Neuroscience 21:1609–1617. https://pmc.ncbi.nlm.nih.gov/articles/PMC6203620 ; https://www.princeton.edu/~ndaw/md18.pdf (v)
- **UCT/MCTS (Kocsis & Szepesvári 2006)** selects actions in the tree by UCB1, Q + c·√(ln N / n), giving anytime, budgeted planning. "Bandit based Monte-Carlo planning", ECML 2006, LNCS 4212:282–293. https://doi.org/10.1007/11871842_29 (k)
- **Huys et al. (2012)**: humans prune decision trees, cutting off branches that start with a large loss ("Pavlovian pruning"). In effect this is a cheap heuristic depth-limited search. PLoS Comput Biol 8(3):e1002410. https://doi.org/10.1371/journal.pcbi.1002410 (k)

### Inferences (implementation and cost at this scale)

**State abstraction for planning.** Do not plan over full concepts. Use s = (place p ∈ ~40, time-block b ∈ 6–8, e.g. night/early/morning/noon/afternoon/evening), giving S ≈ 240–320. Keep needs out of the state. Represent reward as a function of the current need vector at decision time, R(s,a | needs) = Σ_k w_k(needs) · Δneed_k(a, s). This is exactly the existing per-object need-drop model, now conditioned on time-block. Because needs are factored out, revaluation under changed needs is free.

**Transition model.** Actions are "go to object/place o", so the place component of T is near-deterministic (p' = o). The time component follows from travel and activity duration: store mean duration per (o) or (o,b) as a Float32 of 40×8 = 320 floats. The genuinely stochastic parts are outcomes: who is present, whether the place is open, the air there, and substances. Store these as Dirichlet or Beta counts per (o, b) for a few binary outcome features (open? friend present? crowded?). At 40×8×4 features × 2 counts in Uint16, that is about 5 KB.

**Dyna per agent-hour.** Do n = 10–30 simulated one-step backups, each a max over ~40 actions, so about 1–2k ops. This is negligible (microseconds).

**Prioritized sweeping.** Use a small binary heap over S ≈ 300 states. Predecessor lists are cheap because the place graph is all-to-all via "go to". Only push states whose time-block precedes the updated one, which cuts work.

**Nightly full value iteration.** One sweep is S × A × (successors ≈ 1–3) ≈ 300 × 41 × 2 ≈ 25k ops, so 10 sweeps cost about 250k ops. That fits once per night per agent (~0.25–1 ms), which is well within budget since night has spare time. The existing nightly replay could do a Mattar–Daw-style prioritized replay instead of, or after, replaying the whole day.

**MCTS-lite or depth-limited search at decision time.** Take the top-k = 5 candidate actions by current Q, depth 2–3, and leaf value = cached MF/SR value (Keramati 2016 plan-until-habit). That is 5³ = 125 leaf evaluations, about 5k ops. It is affordable on each decision, but gate it with the Keramati value-of-computation test, e.g. only when the top-2 Q-values are within the uncertainty margin.

**Arbitration.** Either the Lee-style reliability (running mean of |SPE| for the MB system vs |RPE| for MF) or Daw-style posterior variance (section 7). The project already has reliability arbitration, so extend it to choose between MF cached value, one-step MB re-evaluation, and k-step search.

**Behavioural signatures gained:**
- Chains: "go to the bank before the shop because the shop needs money", or "eat before the night shift".
- Immediate avoidance of a place after a single bad outcome propagates to plans that pass through it (latent propagation via replay).
- Habit formation with experience (MF wins), plus a switch back to deliberation when the world changes (SPE rises).
- Time-pressure habits: under high need urgency, use MF.
- Detours when a place is closed.

### Gaps
- No source gives JS-specific ops/ms figures for this exact workload. The ops-to-ms conversion above is an engineering estimate.
- How well 1–3-feature concepts map onto a planning state is a design question with no literature answer. Factored-MDP planning (Boutilier et al.) could be relevant, but I did not research it here.

---

## 2. Successor representation (SR): cost, benefits (fast revaluation, latent learning)

### Takeaway
The SR M(s,s') (expected discounted future occupancy) gives V = M·R. When reward changes (needs shift), values update instantly with no replanning. It learns by a TD rule that has the same shape as the existing MF learner. Over 40 places it costs 1,600 entries (6.4 KB as Float32, 1.6 KB as Uint8). It is ideal for "needs-weighted" values: one SR per time-block, and reward = current needs × per-place need drops. Its signature weakness is slow adaptation to transition changes (e.g. a road or shop closes), which humans also show. Pair it with Dyna or replay to fix that.

### Cited Findings
- **Dayan (1993)** introduces the SR. Value factorises as V(s) = Σ_s' M(s,s') R(s'), where M is learned by TD: M(s,·) ← M(s,·) + α[1_s + γ M(s',·) − M(s,·)]. "Improving generalization for temporal difference learning: the successor representation", Neural Computation 5(4):613–624. https://doi.org/10.1162/neco.1993.5.4.613 (k)
- **Momennejad, Russek, Cheong, Botvinick, Daw & Gershman (2017)** show that the SR predicts asymmetric revaluation: fast adjustment when rewards change, slow when transitions change. Two human experiments showed this differential sensitivity, and the best fit was a hybrid SR plus replay-based MB (SR-Dyna). Nature Human Behaviour 1:680–692. https://doi.org/10.1038/s41562-017-0180-8 ; https://pmc.ncbi.nlm.nih.gov/articles/PMC6941356 (v)
- **Russek, Momennejad, Botvinick, Gershman & Daw (2017)** argue that the SR with TD can produce a subset of model-based behaviours within a TD (dopamine-like) framework. They present progressively more powerful variants: SR-TD, then SR-MB, then SR-Dyna, where offline replay of stored transitions updates the SR and fixes the latent-learning and detour failures. Code: github.com/evanrussek/Predictive-Representations-PLOS-CB-2017. PLoS Comput Biol 13(9):e1005768. https://doi.org/10.1371/journal.pcbi.1005768 ; https://pmc.ncbi.nlm.nih.gov/articles/PMC5628940 (v)
- **Stachenfeld, Botvinick & Gershman (2017)** propose that hippocampal place fields encode the SR ("predictive map"). The SR's eigenvectors resemble grid cells and provide natural subgoal or bottleneck detection, which is useful for options (section 7). Nature Neuroscience 20:1643–1653. https://doi.org/10.1038/nn.4650 (k)
- In Mattar & Daw (2018), the SR also supplies the "Need" term for prioritizing replay. https://pmc.ncbi.nlm.nih.gov/articles/PMC6203620 (v)
- **Gershman (2018)** reviews the SR's empirical support and its role as a "middle ground" between MB and MF. "The successor representation: its computational logic and neural substrates", J Neurosci 38(33):7193–7200. https://doi.org/10.1523/JNEUROSCI.0151-18.2018 (k)

### Inferences (implementation and cost)

**Minimal algorithm.** Keep M_b as a 40×40 matrix over places for each time-block b, or a single 40×40 if memory is tight. When the agent moves from place i to place j, update row i: M[i,:] += α(e_i + γ M[j,:] − M[i,:]), which is 40 multiply-adds. Values are V(i) = M[i,:]·r(needs), where r(needs)[j] = Σ_k need_k × E[drop_k at j]. Computing them is 40×40 = 1,600 ops for all places, or 40 ops per candidate.

**Memory.** One 40×40 Float32 matrix is 6.4 KB. Eight time-blocks as Float32 is 51 KB, which is too much, so use 4 blocks quantised to Uint8 (6.4 KB) or a single time-agnostic SR. Rows sum to ≤ 1/(1−γ), so Uint8 with a per-row scale is fine.

**Successor features over concepts.** With d features (place one-hot + time-block + company), ψ(s) is d-dimensional and the matrix is d×d. Values are ψ·w, where w is learned by regressing reward on features. d = 64 gives 4,096 floats (16 KB). This generalises to unseen combinations.

**Signatures:**
1. Instant re-ranking of the whole city when needs change. With SR, hunger re-weights all paths, including multi-step ones like "go to market → home → cook", not only direct objects. The current one-step re-evaluation misses this.
2. Latent learning: an agent who walked past a bakery while not hungry will go there directly when hungry. The SR learned the occupancy, and reward appears later.
3. A human-like flaw: after a route or shop changes, the agent keeps going to the old place for a while (transition revaluation is slow) unless replay fixes it. This is believable behaviour ("creature of habit").
4. SR eigenvectors identify neighbourhood "hubs" and bottlenecks, which are candidate subgoals.

### Gaps
- No direct evidence on what γ or time-block discretisation suits a 24-hour daily cycle. This is design tuning.
- The SR is policy-dependent: it reflects how the agent usually behaves. When the agent's policy changes drastically (life-stage change), the SR lags. This is noted in Russek 2017 as a limitation addressed by SR-MB/SR-Dyna. The exact mitigation cost is my inference.

---

## 3. Hippocampal replay, complementary learning systems, prioritized replay, episodic control

### Takeaway
Use two memory systems. (a) A fast episodic store: a small ring buffer of a few hundred salient episodes (key = discrete features, value = return / need relief / social outcome) queried by nearest-neighbour to bias decisions in rare or novel situations. (b) The slow concept-Q system, consolidated nightly. Replace "replay the whole day" with prioritized replay (Mattar–Daw Gain × Need), mixing episodic and imagined (model) transitions. Episodic memory costs about 10–25 KB and a few thousand ops per query. It gives one-shot learning ("last time I went there I got robbed"), recollection-driven choices, and narratable personal memories.

### Cited Findings
- **McClelland, McNaughton & O'Reilly (1995)**, complementary learning systems (CLS): a hippocampus that learns fast with sparse, pattern-separated codes plus a neocortex that learns slowly with distributed codes avoids catastrophic interference. The hippocampus replays to the cortex, interleaving old and new. Psychological Review 102(3):419–457. https://doi.org/10.1037/0033-295X.102.3.419 (k)
- **Kumaran, Hassabis & McClelland (2016)** update CLS: replay can be prioritized and goal-dependent, and new information consistent with a schema can be integrated quickly into the neocortex. They link it to experience replay in deep RL. Trends in Cognitive Sciences 20(7):512–534. https://doi.org/10.1016/j.tics.2016.05.004 (k)
- **Mattar & Daw (2018)**: under EVB = Gain × Need, forward replay before a run (need-driven, planning) and reverse replay after reward (gain-driven, credit assignment) emerge from one rule. Reverse replay increases after larger-than-expected rewards. Overall replay declines with familiarity because gain shrinks. Replay starts near the agent's location. Prioritized replay learns faster than random replay or none. Acknowledged limitation: computing gain requires knowing the backup's effect in advance, so it is normative and not a mechanism. https://pmc.ncbi.nlm.nih.gov/articles/PMC6203620 (v)
- **Lengyel & Dayan (2007)**, "Hippocampal contributions to control: the third way": with little experience, episodic control (re-enacting the single best remembered action sequence) can outperform both MB and MF. Advances in Neural Information Processing Systems 20 (NIPS 2007). https://papers.nips.cc/paper/2007/hash/1f4477bad7af3616c1f933a02bfabe4e-Abstract.html (k)
- **Blundell et al. (2016)**, Model-Free Episodic Control (MFEC): a non-parametric table Q_EC(s,a) stores the highest return ever obtained from (s,a), updated as Q_EC ← max(Q_EC, R). Unseen states are estimated as the average of the k nearest neighbours (k ≈ 11) in a fixed-projection embedding. It was more data-efficient than deep RL early in training on Atari and Labyrinth. arXiv:1606.04460. https://arxiv.org/abs/1606.04460 (v)
- **Pritzel et al. (2017)**, Neural Episodic Control (NEC): a per-action differentiable neural dictionary maps key → value. The estimate is a kernel-weighted kNN average with kernel 1/(‖h−h_i‖² + δ), and values are updated with N-step Q targets instead of a max. Very fast early learning. ICML 2017. arXiv:1703.01988. https://arxiv.org/abs/1703.01988 (v, found in search results)
- **Gershman & Daw (2017)** review how episodic memory supports RL in humans and animals: episodic samples as a kernel or nearest-neighbour value estimator, and the use of single past episodes to evaluate options. Annual Review of Psychology 68:101–128. https://doi.org/10.1146/annurev-psych-122414-033625 (k)
- **Botvinick et al. (2019)**, "Reinforcement learning, fast and slow": slowness in deep RL comes from small incremental updates and weak inductive bias. Episodic memory (fast, non-parametric) and meta-learning (learned inductive biases) are the two remedies, and the two interact. Trends in Cognitive Sciences 23(5):408–422. https://doi.org/10.1016/j.tics.2019.02.006 (k)

### Inferences (implementation and cost)

**Episodic store.** Use a ring buffer of N = 256–512 episodes. Each record: feature key (place 6 bits, hour 5, company id/hash 16, air 3, dominant need 3, substance flags 8, so about 8 B packed), action (1 B), need-vector delta (8 needs × Int8 = 8 B), discounted return over the next ~6 h (Int16, 2 B), salience or surprise (Uint8), and day stamp (Uint16). That is about 22–24 B per record, so 512 records take about 12 KB.

**Write policy (salience gating).** Store only if |RPE| or |SPE| exceeds a threshold, or emotion or chemistry peaked. This is a cheap stand-in for hippocampal encoding of surprising events. Evict by lowest salience × recency.

**Read (episodic control).** For a candidate action a, compute the similarity-weighted mean of returns over stored episodes with the same a. Similarity is a weighted Hamming match over features, so a full scan is 512 × ~8 ops ≈ 4k ops per candidate. Restrict the scan to the top-10 candidates, about 40k ops per decision. If the agent decides every ~15 game-minutes (4 decisions/h), that is about 160k ops/h, roughly at the budget edge. Index by action (a per-action linked list) so each query scans only the episodes for that action, about 512/40 ≈ 13 per action, which is trivial.

**Arbitration.** Episodic estimates dominate when concept-Q has few visits or high variance (section 7), following Lengyel & Dayan's "third way" for low-data regimes.

**Prioritized nightly replay.** Instead of replaying all 24 h uniformly, compute for each stored transition a priority ≈ |TD error| × need, where need ≈ SR row of the agent's typical morning state or visit frequency. Do B = 50–200 backups from a heap, and allow imagined transitions from the model (Dyna) for unvisited but relevant (s,a). The cost is about 200 × 41 ≈ 8k ops per night.

**Consolidation (CLS).** Repeatedly replayed episodes update slow Q. Episodes older than X days that have been consolidated get dropped or compressed into "semantic" per-place statistics (the existing need-drop model).

**Signatures:**
- One-shot avoidance or approach after a single dramatic event.
- Agents behave differently because of distinct personal histories (two agents with the same stats diverge).
- "Remembering" can be surfaced in UI text, e.g. "Avoids the docks since the fight on day 12".
- Forward replay at morning to plan the day and reverse replay after a big reward. Rumination-like loops are possible if priorities are miscalibrated (Mattar & Daw's preprint notes rumination and craving as possible pathologies of replay prioritisation).

### Gaps
- No primary source gives an episodic-memory capacity calibrated for agents living for simulated years. 512 is a design choice.
- Neural Episodic Control's learned embeddings are not needed here (features are already discrete), but I found no study comparing hand-crafted Hamming kernels vs learned ones in tabular settings.

---

## 4. Active inference and predictive coding (discrete POMDP): feasibility, added value, critiques

### Takeaway
Discrete active inference is feasible at this scale only in a heavily factorised, shallow form: a few small hidden-state factors, one- or two-step policies over ~40 actions, and Dirichlet-count learning. Its useful contributions can each be reproduced cheaply in a standard RL architecture:
- preferences expressed as a prior over observations (the C vector, which maps naturally onto needs/drives);
- an epistemic term (expected information gain about hidden states, plus a "novelty" term for parameter learning) that yields directed information-seeking;
- belief-state handling of hidden variables such as "is the shop open" or "where is my friend".

Full deep-policy active inference is exponential in horizon and not affordable. Critiques: the free-energy principle (FEP) is unfalsifiable as a principle, and the expected free energy (EFE) objective's derivation is contested.

### Cited Findings
- **Parr, Pezzulo & Friston (2022)**, the canonical textbook formulation: discrete POMDP generative model with A (likelihood P(o|s)), B (transitions P(s'|s,u)), C (log prior preferences over outcomes), D (initial state prior). Policies π are scored by expected free energy G(π) = −(epistemic value: expected information gain) − (pragmatic value: expected log preference). Action is softmax(−γG). Active Inference: The Free Energy Principle in Mind, Brain, and Behavior, MIT Press. https://doi.org/10.7551/mitpress/12441.001.0001 (k; open access at MIT Press)
- **Heins et al. (2022)**, pymdp: a Python implementation of discrete active inference inspired by SPM's DEM routines. It supports multiple hidden-state and observation factors, fixed-point or marginal-message-passing state inference, policy inference by EFE, and Dirichlet learning of A and B. Journal of Open Source Software 7(73):4098. https://doi.org/10.21105/joss.04098 ; arXiv:2201.03904 https://arxiv.org/abs/2201.03904 (v)
- **Millidge, Tschantz & Buckley (2021)**, "Whence the Expected Free Energy?": minimising free energy into the future does not by itself yield EFE's epistemic term. They derive an alternative objective, the Free Energy of the Expected Future (FEEF), so the information-seeking term is effectively an added assumption rather than a consequence of the FEP. Neural Computation 33(2):447–482. https://doi.org/10.1162/neco_a_01354 ; arXiv:2004.08128 https://arxiv.org/abs/2004.08128 (v)
- **Gershman (2019)**: the FEP is mathematically coherent but not directly testable. Empirical content comes from added assumptions (Bayesian brain, specific generative models), and much of it overlaps with Bayesian inference, predictive coding and active learning. Neurons, Behavior, Data analysis, and Theory 2(3). https://doi.org/10.51628/001c.10839 ; arXiv:1901.07945 https://arxiv.org/abs/1901.07945 (v)
- **Further critique**: "Blankets, Heat, and Why Free Energy Has Not Illuminated the Workings of the Brain", arXiv:2201.01668. https://arxiv.org/abs/2201.01668 (v, found in search; I did not read the full text)
- **Rao & Ballard (1999)**, predictive coding: hierarchical cortex passes residual prediction errors upward and predictions downward, explaining extra-classical receptive field effects. Nature Neuroscience 2:79–87. https://doi.org/10.1038/4580 (k)

### Inferences (feasibility and cost)

**Cost structure.** State inference per factor is O(|o|·|s|) per modality. Policy evaluation is O(#policies × horizon × |s|·|o|). With factors {place 40, time-block 8, a hidden binary like "shop open" per target}, one-step policies over 40 actions and an A matrix that is mostly identity-like, evaluation is about 40 × (40+8+small) ≈ a few thousand ops, which is affordable.

**Horizon.** With full policy enumeration, H = 3 means 40³ = 64,000 policies and is not affordable per decision. Sophisticated-inference tree search is also exponential. Prune to top-k actions (k ≈ 5, so 125 policies at H = 3), equivalent to the MCTS-lite of section 1.

**Memory.** A and B as Dirichlet counts: B_place is 40×40×40 = 64k entries, too big unless exploited as deterministic, i.e. store only outcome probabilities per (place, time-block). Factorised small models fit in about 5–15 KB.

**What it adds, mapped to cheap equivalents:**
- *Preference as prior (C).* Needs already act as utility. Expressing them as log-preferences over need outcomes makes "satisficing" natural: once a need is in range, preference is flat. Cheap.
- *Epistemic value about hidden states.* E.g. go and check whether the new shop is open, or look for a friend at likely places. This needs a belief over the hidden variable. Expected info gain over a binary variable is a closed-form entropy difference, which is cheap.
- *Parameter epistemic value ("novelty").* For Dirichlet counts, this is approximately a count-based bonus decreasing in counts (cf. section 6), which reproduces directed exploration.
- *Risk-sensitivity / ambiguity aversion.* The ambiguity term penalises actions with noisy outcomes, giving a personality knob.

**Recommendation.** Do not build an "active inference engine". Borrow its ideas:
- a belief state for a few hidden binary or categorical variables;
- an information-gain bonus;
- preferences as priors with a precision parameter (γ, inverse temperature);
- precision modulated by chemistry (dopamine-like precision is a known active-inference motif, per Parr, Pezzulo & Friston 2022).

Predictive coding proper (continuous hierarchical error units) is not well suited to discrete features. Its cheap analogue is computing SPEs (state prediction errors) from the world model and using them for arbitration, curiosity and episodic salience.

**Signatures gained:** directed information-seeking (checking, scouting, asking), not random exploration; ambiguity avoidance; stopping exploration once beliefs are confident.

### Gaps
- I found no benchmarks of pymdp or TypeScript active-inference runtimes at 200 agents × 24 steps. The cost figures above are my analytic estimates.
- Empirical evidence that EFE fits human behaviour better than RL plus an information bonus is mixed and contested. I did not find a decisive comparative study within the budget of this search.

---

## 5. Compact world models (World Models, Dreamer, JEPA): what scales down

### Takeaway
The deep architectures themselves (VAE/RNN, RSSM, energy-based joint-embedding predictive architecture) are not needed, because the inputs are already discrete features. Four ideas transfer:
1. Learn a predictive model and train the policy in imagination. This is Dyna or nightly "dreaming".
2. Predict in an abstract latent or feature space, not raw state (JEPA). Here: predict next place, next need deltas and presence of others, not the full world.
3. Robust reward normalisation (DreamerV3's symlog and percentile return scaling), so needs with different scales learn stably.
4. A world model of other agents as simple per-person predictive tables.

### Cited Findings
- **Ha & Schmidhuber (2018)**, "World Models": V (VAE compresses frames to z), M (MDN-RNN predicts z_{t+1}), C (tiny linear controller trained by CMA-ES). The agent can be trained entirely inside its own "dream", with a temperature parameter to avoid exploiting model errors. arXiv:1803.10122. https://arxiv.org/abs/1803.10122 (k)
- **Hafner et al., DreamerV3**: an RSSM world model plus actor-critic trained on imagined latent rollouts (horizon ~15). It uses symlog prediction, free bits and percentile-based return normalisation, which let one set of hyperparameters work across domains. "Mastering diverse domains through world models", arXiv:2301.04104. https://arxiv.org/abs/2301.04104 (k; later in Nature 2025)
- **LeCun (2022)**, "A Path Towards Autonomous Machine Intelligence": a joint-embedding predictive architecture (JEPA) that predicts representations of the future, not pixels, so it can ignore unpredictable details. Also a hierarchical, cost-module-based architecture with a "configurator" (≈ attention/executive). OpenReview position paper. https://openreview.net/forum?id=BZ5a1r-kVsf (k)

### Inferences (scaling down)
- **"World model" for a city inhabitant.** Use a set of small factorised predictors, each a count table:
  - P(place open | place, hour, weekday): 40 × 24 × 2 bits/counts ≈ 2 KB;
  - E[Δneed | object, time-block]: existing;
  - P(company type | place, time-block): ≈ 1–2 KB;
  - P(location of acquaintance j | time-block, weekday-type), for top-8 acquaintances × 6 blocks × top-5 places with Uint8 counts ≈ 0.5 KB, i.e. a cheap "theory of mind lite";
  - duration of activities.

  All learn by incrementing counts, O(1) per observation. Prediction error = −log P(observed), which feeds curiosity, salience and arbitration.
- **JEPA lesson.** Predict only abstract, decision-relevant features. Errors on unpredictable details (e.g. who exactly is in the crowd) should not drive curiosity. This also defends against the "noisy TV" problem (section 6).
- **Dreamer lesson.** Imagined rollouts at night ("dreams") over the learned tables train the slow Q/SR. Limit horizon to 3–6 steps and down-weight imagined updates by model reliability (Ha & Schmidhuber's temperature analogue).
- **Return normalisation.** Divide TD errors by a running percentile range of returns per agent (Dreamer-style) so that agents with intense chemistry don't blow up learning rates.
- **Cost.** All of this is under 10 KB and O(1) to O(40) ops per event.

### Gaps
- No primary literature on miniature tabular "Dreamer" analogues specifically. The mapping above is my inference from the architectures' core principles.

---

## 6. Intrinsic motivation and curiosity: learning progress, compression progress, prediction error, empowerment, count-based

### Takeaway
Cheapest and most robust:
- a count-based bonus β/√(n(s,a)+1), with decay so it re-arms over time (Dyna-Q+);
- learning progress per "region" (per object/place × time-block, or per predictor), measured as the decrease of a running prediction error. Oudeyer–Kaplan's learning progress (LP) ignores both the already-learned and the unlearnable, giving staged development.

Raw prediction-error curiosity is cheap but falls for "noisy TV" traps, i.e. random places or people. Empowerment can be approximated in a small deterministic graph as log(# distinct states reachable in n steps), a BFS over 40 places costing a few thousand ops. It gives "keep options open" behaviour (money, health, centrality, friendships), but the full stochastic version needs Blahut–Arimoto and is too expensive per decision.

### Cited Findings
- **Oudeyer, Kaplan & Hafner (2007)**, Intelligent Adaptive Curiosity (IAC): the sensorimotor space is split into regions, each with its own predictor. Intrinsic reward = learning progress = decrease in mean prediction error over a time window, comparing recent vs older errors within a region. The robot first focuses on easy situations, then progressively harder ones, and avoids unlearnable situations. IEEE Transactions on Evolutionary Computation 11(2):265–286. https://doi.org/10.1109/TEVC.2006.890271 ; PDF via EPFL https://infoscience.epfl.ch/record/115468 (v)
- **Schmidhuber (2010)**, "Formal Theory of Creativity, Fun, and Intrinsic Motivation (1990–2010)": intrinsic reward = compression progress, i.e. improvement in the agent's ability to predict or compress its history. Pure prediction-error rewards are attracted to noise, which progress-based rewards fix. IEEE Transactions on Autonomous Mental Development 2(3):230–247. https://doi.org/10.1109/TAMD.2010.2056368 (k)
- **Pathak et al. (2017)**, Intrinsic Curiosity Module: curiosity = prediction error of a forward model in a learned feature space that only captures agent-controllable factors (via an inverse-dynamics loss). ICML 2017. arXiv:1705.05363. https://arxiv.org/abs/1705.05363 (k)
- **Burda et al. (2018/2019)**, "Large-scale study of curiosity-driven learning": prediction-error curiosity gets stuck on stochastic sources (the "noisy TV" problem). ICLR 2019. arXiv:1808.04355. https://arxiv.org/abs/1808.04355 (k)
- **Count-based exploration.** MBIE-EB adds β/√n(s,a) to rewards, with PAC-MDP guarantees in tabular MDPs: Strehl & Littman (2008), J. Computer and System Sciences 74(8):1309–1331. https://doi.org/10.1016/j.jcss.2007.08.009 (k). Pseudo-counts extend this to large spaces: Bellemare et al. (2016), NeurIPS. arXiv:1606.01868. https://arxiv.org/abs/1606.01868 (k)
- **Klyubin, Polani & Nehaniv (2005)**: empowerment is the channel capacity from an agent's n-step action sequences to its subsequent sensor states. It is task-independent, and "if the agent can make one hundred different actions but the result, as perceived by the agent, is always the same, the agent has no control". Proc. IEEE Congress on Evolutionary Computation 2005, pp. 128–135. https://uhra.herts.ac.uk/id/eprint/282/ ; companion "All Else Being Equal Be Empowered" (ECAL 2005, https://doi.org/10.1007/11553090_75 ; https://uhra.herts.ac.uk/id/eprint/300/) (v)

### Inferences (comparison at this scale)

| Mechanism | Per-update cost | Memory | Robustness | Signature |
|---|---|---|---|---|
| Novelty / count bonus β/√(n+1), with optional decay | O(1) | 1 Uint8/16 per (s,a) or per concept ≈ 1–3 KB | High in tabular settings; can't distinguish learnable from random | Tries new places once, then settles. With decay, occasionally revisits old places (Dyna-Q+ style). |
| Prediction error (surprise = −log p) | O(1) given count-table predictors | none extra | Low: noisy-TV traps (random crowds, gambling) | Fascination with unpredictable places, which can be a feature for "thrill-seeker" personalities |
| Learning progress (Oudeyer) | O(1): two EMAs of error per region | 2 floats × regions (e.g. 40 objects × 4 blocks × 2 = 320 floats ≈ 1.3 KB) | High: ignores both mastered and unlearnable regions | Developmental stages: explore easy skills or places first, move on when mastered, give up on chaotic ones. Interest shifts over a lifetime. |
| Compression progress (Schmidhuber) | Same as LP in practice for count models: decrease of −log p of history | similar | High | Same as LP, plus "aha" moments when a model improves |
| Empowerment (deterministic approximation: log # distinct n-step reachable states, or reachable need-relief options) | BFS over 40 nodes × n ≈ 1–5k ops; can be computed nightly | negligible | Medium; depends on the model | Keeps options open: saving money, keeping health, staying central, maintaining friendships, avoiding "dead ends" (jail, debt) |
| Information gain about hidden binary states (active inference / Bayesian) | O(1) closed-form entropy of Beta | 2 counts per hidden var | High | Purposeful checking ("is the new café open?"), stops once certain |

- **Recommended stack.** Count bonus with slow decay as the baseline, plus LP per region as the main "curiosity" drive. Optionally add empowerment as a personality-weighted term computed nightly. Weight all of these by a "curiosity" trait (heritable, section 8) and by life stage (high in childhood).
- **Gate curiosity by needs.** Curiosity weight × (1 − max normalised urgent need), so curiosity operates when needs are satisfied. This mirrors drive-based "play" and is consistent with Creatures' drive model.

### Gaps
- No head-to-head benchmark of these bonuses in tabular, needs-driven social simulations was found.
- The cheap empowerment approximation (log reachable-state count) is valid for deterministic dynamics. Its fidelity under stochastic outcomes is not established by the sources reviewed here.

---

## 7. Working memory / attention as gating (PBWM), options / hierarchical RL for multi-day goals, metacognition as uncertainty tracking

### Takeaway
- **Working memory.** Add K = 3–4 working-memory slots (intention, recent cue, current goal, "who I'm with"). A learned gating policy (PBWM: gate in, maintain or ignore, trained by the same RPE) decides what to store. The slots become extra features of concepts, so actions can depend on information no longer perceptually present ("my friend said meet at 8 at the bar").
- **Options.** Add options, i.e. temporally extended actions with an initiation set, an internal policy and a termination condition, learned with SMDP Q-learning. They support multi-day goals (save money for X, learn a trade, court someone). Subgoals can be detected from SR bottlenecks.
- **Metacognition.** Keep a variance per value. A Kalman-filter or Bayesian Q update costs one extra float per entry. It gives uncertainty-driven exploration (UCB/Thompson), uncertainty-based MB/MF/episodic arbitration, adaptive learning rates, confidence reports, and "ask someone / gather info when uncertain".

### Cited Findings
- **O'Reilly & Frank (2006)**, PBWM: PFC stripes maintain information. Basal ganglia "Go/NoGo" gating, trained by dopamine RPE through an actor-critic (PVLV), decides when to update or maintain each stripe. This solves tasks like 1-2-AX that need selective maintenance with distractors. "Making working memory work: a computational model of learning in the prefrontal cortex and basal ganglia", Neural Computation 18(2):283–328. https://doi.org/10.1162/089976606775093909 (k)
- **Collins & Frank (2012)**: human learning mixes a fast, capacity-limited (~3–4 items), decaying working-memory module with slow incremental RL. The WM weight decreases with set size. European Journal of Neuroscience 35(7):1024–1035. https://doi.org/10.1111/j.1460-9568.2011.07980.x (k)
- **Sutton, Precup & Singh (1999)**: an option is ⟨I, π, β⟩ (initiation set, intra-option policy, termination probability). Learning between options uses SMDP Q-learning: Q(s,o) ← Q(s,o) + α[r_cum + γ^k max_o' Q(s',o') − Q(s,o)], where k is the option's duration. Intra-option learning updates all consistent options from one stream. Artificial Intelligence 112(1–2):181–211. https://doi.org/10.1016/S0004-3702(99)00052-1 (k)
- **Botvinick, Niv & Barto (2009)**: hierarchical RL maps onto PFC/BG and lets agents reuse sub-routines. A "pseudo-reward" for reaching a subgoal drives option learning. Cognition 113(3):262–280. https://doi.org/10.1016/j.cognition.2008.08.011 (k)
- **Stachenfeld et al. (2017)**: SR eigenvectors reveal bottlenecks usable as subgoals. Nature Neuroscience 20:1643–1653. https://doi.org/10.1038/nn.4650 (k)
- **Gershman (2015)**: the Kalman filter is a Bayesian Rescorla–Wagner that tracks posterior mean and covariance of weights. The learning rate (Kalman gain) shrinks as uncertainty shrinks and grows with volatility (diffusion noise). Kalman TD replaces features with their discounted temporal difference h_t = x_t − γx_{t+1}, per the 2017 correction to eq. 15. This explains latent inhibition and other effects pure TD misses. PLoS Comput Biol 11(11):e1004567. https://doi.org/10.1371/journal.pcbi.1004567 ; https://pmc.ncbi.nlm.nih.gov/articles/PMC4633133 ; correction https://pmc.ncbi.nlm.nih.gov/articles/PMC5689833/ (v)
- **Geist & Pietquin (2010)**, Kalman Temporal Differences (KTD): value-function approximation as Kalman filtering. It provides value uncertainty, usable for active learning and exploration, and handles non-stationarity. Journal of Artificial Intelligence Research 39:483–532. https://doi.org/10.1613/jair.3077 (k)
- **Daw, Niv & Dayan (2005)**: MB/MF arbitration by relative uncertainty (Bayesian). https://doi.org/10.1038/nn1560 (k)
- **Behrens et al. (2007)**: humans adjust learning rate to environmental volatility, tracked in ACC. Nature Neuroscience 10:1214–1221. https://doi.org/10.1038/nn1954 (k)
- **Fleming & Daw (2017)**: confidence modelled as a second-order inference on one's own decision's probability of being correct. Psychological Review 124(1):91–114. https://doi.org/10.1037/rev0000045 (k)

### Inferences (implementation and cost)

**PBWM-lite.**
- Slots: 3 × (feature id Uint16 + age Uint8). Candidates for gating are salient events in the hour: a message, an invitation, an observed threat, a plan item.
- Gate policy: Q_gate(context, slot, item-type) over a tiny table (e.g. 8 item-types × 3 slots × 2 actions {store, ignore} ≈ 48 entries), trained by the same three-factor RPE when outcomes depend on the held item.
- Slot contents enter concept matching as features, so a concept could become (hour = 20, wm = invitation-from-X).
- Decay: items drop out after age > T or on interference.
- Cost: negligible.
- Signature: keeps appointments and promises, and resumes interrupted tasks. Distractibility is a heritable trait (gate threshold). Capacity limits produce forgetting under load (Collins & Frank-like).

**Options for multi-day goals.**
- Store option definitions as data: goal predicate (e.g. savings ≥ X, skill ≥ Y, relationship ≥ Z), initiation condition, sub-policy = a bias vector over base actions plus pseudo-reward on progress, and termination on success, failure or timeout.
- Learn Q(s_abstract, o) with SMDP Q-learning, where s_abstract is coarse (life-stage, money bucket, relationship status). That is about 50 abstract states × 10 options = 500 floats (2 KB).
- Intra-day, the active option adds a bonus to actions consistent with it (e.g. "work extra shift"). This integrates with "following the day's plan": the plan becomes the option's current step.
- Cost: O(#options) per hour.
- Signature: sustained, goal-directed behaviour over days and weeks (saving, training, courting), abandonment when hopeless (termination by learned low Q), and visible "life projects".

**Metacognition and uncertainty.**
- For each concept-action value, maintain mean μ and variance σ². Update with a Kalman gain k = σ²/(σ² + σ_obs²); μ += k·δ; σ² = (1 − k)σ² + q, where q is a volatility diffusion. This replaces the fixed α, and adaptive learning rates fall out (Gershman 2015, Behrens 2007).
- Memory: one more Float32 (or Uint8 log-variance) per Q entry, i.e. +25–100% Q-table memory.
- Uses:
  - exploration bonus c·σ (UCB) or Thompson sampling μ + σ·N(0,1);
  - MB vs MF vs episodic arbitration: prefer the lower-uncertainty estimator (Daw 2005);
  - a decision confidence signal (e.g. P(best action) from the softmax over μ ± σ), which can drive information-seeking ("ask a friend", "go and look") when confidence is low, and UI narration ("unsure where to eat");
  - "knowing what it doesn't know": high σ on all options plus low counts can trigger social learning, i.e. copying a trusted agent's choice.
- Volatility q can itself be tracked per region from squared prediction errors, which is cheap.

### Gaps
- The best granularity for variance tracking under the existing two-timescale Q (fast/slow) is a design question. One option: treat the fast/slow Q discrepancy as an uncertainty proxy. That is my inference and is not sourced.
- I found no primary study implementing PBWM-style gating in many-agent social simulations.

---

## 8. Meta-learning and inheritance of learning parameters (Baldwin effect, evolved plasticity, meta-RL)

### Takeaway
Make the learning style heritable. Store a small genome of ~10–20 learning hyperparameters per agent, inherited from parents with crossover plus mutation. Lifetime learning acts on top of it, and a slow selection pressure (survival, reproduction, wellbeing) shapes the population. This is the Baldwin effect: learning smooths the fitness landscape and lets evolution find good innate biases. Add life-stage schedules (high plasticity and exploration in childhood, consolidation in adulthood, rigidity in old age). A full meta-RL recurrent network (Wang 2018) is too expensive per agent, but its insight (slow learning shapes a fast learner's priors) maps onto genome plus slow Q shaping fast Q.

### Cited Findings
- **Hinton & Nowlan (1987)**, "How learning can guide evolution": in a needle-in-a-haystack fitness landscape, a population with learnable ("?") alleles finds the good genotype far faster than one with fixed alleles. Learning creates a fitness gradient toward the target, and learned traits become progressively genetically fixed (the Baldwin effect). Complex Systems 1(3):495–502. https://www.complex-systems.com/abstracts/v01_i03_a06/ (k)
- **Wang, Kurth-Nelson, Kumaran, Tirumala, Soyer, Leibo, Hassabis & Botvinick (2018)**: dopamine-driven slow RL trains the prefrontal recurrent network to implement its own fast RL algorithm in its activity dynamics ("learning to learn"). They reproduce six meta-learning findings from neuroscience, and most within-task adaptation happens in network dynamics rather than in weight changes. Nature Neuroscience 21:860–868. https://doi.org/10.1038/s41593-018-0147-8 ; blog https://deepmind.google/discover/blog/prefrontal-cortex-as-a-meta-reinforcement-learning-system/ (v)
- **Botvinick et al. (2019)**: meta-learning provides inductive biases that make fast (few-shot) RL possible, and episodic memory and meta-learning interact. https://doi.org/10.1016/j.tics.2019.02.006 (k)
- **Evolved plasticity rules.** Soltoggio, Stanley & Risi (2018) review evolving neuromodulated plasticity, including three-factor rules: "Born to learn: the inspiration, progress, and future of evolved plastic artificial neural networks", Neural Networks 108:48–67. https://doi.org/10.1016/j.neunet.2018.07.013 (k). Niv, Joel, Meilijson & Ruppin (2002) evolved bee-foraging agents whose neuromodulated learning rules showed risk aversion: "Evolution of reinforcement learning in uncertain environments: a simple explanation for complex foraging behaviors", Adaptive Behavior 10(1):5–24. https://doi.org/10.1177/10597123020101001 (k)
- **Gopnik (2020)**: human childhood is an extended period of high-temperature exploration and plasticity, protected by caregivers, followed by exploitation in adulthood. This supports developmental schedules of exploration/plasticity ("simulated annealing" across the lifespan). Philosophical Transactions of the Royal Society B 375:20190502. https://doi.org/10.1098/rstb.2019.0502 (k)

### Inferences (implementation and cost)

**Learning genome**, about 16 bytes to 64 bytes as Float32 per agent:
- learning rate(s) for fast and slow Q, or Kalman prior variance and volatility q;
- discount γ (patience);
- eligibility-trace λ / credit horizon;
- softmax temperature / UCB weight c;
- curiosity weight (count vs LP vs empowerment mix);
- MB weight / planning budget (Dyna n, search depth) and arbitration bias;
- episodic-memory salience threshold and capacity share;
- replay budget and priority exponent;
- WM gate threshold (distractibility);
- loss aversion / asymmetric learning rates for positive vs negative RPE;
- forgetting / decay rates;
- social-learning reliance (copy when uncertain).

**Inheritance.** Child genome = mix(parent A, parent B) per gene + Gaussian mutation (σ ≈ 5% of range), clamped. Optionally add cultural inheritance: a child's initial slow-Q and SR are seeded by a parent-derived average, i.e. a "family habits" prior. This is Lamarckian-cultural, not genetic, but plausible via upbringing.

**Development / life stages.** Each parameter follows a stage-dependent multiplier: child (high α, high temperature, high curiosity, low planning depth, small WM), adolescent (high novelty/risk weight), adult (balanced, more MB/planning, options), elder (low α, low exploration, more reliance on episodic and habit). The schedule shape could itself be partly heritable.

**Baldwin dynamics in-sim.** Selection here is implicit (wellbeing affects partnering, health and survival), so expect genome drift over generations. This is visible as "lineages" with different temperaments. Population sizes of ~200 make drift strong, so mutation should be small and selection weak to keep diversity.

**Cost.** Zero runtime overhead beyond reading parameters; under 100 B storage.

**Meta-RL proper.** An RNN whose activity implements fast learning (Wang 2018) needs training by gradient descent over many episodes, which is not feasible in-browser per agent at runtime. It could be approximated by *offline* evolving the genome in a headless batch simulation (e.g. Node.js) and shipping good initial distributions. That is my inference.

**Signature.** Heritable temperaments (curious vs cautious, planners vs habit-followers, forgetful vs grudge-holding), family resemblance in learning style, generational change, and children who explore and learn quickly but plan poorly.

### Gaps
- No source found for evolutionary timescales relevant to only ~200 agents and a few generations per game session. Whether Baldwinian selection is observable at that scale is uncertain; drift may dominate.
- Empirical heritability of human learning parameters (e.g. learning rate, temperature) exists in twin and genetic studies, but I did not research it within this budget.

---

## Cross-cutting budget summary (my estimates)

### Memory per agent, proposed allocation within 50 KB
- Existing concept Q (fast + slow): unknown current size. Adding a variance channel adds 25–100%.
- Abstract planning tables (place × time-block): Q_MB 320 × 41 Uint8 ≈ 13 KB, or computed on the fly from the model (0 KB).
- SR 40×40 × 4 blocks as Uint8: 6.4 KB.
- World-model count tables (open/closed, company, durations, outcome Dirichlets): 5–10 KB.
- Acquaintance location predictors (8 people): about 0.5–1 KB.
- Episodic buffer of 512 × 24 B: about 12 KB.
- Curiosity statistics (counts, LP EMAs): about 2–3 KB.
- WM slots, option table, genome: under 3 KB.
- **Total new: about 30–45 KB.** The existing concept table must be compact (or quantised) to fit 50 KB.

### Compute per agent-hour
- Dyna updates: about 2k ops.
- Decision-time search, gated: about 5k ops.
- Episodic query, per-action indexed: about 1k ops.
- SR update: about 40 ops.
- Curiosity: O(1).
- **Total: about 10k ops per agent-hour**, well under the ~10^5–10^6 budget.
- Nightly: prioritized replay plus value iteration, about 300k ops per agent, about 60M ops for 200 agents. If done each night, spread it across the night hours.
