# Measuring the skill

`SKILL.md` and its reference files are instructions to a model. This folder gives them a score, so that a change to the instructions can be judged by something other than how it reads.

```bash
npm run eval                  # a table
node eval/score.mjs --json    # the same as one JSON object
```

Everything here is deterministic. No model is called and nothing touches the network. `npm test` runs the same graders as assertions, and CI runs both.

## What has and has not been run

- **Run for real:** grader 1, against `scan-vue.mjs`. Graders 2 and 3, against the hand-written runs in `runs/`.
- **Not run:** the skill itself, end to end, by a model. Every run in `runs/` is marked `"handWritten": true`. They show that the graders separate good output from bad; they say nothing about how well the skill performs. The report prints a note to that effect whenever no recorded run is present.
- **Not run:** SkillOpt, or any other optimiser. The last section describes how it would connect.

## What is here

| Path | What |
| --- | --- |
| `fixtures/` | Four small Vue 3 repos, each built to known conventions, each with an `expected.json` |
| `tasks/` | Two features per fixture: the prompt, and the habits that feature touches |
| `runs/` | Recorded output of the skill for a task: the questions it asked and the code it wrote |
| `score.mjs` | The graders and the report |

### Fixtures

| Fixture | Built to be |
| --- | --- |
| `shop-consistent` | One way of doing everything: `<script setup>`, TypeScript, typed props and emits, Pinia setup stores, Vitest with Vue Test Utils |
| `dashboard-split` | The same, except three habits are done both ways in known proportions: props (5 typed, 4 runtime), handler names (4 `onX`, 3 `handleX`), object state (3 `ref`, 3 `reactive`) |
| `notes-tiny` | Three components and a few helpers: too small to show most habits |
| `admin-legacy` | Options API, JavaScript, Vuex, kebab-case files grouped by feature, `.then()` chains, `handleX` methods, index keys, `shallowMount` |

`expected.json` lists, for each habit the scanner counts, the status the fixture was built to have (`consistent`, `split` or `silent`) and the choice where it is consistent. It is written from the design of the fixture. Do not regenerate it from scanner output: that would make the grader agree with whatever the scanner does.

## The three graders

### 1. Scan accuracy (weight 40)

Runs `scan-vue.mjs` on each fixture, turns the counts into statuses exactly as the skill would (`profile.mjs merge-scan`), and compares with `expected.json`. A reading is correct when the status matches and, for a consistent habit, the choice matches too. The report gives accuracy overall, precision and recall per status, and every miss with its counts.

Current result: **100%, 80 of 80 readings** (4 fixtures, 20 habits each). The first run against these fixtures scored 92.5% (74 of 80). It found that the scanner did not see handler methods in Options API components, counted `axios.create()` as fetching data, and had no reading for Pinia against Vuex. All three were fixed in the scanner.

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
| `one-thing-differs` | For each pick, the options share most of their lines: at most 75% of lines differ, and at least one does |
| `plain-language` | None of the words in `JARGON` appear in anything the developer reads |

Two of these are heuristics and can be wrong. `one-thing-differs` compares lines, so it cannot tell one change that touches many lines from several unrelated changes. `says-why` looks for a digit or a word like "no"; it does not check the number is true.

What this grader cannot see: whether the questions chosen were the most important ones, whether the code in the options is what the feature needs, and whether the best guess was a good guess. Those need a person or a model to judge.

### 3. Conformance (weight 30)

Takes the files the skill wrote and the profile it was working from (the fixture's scan, plus whatever the run says the developer answered). It runs the scanner's detectors on the new files only and checks, habit by habit, that they show the settled option and none of the others. The score is the share of habits followed, counting only habits the new code shows at all.

It can only judge habits the scanner can count. Habits that need reading (how loading is tracked, when logic is extracted) are not checked.

### The score

`score = (40 x scan + 30 x questions + 30 x conformance) / 100`, where the question and conformance parts are averages over the recorded runs. A part with nothing to grade drops out and the others share its weight.

The weights say what the graders are worth trusting for. The scan grader has ground truth and gets the most. The other two are rule checks on a part of the behaviour, split evenly.

## Recording a run

A run is a folder under `runs/`:

```
runs/<name>/
  run.json        which task, and what the developer answered
  batch.json      the batch the skill wrote (.codeprint/tmp/batch.json), if it asked anything
  files/          the files the skill added or changed, at their paths in the repo
```

```json
{
  "task": "dashboard-split-1",
  "confirmed": { "vue.props-declaration": "type-based", "vue.handler-naming": "on" },
  "note": "Claude Code 2.x, model and date, anything unusual"
}
```

To record one from a real session:

1. Copy a fixture to a scratch folder outside this repo and remove its `expected.json`.
2. Start Claude Code there with the plugin loaded and run the skill with the task's `prompt`. Answer the questions however you like; write down what you answered.
3. Copy `.codeprint/tmp/batch.json` to `runs/<name>/batch.json`. If the skill asked nothing, leave it out.
4. Copy every file the skill added or changed (`git status` in the scratch folder) into `runs/<name>/files/`, keeping paths.
5. Write `run.json`. `confirmed` maps each habit you answered to the option you chose, so the conformance grader holds the code to your answers. Leave out `handWritten`.
6. `npm run eval`.

Record each task more than once before drawing conclusions: model output varies from run to run.

### Calibration runs

A run whose `run.json` has `"expect": { "questions": "low" }` or `{ "conformance": "low" }` is a deliberately bad sample. It is checked (it must score under 50, or `npm run eval` fails) but not counted in the score. `"high"` means it must reach 80, and it is counted. The shipped samples:

| Run | Shows | Result |
| --- | --- | --- |
| `vue-demo-batch` | The example batch from `examples/vue-demo` | questions 100 |
| `dashboard-alerts-good` | A good answer to `dashboard-split-1`: two questions, code that follows them | questions 100, conformance 100 |
| `dashboard-alerts-bad-batch` | Everything the rules forbid at once | questions 0 |
| `notes-tags-bad-batch` | A more plausible mistake: valid and within budget, but asks what the repo answers, compares unrelated code, uses internal terms | questions 44.4 |
| `shop-wishlist-bad-code` | Code that ignores the repo's settled habits | conformance 12.5 |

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
3. Answer the questions. A real developer is not available in a loop, so the rollout needs a stand-in: the simplest is to let the question step time out, so every question takes its best guess. A better one answers from a fixed persona per fixture (for `dashboard-split`: always the typed option, always `onX`), which also lets conformance check that answers were followed.
4. Collect `batch.json` and the changed files into a run folder, and score it.

Per SkillOpt's README, a new benchmark needs "an adapter, a data loader, a scored rollout helper, a YAML config, and optionally an initial seed skill", with `SKILL.md` as the seed. The names and signatures of those pieces are in SkillOpt's own documentation (`docs/guide/new-benchmark.md` in its repository); see the SkillOpt docs rather than this file for them, because nothing here has been checked against its code.

Two cautions before optimising against this score:

- **It is easy to game.** A skill that asks nothing at all still gets a perfect scan score and a perfect conformance score, and with no batches recorded the question grader drops out. Add a check that tasks with open habits do get questions (each task's `open` list in the JSON output says what could be asked), or score question count against it, before letting an optimiser loose.
- **It does not measure the thing that matters most**, which is whether a developer found the questions worth answering. The graders check discipline. Treat a higher score as "breaks fewer rules", and read the runs.
