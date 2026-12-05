# codeprint

codeprint is a Claude Code plugin that teaches Claude your Vue or Node.js code style by letting you pick between two versions of the code it is about to write.

**New here? Follow the [walkthrough](docs/guide.md)**: one real run on an open-source Vue app, from install to the sessions after, with every command and what it printed.

**You don't write code. You choose.** Claude writes every line. Where your repo doesn't already show how you like things done, it shows you the same piece of code written two ways, side by side, and you pick the one that looks like yours. Press <kbd>A</kbd> or <kbd>B</kbd>. That's the whole job: a few picks, about two minutes per feature, and each pick is remembered so you aren't asked again.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/scorer-dark.png">
  <img src="docs/scorer-light.png" alt="The codeprint question page: two versions of the same composable side by side, with the differing lines marked, and a list of the habits already known from the repo." width="100%">
</picture>

**[Try the question page in your browser](https://claude.ai/artifact/C9mEArKN1oxk5oCN8V3VVu)**: an interactive demo with example data. Answer four questions and see the conventions file it would write. The same page is in [`demo/index.html`](demo/index.html) as one file that makes no network requests.

## Quick start

In a Vue 3 or Node.js repo, in Claude Code:

```
/plugin marketplace add telkdev/codeprint
/plugin install codeprint@codeprint
/codeprint:codeprint scan
/codeprint:codeprint learn
```

`scan` saves the rules your code already shows and offers one line for `CLAUDE.md`; say yes. `learn` asks about what your code leaves open. Then build with `/codeprint:codeprint <feature>`, or just keep working: new sessions follow the rules. The [walkthrough](docs/guide.md) shows each step on a real project.

## How it works: A → B → C → D

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/journey-dark.svg">
  <img src="docs/journey-light.svg" alt="Four stages left to right. A, Read: each habit is sorted into settled, mixed or no examples, for example props typed in 12 of 21 components is mixed. B, Ask: one question card with two versions and a best guess. C, Build: the files added and changed. D, Remember: a three-line diff of conventions.md. A dashed arrow leads from D back to A for the next feature." width="100%">
</picture>

You run `/codeprint:codeprint` with the feature you want. Claude prints one line as it reaches each stage. The lines below are from a recorded run that added a "Save for later" button to [vue3-realworld-example-app](https://github.com/mutoe/vue3-realworld-example-app).

**A · Read.** codeprint reads your repo and sorts each habit into one of three groups. *Settled*: one way in at least 85% of at least three files, so it is followed and never asked. *Mixed*: your code does both. *No examples*: fewer than three files show it. A small script counts what can be counted; Claude reads the code for the rest.

```
A · Read — 74 files, 22 components: 16 habits settled, 1 mixed, 3 with too few examples
```

**B · Ask.** Claude plans the files, then lists the mixed and no-example habits those files touch and ranks them by how much a wrong guess would cost. You get one short set of questions, at most five, before any code is written. Each shows the code about to be written two ways, says why it asks, and has a best guess already selected. It takes about two minutes, and you can stop at any point.

```
B · Ask — 3 questions, about 2 minutes
```

**C · Build.** Claude writes the feature: settled habits first, then your answers, then its best guess for anything you skipped. It runs your lint, type check and tests.

```
C · Build — 2 files added, 4 changed; lint, type check and 69 tests pass
```

**D · Remember.** What you confirmed goes into `.codeprint/conventions.md` as small edits, each tied to the answer behind it. Guesses are listed with `file:line` so you can correct them later. The next feature starts from here and asks less.

```
D · Remember — 2 confirmed, 1 still a guess; see .codeprint/conventions.md
```

## The question page

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/anatomy-dark.png">
  <img src="docs/anatomy-light.png" alt="The question page with seven numbered callouts: the question, why it is asked, what it changes, the two options with the differing lines marked, the best-guess badge, the ways out, and the your-style-so-far panel." width="100%">
</picture>

This is a real question Claude wrote while adding a Notes page to [v3-admin-vite](https://github.com/un-pany/v3-admin-vite), an open-source admin template.

1. **The question**, about the feature you asked for.
2. **Why I ask**: what your repo shows. Here, 5 files use `.then()` and 4 use `await`.
3. **What it changes** in this feature.
4. **Option A and option B**: the code about to be written, two ways. They differ in one thing, and the lines that differ are marked.
5. **Best guess**, selected before you answer.
6. **Ways out**: skip this question, or use best guesses for the rest. Closing the tab does the same. If neither version is right, you can also type the one you'd prefer; it's optional and never needed.
7. **Your style so far**: what is settled, what you confirmed, what is still a guess.

Press <kbd>A</kbd> or <kbd>B</kbd> to pick. A question can also show one version to rate from 1 "Not me" to 4 "That's me". You never have to write code; typing your own version is there for when neither fits, and counts most when you do.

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

It needs Node.js 18 or later on your PATH, and nothing else. The skill's own scripts run without a permission prompt; writing the feature and running your tests ask as they normally would.

### First run

In a Vue 3 repo:

```
/codeprint:codeprint Add a saved-filters dropdown to the orders table
```

In a Node.js repo:

```
/codeprint:codeprint Add GET /api/orders/stats with the number of orders in each status
```

In a repo with both (a Vue app and a server in their own packages), run it from the root; a feature that touches both gets one set of questions.

The command is the plugin's name, then the skill's name. Other forms:

| Command | Does |
| --- | --- |
| `/codeprint:codeprint <feature>` | A to D: read, ask, build, remember |
| `/codeprint:codeprint scan` | Save the rules your code already shows to `.codeprint/conventions.md`, and offer the `CLAUDE.md` line. Asks no style questions |
| `/codeprint:codeprint learn` | Ask about the habits your code leaves open, in up to 3 short rounds, and save your answers. Builds nothing |
| `/codeprint:codeprint review` | Go through the guesses and correct any |
| `/codeprint:codeprint profile` | Show what is known, in plain words |

The first run offers, once, to add a line to your `CLAUDE.md`. The skill only runs when you invoke it.

### Just save the rules

*"Can I just run it so it writes the rules down and the next session follows them? Where does it save them, and how?"* Yes. Two commands, once:

```
/plugin install codeprint@codeprint
/codeprint:codeprint scan
```

`scan` reads your repo, asks nothing about style, and writes:

| File | What is in it |
| --- | --- |
| `.codeprint/conventions.md` | The rules, one line each: every habit your code does one way in at least 85% of at least three files. Habits your code is mixed on are not made into rules |
| `.codeprint/profile.json` | What each rule is based on: the file counts, example files, and history |

Then it asks once whether to add this line to `CLAUDE.md` (creating the file if there is none):

```
@.codeprint/conventions.md
```

Claude Code reads `CLAUDE.md` at the start of every session, and that line pulls the rules in with it. So from the next session on, Claude follows them whether or not codeprint runs. Say no and nothing outside `.codeprint/` is touched; you can add the line yourself later. If the line is already there, it does not ask.

Commit `.codeprint/` and `CLAUDE.md`, and everyone on the team gets the same rules. Run `scan` again after the code changes; rules you confirmed yourself are kept.

If some habits are still open (your code is mixed, or shows too few examples), `scan` ends with one line saying how many, and that `/codeprint:codeprint learn` settles them now. Otherwise codeprint asks about them when a feature touches them.

### Teach it your style before you build

```
/codeprint:codeprint learn
```

`learn` asks about the habits your code leaves open, before anything is built. You pick; Claude writes. Each question shows a few lines of your own code, written two ways that differ in one thing, with a best guess already selected, so agreeing is one key press.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/learn-dark.png">
  <img src="docs/learn-light.png" alt="A learn question: round 1 of up to 3, the stages A Read, B Ask and D Remember, the question 'New components declare props with a TypeScript type; existing code stays as it is?', the evidence (12 components type their props, 9 use a runtime object), a note that existing code stays as it is, and the two versions side by side." width="100%">
</picture>

- **Rounds.** At most 5 questions a round, at most 3 rounds. Some habits only make sense once another is settled: store style once you have said Pinia, not Vuex; typed props once the code is TypeScript. So a round asks only what can be asked now, and your answers decide what the next round asks. Stop whenever you like; what you answered is saved after each round, and the rest stays open.
- **Mixed habits set the direction for new code.** If your code does both, the question is not "which is better" but "new code does X; existing code stays as it is?". Nothing in your code is changed.
- **Only open habits.** Anything your code settles, or you already answered, is never asked. Facts are codeprint's job; only choices come to you.
- **Nothing is guessed.** A question you skip stays open. With nobody to answer (in `claude -p`, a script or CI) `learn` saves nothing at all and says so.

The answers go into `.codeprint/conventions.md` like any other, and the same `CLAUDE.md` line makes later sessions follow them. The round-by-round method is adapted from Matt Pocock's [grilling skill](https://github.com/mattpocock/skills) (MIT; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)); codeprint does not need it installed.

## Why

Coding agents guess your conventions. They guess well where a linter would catch them anyway, and badly on the judgment calls no linter covers: whether state lives in a composable or a store, how a failed save is shown, when logic is worth its own file. A long interview up front costs you time before anything is built. Inferring everything silently is wrong exactly where your repo is inconsistent. codeprint asks at the point of use: a real feature, the actual code, only the decisions your repo leaves open.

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

## Using it in a team

The rules reach every Claude Code session through the `CLAUDE.md` line, not through the plugin, so **only the people who answer questions need codeprint installed**. Everyone else gets the rules by pulling the repo.

1. One person runs `/codeprint:codeprint scan` on a branch, says yes to the `CLAUDE.md` line, and opens a pull request.
2. The team reviews `.codeprint/conventions.md` like any other code. To change a rule, run `review`; don't edit the file.
3. After the merge, everyone's sessions follow the rules. Later rule changes arrive in the same pull request as the feature that caused them.

When two branches answer the same habit differently, `/codeprint:codeprint resolve` merges `profile.json`, and the disputed habit becomes tentative: neither answer wins silently. `profile.mjs check` is a dependency-free CI check that the rules are in step and imported. Rollout, CI snippet, CODEOWNERS and the plugin settings for a whole team: **[docs/team.md](docs/team.md)**.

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
| Handler names | `onX`, `handleX`, plain verbs (`save`, `changeLayer`) | counted |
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

## The Node.js habits it knows

Eighteen, in [stacks/node.md](skills/codeprint/stacks/node.md), for HTTP servers on Express, Fastify, Koa or plain `node:http`, and for command-line tools. A package counts as Node.js when its `package.json` has a server framework, a `bin` field or `engines.node`, and no front-end framework. NestJS, and server routes inside Next.js or Nuxt, are left to the general habits.

| Habit | Options | Found by |
| --- | --- | --- |
| How modules are loaded | ES modules, CommonJS | counted |
| What a module exports | named exports, one default export | counted |
| TypeScript, JSDoc types, or neither | TS, JSDoc, plain JS | counted |
| How code is grouped | by layer, by feature | counted |
| How much a route handler does | thin (calls a service), the logic in the handler | read |
| Where database calls sit | route handler, service, data-access module | counted |
| How a module gets what it depends on | passed in as arguments, imported directly | read |
| How request input is checked | a schema at the edge, checks by hand | counted |
| What a JSON response looks like | the resource itself, one envelope | read |
| How a function reports failure | throw, return a result | read |
| What gets thrown | the repo's own error classes, a plain `Error` | counted |
| Where errors from handlers are caught | one handler at the edge, `try`/`catch` in each handler | counted |
| How configuration is read | one config module, `process.env` where needed | counted |
| How things are logged | logger with fields, logger with a message string, `console` | counted |
| How async code is written | `async`/`await`, `.then()`, callbacks | counted |
| Which test runner the tests use | `node:test`, Vitest, Jest, Mocha | counted |
| Mocks or real collaborators in tests | mocks, real collaborators | counted |
| Where tests live | next to the code, a test folder | counted |

A repo with a Vue app and a Node.js server in separate packages gets both: each package is scanned in its own folder, and each planned file is asked about with the habits of the package it sits in.

**What is behind the Node.js support, and what is not.** The scanner reads 91.1% of habits right (51 of 56) on four real projects labelled by hand (three Express and Fastify servers and one command-line tool), but three of those were used to find its fixes. On the one held out, release-it, the only command-line tool, it reads 11 of 14. One feature has been recorded end to end, twice, on one Fastify project. Not measured yet, so treat them as untested: Koa and Hono (detected and counted, but no Koa or Hono project has been scanned), plain `node:http` outside the fixtures, command-line tools beyond release-it, and a repo with both a Vue app and a Node.js server (covered by unit tests only, never by a recorded run). Numbers are in [How we measure it](#how-we-measure-it).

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

`npm run eval` scores the skill with deterministic graders; no model is called while scoring. The runs it scores were recorded from real `claude -p` sessions by [`eval/e2e.mjs`](eval/e2e.mjs), with Claude Code's default model, a stand-in developer's answers file, and the repo's own type check, lint and tests run afterwards. Details and every run are in [eval/README.md](eval/README.md).

**On real projects.** Three public Vue 3 projects nobody tuned codeprint for: [vue3-realworld-example-app](https://github.com/mutoe/vue3-realworld-example-app), [v3-admin-vite](https://github.com/un-pany/v3-admin-vite) (Element Plus, auto-imports, feature folders) and [koel](https://github.com/koel/koel) (373 components, no Pinia). For each, the conventions were written down by hand from the code before the scanner ran.

| | Result |
| --- | --- |
| Scan accuracy, scanner as it was | 51 of 60 habit readings (85%) |
| Scan accuracy after the fixes those misses led to | 57 of 60 (95%), also after 0.5.2 changed handler naming on all three to mixed (the expected readings were corrected from the code; with the old ones it is 54 of 60). Two of the three projects were used to find the fixes; on the one held out, 18 of 20 before its own fixes |
| Features built (2 per project, each recorded twice) | 8 of 8 passed the project's own type check, lint and tests. `CLAUDE.md` was never touched |
| Questions asked, before and after making stage B mechanical | first feature: 1 and 2, then 3 and 3. On the small fixture where the last round asked 1 of 8 open habits: 4 |
| Question rules (budget, evidence, best guess, one difference, plain words) | 100 on 6 of the 7 real-project question sets; in the seventh, one question gave no count as evidence |
| New code follows the settled habits | 100 on every real-project run that wrote new files but one. Since 0.5.2 counts plain-verb handlers, `real-v3-admin-vite-1` reads 85.7: its profile said `handleX` (a rule the 0.5.1 scanner overstated) and its handlers are verbs |

What the real projects found, and what changed because of it:

- **The scanner misread four common setups.** A `src/` import alias from `tsconfig.json`, `await x.then(res => res.data)`, Pinia used through auto-imports, and calls through an API client (`api.articles.get()`). It also scanned end-to-end and build scripts as app code, and on a repo over its 600-file cap it read only the first 600 files alphabetically. All fixed.
- **It under-asked.** Claude picked questions by feel and asked one where three or four were open. Now `profile.mjs open` takes the planned files and the request, lists the open habits they touch, ranks them and fills the budget; Claude only drops one with a stated reason (for example, "the dialog is inside the page, so no component takes v-model").
- **Options that were not one difference.** The question page now refuses a set whose options are snippets, identical, or differ in more than three lines out of four. Habits that reshape the whole snippet (a setup store against an option store) are exempt, but must still share something.
- **What is still wrong.** The recorded v3-admin-vite runs were made while the scanner still read its folder layout as "by type" (shared components sit in `common/components/`); Claude followed the repo's own `AGENTS.md` and put the page in a feature folder anyway. The scanner now counts `components/` inside a page's folder as by feature and skips shared folders, and reads it right. Object state at 5 to 1, and fetching through an API module called from both components and stores, read as mixed where a person reads them as settled.

**Rules reaching the next session.** After `scan`, a new session with only the `CLAUDE.md` line (plugin not loaded) followed every settled rule its new files show on both fixtures tried, 11 of 11 each, including Options API, `handleX` and kebab-case on the legacy one. So did the same session without the line, and a session where codeprint had never run: on small, consistent repos Claude copies the neighbouring files anyway. That shows the line works, not that it changes anything.

**With and without the rules, on a real project.** `learn` once on v3-admin-vite, with a stand-in's answers: two that go against both the code and the repo's own CRUD skill (fetch data in a composable; extract logic into one early), two against the code but in line with its `.cursor/rules` (`ref()`, id keys), three with the code. Then the same two prompts (a list page, a dialog with a form) in new sessions without the plugin, 3 times each per condition, 18 runs. Before each run a no-tools session had to quote the first rule, or say NONE; every "with" run quoted it, every other run said NONE.

| Learned habit, followed / runs that show it | `CLAUDE.md` imports the rules | `.codeprint/` committed, no line | codeprint never ran |
| --- | --- | --- | --- |
| Fetch data in a composable (existing code: 0 of 4 files that fetch) | **6/6** | 0/6 | 0/6 |
| Extract logic into a composable early (existing code: 1 of 4) | **6/6** | 0/6 | 0/6 |
| `ref()` for objects, id keys (code: minority; repo's own rules: yes) | 9/9 | 8/8 | 9/9 |
| `.then()`, `defineModel()`, typed emits (with the code) | 12/12 | 12/12 | 12/12 |

So the rules do change what Claude writes, where the repo pulls the other way, and the same way on every repeat. Committing `.codeprint/` is not enough: in all 6 files-only runs no session opened it, and they wrote what the plain repo wrote (on the small fixture earlier, sessions found it with `git ls-files` 3 of 3 times; on a repo with its own `AGENTS.md` and rules they did not). The `CLAUDE.md` line is what makes it work. It also has a cost: a rule worded more specifically than the code it was read from ("an isLoading ref and an error ref", where the repo has a `loading` flag) put an error ref the repo never uses into all 6 "with" runs. Since 0.5.1 a habit Claude reads for itself is saved in the repo's own words ("a boolean ref named loading"), and the generic sentences name nothing a repo may not have. Re-run with 0.5.2 (a new `learn`, then the 6 "with" runs again): 0 of 6 added an error ref or an `isLoading` flag, and none added a second error toast; they used `loading` as the repo does. All 18 passed the repo's type check, lint and tests. One project, two tasks, three repeats, answers picked by us: it shows the effect is real and steady here, not how often it holds elsewhere. Runs cost $0.40 to $0.56 each; the round, with `learn` and probes, $10.79.

**The walkthrough run.** `scan`, `learn`, a feature, `review` and `profile` on [skywalking-booster-ui](https://github.com/apache/skywalking-booster-ui) (Apache-2.0, 180 components), then 12 plain sessions: with the `CLAUDE.md` line, the two learned choices that go against the code were followed 12 of 12 times, without it 3 of 12; every session passed the project's checks. Details in the [walkthrough](docs/guide.md#7-every-session-after).

**learn.** On the `dashboard-split` fixture and on v3-admin-vite: 2 rounds each (7 and 9 questions), no settled habit asked, every mixed habit asked as the direction for new code, and on v3-admin-vite the mount question came a round after the test library it depends on. The learn grader (dependency order, open habits only, no repeats, direction, own code, plain words, no guesses) scored 100 on both; its deliberately bad sample scores 30. With nobody to answer, `learn` wrote nothing and said so. A session cost $1.11 and $1.45 and ran 2 to 2.5 minutes; the developer's own answering time was not measured with a person (about 4 minutes at the page's 30 seconds a question).

Details for all of these are in [eval/README.md](eval/README.md#scan-writes-rules-and-the-next-session-040).

**On fixtures.** Four small Vue repos built to known conventions: 100% scan accuracy (80 of 80). Three small Node.js repos (a layered TypeScript API on `node:http`, a CommonJS Express app with split habits, a command-line tool): 42 of 42. The Node.js fixtures have not been through recorded feature runs yet. All were written alongside their scanner, so treat that as a regression floor, not a claim about your repo.

**Node.js on real projects.** Four public projects, labelled by hand from the code before `scan-node.mjs` ran on them: [kutt](https://github.com/thedevs-network/kutt) (CommonJS Express), [fastify-demo](https://github.com/fastify/demo) (TypeScript Fastify), the sync server of [actual](https://github.com/actualbudget/actual) (TypeScript Express) and, held out, [release-it](https://github.com/release-it/release-it) (a command-line tool).

| | Result |
| --- | --- |
| Scan accuracy, scanner as it was | 41 of 56 habit readings (73.2%) |
| Scan accuracy after the fixes those misses led to | 51 of 56 (91.1%). The three projects used to find the fixes went from 30 to 40 of 42. The held-out one, release-it, read 11 of 14 before and after: the fixes did nothing for it. Its misses: type checking, folder layout and logging |
| A feature on fastify-demo (`GET /api/tasks/stats`), recorded twice | Once on best guesses, once with two picks (thin handlers, queries in the repository). Both passed the type check and lint; the project's tests need MySQL and were not run. Questions 100, conformance 100 on both. With "thin" picked, the counting moved from the handler into the repository: the answer changed the code |

One project and one task is a first check, not a rate. Details in [eval/README.md](eval/README.md#nodejs).

Read the numbers for what they are. Each real-project scenario ran twice (once before the fixes, once after), which shows a direction, not a rate. The graders check rules, not whether a question was worth your time; the conformance grader sees only habits the scanner can count. On real Vue projects it sees only new files, not lines added to existing ones; on Node.js runs it also grades the lines added to existing files. A Vue feature run cost $0.70 to $1.40 with the default model, the two Node.js ones $1.46 and $1.65; the mechanical stage B made runs about a third longer and costlier.

**Tested with** Claude Code 2.1.334 and its default model, Node 22, Linux, 2026-12-02 (Vue); Claude Code 2.1.337 and its default model, 2026-12-05 (Node.js).

## Roadmap

- **More Node.js evidence.** Recorded feature runs on the Node.js fixtures, more than one real Node.js feature, a Koa project, more command-line tools (the held-out one misses 3 of 14), and a recorded run on a repo with both a Vue app and a server.
- API-module layering and object state near the 85% line in the scanner, the misses left on real projects.
- More recorded runs per task, then tuning SKILL.md against the score.
- React.
- A glossary of the project's own terms, and short records of architecture decisions, asked the same way as `learn` (left out of `learn` on purpose: it covers code style and where new files go).

## Design notes

**Why ask up front, all at once.** A style question in the middle of implementation costs twice: it interrupts you, and it stalls the work until you come back. Asking after the plan and before the code means the questions can show real code (the plan says which files are coming) and nothing is waiting on you once building starts.

**Why a budget.** Without one, the tool optimises for its own certainty. Five is roughly what fits in two minutes. Ranking by how much the answer changes the code means the budget is spent where a wrong guess would be expensive to undo, and trivia like handler names only gets asked when nothing else is open. A script does the ranking from the planned files, because left to judgment Claude asked one question where four were open, and every unasked one became a guess you would have to find later.

**Why best guesses.** A question you must answer is a blocker. A question with a sensible default is an offer. Recording the default as a guess, separately from what you confirmed, keeps the record honest: Claude follows guesses but does not treat them as your style, and they stay open to be asked properly later.

**Why small, cited edits.** A file that Claude reads every session should not be rewritten wholesale by a model on the strength of one conversation. Every change to what codeprint knows is one of four operations (add, replace, demote, delete), is caused by a specific answer, and is capped per feature. An edit without a cause is refused. The result is an audit trail: for any rule, you can find the feature and the answer that put it there.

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
