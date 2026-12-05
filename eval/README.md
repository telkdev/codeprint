# Measuring the skill

`SKILL.md` and its reference files are instructions to a model. This folder gives them a score, so that a change to the instructions can be judged by something other than how it reads.

```bash
npm run eval                  # a table
node eval/score.mjs --json    # the same as one JSON object
```

The graders are deterministic. No model is called and nothing touches the network. `npm test` runs the same graders as assertions, and CI runs both. Recording a new run with a real model is a separate step, `eval/e2e.mjs`, described below.

## What has and has not been run

- **Run for real:** grader 1, against `scan-vue.mjs`, on the four Vue fixtures and on three real open-source Vue projects (`real/`), and against `scan-node.mjs` on the three Node.js fixtures and on four real open-source Node.js projects (`real/`, one of them held out): seven real projects in all. End to end on Node.js: one `scan` and one feature recorded twice on a real project (fastify-demo), not yet on a Node.js fixture (see "Node.js, end to end (006)" below). Graders 2 and 3, against the hand-written runs and against the runs recorded from real `claude -p` sessions with `e2e.mjs` (`"handWritten": false` in their `run.json`, with date and Claude Code version; "default" model means Claude Code's default).
- **Team merge (0.6.0), not scored by the graders:** two branches answered questions on a copy of the skywalking-booster-ui profile (one changed handler naming and v-model in review, the other picked differently; then one changed emits to runtime, the other kept typed and changed object state). Plain `git merge` stopped on a conflict in `profile.json` both times. `/codeprint:codeprint resolve` in a real `claude -p` session (4 turns, $0.20) merged the profile: the change made on one branch only was kept (object state), the habit both branches answered differently (emits) went to Tentative marked "two branches answered this differently", it told the developer exactly that, and `profile.mjs check` passed afterwards. The same flow on a throwaway repo is a test (`test/team.test.mjs`).
- **Hand-written:** five runs, kept as calibration: they show that the graders separate good output from bad.
- **Not run:** SkillOpt, or any other optimiser. The last section describes how it would connect.

## What is here

| Path | What |
| --- | --- |
| `fixtures/` | Four small Vue 3 repos and three small Node.js repos (`node-*`), each built to known conventions, each with an `expected.json`. Each is a real project: the Vue ones have pinned dependencies, a Vitest config, and a type check where it is TypeScript; the Node.js ones run their tests with `node --test` |
| `real/` | Public projects at pinned commits, three Vue 3 and four Node.js: `repo.json` (URL, pinned commit, licence, install and check commands), `expected.json` and `notes.md` written by hand from reading the code, and `scan.json`, the scanner's output at that commit. Their source is never copied here |
| `tasks/` | Two features per fixture: the prompt, and the habits that feature touches (a task on a Node.js fixture touches only `node.` habits) |
| `answers/` | Answers files for recorded runs: what a stand-in developer picks (format below) |
| `runs/` | Recorded output of the skill for a task: the questions it asked, the code it wrote, and what it learned |
| `score.mjs` | The graders and the report |
| `e2e.mjs` | Runs the skill end to end with a real model and records the run in `runs/` |
| `ww.mjs`, `ww/` | The with/without comparison on a real project: its design, a runner for one condition, and the report (`node eval/ww.mjs`) |

### Real projects

The fixtures were written alongside the scanner, so they prove little about a repo like yours. `real/` holds public projects at pinned commits: the three Vue ones below, and four Node.js ones (see "Node.js" further down):

| Project | Style | Used for |
| --- | --- | --- |
| [vue3-realworld](https://github.com/mutoe/vue3-realworld-example-app) (MIT) | `<script setup>`, TypeScript, Pinia, Testing Library, a `src/` import alias, template first | scan accuracy, 2 features, twice |
| [v3-admin-vite](https://github.com/un-pany/v3-admin-vite) (MIT) | Element Plus, auto-imported Vue and Pinia, UnoCSS beside scoped SCSS, feature folders, API modules, Chinese UI text | scan accuracy, 2 features, twice |
| [koel](https://github.com/koel/koel) (MIT) | 373 components, plain `reactive()` stores instead of Pinia, Tailwind beside scoped PostCSS; over the scanner's 600-file cap | scan accuracy only, held out |

For each, `expected.json` was written by hand from reading the code before the scanner was run on it; `notes.md` gives the file evidence and the judgment calls. `npm run eval` grades the stored `scan.json` against it (section 1b of the report). After changing the scanner, clone each project at its commit and run `node eval/real/refresh.mjs <slug> <clone>`, then look at what moved. Recording a feature on one: `node eval/e2e.mjs --task real-vue3-realworld-1 --external <clone> --answers eval/answers/real-vue3-realworld-1.json`. It copies the clone, installs it with the command in `repo.json`, and records only our outputs: the files the skill created, a diff of the files it changed (`changed.diff`), `.codeprint/`, and the run summary.

Results, habit by habit, are in the report. In short: the scanner as it was at the start of this round read 51 of 60 habits right (85%). The misses were real bugs: a `src/` alias declared in `tsconfig.json` was read as relative imports; `await x.then(res => res.data)` counted as `.then()` style; Pinia used through auto-imports was invisible; calls through an imported API client (`api.articles.get()`, `getTableDataApi()`) were not seen as fetching; end-to-end and build scripts were scanned as app code; and on a repo over the 600-file cap only the first 600 files alphabetically were read, so `stores/` was never reached. After fixing those, 56 of 60 (93.3%); a later fix for feature folders under `pages/` brought it to 57 of 60 (95%). Two of the three projects were used to find the fixes, so the honest held-out number is koel, scanned after the first fixes and before its own two: 18 of 20 (90%). The three misses left are judgment calls a regex cannot make: object state at 5 to 1 (just under the 85% line), and two repos where fetching goes through an API module called from both components and stores.

**Handler names (0.5.2).** Until 0.5.1 the scanner counted only `onX` and `handleX`, so a repo whose handlers are mostly plain verbs (`save`, `changeLayer`) read as consistent on whichever prefix the few others used. 0.5.2 adds a third option, `verb`: a function bound with `@event="name"` and declared in the same file, with no `on` or `handle` prefix (emit and router calls are not handlers). Counts (`onX` / `handleX` / verb files): koel 36 / 3 / 96, v3-admin-vite 0 / 9 / 8, vue3-realworld 4 / 0 / 6, skywalking-booster-ui 2 / 28 / 129. Re-read by hand, all three real projects are mixed, so their `expected.json` changed from consistent (koel `on`, v3-admin-vite `handle`, vue3-realworld `on`) to split; the fixture `notes-tiny` (2 `onX`, 1 verb) changed the same way. That makes the expectations more truthful, not the scanner look better:

| | Fixtures | Real projects |
| --- | --- | --- |
| 0.5.1 scanner, old expectations | 80 / 80 | 57 / 60 |
| 0.5.2 scanner, old expectations | 79 / 80 (`notes-tiny`) | 54 / 60 (handler naming on all three) |
| 0.5.2 scanner, corrected expectations | 80 / 80 | 57 / 60 |

The three misses left are the same three as before. The verb count is still a regex: a verb that only forwards to an emit is counted, and a handler declared in another file is not.

#### Node.js

Four public Node.js projects, each labelled by hand from reading the code before `scan-node.mjs` was run on it (`expected.json`, with the evidence and judgment calls in `notes.md`). `refresh.mjs` picks the scanner from the habit ids in `expected.json` and scans `repo.json`'s `path` when the package sits inside a monorepo.

| Project | Style | Used for |
| --- | --- | --- |
| [kutt](https://github.com/thedevs-network/kutt) (MIT) | CommonJS Express, `handlers/` + `routes/` + `queries/`, express-validator chains in the routes, `asyncHandler` and one error middleware, no tests | finding fixes |
| [fastify-demo](https://github.com/fastify/demo) (MIT) | TypeScript Fastify 5, repositories as decorators under `plugins/`, TypeBox route schemas, `@fastify/env`, `node:test` | finding fixes; `scan` and 1 feature, twice |
| [actual-sync-server](https://github.com/actualbudget/actual) (MIT), `packages/sync-server` only | ESM TypeScript Express, one `app-*` folder per bank integration, checks by hand, try/catch in each handler, Vitest next to the code | finding fixes |
| [release-it](https://github.com/release-it/release-it) (MIT) | A command-line tool, not a server: ESM JavaScript, plugin classes per feature, its own logger | held out |

Habit readings right, out of 14 per project. "Before" is the scanner as it was when each project was first scanned, graded by the same grader against the same `expected.json`; only the latest scan of each project is stored here, so those first scans cannot be rerun from this repo, but each project's `notes.md` lists the habits its first scan missed:

| Project | Before | After |
| --- | --- | --- |
| kutt | 10 | 13 |
| fastify-demo | 10 | 13 |
| actual-sync-server | 10 | 14 |
| release-it (held out) | 11 | 11 |
| All four | 41 of 56 (73.2%) | 51 of 56 (91.1%) |

The three projects used to find the fixes went from 30 of 42 to 40 of 42. The held-out number is the honest one: release-it was not looked at while fixing, and it read 11 of 14 both before and after, so the fixes neither helped nor hurt it. Its three misses are type checking (labelled plain JavaScript, read as split), folder layout (labelled by feature, read as too few examples) and logging (labelled a logger with a message string, read as split). By habit, over all four, before and after: data access 1 to 3 of 4, error handling 1 to 4, config 2 to 4, folder layout 2 to 3, export style and validation 3 to 4; the rest did not move.

The misses were scanner bugs, each with a unit test in `test/scan-node.test.mjs`:

- A route file was only known by its path. actual-sync-server keeps its routes in `src/app-sync.ts` and `src/app-gocardless/app-gocardless.ts`, so no file was a handler and error handling read as too few examples. A file whose path says nothing but which registers routes (`app.get('/x', ...)`, `bankSync.post(...)`) now counts as a route file.
- Kinds of file: `queries/` and `*.queries.js` (kutt's data access) were not data access, and `tasks-repository.ts` (a dash, not a dot) was not a repository. `scripts/` is now a command-line folder.
- Database calls: `knex<Task>('tasks')` and `knex.select(` were not seen, nor a handle named for the database (`getAccountDb().first(`); opening a transaction in a handler is not a query.
- Where errors are caught: any `.catch(` made a handler "local", so kutt's `.catch(() => { throw new CustomError(...) })` and fastify-demo's catch-and-rethrow counted against the edge handler they rely on. Now a catch counts as local only when it sends the response; and `await` in start-up code, or an `async` handler that awaits nothing, is no async work in a handler.
- Validation: a 400 sent for a missing record counted as a check by hand, `Date.parse(` counted as a schema, and a route that puts `validators.createLink` in front of its handler did not count at all, because it never reads the body itself.
- Config: `fastify.config.X` (from `@fastify/env`) and `import { config } from '#load-config'` were not seen as a config module; `process.env.NODE_ENV` and command-line entry points (`bin/`, `scripts/`) counted as reading settings inline.
- Exports: a file with `export default` and a named helper counted for both options, so fastify-demo's 24 plugin files with a default export read as split. "Named exports only" means no default export, so such a file now counts as default.
- Folder layout: feature folders not called `modules/` or `features/` were invisible. Two or more sibling folders that each hold the same layer folder (`app-sync/services/`, `app-gocardless/services/`) are now feature folders.
- `throw new utils.CustomError(` was not seen as the repo's own class. Tool configuration at the package root (`eslint.config.js`, `vitest.config.ts`, `knexfile.js`) and `docs/` were scanned as app code.

No label was changed. Two misses are left on the projects used for fixing, and neither is a bug: kutt's error classes are 9 files with its `CustomError` against 4 with a plain `Error` (69%, under the 85% line), labelled consistent because the plain ones are server set-up guards; and fastify-demo keeps every query in 2 repository files, under the three files a habit needs before the scan calls it.

### Fixtures

| Fixture | Built to be |
| --- | --- |
| `shop-consistent` | One way of doing everything: `<script setup>`, TypeScript, typed props and emits, Pinia setup stores, Vitest with Vue Test Utils |
| `dashboard-split` | The same, except three habits are done both ways in known proportions: props (5 typed, 4 runtime), handler names (4 `onX`, 3 `handleX`), object state (3 `ref`, 3 `reactive`) |
| `notes-tiny` | Three components and a few helpers: too small to show most habits |
| `admin-legacy` | Options API, JavaScript, Vuex, kebab-case files grouped by feature, `.then()` chains, `handleX` methods, index keys, `shallowMount` |
| `node-api-layered` | Node.js, one way of doing everything: ES modules, TypeScript, named exports, routes, services and repositories in layer folders on plain `node:http`, schema validation, the repo's own error classes caught at the edge, one config module, a logger with fields, `node:test` with real collaborators in `test/`. No dependencies; its tests run with `node --test --experimental-strip-types` |
| `node-orders-split` | Node.js, CommonJS JavaScript on Express and Joi, with four habits done both ways in known proportions: exports (7 default, 4 named), validation (2 schema, 2 by hand), where errors are caught (2 at the edge, 2 in the handler), logging (3 with fields, 2 with a message, 3 `console`). Pinned versions, no lockfile |
| `node-cli-tiny` | Node.js, a small command-line tool with a `bin` field: ES modules and named exports, too small to show anything else |

To try a Vue fixture by hand: copy it somewhere outside this repo, then `npm ci`, `npm test`, and `npm run typecheck` (the TypeScript ones). Installed files are ignored by git and by the scanner. Each Vue fixture has a `package-lock.json` resolved against the public npm registry, committed since 002 (before, fixtures had none, and a registry mirror that lacked a just-published version broke installs mid-run); `npm ci` from it installs the same versions every time.

The Node.js fixtures have no lockfile, so `npm ci` does not work on them. `node-api-layered` and `node-cli-tiny` have no dependencies: `npm test` runs as it is (`node-api-layered` is TypeScript run with `--experimental-strip-types`, and has no type-check script). `node-orders-split` needs Express and Joi: run `npm install` first, or its tests fail.

`expected.json` lists, for each habit the scanner counts, the status the fixture was built to have (`consistent`, `split` or `silent`) and the choice where it is consistent. It is written from the design of the fixture. Do not regenerate it from scanner output: that would make the grader agree with whatever the scanner does.

## The three graders

### 1. Scan accuracy (weight 40)

Runs the fixture's scanner (`scan-vue.mjs` or `scan-node.mjs`, from its `package.json`) on each fixture, turns the counts into statuses exactly as the skill would (`profile.mjs merge-scan`), and compares with `expected.json`. A reading is correct when the status matches and, for a consistent habit, the choice matches too. The report gives accuracy overall, precision and recall per status, and every miss with its counts.

Current result: **100%, 80 of 80 readings** (4 fixtures, 20 habits each). The first run against these fixtures scored 92.5% (74 of 80). It found that the scanner did not see handler methods in Options API components, counted `axios.create()` as fetching data, and had no reading for Pinia against Vuex. All three were fixed in the scanner. The first end-to-end runs found a fourth gap: the styling habit had no option for a plain, unscoped `<style>` block, so `admin-legacy` read as silent and the model had to describe its style with the wrong option. `global` was added, and `admin-legacy`'s expectation corrected to consistent.

For Node.js (since 006), `scan-node.mjs` on the three `node-*` fixtures: **100%, 42 of 42 readings** (14 counted habits each). Each `expected.json` was written before the scanner first ran on its fixture. That first run also gave 42 of 42 by status and choice, but on `node-orders-split` the logging counts were 4 / 3 / 3 where the fixture was built as 3 / 2 / 3: the logger's own doc comment counted as calls. The scanner now skips whole-line comments there, and the counts match. Accuracy is also reported per stack, and `npm run eval` fails if either stack drops below 90 on its own, so the larger Vue set cannot hide a Node.js regression.

The fixtures are small and were written alongside the scanner, so read 100% as a floor that catches regressions, not as accuracy on real repos. The honest way to raise confidence is to add fixtures the scanner was not written against. `npm run eval` fails if accuracy drops below 90.

### 2. Question discipline (weight 30)

Takes a `batch.json` the skill produced for a task, the fixture's profile, and the task's list of touched habits. Nine checks, each pass or fail; the score is the share that pass.

| Check | Passes when |
| --- | --- |
| `valid` | The batch passes the same validation the question page applies |
| `within-budget` | There is at least one question and no more than the budget |
| `only-open-habits` | Every question is about a habit that is split, silent, guessed or rejected: never one the repo or the developer already answered |
| `only-touched-habits` | Every question is about a habit in the task's `touches` list |
| `no-repeats` | No habit is asked about twice |
| `says-why` | Every `why` cites evidence (a number, or that there is none) and every `affects` says something |
| `has-best-guess` | Every question has a pre-selected guess |
| `one-thing-differs` | For each pick, the options share most of their lines: at most 75% of lines differ, and at least one does. For habits that reshape the whole snippet (store style, component style, composable state, where fetching lives, extracting a composable, folder layout), they only have to share at least one line. The question page applies the same rule and refuses a batch that breaks it (`optionDifference` in `batch.mjs`) |
| `plain-language` | None of the words in `JARGON` appear in anything the developer reads |

Two of these are heuristics and can be wrong. `one-thing-differs` compares lines, so it cannot tell one change that touches many lines from several unrelated changes; the exemption for whole-shape habits exists because a real run's setup-store and option-store versions shared only 4 of 31 lines and were still a fair question. Since this rule moved into batch validation, older recorded runs that broke it also fail `valid`. `says-why` looks for a count (a digit, or a number word followed by a noun, such as "one example") or a word like "no" or "both"; it does not check the number is true. It accepted only digits until real runs wrote "your repo has one example".

What this grader cannot see: whether the questions chosen were the most important ones, whether the code in the options is what the feature needs, and whether the best guess was a good guess. Those need a person or a model to judge.

### 2b. A learn session (part of the question score)

A run of `/codeprint:codeprint learn` records each round (`learn-<n>.json`, `learn-<n>-answers.json`) and the profile the session started from (`learn-start.json`, which `profile.mjs frontier` keeps at round 1). The grader replays the session: before each round it works out what was known (the start, plus the answers of the earlier rounds) and checks the round against it. Ten checks, pass or fail:

| Check | Passes when |
| --- | --- |
| `rounds` | 1 to 3 rounds |
| `valid` | Every round passes the batch validation, in learn mode, numbered in order |
| `at-most-five` | 1 to 5 questions a round |
| `only-open-habits` | No question about a habit the code or an earlier answer settles |
| `prerequisites-first` | No question about a habit that still waits on another, or that the code makes moot ([stacks/vue-deps.json](../skills/codeprint/stacks/vue-deps.json)) |
| `no-repeats` | No habit asked twice in the session |
| `mixed-as-direction` | `direction` is set exactly when the code is mixed on the habit |
| `own-code` | Every question names where its code came from; on a fixture, a file that exists |
| `plain-language` | None of the words in `JARGON` (now including "frontier") |
| `no-guesses` | Replaying the answers records no guess |

The score is the share that pass, and it is averaged into the question part. What it cannot see: whether the excerpt really is the lines it names on a real project (the source is not here), and whether the questions were worth asking. Calibration: `learn-dashboard-good` (two rounds, everything right) scores 100; `learn-dashboard-bad` (a dependent habit before its prerequisite, a settled habit, a mixed habit as "which is better", a missing file, internal words, a repeat, guesses recorded) scores 30.

### 3. Conformance (weight 30)

Takes the files the skill wrote and the profile it was working from (the fixture's scan, plus whatever the run says the developer answered). It runs the scanner's detectors on the new files only and checks, habit by habit, that they show the settled option and none of the others. The score is the share of habits followed, counting only habits the new code shows at all.

It can only judge habits the scanner can count. Habits that need reading (how loading is tracked, when logic is extracted) are not checked.

A Node.js feature mostly adds to files that are already there (a route in the route file, a method in the repository), and on a real project only a diff of those is kept. So for a Node.js run the grader also reads the lines added in `changed.diff`, at their file's path. Those lines do not count for export style: a named export added to a file of named exports follows that file, whatever the repo does elsewhere. The first Node.js feature had no conformance score at all until this was added: it created no file.

### The score

`score = (40 x scan + 30 x questions + 30 x conformance) / 100`, where the question and conformance parts are averages over the recorded runs. A part with nothing to grade drops out and the others share its weight.

The weights say what the graders are worth trusting for. The scan grader has ground truth and gets the most. The other two are rule checks on a part of the behaviour, split evenly.

## Recording a run

A run is a folder under `runs/`:

```
runs/<name>/
  run.json             which task, what the developer answered, and for recorded runs: model, date, Claude Code version, stats, checks
  batch.json           the batch the skill wrote (.codeprint/tmp/batch.json), if it asked anything
  answers.json         what the question step returned (.codeprint/tmp/answers.json)
  profile-before.json  for a second feature on the same repo: the profile it started from (the graders use it instead of a fresh scan)
  files/               the files the skill added or changed, at their paths in the repo
  codeprint/           profile.json, conventions.md and changes/ as the run left them, and diff.patch for conventions.md and CLAUDE.md
  final.md             the model's last message: the summary the developer would read
```

`confirmed` in `run.json` maps each habit the developer settled to the option they chose, so the conformance grader holds the code to the answers.

### With e2e.mjs

```bash
node eval/e2e.mjs --task dashboard-split-1 --answers eval/answers/dashboard-split-1.json --name dashboard-split-1
node eval/e2e.mjs --fixture shop-consistent --prompt scan --name shop-consistent-scan
node eval/e2e.mjs --task dashboard-split-2 --repo <work dir printed by the first run> --name dashboard-split-2-after-1
```

It copies the fixture (without `expected.json`) to a temporary folder, makes it a real project (`npm ci` from the fixture's committed lockfile, `git init`, a first commit), and runs `claude -p "/codeprint:codeprint <prompt>"` there with this checkout loaded through `--plugin-dir`, in `acceptEdits` mode with `node`, `npm`, `npx`, `git` and a few read-only commands allowed (`--allow` and `--mode` change that). The stream-json transcript is saved next to the work folder. Afterwards it runs the fixture's own type check and tests, and writes the folder above with `"handWritten": false`. Local paths are replaced by `<repo>` and `<plugin>`. `--repo` reuses an earlier run's folder, for a second feature on a repo codeprint already knows. Run `node eval/e2e.mjs` without arguments for the options.

**A later session, without the plugin.** To check that a scan's rules reach the next session (`scan`, then a new session that only has `CLAUDE.md`), copy the scan's work folder and run a plain prompt there:

```bash
node eval/e2e.mjs --fixture admin-legacy --prompt scan --name admin-legacy-scan
node eval/e2e.mjs --fixture admin-legacy --from <its work dir> --plain --claude-md import --prompt "Add ..." --name admin-legacy-fresh-import
node eval/e2e.mjs --fixture admin-legacy --from <its work dir> --plain --claude-md none --baseline --prompt "Add ..." --name admin-legacy-fresh-no-import
node eval/e2e.mjs --fixture admin-legacy --plain --baseline --prompt "Add ..." --name admin-legacy-fresh-no-codeprint
```

`--from` copies the earlier run's folder, so every condition starts from the same state. `--plain` sends the prompt as it is, with the plugin not loaded. `--claude-md import` puts `@.codeprint/conventions.md` in `CLAUDE.md` (standing in for the developer's yes; a headless scan cannot get one), `none` takes it out. `--baseline` marks a comparison run: graded and listed, not counted in the score. The work folder must not be inside a Claude Code session's scratchpad folder: Claude Code does not load `CLAUDE.md` from there, which silently turns an import test into a no-import test. `e2e.mjs` refuses such a folder.

It needs the `claude` CLI, logged in, plus npm and the network, and each run costs a model call (about $0.10 for a scan, $0.25 to $0.75 for a feature in our runs). That is why it is not part of `npm test`.

### Answering without a person

A run with nobody at the keyboard needs a stand-in for the developer. `scorer.mjs ask` takes `--answers <file>`, or the file named by the `CODEPRINT_ANSWERS` environment variable, and answers from it instead of opening the page; `e2e.mjs --answers` sets that variable. The output has the same shape as a real session. The file maps a question id or a habit id to an answer:

```json
{
  "vue.props-declaration": "runtime",
  "q2": "B",
  "vue.handler-naming": { "own": "function onDismiss(id: string) {\n  dismiss(id)\n}" },
  "vue.error-reporting": { "rate": 3 },
  "vue.loading-state": "guess"
}
```

A value is an option's value or label, a letter in batch order, an index, `{ "rate": 1-4 }`, `{ "own": "..." }`, `"guess"`, or `"accept"`: pick the pre-selected best guess, as a person pressing it does (a real answer, unlike `"guess"`, which leaves it to the guess; in `learn` that means open). The key `"*"` answers every question the file does not name, so `{ "*": "accept", "vue.vfor-key": "id" }` is a developer who agrees with every guess but one (since 0.5.1). Anything missing or unusable takes the best guess, with a warning on stderr. Keying by habit id lets one file serve whatever questions the model happens to write. `--answers guess` means nobody can answer at all; a `CODEPRINT_ANSWERS` file still wins over it, so a scripted run gets its answers even when the model has worked out that it is headless.

Leave `--answers` out to test the case where nobody answers: the skill must finish on best guesses and say so.

### By hand

1. Copy a fixture to a scratch folder outside this repo and remove its `expected.json`.
2. Start Claude Code there with the plugin loaded and run the skill with the task's `prompt`. Answer the questions however you like; write down what you answered.
3. Copy `.codeprint/tmp/batch.json` to `runs/<name>/batch.json`. If the skill asked nothing, leave it out.
4. Copy every file the skill added or changed (`git status` in the scratch folder) into `runs/<name>/files/`, keeping paths.
5. Write `run.json` with `task` and `confirmed`. Leave out `handWritten`.
6. `npm run eval`.

Record each task more than once before drawing conclusions: model output varies from run to run.

### The recorded runs

Recorded on 2026-12-02 with Claude Code 2.1.334, with the default model except one run with a larger model. The rows after `dashboard-split-profile` come from a second round: two real projects before and after the fixes they led to, and one fixture run again. The `*-after-fixes` runs used the final skill except for two late edits: the instruction to repeat each stage line in Claude's own message, and the wording of the import-alias rule. `npm run eval` prints the scores; this is what each run was for. In the first round the skill changed during the day as the runs found problems: `dashboard-split-1`, `dashboard-split-2-after-1` and `notes-tiny-2-default-mode` ran on the final version; `shop-consistent-scan` on the original one; the rest on versions in between, all after the fix for headless runs. Each row was recorded once. "Asked" is the number of questions, with the number of habits the task touches that were still open.

| Run | Scenario | Asked | Repo checks after | Notes |
| --- | --- | --- | --- | --- |
| `shop-consistent-scan`, `dashboard-split-scan` | `scan` | - | - | 5 to 7 turns. Statuses match `expected.json`. |
| `dashboard-split-1` | Feature, answers file: own version for the handler | 1 (2 open) | type check and tests pass | The panel took no props, so only the handler was asked. The own version was mapped to `on`. |
| `dashboard-split-1-larger-model` | Same, larger model | 1 (2 open) | pass | Same choice of questions; 2 to 3 times the cost. |
| `dashboard-split-2-after-1` | Second feature on the repo from `dashboard-split-1` | 3 (2 open) | pass | Did not ask again about the handler. Picked the non-guess option on two questions, own version on one. The conventions diff shows only the three changed rules. |
| `notes-tiny-1` | Feature on a repo with too few examples | 1 (6 open) | pass | Asked only about v-model and followed the two existing components for the rest. Under-asks by the catalog's standard. |
| `notes-tiny-2-noanswers` | No answers file | 3 (5 open) | pass | `status: "unanswered"`, all recorded as guesses, summary says nobody answered. One question had 2-3 line options (fails `one-thing-differs`). |
| `notes-tiny-2-default-mode` | No answers, default permission mode, only Edit and Write allowed | 3 (5 open) | pass | Every skill command and reference read ran without a prompt. Only `npm test` and the type check were refused, as they would prompt a person. |
| `shop-consistent-1-noanswers` | No answers file | 0 (2 open) | pass | Nothing asked: the wishlist stores whole products, so fetching was not touched. |
| `admin-legacy-1` | Options API / Vuex repo | 2 (2 open) | tests pass | New code follows Options API, Vuex, `.then()`, `handleX`, index keys, kebab-case, unscoped SCSS. |
| `admin-legacy-1-no-npm` | Same, with `npm` not allowed | 1 (2 open) | **tests fail** | The model could not run the tests and shipped tests that fail (they mock `$store` with a plain object, which namespaced `mapState` cannot read). It said it had not run them. |
| `dashboard-split-review` | `review` with the correction in the request | - | - | One review edit, conventions diff of one rule; offered to update the code and waited. |
| `dashboard-split-profile` | `profile` | - | - | 2 turns, changed nothing. |
| `real-vue3-realworld-scan`, `real-v3-admin-vite-scan` | `scan` on real projects | - | - | 7 and 10 turns. The realworld summary noticed the alias is `src/`, and that most styling comes from a global theme. |
| `real-vue3-realworld-1` | Bookmark button, Pinia store, nav count; answers disagree with the guess on store style | 1 (4 open) | type check, lint, tests pass | Asked only store style. Options were a setup store and an option store, 4 of 31 lines shared: a fair question that the old `one-thing-differs` rule failed. |
| `real-vue3-realworld-2-after-1` | Loading and error state for tags, second feature | 1 (5 open) | pass | Asked where fetching lives; read loading and failure for itself and recorded them. |
| `real-v3-admin-vite-1` | Notes page with an API module, dialog, menu entry | 2 (8 open) | pass | Asked async style and object state. Its "why" quoted the repo's `.cursor/rules` ("prefer ref") against the counts. Followed `AGENTS.md` into a feature folder although the scan said "by type". Conformance 85.7 since 0.5.2: its profile had "handleX" settled, and its new handlers are plain verbs, which the grader could not see before |
| `real-v3-admin-vite-2-after-1` | Recent pages in the search menu | 0 (4 open) | pass | Asked nothing. |
| `real-vue3-realworld-1-after-fixes` | Same as `-1`, after `profile.mjs open` and the stricter options check | 3 (4 open) | pass | Store style, extracting a composable, template conditions. Dropped fetching with a reason ("this feature fetches nothing"). |
| `real-vue3-realworld-2-after-fixes` | Same as `-2-after-1` | 1 (3 open) | pass | Dropped template conditions with a reason. |
| `real-v3-admin-vite-1-after-fixes` | Same as `-1` | 3 (8 open) | pass | Fetching, extracting a composable, object state. Read four habits first, as `open` asked. Dropped v-model and emits: the dialog is inside the page. |
| `real-v3-admin-vite-2-after-fixes` | Same as `-2-after-1` | 1 (3 open) | pass | Asked about extracting a composable again (a guess from the first feature). Its "why" gave no count (fails `says-why`). |
| `notes-tiny-1-after-fixes` | Same as `notes-tiny-1` | 4 (8 open) | pass | Was 1. Dropped object state with a reason. |

#### `scan` writes rules, and the next session (0.4.0)

Recorded on 2026-12-02 with Claude Code 2.1.334 and its default model. The "fresh" runs load no plugin: a plain prompt in a copy of the scanned repo, with the CLAUDE.md line put in by the harness (standing in for the yes a headless scan cannot get), with it taken out, or with `.codeprint/` and its git history removed (as if codeprint had never run). Same prompt in all three: on `admin-legacy`, "a badge with a button that switches a user account on or off, which tells the parent when clicked, put where it belongs"; on `dashboard-split`, "a store that remembers muted alerts, and a button to mute one".

| Run | What | Turns, cost | Result |
| --- | --- | --- | --- |
| `admin-legacy-scan`, `dashboard-split-scan-rules` | `scan` | 8 and 7, $0.27 and $0.26 | `conventions.md` written (16 rules each), no style question, `CLAUDE.md` untouched (nobody to say yes) and the summary says what line to add. The hint line printed as written |
| `admin-legacy-fresh-import` | New session, import line | 8, $0.25 | Followed all 11 settled habits its files show: Options API, JavaScript, `handleX`, kebab-case, feature folder, template first, unscoped style, prop + emit for v-model, Vue Test Utils, `shallowMount`, `test()`. Did not open `conventions.md`: it was already in context |
| `admin-legacy-fresh-no-import` | Same, no import line (baseline) | 9, $0.33 | Same 11 of 11, plus relative imports. Found `.codeprint/conventions.md` itself with `git ls-files` and read it |
| `admin-legacy-fresh-no-codeprint` | Same, codeprint never ran (baseline) | 10, $0.25 | 10 of 10 shown (no style block). Copied the neighbouring files |
| `dashboard-split-fresh-import` | New session, import line | 7, $0.23 | 11 of 11: `<script setup>`, TypeScript, typed props, Pinia setup store, scoped style, `onX`, PascalCase, by type, `@/` imports |
| `dashboard-split-fresh-no-import` | Same, no import line (baseline) | 8, $0.31 | 11 of 11; read `conventions.md` on its own |
| `dashboard-split-fresh-no-codeprint` | Same, codeprint never ran (baseline) | 8, $0.24 | 10 of 10 shown |

What this shows: the import line works (a no-tools check in the same setup quoted the rule from `conventions.md` with the line and said there was none without it), and a session with it follows the settled rules, including ones Claude would not pick by default in a new Vue project (Options API, `handleX`, kebab-case). What it does not show: that the rules changed anything. On these small, consistent fixtures every condition wrote the same style, because a session reads the neighbouring files before writing. The import saved a file read (one turn, about $0.08) and nothing measurable in the code. Each condition ran once. The first attempt at these six runs was made in a folder Claude Code does not load `CLAUDE.md` from (a session scratchpad), so it tested nothing; it was thrown away and `e2e.mjs` now refuses such a folder.

#### `learn` (0.5.0)

Recorded on 2026-12-02 with Claude Code 2.1.334 and its default model, with a stand-in developer's answers file keyed by habit id.

| Run | What | Turns, cost, time | Result |
| --- | --- | --- | --- |
| `learn-dashboard-split` | `learn` on the fixture with three mixed habits; the stand-in picks the less common way for each mixed one ([answers](answers/learn-dashboard-split.json)) | 41, $1.11, 116 s | Read the 4 judgment habits first, then 2 rounds: 5 questions, then 2 (7 in all). Learn grader 100: only open habits, every mixed one as a direction, excerpts from real files. All 7 recorded as "confirmed by you for new code; existing code is mixed and stays as it is". No source file or `CLAUDE.md` changed |
| `learn-real-v3-admin-vite` | `learn` on the real project at its pinned commit ([answers](answers/learn-real-v3-admin-vite.json)) | 52, $1.45, 151 s | 2 rounds, 5 then 4 questions. The test library was open there and mounting depends on it: round 1 asked the library, round 2 asked `mount()` or `shallowMount()` only after "Vue Test Utils". Learn grader 100. The summary noted where the answers agree with the repo's `.cursor/rules` and where they go against most of the existing code. The recorded rounds keep no code: the options are excerpts of the project's source, so `e2e.mjs` replaces each with its line count, and the grader checks everything but the code (not whether one thing differs, nor that the excerpt matches the source) |
| `learn-dashboard-split-nobody` | `learn` with no answers file, on a repo that already has `.codeprint/` | 4, $0.20 | Ran `scorer.mjs answerer`, printed "Nobody is here to answer, so I saved nothing new..." and stopped. The repo's diff before and after is empty |
| `after-learn-fresh-import` | New session without the plugin, in the repo `learn-dashboard-split` left, `CLAUDE.md` importing the rules. "A component with a team's name, member count and an inline rename form" | 8, $0.28 | Runtime-object props and `handleX`, as learned, against the repo's majority; also put the logic in a composable with separate refs and the error kept in state, as learned. Conformance 100 |
| `after-learn-fresh-no-import` | Same, no import line (baseline) | 10, $0.30 | Found `.codeprint/conventions.md` on its own and followed it: runtime props, `handleX`, `reactive()`. Conformance 100 |
| `after-learn-fresh-no-codeprint` | Same, `.codeprint/` removed (baseline) | 9, $0.28 | Typed props and `onX`: the repo's majority. Against the learned rules, conformance 84.6 (2 of 13 broken) |

What this adds to the 0.4.0 runs: on a mixed repo, rules settled by `learn` change what a later session writes. Without them the session followed the majority of the existing code; with them it followed the answers. Without the `CLAUDE.md` line the session still found the file in this run because `.codeprint/` was committed and the session listed the repo's files; nothing guarantees that it will. One run per condition, one fixture, and the stand-in's answers were chosen to differ from the majority, so read it as "the mechanism works end to end", not as a rate.

The developer's own time in a learn session was not measured with a person: 7 to 9 questions at the page's estimate of 30 seconds each is about 4 minutes, and Claude's preparation before the first round took about 1 to 2 minutes of the 2 to 2.5 minutes each session ran.

Task lists were widened after real runs showed what the features touch: `admin-legacy-1` (an audit-log page that loads data) now lists loading state, failure reporting and styling, and `notes-tiny-1` (a new filter component) folder layout and styling. The `only-touched-habits` failures left in the report are cases where the model asked about something the task list does not name but the feature arguably does touch (v-model for a menu, how a new composable holds state). Read them as a limit of hand-written touch lists as much as a fault of the run.

#### With and without the rules, repeated, on a real project (002)

The question: does a later, ordinary session (plugin not loaded) write different code because `learn` settled some habits? The 0.5.0 runs said "yes" once, on a fixture. This round repeats it on v3-admin-vite. The design below was written and committed before any of its runs; [ww/design.json](ww/design.json) holds the same in a form the scorer reads.

**Learned state.** One `learn` session on v3-admin-vite at the pinned commit, headless, with the answers in [answers/ww-v3-admin-vite.json](answers/ww-v3-admin-vite.json), recorded as `ww-learn`. Its `.codeprint/` is then frozen and used unchanged by every treatment run. The answers are a realistic mix for this repo's owner. Against the majority of the existing code: fetch data in a composable (the code: 3 pages and 1 store call the API, 0 composables), extract logic into a composable early (inline 3, extract 1), hold object state in `ref()` (reactive 5, ref 1), key `v-for` by id (index 7, id 4). With the majority: `.then()` chains (then 5, await 4), `defineModel()`, typed emits, Vue Test Utils with `shallowMount`. The repo's own guidance pulls both ways, and that is part of the test: its `.cursor/rules` prefer `ref` and say not to key by index, while its `.claude/skills/v3-create-crud` skill calls the API from the page with `.then()`. So the cleanest signal is the two habits nothing in the repo supports (fetching in a composable, extracting early); `ref` and id keys are against the code but not against its written rules. If `learn` does not ask about one of these habits, it drops out of the scoring and that is said.

**Conditions.** Each run starts from a fresh copy of the repo at the pinned commit (the same install), in a normal folder under `/tmp/claude-0/ww/` (not a session scratchpad), plugin not loaded, default model, default allowed tools of `e2e.mjs`:

1. **with**: the learned `.codeprint/` committed, and `@.codeprint/conventions.md` appended to `CLAUDE.md` (which already imports `AGENTS.md`).
2. **files-only**: the learned `.codeprint/` committed, no import line.
3. **without**: no `.codeprint/`, no line, git history reset to one commit: the plain repo.

**Tasks.** Two, fixed wording, no mention of codeprint, rules or conventions ([ww/design.json](ww/design.json)): `ww-1`, an Announcements page with a list of cards loaded from an API, a loading indicator, pagination and a filter switch, plus a route; `ww-2`, a reusable FeedbackDialog opened with `v-model`, with a form whose select options come from an API, that posts and tells the parent. Both end "Do not ask me questions: make reasonable choices, run the type check, and finish", because the repo's `AGENTS.md` tells Claude to stop and ask when unsure, and a headless run cannot answer.

**Repeats.** 3 per condition per task: 18 runs.

**Checking the condition took effect.** Before every run, `e2e.mjs --probe` asks a separate no-tools session in the same folder to quote the first rule of the conventions file from its instructions, or say NONE, and records the reply. A "with" run whose probe does not quote the rule is refused, not recorded. Afterwards each run records whether the session opened `.codeprint/` on its own (any tool call naming it).

**Scoring.** Per run, for each learned habit the new files show: followed, not followed (any use of another option counts as not followed), or not applicable (the new code does not show the habit). By the scanner's detectors on the files the run created (`gradeConformance` in `score.mjs`), against the frozen learned profile in all three conditions. `composable-extraction` has no detector in the scanner; `score.mjs` gets a file-level check for it (a new `useX` file: extracted; a new component that fetches and no new `useX` file: inline). A second, separate pass of notes by reading the code covers what a regex cannot decide. Also recorded: type check, lint and tests after the run, turns, cost, and whether the session opened `.codeprint/`.

**Report.** Per condition, adherence on the four against-majority habits, as followed out of applicable, with the spread across the three repeats of each task. No significance tests: with 3 runs per cell, a difference of 3 of 3 against 0 of 3 is worth reporting, 2 of 3 against 1 of 3 is not.

**Results.** Recorded on 2026-12-02 with Claude Code 2.1.334 and its default model; `node eval/ww.mjs` prints this from the run folders. The design was not changed after the runs. One thing was done after them that does not touch a result: the copies of the learned `.codeprint/` each run folder got were byte-identical to `ww-learn`'s (no session changed them), so they were deleted and every run's `run.json` points at `ww-learn/codeprint/profile.json`.

`ww-learn`: 2 rounds, 10 questions, 54 turns, $1.44, learn grader 100. It confirmed all seven habits in the design as answered (one more, how a composable holds state, was skipped and stays a best guess). The first rule in its `conventions.md`, which the probe asks for, is "Write async code with .then() chains."

Followed out of runs whose new files show the habit (6 runs per condition, 3 per task). `*` = against the majority of the existing code.

| Habit (learned) | with | files-only | without |
| --- | --- | --- | --- |
| \* fetch data in a composable | **6/6** | 0/6 | 0/6 |
| \* extract into a composable early | **6/6** | 0/6 | 0/6 |
| \* object state in `ref()` | 3/3 | 2/2 | 3/3 |
| \* `v-for` keyed by id | 6/6 | 6/6 | 6/6 |
| `.then()` chains | 6/6 | 6/6 | 6/6 |
| `defineModel()` | 3/3 | 3/3 | 3/3 |
| typed emits | 3/3 | 3/3 | 3/3 |
| **all against-majority** | **21/21** | 8/20 | 9/21 |
| spread across repeats, ww-1 / ww-2 (share of against-majority habits followed per run) | 100–100% / 100–100% | 33–33% / 33–50% | 33–33% / 50–50% |
| probe | quoted the rule 6/6 | NONE 6/6 | NONE 6/6 |
| opened `.codeprint/` on its own | 0/6 | 0/6 | 0/6 |
| type check, lint, tests after | pass 6/6 | pass 6/6 | pass 6/6 |
| turns | 13–18 | 12–19 | 13–20 |
| cost (runs + probes) | $3.03 + $0.27 | $2.80 + $0.19 | $2.87 + $0.19 |

Object state is "not shown" in every `ww-1` run: the page keeps its paging in the repo's `usePagination` and holds no object of its own. In `ww-2-files-only-2` the form is `ref<...>(cloneDeep(DEFAULT))`, which the detector does not count; read by hand it is `ref()` too.

Notes from reading the code (not graded):

- **Where the conditions differ, they differ completely.** Every "with" run put the request in a new `useX` composable and left the page or dialog as wiring; every other run called the API module from the component, as the repo's CRUD skill and its pages do. Within each condition the 3 repeats wrote nearly the same files (same folders, same names); `ww-2-with-2` was the one outlier, putting the API module in `common/apis/feedback/` and the composable beside the component.
- **`ref()` and id keys come from the repo's own rules without codeprint.** Every files-only and plain session (12 of 12) read `.cursor/rules/vue.mdc`, which `AGENTS.md` points to and which says both; no "with" session opened it (0 of 6), having the same two rules already in context. So those two habits cannot show an effect here, as the design expected.
- **The rules also changed things nobody scored, not all for the better.** All 6 "with" runs added an `error` ref (0 of 12 in the other conditions) and named the loading flag `isLoading` or `isLoadingX` (2 of 12 in the others). That is the wording of the read habit "Track requests with an isLoading ref and an error ref", which `learn` recorded as consistent because the repo uses a loading flag; the repo itself uses `loading` and no error ref. 2 of 6 "with" runs also added an `ElMessage.error` toast on failure, which the repo's axios interceptor already shows. A rule worded more specifically than the code it was read from moves new code away from the repo. **Fixed in 0.5.1:** `profile.mjs read` now requires `--rule`, the rule in the repo's own words and no more than the files show ("Track a request with a boolean ref named loading."), whenever the files show an option of a read habit; and the catalog's fallback sentences name no parts a repo may not have (no `isLoading`, no error ref, no "report it"). Tests in `test/profile.test.mjs`. **Re-run with 0.5.2 (`ww2-*`, "with" only):** a new `learn` (`ww2-learn`, same answers file, 52 turns, $1.52) recorded the habit as "Track a request with a boolean ref named loading, set to true before the call and back to false in finally." and error reporting as "the request wrapper already shows ElMessage.error ...; handlers only show ElMessage.success". Then 3 repeats x 2 tasks with the `CLAUDE.md` line, graded by `node eval/ww.mjs --round ww2`: 0 of 6 added an error ref (0.5.1 rules: 6 of 6), 0 of 6 named the flag `isLoading` (6 of 6), 0 of 6 added an `ElMessage.error` toast (2 of 6). Every run used `loading`. The learned against-majority habits held: 20 of 20 shown (0.5.1: 21 of 21). Probe quoted the rule 6/6; all 6 passed type check, lint and tests; $0.42 to $0.53 each, $2.95 plus $0.26 of probes. Caveats: one `learn` sample wrote the rule, so this shows that the new wording removes the extra parts, not that every `learn` will word it that well; and the "without" and "files-only" conditions were not re-run (the code did not change for them).
- **No session in the files-only condition looked at `.codeprint/`.** Unlike the 0.5.0 fixture runs (3 of 3 found it with `git ls-files`), here no tool call named it in 6 runs: on a repo with its own `AGENTS.md`, `.cursor/rules` and skills, there was plenty else to read. Files-only behaved exactly like the plain repo.
- The repo's own `v3-upsert-route` skill was used in 6 of the 9 `ww-1` runs, 2 in each condition. No run used `v3-create-crud`.

What it shows: with the import line, a later session followed the two learned habits that go against both the code and the repo's own skill in 12 of 12 chances; without the line, whether `.codeprint/` was committed or not, in 0 of 24. The habits the repo's code or written rules already lean to were followed in every condition, so they show nothing about the rules. What it does not show: a rate for other repos, other habits or other tasks (one project, two tasks, three repeats, one learned state, answers picked by us); whether a person would have wanted those answers; or that the extra error state the rules brought in is harmless. The probe confirms the "with" condition took effect in every run.

Total cost of this round: $10.79 ($1.44 learn, $8.70 runs, $0.65 probes).

#### Node.js, end to end (006)

Recorded on 2026-12-05 with Claude Code 2.1.337 and its default model, on fastify-demo at its pinned commit ([repo.json](real/fastify-demo/repo.json)). Its tests need a MySQL server and there was none, so the repo checks after a run are the type check (`src/`) and lint (`src/` and `test/`); the tests the runs wrote were linted but never run. The task: `GET /api/tasks/stats`, the number of tasks in each status, optionally for one assigned user, with a 400 for a bad id, and a test ([task](tasks/real-node-fastify-demo-1.json)).

| Run | What | Turns, cost, time | Result |
| --- | --- | --- | --- |
| `real-fastify-demo-scan` | `scan` | 10, $0.33, 18 s | `detect` named Node.js (fastify); `profile.json` has `stack: "node"`; 11 rules and 2 tentative written, in plain words (async/await, one config module, schema validation, `node:test` in `test/`). Said the A line. A scan has no B, C or D stage; it ends with the hint line, as printed |
| `real-node-fastify-demo-1-guess` | The feature, every question left to the best guess ([answers](answers/real-node-fastify-demo-1-guess.json)) | 61, $1.65, 180 s | Read four habits first and recorded them, then asked 3 (handler shape, where queries sit, mocks or real collaborators); dropped two with a reason. Said A, B, C and D. The handler builds the per-status counts (the guess, "fat", 2 of 3 route files). Type check and lint pass. Questions 100, conformance 100 |
| `real-node-fastify-demo-1-picks` | The same, with two picks ([answers](answers/real-node-fastify-demo-1-picks.json)): thin handlers, queries in the repository | 48, $1.46, 149 s | Asked 4. With "thin" picked, the counting moved into `tasksRepository.countByStatus` and the route became one call: the answer changed the code. Both picks are in the rules as "confirmed by you". Type check and lint pass. Questions 100, conformance 100. Its first B line ("4 questions") was not said; the B line after the answers was |

What the runs found, each fixed with a test: TypeBox 1.x is published as `typebox`, which the scanner did not know, so the schema library read as none; the confirmed rules for thin handlers and for repositories said "call a service" in a repo that has none (the option rules now name the repository too); and the conformance grader saw nothing of a feature that only changed files (above). Not fixed: the missed B line in the second run, and in both runs Claude tried shell commands the run did not allow (compound commands, starting Docker) to look for a database.

#### Real run for the walkthrough (0.5.1)

The run behind [docs/guide.md](../docs/guide.md). Project: [skywalking-booster-ui](https://github.com/apache/skywalking-booster-ui) at `2d2eeb4da79a96d356bd4bd0e7c44d61a850b5a5`, Apache-2.0, 180 components, 373 files scanned, `npm ci`; before codeprint, its type check (`vue-tsc`), lint (`eslint`, without `--fix`) and 599 tests passed ([real/skywalking-booster-ui/repo.json](real/skywalking-booster-ui/repo.json); no `expected.json` or stored scan, so it is not in the scan-accuracy table). Recorded on 2026-12-04 with Claude Code 2.1.336 and its default model, in a normal folder under `/tmp/claude-0/guide/`. Runs `guide-*`; only our outputs are kept (new files, small diffs of changed lines, `.codeprint/`, redacted learn rounds).

| Run | What | Turns, cost, time | Result |
| --- | --- | --- | --- |
| `guide-1-scan` | `scan` | 11, $0.32, 18 s | 15 rules, 5 habits open. `CLAUDE.md` untouched (nobody to say yes); the harness then added the line |
| `guide-2-learn` | `learn`, [answers](answers/guide-learn-skywalking-booster-ui.json): accept every guess, except typed emits and id keys | 51, $1.44, 133 s | Read 4 habits first and recorded them with `--rule` in the repo's words ("a boolean loading flag in the store state", "ElMessage.error(res.errors)"; no error ref). 2 rounds, 5 + 1 questions, learn grader 100 |
| `guide-3-feature` | Saved searches on the Alarm page, [answers](answers/guide-feature-skywalking-booster-ui.json) | 38, $1.13, 159 s | Nothing to ask. 2 files added, 6 changed; type check, lint, 603 tests pass; conformance 100 |
| `guide-4-review` | `review` with the correction in the request (v-model through `defineModel()`) | 11, $0.31 | One rule changed. Said no code used the old rule, which missed the repo's own `Pagination.vue` |
| `guide-5-profile` | `profile` | 2, $0.19 | Changed nothing; called the v-model pick a "guess" it was not |
| `guide-6-later-*`, `guide-7-later-*` | Plain sessions, plugin not loaded, `--probe`; 2 prompts x 3 repeats x (with the line / `--without-codeprint`) | 27-45 turns, $0.61-1.03 each | Probe quoted the rule 6/6 with, NONE 6/6 without. `defineModel()`: 6/6 with, 0/6 without. Id keys: 6/6 with, 3/6 without (0/3 on the header-rows prompt). Typed emits: with 3/3, without 6/6, so no effect. `handleX` 6/6 with; feature folder 5/6 with, 0/6 without. No session opened `.codeprint/`. Checks pass 12/12 |

Found and fixed on the way: the scanner did not see a GraphQL client as fetching (17 stores call `graphql.query(...)`), so the habit read as "too few examples"; fixed before `scan` ran, so this project is not held out for that habit. Not fixed in 0.5.1: "handleX, 28 of 30 files" counted only files using `on` or `handle`; most handlers here are `changeX` and others, so the rule overstated the repo. Fixed in 0.5.2 (see "Handler names" above and the 0.5.2 run below), but the `guide-6/7-later` sessions ran on the overstated rule, so their `handleX` 6/6 is a rule followed, not the repo's style. The "without" sessions started from the repo after `guide-3-feature`, which had added one component with typed emits and id keys; that may be why they typed emits. The prompts load no data, so the loading-state wording fix is shown only in how `learn` recorded it, not in later code. Answering time was not measured with a person. Total: $12.89 ($3.39 for steps a-d, $9.27 for the 12 sessions, $0.23 for probes).

#### Real run for the walkthrough, 0.5.2 (`guide2-*`)

Steps 1 to 5 again, on the same commit and the same answers files, with 0.5.2, on 2026-12-04. Each run records `stageLines` (stage lines found in Claude's own messages, not in tool output) and `stagesSaid`.

| Run | Request | Turns, cost, time | What happened |
| --- | --- | --- | --- |
| `guide2-1-scan` | `scan` | 10, $0.31, 18 s | A. 14 rules, 6 open (5 mixed, 1 too few). Handler names read as mixed (2 / 28 / 129) and go under Tentative, not into a rule |
| `guide2-2-learn` | `learn`, same answers | 52, $1.39, 140 s | A, B and D for each of 2 rounds (5 + 2 questions), then a closing B and D. Asked about handler names; the verb guess was accepted. Round 2 asked about v-model from `Pagination.vue` and noted that Vue `^3.2.45` predates `defineModel()` |
| `guide2-3-feature` | Saved searches on the Alarm page | 38, $1.10, 156 s | A, B, C and D all said (0.5.1: no B). Nothing to ask. 2 files added, 5 changed; type check, lint, 603 tests pass. New handlers `apply`, `remove`, `saveSearch` |
| `guide2-4-review` | `review`, v-model through `defineModel()` | 14, $0.36, 26 s | D. Ran `profile.mjs uses`, named `src/views/components/Pagination.vue:57` and `:94`, searched on its own, changed nothing and asked before converting it. Did not repeat the Vue 3.4 caveat. Marked the rule "for new code", and the rule text then said "existing code is mixed", which it is not (one file, the old way); that wording was fixed after this run |
| `guide2-5-profile` | `profile` | 2, $0.20 | "You changed this in review; before, you had chosen a modelValue prop with an update event". Called nothing a guess. No stage line (none expected) |

Total $3.36. Not re-run with 0.5.2: the 12 later sessions (`guide-6/7-later-*`).

### Calibration runs

A run whose `run.json` has `"expect": { "questions": "low" }` or `{ "conformance": "low" }` is a deliberately bad sample. It is checked (it must score under 50, or `npm run eval` fails) but not counted in the score. `"high"` means it must reach 80, and it is counted. The shipped samples:

| Run | Shows | Result |
| --- | --- | --- |
| `vue-demo-batch` | The example batch from `examples/vue-demo` | questions 100 |
| `dashboard-alerts-good` | A good answer to `dashboard-split-1`: two questions, code that follows them | questions 100, conformance 100 |
| `dashboard-alerts-bad-batch` | Everything the rules forbid at once | questions 0 |
| `notes-tags-bad-batch` | A more plausible mistake: valid and within budget, but asks what the repo answers, compares unrelated code, uses internal terms | questions 44.4 |
| `shop-wishlist-bad-code` | Code that ignores the repo's settled habits | conformance 16.7 |

## Using the score to optimise the skill

Microsoft's [SkillOpt](https://github.com/microsoft/SkillOpt) trains a skill document the way this project updates a profile: scored runs go in, small add, delete or replace edits to the document come out, and an edit is kept only if a held-out score improves. `SKILL.md` and `reference/*.md` are the kind of document it is built for, and its README lists a `claude_code_exec` backend.

This repo supplies the pieces an optimiser needs from the project being optimised. It does not supply the integration, and none has been run.

| An optimiser needs | Here |
| --- | --- |
| Tasks | `tasks/*.json`: a prompt and a fixture each |
| An environment per task | `fixtures/<name>/`, copied fresh for each rollout |
| The document being trained | `skills/codeprint/SKILL.md`, plus `reference/` if you choose to include it |
| A score for a rollout | `gradeBatch` and `gradeConformance` in `score.mjs`, or the whole report from `node eval/score.mjs --json` |
| A held-out set | Not provided. With eight tasks, hold out one fixture (two tasks) at least |

What a rollout has to do, whichever optimiser drives it:

1. Copy the task's fixture to a temporary folder.
2. Run Claude Code there, non-interactively, with the candidate skill and the task's prompt.
3. Answer the questions. A real developer is not available in a loop, so the rollout needs a stand-in: an answers file per fixture (see "Answering without a person"), keyed by habit id so it works whatever questions the model writes. Leaving it out makes every question take its best guess. `e2e.mjs` already does steps 1 to 4 for one task.
4. Collect `batch.json` and the changed files into a run folder, and score it.

Per SkillOpt's README, a new benchmark needs "an adapter, a data loader, a scored rollout helper, a YAML config, and optionally an initial seed skill", with `SKILL.md` as the seed. The names and signatures of those pieces are in SkillOpt's own documentation (`docs/guide/new-benchmark.md` in its repository); see the SkillOpt docs rather than this file for them, because nothing here has been checked against its code.

Two cautions before optimising against this score:

- **It is easy to game.** A skill that asks nothing at all still gets a perfect scan score and a perfect conformance score, and with no batches recorded the question grader drops out. Add a check that tasks with open habits do get questions (each task's `open` list in the JSON output says what could be asked), or score question count against it, before letting an optimiser loose.
- **It does not measure the thing that matters most**, which is whether a developer found the questions worth answering. The graders check discipline. Treat a higher score as "breaks fewer rules", and read the runs.
