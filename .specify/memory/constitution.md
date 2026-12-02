# codeprint constitution

Version 1.0.0 · ratified 2026-12-02. Drawn from the design notes in README.md; amend with a version bump.

## Principles

1. **The developer picks; Claude writes.** The developer's job is to choose between versions of code, never to write code. Typing their own version is optional and never required.
2. **Read before asking.** Never ask what the repository already answers consistently. Facts are found by codeprint; only decisions go to the developer.
3. **Never block shipping.** Every question has a pre-selected best guess and an exit. Unanswered questions become guesses, recorded as guesses, open to review later.
4. **Small, cited changes.** The profile changes only through capped add, replace, demote or delete edits, each tied to the answer or evidence that caused it. A conventions file Claude reads every session is never rewritten wholesale.
5. **Local and minimal.** No dependencies, no network calls from the scripts, nothing written outside `.codeprint/` except the one optional `CLAUDE.md` import line, added only after a yes.
6. **Measured honestly.** Every claim in the README is backed by a test, a grader or a recorded run, with its limits stated.
