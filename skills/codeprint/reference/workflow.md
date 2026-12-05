# Workflow

The four stages from SKILL.md in detail (A · Read, B · Ask, C · Build, D · Remember), the line to print at each, then the terminal fallback, `scan`, review, and the CLAUDE.md offer.

## Stage lines

Print one short line as each stage starts or ends, so the developer can follow the run at a glance. The same four letters are used in the README and on the question page. Plain words only: "settled", "mixed", "too few examples", never the profile's status names.

| Stage | Printed by | Template | Example |
| --- | --- | --- | --- |
| A | `merge-scan` | `A · Read — <n> files, <c> components: <s> habits settled, <m> mixed, <z> with too few examples` | `A · Read — 74 files, 22 components: 13 habits settled, 2 mixed, 5 with too few examples` |
| A (no scan needed) | `show --stage` | `A · Read — using what I learned on <date>: <s> settled (<x> from your code, <y> you confirmed), <m> mixed, <z> with too few examples` | `A · Read — using what I learned on 2026-12-02: 14 settled (12 from your code, 2 you confirmed), 1 mixed, 4 with too few examples` |
| B | `open` (once nothing is left to read) or `frontier` | `B · Ask — <n> questions, <time>` or `B · Ask — nothing to ask: ...` | `B · Ask — 3 questions, about 2 minutes` |
| B (after) | `scorer.mjs` | `B · Ask — <a> answered, <g> left to the best guess` (`learn`: `left open`) | `B · Ask — 2 answered, 1 left to the best guess` |
| C | you | `C · Build — <files>; <checks>` | `C · Build — 3 files added, 1 changed; lint, type check and 72 tests pass` |
| D | `apply`, or `render --stage` when nothing was asked | `D · Remember — <c> confirmed, <g> still a guess; see .codeprint/conventions.md` | `D · Remember — 2 confirmed, 1 still a guess; see .codeprint/conventions.md` |

Each script ends its output with `Say this line to the developer, word for word, as the first line of your next message (they do not see tool output):` and the line. Do that: start your next message with it, exactly. The developer does not see tool output, so a line you do not repeat was never shown. If you drop a question from the B list, the line counts the questions actually asked (change the number, nothing else). Keep the lines to one line each; the summary at the end carries the detail. Before your last message, check that your own messages hold an A, a B, a C and a D line.

Paths: `SKILL.md` gives the absolute path of the skill folder in its commands. Wherever this file writes `<skill>`, use that path.

Everything codeprint writes goes in `.codeprint/` at the root of the developer's repo:

| Path | What | Commit it? |
| --- | --- | --- |
| `.codeprint/profile.json` | What is known about the developer's habits, with evidence and history | Yes |
| `.codeprint/conventions.md` | The rules, written out for Claude to read every session | Yes |
| `.codeprint/changes/<date>-<feature>.json` | The edits one feature made to the profile, each tied to an answer | Yes |
| `.codeprint/tmp/` | `scan.json`, `batch.json`, `answers.json` for the feature in progress | No |

`merge-scan --write` creates `.codeprint/.gitignore` (the single line `tmp/`) on the first run.

## A · Read

### 1. Detect the stack

```bash
node "<skill>/scripts/profile.mjs" detect
```

It reads `package.json` at the repo root, the folders its `workspaces` or `pnpm-workspace.yaml` name (one level deep), and `client/`, `web/`, `frontend/`, `server/`, `api/` or `backend/` when they have a `package.json` of their own, and says what each package is:

- **Vue 3**: `vue` at version 3. The catalog is [stacks/vue.md](../stacks/vue.md).
- **Node.js**: no front-end framework, and a server framework (`express`, `fastify`, `koa`, `@hapi/hapi`, `hono`, `restify`, `polka`), a `bin` field or `engines.node`. The catalog is [stacks/node.md](../stacks/node.md).
- **Not covered**: NestJS, Next.js, Nuxt, React, Svelte, Angular, Vue 2, or nothing to go on. Say so in one line ("codeprint only knows Vue 3 and Node.js habits so far; I'll cover the general ones") and use the general habits at the end of this file. Never stop the feature because the stack is unsupported.

**A repo with both** (a Vue app in `web/` and a server in `server/`, say): each package is scanned in its own folder (a scanner skips any folder with a `package.json` of its own, so the root package's scan never counts the other one), and both go into the one profile; the ids do not clash (`vue.`, `node.`). Each planned file follows its package: a `.vue` file is Vue, any other file follows the deepest package folder that holds it. A feature that touches both still gets one set of questions, within the one budget of 5. Server code inside the Vue app's own package (a `server/` folder with no `package.json` of its own) stays Vue: say in one line that Node.js habits are not asked there.

### 2. Scan

Scan when there is no profile, when `scannedAt` is more than 14 days old, or when the developer runs `/codeprint:codeprint scan`. Run the commands `detect` printed, one per Bash call, in order. For a Vue repo:

```bash
node "<skill>/scripts/scan-vue.mjs" . --out .codeprint/tmp/scan.json
node "<skill>/scripts/profile.mjs" merge-scan --profile .codeprint/profile.json --scan .codeprint/tmp/scan.json --write
```

For a Node.js repo the first is `scan-node.mjs . --out .codeprint/tmp/scan-node.json`, and `merge-scan` takes that file. For a repo with both, each scanner gets its package folder, and one `merge-scan` takes both files, comma-separated (`--scan .codeprint/tmp/scan.json,.codeprint/tmp/scan-node.json`); it says one A line.

`scan-vue.mjs` and `scan-node.mjs` count, per habit, how many files show each option, and list example files. `merge-scan` turns counts into a status for each habit:

- **consistent**: one option in at least 85% of at least 3 files. The repo answers this. Do not ask.
- **split**: the repo does both. Worth asking if the feature touches it.
- **silent**: fewer than 3 examples. Worth asking if the feature touches it.

A scan never overrides something the developer confirmed. See [profile-format.md](profile-format.md) for the exact rules.

Two things the script cannot do, which are your job:

1. **Check the counts that matter.** The scan is regex. For each habit the feature touches, open two or three of the listed example files and make sure the count means what it says. If it does not (a match inside a comment, generated code, a vendored folder), correct `counts` and `status` in `profile.json` by hand and add a `history` entry with `source: "scan"` saying what you saw.
2. **Add the habits that need reading.** The catalog marks some habits "Read to find out". For those the feature touches, read up to eight relevant files, count the files that show each option, and record the counts (never edit `profile.json` by hand for this):

   ```bash
   node "<skill>/scripts/profile.mjs" read --profile .codeprint/profile.json --habit vue.loading-state --counts flags=4,status=0 --rule "Track a request with a boolean ref named loading." --examples src/pages/orders/index.vue --write
   ```

   `--rule` is the rule for the way most files do it, in this repo's own words: its real names, and nothing the files do not show. Four pages with a `loading` ref and no error ref make "Track a request with a boolean ref named loading.", not "an isLoading ref and an error ref": a later session follows the sentence word for word, so every extra part ends up in every new file. It is required whenever the files show an option. Keep backticks and `$` out of it (it goes through the shell). The script applies the same thresholds as a scan, takes the title and options from the catalog, and prints the updated overview. Do not do this for habits the feature does not touch; they can wait for a feature that does.

3. **Read the repo's own notes on style**: `CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING.md`, `.cursor/rules/`, `.github/copilot-instructions.md`. They say what the maintainers want, which can differ from what the code does (a rule "prefer `ref` over `reactive`" in a repo full of `reactive`). Do not change the profile for them; when one disagrees with the counts on a habit you ask about, say so in the question's `why`, and follow the notes for habits you do not ask about.

Keep this quick. The developer is waiting to build something.

## B · Ask

### 3. Plan the feature

Say in a few lines what you will add and change: files, components, composables, stores, tests. Ask for a yes or a correction with AskUserQuestion (one question, options "Go ahead" and "Change the plan"; the tool's own "Other" takes a correction). This is ordinary planning, not a codeprint question, and it does not count against the budget.

If AskUserQuestion is not available, nobody can reply during this run (`claude -p`, a script): state the plan and go straight on. Ending the turn to wait would end the run with nothing built.

The plan is what makes the questions concrete: you now know which files you are about to write, so each question can show the real code.

### 4. List what is open

Do not pick the questions by feel; earlier runs asked one question where five were open. Let the script list them:

```bash
node "<skill>/scripts/profile.mjs" open --profile .codeprint/profile.json --files src/components/SavedFilters.vue,src/composables/useSavedFilters.ts,src/components/SavedFilters.spec.ts --feature "Add a saved-filters dropdown to the orders table"
```

`--files` is every file the plan adds or changes; `--feature` is the request in the developer's words. It maps each file to the habits that kind of file has to choose (a component: props, emits, styling, handler names...; a composable: how it holds state, when to extract; a store: store style; a spec: test library and mounting; for Node.js, a route file: handler shape, validation, response shape, where errors are caught; a test: runner, mocks, location), adds the habits the request's words bring in ("load", "save" and "delete" bring fetching, loading and failure; "form" and "filter" bring v-model and object state; "list" and "table" bring v-for keys; for Node.js, "endpoint" and "route" bring handler shape), keeps the open ones (`split`, `silent`, `guessed`, `rejected`), ranks them by how much a wrong guess would cost (stacks/vue.md or stacks/node.md, "Worth asking") and fills the budget. It prints:

- **Read these first**: habits only reading can settle, which nobody has read yet. Read them (stage A, step 2.2), record them with `profile.mjs read`, and run `open` again: some will turn out settled. While this list is there, `open` gives no B line ("No B line yet"); the run after the reads does.
- **Ask**: the habits to write questions for, in order.
- **Do not ask**: habits outside the budget, or never worth a question (v-for keys, import style). Use the best guess and list them in the summary.
- last, the B line to say.

Write one question for every habit on the Ask list. Drop one only if this feature does not do that thing at all (a request that says "save" but only saves to the browser does not fetch), or if both options would give the same code. Say which you dropped and why in one line. Do not drop one because it seems minor: the ranking already put minor ones last.

If the list is empty, say its B line ("nothing to ask") and go to C.

### 5. Ask once

Write `.codeprint/tmp/batch.json` and run the scorer:

```bash
node "<skill>/scripts/scorer.mjs" ask --batch .codeprint/tmp/batch.json --profile .codeprint/profile.json --timeout 540 --out .codeprint/tmp/answers.json
```

Say the B line (`open` gave it) and, in one line, that the page has opened. Then wait: the command blocks until they finish. Give the tool call a 600000 ms timeout so the script's own 540 second timeout fires first and exits cleanly.

What comes back:

| Exit | stdout | Meaning |
| --- | --- | --- |
| 0 | `{ status: "submitted" \| "closed" \| "timeout" \| "unanswered", answers, guessed, elapsedSeconds }` | Proceed. Every question has an entry; the ones in `guessed` hold the best guess. |
| 2 | `{ status: "no-browser", reason, hint }` | No browser here (SSH, cloud session, no display, or it never loaded). Use the terminal fallback below. |
| 1 | nothing; the problem is on stderr | The batch is refused or an argument is wrong. Fix what it lists and run again. It refuses options that are snippets (under 4 lines), identical, or different in more than three lines out of four: rewrite them as the same code with only the asked-about lines changed. |

A `timeout`, `closed` or `unanswered` result is not a failure. Do not ask again. Carry on with the guesses.

If the environment variable `CODEPRINT_ANSWERS` names a file, the scorer answers from it without opening anything (scripted runs use this). You run the same command either way.

If an answer has `source: "own"`, the developer wrote their own version. Read `text` and work out which option it amounts to (an existing option id, or a new short id). Do not edit `answers.json`: pass it to `apply` in step 7 as `--own q2=on` (several: `--own q2=on,q4=status`). If it matches nothing, leave it out: the text itself is kept as the example.

### Terminal fallback

Use this when the scorer exits 2, or when the developer passed `--terminal`.

Ask with the AskUserQuestion tool, all questions in one call (it takes up to four; if you have five, make a second call straight away, before writing any code). For each question:

- `question`: the title, then the why and the effect in one or two short sentences.
- `header`: two or three words.
- One option per code option. `label` is the option's label, with " (best guess)" on the guess, which goes first. `description` is the option's note, or one line on what differs. `preview` is the code in a fenced block.
- For a rate question, the options are "That's me", "Close", "Off", "Not me", each with the same code as `preview`.
- The tool's own "Other" choice is "write my own": whatever the developer types there is their version.

Then write the replies to `.codeprint/tmp/replies.json`, keyed by question id, and let the scorer turn them into `answers.json` in the same shape as a browser session:

```json
{ "q1": "runtime", "q2": { "own": "the code they typed under Other" }, "q3": "guess", "q4": { "rate": 3 } }
```

A value is an option's `value` (safest, because AskUserQuestion listed the guess first), a letter in batch order (`"A"`, `"B"`, `"C"`), `{ "rate": 1-4 }` for a rate question, `{ "own": "..." }` for their own version, or `"guess"`. Leave out what they skipped.

```bash
node "<skill>/scripts/scorer.mjs" ask --batch .codeprint/tmp/batch.json --answers .codeprint/tmp/replies.json --out .codeprint/tmp/answers.json
```

### Nobody to answer

If AskUserQuestion is not available either, nobody can reply during this run. Do not print the questions and stop. Run:

```bash
node "<skill>/scripts/scorer.mjs" ask --batch .codeprint/tmp/batch.json --answers guess --out .codeprint/tmp/answers.json
```

Every question takes its best guess (`status: "unanswered"`), `apply` records them as guesses, and the summary says that nobody was there to answer and that `/codeprint:codeprint review` can correct them.

## C · Build

### 6. Build

Write the feature. Order of authority when two things disagree:

1. What the developer says in this conversation.
2. Habits with status `confirmed`, and what they just answered.
3. Habits with status `consistent`.
4. Your best guess, for everything `guessed`, `split` or `silent`.

Never use an option the developer rejected (status `rejected`).

Keep a note of each place a guess shaped the code (`file:line`); the summary needs it. Run the repo's own lint, type check and tests, and fix what you broke. Then print the C line.

## D · Remember

### 7. Record what you learned

```bash
node "<skill>/scripts/profile.mjs" apply --profile .codeprint/profile.json --answers .codeprint/tmp/answers.json --write
node "<skill>/scripts/profile.mjs" render --profile .codeprint/profile.json --out .codeprint/conventions.md
```

Add `--own <id>=<option>` to `apply` for each own-version answer you matched to an option. `apply` does not rewrite the profile. It turns the answers into a short list of edits (`add`, `replace`, `delete`, `demote`), each naming the answer that caused it, checks the list, applies it, and saves it as `.codeprint/changes/<date>-<feature>.json`. It prints a "What I learned this time" block and ends with the D line to say; keep both for the summary. If nothing was asked, skip `apply` and add `--stage` to `render`: it ends with the D line.

If the developer's own-version answer taught you something about a second habit, you may add an edit for it by hand: run `apply` without `--write` to get the planned edits, add yours (it must cite the same answer in `sourceAnswerId` and give a `reason`), and pass the list back with `--edits`. The cap is the number of answers plus two. An edit without a cause is refused.

After `apply`, give each newly settled habit a small example from the developer's own code if it has none, at most eight lines from a file the developer wrote (not from the code you just generated, unless there is nothing else). Then run `render`.

```bash
node "<skill>/scripts/profile.mjs" example --profile .codeprint/profile.json --habit vue.handler-naming --file src/components/TeamFilter.vue --lines 15-17 --write
```

### The CLAUDE.md offer

The line `@.codeprint/conventions.md` in the repo's `CLAUDE.md` is how later sessions read the rules without codeprint running. It is the only change codeprint ever makes outside `.codeprint/`, and only after a yes. A script makes it, so it is never added twice:

```bash
node "<skill>/scripts/profile.mjs" claude-md --profile .codeprint/profile.json
```

It says one of four things. Do what it says:

- **Ask once.** Ask with AskUserQuestion: one question, options "Yes, add the line" and "No". On a yes, run the same command with `--add` (it creates `CLAUDE.md` if needed and appends the line); on a no, with `--decline`. Either way it is never asked again.
- **Already there**, **said no before**, or **removed since**: do not ask, change nothing.

With nobody to answer, run neither `--add` nor `--decline`: the offer stays open for the first time someone is there. End the summary with one line saying the rules take effect in new sessions once `CLAUDE.md` has the line, and that they can add it themselves.

### 8. Summarise

Short, in this order, starting with the D line from `apply`:

1. **What shipped**: files added and changed, and whether lint and tests pass.
2. **What I learned this time**: the lines `apply` printed.
3. **Decisions I made for you**: one line per guess, in plain words, with where it shows:

   ```
   Decisions I made for you
   - Loading is tracked with an isLoading flag and an error ref (src/composables/useSavedFilters.ts:14)
   - The dropdown fetches through the composable, not the store (src/components/SavedFiltersDropdown.vue:22)
   Run /codeprint:codeprint review to change any of these. Nothing waits on it.
   ```

If there were no guesses, leave the third part out.

## Scan: save the rules

`/codeprint:codeprint scan` answers "write down what my code already shows, so the next session follows it". It asks no style questions, builds nothing, and leaves three things: `.codeprint/profile.json`, `.codeprint/conventions.md`, and (after a yes) the import line in `CLAUDE.md`.

1. **Detect the stack** as in stage A. When `detect` finds no Vue 3 app and no Node.js package: say in one line that codeprint only knows Vue 3 and Node.js so far, write nothing, and stop.
2. **Scan**, always (the developer asked for it), with the commands `detect` printed. Say the A line `merge-scan` ends with.
3. **Read the repo's own notes on style** (stage A, step 3). Change nothing for them; where one disagrees with a settled habit, say so in the summary in one line.
4. **Save the rules**:

   ```bash
   node "<skill>/scripts/profile.mjs" render --profile .codeprint/profile.json --out .codeprint/conventions.md --hint
   ```

   It prints what it saved and, when habits are still open, one more line about them. Keep that line exactly as printed.
5. **The CLAUDE.md offer**, below. Once, under the same rules as after a feature.
6. **Summarise** in a few lines:

   ```
   A · Read — 20 files, 10 components: 16 habits settled, 0 mixed, 4 with too few examples
   Saved 16 rules to .codeprint/conventions.md (what each is based on is in .codeprint/profile.json).
   CLAUDE.md now imports it, so every new session in this repo follows these rules, with or without codeprint.
   Commit .codeprint/ (and CLAUDE.md) to give your team the same rules.
   <the hint line, as printed>
   ```

   If the line was not added, say instead what to add to `CLAUDE.md` for new sessions to read the rules. List no habit ids; to see the rules in plain words, they can open the file or run `/codeprint:codeprint profile`.

Never ask a style question during `scan`, and never start another flow from it. The hint line names `/codeprint:codeprint learn` for a developer who wants to settle the open habits now; do not run it for them.

## Review

`/codeprint:codeprint review` is how a developer corrects guesses, whenever they like.

1. Run `profile.mjs show` and list every habit under "Best guesses", each with the plain-language rule and the `file:line` where it was applied (from the last summary if it is in this conversation, otherwise find it in the code).
2. Ask which are wrong, in one AskUserQuestion call (multiSelect, one option per guess; "Other" takes "use X instead"). "All fine" is a valid answer. If the request already says what to change (`/codeprint:codeprint review loading uses a status ref`), use that and do not ask. With nobody to answer and nothing in the request, list the guesses, change nothing, and stop.
3. Write `.codeprint/tmp/answers.json` with one entry per habit they spoke about:

   ```json
   {
     "feature": "Review",
     "answers": [
       { "id": "review-1", "habitId": "vue.loading-state", "source": "review", "value": "status", "label": "One status ref" },
       { "id": "review-2", "habitId": "vue.fetch-location", "source": "review", "value": "composable" }
     ]
   }
   ```

   `value` is the option they want, which may be the one already guessed (that confirms it).
4. Run `apply` and `render` as in step 7. A review answer is the strongest signal there is: it sets the habit straight away.
5. **Find the code written the old way before you say anything about it.** For each rule the review changed, `apply` prints the command:

   ```bash
   node "<skill>/scripts/profile.mjs" uses --profile .codeprint/profile.json --habit vue.v-model --option prop-emit
   ```

   It lists every file that shows the old option, by the scanner's detectors over all files, and gives a pattern to search for yourself with Grep (the detector is a regex and can miss a file). Also check the example files the profile lists for the old option. Then tell the developer what you found, by path ("`src/views/components/Pagination.vue` still uses a prop and an update emit"). Say that no code uses the old way only when both the list and your search found nothing. The guide run said "nothing in `src/` uses either pattern" while the repo's own `Pagination.vue` did.
6. Offer to bring those files in line with the new rule. Change them only if the developer says yes; the review itself changes no source file.

## General habits

For repos with no supported stack, these are the only habits to look at. Read up to eight source files, record what you see as habit records with ids starting `generic.`, and ask only where the feature touches something open, exactly as above.

| Id | Question | Options |
| --- | --- | --- |
| `generic.async-style` | How async code is written | `async`/`await`, or `.then()` chains |
| `generic.import-style` | How files import from other folders | An alias, or relative paths |
| `generic.early-return` | How conditions are laid out | Return early, or nest |
| `generic.error-handling` | What happens when something fails | Catch and report where it happens, or let it reach the caller |
| `generic.comments` | How much is commented | Doc comments on exports, or comments only where the code surprises |
| `generic.test-naming` | How tests are named | `it('does something')`, or `test('something')` |
