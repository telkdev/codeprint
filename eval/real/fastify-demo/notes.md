# fastify-demo: what the code really does

Repo: https://github.com/fastify/demo, commit `895908e4e706b896aa3991f3f6507617edddb1dd`, MIT licence. The Fastify team's demo application: a task API with users, sessions, roles and file uploads, on Fastify 5, MySQL through knex. 35 source files (`src/` 31, `scripts/` 4 database scripts) and 12 test files plus `test/helper.ts`. Labelled by hand before any scanner for Node.js was run on it; the source is not copied here.

| Habit | Real convention | Evidence |
| --- | --- | --- |
| Modules | ES modules (`"type": "module"`, `import`/`export`) | every file |
| Exports | One default export per plugin and route file (24 files: the plugin itself, often `export default fp(...)`). 11 of them also export a named `autoConfig`, helper or type; the 4 schema files export only named values | `src/plugins/external/cors.ts`, `src/routes/api/tasks/index.ts`, `src/schemas/tasks.ts` |
| Types | TypeScript | every file |
| Folders | By layer at the top: `src/routes/`, `src/plugins/` (app and external), `src/schemas/`; feature subfolders inside each layer (`plugins/app/tasks/`, `routes/api/tasks/`) | tree of `src/` |
| Handlers | The logic lives in the handler. There is no service layer: handlers call the repository directly, and the ones with real rules do them inline (login compares the password and fills the session inside a transaction; update-password checks the old password; upload checks size and mime type, moves files and updates the row in a transaction). Simple CRUD handlers are a repository call and a 404 | `src/routes/api/auth/index.ts`, `src/routes/api/users/index.ts`, `src/routes/api/tasks/index.ts` |
| Data access | In data-access modules: `createRepository(fastify)` in `tasks-repository.ts` and `users-repository.ts` holds every query. Handlers only open `fastify.knex.transaction(...)` and pass `trx` to the repository | `src/plugins/app/tasks/tasks-repository.ts`, `src/plugins/app/users/users-repository.ts` |
| Dependencies | Injected: each repository and manager is built from the Fastify instance (`createRepository(fastify)`) and attached with `fastify.decorate`; route plugins take them from `fastify` (`const { tasksRepository } = fastify`) | `src/plugins/app/tasks/tasks-repository.ts`, `src/plugins/app/password-manager.ts`, `src/routes/api/tasks/index.ts` |
| Validation | Schema at the edge: TypeBox schemas in the route options (`schema: { body: CreateTaskSchema, params: ... }`) | `src/routes/api/tasks/index.ts`, `src/schemas/*.ts` |
| Responses | Bare: the handler returns the task or `{ id }`; errors as `{ message }` through `reply.notFound(...)` and the error handler | `src/routes/api/tasks/index.ts`, `src/app.ts` |
| Failure | Returned as values: `update` returns `null` when no row changed, `delete` and `deleteFilename` return a boolean, `findById` returns `undefined`; the handler turns that into a 404. Throwing is left for real faults (database down, file system errors) | `src/plugins/app/tasks/tasks-repository.ts`, `src/plugins/external/under-pressure.ts` |
| Error classes | Plain `Error`: `src/plugins/external/under-pressure.ts` and the 4 `scripts/*.ts`. No error class of its own | |
| Error handling | One handler at the edge: `fastify.setErrorHandler` in `app.ts`. The one `.catch(` in a handler (upload) puts the old file back and rethrows | `src/app.ts`, `src/routes/api/tasks/index.ts` |
| Config | One config module: `@fastify/env` in `src/plugins/external/env.ts`, read as `fastify.config.X` in 6 files. `process.env` is read in `src/server.ts` (the entry point: `NODE_ENV` for the logger) and in the 4 `scripts/` | `src/plugins/external/knex.ts`, `src/plugins/external/session.ts` |
| Logging | pino through `fastify.log` / `request.log`. With fields in `app.ts` (`fastify.log.error({ err, request }, 'Unhandled error occurred')`, `request.log.warn({ request }, ...)`), `server.ts` and `under-pressure.ts` (an error object first); a template string in `file-manager.ts` (`` fastify.log.warn(`File path '${filePath}' not found`) ``). The `scripts/` print with `console` | |
| Async | `async`/`await` everywhere; no `.then(` | |
| Tests | `node:test` with `node:assert`, run by `tsx --test` over `test/**/*.ts` | `test/helper.ts`, `test/routes/api/tasks/tasks.test.ts` |
| Doubles | Real collaborators as the base: every route test builds the real app and calls `app.inject()` against a seeded database. 3 of 12 test files also use `t.mock.method` (on `app.passwordManager`, `app.log`, `fs`) to force an error path | `test/routes/api/auth/auth.test.ts`, `test/routes/api/users/users.test.ts` |
| Test location | A separate `test/` folder mirroring `src/` | |

Judgement calls:

- **Scripts**: `scripts/*.ts` are standalone database commands run with `tsx --env-file`. I treated them as command-line tools: left out of config and logging (where they read `process.env` and print with `console`), counted for error classes. Counting them for config gives 6 files with `fastify.config` against 5 with `process.env`, which reads as split.
- **Handler shape**: about half the handlers are a repository call and a reply; the others do the work inline. I call it `fat` because there is no service anywhere and every rule beyond CRUD sits in its handler.
- **Error signalling**: no result object (`{ ok: false }`); not-found comes back as `null`/`false`/`undefined`. I call it `result` because the rule it gives (return the expected failure, throw only for faults) is what the code does.
- **Exports**: 24 of 28 exporting files have a default export (86%); 15 have named exports (counting types), 4 of them (the schemas) only named. Called `default`.
- **Logging**: 3 files with fields against 1 with a message string: split under the 85% line.
- **Doubles**: 9 real against 3 with mocks, 75%: split, although the mocks only force error paths.
- `src/plugins/` is a layer folder in a Fastify app, not middleware in the usual sense; the repositories sit inside it.

## First scan

The scanner as it was before the fixes in eval/README.md ("Node.js") read 10 of 14 habits of this label set right. Missed: export style, data access, error handling, config access. That scan was graded with `npm run eval`'s grader against this `expected.json` and is not stored here; `scan.json` is the latest scan.
