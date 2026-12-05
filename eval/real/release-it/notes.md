# release-it: what the code really does

Repo: https://github.com/release-it/release-it, commit `0d9cb2f4a146194dc6a6d837183897b3dbc9f7ca`, MIT licence. A command-line tool that bumps versions, writes changelogs, tags, pushes and publishes to npm, GitHub and GitLab. 25 implementation files (`bin/release-it.js`, `lib/**/*.js`), 52 files under `test/` (18 test files, plus stubs, helpers and fixtures), 8 hand-written declaration files under `types/` and 13 type-test files under `types-test/`. No HTTP server, no database. Labelled by hand before any scanner for Node.js was run on it; the source is not copied here.

**Held out.** Chosen before any scan was scored, because it is the most unlike the other three (a CLI, not a server). Whoever changes the scanner should not look at this project's results until the change is done.

| Habit | Real convention | Evidence |
| --- | --- | --- |
| Modules | ES modules (`"type": "module"`) | every file |
| Exports | Mixed by kind. Classes and the CLI entry are default exports (19 files: `export default Plugin`, `export default class GitHub`); helper modules export by name (`lib/util.js`, `lib/args.js`, `lib/plugin/factory.js`, `lib/plugin/github/util.js`); `lib/cli.js` and `lib/index.js` have both | `lib/plugin/Plugin.js`, `lib/util.js`, `lib/cli.js` |
| Types | Plain JavaScript. One file has JSDoc types (`lib/plugin/github/GitHub.js`, a `@typedef` and one `@type`). Types for users of the package are written by hand in `types/*.d.ts` and checked by `types-test/` | `lib/plugin/github/GitHub.js`, `types/plugin.d.ts` |
| Folders | By feature: one folder per plugin under `lib/plugin/` (`git/`, `github/`, `gitlab/`, `npm/`, `version/`), each with its class and its `prompts.js`. Shared pieces (`config.js`, `shell.js`, `log.js`, `prompt.js`, `spinner.js`) flat in `lib/` | tree of `lib/` |
| Handlers, data access, validation, responses, error handling at the edge | No routes, no database, no request input: silent | |
| Dependencies | Injected: `runTasks(opts, di)` builds a container (`config`, `log`, `shell`, `spinner`, `prompt`); every plugin and helper class takes it in its constructor (`constructor({ namespace, options, container })`), and tests pass their own | `lib/index.js`, `lib/plugin/Plugin.js`, `lib/shell.js`, `test/util/index.js` |
| Failure | Thrown: `throw new Error(...)` and rejected promises from `shell.exec`, caught at the top of `runTasks`, which logs and rethrows; `bin/release-it.js` exits with the error's code | `lib/plugin/GitBase.js`, `lib/config.js`, `lib/index.js` |
| Error classes | Plain `Error` in 4 files (`lib/config.js`, `lib/plugin/GitBase.js`, `lib/plugin/git/Git.js`, `lib/plugin/gitlab/GitLab.js`); one built-in `TypeError` in `lib/util.js`. No error classes of its own | |
| Config | Split. Options come from the `Config` instance (`this.config`, `container.config`) in 11 files; `process.env` is read in 4 (`GitRelease.js` reads the token from the variable the options name, `process.env[tokenRef]`; `GitHub.js` reads `GITHUB_ACTIONS` and `GITHUB_ACTOR`; `GitLab.js` reads the certificate file from the variable its options name; `util.js` reads `NODE_DEBUG` and copies the environment for child processes) | `lib/plugin/github/GitHub.js`, `lib/config.js` |
| Logging | Its own logger (`lib/log.js`) with message strings: `this.log.info(\`Deleting local tag ${tagName}\`)`, `this.log.warn(...)`, `this.log.error(...)`, in 9 files. The objects some calls take (`this.log.exec(command, { isDryRun })`, `this.log.preview({ title, text })`) are display options, not log fields. `console.log` in `bin/`, `lib/cli.js` (help and version) and `lib/index.js` (the changelog) is the tool's output | `lib/log.js`, `lib/plugin/git/Git.js`, `lib/shell.js` |
| Async | Split: `await` in 14 files, `.then(` chains in 7 (`return this.exec(...).then(...)` throughout `Git.js`, `GitBase.js`, `npm.js`, `GitLab.js`, `GitHub.js`, plus `util.js` and `bin/release-it.js`) | `lib/plugin/git/Git.js`, `lib/plugin/npm/npm.js` |
| Tests | `node:test` with `node:assert/strict` in all 18 test files (`node --test`) | `test/git.js`, `test/tasks.js` |
| Doubles | Split: 11 of 18 test files use `mock.method`/`mock.fn` from `node:test` or the fetch mocker in `test/util/mock.js`; 7 use real collaborators (real `git` in a temp folder, real config) | `test/github.js`, `test/git.js`, `test/config.js` |
| Test location | A separate `test/` folder; test files are named after the module without a `.test` suffix (`test/git.js`) | |

Judgement calls:

- **Types**: `types/*.d.ts` and `types-test/*.ts` are TypeScript files, so a count by extension finds 20 of them against 25 JavaScript files in `bin/` and `lib/`. The implementation is plain JavaScript and new code in `lib/` would be too, so I call it `none`.
- **Exports**: 19 of 23 exporting files have a default export (83%), just under the line, and the split follows the kind of module (class or entry against helpers). Called split.
- **Logging**: a count that treats any object argument as a field would see `log.exec(command, { isDryRun })` and `log.error(error)` as structured. Read, every detail is in the message string, so `message`.
- **Folders**: none of the catalog's layer or feature folder names appear, so a path count may find nothing. Read, the plugins are grouped one folder per feature.
- **Tests**: `test/` is shipped in the package (`exports["./test/util/index.js"]`) for plugin authors; that does not change where tests live.

## First scan

The scanner as it was before the fixes in eval/README.md ("Node.js") read 11 of 14 habits of this label set right. Missed: type checking, folder layout, logging. That scan was graded with `npm run eval`'s grader against this `expected.json` and is not stored here; `scan.json` is the latest scan.
