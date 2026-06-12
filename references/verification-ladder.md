# Verification ladder

Run after every stage, cheapest first, stop at the first failure. A stage is "done" only
when its gates pass. Always run the project's **real** tooling via the shell — never assert a
gate passed without executing it and seeing the result.

| Gate | Checks | How to run | Catches |
|---|---|---|---|
| **G1 Syntactic** | The output parses. | Language parser / a quick build; for generated text, structural sanity. | Malformed output before it propagates. |
| **G2 Type + lint + format** | Type-safe and house-formatted. | The repo's own type-checker, linter, formatter (detected in Phase 0). | "Compiles but wrong style"; type errors. |
| **G3 Contract conformance** | **Bidirectional.** Forward: references only things that exist, and matches the upstream artifact (e.g. frontend calls only routes the api stage exposed; the data access matches the schema delta). Reverse: every *pre-existing* consumer of a modified symbol/schema/endpoint (from the Phase 1 blast-radius artifact) still type-checks/passes against the modified shape. | Schema validation + cross-check against the prior stage's emitted artifact; re-check the blast-radius consumer list. | Integration mismatches between stages; breaking hidden consumers of modified code. |
| **G4 Pattern + design conformance** | Matches the retrieved exemplar's structure: right helpers imported, right file location, right naming, required cross-cutting calls present (audit/auth/logging when the spec demands them). Plus SOLID conformance and **diff minimality** (see below). | Rule checks (deterministic) + the **banded exemplar-conformance judge** (J2 in `references/evals.md`) — advisory, folds into confidence as the `exemplar_match` term; do not hard-block solely on judgment. | "Compiles but a stranger wrote it"; designs that fight the repo's architecture; diff churn that conflicts with in-flight work. |
| **G5 Functional + property checks** | Generated tests pass, AND the spec's invariants hold as executable checks, AND modified legacy paths are covered by characterization tests (see below). | Run the test suite; add property checks derived from the spec and characterization tests for touched-but-untested code (see below). | The gap between "compiles" and "correct"; silent regressions in untested legacy paths. |
| **G6 Integration** | The pieces work together (migration applies; endpoints respond; the suite passes against a real stack). | The repo's integration tests in a disposable environment. | Cross-component breakage. |
| **G7 Security / compliance** | No secrets in the diff; sensitive fields never serialized/logged; authorization actually enforced; migrations additive + reversible **and online-safe**: no lock-taking ops on large tables (indexes concurrent, no implicit rewrites, constraints NOT VALID→validate), backfills as separate batched resumable steps, expand/contract sequencing safe for mixed-version deploy windows and rollback. | Secret scan; trace sensitive fields; check every entry point is gated; classify each schema op for online safety against production-scale data, not the disposable G6 database. **Blocking** when data is regulated. | Leaks, auth bypass, data-loss migrations, lock storms and table rewrites on live data. |
| **G8 CI dry-run** | The project's actual CI would pass. | Run the real CI workflow / the exact commands CI runs, locally before opening a PR. | Anything CI would reject — the literal predictor of a clean PR. |

## G4 design conformance: SOLID checks

Alongside exemplar match, G4 verifies the generated code respects the repo's architecture
(the rules are spelled out in SKILL.md Phase 3 "Design rules while generating"):

- New behavior arrived through the repo's **extension surfaces** (registry, plugin map,
  Protocol/ABC implementation) — existing orchestrators/dispatchers/consumers were not
  edited just to accommodate it. If they were, flag it: either the abstraction needs fixing
  (escalate to the human) or the generation took a shortcut (repair).
- Concretes (vendor SDKs, specific clients) are named **only at the composition root**; core
  modules depend on abstractions. Mechanically checkable with a grep when the repo has such
  a rule.
- Implemented interfaces are honored in full (substitutable), and any newly introduced
  interface is minimal — no speculative methods.
- Generated tests use the repo's **test doubles/fixtures** rather than live network calls.

The mechanical parts (greps, "which files changed vs. which should have") are deterministic;
the judgment parts fold into confidence like the rest of G4.

## G4 diff minimality (deterministic)

No changed lines outside the feature's intent:

- Format only the lines/files the diff touches, matching the repo's **enforced** policy
  (what CI actually checks), not its aspirational one — never reformat a whole
  previously-unformatted file (a merge-conflict grenade for every in-flight branch).
- No drive-by refactors, renames, or cleanups outside the approved plan's file set.
- Lockfile and codegen churn must correspond **one-to-one** to a dependency or schema change
  declared in the approved Phase 2 plan; unexplained regenerated output is a gate failure.

## G5 brownfield: characterization tests and vacuous passes

- **Characterization first.** Before modifying an existing code path that lacks meaningful
  tests, capture its *current* behavior as characterization tests. They ship with the PR —
  the regression definition for legacy code the feature touched.
- **Vacuity flag.** After G5/G6, mark any changed file whose diff executed under **no
  meaningful assertion** as *vacuously passed*. A vacuous pass is not evidence: it caps that
  file's confidence at "review closely" (see the confidence score below) so low-coverage
  repos can't launder risk into "spot-check."

## Closing "compiles vs. correct": property checks from the spec

For each invariant in the spec (and each implied by the pattern), generate an executable
check and run it in G5. Generic examples — adapt to the domain:

- **Authorization:** a request lacking the required permission is rejected with the project's
  unauthorized status.
- **Auditability:** every mutation writes the expected audit record.
- **Sensitivity:** a field marked `sensitive` never appears in any response body or log; it is
  never persisted in the clear.
- **Uniqueness / cardinality:** an invariant like "at most one default per owner" holds after
  concurrent or repeated mutations.
- **Idempotency / retries** (integration pattern): replaying the same event produces one effect.
- **State legality** (workflow pattern): illegal transitions are rejected.
- **Aggregation correctness** (analytics pattern): totals reconcile against a known fixture.

These ship as committed regression tests, so "correct" stays defined in CI, not just at
generation time.

## Repair loop

On any gate failure: feed the **actual** failing output (compiler/linter/test text + the
current diff) back into a regeneration of that stage. Budget ~3 attempts. If still failing,
swap to an alternate exemplar or widen retrieved context once, then retry. If it still can't
pass, escalate (see SKILL.md "Failure recovery & escalation") — contain the blast radius,
surface the failure with full context, never silently ship broken downstream code.
Regeneration **never overwrites human hand-edits** — apply repairs to a hand-edited artifact
as deltas, or escalate.

**Flake protocol (brownfield).** Repairs only fire on deterministic failures that are
**absent from the Phase 0 baseline**:
- A failure that already exists at baseline is the repo's, not yours — record it, gate on
  "no worse than baseline," and spend no repair attempt.
- On a test failure, first re-run the failing test once **with no changes**; if it flips,
  it's flaky — record it, exclude it from gating (noted in the PR), and spend no repair
  attempt. Regenerating correct code in response to noise is churn, not repair.
- Where the repo has affected-scope tooling (nx/turbo/bazel `affected`, test selectors), use
  it for per-stage gates; reserve the full suite for G8 and the Phase 8 final sweep.
- **Judge-opinion scores never consume repair attempts** (see `references/evals.md`): only
  gate failures and spec-text-anchored `unmet` criteria are repair-eligible.

## Confidence score (drives review routing)

Per file: `confidence ≈ exemplar_match × gate_pass_rate × (1 − repair_penalty·repair_attempts)`.
- `exemplar_match` is **measured**, not asserted: it is the banded composite from the
  exemplar-conformance judge (J2 in `references/evals.md`).
- A **vacuously passed** gate (see G5 brownfield above) contributes nothing to
  `gate_pass_rate` — passing zero meaningful assertions is not evidence.
- High + first-try-green + strong exemplar → **spot-check**.
- Repaired multiple times, weak/cold-start exemplar, touches sensitive data, **any vacuous
  pass**, or **scope-creep hunks** flagged by the spec-faithfulness judge → **review
  closely** (a vacuous or scope-creep file can never be "spot-check").
Every term is persisted to the run record (`references/run-record.schema.json`) so
`/factory eval` can check the routing against post-merge outcomes. Report this map in the
PR so the reviewer's attention follows the risk.

### Tunables (auto-adjusted by the /factory eval feedback loop)

Named knobs the calibration loop may adjust — change values here, with provenance in
`references/learned-rules.md`'s changelog; never change the formula's structure
automatically.

| Knob | Default | Meaning |
|---|---|---|
| `repair_penalty` | 0.25 | Confidence reduction per repair attempt. |
| `cold_start_cap` | 0.33 | Max `exemplar_match` for a slot with no real exemplar. |
| `vacuity_discount` | 0 | What a vacuously-passed gate contributes to `gate_pass_rate`. |
| `defect_window_weeks` | 4 | Post-merge window for defect attribution. |
