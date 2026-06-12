// data.js — the /factory skill map: every node, edge, and detail text.
// Layout is hand-positioned (not force-directed) so the picture is stable and
// reads top-to-bottom: human band → pipeline → mechanisms → learning loop.
// Source of truth: ~/.claude/skills/factory/ (SKILL.md + references/).

const W = 1660, H = 772;

// ---- palette (one hue per layer, tuned for the dark canvas) ----
const C = {
  pipeline: "#60a5fa", // blue — the phase pipeline
  gate:     "#34d399", // green — verification gates
  judge:    "#a78bfa", // violet — advisory judges
  human:    "#fbbf24", // amber — human touchpoints
  learn:    "#2dd4bf", // teal — ledger + learning loop
  skill:    "#f472b6", // pink — delegated external skills
  neutral:  "#94a3b8", // slate — files / modes
  ink:      "#eaf0fc", // titles on dark cards
  edge:     "#64748b",
};

// ---- nodes ----
// kind: entry | phase | container | gate | judge | loopchip | surfacechip |
//        card | cyl | badge | humanband | humanchip
const NODES = [
  // ---------- human band ----------
  { id:"humanband", kind:"humanband", x:24, y:12, w:1606, h:48,
    title:"HUMAN IN\nTHE LOOP",
    details:`<p>The factory <b>earns</b> autonomy; it never assumes it. A human approves the plan before any code is generated, handles escalations, re-approves scope growth, and — always — performs the merge. The plan-approval gate and the human merge are explicitly non-negotiable.</p>`,
    src:"SKILL.md — “Human interface throughout”" },
  { id:"hIntake", kind:"humanchip", x:206, y:21, w:118, h:30, title:"answers only gaps",
    details:`<p><b>Phase 0 — adaptive intake.</b> The skill inventories what it already knows (conversation, open files, cwd) and asks — in one batched set — only for what is genuinely missing: the feature, the repo, verification commands, sensitive-data handling, output scope, rollout posture. Inferred answers are stated as assumptions, then echoed back for confirmation.</p><p>It also <b>stops and asks</b> if the working tree is dirty (clean-start invariant) — never branches with someone's uncommitted work aboard.</p>`,
    src:"SKILL.md — Phase 0" },
  { id:"hApprove", kind:"humanchip", x:516, y:21, w:136, h:30, title:"approves the plan",
    details:`<p><b>The cheapest place to correct a wrong decision.</b> The Phase 2 plan — stages, order, files touched, every brownfield-risky decision as its own line item, plus the J1 critiques <i>and</i> their dispositions — pauses for explicit approval. Not one file is generated until the human signs off (or has clearly pre-authorized autonomy).</p>`,
    src:"SKILL.md — Phase 2, step 5" },
  { id:"hEscalate", kind:"humanchip", x:676, y:21, w:136, h:30, title:"handles escalations",
    details:`<p>When a stage can't pass after its repair budget: <b>contain</b> (block only dependent stages), then <b>escalate with full context</b> — the failing artifact, the exact gate output, the exemplar used, the diffs across repair attempts.</p><p>The human gets real controls: edit the spec, pick a better exemplar, hand-fix the artifact (downstream consumes the edit), or re-run the stage. Everything is resumable, and broken downstream code is never silently shipped (explicit TODO stub + red note in the PR at worst).</p>`,
    src:"SKILL.md — “Failure recovery & escalation”" },
  { id:"hScope", kind:"humanchip", x:1300, y:21, w:168, h:30, title:"re-approves scope growth",
    details:`<p>Phases 6–7 (edge-case fixes, persona remediation) can grow the touched-file set beyond the approved plan. Before the final sweep, the <b>delta is presented for re-approval</b>. Mid-run, any fix that must touch a file outside the approved set pauses for confirmation too.</p>`,
    src:"SKILL.md — Phase 8, step 2" },
  { id:"hMerge", kind:"humanchip", x:1478, y:21, w:140, h:30, title:"reviews & MERGES",
    details:`<p>The factory pushes the branch and <b>opens</b> the PR — that is its normal output. It <b>never merges</b>; merging is permanently the human's role. The PR is built to be <i>reviewed rather than rewritten</i>: the confidence map tells the reviewer which few files deserve scrutiny, moving them from “read every line” to “review the architecture and the flagged spots.”</p>`,
    src:"SKILL.md — Phase 9" },

  // ---------- pipeline lane ----------
  { id:"entry", kind:"entry", x:24, y:100, w:140, h:80, title:"/factory",
    sub:["3 modes:", "run · design · eval"],
    details:`<p>One skill, three modes:</p><ul><li><b>Feature run</b> (default) — Phases 0–9: spec → verified, reviewable PR. The main pipeline shown here.</li><li><b>/factory design</b> — architect & document a software factory for an org (gray card, left). Produces a proposal, not a PR.</li><li><b>/factory eval</b> — calibration mode (teal node, bottom). Reads past run records, reports whether the factory is working, and feeds improvements back into the skill files.</li></ul><p>Explicitly <i>not</i> for quick single-file edits. Framing: treat a feature like a <b>compiler pipeline, not a committee of agents</b> — deterministic orchestration, bounded nondeterminism inside stages.</p>`,
    src:"SKILL.md — frontmatter + intro" },

  { id:"p0", kind:"phase", x:190, y:90, w:148, h:96, num:"P0", title:"Intake & pre-flight",
    sub:["brief → typed spec","baseline ladder run","ledger opens · rules load"],
    details:`<p><b>Adaptive intake:</b> resolve everything resolvable (repo detection, verification commands from package.json/Makefile/CI, PR conventions from .github/ and git log) and ask only for true gaps. The brief is normalized into a <b>typed spec</b> (feature-spec.schema.json) and inferred decisions are echoed back.</p><p><b>Brownfield pre-flight:</b></p><ul><li><b>Clean-start invariant</b> — dirty tree ⇒ stop and ask; branch from freshly-fetched default.</li><li><b>Baseline ladder run</b> on the untouched repo — every later gate means “no worse than baseline,” and repairs never fire on pre-existing failures.</li><li><b>Retrospective</b> — close out past runs' records (post_merge defect attribution).</li><li><b>Ledger opens</b>, stamped with skill_version; <b>learned-rules.md loads</b> — each phase applies its tagged rules.</li></ul><p>The feature is classified into a <b>pattern</b> (Entity/CRUD · Integration · Workflow · Analytics · Generic), which implies the default stage DAG.</p>`,
    src:"SKILL.md — Phase 0" },
  { id:"p1", kind:"phase", x:350, y:90, w:148, h:96, num:"P1", title:"Repo intelligence",
    sub:["exemplars · contracts","blast radius · extension","surfaces · conventions"], inv:"③",
    details:`<p>Builds the in-context <b>Product Profile</b> — what makes output look native (invariant ③: ground every token in the team's own code):</p><ul><li><b>Exemplars (the centerpiece)</b> — for each stage, the repo's best current instance of that thing: recent, CI-passing, low-churn, reviewed. Read in full; these are the few-shot templates. Conflicting conventions ⇒ check deprecation signals, pick a provisional winner, carry the contest into the plan for confirmation.</li><li><b>Contracts / join points</b> — live schema, API definitions, flag & permission registries, the helper wrappers (auth, audit, logging, secrets) the feature must call.</li><li><b>Blast radius</b> — for every existing symbol the feature <i>modifies</i>, enumerate consumers; ask once about consumers invisible to the repo. Becomes a typed artifact for P2 and gate G3.</li><li><b>Extension surfaces</b> — registries, plugin maps, DI wiring: where the repo intends new behavior to plug in.</li></ul><p><b>Two retrieval regimes:</b> “how this team writes code” = structural, target-repo-only (never embeddings); “what's true about the domain/policy” = a partitioned semantic index, if one exists (knowledge-index.md). Cold start degrades gracefully: mechanical knowledge + LOW-confidence flags.</p>`,
    src:"SKILL.md — Phase 1 · references/knowledge-index.md" },
  { id:"p2", kind:"phase", x:510, y:90, w:148, h:96, num:"P2", title:"Compile the plan",
    sub:["pattern → typed stage DAG","risky decisions exposed","J1 critique → approval"], inv:"①", badges:[{t:"J1",c:"judge"}],
    details:`<p>Invariant ①: <b>compile the plan, don't improvise it.</b> The pattern's stage DAG is instantiated with the spec's entities/fields/permissions, topologically sorted, and each stage's input/output <b>artifacts</b> are declared. Canonical Entity/CRUD DAG:</p><p style="font-family:monospace;font-size:11px">data-layer ─┐<br>config ────┴→ api → frontend → tests</p><p>The plan <b>exposes every brownfield-risky decision</b> as its own approval line item: modified-vs-added files (with per-symbol blast radius), any new dependency, contested exemplars, migration online-safety classification, flag-gated vs direct rollout, and a collision note (open PRs / recent commits touching the same files).</p><p><b>J1</b> (skeptical staff-engineer subagent) critiques the plan; critiques + accept/reject dispositions ship <i>with</i> the plan — the human sees the dissent. Then the pipeline <b>pauses for human approval</b>.</p>`,
    src:"SKILL.md — Phase 2 · evals.md (J1)" },
  { id:"p3", kind:"phase", x:670, y:90, w:148, h:96, num:"P3", title:"Execute stages",
    sub:["per stage, in topo order:","retrieve → generate →","verify → record"],
    details:`<p>Stages run in dependency order; each consumes upstream artifacts as <b>hard inputs</b> (the frontend may only call routes the api stage's contract exposed). Per stage:</p><ol><li><b>Retrieve</b> the exemplar(s) + the helpers/contracts this stage needs; cite them.</li><li><b>Generate</b> by patterning on the exemplar — its structure, helpers, naming, file locations.</li><li><b>Verify</b> immediately against the ladder; a stage isn't done until green.</li><li><b>Record</b> the artifact, rationale, gate results, repair count (feeds confidence + provenance).</li></ol><p><b>SOLID rules</b> are enforced at G4 while generating: single responsibility; extend through the repo's extension surfaces (ideal = one new file + a registration — if existing coordinators must be edited, the abstraction is wrong: surface it); honor interface contracts; keep new interfaces minimal; concretes only at the composition root; test doubles over live calls.</p><p>Nondeterminism stays <i>inside</i> the stage (the code text); the orchestration around it stays deterministic.</p>`,
    src:"SKILL.md — Phase 3" },
  { id:"p5", kind:"phase", x:830, y:90, w:148, h:96, num:"P5", title:"Security gates",
    sub:["blocking when data is","sensitive · online-safe","migrations · auditable"],
    details:`<p>When the feature touches regulated data, secrets, auth, or destructive data ops, these gates are <b>blocking</b> (gate G7, elevated):</p><ul><li>No credentials/secrets in the diff; sensitive fields never returned or logged.</li><li>Every route's authorization actually enforced.</li><li>Migrations additive + reversible, and <b>online-safe</b> against production-scale data and mixed-version deploys: concurrent indexes, no implicit table rewrites, constraints NOT VALID → validate, backfills as separate batched resumable steps, expand/contract sequencing stated explicitly.</li></ul><p>Anything not provably online-safe is called out at plan approval and in the PR. Stated plainly: this <i>operationalizes</i> policy — it does not replace a human security/compliance sign-off.</p>`,
    src:"SKILL.md — Phase 5 · verification-ladder.md (G7)" },
  { id:"p6", kind:"phase", x:990, y:90, w:148, h:96, num:"P6", title:"Harden",
    sub:["calls /edge-cases on the","feature's surface · fixes","re-gated via the ladder"],
    details:`<p>Once all stages are green, the <b>/edge-cases skill</b> runs, scoped to the feature's surface (its files, routes, inputs — not the whole repo): it enumerates input, boundary, state, concurrency, resource, failure, and security edge cases, triages by severity × likelihood, and fixes the real ones with regression tests that join the G5 property checks.</p><p><b>Findings triage rule</b> (shared with P7 and J4): caused by the feature → fix in this branch through the normal ladder; pre-existing → record with repro steps and report in the PR (offer a follow-up), don't fix without opt-in. Fixes outside the approved file set pause for confirmation.</p><p>Runs <i>before</i> persona testing so edge-case fixes get the same real-user validation.</p>`,
    src:"SKILL.md — Phase 6" },
  { id:"p7", kind:"phase", x:1150, y:90, w:148, h:96, num:"P7", title:"Persona-test",
    sub:["calls /user-personas-","testing · real browser ·","hermetic env required"],
    details:`<p>If the feature has a browser-reachable surface, the <b>/user-personas-testing skill</b> drives the running app in a real browser as ~20 realistic personas (expert and naive), recording every problem, error, and confusion with repro steps — looping up to 3 passes or until a clean pass.</p><p><b>Environment safety is blocking:</b> personas run only against local/disposable backing services with seeded data (20 personas × 3 passes = hundreds of real side effects). If the app can't run hermetically, the phase is skipped or limited — and says so.</p><p>Remediation follows the P6 triage rule; every fix goes back through the ladder. Skipped entirely (and noted in the PR) when there's no surface a browser can drive.</p>`,
    src:"SKILL.md — Phase 7" },
  { id:"p8", kind:"phase", x:1310, y:90, w:148, h:96, num:"P8", title:"Final sweep",
    sub:["rebase on fresh main","full ladder, one pass","J3 + J4 judge the diff"], badges:[{t:"J3",c:"judge"},{t:"J4",c:"judge"}],
    details:`<p>Phases 6–7 changed code <i>after</i> the per-stage gates ran, so before the PR:</p><ol><li><b>Refresh the base</b> — fetch and rebase onto the latest default branch; conflicts go through the repair loop, so the green sweep certifies what will actually merge.</li><li><b>Re-approve scope growth</b> beyond the approved plan.</li><li>Run the <b>whole ladder G1–G8 in one uninterrupted sweep</b>; failures repair, never forward-patch.</li><li><b>J3 spec-faithfulness judge</b> grades the final diff against the typed spec — every criterion needs cited file:line evidence; every invariant a committed test; unattributable hunks are flagged as scope creep. An <i>unmet</i> criterion enters the repair loop, then re-sweep + re-judge.</li><li><b>J4 adversarial reviewer</b> — one hostile pass over the top ≤3 review-closely files.</li></ol><p>The PR is assembled only from a state where the entire ladder is green in that single sweep.</p>`,
    src:"SKILL.md — Phase 8" },
  { id:"p9", kind:"phase", x:1470, y:90, w:148, h:96, num:"P9", title:"Assemble the PR",
    sub:["branch · push · open PR","confidence map routes","review · ledger finalized"], inv:"⑤",
    details:`<p>Output a senior engineer can <b>review rather than rewrite</b> (invariant ⑤: earn autonomy with provenance):</p><ul><li>Non-default feature branch, clean conventional commits (one per stage), pushed, <b>PR opened — never merged</b>.</li><li><b>Speaks the team's dialect:</b> the repo's own PR template / commit style / branch naming win; factory sections merge into them.</li><li>PR description (pr-template.md): per-stage rationale with exemplar citations; gate results + repairs; spec coverage; the <b>confidence map</b> (🟢 spot-check / 🟡 review closely); modified shared files with their known consumers + CODEOWNERS implicated.</li><li>Provenance summary + run-record id; the <b>run record is finalized</b> — raw material for the next run's retrospective and /factory eval.</li></ul>`,
    src:"SKILL.md — Phase 9 · references/pr-template.md" },

  // ---------- row 2: modes / per-stage loop / delegated skills ----------
  { id:"design", kind:"card", x:28, y:240, w:250, h:84, color:"neutral",
    title:"Mode: /factory design",
    sub:["Architect a software factory for an","org — proposal + worked example","+ scope table. Not a PR."],
    details:`<p>For designing/documenting a factory rather than running one. Same five invariants as backbone; deliverables: system architecture (+ diagram), codebase-intelligence strategy (“the engine is built once; each repo is data”), orchestration model, quality & verification, human interface & trust ladder, a worked example traced stage-by-stage, a phase-1-vs-later scope table, and an honest risks-and-limits section. Optionally a thin runnable proof of the engine with stubs declared honestly.</p>`,
    src:"references/design-mode.md" },
  { id:"skillFiles", kind:"card", x:28, y:350, w:250, h:172, color:"neutral",
    title:"On disk (the skill itself)",
    sub:["~/.claude/skills/factory/",
         "SKILL.md — orchestrator, P0–P9",
         "references/",
         "  verification-ladder.md — G1–G8",
         "  evals.md — judges + eval mode",
         "  learned-rules.md — accrued rules",
         "  feature-spec.schema.json",
         "  run-record.schema.json",
         "  pr-template.md — PR format",
         "  design-mode.md · knowledge-index.md"],
    details:`<p>The skill's current state on disk — 1,146 lines across 9 files:</p><ul><li><b>SKILL.md</b> (435) — the orchestrator: five invariants, Phases 0–9, failure recovery, human interface.</li><li><b>verification-ladder.md</b> (125) — gates G1–G8, repair loop, flake protocol, confidence formula + the auto-tunable knobs.</li><li><b>evals.md</b> (149) — judges J1–J4, anti-gaming rules, the run-record ledger, /factory eval mode, the feedback loop.</li><li><b>learned-rules.md</b> (27) — append-only rules + changelog; currently empty (no runs have accrued rules yet).</li><li><b>feature-spec.schema.json</b> (82) — the typed spec a brief normalizes into.</li><li><b>run-record.schema.json</b> (132) — the per-run ledger shape.</li><li><b>pr-template.md</b> (51) — the PR description / confidence-map format.</li><li><b>design-mode.md</b> (70) · <b>knowledge-index.md</b> (75) — the two non-default modes' references.</li></ul><p>skill_version = hash of all of these; it stamps every run record so eval mode can detect regressions from skill changes.</p>`,
    src:"~/.claude/skills/factory/" },

  { id:"stageLoop", kind:"container", x:480, y:240, w:380, h:96, color:"pipeline",
    title:"Inside each stage (×N, in topo order)",
    details:`<p>The unit of work. Each stage is a <b>generate → verify → repair</b> loop that cannot emit its artifact until the artifact passes its gates. Upstream artifacts are hard inputs; the emitted artifact (an API contract, a schema delta, a route table) is the next stage's input — no prose hand-offs.</p>`,
    src:"SKILL.md — Phase 3" },
  { id:"sRetrieve", kind:"loopchip", x:492, y:276, w:84, h:38, title:"Retrieve", sub:"exemplar + contracts",
    details:`<p>Pull the Phase 1 exemplar(s) and the specific helpers/contracts this stage needs, and <b>cite them</b> — the citations reappear in the PR rationale. Structural, target-repo-only retrieval: grounding generation on fuzzy similarity produces plausible-but-wrong code, and another repo's code is never an exemplar.</p>`,
    src:"SKILL.md — Phase 3.1 · Phase 1" },
  { id:"sGenerate", kind:"loopchip", x:584, y:276, w:84, h:38, title:"Generate", sub:"pattern on exemplar",
    details:`<p>Generate the stage's output by <b>patterning on the exemplar</b> — match its structure, helpers, naming, and file locations, and consume upstream artifacts as hard inputs. Output looks like a teammate wrote it because it is patterned on what teammates wrote. SOLID design rules apply while generating (enforced later at G4).</p>`,
    src:"SKILL.md — Phase 3.2" },
  { id:"sVerify", kind:"loopchip", x:676, y:276, w:84, h:38, title:"Verify", sub:"gates, immediately",
    details:`<p>Run the ladder <b>immediately</b>, cheapest gate first, stop at first failure. Do not move to the next stage until this one passes. “Passes our gate” must mean “passes their CI” by construction — the gates are the repo's real linters, type-checkers, and tests, executed via the shell, never asserted.</p>`,
    src:"SKILL.md — Phase 3.3 / Phase 4" },
  { id:"sRecord", kind:"loopchip", x:768, y:276, w:84, h:38, title:"Record", sub:"provenance + score",
    details:`<p>Persist the emitted artifact, a one-line rationale, the gate results, and how many repair attempts it took. This feeds the per-file <b>confidence score</b> and the provenance trail — every generated unit traces to an exemplar + a rationale + a verification result.</p>`,
    src:"SKILL.md — Phase 3.4" },

  { id:"edgeSkill", kind:"badge", x:1000, y:248, w:130, h:46, title:"/edge-cases", sub:"external skill",
    details:`<p>A separate skill the factory delegates to in Phase 6. It systematically enumerates input, boundary, state, concurrency, resource, failure, and security edge cases for the feature's surface, triages by severity and likelihood, fixes the real ones (with regression tests where practical), and produces a durable findings + remediation record.</p><p>The eval feedback loop can write learned rules back into <i>this</i> skill's SKILL.md too, when a recurring finding traces to its behavior.</p>`,
    src:"~/.claude/skills/edge-cases/ · SKILL.md Phase 6" },
  { id:"personaSkill", kind:"badge", x:1150, y:248, w:170, h:46, title:"/user-personas-testing", sub:"external skill",
    details:`<p>A separate skill the factory delegates to in Phase 7. Writes ~20 realistic personas to docs/USERS.md, drives the running app in a <b>real browser</b> as each persona (expert and naive users), records every problem/error/confusion with repro steps, and loops remediation up to 3 passes. (The USERS.md file does not ship in the feature PR unless asked.)</p><p>Like /edge-cases, it has its own learned-rules surface that /factory eval can append to.</p>`,
    src:"~/.claude/skills/user-personas-testing/ · SKILL.md Phase 7" },

  // ---------- row 3: ladder / judges / confidence ----------
  { id:"ladder", kind:"container", x:420, y:352, w:560, h:140, color:"gate", inv:"④",
    title:"The verification ladder (Phase 4) — the repo's REAL tools, never proxies",
    note:"on failure: feed the actual output back · ≤3 repair attempts · then swap exemplar / widen context once · then escalate ▸ flaky? excluded, no repair · baseline failures aren't yours · hand-edits never overwritten",
    details:`<p>Invariant ④: verify <b>inside</b> the stage, with the repo's own tools. Run after every stage (and re-run after P6/P7 fixes, and once more as P8's full sweep): cheapest gate first, stop at the first failure. A stage is done only when green, where green means <b>“no worse than the Phase 0 baseline.”</b></p><p><b>Repair loop, bounded and evidence-driven:</b> a gate failure feeds the <i>actual</i> failing output (compiler error, lint diff, failed assertion) back into regeneration of that stage — budget ~3 attempts, then one exemplar-swap/context-widening, then escalation. Most first-attempt misses become green here.</p><p><b>Flake protocol:</b> a failure already present at baseline is the repo's, not yours; a test that flips on a no-change re-run is flaky — record, exclude from gating, spend no repair attempt. Judge-opinion scores never consume repair attempts. Regeneration never overwrites human hand-edits.</p>`,
    src:"references/verification-ladder.md" },
  { id:"g1", kind:"gate", x:432, y:404, w:62, h:42, title:"G1", sub:"parses",
    details:`<p><b>Syntactic.</b> The output parses — language parser or a quick build; structural sanity for generated text. Catches malformed output before it propagates downstream.</p>`, src:"verification-ladder.md" },
  { id:"g2", kind:"gate", x:500, y:404, w:62, h:42, title:"G2", sub:"type·lint",
    details:`<p><b>Type + lint + format</b> — the repo's <i>own</i> type-checker, linter, and formatter (detected in Phase 0). Catches “compiles but wrong style” and type errors.</p>`, src:"verification-ladder.md" },
  { id:"g3", kind:"gate", x:568, y:404, w:62, h:42, title:"G3", sub:"contracts",
    details:`<p><b>Contract conformance — bidirectional.</b> Forward: the stage references only things that exist and matches the upstream artifact (the frontend calls only routes the api stage exposed). Reverse: every <i>pre-existing</i> consumer of a modified symbol/schema/endpoint — from the Phase 1 blast-radius artifact — still passes against the modified shape. Catches integration mismatches and breakage of hidden consumers.</p>`, src:"verification-ladder.md" },
  { id:"g4", kind:"gate", x:636, y:404, w:62, h:42, title:"G4", sub:"pattern+SOLID", badges:[{t:"J2",c:"judge"}],
    details:`<p><b>Pattern + design conformance.</b> Matches the retrieved exemplar's structure — right helpers, right file location, right naming, required cross-cutting calls (audit/auth/logging) present. Plus SOLID checks (new behavior via extension surfaces; concretes only at the composition root; honored interfaces; test doubles not live calls) and <b>diff minimality</b>: no drive-by refactors, no whole-file reformats, lockfile/codegen churn one-to-one with declared changes.</p><p>The judgment half is the <b>J2 banded exemplar-conformance judge</b> — advisory: its composite becomes the confidence formula's <code>exemplar_match</code> term, but a low score never hard-blocks and never triggers regeneration.</p>`, src:"verification-ladder.md — G4" },
  { id:"g5", kind:"gate", x:704, y:404, w:62, h:42, title:"G5", sub:"props+tests",
    details:`<p><b>Functional + property checks.</b> Generated tests pass, AND the spec's invariants hold as <b>executable property checks</b> (unauthorized request rejected; every mutation audited; sensitive field never serialized; uniqueness holds under concurrency…) — this is what closes “compiles vs. correct,” and the checks ship as committed regression tests.</p><p><b>Brownfield:</b> legacy paths get <i>characterization tests</i> before modification; a changed file whose diff executed under no meaningful assertion is flagged <b>vacuously passed</b> — capped at “review closely,” so low-coverage repos can't launder risk into “spot-check.”</p>`, src:"verification-ladder.md — G5" },
  { id:"g6", kind:"gate", x:772, y:404, w:62, h:42, title:"G6", sub:"integration",
    details:`<p><b>Integration.</b> The pieces work together — the migration applies, endpoints respond, the suite passes against a real stack in a disposable environment. Catches cross-component breakage.</p>`, src:"verification-ladder.md" },
  { id:"g7", kind:"gate", x:840, y:404, w:62, h:42, title:"G7", sub:"security",
    details:`<p><b>Security / compliance — blocking when data is regulated.</b> Secret scan on the diff; sensitive fields traced through serialization and logs; every entry point's authorization checked; each schema operation classified for <b>online safety against production-scale data</b> (not the disposable G6 database): concurrent indexes, no implicit rewrites, NOT VALID → validate, batched resumable backfills, expand/contract sequencing safe for mixed-version deploys and rollback.</p><p>This gate is what Phase 5 elevates to a blocking phase of its own.</p>`, src:"verification-ladder.md — G7 · SKILL.md Phase 5" },
  { id:"g8", kind:"gate", x:908, y:404, w:62, h:42, title:"G8", sub:"CI dry-run",
    details:`<p><b>CI dry-run.</b> Run the project's actual CI workflow — the exact commands CI runs — locally before opening a PR. The literal predictor of a clean PR; “first-try-G8 pass rate” is the headline would-their-CI-have-passed metric tracked by /factory eval.</p>`, src:"verification-ladder.md — G8" },

  { id:"judges", kind:"container", x:1006, y:352, w:300, h:140, color:"judge",
    title:"The judge layer — fresh-context subagents",
    note:"artifact-only · coarse bands · route attention — never gate",
    details:`<p>Gates decide whether the change ships; <b>judges measure whether the factory is working</b> and route human attention. Because generator and judge share a model, anti-gaming rules apply:</p><ul><li><b>Artifact-only judging</b> — judges see spec/diff/exemplar, never the generation transcript, so self-justification can't leak into the verdict.</li><li><b>Evidence required</b> — “met” needs a quoted file:line; unverifiable approval defaults to the negative band. Sycophancy becomes checkable claims.</li><li><b>No repair loops on opinion</b> — regenerating until a judge is happy is Goodharting. Only spec-text-anchored <i>unmet</i> findings consume repair attempts.</li><li><b>Calibration is the backstop</b> — eval mode checks whether judge optimism predicted post-merge outcomes; rubrics that don't predict get tightened.</li></ul>`,
    src:"references/evals.md" },
  { id:"j1", kind:"judge", x:1016, y:390, w:136, h:36, title:"J1 plan critique", sub:"fires at P2",
    details:`<p><b>Skeptical staff engineer</b>, fresh context. Input: the typed spec, the compiled plan, a Product Profile summary. Output: 2–5 concrete critiques max, each tagged — completeness, blast-radius honesty, exemplar appropriateness, migration-safety call-outs, unsurfaced ambiguities. The orchestrator accepts/rejects each with a one-line reason and <b>ships both critiques and dispositions with the plan</b> — the human sees the dissent even when it's rejected.</p>`,
    src:"evals.md — J1" },
  { id:"j2", kind:"judge", x:1162, y:390, w:136, h:36, title:"J2 conformance", sub:"is G4's judgment read",
    details:`<p>The G4 “judgment read,” formalized. Input: the cited exemplar file(s), the generated file(s), the Phase 1 conventions — nothing else. One band + one sentence of evidence per dimension: placement · naming · helper/wrapper usage · structural mirroring · idiom · test style. Composite = mean band, and that composite <b>is</b> the <code>exemplar_match</code> term of the confidence formula — measured, not asserted. Cold-start slots cap at 0.33. A low score never triggers regeneration; it lowers confidence and routing only.</p>`,
    src:"evals.md — J2" },
  { id:"j3", kind:"judge", x:1016, y:432, w:136, h:36, title:"J3 spec-faithfulness", sub:"fires at P8",
    details:`<p>The eval most orthogonal to the gates: gates verify the code <i>works</i>; J3 verifies the code <i>is the feature</i>. Input: the typed spec and <code>git diff merge-base..HEAD</code> — never the conversation. Per criterion/invariant: met / partial / unmet, where “met” requires quoting the implementing file:line and each invariant cites the committed test that would fail if violated. Reverse direction: every diff hunk not traceable to a criterion → a <b>scope-creep</b> item (file demoted to review-closely). An <i>unmet</i> criterion is a defect, not an opinion — it enters the repair loop, then re-sweep + re-judge.</p>`,
    src:"evals.md — J3" },
  { id:"j4", kind:"judge", x:1162, y:432, w:136, h:36, title:"J4 adversarial", sub:"top ≤3 risky files",
    details:`<p><b>Hostile senior reviewer</b>, capped scope: only the top ≤3 review-closely files (skipped if none). Input per file: its diff, its exemplar, the relevant spec slice. Hunts code-review-shaped defects — wrong abstraction, misleading naming, contract subtleties, “correct but a trap for the next editor” (distinct from /edge-cases, which enumerates runtime behavior). Findings triage per the Phase 6 rule: feature-caused → fix via the ladder; pre-existing → record and report in the PR.</p>`,
    src:"evals.md — J4" },

  { id:"conf", kind:"card", x:1332, y:352, w:298, h:140, color:"pipeline", inv:"⑤",
    title:"Confidence routing (per file)",
    sub:["exemplar_match × gate_pass_rate","        × (1 − 0.25 · repair_attempts)",
         "exemplar_match = J2's measured score",
         "vacuous pass contributes 0",
         "🟢 spot-check   ·   🟡 review closely",
         "vacuous or scope-creep ⇒ never 🟢"],
    details:`<p>The trust mechanism that moves a reviewer from “read every line” to “review the architecture and the flagged spots.” Per file:</p><p style="font-family:monospace;font-size:11px">confidence ≈ exemplar_match × gate_pass_rate × (1 − repair_penalty·repairs)</p><ul><li><code>exemplar_match</code> is <b>measured</b> by judge J2, not asserted; cold-start slots cap at 0.33.</li><li>A <b>vacuously passed</b> gate (diff executed under no meaningful assertion) contributes nothing — passing zero assertions is not evidence.</li><li>High + first-try-green + strong exemplar → 🟢 spot-check. Repaired repeatedly, weak/cold-start exemplar, sensitive data, any vacuous pass, or scope-creep hunks → 🟡 review closely (and can never be 🟢).</li></ul><p>Every term persists to the run record so /factory eval can check the routing against post-merge reality. The knobs (repair_penalty 0.25, cold_start_cap 0.33, vacuity_discount 0, defect window 4w) live in a named <b>Tunables</b> block that the feedback loop may adjust.</p>`,
    src:"verification-ladder.md — confidence score + Tunables" },

  // ---------- learning loop band ----------
  { id:"learnband", kind:"humanband", x:270, y:540, w:1360, h:212, color:"learn",
    title:"THE\nLEARNING\nLOOP",
    details:`<p>What makes run N+1 better than run N. Every run writes a complete ledger; <b>/factory eval</b> reads all of them and turns calibration failures into concrete updates to the skill files themselves — with guardrails: evidence threshold (≥2 runs, or a single hard routing failure), append-only rules with a changelog, core prose off-limits (structural changes are only <i>proposed</i>), and self-measurement via skill_version so a bad update is itself detected and a revert proposed (never auto-applied — no thrashing).</p>`,
    src:"references/evals.md — feedback loop" },
  { id:"ledger", kind:"cyl", x:360, y:592, w:270, h:128,
    title:"Run-record ledger",
    sub:["~/.claude/factory/runs/<repo>/", "<date>-<branch>.json", "opened P0 · appended per stage", "finalized P9 · post_merge written", "by the NEXT run's retrospective"],
    details:`<p>One JSON record per run (run-record.schema.json), kept deliberately <b>outside the repo</b> — an in-repo ledger would pollute the PR and trip G4 diff-minimality; the PR cites the run-record id so the two stay linkable.</p><p>It captures everything: baseline state, per-stage gates/repairs/exemplars/J2 bands, vacuous-pass files, flaky tests excluded, contested exemplars, phases skipped, human interventions, J1 critiques + dispositions, J3 coverage + scope creep, J4 findings, P6/P7 finding counts by triage bucket, the full confidence map, and factory-authored files/hunks (the unit of later defect attribution).</p><p>The <b>post_merge block</b> is written later, by a subsequent run's Phase 0 retrospective: defects within a 4-week window attributed to factory-authored hunks (via git log) and review comments per file (via gh) — each tagged with whether it landed in a spot-check or review-closely file. That tag is the raw material for calibration.</p>`,
    src:"references/run-record.schema.json · evals.md" },
  { id:"evalMode", kind:"card", x:680, y:592, w:250, h:128, color:"learn",
    title:"Mode: /factory eval",
    sub:["reads ledgers + git/gh only →","calibration report:","· confidence calibration (headline)","· first-try-G8 rate · repair dist.","· judge calibration · hygiene","all segmented by skill_version"],
    details:`<p>On demand, replaces Phases 1–9. Reads the ledgers plus git/gh and produces a directional markdown report (no statistics theater at solo-user N):</p><ol><li><b>Confidence calibration (headline):</b> per tag, the fraction of files with post-merge defects or review comments. Calibrated ⇔ problems concentrate in review-closely. A defect in a spot-check file is a <b>routing failure</b> — named, with a specific tunable adjustment proposed.</li><li><b>First-try-G8 pass rate</b> over time — “would their CI have passed unassisted.”</li><li><b>Repair distribution by gate × stage</b> — e.g. dominant G3 failures indict Phase 1 artifact quality, not generation.</li><li><b>Judge calibration</b> — did judge optimism predict outcomes? If not, tighten that rubric.</li><li><b>Hygiene</b> — vacuous-pass frequency, phase skips, P6/P7 finding yield (still earning their cost?).</li></ol><p>Everything segmented by <b>skill_version</b> — the regression detector for skill changes, including the feedback loop's own updates. Ends with the feedback-loop pass.</p>`,
    src:"references/evals.md — eval mode" },
  { id:"surfaces", kind:"container", x:960, y:592, w:484, h:128, color:"learn",
    title:"Update surfaces — auto-applied at evidence ≥ 2 runs (structure only ever PROPOSED)",
    details:`<p>The three permitted update classes, auto-applied only when the evidence threshold is met (a finding recurring across ≥2 runs, or a single hard routing failure like a defect in a spot-check file). One-off observations land as <i>candidates</i>, not rules.</p><p><b>Guardrails:</b> core prose is off-limits — new steps, reordering, or gate-semantics changes are proposed to the human, never auto-applied. Every applied update appends to the changelog with date, evidence, exact change, expected effect. Every update changes skill_version, so the next eval compares before/after and flags degradation, <i>proposing</i> a revert. Past ~15 active rules per skill, consolidation into core prose is proposed.</p>`,
    src:"evals.md — feedback loop + guardrails" },
  { id:"sfRules", kind:"surfacechip", x:972, y:626, w:225, h:40, title:"learned-rules.md", sub:"append-only + changelog · → P0",
    details:`<p>A recurring, nameable failure pattern becomes a rule appended here, tagged with the phase/gate it applies to, motivating run ids, and date. Loaded at <b>Phase 0 of every run</b>; each phase applies the rules tagged for it — this is the edge that closes the big loop. Humans may edit/prune freely. Current state: no active rules, no candidates — the loop is built but hasn't accrued evidence yet.</p>`,
    src:"references/learned-rules.md" },
  { id:"sfTunables", kind:"surfacechip", x:972, y:672, w:225, h:40, title:"Tunables", sub:"repair_penalty · caps · windows",
    details:`<p>The confidence formula's named knobs, living in verification-ladder.md: <code>repair_penalty</code> 0.25 · <code>cold_start_cap</code> 0.33 · <code>vacuity_discount</code> 0 · <code>defect_window_weeks</code> 4. A calibration failure proposes a specific adjustment (raise the repair penalty, lower the cold-start cap, deepen the vacuity discount) and eval mode applies it — values only, never the formula's structure.</p>`,
    src:"verification-ladder.md — Tunables" },
  { id:"sfRubrics", kind:"surfacechip", x:1207, y:626, w:225, h:40, title:"Judge rubrics", sub:"tightened when not predictive",
    details:`<p>When judge calibration fails — e.g. runs J3 scored “all met” attract missed-requirement follow-up commits, or low-conformance files don't actually draw more review comments — the corresponding rubric in evals.md is tightened. Optimism that doesn't predict outcomes loses its evidentiary weight.</p>`,
    src:"evals.md — rubric tightening" },
  { id:"sfOther", kind:"surfacechip", x:1207, y:672, w:225, h:40, title:"Other skills' rules", sub:"/edge-cases · /user-personas-testing",
    details:`<p>Findings are routed to the skill whose behavior caused them: persona-finding noise → a learned rule appended to /user-personas-testing's own SKILL.md; recurring edge-case misses → /edge-cases. The factory improves not just itself but the skills it delegates to.</p>`,
    src:"evals.md — feedback loop, class 2" },
];

// ---- typed-artifact chips on the lane edges (invariant ②) ----
const ARTIFACTS = [
  { from:"p0", to:"p1", label:"typed spec" },
  { from:"p1", to:"p2", label:"Product Profile" },
  { from:"p2", to:"p3", label:"approved plan ②", wide:true },
  { from:"p3", to:"p5", label:"green stages" },
  { from:"p5", to:"p6", label:"compliant" },
  { from:"p6", to:"p7", label:"hardened" },
  { from:"p7", to:"p8", label:"user-validated" },
  { from:"p8", to:"p9", label:"green final diff" },
];

// ---- edges ----
// pts: absolute waypoints (first = source anchor, last = target arrowhead).
// type drives color/dash. label: optional pill (lines array), at: [x,y] center.
const EDGES = [
  { from:"entry", to:"p0", type:"flow", pts:[[164,140],[188,140]] },

  // human connectors (chip bottom → phase top)
  { from:"hIntake",   to:"p0", type:"human", pts:[[265,51],[265,88]] },
  { from:"hApprove",  to:"p2", type:"human", pts:[[584,51],[584,88]] },
  { from:"hEscalate", to:"p3", type:"human", pts:[[744,51],[744,88]] },
  { from:"hScope",    to:"p8", type:"human", pts:[[1384,51],[1384,88]] },
  { from:"hMerge",    to:"p9", type:"human", pts:[[1548,51],[1548,88]] },

  // P3 ↔ the per-stage loop ↔ the ladder
  { from:"p3", to:"stageLoop", type:"flowd", pts:[[744,186],[700,238]] },
  { from:"stageLoop", to:"ladder", type:"gateflow", pts:[[700,336],[700,350]] },

  // P6/P7 fixes re-gated; P8 full sweep
  { from:"p6", to:"ladder", type:"gateflow", pts:[[1008,186],[968,300],[934,350]],
    label:["fixes re-gated"], at:[948,296] },
  { from:"p7", to:"ladder", type:"gateflow",
    pts:[[1158,186],[1146,240],[1138,271],[1080,320],[1000,346],[968,358]] },
  { from:"p8", to:"ladder", type:"gateflow",
    pts:[[1340,186],[1338,250],[1330,316],[1290,330],[1050,338],[1000,344],[982,392]],
    label:["P8: full G1–G8 sweep","on the final diff"], at:[1172,314] },

  // G7 is Phase 5, elevated
  { from:"g7", to:"p5", type:"gated", pts:[[871,352],[888,290],[898,188]],
    label:["elevated to","blocking"], at:[925,262] },

  // confidence → PR
  { from:"conf", to:"p9", type:"flow", pts:[[1490,352],[1532,260],[1540,188]],
    label:["confidence map","ships in the PR"], at:[1588,262] },

  // delegated skills
  { from:"p6", to:"edgeSkill",    type:"delegate", pts:[[1072,186],[1068,246]] },
  { from:"p7", to:"personaSkill", type:"delegate", pts:[[1232,186],[1236,246]] },

  // ledger lifecycle
  { from:"p0", to:"ledger", type:"learn", both:true,
    pts:[[248,186],[270,300],[300,430],[360,540],[428,590]],
    label:["P0 opens the record;","closes past runs (post_merge)"], at:[330,556] },
  { from:"p9", to:"ledger", type:"learn",
    pts:[[1500,186],[1620,240],[1644,300],[1644,440],[1640,496],[1600,510],[1200,510],[800,510],[700,514],[640,540],[592,588]],
    label:["P9 finalizes the run record"], at:[1480,510] },

  // eval reads, updates, and the loop closes
  { from:"ledger", to:"evalMode", type:"learn", pts:[[630,656],[678,656]] },
  { from:"evalMode", to:"surfaces", type:"learn", pts:[[930,656],[956,656]] },
  { from:"surfaces", to:"p0", type:"learn",
    pts:[[1010,590],[1008,560],[1000,532],[950,528],[700,528],[460,528],[408,520],[400,470],[400,330],[398,260],[378,216],[332,190]],
    label:["learned rules load at the NEXT run's Phase 0"], at:[700,528] },
];

const LEGEND = [
  { swatch:C.pipeline, label:"pipeline phase" },
  { swatch:C.gate,     label:"verification gate" },
  { swatch:C.judge,    label:"judge (advisory)" },
  { swatch:C.human,    label:"human touchpoint" },
  { swatch:C.learn,    label:"learning loop" },
  { swatch:C.skill,    label:"delegated skill" },
];
