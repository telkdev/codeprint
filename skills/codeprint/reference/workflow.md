# Workflow

The seven steps from SKILL.md in detail, then the terminal fallback, review, and the CLAUDE.md offer.

Paths: `SKILL.md` gives the absolute path of the skill folder in its commands. Wherever this file writes `<skill>`, use that path.

Everything codeprint writes goes in `.codeprint/` at the root of the developer's repo:

| Path | What | Commit it? |
| --- | --- | --- |
| `.codeprint/profile.json` | What is known about the developer's habits, with evidence and history | Yes |
| `.codeprint/conventions.md` | The rules, written out for Claude to read every session | Yes |
| `.codeprint/changes/<date>-<feature>.json` | The edits one feature made to the profile, each tied to an answer | Yes |
| `.codeprint/tmp/` | `scan.json`, `batch.json`, `answers.json` for the feature in progress | No |

On the first run, create `.codeprint/.gitignore` containing the single line `tmp/`.

## 1. Detect the stack

Read `package.json`. `vue` at version 3 in dependencies means the Vue catalog, [stacks/vue.md](../stacks/vue.md). Vue 2, Nuxt-only quirks, or no Vue at all: say so in one line ("codeprint only knows Vue 3 habits so far; I'll cover the general ones") and use the general habits at the end of this file. Never stop the feature because the stack is unsupported.

## 2. Scan

Scan when there is no profile, when `scannedAt` is more than 14 days old, or when the developer runs `/codeprint:codeprint scan`.

```bash
node "<skill>/scripts/scan-vue.mjs" . --out .codeprint/tmp/scan.json
node "<skill>/scripts/profile.mjs" merge-scan --profile .codeprint/profile.json --scan .codeprint/tmp/scan.json --write
```

`scan-vue.mjs` counts, per habit, how many files show each option, and lists example files. `merge-scan` turns counts into a status for each habit:

- **consistent**: one option in at least 85% of at least 3 files. The repo answers this. Do not ask.
- **split**: the repo does both. Worth asking if the feature touches it.
- **silent**: fewer than 3 examples. Worth asking if the feature touches it.

A scan never overrides something the developer confirmed. See [profile-format.md](profile-format.md) for the exact rules.

Two things the script cannot do, which are your job:

1. **Check the counts that matter.** The scan is regex. For each habit the feature touches, open two or three of the listed example files and make sure the count means what it says. If it does not (a match inside a comment, generated code, a vendored folder), correct `counts` and `status` in `profile.json` by hand and add a `history` entry with `source: "scan"` saying what you saw.
2. **Add the habits that need reading.** The catalog marks some habits "Read to find out". For those the feature touches, read up to eight relevant files, then add a habit record to `profile.json` with the same shape as the others: counts of what you saw, example paths, and a status by the same thresholds. Do not do this for habits the feature does not touch; they can wait for a feature that does.

Keep this quick. The developer is waiting to build something.

## 3. Plan the feature

Say in a few lines what you will add and change: files, components, composables, stores, tests. Ask for a yes or a correction. This is ordinary planning, not a codeprint question, and it does not count against the budget.

The plan is what makes the questions concrete: you now know which files you are about to write, so each question can show the real code.

## 4. Ask once

1. List the habits the plan touches. A habit is touched only if the code you are about to write has to pick one of its options.
2. Keep those whose status is `split`, `silent`, `guessed` or `rejected`. Drop any that was already asked or guessed during this same feature.
3. Rank them by how much the answer changes the code you are about to write, and keep at most `budget` (5 unless the profile says otherwise). See [question-design.md](question-design.md).
4. If none are left, say "Nothing to ask: your code already answers everything this feature touches." and go to step 5.
5. Write `.codeprint/tmp/batch.json` and run the scorer:

```bash
node "<skill>/scripts/scorer.mjs" ask --batch .codeprint/tmp/batch.json --profile .codeprint/profile.json --timeout 540 > .codeprint/tmp/answers.json
```

Tell the developer in one line that a page with N questions has opened and that it should take about a minute or two. Then wait: the command blocks until they finish. Give the tool call a 600000 ms timeout so the script's own 540 second timeout fires first and exits cleanly.

What comes back:

| Exit | stdout | Meaning |
| --- | --- | --- |
| 0 | `{ status: "submitted" \| "closed" \| "timeout", answers, guessed, elapsedSeconds }` | Proceed. Every question has an entry; the ones in `guessed` hold the best guess. |
| 2 | `{ status: "no-browser", reason }` | No browser here (SSH, cloud session, no display, or it never loaded). Use the terminal fallback below. |
| 1 | nothing; the problem is on stderr | The batch is invalid or an argument is wrong. Fix it and run again. |

A `timeout` or `closed` result is not a failure. Do not ask again. Carry on with the guesses.

If an answer has `source: "own"`, the developer wrote their own version. Read `text`, work out which option it corresponds to, and before step 6 set that answer's `value` (an existing option id from the profile, or a new short id) and `label` (plain words for it). If it matches nothing, leave them empty: the text itself is kept as the example.

### Terminal fallback

Use this when the scorer exits 2, or when the developer passed `--terminal`.

Ask with the AskUserQuestion tool, all questions in one call (it takes up to four; if you have five, make a second call straight away, before writing any code). For each question:

- `question`: the title, then the why and the effect in one or two short sentences.
- `header`: two or three words.
- One option per code option. `label` is the option's label, with " (best guess)" on the guess, which goes first. `description` is the option's note, or one line on what differs. `preview` is the code in a fenced block.
- For a rate question, the options are "That's me", "Close", "Off", "Not me", each with the same code as `preview`.
- The tool's own "Other" choice is "write my own": whatever the developer types there is their version.

If AskUserQuestion is not available either, print the questions as plain text with the code side by side as fenced blocks, and accept one-line answers like `1A 2B 3 skip`.

Then write `.codeprint/tmp/answers.json` yourself in the shape the scorer prints (see [question-design.md](question-design.md#the-result)): one entry per question with `id`, `habitId`, `trait`, `source` (`pick`, `rate`, `own` or `guess`), `value`, `label`, and `rating` or `text` where they apply. A question the developer skipped or ignored is `source: "guess"` with the guess's value.

## 5. Build

Write the feature. Order of authority when two things disagree:

1. What the developer says in this conversation.
2. Habits with status `confirmed`, and what they just answered.
3. Habits with status `consistent`.
4. Your best guess, for everything `guessed`, `split` or `silent`.

Never use an option the developer rejected (status `rejected`).

Keep a note of each place a guess shaped the code (`file:line`); the summary needs it. Run the repo's own lint, type check and tests, and fix what you broke.

## 6. Record what you learned

```bash
node "<skill>/scripts/profile.mjs" apply --profile .codeprint/profile.json --answers .codeprint/tmp/answers.json --write
node "<skill>/scripts/profile.mjs" render --profile .codeprint/profile.json --out .codeprint/conventions.md
```

`apply` does not rewrite the profile. It turns the answers into a short list of edits (`add`, `replace`, `delete`, `demote`), each naming the answer that caused it, checks the list, applies it, and saves it as `.codeprint/changes/<date>-<feature>.json`. It prints a "What I learned this time" block; keep it for the summary.

If the developer's own-version answer taught you something about a second habit, you may add an edit for it by hand: run `apply` without `--write` to get the planned edits, add yours (it must cite the same answer in `sourceAnswerId` and give a `reason`), and pass the list back with `--edits`. The cap is the number of answers plus two. An edit without a cause is refused.

After `apply`, give each newly settled habit a small example from the developer's own code if it has none: set `example` on the habit in `profile.json` to `{ "file": "src/...", "lang": "vue", "code": "..." }`, at most eight lines, copied from a file the developer wrote (not from the code you just generated, unless there is nothing else). Then run `render`.

### The CLAUDE.md offer

Only when `claudeMdImport` in the profile is `"unasked"`: ask once whether to add this line to the repo's `CLAUDE.md` (creating the file if needed), so that every later session reads the conventions:

```
@.codeprint/conventions.md
```

Set `claudeMdImport` to `"added"` or `"declined"` and never ask again. This one line is the only change codeprint ever makes to `CLAUDE.md`.

## 7. Summarise

Short, in this order:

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

## Review

`/codeprint:codeprint review` is how a developer corrects guesses, whenever they like.

1. Read `.codeprint/profile.json` and list every habit with status `guessed`, newest first, each with the plain-language rule and the `file:line` where it was applied (from the last summary if it is in this conversation, otherwise find it in the code).
2. Ask which are wrong. One message, not one question per habit. "All fine" is a valid answer.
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
4. Run `apply` and `render` as in step 6. A review answer is the strongest signal there is: it sets the habit straight away.
5. Offer to bring the code written under the old guess in line with the correction. Do it only if they say yes.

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
