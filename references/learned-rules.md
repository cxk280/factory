# Learned rules — auto-maintained by /factory eval

Append-only. Rules are added by the `/factory eval` feedback loop when a finding meets the
evidence threshold (recurs across ≥2 runs, or is a single hard routing failure); one-off
observations land under **Candidates** until corroborated. Load this file at Phase 0; each
phase applies the active rules tagged for it. Humans may edit/prune freely — every
auto-change is logged in the changelog below.

**Rule format:**

```
- [R<NN>] (phase: P<n> | gate: G<n>) <the rule, one or two sentences>
  evidence: <run ids>; added: <date>
```

## Active rules

(none yet)

## Candidates (observed once; not yet applied)

(none yet)

## Changelog

| Date | Change | Evidence | Expected effect |
|---|---|---|---|
