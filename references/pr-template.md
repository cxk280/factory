# PR description template

Fill and write to the PR body (or a `PR.md` if not opening a remote PR). Goal: a senior
engineer reviews **architecture + the flagged files**, not every line.

**If the repo has its own PR template** (`.github/PULL_REQUEST_TEMPLATE.md`, detected in
Phase 0), the team's template wins: fill it as the team expects (required checklists,
ticket links), and **merge the sections below into that structure** rather than replacing
it. The factory speaks the team's dialect.

```markdown
# <type>(<scope>): <feature summary>

Generated via the factory from the <product/team> brief. <One sentence on what it does.>

## What & why (per stage)
- **<stage>** — <what was built>; patterned on `<exemplar path>`; <key decisions, e.g. "gated
  behind <permission>", "audited on mutation", "sensitive field stored as a reference only">.
- ... (one bullet per stage)

## Verification
- Gates run: G1–G<n>. Result: <all green | list failures>.
- Real CI dry-run: <passed | n/a> (ran `<the CI commands>` locally before opening).
- Repairs: <none | "<stage> required N repair(s): <one-line reason>">.
- Spec coverage: <N criteria met / M partial / K unmet, with file:line evidence pointers;
  scope-creep hunks: none | list>.

## Confidence map (review routing)
- 🟢 spot-check: <files that were first-try-green on strong exemplars>
- 🟡 review closely: <repaired files, sensitive-data paths, weak/cold-start exemplars,
  vacuously-passed files (diff executed under no meaningful assertion — never 🟢)> — and why

## Blast radius
- Modified shared files/symbols/schemas and their **known consumers** (from the Phase 1
  scan): <list>. CODEOWNERS / teams implicated: <list>.
- Pre-existing defects found in Phases 6–7 but **not** fixed here: <list with repro steps,
  follow-up offered>.

## Provenance
- Exemplars used: <paths>. Plan: <stage list / id>. Gate log: <where to find it>.
- Run record: <run-record id> (ledger at `~/.claude/factory/runs/<repo-slug>/`).
- <If sensitive data:> security/compliance gates operationalize policy; they do not replace a
  human security sign-off.
```

## Commits

Prefer one clean, conventional commit per logical stage (`feat(...)`, `test(...)`, etc.) so
the diff reads stage-by-stage. Work on a **non-default feature branch**, **push it, and open
the PR** — that is the factory's normal output. Never commit to the default branch, and
**never merge**: merging is the human's role. (Open as a draft PR if the user asked for that.)
