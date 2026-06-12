# /factory skill map — interactive D3 visualization

An interactive, single-page D3.js diagram of the current state of the **`/factory` skill**
(`~/.claude/skills/factory/` — SKILL.md + 8 references), showing how all of its parts
interact: the P0–P9 pipeline, the typed artifacts flowing between phases, the per-stage
generate→verify→repair loop, the G1–G8 verification ladder, the J1–J4 judge layer, the
human touchpoints, confidence routing, the delegated skills, and the run-record /
`/factory eval` learning loop that feeds improvements back into Phase 0 of the next run.

Dark "mission control" aesthetic: layered gradients and ambient glows over a dot grid,
glassy color-coded cards, animated particles flowing along the pipeline and the learning
loop, staggered entrance animation, per-layer hover glow, and a glass detail panel.
Typography is vendored Inter + JetBrains Mono.

![screenshot](./screenshot.png)

## Run it

```sh
open index.html        # fully self-contained — D3 and fonts are vendored, no network needed
```

## How to read it

- **Top amber band** — the five places a human decides (plan approval and the merge are
  non-negotiable).
- **Blue lane** — the pipeline, left to right. The pills hanging under the lane are the
  **typed artifacts** each phase hands the next (invariant ②).
- **Center** — the per-stage loop sits directly above the verification ladder it calls;
  green edges show P6/P7 fixes and P8's final sweep all returning to the same ladder.
- **Purple** — judges are advisory: they route review attention, never gate.
- **Teal (bottom)** — the learning loop: every run's ledger → `/factory eval` → updates
  to the skill files → loaded at the next run's Phase 0.
- **Hover** any node to trace its connections; **click** for the full explanation with a
  pointer to the source file. Wheel/drag to zoom/pan; "reset view" restores.

## Files

| File | Contains |
|---|---|
| `index.html` | Page shell, styles, header/legend, detail panel. |
| `data.js` | All nodes, edges, and detail-panel text (hand-positioned layout). |
| `app.js` | D3 rendering, hover-highlighting, click-to-detail, zoom/pan. |
| `vendor/d3.v7.min.js` | Vendored D3 v7.9.0 (offline). |
| `vendor/fonts/` | Vendored Inter (400–800) + JetBrains Mono (500/700) woff2. |

The diagram reflects the skill as of 2026-06-11; if SKILL.md or the references change,
update `data.js` (node `details` cite their source file to make that easy).
