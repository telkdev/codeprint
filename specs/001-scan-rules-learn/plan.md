# Implementation plan: rules from a scan, and a learn session

**Branch**: `001-scan-rules-learn` · **Spec**: [spec.md](spec.md) · **Date**: 2026-12-02

## Summary
0.4.0: `scan` renders `conventions.md` and makes the `CLAUDE.md` offer. 0.5.0: a `learn` mode that runs grilling-style rounds over open habits, using excerpts from the developer's own code, and records answers through the existing bounded-edit path.

## Technical context
Node 18+ ESM scripts, zero dependencies; Claude Code skill (SKILL.md + reference/); question page in vanilla JS; `node:test`; eval graders in `eval/score.mjs`; headless runs through `eval/e2e.mjs`.

## Constitution check
| Principle | How this plan keeps it |
| --- | --- |
| 1 Developer picks | `learn` only shows choices; own version stays optional |
| 2 Read before asking | `learn` asks open habits only; facts come from the scan and the repo's notes |
| 3 Never block | `learn` can stop after any round; scan asks nothing about style |
| 4 Small, cited edits | answers go through `profile.mjs apply`; `scan` never overrides confirmed habits |
| 5 Local and minimal | no new dependencies; only `.codeprint/` and the optional CLAUDE.md line |
| 6 Measured honestly | new grader for dependency order; recorded headless runs; README states limits |

## Design
- **Scan (0.4.0)**: `scan` = stage A + `render` + the CLAUDE.md offer + one-line `learn` hint when open habits remain (`profile.mjs` prints the hint, so the wording is fixed). Workflow and SKILL.md route `scan` accordingly.
- **Dependency map**: `skills/codeprint/stacks/vue-deps.json` (data, not code): `{ habit, requires: {habit, option}, unlocks?/excludes? }`, e.g. `vue.store-style` requires `vue.state-library = pinia`; `vue.props` requires `vue.script-lang = ts` for the typed option; `vue.emits` likewise; `vue.v-model` requires `vue.component-api = script-setup` for `defineModel`.
- **Rounds**: `profile.mjs frontier --profile … [--round n]` prints the open habits whose prerequisites are settled or confirmed, ranked (mixed before silent, by evidence count), capped at 5, and stops at round 3. Excludes habits ruled out by an answer.
- **Excerpts**: `profile.mjs excerpt --habit <id>` lists candidate files and line ranges from the scan's examples; Claude picks one 5–25 line excerpt and writes the two versions. Batch gains `mode: "learn"` and `direction: true` for mixed habits; validation enforces both.
- **Question wording**: mixed → "New code uses X; existing code stays as it is?"; silent → "Which do you want when this comes up?". Templates in `reference/learn.md`, which also carries the adapted grilling method with credit.
- **Headless**: no answers → no `apply`, a one-line "nobody could answer; nothing saved" (FR-008).
- **Page**: header shows "Round 1 of up to 3" in learn mode; the stage strip reads A Read · B Ask · D Remember (no C).

## Testing
Unit: render on scan, CLAUDE.md idempotence, frontier with dependencies and exclusions, round cap, learn batch validation, headless no-save. Grader: dependency order and settled-habit leakage for learn runs. Recorded headless runs: `scan` on two fixtures plus a fresh-session check that a settled rule is followed (SC-001); `learn` with an answers file on `dashboard-split` and on one real project (SC-002).

## Decisions
- Plan grill skipped: feature under a day (flow rule).
