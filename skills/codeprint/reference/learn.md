# Learn: settle the open habits before building anything

`/codeprint:codeprint learn` asks about the habits the developer's code leaves open (mixed, or too few examples), in up to three short rounds, and writes the answers into `.codeprint/conventions.md`. Nothing is built. No source file changes; the only file outside `.codeprint/` it may touch is `CLAUDE.md`, through the same one-line offer as everywhere else.

The stages are A · Read, B · Ask, D · Remember. There is no C: nothing is built.

## The method

Adapted from Matt Pocock's grilling skill ([github.com/mattpocock/skills](https://github.com/mattpocock/skills), MIT; notice in [THIRD_PARTY_NOTICES.md](../../../THIRD_PARTY_NOTICES.md)), in codeprint's own terms:

- **Habits form a tree.** Some only make sense once another is settled: setup or option stores only once Pinia is the store library; typed props only in TypeScript; `defineModel()` only in `<script setup>`. The map is data, in [stacks/vue-deps.json](../stacks/vue-deps.json) and, for Node.js (error classes only once failures are thrown; thin handlers only when database calls sit outside them), [stacks/node-deps.json](../stacks/node-deps.json).
- **Ask in rounds.** Each round asks only what can be asked now without guessing at an answer not given yet. A question that depends on another question in the same round waits for the next round. `profile.mjs frontier` works this out; do not choose by feel.
- **Every question comes with a recommended answer, already selected**, and is worded so that accepting it is one key press: "New code names handlers onX; existing code stays as it is?" Pressing the pre-selected option is the "yes".
- **Answers move the line.** "Pinia, not Vuex" opens the question about store style for the next round; "Vuex" rules it out. Recompute after every round.
- **Facts are your job; decisions are the developer's.** Never ask what the code or the repo's own notes can tell you. Read files, count, and record what you find (`profile.mjs read`, with the rule in the repo's own words and no more than the files show). Put only the choices to the developer.
- **Stop when the tree is done, or when they stop.** At most 5 questions a round and 3 rounds. Everything answered is saved after each round; what is left stays open, never guessed.

The developer picks; Claude writes. Each question shows two versions of a few lines of their own code, written by you, differing only in the habit. They never have to write code.

## Steps

`<skill>` is the skill folder, as in SKILL.md. Run every command exactly as written: one per Bash call, from the repo root.

### 0. Who answers

If you have the AskUserQuestion tool, a person is here: go on. If you do not (as in `claude -p`), check whether an answers file stands in for them:

```bash
node "<skill>/scripts/scorer.mjs" answerer
```

If it says nobody can answer, stop here with this one line, and write nothing (no scan, no `.codeprint/` files, no `CLAUDE.md`):

```
Nobody is here to answer, so I saved nothing new. Run /codeprint:codeprint learn in a session where you can answer; nothing is guessed in the meantime.
```

### 1. A · Read

As stage A in [workflow.md](workflow.md#a--read): detect the stack (Vue 3 or Node.js; otherwise say so and stop), scan if there is no profile or it is over 14 days old, and read the repo's own notes on style. Say the A line the script ends with (`merge-scan`, or `show --stage` when no scan is needed).

### 2. B · Ask, one round at a time

Start with round 1. For round `n`:

```bash
node "<skill>/scripts/profile.mjs" frontier --profile .codeprint/profile.json --round <n> --asked <every habit id asked in earlier rounds, comma-separated>
```

Leave `--asked` out in round 1. It prints one of:

- **Read these first**: habits only reading can settle. Read up to eight relevant files for each, record it with `profile.mjs read` (as in the workflow, stage A), then run `frontier` again. Some turn out settled and are never asked.
- **The round's B line and an "Ask" list**: write one question for each habit on it, in that order. Say the B line `frontier` ends with, as the first line of your next message.
- **Nothing left to ask**, or **the last round**: go to step 3.

For each habit on the Ask list, get real code from the repo:

```bash
node "<skill>/scripts/profile.mjs" excerpt --profile .codeprint/profile.json --habit <id>
```

It prints up to three excerpts from the developer's own files, with paths and line numbers. Pick one (for a mixed habit, one that shows the way the repo does it most), trim it to 5-25 lines that show the habit, and write the question from it: see "Writing a question" below.

Write all the round's questions to `.codeprint/tmp/learn-<n>.json` (the batch format in [question-design.md](question-design.md#the-batch-format), plus the learn fields below) and ask:

```bash
node "<skill>/scripts/scorer.mjs" ask --batch .codeprint/tmp/learn-<n>.json --profile .codeprint/profile.json --timeout 540 --out .codeprint/tmp/learn-<n>-answers.json
```

Same exits as in a feature: 0 is answered, 1 is a refused batch (fix what it lists: it also refuses a question about a settled habit, one asked before its prerequisite, and a mixed habit not asked as a direction), 2 is no browser (ask in the terminal, [workflow](workflow.md#terminal-fallback), then run it with `--answers .codeprint/tmp/learn-<n>-replies.json`). With no AskUserQuestion tool, add `--answers guess`; the answers file found in step 0 then answers. In learn, "skip" and "guess" mean "leave it open": nothing is recorded for that habit.

If the result's `status` is `unanswered`, nobody answered: say the line from step 0 and stop, without `apply`.

Save the round, then render:

```bash
node "<skill>/scripts/profile.mjs" apply --profile .codeprint/profile.json --answers .codeprint/tmp/learn-<n>-answers.json --write
node "<skill>/scripts/profile.mjs" render --profile .codeprint/profile.json --out .codeprint/conventions.md
```

`apply` prints what it learned and ends with the round's D line; say it. For an own-version answer, map it with `--own` as in the workflow.

Then decide whether there is another round:

- The developer chose "Stop here" on the page, closed it, or let it time out (`status` is `closed` or `timeout`, or every question was left open): stop.
- `n` is 3: stop.
- Otherwise run `frontier` with `--round <n+1>` and `--asked` listing every habit asked so far (answered or left open). It shows what the answers opened up.

### 3. D · Remember

Make the CLAUDE.md offer: `node "<skill>/scripts/profile.mjs" claude-md --profile .codeprint/profile.json`, and do what it says ([workflow](workflow.md#the-claudemd-offer)).

Summarise in a few lines:

```
D · Remember — 6 confirmed, 1 left open; see .codeprint/conventions.md
2 rounds, 7 questions. New code will now: <one short line per rule you learned, in plain words>.
Existing code is left as it is; the rules decide new code.
Still open: <habits left open, in plain words, or "nothing">. codeprint asks about them when a feature touches them.
```

Never change a source file during `learn`, and never offer to.

## Writing a question

The rules in [question-design.md](question-design.md) apply (plain words, evidence in `why`, one thing differs, a best guess), with these differences:

- **The code is the developer's own.** Start from the excerpt. One option is the excerpt as it is, or as close as the habit allows; the other is the same lines written the other way. Same names, same order, same everything else. Set `excerptFrom` to the excerpt's `path:from-to`.
- **A mixed habit is a direction for new code, never "which is better".** `frontier` marks these ("ask it as the direction for new code"). Set `"direction": true`. Word the title as the recommended answer, so "yes" accepts it, and say that existing code stays:
  - title: "New code names event handlers onX; existing code stays as it is?"
  - why: "Your code does both: 4 components use onX, 3 use handleX."
  - affects: "Decides how new code names handlers. Nothing that exists is changed."
- **A habit with too few examples** is a choice for when it comes up:
  - title: "When a component supports v-model, which do you want?"
  - why: "Your repo has no example yet." or "Only 2 files show it, both with defineModel()."
  - affects: "Decides how the next component with v-model is written."
- **The best guess** (`guess`): for a mixed habit, the way most of the code does it; for one with too few examples, what fits the rest of the repo. When the repo's own notes (`AGENTS.md`, `.cursor/rules/`, `CONTRIBUTING.md`) say one thing and the code another, put both in `why` ("Your AGENTS.md says prefer ref(); 5 files use reactive()") and make the notes' choice the guess.

The batch for a round:

```json
{
  "feature": "Learn your style",
  "mode": "learn",
  "round": 1,
  "questions": [
    {
      "id": "q1",
      "habitId": "vue.handler-naming",
      "direction": true,
      "excerptFrom": "src/components/TeamFilter.vue:12-27",
      "title": "New code names event handlers onX; existing code stays as it is?",
      "why": "Your code does both: 4 components use onX, 3 use handleX.",
      "affects": "Decides how new code names handlers. Nothing that exists is changed.",
      "kind": "pick",
      "options": [
        { "label": "onSomething", "value": "on", "lang": "vue", "code": "..." },
        { "label": "handleSomething", "value": "handle", "lang": "vue", "code": "..." }
      ],
      "guess": 0,
      "traitRevealed": "naming event handlers"
    }
  ]
}
```

| Field | Rules |
| --- | --- |
| `mode` | `"learn"`. The page then shows the round and the stages A, B and D, and "skip" leaves a habit open instead of guessing |
| `round` | 1 to 3 |
| `questions` | At most 5 |
| `questions[].excerptFrom` | Required: the `path:from-to` the code was taken from |
| `questions[].direction` | `true` exactly when the code is mixed on the habit; the page then says that existing code stays as it is, and the rule is recorded as one for new code |
