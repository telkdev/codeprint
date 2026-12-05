D · Remember — 0 confirmed, 3 still a guess; see .codeprint/conventions.md

I added `GET /api/tasks/stats`. It returns how many tasks are in each of the six statuses, including statuses with 0 tasks. With `?assigned_user_id=<positive integer>` it counts only that user's tasks; any other value gets a 400. Lint and the source type check pass, but **I couldn't run the test suite**: it needs MySQL, and there's neither MySQL nor a running Docker here. As a partial check, I confirmed against a standalone Fastify that `0`, `-3`, `1.5` and `abc` return the exact 400 messages the tests expect. Please run `npm test` once before merging.

**What changed**
- `src/schemas/tasks.ts`: a schema for the `assigned_user_id` query parameter (the same positive-integer check the task list already uses), a schema for the stats response, and a `TaskStats` type.
- `src/plugins/app/tasks/tasks-repository.ts:69`: `countByStatus`, which groups tasks by status and filters by assigned user when one is given.
- `src/routes/api/tasks/index.ts:39`: the route, which sets every status to 0 and then fills in the counts.
- `test/routes/api/tasks/tasks.test.ts:878`: a new `GET /api/tasks/stats` group with four kinds of test:
  - counts across all tasks;
  - counts for one assigned user;
  - all zeros for a user with no tasks;
  - one 400 test for each invalid value.

  Each 400 test builds its own app. Your CI sets the rate limit to 4 requests a minute, and each logged-in request costs 2, so a loop inside one test would get 429s.

**What I learned this time**
- Best guess for now: route handlers do the endpoint's own steps and get their data from the repositories. Not confirmed.
- Best guess for now: database queries live in the repositories. Not confirmed.
- Best guess for now: tests use the real app and database, not mocks. Not confirmed.

**Decisions I made for you**
There was no way for you to answer during this run, so all three questions took my best guess:
- The handler builds the per-status counts from raw rows, rather than the repository returning them ready-made (`src/routes/api/tasks/index.ts:53`).
- The count query lives in the tasks repository (`src/plugins/app/tasks/tasks-repository.ts:69`).
- The tests insert real tasks and call the endpoint, with no mocks (`test/routes/api/tasks/tasks.test.ts:878`).
- I left out two questions because they wouldn't change this code: how a function reports failure (a count can't fail to find anything) and how a module gets its dependencies (I only added a method to the existing repository). Logging didn't come up because this endpoint logs nothing.

Run `/codeprint:codeprint review` to change any of these. Nothing waits on it.

`test/tsconfig.json` also fails the type check (rootDir and the deprecated `baseUrl`). It fails on files I didn't touch, so it looks older than this change, though I couldn't run it against the unchanged code to confirm.

The saved rules only reach new sessions once `CLAUDE.md` contains the line `@.codeprint/conventions.md`. The repo has no `CLAUDE.md` yet: you can add it yourself, or say yes the next time codeprint offers.
