# Design mode — architecting a software factory for an organization

Use this when the user wants you to **design or document a software factory** (a system that
turns feature specs into deployable PRs across a portfolio) rather than run the pipeline on a
single feature. The same five invariants (see SKILL.md) are the backbone; here you produce a
proposal, not a PR.

## Intake (ask only what you can't infer)

- The org / portfolio: how many codebases, which languages/frameworks/data stores, monorepo
  or many repos, deploy cadence, compliance regimes.
- The recurring feature patterns and their rough frequency (to prioritize what to build first).
- Constraints: team size, timeline, a quality bar (e.g. a first-run CI pass target), and any
  "nothing ships without human review" / audit requirements.
- A sample feature to use as the worked example.
- Deliverable form: written proposal, slide/talk track, a runnable proof-of-concept, or a
  combination. Confirm depth and audience (e.g. an engineering-leadership defense).

## Deliverables (produce what's requested; default to the proposal + worked example)

1. **System architecture** — every component (spec intake / parser, codebase-intelligence
   indexer, plan generator, code generators, verification pipeline, artifact store +
   provenance, review interface, sandbox/runner) and the data flows between them. Provide a
   diagram (Mermaid `flowchart`; quote labels and use `<br/>` for line breaks so it renders).
2. **Codebase-intelligence strategy** — what you index (structure, exemplars, contracts,
   convention rules), what is retrieved at generation time vs. baked into a stable per-repo
   profile, how it stays current (incremental on merge), and how cold-start on an unseen repo
   degrades gracefully. Key framing: **the engine is built once and is language-agnostic; each
   repo is data (a profile + indexes), not a separate system** — this is how a small team
   covers many repos. If the portfolio spans **disparate sources** (many repos + cross-org
   documents), address the **two retrieval regimes** explicitly: structural/symbol retrieval for
   *how this team writes code* (precise, target-repo-only) vs. a partitioned semantic (vector)
   knowledge index for *domain/requirements/policy* prose — and why a single undifferentiated
   vector store is an anti-pattern. See `references/knowledge-index.md`.
3. **Orchestration model** — pattern-compiled DAG decomposition, typed artifacts on the edges,
   topological execution with safe parallelism, and mid-pipeline failure recovery
   (stage-local repair → contain → escalate with full context → honest partial). Contrast with
   sequential persona/prose-handoff methods (lossy, unverified) and free-for-all multi-agent
   orchestrators (nondeterministic, untraceable): you keep **determinism where it matters and
   bounded nondeterminism inside a stage, verified immediately**.
4. **Quality & verification** — verification built into each stage (the gate ladder), how the
   first-run-CI target is *measured* (run the real CI before opening the PR; report the
   unassisted-pass rate on a held-out set of real features, plus post-merge defects), and how
   you close compiles-vs-correct (executable property checks from the spec).
5. **Human interface & trust** — what the engineer sees per stage (cited context, diff, gate
   output, rationale, confidence), how they intervene at any stage (plan-approval gate first;
   edit context/artifact/spec and resume), and the trust ladder that moves reviewers from
   "every line" to "architecture + spot-check": provenance, confidence routing, and a
   track-record dashboard. Human merge is a permanent invariant.
6. **A worked example** — the sample feature traced stage by stage with the real intermediate
   artifact at each stage, ending in the PR (description + confidence map).
7. **A scope table** — phase 1 (smallest end-to-end slice that proves the engine on real
   constraints — e.g. one pattern across two deliberately-different codebases) vs. later
   phases, with a rationale for each deferral. The throughline: later work is **data added to
   a proven engine** (new patterns, new repos), not new architecture.
8. **Risks & honest limits** — name the failure modes (gaming the quality metric, exemplar rot,
   judgment-based gates, cold-start quality, regulated-data edge cases) and the mitigation for
   each. Stating limits builds more trust than overselling.

## Optional runnable proof

A thin, dependency-free harness that executes the *engine* offline — compile the plan from a
spec, schedule the DAG, run real structural/property gates on generated artifacts, demonstrate
a fault → gate-catch → repair, and emit a provenance ledger + PR bundle — is far more
convincing than slides. Be explicit about what is real (orchestration, gates, provenance,
repair) vs. stubbed (template generators standing in for exemplar-grounded generation), so the
claim is honest.

Keep the whole thing free of any one engagement's identifying details; it should read as a
reusable methodology.
