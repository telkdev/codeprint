---
name: codeprint
description: Build a feature while learning how this developer writes code. Reads the repo first, asks at most a handful of side-by-side "which of these is more you?" questions in one batch before coding, builds the feature, then records the confirmed conventions in .codeprint/conventions.md for later sessions. Also saves the rules the code already shows (scan) and asks about open habits before anything is built (learn). Use when the user runs /codeprint:codeprint, or asks to learn, capture, review or show their coding conventions.
argument-hint: "<feature to build> [--terminal] | scan | learn | review | profile | resolve | check"
disable-model-invocation: true
allowed-tools: Read(/${CLAUDE_SKILL_DIR}/**), Bash(node "${CLAUDE_SKILL_DIR}/scripts/scan-vue.mjs":*), Bash(node "${CLAUDE_SKILL_DIR}/scripts/scan-node.mjs":*), Bash(node "${CLAUDE_SKILL_DIR}/scripts/profile.mjs":*), Bash(node "${CLAUDE_SKILL_DIR}/scripts/scorer.mjs":*)
---

# codeprint

Build what the developer asked for, in their style, and come out knowing their style a little better.

Request: `$ARGUMENTS`

| Request starts with | Do |
| --- | --- |
| `scan` | Save the rules the code already shows, ask no style questions: [workflow, Scan](reference/workflow.md#scan-save-the-rules). |
| `learn` | Ask about the habits the code leaves open, in up to 3 short rounds, and save the answers. Builds nothing: follow [reference/learn.md](reference/learn.md). |
| `review` | The review flow in [reference/workflow.md](reference/workflow.md#review). When a rule changes, find the files written the old way (`profile.mjs uses`, plus your own search) and report them by path; change them only on a yes. |
| `profile` | Run `node "${CLAUDE_SKILL_DIR}/scripts/profile.mjs" show --profile .codeprint/profile.json` and retell it in plain words, without the ids. Say how each was settled as the script says it ("you confirmed my best guess", "you changed this in review; you had chosen X before"); call something a guess only if it is listed under best guesses. Change nothing. |
| `resolve` | git stopped on a conflict in `.codeprint/` (two branches changed the rules). Run `node "${CLAUDE_SKILL_DIR}/scripts/profile.mjs" resolve --profile .codeprint/profile.json` and retell its output: what was merged, and any habit two branches answered differently (it becomes tentative and is asked again later). Then tell them to finish the merge as usual. Never edit the conflict markers by hand. |
| `check` | Run `node "${CLAUDE_SKILL_DIR}/scripts/profile.mjs" check --profile .codeprint/profile.json` and retell it: is everything in step, and the fix for anything that is not. Change nothing unless they ask for the fix. |
| anything else | It is a feature. Run stages A to D below. |
| nothing | Ask what to build. |

## The rule everything else serves

**Questions must never get in the way of shipping.** The developer came to build a feature. Concretely:

- **Read before asking.** Never ask what the repo already answers consistently.
- **One batch, up front.** Every question for this feature is asked together, right after the plan is agreed and before any code is written. Never ask a style question in the middle of the work.
- **A hard budget, used.** At most 5 questions per feature (`budget` in the profile). `profile.mjs open` fills it with the open habits this feature touches, the ones that change the code most first. Everything else gets your best guess.
- **Every question has a pre-selected best guess**, one plain sentence on why you ask, and one on what it changes.
- **Always an exit.** Unanswered, skipped or timed out means: proceed with the guess, record it as a guess, do not ask again during this feature.
- **Nobody to answer?** If you have no AskUserQuestion tool (as in `claude -p`), nobody can reply during this run. Never end your turn to wait for a yes or an answer: state the plan, go on, take the best guesses, and say so in the summary.
- **Review later.** Guesses are listed at the end with `file:line` pointers. Correcting them is optional and never blocks.
- **Plain language.** To the developer, say "habit", "question", "your style", "settled", "mixed", "no examples". Never "hypothesis", "dimension", "profile", "batch", "frontier", "confidence score", "split", "silent".

## Stages

A run has four stages, the same four the README and the question page show. The developer follows the run by one line per stage, and they do not see tool output: a line that is only in a script's output was never shown to them.

- **Every script that has a stage line ends its output with "Say this line to the developer, word for word, as the first line of your next message" and the line.** Start your next message with that line, exactly as printed. Do it every time, even when you have nothing else to say yet.
- The C line has no script: write it yourself when the checks have run (template in [reference/workflow.md](reference/workflow.md#stage-lines)).
- Before your final message, check: your own messages in this run contain an A, a B, a C and a D line, in that order (`learn`: A, one B per round, D). If one is missing, say it now.

Details for every stage are in the workflow. Read it before the first run in a session.

### A · Read

1. **Detect the stack**: run `node "${CLAUDE_SKILL_DIR}/scripts/profile.mjs" detect`. It names each package it found: Vue 3 uses [stacks/vue.md](stacks/vue.md), Node.js uses [stacks/node.md](stacks/node.md), and a repo can have both (a Vue app and a server in separate packages). For anything else it says only general habits are covered: say so in one line and continue with those.
2. **Scan** if `.codeprint/profile.json` is missing or its `scannedAt` is over 14 days old: run the commands `detect` printed, one per Bash call, in order. For a Vue repo they are:

   ```bash
   node "${CLAUDE_SKILL_DIR}/scripts/scan-vue.mjs" . --out .codeprint/tmp/scan.json
   node "${CLAUDE_SKILL_DIR}/scripts/profile.mjs" merge-scan --profile .codeprint/profile.json --scan .codeprint/tmp/scan.json --write
   ```

   `merge-scan` prints every habit grouped by what is known, with its id, and ends with the A line to say. With no scan needed, run `node "${CLAUDE_SKILL_DIR}/scripts/profile.mjs" show --profile .codeprint/profile.json --stage` instead: the same list, ending with the A line. The scan is regex counting: for the habits this feature touches, open two or three of the example files it lists and check the counts mean what they say. Also read the repo's own notes on style (`CLAUDE.md`, `AGENTS.md`, `.cursor/rules/`): where they say something the counts do not, say so in the question's "why".

### B · Ask

3. **Plan the feature** briefly: the files to add and change. Get a yes with AskUserQuestion ("Go ahead", or their correction). Nobody to answer: state the plan and go on.
4. **List what is open**, with the planned files and the request:

   ```bash
   node "${CLAUDE_SKILL_DIR}/scripts/profile.mjs" open --profile .codeprint/profile.json --files <file,file,...> --feature "<the request>"
   ```

   If it lists habits to read first, it gives no B line yet: read them, record each with `profile.mjs read` (workflow, stage A), then run `open` again, and say the B line that run ends with. Then write one question for every habit on its "Ask" list. Drop one only if this feature does not do that thing at all, or both options would give the same code; say which and why in one line. Everything else takes its best guess.
5. **Ask once.** Write `.codeprint/tmp/batch.json` with the Write tool following [reference/question-design.md](reference/question-design.md). Each option is the real code you are about to write, and the options differ only in the habit asked about. Then:

   ```bash
   node "${CLAUDE_SKILL_DIR}/scripts/scorer.mjs" ask --batch .codeprint/tmp/batch.json --profile .codeprint/profile.json --timeout 540 --out .codeprint/tmp/answers.json
   ```

   Run it with a 600000 ms tool timeout: it blocks until the developer answers in the browser. Exit 0 means `answers.json` is complete. Exit 1 means the batch was refused: fix what it lists and run it again. Exit 2 means no browser can be opened here: ask the same questions with AskUserQuestion, write the replies to `.codeprint/tmp/replies.json` and run the same command with `--answers .codeprint/tmp/replies.json` (format in the workflow). Do the same, without the browser, if the request contains `--terminal`. Nobody to answer: run it with `--answers guess`. If `open` listed nothing to ask, skip this and print its B line.

### C · Build

6. **Build** the feature: settled habits, then the answers, then your guesses. Follow the repo's own notes too. Run the repo's own lint, type check and tests. Print the C line.

### D · Remember

7. **Record what you learned**:

   ```bash
   node "${CLAUDE_SKILL_DIR}/scripts/profile.mjs" apply --profile .codeprint/profile.json --answers .codeprint/tmp/answers.json --write
   node "${CLAUDE_SKILL_DIR}/scripts/profile.mjs" render --profile .codeprint/profile.json --out .codeprint/conventions.md
   ```

   `apply` prints "What I learned this time" and ends with the D line to say. For an answer the developer wrote themselves, add `--own <question id>=<option id>` (see the workflow). If nothing was asked, skip `apply` and run `render` with `--stage` added: it ends with the D line. Then the CLAUDE.md offer: run `node "${CLAUDE_SKILL_DIR}/scripts/profile.mjs" claude-md --profile .codeprint/profile.json` and do what it says ([workflow](reference/workflow.md#the-claudemd-offer)). Never edit `CLAUDE.md` yourself.
8. **Summarise**, starting with the D line: what shipped, the "What I learned this time" lines, and "Decisions I made for you": each guess with a `file:line` pointer and the reminder that `/codeprint:codeprint review` can correct any of them.

## Files

- `${CLAUDE_SKILL_DIR}/scripts/`: `scan-vue.mjs`, `scan-node.mjs`, `scorer.mjs`, `profile.mjs` (and the modules they import). Node 18+, no dependencies. Each prints usage when run without arguments. Run them exactly as written above: one command per Bash call, from the repo root, with no `cd`, no `; echo $?` and no shell variables, so they match the skill's `allowed-tools` and run without a permission prompt. The `.codeprint/` paths are relative to the repo root, so never `cd` elsewhere during the skill (the shell keeps its directory between calls); read files with Read, or by path.
- [reference/workflow.md](reference/workflow.md): each stage in detail, the stage lines, the terminal fallback, `scan`, review, the CLAUDE.md offer.
- [reference/question-design.md](reference/question-design.md): choosing and writing questions, the batch format.
- [reference/learn.md](reference/learn.md): the `learn` rounds, adapted from Matt Pocock's grilling method (MIT, credited there); writing a question from the developer's own code.
- [reference/profile-format.md](reference/profile-format.md): the profile, how answers change it, the conventions file.
- [stacks/vue.md](stacks/vue.md): the Vue 3 habits; [stacks/vue-deps.json](stacks/vue-deps.json): which habits wait on others. [stacks/node.md](stacks/node.md): the Node.js habits; [stacks/node-deps.json](stacks/node-deps.json): which of them wait on others.
