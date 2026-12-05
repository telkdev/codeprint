D · Remember — 2 confirmed, 2 still a guess; see .codeprint/conventions.md

I've added `GET /api/tasks/stats` and a test for it, but **the tests have not been run**. They need a MySQL database, and Docker isn't running here (starting it needed an approval I didn't get). Lint and the source type check pass. The test folder's type check shows the same 12 config errors (`rootDir`, `baseUrl`) before and after my change. To run the tests, start the database with `docker compose up -d`, then run `npm test`.

**What changed**
- `src/schemas/tasks.ts`: two new schemas. `QueryTaskStatsSchema` uses the existing `IdSchema` (a whole number of 1 or more), so `0`, `-3`, `1.5`, `abc` or an empty value all get a 400.
- `src/plugins/app/tasks/tasks-repository.ts:72`: a new `countByStatus` method. It counts tasks per status, filters by `assigned_user_id` when given, and fills in 0 for any status with no tasks.
- `src/routes/api/tasks/index.ts`: the `GET /stats` route, which only calls the repository.
- `test/routes/api/tasks/tasks.test.ts:226`: tests for the counts with no filter, the counts for one user, and the 400 for bad values.

A response looks like `{"new":2,"in-progress":1,"on-hold":0,"completed":1,"canceled":0,"archived":0}`. A user with no assigned tasks gets all zeros, not a 404.

**What I learned this time**

There was no one to answer the questions here. The two "Now sure" answers came from a file of preset answers this environment provides, not from you; the other two took my best guess.
- Now sure: keep route handlers thin: read the request, call a service, send the response.
- Now sure: keep database calls in data-access modules (repositories); services call those.
- Best guess for now: a repository is a factory that takes the Fastify instance, registered with fastify-plugin and decorated onto fastify; routes take it from fastify. Not confirmed.
- Best guess for now: in tests, use real collaborators (the app itself, a test database, in-memory fakes) instead of mocking modules. Not confirmed.

**Decisions I made for you**
- The repository gets the database from the Fastify instance it is created with (`src/plugins/app/tasks/tasks-repository.ts:32`).
- The test uses the real app and database. It deletes all tasks and adds four known ones before it runs (`test/routes/api/tasks/tasks.test.ts:226`).
- Logging, if needed, would put the details in fields of an object. This feature doesn't log anything, so no code shows it yet.
- I didn't ask how a function reports failure, because this endpoint has no failure case besides the 400, which the schema handles.

Run `/codeprint:codeprint review` to change any of these. Nothing waits on it.

New sessions will follow these rules once `CLAUDE.md` contains the line `@.codeprint/conventions.md`. You can add it yourself, or say yes the next time codeprint offers.
