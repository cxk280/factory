# /factory

A [Claude Code](https://claude.com/claude-code) skill that turns a high-level feature
spec — or a short natural-language brief — into a **deployable, reviewable pull request
across the full stack, in the target codebase's own style**, with verification built into
every stage, full provenance, and a human in the loop on every merge.

The hard problem isn't generating code. It's generating **the right code, in the right
place, in the right style, with the right dependencies** — such that a senior engineer can
trust it without re-reading every line. `/factory` treats a feature like a **compiler
pipeline, not a committee of agents**: a compiled task DAG, exemplar-grounded generation,
verification gates with repair loops, typed artifacts between stages, and confidence
routing that tells the reviewer which few files actually deserve scrutiny.

> **It opens the PR; it never merges.** Plan approval and the final merge are always yours.

## What it does

```
P0 intake → P1 codebase intelligence → P2 compile + approve plan → P3 generate (grounded)
  → P4 verify ladder + repair → P5 security/compliance → P6 harden → P7 persona-test
  → P8 final sweep → P9 assemble reviewable PR
```

- **Compiles the plan** from a known feature *pattern* (Entity/CRUD+UI, Integration,
  Workflow, Analytics, Generic) into a fixed, typed DAG of stages — it doesn't improvise
  the decomposition.
- **Grounds every token in your repo's own code.** Before generating, it retrieves the
  repo's best current *exemplar* of the thing it's about to write and patterns on it, so
  output looks like a teammate wrote it.
- **Verifies inside each stage with your repo's actual tools** — your linters,
  type-checkers, and tests, run for real — with a bounded, evidence-driven repair loop.
- **Earns autonomy with provenance.** Every generated unit traces to an exemplar + a
  rationale + a verification result, and a confidence score routes human attention.

It also has two side modes:

- **`/factory design`** — architect/document a software factory for an org rather than run
  it on one feature (see [`references/design-mode.md`](references/design-mode.md)).
- **`/factory eval`** — report calibration from past run records and feed improvements back
  into the skill (see [`references/evals.md`](references/evals.md)).

Read the full pipeline in [`SKILL.md`](SKILL.md).

## Install

Claude Code loads personal skills from `~/.claude/skills/<name>/`. Install `/factory` by
cloning this repo into that location (or symlinking it):

```sh
# Option A — clone directly as the skill directory
git clone https://github.com/cxk280/factory.git ~/.claude/skills/factory

# Option B — clone anywhere, then symlink (keeps the repo where you like it)
git clone https://github.com/cxk280/factory.git
ln -s "$(pwd)/factory" ~/.claude/skills/factory
```

Or run the included helper from a clone:

```sh
./install.sh        # symlinks this checkout into ~/.claude/skills/factory
```

Then start (or restart) Claude Code and type `/factory`.

> Run records are written to `~/.claude/factory/runs/<repo-slug>/` at runtime; the
> directory is created on first use.

## Usage

From inside a target repository:

```
/factory  Add a "saved searches" feature: users can name and store a search query,
          list them, and re-run one. CRUD + a small management UI.
```

`/factory` inventories what it can detect (the repo, its verification commands, its PR
template and branch-naming conventions), asks only for the genuinely missing essentials in
one batched prompt, compiles a plan, and **pauses for your approval before writing any
code**. From there it generates stage by stage, verifies each against your real toolchain,
hardens and persona-tests the result, runs a final green sweep against a freshly-rebased
base, and opens a PR whose description routes your review to the files that need it.

It composes with a few other skills when present — [`/edge-cases`](SKILL.md) for hardening
and `/user-personas-testing` for live-browser validation — and degrades gracefully when
they aren't installed.

## Visualization

[`viz/`](viz/) is a self-contained, offline D3.js map of the skill itself — the P0–P9
pipeline, the typed artifacts flowing between phases, the G1–G8 verification ladder, the
judge layer, the human touchpoints, and the eval/learning loop. Open it in a browser:

```sh
open viz/index.html     # D3 and fonts are vendored — no network needed
```

![skill map](viz/screenshot.png)

## Repo layout

| Path | Contains |
|---|---|
| [`SKILL.md`](SKILL.md) | The skill: the five invariants and the P0–P9 pipeline. |
| [`references/`](references/) | Schemas and deep-dives the skill loads on demand — the typed feature spec, the verification ladder, the PR template, the knowledge-index guidance, design mode, the eval layer, the run-record schema, and the auto-maintained learned rules. |
| [`viz/`](viz/) | The interactive D3 skill map (self-contained). |

## Third-party assets

The visualization vendors, for offline use:
[D3 v7](https://github.com/d3/d3) (ISC), [Inter](https://github.com/rsms/inter) (OFL-1.1),
and [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) (OFL-1.1). Each remains
under its own license.

## License

MIT — see [`LICENSE`](LICENSE).
