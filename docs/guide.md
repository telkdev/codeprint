# Using codeprint: a walkthrough

This guide follows one real run from start to finish. Every command, stage line and file excerpt below comes from that run, on a project codeprint had never seen before.

The project is [skywalking-booster-ui](https://github.com/apache/skywalking-booster-ui), the web UI of Apache SkyWalking, at commit `2d2eeb4` (Apache-2.0). It is a Vue 3 app with TypeScript, Pinia, Element Plus, 180 components and 600 unit tests. Its own type check, lint and tests passed before codeprint touched it. The short code excerpts from it in this guide and in its screenshots are under the Apache License 2.0. What codeprint wrote is recorded in [eval/runs](../eval/runs/) as `guide-*`.

The run was headless (`claude -p`), so a file of answers stood in for the developer. The answers read like a real developer's: agree with the code on most things, and choose differently for new code in two places. Where a person at the keyboard would see something different, this guide says so.

The idea in one line: **you pick, Claude writes.** You never write code. Where your repo leaves a choice open, Claude shows you the same lines written two ways and you press <kbd>A</kbd> or <kbd>B</kbd>.

## 1. Before you start

- **Claude Code** with plugin support. The run here used Claude Code 2.1.336 with its default model.
- **Node.js 18 or later** on the `PATH` Claude Code sees. codeprint's scripts need nothing else.
- **A Vue 3 repo.** codeprint reads `package.json` to check. Other stacks are not supported yet.
- **A clean git tree** is recommended. Then `git diff` shows exactly what codeprint and Claude changed.
- **Run it from the repo root.** The scripts refuse to run from a subfolder.

## 2. Install

In Claude Code:

```
/plugin marketplace add telkdev/codeprint
/plugin install codeprint@codeprint
```

Or from a shell:

```bash
claude plugin marketplace add telkdev/codeprint
claude plugin install codeprint@codeprint
```

Every command starts with `/codeprint:codeprint`: the plugin's name, then the skill's name. The skill only runs when you type it.

## 3. Step 1 · Save the rules your code already shows (`scan`)

```
/codeprint:codeprint scan
```

`scan` reads the repo and writes down what the code already does one way. It asks no style questions and changes no source file.

**What you see.** One line for stage A, then a short summary. From the run:

```
A · Read — 373 files, 180 components: 15 habits settled, 4 mixed, 1 with too few examples
```

```
I saved 15 rules to .codeprint/conventions.md. The examples and counts behind each rule are in .codeprint/profile.json.
...
5 habits are still open (4 mixed, 1 with too few examples). To settle them now, run /codeprint:codeprint learn (about 3 minutes); otherwise codeprint asks when a feature touches them.
```

"Settled" means one way in at least 85% of at least 3 files. "Mixed" means the code does both. "Too few examples" means fewer than 3 files show it.

**What is written.** Two files, both under `.codeprint/`:

| File | What is in it |
| --- | --- |
| `.codeprint/conventions.md` | The rules, one line each, with the count behind each |
| `.codeprint/profile.json` | What each rule is based on: counts, example files, history |

An excerpt of the real `conventions.md`:

```markdown
## Rules

How code is written in this repo. Follow these.

- **Order component blocks: <template>, <script>, <style>.** (from your code, 178 of 178 files; high confidence)
  See `src/App.vue`.

- **Fetch data in a store action; components read the store.** (from your code, 17 of 17 files; high confidence)
  See `src/store/modules/alarm.ts`.

- **Name event handlers handleX (handleSubmit, handleSelect).** (from your code, 28 of 30 files; high confidence)
  See `src/components/SelectSingle.vue`.

- **Write Pinia stores as option stores with state, getters and actions.** (from your code, 17 of 17 files; high confidence)
  See `src/store/modules/alarm.ts`.
```

Read the counts as well as the rules. "28 of 30 files" for `handleX` means 28 of the 30 files that use either `onX` or `handleX`. Many handlers in this repo use other names, such as `changeEntity`, so the rule says more than the code does. If a rule is wrong for you, correct it with `review` (step 4).

**The `CLAUDE.md` question.** At the end, Claude asks once whether to add this line to `CLAUDE.md`, creating the file if there is none:

```
@.codeprint/conventions.md
```

Answer yes. Claude Code reads `CLAUDE.md` at the start of every session, and this line pulls the rules in with it. It is the only change codeprint makes outside `.codeprint/`. The repo in this run had no `CLAUDE.md`, so after the yes it held just that line.

In the headless run nobody could answer, so Claude left `CLAUDE.md` alone and said: "New sessions will only follow these rules once `CLAUDE.md` contains the line `@.codeprint/conventions.md`." The harness then added the line, standing in for the yes.

The scan took 18 seconds and cost $0.32.

## 4. Step 2 · Settle the open habits (`learn`)

```
/codeprint:codeprint learn
```

`learn` asks about the habits your code leaves open, before anything is built. It changes no source file.

**How a round looks.** First Claude reads. Some habits need reading rather than counting, such as how loading is tracked. Claude reads a few files for each and records what it finds, in your repo's own words. In this run it recorded "Track a request with a boolean loading flag in the store state, set to true before the request and false after it", because that is what the stores do. It did not ask about it.

Then the first round:

```
B · Ask — round 1 of up to 3: 5 questions, about 3 minutes
```

A page opens in your browser. Each question shows a few lines of your own code, written two ways that differ in one thing. Here is question 3 from the run:

<img src="guide-question.png" alt="A learn question from the run: round 1 of up to 3, question 3 of 5. The title asks 'New code declares emits as a list of names, defineEmits([...]); existing code stays as it is?'. Why I ask: 38 components list event names, 9 type them. Option A, the best guess, is the repo's DateCalendar.vue with defineEmits of three names; option B is the same lines with a typed defineEmits. On the right, 'Your style so far' lists the 18 settled habits with their counts." width="100%">

The two options, trimmed to the lines that differ (from `src/components/DateCalendar.vue`, Apache-2.0):

```ts
// A · Emits as a list of names (best guess)
const emit = defineEmits(["input", "setDates", "ok"]);
```

```ts
// B · Emits typed with a TypeScript type
const emit = defineEmits<{
  (e: "input", value: Date): void;
  (e: "setDates", time: Date, side?: string): void;
  (e: "ok", info: boolean): void;
}>();
```

**How to answer.**

- Press <kbd>A</kbd> or <kbd>B</kbd> to pick. The best guess is already marked, so agreeing is one key.
- Press <kbd>S</kbd> to skip. In `learn`, a skipped habit stays open. Nothing is guessed.
- Press <kbd>E</kbd> to write your own version, if neither fits. You never have to.
- <kbd>←</kbd> goes back to change an answer.
- **Stop here, leave the rest open** ends the session. What you answered so far is saved.

At the end you see what you chose, and **Send to Claude**:

<img src="guide-ready.png" alt="The end of round 1: 'Ready to send', 5 answered by you, each question with what was chosen and a Change link, and a Send to Claude button." width="100%">

**What "existing code stays" means.** The code in this repo is mixed on emits: 38 components list names, 9 use a type. The question is not which is better. It is which way new code goes. Picking B adds the rule "Declare emits with a TypeScript type" for new code. The 38 existing components are not touched.

In the run, the developer agreed with four of the five round-1 guesses and chose against the code twice in total: typed emits (B above), and keying `v-for` lists by the item's id rather than the index (the code uses the index in 42 files and an item value in 34).

**Rounds.** Some habits only make sense once another is settled, so a round asks only what can be asked now. Round 2 in the run had one question:

```
B · Ask — round 2 of up to 3: 1 question, under a minute
```

"When a component supports v-model, which do you want?" Only one file in the repo showed it. The developer accepted the guess, a prop plus an update emit. There are at most 3 rounds and 5 questions a round.

**The end.** From the run:

```
D · Remember: 6 rules confirmed, nothing left open. They're saved in `.codeprint/conventions.md`.
```

Claude's part took 2 minutes 13 seconds and cost $1.44. Your part is the answering: about 30 seconds a question, so about 3 minutes for these 6.

With nobody to answer (`claude -p` without an answers file), `learn` saves nothing and says so. It never guesses your style.

## 5. Step 3 · Build a feature

```
/codeprint:codeprint On the Alarm page, add saved searches: a Save button in the header keeps the current layer and keyword under a name (in the alarm store, persisted to localStorage), saved searches show as chips under the header, clicking a chip applies it and runs the query, and each chip has an x to remove it. Add a unit test for the chips component.
```

Claude prints one line as it reaches each stage. From the run:

```
A · Read — using what I learned on 2026-12-04: 24 settled (18 from your code, 6 you confirmed), 0 mixed, 0 with too few examples
B · Ask — nothing to ask: your code already answers everything this feature touches
C · Build — 2 files added (`SavedSearches.vue`, its spec), 6 changed; type check, lint and all 603 tests pass
D · Remember — no questions this time; I recorded one new rule from reading your code, now 25 rules in `.codeprint/conventions.md`
```

**What you are asked, and when.** With a person at the keyboard, Claude first states its plan (the files it will add and change) and asks "Go ahead" or "Change the plan". That is ordinary planning. Then, before any code is written, it asks all of the feature's style questions in one go, on the same page as `learn`: at most 5, each with a best guess. After `scan` and `learn` there was nothing left to ask here. Without `learn` first, the recorded feature runs on other real projects asked 1 to 3 questions each.

**What was built.** A new `SavedSearches.vue` chips component and its test, in the alarm feature folder. Changes to the alarm store, the alarm header, a type, and three locale files. The new component follows the repo's settled habits (template first, `<script setup>`, runtime props, `handleX` handlers, scoped styles) and the two choices from `learn`:

```ts
const emit = defineEmits<{
  (e: "apply", search: SavedAlarmSearch): void;
  (e: "remove", search: SavedAlarmSearch): void;
}>();
```

```vue
<el-tag v-for="search in searches" :key="search.id" ...>
```

Claude ran the project's own type check, lint and tests: all 603 tests pass, 4 of them new. The summary ended with "Decisions I made for you", each with a `file:line`, for example: "New handlers are named `handleSaveSearch`, `handleApplySearch` and `handleRemoveSearch` (`src/views/alarm/Header.vue:138`), following your handleX rule. The older handlers in this file use `changeX`, so the file now has both."

It took 2 minutes 39 seconds and cost $1.13.

## 6. Step 4 · Check and correct (`profile`, `review`)

**See what is known:**

```
/codeprint:codeprint profile
```

It retells the rules in plain words and changes nothing. From the run:

```
What your code already shows (I follow these and never ask about them)
- Props: declared with a runtime object, defineProps({ ... }) (80 of 94).
- Loading: a boolean loading flag in the store (6 of 6).
...
What you told me (also settled)
- Emits use a TypeScript type: defineEmits<{ ... }>().
- v-for keys use the item's own id, never the index.
```

**Change your mind:**

```
/codeprint:codeprint review new components should support v-model with defineModel(), not a prop and an update emit
```

With the change in the request, Claude makes it without asking. Without one, it lists the best guesses it made for you and asks which are wrong. A review answer counts most: it settles the habit at once. The diff of `conventions.md` from the run is one line:

```diff
-- **Support v-model with a modelValue prop and an update:modelValue emit.** (confirmed by you; high confidence)
+- **Support v-model with defineModel().** (confirmed by you; high confidence)
```

Claude then offers to bring code written under the old rule in line. It changes code only if you say yes. Never edit `conventions.md` by hand: the next run rewrites it from `profile.json`.

## 7. Every session after

You do not need to run codeprint again for the rules to apply. Because `CLAUDE.md` imports `conventions.md`, every new Claude Code session in the repo starts with the rules in its instructions, plugin or not.

The run checked this. It started 12 new sessions without the plugin, on two plain requests that never mention codeprint: a set of preset buttons with `v-model` for the auto refresh setting, and an editable list of request headers with `v-model`. Each request ran 3 times with the `CLAUDE.md` line and 3 times with `.codeprint/` and the line removed. Before each session, a separate session with no tools was asked to quote the first rule from its instructions. With the line it quoted it every time; without, it said there was none.

Two of the choices from steps 2 and 4 go against the existing code:

| Choice from `learn` and `review` | With the `CLAUDE.md` line | Without codeprint |
| --- | --- | --- |
| `v-model` through `defineModel()` (the one existing example uses a prop and an emit) | 6 of 6 | 0 of 6 |
| `v-for` keyed by the item's id, not the index (code: index 42 files, item 34) | 6 of 6 | 3 of 6 (0 of 3 on the header rows, where an index is the easy key) |

None of these sessions opened `.codeprint/` themselves: the rules came in through `CLAUDE.md`. All 12 passed the project's type check, lint and tests. The third choice, typed emits, showed no difference: sessions without codeprint typed their emits too. Six sessions per side, two requests, one repo: it shows the line works here and the same way each time, not how often it holds elsewhere.

The rules also carry what the code settles. With the line, new handlers were named `handleX` in all 6 sessions that had one, and 5 of 6 put the new component in the settings feature folder. Without it, sessions named handlers without a prefix and put the component in the shared `src/components/`. For a component the request calls reusable, the shared folder is a fair choice too: a rule follows what most of the code does, so check that the rules say what you want.

- **Commit `.codeprint/` and `CLAUDE.md`.** Then everyone on the team, and every machine, gets the same rules. `.codeprint/tmp/` is ignored by git on its own.
- **On a team,** treat a change to `conventions.md` like any other change to shared conventions: it shows up in the diff, one line per rule, and each change in `.codeprint/changes/` names the answer that caused it.
- **Run `scan` again** after the code has moved on. Rules you confirmed are kept.
- **Committing `.codeprint/` without the `CLAUDE.md` line is not enough.** On the earlier [v3-admin-vite measurement](../eval/README.md#with-and-without-the-rules-repeated-on-a-real-project-002), sessions without the line never opened `.codeprint/` on their own.

## 8. When things go differently

- **Terminal only, SSH or a cloud session.** No browser can be opened, so Claude asks the same questions in the terminal, with the code shown as previews. Force it with `--terminal`: `/codeprint:codeprint --terminal <feature>`.
- **Nobody to answer** (`claude -p`, a script, CI). For a feature, Claude goes ahead on best guesses, records them as guesses, and says so. `learn` saves nothing. `CLAUDE.md` is never changed without a yes. To answer from a file, set `CODEPRINT_ANSWERS`; the format is in [eval/README.md](../eval/README.md#answering-without-a-person).
- **Permission prompts.** codeprint's own `node` commands run without a prompt. Your tests and type check prompt as they normally would; allow them with `/permissions`, for example `Bash(npm run:*)` and `Bash(npx vitest:*)`. If Claude cannot run the tests, the summary says the code is untested.
- **A monorepo.** Start Claude Code in the Vue app's own folder (the one with its `package.json`), and run codeprint there. `.codeprint/` is created in that folder.
- **No Vue 3.** `scan` says codeprint only knows Vue 3 so far and writes nothing. A feature still gets built, with only a few general habits.
- **Start over.** Delete `.codeprint/` and run `scan` again. Your answers go with it.
- **Stop the rules applying.** Remove the line `@.codeprint/conventions.md` from `CLAUDE.md`. codeprint notices and never adds it back on its own.
- **A rule is wrong.** Use `review` with the correction, as in step 4.

## 9. Reference

**Commands**

| Command | What it does | Asks you | Changes source files |
| --- | --- | --- | --- |
| `/codeprint:codeprint scan` | Saves the rules your code already shows | Only the one-time `CLAUDE.md` question | No |
| `/codeprint:codeprint learn` | Settles open habits in up to 3 rounds | Up to 5 questions a round | No |
| `/codeprint:codeprint <feature>` | Read, ask, build, remember | The plan, then at most 5 style questions | Yes: the feature |
| `/codeprint:codeprint --terminal <feature>` | The same, with questions in the terminal | The same | Yes |
| `/codeprint:codeprint review [correction]` | Corrects a rule or a best guess | Which guesses are wrong, unless you said | Only if you say yes |
| `/codeprint:codeprint profile` | Shows what is known, in plain words | Nothing | No |

**Files**

| Path | What | Commit it |
| --- | --- | --- |
| `.codeprint/conventions.md` | The rules Claude follows, written from `profile.json` | Yes |
| `.codeprint/profile.json` | Each habit: options, choice, counts, history | Yes |
| `.codeprint/changes/<date>-<name>.json` | The edits one run made, each tied to an answer | Yes |
| `.codeprint/.gitignore` | Keeps `tmp/` out of git | Yes |
| `.codeprint/tmp/` | Working files for the run in progress | No |
| `CLAUDE.md` | One line, `@.codeprint/conventions.md`, after your yes | Yes |

**The run in numbers.** Scan $0.32, learn $1.44, feature $1.13, review $0.31, profile $0.19, with Claude Code's default model on 2026-12-04. The 12 later sessions cost $0.61 to $1.03 each. Recorded runs, with what each wrote: [eval/runs](../eval/runs/) (`guide-1-scan` to `guide-5-profile`, then `guide-6-later-*` and `guide-7-later-*`). How runs are recorded and graded: [eval/README.md](../eval/README.md).
