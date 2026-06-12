# Semantic (vector) knowledge index — for widely disparate sources

When the factory must draw on *heterogeneous* sources — many repos plus business documents
from different parts of an org (PRDs, ADRs/decision rationale, compliance policy, design docs,
domain glossaries, prior-feature write-ups, tickets) — a vector index can add real value. But
only for the right layer, and never as "embed everything into one index and retrieve by
similarity." This reference says where it helps, where it hurts, when to add it, and what it
must include to be safe.

## The core idea: two retrieval regimes, two tools

The factory does two fundamentally different lookups. Route each to the right index.

| Regime | Question it answers | Right tool | Wrong tool |
|---|---|---|---|
| **1 — Build mechanics** | "How does *this* team write code here?" exemplars, live schema, helper/client signatures, file placement, naming. | **Structural / symbol index, target-repo only.** Precise, deterministic, keyed by slot. | Embedding similarity (noisy → plausible-but-wrong code). |
| **2 — Domain truth** | "What is *true* about the domain, the requirement, the policy?" PRDs, ADRs, compliance text, glossaries, prior art in prose. | **Semantic (vector) knowledge index**, partitioned + metadata-filtered. | Pure structural lookup (the content is schemaless prose). |

The anti-pattern is one undifferentiated vector blob serving both. The value is in keeping them
separate and routing the query.

## Where the vector index genuinely adds value (regime 2)

- **Spec intake enrichment** *(highest value)* — while turning a brief into a typed spec,
  retrieve the relevant PRD section, the applicable compliance policy, the domain glossary, and
  prior similar features. Yields a sharper spec with fewer ambiguities to ask the user about.
- **Cross-repo prior art — for discovery, not copying** — "has anyone in the org solved this
  shape before?" finds relevant work across repos even when naming differs. Use it to *inform*
  decisions and rationale. Do **not** ground generation in another repo's code; conventions
  differ per product (that's the premise the factory exists to respect). Cross-repo = look and
  learn; target-repo exemplars = generate.
- **Decision rationale & compliance context** — pull the ADR explaining *why* a pattern exists,
  or the actual policy text, so the generator decides like a human would and the security gates'
  expectations are concrete rather than guessed.

## Where it adds little or actively hurts

- **Driving code generation** — keep this on the structural exemplar index. Similarity-retrieved
  code chunks steering the generator is exactly how you get convention drift and subtle wrongness.
- **Authoritative lookups** — embeddings return "related," not "current/correct." For "what is the
  policy now," prefer the most-recent/authoritative doc (metadata + keyword), not top cosine.

## When to add it (timing)

Defer for an early, code-centric scope (single pattern, few repos): structural + exemplar +
contract indexes carry it. The vector index earns its place when:
- the factory expands into **Integration / Workflow** patterns that pull in external-service
  docs and business-process knowledge, and/or
- coverage spans **many products**, so cross-org prose understanding becomes load-bearing.
Add it then, as a **complementary, partitioned knowledge index** — not a replacement for the
structural code grounding.

## What it must include to be safe

- **Source-typed, partitioned namespaces + metadata filtering.** Tag every chunk with
  `source_type`, `product`, `sensitivity`, `recency`, `owner`. Retrieve with **filters +
  similarity**, never global cosine — global cosine causes **cross-product convention
  contamination** (Product A's convention leaking into Product B), the precise failure the
  factory exists to prevent.
- **Hybrid retrieval + authority/recency weighting.** Combine keyword/BM25 with dense vectors;
  let "source of truth" and recency outrank raw similarity.
- **Freshness / staleness handling.** Docs rot and a vector store will confidently return stale
  chunks. Re-embed on change; decay old content (mirrors exemplar decay).
- **Provenance capture (non-negotiable).** Every retrieved chunk that influences output is cited
  in the run's ledger. Dense retrieval is murkier than a deterministic lookup, so be deliberate —
  this is required for auditable/regulated work.
- **Security boundaries.** Business docs carry PII/secrets/confidential material; the index is a
  *new cross-team data store*. Enforce access control, exclude secrets from indexing, and treat
  it as its own compliance surface for regulated products — not an afterthought.

## One-liner

Two indexes for two jobs: structural retrieval for *how this team writes code* (precise), a
partitioned semantic index for *what's true about the domain, requirements, and policy* (fuzzy).
Keep them separate; route each query to the right one; cite whatever you retrieve.
