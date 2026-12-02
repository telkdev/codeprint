# Retro: rules from a scan, and a learn session

**Date**: 2026-12-02 · **Releases**: 0.4.0 (scan writes rules), 0.5.0 (learn) · **Status**: proposals only; nothing here has been applied.

## What happened

- Both releases shipped as planned in tasks.md, one commit each. The constitution check in plan.md still holds: `learn` only shows choices (1), reads before asking and refuses a round with a settled habit (2), can stop after any round and never guesses (3), writes through `profile.mjs apply` (4), touches nothing outside `.codeprint/` except the `CLAUDE.md` line, now written by a script after a yes (5), and every new README claim points at a recorded run with its limits (6).
- Recorded: 2 scans, 6 new-session runs after a scan, 2 answered learn sessions (fixture, real project), 1 learn with nobody to answer, 3 new-session runs after learn. 14 runs, over the 6 to 8 planned, because the first comparison turned out not to compare anything (below).

## What went wrong, or nearly

1. **Six runs measured nothing.** The first fresh-session runs were made in a session scratchpad folder, where Claude Code does not load `CLAUDE.md`. The "with import" runs were really "without", and still scored 100. Only a no-tools probe ("quote the rule, or say NONE") caught it. `e2e.mjs` now refuses such a folder, but the deeper lesson is that a with/without test needs a check that the "with" condition actually took effect.
2. **The 0.4.0 comparison could not show an effect.** On small consistent fixtures every condition, including "codeprint never ran", wrote the same style, because the session reads neighbouring files. The useful comparison only came after `learn`, on a mixed repo with answers that go against the majority.
3. **"Without the import line" is not "without the rules".** When `.codeprint/` is committed, sessions found `conventions.md` with `git ls-files` and followed it, in 3 of 3 such runs. The line is a guarantee, not the only path.
4. **Fresh npm installs broke mid-session.** The registry mirror lacked a just-published transitive version, and fixtures have no lockfile. Worked around with `--without-codeprint` (reuse an installed copy).
5. **The spec put the learn hint in the release before learn.** FR-011 (0.4.0) points to a command that only exists in 0.5.0. 0.4.0 shipped a hint without it; 0.5.0 changed the wording.
6. **A latent bug in `open`.** A habit only reading can settle, recorded with no examples, was treated as unread forever. Found by `frontier`'s tests; fixed in both.
7. **Real-project excerpts are source.** Learn questions quote the project's code, so recorded rounds on a real project would commit third-party source. `e2e.mjs` now redacts option code there, which also means the grader cannot check those options.
8. **Working on two releases in one tree.** 0.5.0 code had to be parked while 0.4.0 was verified and committed. It worked, but it was easy to get wrong.

## Proposals

Each is a candidate for a later change; none is applied.

1. **e2e: verify the condition.** Before a `--claude-md import` run, run the no-tools probe in the same folder and record whether the rules were in context; refuse to record if not. Cost: one cheap call per run.
2. **Fixtures: commit lockfiles**, or install once per fixture and copy, so a registry hiccup cannot block a recording.
3. **Measure the import on a bigger, messier repo.** The mixed-fixture result is one run per condition, with answers chosen to differ from the code. Repeat on a real project (v3-admin-vite, after `learn`) at least three times per condition before stating a rate.
4. **Say in the README that committing `.codeprint/` alone often works, and the line makes it reliable** (finding 3), once proposal 3 has numbers.
5. **Revisit the learn budget against SC-003.** 15 questions at the page's 30 seconds each is 7.5 minutes, over the 5-minute criterion; the recorded sessions asked 7 and 9 (about 4 minutes, estimated, not measured). Options: a session cap of 10, or a pilot with a person to measure real answer time.
6. **Cut the cost of reading before round 1.** Learn sessions cost $1.11 and $1.45, mostly reading the four judgment habits. A cache of what was read (dated, in the profile's history) would let a second session skip it.
7. **Spec template: one release per user story.** A requirement that names another release's command belongs to that release (finding 5).
8. **Constitution: name the script.** Principle 5 could say the `CLAUDE.md` line is written only by `profile.mjs claude-md` after a yes, so the rule is checkable.
9. **Audit older real-project runs** for excerpts of the project's source in feature batches (`eval/runs/real-*`), and apply the same redaction if needed.
10. **Learn questions on read habits.** The judgment habits with a low cost of a wrong guess (template conditions, derived state) are never read or asked in `learn`. Decide whether that is right, or offer them in round 3 when the budget has room.
11. **Release branches.** For a two-release feature, cut the second release's work on its own branch from the first release's commit, instead of parking files.
