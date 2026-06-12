---
name: factory
description: Use when the user invokes /factory or asks to turn a feature specification (or a natural-language brief) into a complete, tested, deployable, pull-request-ready change across the full stack that matches an existing codebase's conventions — "factory this", "run the factory", "spec to PR", "build this feature end-to-end the way our team would". Treats the feature like a compiler pipeline: compiled task DAG, exemplar-grounded generation, verification gates with repair loops, typed artifacts between stages, provenance and confidence routing, human-in-the-loop. Also has a design mode for architecting such a factory for an org, and an eval mode ("/factory eval") that reports calibration from past run records and feeds improvements back into the skills. Not for quick single-file edits.
---

# Factory

Turn a high-level feature spec into a **deployable, reviewable pull request across the
full stack, in the target codebase's own style** — with verification built into every
stage, full provenance, and a human in the loop on every merge.

The hard problem is **not** generating code. It is generating **the right code, in the
right place, in the right style, with the right dependencies**, such that a senior
engineer can trust it without re-reading every line. Treat a feature like a **compiler
pipeline, not a committee of agents**: you are the orchestrator AND the generator.

## The five invariants (every decision traces to one)

1. **Compile the plan; don't improvise it.** Decompose from a known *pattern* into a
   fixed, typed DAG of stages with explicit dependencies. Don't let stage ordering be an
   ad-hoc decision — derive it from the data dependencies.
2. **Stages communicate through typed artifacts.** Each stage emits a concrete,
   inspectable artifact (a contract, a schema delta, a route table) that the next stage
   consumes. No vague "and then it knows about the API" hand-waving.
3. **Ground every token in the team's own code.** Before generating a thing, retrieve the
   repo's most recent, convention-passing *exemplar* of that thing and pattern on it. Output
   looks like a teammate wrote it because it is patterned on what teammates wrote.
4. **Verify inside the stage, with the repo's own tools.** A stage isn't "done" until its
   output passes gates — and the gates are the project's *actual* linters, type-checkers,
   and tests, not a proxy. Run the real CI before declaring success.
5. **Earn autonomy with provenance.** Every generated unit traces to an exemplar + a
   rationale + a verification result. A confidence score routes human attention. A human
   approves the plan and merges the result — always.

This is deliberately **more deterministic than a free-for-all multi-agent system** (the DAG,
the contracts, and the gates are fixed and inspectable) and **more grounded than a
persona/prose-handoff method** (artifacts are machine-checked data, generation is anchored
to real repo code).

---

## Phase 0 — Adaptive intake (ask only for what you don't already have)

**Do not blindly prompt.** First inventory what's already known from the conversation, the
open files, and the working directory; then ask — in a single batched set of questions —
only for the genuinely missing essentials. If you can infer or detect an answer, use it and
state the assumption rather than asking.

Essentials, with how to resolve each before asking:

| Need | Try to resolve it yourself first | Ask only if unresolved |
|---|---|---|
| **The feature** | Did the user already paste a spec or brief? Use it. | The feature: a structured spec or a 2–4 sentence brief. |
| **Target codebase** | Is the cwd (or an obviously-referenced dir) a repo? Use it. Multi-repo? Identify the one this feature lives in. | Which repo / path. |
| **Pattern** | Auto-classify the feature (see Patterns below) from the brief. | Confirm only if genuinely ambiguous. |
| **Verification commands** | Detect from the repo: `package.json` scripts, `Makefile`, `pyproject.toml`, `.github/workflows/*`, `go.mod`, test dirs. | The lint / typecheck / test / build commands, if undetectable. |
| **Sensitive data / compliance** | Scan the spec + repo for regulated-data / secrets / auth markers. | Whether special handling (no secret leaks, audited mutations, non-destructive migrations) applies, if a sensitive field is present and the rule is unclear. |
| **Output scope** | Default: a **non-default feature branch + commits, pushed, with the PR opened** for review. Merging is always the human's. | Whether they also want design docs, or want a different target branch / a draft PR. |
| **Rollout posture** | If the repo has a feature-flag system (Phase 1 registries) and the change alters user-facing behavior in a production app, default to **flag-gated**. | Flag-gated vs. direct, when the default seems wrong for this change. |
| **Process conventions** | Detect the repo's own PR template (`.github/PULL_REQUEST_TEMPLATE.md`), commit-message style, and branch-naming convention from `.github/` and `git log`. Used in Phase 9. | Only if the repo shows no detectable convention. |

If almost nothing is known, ask the feature + the codebase first; detect the rest. Convert
a natural-language brief into a **typed spec** (see `references/feature-spec.schema.json`)
and **echo back any inferred/ambiguous decisions for confirmation** before generating.

### Brownfield pre-flight (always, before generating anything)

A living repo has other contributors, in-flight work, and its own failures. Establish a
trustworthy starting state first:

- **Clean start invariant.** If the working tree is dirty, **stop and ask** (stash, commit,
  or explicitly exclude) — never branch with someone's uncommitted work aboard. Branch from
  the freshly-fetched default branch.
- **Baseline ladder run.** Run the detected verification commands on the **untouched
  baseline** and record the results. From here on, every gate means **"no worse than
  baseline"**, and the repair loop never fires on a failure that already exists at baseline.
  If the baseline is badly red, surface that to the user before proceeding rather than
  generating on quicksand.
- **Retrospective + ledger open.** Close out past run records for this repo that lack a
  `post_merge` block (defect attribution + review-comment pull — see
  `references/evals.md`). Then open this run's record at
  `~/.claude/factory/runs/<repo-slug>/` (schema: `references/run-record.schema.json`),
  stamp it with `skill_version` (hash of SKILL.md + references), and load
  `references/learned-rules.md` — each phase applies the active rules tagged for it.

> **Design mode.** If the user wants you to *design or document a software factory* for an
> org (architecture, codebase-intelligence strategy, orchestration model, verification
> approach, human-interface/trust model, phased scope) rather than run it on one feature,
> follow `references/design-mode.md` instead of Phases 1–9.

> **Eval mode.** If the user invokes `/factory eval`, follow the eval-mode procedure in
> `references/evals.md` instead of Phases 1–9: read the run-record ledgers, produce the
> calibration report, and run the feedback-loop pass that updates the called skills.

### Patterns (classify the feature; each implies a default stage DAG)

- **Entity / CRUD + UI** — new entity with data layer, API, and management UI.
- **Integration** — connect to an external service with sync logic and failure handling.
- **Workflow** — a multi-step business process / state machine.
- **Analytics** — aggregation queries, a report/export, and a visualization.
- **Generic** — anything else: decompose by the layers the change actually touches.

Stage DAGs are defaults, not dogma — add/remove stages to fit the real change. The canonical
Entity/CRUD DAG: `data-layer` and `config` (independent) → `api` (needs data-layer) →
`frontend` (needs the api contract) → `tests` (needs api + frontend).

---

## Phase 1 — Codebase intelligence (learn the conventions)

Spend real effort here; it is what makes output look native. Build a lightweight, in-context
**Product Profile** by inspecting (don't guess):

- **Structure & placement:** where each kind of thing lives (migrations/schema, route
  handlers, components, tests), naming conventions, file-path templates, the import graph.
- **Exemplars (the centerpiece):** for each stage you'll generate, find the repo's *best
  current* instance of that thing — most recent, passing CI, low churn, reviewed. Read it in
  full. These are your few-shot templates. **When conventions conflict** (a half-migrated
  repo cuts both ways): identify both candidates, check each against deprecation signals
  (ADRs, deprecation markers, the churn direction of recent merges), pick a provisional
  winner, and **carry the contested choice into the Phase 2 plan for confirmation**. An
  exemplar that an ADR or deprecation marker disavows is disqualified regardless of recency.
- **Contracts / join points:** the live schema, API/interface definitions, the
  feature-flag and permission/scope registries, shared types, and the helper/client wrappers
  this feature must call (auth, audit, logging, the secrets client, etc.).
- **Blast radius of modifications:** for every *existing* file, symbol, schema, or endpoint
  the feature will **modify** (as opposed to add), enumerate its consumers — import graph,
  grep, route/event references — and ask the user **once** about consumers invisible to the
  repo (other services on the same database, published API/SDK consumers, mobile clients).
  This consumer list is a typed artifact consumed by Phase 2 and gate G3.
- **Extension surfaces & composition roots:** where the repo *intends* new behavior to plug
  in — registries/decorators, plugin maps, strategy Protocols/ABCs, DI wiring — and the one
  place concretes get named (the CLI/main/app entry). New functionality should land through
  these surfaces, not around them; note them now so Phase 3 generates against them.
- **Convention rules as constraints:** the repo's own linter/formatter/type config and any
  custom CI checks. These become gates, not suggestions.

**Cold-start (a repo you've never seen / a slot with no exemplar):** degrade gracefully —
build structure/contract/convention knowledge mechanically; for empty exemplar slots, ask the
user to point at one reference instance they like, or fall back to idiomatic framework
defaults. Mark everything LOW-confidence and flag it for closer review. The first reviewed
feature becomes the exemplar for next time.

**Two retrieval regimes (when sources are disparate — many repos, plus business docs).** Don't
collapse everything into one similarity search. There are two distinct lookups, and they want
different tools:
- **"How *this* team writes code"** — exemplars, the live schema, helper/client signatures,
  placement conventions. **Precise, structural, target-repo-only.** Grounding generation on
  fuzzy similarity produces plausible-but-wrong code, so retrieve these structurally/by symbol,
  not by embedding. Never ground generation in *another* repo's code — conventions differ.
- **"What is *true* about the domain / requirements / policy"** — PRDs, ADRs/decision
  rationale, compliance text, glossaries, prior similar features described in prose. Schemaless
  natural language → this is where a **semantic (vector) knowledge index** earns its keep:
  enriching spec intake, surfacing cross-repo prior art (for *discovery*, not copying), and
  pulling the policy that makes a security gate's expectations concrete.

If such a semantic index exists, query it for regime #2 with **metadata filters + similarity**
(by product, source-type, recency, sensitivity) — never global cosine, which causes
cross-product convention contamination. Keep regime #1 structural. Cite every retrieved chunk
that influences output (provenance). See `references/knowledge-index.md` for the full rationale,
when it's worth adding, and the partitioning/freshness/security requirements.

---

## Phase 2 — Compile the plan (and get human approval before writing code)

1. Instantiate the pattern's stage DAG with the spec's entity/fields/permissions/integrations.
2. Compute the execution order by topological sort; note which stages are independent (can be
   done back-to-back without re-reading) and which depend on an upstream artifact.
3. Define each stage's **input artifact(s)** and **output artifact** explicitly.
4. Present a concise plan: the stages, the order, the files you expect to touch, the inferred
   spec interpretation, and any ambiguities. **The plan must expose the brownfield-risky
   decisions explicitly**, each as its own line item for approval:
   - files **modified vs. added** (modified is the risk currency), with the blast-radius
     summary per modified symbol (from Phase 1);
   - **any new dependency** — never add one un-flagged;
   - contested exemplar choices and the provisional winner's rationale;
   - migration operations with their online-safety classification (Phase 5);
   - flag-gated vs. direct rollout;
   - a **collision note**: open PRs and recent commits (~2 weeks) touching the same files
     (`gh pr list` + `git log` is enough).
5. **Plan critique (eval J1):** before presenting, have a fresh-context skeptical
   staff-engineer subagent critique the plan against the spec (rubric in
   `references/evals.md`). Accept or reject each critique with a one-line reason and
   **ship the critiques + dispositions with the plan** — the human sees the dissent.
   **This is the cheapest place to correct a wrong decision — pause for approval here**
   (a TodoWrite list is a good vehicle). Don't generate the first file until the plan is
   approved (or the user has clearly pre-authorized autonomy).

---

## Phase 3 — Execute stages (generate, grounded, in order)

For each stage in dependency order:

1. **Retrieve** the exemplar(s) and the specific helpers/contracts this stage needs (from
   Phase 1). Cite them (you'll reuse the citations in the PR rationale).
2. **Generate** the stage's output by patterning on the exemplar — match its structure,
   helpers, naming, and file locations. Consume upstream artifacts as hard inputs (e.g., the
   frontend calls only routes that exist in the api stage's contract).
3. **Verify** immediately (Phase 4). Do not move to the next stage until this one passes.
4. **Record** the emitted artifact + a one-line rationale + the gate results + how many
   repair attempts it took (feeds confidence + provenance).

Keep nondeterminism *inside* the stage (the code text); keep the orchestration around it
deterministic.

### Design rules while generating (SOLID, enforced at G4)

- **Single responsibility:** each generated unit has one reason to change; don't fuse
  scoring/transport/persistence/presentation concerns into one class because the diff is
  smaller that way.
- **Open/closed:** extend through the extension surfaces found in Phase 1 — the ideal new
  capability is *one new file plus a registration*, with the existing orchestrator/dispatcher/
  consumer untouched. **Litmus test:** if existing coordinators must be edited (a new `case`
  in a switch, a hand-maintained list) just to add this feature, the repo's abstraction is
  wrong — surface that to the human rather than papering over it.
- **Liskov substitution:** when implementing an existing Protocol/ABC/interface, honor its
  full contract so the new concrete substitutes cleanly anywhere the abstraction is used —
  including in test doubles.
- **Interface segregation:** keep any *new* contract minimal — one focused method beats a fat
  interface with speculative streaming/batching/etc. hooks. Split interfaces when a second
  concern appears; don't pre-build for it.
- **Dependency inversion:** generated code depends on the repo's abstractions; concretes are
  named only at the established composition root (where the repo already wires them). A grep
  for vendor/SDK imports inside core modules should come back clean if that's the repo's rule.
- **Test doubles over live calls:** where the repo provides fakes or fixture-replay clients,
  pattern generated tests on them — deterministic, zero-network, fast. Don't generate tests
  that burn external API calls in CI.

---

## Phase 4 — Verification ladder + repair loop (built in, not bolted on)

After each stage, run the cheapest applicable gates first and stop at the first failure.
Full ladder and how to run each is in `references/verification-ladder.md`. Summary:

`G1 parses → G2 type/lint/format (repo's tools) → G3 contract conformance (references only
things that exist; matches upstream artifact) → G4 pattern + design conformance (matches the
exemplar's structure/helpers/placement; SOLID rules hold) → G5 functional + property checks →
G6 integration → G7 security/compliance → G8 real CI dry-run.`

**Close the "compiles vs. correct" gap** by generating **executable property checks** from the
spec's invariants and running them in G5 — e.g.: a permission-gated route returns the
unauthorized status without the permission; every mutation writes its audit record; a field
marked sensitive is never serialized or logged; a uniqueness invariant holds. Define
"correct," then check it.

**Repair loop (bounded, evidence-driven):** on a gate failure, feed the *actual* failing
output (the compiler error, the lint diff, the failed assertion) back into a regeneration of
that stage. Budget ~3 attempts. If still failing, try an alternate exemplar / widen context
once. This is where most first-attempt misses become green. Repairs fire only on
deterministic failures **absent from the Phase 0 baseline** (see the flake protocol in
`references/verification-ladder.md`), and regeneration **never overwrites human hand-edits** —
apply repairs to a hand-edited artifact as deltas, or escalate.

**Run the repo's real verification commands via the shell** — actually execute lint/typecheck/
tests/build. "Passes our gate" must mean "passes their CI" by construction. Only claim a stage
passed if you ran the check and saw it pass.

**G4's judgment read is a structured eval:** the banded exemplar-conformance judge (J2 in
`references/evals.md`) scores each stage and its composite *is* the `exemplar_match` term of
the confidence formula. Judge scores route review attention — they never trigger
regeneration and never consume repair attempts.

---

## Phase 5 — Security & compliance (blocking where data is sensitive)

If the feature touches regulated data, secrets, auth, or destructive data operations, treat
these as **blocking** gates: no credentials/secrets in the diff; sensitive fields never
returned or logged; every route's authorization actually enforced; schema migrations additive
and reversible (no destructive op without an explicit, called-out acknowledgement) **and
online-safe against production-scale live data and mixed-version deploys**: indexes built
concurrently, no implicit table rewrites (e.g. NOT NULL + default on a large table),
constraints added NOT VALID then validated, backfills shipped as separate batched resumable
steps — never inside the migration — and the expand/contract sequencing stated explicitly so
the deploy window (old code + new schema, and rollback) is safe. Anything not provably
online-safe is called out at Phase 2 approval and in the PR. Keep the
provenance trail so the change is auditable. State plainly that this operationalizes policy —
it does not replace a human security/compliance sign-off.

---

## Phase 6 — Harden with /edge-cases

Once all stages are green and the compliance gates pass, run the **`/edge-cases` skill
scoped to the feature's surface** (the files, routes, and inputs this feature added or
changed — not the whole repo):

1. Invoke `/edge-cases` to systematically enumerate input, boundary, state, concurrency,
   resource, failure, and security edge cases for the feature, triaged by severity and
   likelihood.
2. Let it **fix the real ones**, each with a regression test where practical — those tests
   join the feature's test suite and extend the G5 property checks.
3. **Findings triage rule:** a finding **caused by the feature** → fix in this branch
   through the normal ladder. A **pre-existing** defect → record it with repro steps and
   report it in the PR description (offer a follow-up PR); do *not* fix it in this branch
   unless the user explicitly opts in. Any fix that must touch a file outside the approved
   plan's file set **pauses for confirmation**.
4. Re-run the verification ladder (Phase 4) after the fixes land; a fix that breaks a gate
   goes through the normal repair loop, not forward-patching.
5. Record the findings + remediation record in the provenance log, and call out anything
   triaged as real-but-not-fixed explicitly in the PR description.

Hardening runs **before** persona testing (Phase 7) so the edge-case fixes get the same
real-user validation as the rest of the feature — and both run before the final
verification sweep (Phase 8).

---

## Phase 7 — Persona-test the live feature with /user-personas-testing

If the feature has a browser-reachable, user-facing surface (pages, forms, flows — not a
pure library/API/infra change), run the **`/user-personas-testing` skill** once the
edge-case hardening pass is green:

1. **Environment safety first (blocking):** persona testing runs only against
   **local/disposable backing services with seeded data**. Before starting, verify the
   app's configured database, email, payment, and webhook targets are local or sandboxed —
   never drive personas against shared staging or production-adjacent stores (20 personas
   × 3 passes = hundreds of real side effects). If the app can't run hermetically,
   **skip or limit the phase and say so** rather than improvising.
2. Start the app the repo's own way (detected in Phase 1) and invoke
   `/user-personas-testing`, steering the personas toward the flows this feature added or
   changed.
3. It drives the running app in a **real browser** as ~20 realistic personas (a mix of
   expert and naive users) and records every problem, error, and confusion with repro
   steps.
4. Remediate per the **findings triage rule** (Phase 6): feature-caused → fix in this
   branch, looping up to 3 passes or until a pass yields no complaints, each fix through
   the verification ladder (Phase 4); **pre-existing** defects and legacy-flow confusion →
   record and report in the PR, don't fix here without opt-in. Fixes outside the approved
   file set pause for confirmation.
5. Record the persona findings + remediation in the provenance log; anything observed but
   deliberately not fixed is called out explicitly in the PR description. The
   `docs/USERS.md` file the skill writes does **not** ship in the feature PR unless the
   user wants it.

**Skip this phase** (and say so in the PR description) when the feature has no surface a
browser can drive.

---

## Phase 8 — Final verification sweep

Hardening and persona remediation changed code **after** the per-stage gates ran, so
before assembling the PR, run the **full verification ladder (G1–G8) one final time over
the finished feature** — including the real CI dry-run:

1. **Refresh the base first:** fetch and rebase/merge the latest default branch — main
   moved while the pipeline ran. Resolve conflicts through the normal repair loop, so the
   green sweep certifies the state that will actually merge, not a stale one.
2. **Re-approve scope growth:** if Phases 6–7 grew the touched-file set beyond the
   approved Phase 2 plan, present the delta for re-approval before sweeping.
3. Run the whole ladder in one uninterrupted sweep; any failure goes through the normal
   repair loop (Phase 4), never forward-patched.
4. **Spec-faithfulness judge (eval J3):** a fresh-context subagent grades the final diff
   against the typed spec — every criterion met with cited file:line evidence, every
   invariant backed by a committed test, every unattributable hunk flagged as scope creep
   (rubric in `references/evals.md`). An `unmet` criterion goes through the repair loop —
   then **re-run the sweep (step 3) and re-judge**; scope-creep files are demoted to
   review-closely.
5. **Adversarial reviewer (eval J4):** one fresh-context hostile pass over the top ≤3
   review-closely files (skip if none); findings triage per Phase 6's rule.
6. Assemble the PR only from a state where the entire ladder is green in that single
   sweep — this final gate log is the one that ships in the PR description.
7. Record the sweep results in the provenance log alongside the per-stage gate history.

---

## Phase 9 — Assemble the reviewable PR

Produce output a senior engineer can **review rather than rewrite**:

- A **non-default feature branch** with **clean, conventional commits** (one per logical stage
  is a good default). **Push the branch and open the PR** — this is the factory's normal output.
  Never commit straight to the default branch, and **never merge**: opening the PR is the
  factory's job, merging is the human's.
- **Speak the team's dialect:** when the repo has its own PR template, commit-message style,
  or branch-naming convention (detected in Phase 0), use *theirs* — merge the factory's
  provenance/confidence/gate sections into that structure rather than replacing it. A PR
  that ignores the team's required checklist is friction at best, bot-closed at worst.
- A **PR description** (`references/pr-template.md`) containing: what was built and why; the
  per-stage rationale with **exemplar citations**; the verification results (which gates ran,
  what passed, any repairs); a **confidence map** that routes review; and the list of
  **modified shared files with their known consumers** (from the Phase 1 blast-radius
  artifact) and the CODEOWNERS/teams implicated.
- **Confidence routing is the trust mechanism:** score each file from exemplar match × gate
  results × repair attempts. Tag the strong, first-try-green files "spot-check" and the
  weak/repaired/sensitive ones "review closely." A file whose gates were **vacuously passed**
  (its diff executed under no meaningful assertion — see the ladder) can never be tagged
  "spot-check," and the map says so. Explicitly tell the reviewer *which few files* deserve
  scrutiny — the point is to move them from "read every line" to "review the architecture
  and the flagged spots."
- A short **provenance** summary: profile/exemplars used, the plan, the gate log, the
  **spec-coverage** result (criteria met/partial/unmet), and the **run-record id**.
- **Finalize the run record** (`references/run-record.schema.json`): confidence map, judge
  scores, findings by triage bucket, authored files/hunks — the raw material for the next
  run's retrospective and for `/factory eval`.

---

## Failure recovery & escalation

When a stage can't pass after its repair budget:
1. **Contain the blast radius** — block only the stages that depend on the failed one; keep
   independent branches' results.
2. **Escalate with full context** — show the failing artifact, the exact gate output, the
   exemplar used, and the diffs across repair attempts. A localized, explainable failure
   ("this stage failed this named gate, here's the output") is the whole point.
3. **Offer the human the controls** — edit the spec, pick a better exemplar, hand-fix the
   artifact (downstream consumes the edit), or re-run the stage. Everything is resumable.
4. **Never silently ship broken downstream code.** If the user wants a partial result, stub
   the failed stage with an explicit `TODO`/FIXME marker and a red note in the PR description.

## Human interface throughout

Surface, at each meaningful step: the inputs and **cited** retrieved context, the artifact
(as a diff), the gate results (with real command output, not "looks good"), and a one-line
rationale. The human can intervene at any stage. The plan-approval gate and the final human
merge are non-negotiable.

## References
- `references/feature-spec.schema.json` — the typed feature spec to normalize a brief into.
- `references/verification-ladder.md` — the gate ladder in detail, with what each gate checks.
- `references/pr-template.md` — the PR description / confidence-map format.
- `references/knowledge-index.md` — when/how to add a semantic (vector) index for disparate
  sources (many repos + cross-org documents) without hurting code-grounding precision.
- `references/design-mode.md` — for designing/documenting a software factory for an org.
- `references/evals.md` — the eval layer: in-run judges, the run-record ledger,
  `/factory eval` calibration mode, and the feedback loop that updates the called skills.
- `references/run-record.schema.json` — the typed per-run ledger schema.
- `references/learned-rules.md` — append-only rules accrued by the feedback loop; loaded
  at Phase 0.
