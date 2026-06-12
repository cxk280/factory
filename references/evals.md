# Evals — measuring the factory, and feeding what it learns back into the skills

**Gates decide whether the change ships; evals measure whether the factory is working.**
No eval hard-blocks a run. Judge scores route human review attention; the single exception
is a spec-faithfulness `unmet` (anchored to the spec's own text, not opinion), which enters
the normal repair loop because a missing acceptance criterion is a defect, not a judgment.

## Anti-gaming rules (the generator and judge share a model)

1. **Artifact-only judging.** Every judge is a fresh-context subagent given artifacts
   (spec, diff, exemplar) — never the generation transcript or rationales. Self-
   justification cannot leak into the verdict.
2. **Evidence required by default.** "Met" requires a quoted `file:line`; "conforms"
   requires a named placement/helper fact. Unverifiable approval defaults to the negative
   band. Sycophancy becomes checkable claims.
3. **No repair loops on opinion scores.** Conformance and critique scores adjust routing
   only. Regenerating until a judge is happy is Goodharting. Only spec-text-anchored
   `unmet` findings consume repair attempts.
4. **Judge calibration is the backstop.** Eval mode (below) checks whether judge optimism
   predicted outcomes; rubrics that don't predict get tightened by the feedback loop.

## The run-record ledger (foundation)

One JSON record per run at `~/.claude/factory/runs/<repo-slug>/<date>-<branch>.json`
(repo-slug from the remote URL or path). **Outside the repo, deliberately** — an in-repo
ledger would pollute the PR and trip G4 diff-minimality. The PR description cites the
run-record id so the two are linkable.

Schema: `references/run-record.schema.json`. Lifecycle: opened in Phase 0 (with
`skill_version` = hash of SKILL.md + all references, e.g.
`cat SKILL.md references/*.md references/*.json | shasum -a 256 | cut -c1-12`), appended
per stage/phase as values become known, finalized at Phase 9. The orchestrator already
knows every recorded value — this is persistence, not new work.

## In-run judges

All judges: fresh-context subagent, artifact-only inputs, coarse scoring bands
(`1.0 / 0.67 / 0.33 / 0` — LLM judges are not reliably granular; coarse bands keep
small-N calibration tables legible). Scores and evidence go in the ledger.

### J1 — Plan-quality critique (Phase 2, before approval)
- **Input:** the typed spec, the compiled plan, a short Product Profile summary.
- **Persona:** skeptical staff engineer. Output **2–5 concrete critiques max**, each
  tagged: completeness (a stage the pattern implies but the plan lacks) · blast-radius
  honesty (file list vs. what the spec implies) · exemplar appropriateness (especially
  contested ones) · migration-safety call-outs present · ambiguities not yet surfaced.
- **Routing:** the orchestrator accepts/rejects each critique with a one-line reason and
  **appends both critiques and dispositions to the plan shown to the human** — the human
  sees the dissent even when the orchestrator rejects it.

### J2 — Exemplar-conformance judge (G4, per stage)
This *is* the G4 "judgment read," formalized. It produces the `exemplar_match` term of
the confidence formula — previously asserted, now measured.
- **Input:** the cited exemplar file(s), the generated file(s), the Phase 1
  placement/naming conventions. Nothing else.
- **Rubric, one band + one sentence of evidence per dimension:** placement · naming ·
  helper/wrapper usage (calls the repo's auth/audit/logging clients, not raw equivalents)
  · structural mirroring · idiom (error handling, logging style) · test style vs. the
  repo's doubles/fixtures. Composite = mean band.
- **Routing:** composite becomes `exemplar_match` for that stage's files. Cold-start /
  no-exemplar slots cap at 0.33 (matches the skill's LOW-confidence rule). **A low score
  never triggers regeneration** — it lowers confidence and routing only.

### J3 — Spec-faithfulness judge (Phase 8, after the final green sweep)
The eval most orthogonal to the gates: gates verify the code *works*; this verifies the
code *is the feature*. Runs on the only artifact that has the whole change: the final diff.
- **Input:** the typed spec (criteria + invariants) and `git diff <merge-base>..HEAD`. Never
  the generation conversation.
- **Per criterion/invariant:** `met / partial / unmet`. `met` **requires quoting the
  implementing file:line**; for each invariant, cite the committed test that would fail if
  it were violated. A judge that cannot cite evidence scores `unmet`.
- **Reverse direction:** every diff hunk not traceable to any criterion → a **scope-creep**
  item.
- **Routing:** coverage + scope-creep go in the ledger and the PR "Spec coverage" line.
  Files with unattributed hunks are demoted to review-closely. An `unmet` criterion goes
  through the normal repair loop (then re-judge).

### J4 — Adversarial reviewer (Phase 8, after the confidence map; capped)
- **Scope:** the top **≤3 review-closely** files only. Skip when none exist.
- **Input per file:** its diff, its exemplar, the relevant spec slice.
- **Persona:** hostile senior reviewer hunting code-review-shaped defects — wrong
  abstraction, misleading naming, contract subtleties, "correct but a trap for the next
  editor." (Distinct from /edge-cases, which enumerates runtime behavior.)
- **Routing:** findings triage exactly per Phase 6's rule — feature-caused → fix via the
  ladder; pre-existing → record and report in the PR.

## Pre-flight retrospective (Phase 0; closes the loop on past runs)

When run records exist for this repo with no `post_merge` block and a merged PR:
1. **Defect attribution:** `git log --since=<merge date>` over the run's factory-authored
   files; flag fix/revert/bug commits touching factory-authored hunks within **4 weeks**.
2. **Review attention:** `gh pr view <pr> --comments` (or `gh api`) → comments per file.
3. Write `post_merge` into the old record: defects, comments per file, and **whether each
   landed in a review-closely or spot-check file** — the raw material for calibration.

## `/factory eval` mode (on demand — replaces Phases 1–9, like design mode)

Reads ledgers + git/gh only; produces a markdown report of counts and tables — no
statistics theater at solo-user N; frame everything as directional.

1. **Confidence calibration table (headline):** per tag (spot-check / review-closely), the
   fraction of files with post-merge defects or review comments. Calibrated ⇔ problems
   concentrate in review-closely. **A defect in a spot-check file is a routing failure** —
   name it and propose a specific tunable adjustment.
2. **First-try-G8 pass rate** over time (the "would their CI have passed unassisted" metric).
3. **Repair distribution by gate × stage** — where first attempts are weakest (e.g. "G3
   failures dominate" indicts Phase 1 artifact quality, not generation).
4. **Judge calibration:** did runs the spec-faithfulness judge scored "all met" attract
   missed-requirement follow-up commits? Did low-conformance files draw more review
   comments than high? Optimism that doesn't predict outcomes → tighten that rubric.
5. **Hygiene:** vacuous-pass frequency, phase-skip frequency, edge-case/persona finding
   yield per run (is Phase 6/7 still earning its cost in this repo?).
6. All of the above **segmented by `skill_version`** — this is the regression detector for
   skill changes, including the feedback loop's own updates.
7. End with the **feedback-loop pass** (below).

## Feedback loop — auto-updating the called skills from eval findings

Runs only as the final step of `/factory eval`, never mid-feature-run. Three permitted
update classes, **auto-applied when the evidence threshold is met**:

1. **Tunable parameters.** The confidence formula's knobs live in the named **Tunables**
   block in `references/verification-ladder.md`. A calibration failure proposes a specific
   adjustment (raise repair penalty, lower cold-start cap, deepen vacuity discount) —
   eval mode applies it.
2. **Learned rules (append-only).** A recurring, nameable failure pattern becomes a rule
   appended to the owning skill's learned-rules surface, tagged with the phase it applies
   to, motivating run ids, and date:
   - factory rules → `references/learned-rules.md` (loaded at Phase 0; each phase consults
     rules tagged for it);
   - /edge-cases or /user-personas-testing rules → the "Learned rules" section at the end
     of that skill's own SKILL.md (route by which skill's behavior caused the finding —
     e.g. persona-finding noise → user-personas-testing).
3. **Rubric tightening.** Judge-calibration failures tighten the corresponding rubric in
   this file.

**Guardrails:**
- **Evidence threshold:** recur across **≥2 runs**, OR a single hard routing failure
  (defect in a spot-check file). One-off observations are logged as *candidates* in
  learned-rules.md, not applied.
- **Core prose is off-limits.** Structural changes (new steps, reordering, gate semantics)
  are **proposed to the human** in the eval report, never auto-applied.
- **Changelog + provenance:** every applied update appends to the changelog in
  learned-rules.md: date, evidence (run ids + finding), exact change, expected effect.
- **Self-measurement:** every update changes `skill_version`; the next eval compares
  before/after and flags any update correlated with degradation, **proposing** a revert
  (never auto-reverting — no thrashing).
- **Consolidation:** past ~15 active rules per skill, propose (to the human) folding
  stable rules into core prose and pruning superseded ones.
