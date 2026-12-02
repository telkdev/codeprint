# codeprint

codeprint is a Claude Code plugin that learns how you write code while Claude builds a real feature in your repo. It reads the repo first, asks a few side-by-side "which of these is more you?" questions only where your code does not already answer, builds the feature with the answers, and writes what it confirmed to a file Claude reads in every later session. Each feature needs fewer questions than the last. Vue 3 is supported today.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/scorer-dark.png">
  <img src="docs/scorer-light.png" alt="The codeprint question page: two versions of the same composable side by side, with the differing lines marked, and a list of the habits already known from the repo." width="100%">
</picture>

**[Try the question page in your browser](https://claude.ai/artifact/C9mEArKN1oxk5oCN8V3VVu)**: an interactive demo with example data. Answer four questions and see the conventions file it would write.

You can also open [`demo/index.html`](demo/index.html) from a clone: it is the same page with example data, as one file that makes no network requests.

## What happens

1. You run `/codeprint:codeprint Add a saved-filters dropdown to the orders table`. Claude scans the repo and agrees a short plan with you.
2. A page opens with up to five questions. Each shows the code Claude is about to write, two ways, and says why it is asking: "Your repo does both: 12 components type their props, 9 use a runtime object." You press <kbd>A</kbd> or <kbd>B</kbd>, or skip. About two minutes.
3. Claude builds the feature: what your code already settles, then your answers, then its best guess for anything you skipped.
4. It writes the confirmed habits to `.codeprint/conventions.md` and lists the guesses it made, with `file:line`, so you can correct one later if you care to.

## Why

Coding agents guess your conventions. They guess well on formatting, where a linter would catch them anyway. They guess badly on the judgment calls no linter covers: whether state lives in a composable or a store, how a composable returns things, how a failed save is reported, when logic is worth extracting. You end up reviewing for style instead of substance, or writing a long CLAUDE.md from memory that drifts from what the code actually does.

The two usual fixes both cost you up front. A convention interview asks dozens of abstract questions before you have built anything. Inferring everything silently is cheap, but wrong exactly where your repo is inconsistent, which is where it matters.

codeprint asks only at the point of use: a real feature, the actual code, the handful of decisions your repo leaves open.

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/flow-dark.svg">
  <img src="docs/flow-light.svg" alt="Five steps: read your repo, plan the feature, ask once, build, write it down. An unanswered question becomes a best guess that can be corrected later. What is written down feeds the next feature, which needs fewer questions." width="100%">
</picture>

For each habit in the [catalog](skills/codeprint/stacks/vue.md), the repo is in one of three states:

- **It answers.** One way in at least 85% of at least three files. codeprint follows it and never asks.
- **It does both.** Worth a question, if this feature touches it.
- **It is silent.** Fewer than three examples. Worth a question, if this feature touches it.

Counting is done by a small script, [`scan-vue.mjs`](skills/codeprint/scripts/scan-vue.mjs). It is regex over source files, not a parser, and says so in its output; Claude checks the example files for the habits that matter before relying on a count. Habits that cannot be counted (when to extract a composable, how failure is shown) Claude reads for itself.

Your answers change the profile through a short list of edits, each tied to the answer that caused it. One answer that contradicts something you confirmed earlier lowers confidence; it does not flip the rule. The rules are in [profile-format.md](skills/codeprint/reference/profile-format.md).

## It won't slow you down

The questions exist to serve the feature, so they are built around not getting in its way:

- **Read before asking.** Nothing your repo answers consistently is ever asked.
- **One batch, up front.** All questions come together, after the plan and before any code. Never in the middle of the work.
- **A hard budget.** At most five per feature, ranked by how much the answer changes the code about to be written. Set `budget` in `.codeprint/profile.json` to ask fewer.
- **A best guess on every question**, pre-selected, with one sentence on why it is asked and one on what it changes.
- **Always an exit.** "Use best guesses for the rest" is on every screen. Closing the tab or letting it time out does the same. Claude proceeds either way and does not ask again during that feature.
- **Review later, or never.** Guesses are listed at the end with `file:line` pointers. `/codeprint:codeprint review` corrects any of them, and a correction counts for more than a pick. Shipping never waits on it.
- **Real code, plain words.** Options are the component or composable about to be written, 5 to 25 lines, differing in one thing. No toy snippets.

Three ways to answer, all by click or key: pick A or B; rate a single candidate from 1 "Not me" to 4 "That's me"; or write your own version, which is the strongest answer.

<p>
  <img src="docs/summary.png" alt="The summary before sending: two answers given, two left to best guess, each with a Change button." width="68%">
  <img src="docs/scorer-mobile.png" alt="The same page at phone width, with the code panes stacked." width="22%" align="top">
</p>

## Install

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

Needs Node.js 18 or later on your PATH. There are no dependencies to install. The skill's own scripts and reference files are listed in its `allowed-tools`, so they run without a permission prompt while it is active; writing the feature, and running your tests, ask as they normally would.

### First run

In a Vue 3 repo:

```
/codeprint:codeprint Add a saved-filters dropdown to the orders table
```

The command is the plugin's name, then the skill's name. Other forms:

| Command | Does |
| --- | --- |
| `/codeprint:codeprint <feature>` | Scan if needed, plan, ask, build, record |
| `/codeprint:codeprint scan` | Scan only, and show what the repo answers and what it leaves open |
| `/codeprint:codeprint review` | Go through the guesses and correct any |
| `/codeprint:codeprint profile` | Show what is known, in plain words |

The first run scans the repo and offers, once, to add a line to your `CLAUDE.md`. The skill only runs when you invoke it; it does not start by itself on ordinary requests.

## What gets written to your repo

Everything is under `.codeprint/`:

| Path | What |
| --- | --- |
| `.codeprint/profile.json` | Each habit: the options, what was chosen, how sure, the file counts behind it, and its history |
| `.codeprint/conventions.md` | The rules written out for Claude: settled ones, tentative ones, things to avoid |
| `.codeprint/changes/<date>-<feature>.json` | The edits one feature made to the profile, each citing the answer that caused it |
| `.codeprint/tmp/` | Working files for the feature in progress. Ignored by git |

And one optional line in `CLAUDE.md`, added only if you say yes when asked the first time:

```
@.codeprint/conventions.md
```

That import is how later sessions read your conventions without codeprint running. Nothing else in `CLAUDE.md` is ever touched.

An excerpt from the [example conventions file](examples/vue-demo/conventions.md):

````markdown
## Rules

How code is written in this repo. Follow these.

- **Name event handlers onX (onSubmit, onSelect).** (from your code, 11 of 12 files; medium confidence)
  From `src/components/orders/OrderFilters.vue`:

  ```ts
  function onStatusChange(status: OrderStatus) {
    emit('update:filters', { ...props.filters, status })
  }
  ```

- **Declare props with a TypeScript type: defineProps<Props>().** (confirmed by you; high confidence)
  See `src/components/orders/OrderRow.vue`.

## Tentative

Best guesses the developer has not confirmed. Follow them, but do not treat them as settled.

- **Track requests with an isLoading ref and an error ref.** (best guess, not confirmed; low confidence)
````

The file is generated in a fixed order, so the diff after a feature shows only the rules that feature changed. Commit `.codeprint/` so the conventions travel with the repo; on a team, treat the diff like any other change to shared conventions.

## The Vue habits it knows

Twenty-nine, in [stacks/vue.md](skills/codeprint/stacks/vue.md). "Counted" means the scan script counts files; "read" means Claude reads code to find out.

| Habit | Options | Found by |
| --- | --- | --- |
| How components are written | `<script setup>`, `defineComponent`, Options API | counted |
| TypeScript or JavaScript | TS, JS | counted |
| Props | typed, runtime object | counted |
| Emits | typed, list of names | counted |
| v-model | `defineModel`, prop + emit | counted |
| Object state | `ref`, `reactive` | counted |
| When logic becomes a composable | inline until reused, extract early | read |
| What a composable returns | separate refs, one reactive object | read |
| Shared state library | Pinia, Vuex | counted |
| Pinia stores | setup stores, option stores | counted |
| Where data is fetched | component, composable, store, API module | counted |
| Loading and failure | flags, one status value | read |
| A failed action | toast, inline error state | read |
| Template conditions | inline expressions, computed flags | read |
| v-for keys | item id, index | counted |
| Component file names | PascalCase, kebab-case | counted |
| Folder layout | by type, by feature | counted |
| Block order | script first, template first | counted |
| Styling | scoped CSS, CSS modules, utility classes | counted |
| Handler names | `onX`, `handleX` | counted |
| Derived state | computed, watchers | read |
| Conditions in script | early return, nested | read |
| Comments | doc comments, sparse | read |
| Imports across folders | `@/` alias, relative | counted |
| Vue API imports | explicit, auto-imported | read |
| Async code | `async`/`await`, `.then()` | counted |
| Test library | Vue Test Utils, Testing Library | counted |
| Mounting in tests | `mount`, `shallowMount` | counted |
| Test declarations | `it`, `test` | counted |

Most of these are never asked about in a given repo, because the repo answers them.

## Terminal-only mode

Over SSH, in a cloud session, or anywhere a browser cannot be opened, the question script detects it, says so, and Claude asks the same questions in the terminal with the code shown as previews. You can force this with `--terminal`:

```
/codeprint:codeprint --terminal Add a saved-filters dropdown to the orders table
```

Same questions, same budget, same best guesses, same result.

### Nobody to answer

In `claude -p`, a script or CI there is no one to ask. The skill notices (the question tool is not there), does not stop to wait for a yes on the plan, gives every question its best guess, records them as guesses, and says so in its summary. It does not touch `CLAUDE.md` without a yes. To answer from a file instead, point `CODEPRINT_ANSWERS` at one:

```bash
CODEPRINT_ANSWERS=answers.json claude -p "/codeprint:codeprint Add an alerts panel" --permission-mode acceptEdits
```

```json
{ "vue.props-declaration": "runtime", "vue.handler-naming": { "own": "function onDismiss(id: string) { dismiss(id) }" } }
```

Keys are habit ids (or question ids); values are an option, `{ "own": "..." }`, `{ "rate": 1-4 }` or `"guess"`. Anything not in the file takes its best guess. The format is in [eval/README.md](eval/README.md#answering-without-a-person).

## Troubleshooting

- **The question page does not open.** The script opens it with `open` (macOS), `start` (Windows) or `xdg-open` (Linux). Over SSH, in a cloud or remote session, or on Linux with no display, it does not try: Claude asks in the terminal instead. If a browser starts but never loads the page within 30 seconds, it does the same. To answer in the browser anyway, run the `scorer.mjs ask` command from the transcript yourself with `--no-open` and open the URL it prints.
- **Permission prompts.** The skill's `node` commands should not prompt. If they do, check that Claude ran them exactly as written (one command per call, no `cd`, no shell variables). Your own `npm test` and type check will prompt unless you allow them, for example with `/permissions` or `--allowedTools "Bash(npm run:*)" "Bash(npm test:*)"`. Headless runs that cannot run the tests ship untested code, and the summary says so.
- **`... is inside the repo at ...; run from the repo root`.** The scripts refuse to run from a subfolder, so `.codeprint/` cannot end up in the wrong place. Claude should `cd` back to the root and retry.
- **A headless run ended right after the plan.** That was a bug before 0.2.0 (it waited for a "yes" nobody could give). Update the plugin.
- **`node: command not found`.** Node.js 18 or later has to be on the `PATH` Claude Code sees.

## Privacy

Everything runs on your machine.

- The question page is served by a small Node script bound to `127.0.0.1` on a random port. Every path starts with a random token; a request without it gets a bare 403. There are no CORS headers, requests under another host name are refused, and the page carries a content security policy that allows nothing but its own origin.
- The page loads no fonts, scripts or styles from anywhere else. It works offline.
- The server exits as soon as you send your answers, close the tab, or the timeout passes.
- The scripts have no dependencies and make no network requests.
- Nothing leaves your machine beyond what Claude Code itself sends to the model in order to work on your repo.

## How we measure it

`npm run eval` scores the skill with three deterministic graders. No model is called while scoring; the runs it scores were recorded from real `claude -p` sessions by [`eval/e2e.mjs`](eval/e2e.mjs), which copies a fixture repo, installs it, runs `/codeprint:codeprint` on a task with a stand-in developer's answers file, and then runs the fixture's own type check and tests.

| Grader | What it checks | Recorded runs | Hand-written calibration |
| --- | --- | --- | --- |
| Scan accuracy | `scan-vue.mjs` against four fixture repos built to known conventions | 100% (80 of 80 habit readings) | - |
| Question discipline | A batch against the rules: within budget, only open habits the feature touches, a reason with evidence, a best guess, options that differ in one thing, plain language | 93.1 average over 8 runs that asked (five at 100, one at 88.9, two at 77.8) | 100 on the good batches; 0 and 44.4 on the bad ones |
| Conformance | Whether new code follows the settled habits | 100 on all 9 feature runs | 100 on the good sample; 16.7 on the bad one |

13 runs were recorded on 2026-12-02: two scans, nine features (one with a larger model, one a second feature on a repo codeprint had already learned, five with no answers file at all), a review and a profile. Some were recorded before the fixes below were finished; the table in eval/README.md says which. What they showed:

- **It works without a person.** Every run finished. With no answers file, questions took their best guess, were recorded as guesses, and the summary said so. `CLAUDE.md` was never edited without a yes.
- **Code and tests.** In 8 of the 9 feature runs the fixture's type check and tests passed afterwards. The failure was a run where `npm` was not allowed: the model could not run the tests, said so, and shipped tests that fail.
- **Second feature.** Nothing confirmed in the first feature was asked again, and the `conventions.md` diff showed only the rules that changed.
- **It asks less than the catalog allows.** On `notes-tiny`, where six touched habits are open, it asked one question and followed the two existing components for the rest. The graders do not penalise that.
- **What the question grader caught:** questions about habits the task list does not name (v-model for a menu, object state in a new composable; arguably touched), and, in both runs of the same task, a last question whose options were only 2 to 6 lines and differed in nearly every one of them.

The first real runs found problems no unit test had: the run stopped to wait for "yes" on the plan, so headless runs built nothing; the model passed `--answers guess` and so ignored the answers file; the styling habit had no option for an unscoped `<style>` block; habits Claude reads for itself were saved without their rules; and `node` commands, the shell redirect and reading the skill's own files all needed permission. Each was fixed and the scenario run again; [eval/README.md](eval/README.md#the-recorded-runs) has the run-by-run table.

Read the numbers for what they are. The fixtures are small and were written by the same people as the scanner, so 100% scan accuracy is a regression floor, not a claim about your repo. The question and conformance graders check rules, not whether a question was worth asking; conformance only sees habits the scanner can count. Each scenario was recorded once or twice, which is not enough to separate a real difference from model variance.

**Tested with** Claude Code 2.1.334, its default model and a larger Claude model, Node 22, Linux, 2026-12-02.

## Roadmap

- **Node.js** is next. There is a [stub](skills/codeprint/stacks/node.md) listing the habits it would cover; it is not usable yet.
- More recorded runs per task, then tuning SKILL.md against the score.
- React, after Node.js.

## Design notes

**Why ask up front, in one batch.** A style question in the middle of implementation costs twice: it interrupts you, and it stalls the work until you come back. Asking after the plan and before the code means the questions can show real code (the plan says which files are coming) and nothing is waiting on you once building starts.

**Why a budget.** Without one, the tool optimises for its own certainty. Five is roughly what fits in two minutes. Ranking by how much the answer changes the code means the budget is spent where a wrong guess would be expensive to undo, and trivia like handler names only gets asked when nothing else is open.

**Why best guesses.** A question you must answer is a blocker. A question with a sensible default is an offer. Recording the default as a guess, separately from what you confirmed, keeps the profile honest: Claude follows guesses but does not treat them as your style, and they stay open to be asked properly later.

**Why small, cited edits.** A file that Claude reads every session should not be rewritten wholesale by a model on the strength of one conversation. Every change to the profile is one of four operations (add, replace, demote, delete), is caused by a specific answer, and is capped per feature. An edit without a cause is refused. The result is an audit trail: for any rule, you can find the feature and the answer that put it there.

This discipline is borrowed from Microsoft's [SkillOpt](https://github.com/microsoft/SkillOpt) (MIT), which treats a skill document as a trainable parameter and changes it only through bounded add, delete and replace edits derived from scored runs. What differs is the score. SkillOpt optimises against a benchmark. codeprint's signal is the developer's own pick, one feature at a time, so there is no validation set and no optimiser: just the same rule that learning happens through small, attributable steps.

**Why your pick is the score.** There is no objectively right way to return state from a composable. The only ground truth for "how this developer writes code" is the developer, so the tool's job is to ask them as rarely and as cheaply as it can, and to remember.

## Contributing

Bug reports and new habits are welcome. The most useful contribution is a new stack: a catalog, a scanner for the habits that can be counted, and fixture repos with expected readings. [CONTRIBUTING.md](CONTRIBUTING.md) has the steps, and there is an [issue template](.github/ISSUE_TEMPLATE/new-stack.md) for proposing one.

```bash
npm test        # unit and end-to-end tests, no dependencies
npm run eval    # the graders
npm run demo    # rebuild demo/
npm run try     # open the question page with the example
```

## License

[MIT](LICENSE)
