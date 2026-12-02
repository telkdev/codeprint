# Feature specification: rules from a scan, and a learn session

**Feature branch**: `001-scan-rules-learn`
**Created**: 2026-12-02
**Status**: Grilled (1 round, 8 decisions); ready for plan
**Input**: A user asked: "Can I just run it so it writes all the rules somewhere and the next session takes them into account? Where does it save, and how?" Today rules are only written after a full feature run, and `scan` writes nothing a later session reads.

## Clarifications

### Session 2026-12-02
- Q: Ship in two releases? → A: Yes. `scan` writing rules ships as 0.4.0; `learn` follows as 0.5.0.
- Q: How many questions in `learn`? → A: Up to 5 per round, at most 3 rounds (15). Stop any time; answers so far are saved.
- Q: `learn` with nobody to answer? → A: Save nothing new and say that nobody could answer. No guesses are recorded.
- Q: What code do `learn` questions show? → A: A real 5–25 line excerpt from the developer's repo, shown two ways.
- Q: How are mixed habits asked? → A: As a direction for new code ("new code uses async/await; existing code is left alone?"), not as "which is better".
- Q: Glossary and architecture records (grill-with-docs)? → A: Not in this feature. Style plus where new files go only. Roadmap item.
- Q: Depend on Matt Pocock's skills plugin? → A: No. Adapt the grilling method into codeprint's own instructions, with MIT credit.
- Q: Should `scan` start `learn`? → A: No. `scan` ends with a one-line suggestion when habits are open.

## User scenarios and testing

### User story 1: Save the rules my code already shows (priority P1)

A developer installs codeprint and runs `/codeprint:codeprint scan` in their Vue repo. codeprint reads the repo, writes `.codeprint/conventions.md` with every habit the code settles, and offers once to add the import line to `CLAUDE.md`. From the next session on, Claude follows those rules without codeprint running.

**Why this priority**: it answers the user's question with zero questions asked, and it is a small change to what exists.

**Independent test**: run `scan` on a fixture repo; `conventions.md` exists and lists only settled habits; with a yes, `CLAUDE.md` holds the import line; a fresh `claude -p` session in that repo follows a settled rule it would otherwise not.

**Acceptance scenarios**:
1. Given a repo with no `.codeprint/`, when the developer runs `scan`, then `profile.json` and `conventions.md` are written and the summary says where they are and what the next session will read.
2. Given `claudeMdImport` is `unasked`, when the scan finishes, then codeprint asks once whether to add the line, and records the answer.
3. Given a repo where nothing is settled, when the developer runs `scan`, then `conventions.md` says so plainly and suggests `learn`.

### User story 2: Teach it my style before I build anything (priority P2)

A developer runs `/codeprint:codeprint learn`. codeprint asks about the habits the code leaves open (mixed, or too few examples), using short versions of code from their own repo shown two ways. It works in rounds, like Matt Pocock's grilling method: each round asks only questions whose prerequisites are settled, with a recommended answer that "yes" accepts. The confirmed answers go into `conventions.md`.

**Why this priority**: lets a developer set Claude up front, without waiting for a feature to touch each habit.

**Independent test**: run `learn` with an answers file on a mixed fixture; questions come in rounds that respect dependencies; answers land in `conventions.md` as confirmed rules with cited edits; no source file outside `.codeprint/` changes.

**Acceptance scenarios**:
1. Given a repo with open habits, when the developer runs `learn`, then the first round asks only frontier questions, each with a best guess.
2. Given an answer that settles a prerequisite (for example "Pinia, not Vuex"), when the next round is computed, then dependent questions appear ("setup stores or option stores?") and impossible ones disappear.
3. Given the developer stops early, then everything answered so far is saved and the rest stays open, not guessed.

### Edge cases
- Repo with no Vue code: say so, write nothing.
- `scan` run again after answers: confirmed rules stay (principle 4), only counts refresh.
- `CLAUDE.md` already has the import line: do not ask, do not add twice.
- Learn on a habit where the repo's own notes (`AGENTS.md`, `.cursor/rules`) disagree with the code: show both in the question's "why".

## Requirements

### Functional requirements
- **FR-001**: `scan` MUST write `.codeprint/conventions.md` from the profile after every scan.
- **FR-002**: `scan` MUST offer the `CLAUDE.md` import line once, under the same rules as today's first feature run.
- **FR-003**: `learn` MUST ask only about open habits, never settled or confirmed ones.
- **FR-004**: `learn` MUST order questions by a dependency map between habits, asking a dependent habit only after its prerequisite is settled.
- **FR-005**: Each `learn` question MUST show code from the developer's own repo, two ways, differing in one thing, with a best guess pre-selected.
- **FR-006**: `learn` MUST write answers through the existing bounded-edit path (`profile.mjs apply`), and render `conventions.md` at the end.
- **FR-007**: `learn` MUST NOT modify any file outside `.codeprint/` except the optional `CLAUDE.md` line.
- **FR-008**: `learn` MUST work with nobody to answer (headless): it saves nothing new and says so.
- **FR-009**: `learn` MUST ask at most 5 questions per round and at most 3 rounds, and save answers after each round.
- **FR-010**: For a mixed habit, `learn` MUST phrase the question as the direction for new code and record that existing code is left as it is.
- **FR-011**: `scan` MUST end with a one-line suggestion to run `learn` when open habits remain, and MUST NOT ask style questions itself.

### Key entities
- **Habit dependency**: a prerequisite habit and option, and the habits it unlocks or rules out.
- **Learn session**: rounds of questions, the answers so far, and where it stopped.

## Success criteria
- **SC-001**: After `scan` and a yes, a fresh Claude session follows a settled rule in a recorded run on at least two fixture repos.
- **SC-002**: A `learn` session on `dashboard-split` asks no question about a settled habit, and every question respects the dependency map (checked by a grader).
- **SC-003**: A full `learn` session takes under five minutes of the developer's time for a typical repo.

## Assumptions
- Matt Pocock's grilling method (github.com/mattpocock/skills, MIT) is adapted into codeprint's own instructions with credit, not required as a separate install.
- `learn` uses the existing question page, with the terminal fallback.
- Glossary and architecture records are out of scope (roadmap).
