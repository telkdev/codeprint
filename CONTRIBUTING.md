# Contributing

Thanks for looking. codeprint is small on purpose: one skill, three scripts, one page, no dependencies. Changes that keep it that way are the easiest to merge.

Everything a developer sees is organised as four stages, A · Read, B · Ask, C · Build, D · Remember. Use the same letters and names in the README, the skill's output, the question page and the demo; `reference/workflow.md` has the exact line for each.

## Getting set up

You need Node.js 18 or later. There is nothing to install.

```bash
npm test        # node:test: validation, profile rules, scanner, the question server end to end
npm run eval    # deterministic graders: scan accuracy on fixtures, question discipline, conformance
npm run demo    # rebuild demo/artifact.html and demo/index.html
npm run try     # open the question page with the example questions
```

To try the plugin in Claude Code from your working copy:

```bash
claude plugin validate .
claude --plugin-dir .
```

Two scripts need Playwright with Chromium. It is not a dependency of this repo; install it wherever you like and make sure Node can resolve it.

```bash
node scripts/ui-check.mjs      # drives the real page and the demo: every answer type, both themes, 400px and 1280px
node scripts/screenshots.mjs   # regenerates docs/scorer-*.png and docs/summary.png
node scripts/anatomy.mjs       # regenerates docs/anatomy-*.png, and answers a recorded real-project question set through the page
node scripts/journey.mjs       # regenerates docs/journey-*.svg (no Playwright needed)
```

Run `ui-check` after any change under `skills/codeprint/ui/`, and `npm run demo` after any change to the UI, `batch.mjs` or `profile-core.mjs` (a test fails if `demo/` is stale).

## Where things are

| Path | What |
| --- | --- |
| `skills/codeprint/SKILL.md` | What Claude is told to do. Kept short; details are in `reference/` |
| `skills/codeprint/reference/` | The workflow, how to design questions, the profile format and rules |
| `skills/codeprint/stacks/` | One habit catalog per stack |
| `skills/codeprint/scripts/batch.mjs` | Batch validation and the result shape. Pure, also runs in the browser demo |
| `skills/codeprint/scripts/profile-core.mjs` | How scans and answers change the profile; rendering conventions.md. Pure |
| `skills/codeprint/scripts/scan-vue.mjs`, `scan-node.mjs`, `scorer.mjs`, `profile.mjs` | The commands |
| `skills/codeprint/scripts/own-package.mjs` | Whether a folder inside a scanned package is a package of its own; both scanners skip such folders, so each package is scanned only in its own folder |
| `skills/codeprint/scripts/stacks.mjs` | The stacks: which scanner, catalog, dependency map and file kinds each one has, and which stack each package of a repo is (`profile.mjs detect`) |
| `skills/codeprint/scripts/touches.mjs` | Stage B made mechanical: which open habits the planned files touch, ranked, filling the budget (`profile.mjs open`). The tables per stack are in `touches-vue.mjs` and `touches-node.mjs` |
| `skills/codeprint/ui/` | The question page: vanilla JS and CSS, no build step |
| `eval/` | Fixture repos, real projects (`eval/real/`, outputs only), tasks, recorded runs, and the graders |
| `examples/vue-demo/` | One feature followed all the way through |

## Ground rules

- **No dependencies**, runtime or development. Node built-ins only.
- **The page makes no outside requests.** No CDN, no web fonts, no analytics.
- **Code from a batch reaches the DOM as text only.** Never `innerHTML`.
- **Plain language in anything a developer reads.** Not "hypothesis", "dimension", "profile", "batch"; say "settled", "mixed" and "no examples", not the internal status names. The eval has a word list; add to it if you catch a new one.
- **The developer's time comes first.** A change that adds a question, a prompt or a blocking step needs a strong reason. Read "It won't slow you down" in the README before proposing one.
- **Docs and code agree.** `reference/profile-format.md` describes exactly what `profile-core.mjs` does. Change them together, and add a test.
- No personal names or emails in the repo. The author is "codeprint contributors".

## Adding or changing a habit

1. Edit the catalog (`stacks/vue.md`): id, the plain question, options with ids, how to find it, when it is worth asking.
2. If files can be counted for it, add a detector to `DETECTORS` in `scan-vue.mjs`. Each option needs a `rule`: the imperative sentence that ends up in conventions.md.
3. Update `test/scan-vue.test.mjs` and each `eval/fixtures/*/expected.json`. Write the expectation from how the fixture was built, not from what the scanner prints.
4. Give it a weight and the kinds of file that touch it in `touches.mjs`.
5. `npm test && npm run eval`. If you changed what the scanner reads, refresh the real projects (`eval/real/refresh.mjs`) and report what moved, in both directions.

## Contributing a stack

A stack is a catalog plus evidence that it works. Open an issue with the "Propose a stack" template first so the habit list can be discussed before you build.

1. **Catalog**: `skills/codeprint/stacks/<stack>.md`, in the same form as `vue.md`. Fifteen or more habits that developers on the stack really differ on. Leave out anything a formatter or linter settles.
2. **Scanner**: `skills/codeprint/scripts/scan-<stack>.mjs` for the habits that can be counted. Same output shape as `scan-vue.mjs` (`stack`, `habits[]` with `counts` and `examples`, `signals`), so `profile.mjs merge-scan` works unchanged. Be plain in the output about what the scanner cannot see.
3. **Fixtures**: at least three small repos under `eval/fixtures/` (consistent, split on two or three habits, too small to show most), each with `expected.json`, and two tasks each under `eval/tasks/`.
4. **Detection and registry**: an entry in `scripts/stacks.mjs` and a rule in `classifyPackage` there, the scanner in `SKILL.md`'s `allowed-tools`, and the description in `reference/workflow.md`.
5. **Docs**: the README table and roadmap.

Node.js is the second stack and the example to follow: `stacks/node.md`, `scripts/scan-node.mjs`, `scripts/touches-node.mjs`, `stacks/node-deps.json`, the `node-*` fixtures, and one entry in `scripts/stacks.mjs`, the registry every command reads the stacks from. Habit ids start with the stack (`node.`), so the ids of two stacks never clash and one profile can hold both.

## Improving the skill

`SKILL.md` and the files under `reference/` are prompts. Whether a change to them is an improvement is an empirical question, and `eval/` exists to answer it. The short version (the long one is in [eval/README.md](eval/README.md)):

1. **Record runs.** `node eval/e2e.mjs --task <id> --answers eval/answers/<id>.json --name <name>` (add `--external <clone>` for a task on a real project) copies the task's repo to a scratch folder, installs it, runs the skill there with `claude -p`, and saves the run into `eval/runs/<name>/` (the `batch.json` the skill wrote, the files it changed, the profile and conventions it left, and a `run.json` with model, date and checks). It needs the `claude` CLI logged in, and it costs a model run, so it is not part of `npm test`.
2. **Score them.** `npm run eval` grades every run: did the questions keep to the rules, and does the code follow the settled habits. It prints one number from 0 to 100.
3. **Change the skill, record again, compare.** Keep a change only if the score on fresh runs goes up, and read the per-check output to see why.

That loop is what an optimiser such as [SkillOpt](https://github.com/microsoft/SkillOpt) automates: it treats the skill document as the thing being trained, and turns scored runs into small edits to it. `eval/score.mjs --json` gives it the score. Nobody has wired the two together yet; `eval/README.md` describes the shape of the integration and what is still missing.

Be straight in pull requests about what you ran. "Scored 3 recorded runs per task before and after" and "not run against a model" are both fine; leaving it unsaid is not.

## Pull requests

- One change per pull request.
- Tests for behaviour changes. Screenshots for UI changes (run `scripts/screenshots.mjs`).
- `npm test` and `npm run eval` must pass; CI runs both on Node 18, 20 and 22.
