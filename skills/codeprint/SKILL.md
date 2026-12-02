---
name: codeprint
description: Build a feature while learning how this developer writes code. Reads the repo first, asks at most a handful of side-by-side "which of these is more you?" questions in one batch before coding, builds the feature, then records the confirmed conventions in .codeprint/conventions.md for later sessions. Use when the user runs /codeprint:codeprint, or asks to learn, capture, review or show their coding conventions.
argument-hint: "<feature to build> [--terminal] | scan | review | profile"
disable-model-invocation: true
allowed-tools: Read(/${CLAUDE_SKILL_DIR}/**), Bash(node "${CLAUDE_SKILL_DIR}/scripts/scan-vue.mjs":*), Bash(node "${CLAUDE_SKILL_DIR}/scripts/profile.mjs":*), Bash(node "${CLAUDE_SKILL_DIR}/scripts/scorer.mjs":*)
---

# codeprint

Build what the developer asked for, in their style, and come out knowing their style a little better.

Request: `$ARGUMENTS`

| Request starts with | Do |
| --- | --- |
| `scan` | Steps 1-2 only, then show a short summary of what the repo answers and what it leaves open. |
| `review` | The review flow in [reference/workflow.md](reference/workflow.md#review). |
| `profile` | Run `node "${CLAUDE_SKILL_DIR}/scripts/profile.mjs" show --profile .codeprint/profile.json` and retell it in plain words, without the ids. Change nothing. |
| anything else | It is a feature. Run all seven steps below. |
| nothing | Ask what to build. |

## The rule everything else serves

**Questions must never get in the way of shipping.** The developer came to build a feature. Concretely:

- **Read before asking.** Never ask what the repo already answers consistently.
- **One batch, up front.** Every question for this feature is asked together, right after the plan is agreed and before any code is written. Never ask a style question in the middle of the work.
- **A hard budget.** At most 5 questions per feature (`budget` in the profile), the ones that change the code most. Everything else gets your best guess.
- **Every question has a pre-selected best guess**, one plain sentence on why you ask, and one on what it changes.
- **Always an exit.** Unanswered, skipped or timed out means: proceed with the guess, record it as a guess, do not ask again during this feature.
- **Nobody to answer?** If you have no AskUserQuestion tool (as in `claude -p`), nobody can reply during this run. Never end your turn to wait for a yes or an answer: state the plan, go on, take the best guesses, and say so in the summary.
- **Review later.** Guesses are listed at the end with `file:line` pointers. Correcting them is optional and never blocks.
- **Plain language.** To the developer, say "habit", "question", "your style". Never "hypothesis", "dimension", "profile", "batch", "confidence score".

## Steps

Details for every step are in [reference/workflow.md](reference/workflow.md). Read it before the first run in a session.

1. **Detect the stack** from `package.json`. Vue 3: use [stacks/vue.md](stacks/vue.md). Anything else: say in one line that only general habits are covered, and continue with those.
2. **Scan** if `.codeprint/profile.json` is missing or its `scannedAt` is over 14 days old:

   ```bash
   node "${CLAUDE_SKILL_DIR}/scripts/scan-vue.mjs" . --out .codeprint/tmp/scan.json
   node "${CLAUDE_SKILL_DIR}/scripts/profile.mjs" merge-scan --profile .codeprint/profile.json --scan .codeprint/tmp/scan.json --write
   ```

   `merge-scan` prints every habit grouped by what is known, with its id; you do not need to read `profile.json`. It also creates `.codeprint/.gitignore`. The scan is regex counting. For the habits this feature touches, open two or three of the example files it lists and check the counts mean what they say. For the habits it cannot count (the catalog says which), read the code and record what you saw with `profile.mjs read`, as in the workflow.
3. **Plan the feature** briefly: the files to add and change. Get a yes with AskUserQuestion ("Go ahead", or their correction). Nobody to answer: state the plan and go on.
4. **Ask once.** Pick the open habits this feature touches, keep the top ones within budget, and write `.codeprint/tmp/batch.json` with the Write tool following [reference/question-design.md](reference/question-design.md). Each option is the real code you are about to write. Then:

   ```bash
   node "${CLAUDE_SKILL_DIR}/scripts/scorer.mjs" ask --batch .codeprint/tmp/batch.json --profile .codeprint/profile.json --timeout 540 --out .codeprint/tmp/answers.json
   ```

   Run it with a 600000 ms tool timeout: it blocks until the developer answers in the browser. Exit 0 means `answers.json` is complete (anything unanswered already holds the best guess). Exit 2 means no browser can be opened here: ask the same questions with AskUserQuestion, write the replies to `.codeprint/tmp/replies.json` and run the same command with `--answers .codeprint/tmp/replies.json` (format in the workflow). Do the same, without the browser, if the request contains `--terminal`. Nobody to answer: run it with `--answers guess`. If nothing is open for this feature, skip this step and say so in one line.
5. **Build** the feature: settled habits, then the answers, then your guesses. Run the repo's own lint and tests.
6. **Record what you learned**:

   ```bash
   node "${CLAUDE_SKILL_DIR}/scripts/profile.mjs" apply --profile .codeprint/profile.json --answers .codeprint/tmp/answers.json --write
   node "${CLAUDE_SKILL_DIR}/scripts/profile.mjs" render --profile .codeprint/profile.json --out .codeprint/conventions.md
   ```

   For an answer the developer wrote themselves, add `--own <question id>=<option id>` to `apply` (see the workflow). `apply` changes the profile only through a short list of edits, each tied to one answer, and saves that list under `.codeprint/changes/`. If nothing was asked, skip `apply` but still run `render`: every run leaves an up-to-date `conventions.md`. On the very first run, offer once to add the line `@.codeprint/conventions.md` to `CLAUDE.md`. Never edit `CLAUDE.md` otherwise, and never without a yes: with nobody to answer, leave `claudeMdImport` as it is and mention the line in the summary.
7. **Summarise**: what shipped, the "What I learned this time" lines that `apply` printed, and "Decisions I made for you": each guess with a `file:line` pointer and the reminder that `/codeprint:codeprint review` can correct any of them.

## Files

- `${CLAUDE_SKILL_DIR}/scripts/`: `scan-vue.mjs`, `scorer.mjs`, `profile.mjs`. Node 18+, no dependencies. Each prints usage when run without arguments. Run them exactly as written above: one command per Bash call, from the repo root, with no `cd`, no `; echo $?` and no shell variables, so they match the skill's `allowed-tools` and run without a permission prompt. The `.codeprint/` paths are relative to the repo root, so never `cd` elsewhere during the skill (the shell keeps its directory between calls); read files with Read, or by path.
- [reference/workflow.md](reference/workflow.md): each step in detail, the terminal fallback, review, the CLAUDE.md offer.
- [reference/question-design.md](reference/question-design.md): choosing and writing questions, the batch format.
- [reference/profile-format.md](reference/profile-format.md): the profile, how answers change it, the conventions file.
- [stacks/vue.md](stacks/vue.md): the Vue 3 habits. [stacks/node.md](stacks/node.md): planned, not usable yet.
