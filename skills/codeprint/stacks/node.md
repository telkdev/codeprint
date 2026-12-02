# Node.js habits

**Status: planned. Not usable yet.**

This file is a stub. There is no catalog, no scanner and no fixture repo for Node.js. Until there is, a Node.js project is treated like any other unsupported stack: codeprint says so in one line and falls back to the general habits listed at the end of [reference/workflow.md](../reference/workflow.md).

Do not ask questions from the list below. It is a sketch of what the catalog will cover, kept here so that work on it has somewhere to start.

## Habits the catalog is expected to cover

| Area | Habit | Options being considered |
| --- | --- | --- |
| Modules | Module system | ES modules, or CommonJS |
| Modules | What a file exports | Named exports only, or a default export |
| Structure | How code is grouped | By layer (routes, services, repositories), or by feature |
| Structure | How dependencies reach a function | Passed in as arguments, or imported directly |
| HTTP | Handler shape | Thin handlers that call a service, or logic in the handler |
| HTTP | Input validation | A schema library at the edge, or checks by hand |
| Errors | How failure is signalled | Thrown errors with custom classes, or returned result objects |
| Errors | Where errors are handled | One handler at the edge, or `try`/`catch` near the cause |
| Async | Async style | `async`/`await`, or promise chains |
| Async | Concurrency | `Promise.all` for independent work, or one step at a time |
| Config | How configuration is read | One typed config module, or `process.env` where needed |
| Logging | What gets logged | Structured objects, or message strings |
| Types | Type checking | TypeScript, JSDoc types in JavaScript, or neither |
| Tests | Test runner and style | `node:test`, Vitest or Jest; `it` or `test`; mocks or real collaborators |
| Tests | Where tests live | Next to the file, or in a `test/` folder |

## What it takes to make this real

See "Contributing a stack" in [CONTRIBUTING.md](../../../CONTRIBUTING.md). In short: this catalog written out in the same form as [vue.md](vue.md), a `scan-node.mjs` for the habits that can be counted, at least three fixture repos with expected readings under `eval/fixtures/`, and stack detection in the workflow.
