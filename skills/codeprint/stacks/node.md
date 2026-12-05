# Node.js habits

The habits codeprint knows for Node.js back ends: HTTP services on Express, Fastify, Koa or plain `node:http`, workers, and command-line tools, in JavaScript or TypeScript. Each entry gives the question in plain words, the options with the ids to use in the profile and in `batch.json`, the rule each option becomes in `conventions.md`, how to find out what the repo does, when the habit is worth one of the few questions, and which kinds of file touch it.

Two kinds of entry, as in [vue.md](vue.md):

- **Counted**: `scan-node.mjs` counts files per option. The counts are regex matches, so for a habit the feature touches, open a couple of the example files before trusting a close call.
- **Read to find out**: no script can count it. Read up to eight relevant files and record the habit with `profile.mjs read` (see workflow, step 2). Only do this for habits the current feature touches.

The illustrations here are for recognising the options. In a question, never show these: show the real code for the feature being built.

## What this catalog covers

A package is a Node.js project for codeprint when its `package.json` has no front-end framework (`vue`, `react`, `svelte`, `@angular/core`, `next`, `nuxt`) and shows a server or a tool: a server framework (`express`, `fastify`, `koa`, `@hapi/hapi`, `hono`, `restify`, `polka`), a `bin` field, or `engines.node`.

Not covered, so use the general habits:

- **NestJS** (`@nestjs/core`). The framework settles layering, injection and validation by its own decorators, so most of the questions below have only one answer there.
- **Server code inside a front-end framework** (Next.js API routes, Nuxt server routes). Those follow the front-end framework's conventions.

A repo with a Vue front end and a Node.js server in separate packages has both stacks. Each is scanned in its own package folder, both are kept in the one profile (the ids do not clash), and each planned file is judged by the catalog of the package it sits in. Server code in the same package as the Vue app is not a Node.js project: it stays with the Vue catalog.

## Kinds of file

`profile.mjs open` maps each planned file to the habits it has to choose, by its path. The kinds for Node.js:

| Kind | Paths |
| --- | --- |
| `handler` | `routes/`, `controllers/`, `handlers/`, `api/`; `*.route(s).[jt]s`, `*.controller.[jt]s`, `*.handler.[jt]s` |
| `service` | `services/`, `usecases/`; `*.service.[jt]s` |
| `repository` | `repositories/`, `repos/`, `dal/`, `db/`, `models/`, `queries/`; `*.repository.[jt]s`, `*.repo.[jt]s`, `*.model.[jt]s`, `*.queries.[jt]s` |
| `middleware` | `middleware/`, `middlewares/`, `plugins/` (Fastify); `*.middleware.[jt]s` |
| `schema` | `schemas/`, `validators/`, `validation/`, `dto/`; `*.schema.[jt]s`, `*.dto.[jt]s` |
| `config` | `config/`; `config.[jt]s`, `env.[jt]s`, `settings.[jt]s`, and names ending in them (`load-config.js`, `app.config.ts`) |
| `cli` | `bin/`, `cli/`, `commands/`, `scripts/` |
| `test` | `*.test.*`, `*.spec.*`, and anything under `test/`, `tests/`, `spec/`, `__tests__/` |
| `other` | everything else |

A path is read inside its package: in a repo whose server is in `api/`, `api/src/lib/util.ts` is `src/lib/util.ts`, an `other` file, not a handler. It is matched from the most specific part: `src/modules/orders/orders.service.ts` is a `service`, whatever folder it sits in. The kind word may follow a dash as well as a dot (`tasks-repository.ts`, `user-service.ts`, `link-routes.ts`), except `-handler`: `async-handler.js` and `error-handler.js` are middleware.

When the scanner reads a file whose path says nothing (`other`) but which registers routes itself (`app.get('/x', ...)`, `bankSync.post('/x', ...)`, `fastify.route({ ... })`), it counts that file as a `handler`: `src/app-sync.ts` is as much a route file as `src/routes/sync.ts`. `profile.mjs open` only has the path of a planned file, so it cannot do this.

## Index

Weight is how much a wrong guess costs to undo, from "Worth asking": 0 means never worth a question by itself.

| # | Id | Habit | How it is found | Weight |
| --- | --- | --- | --- | --- |
| 1 | `node.module-system` | How modules are loaded | Counted | 0 |
| 2 | `node.export-style` | What a module exports | Counted | 3 |
| 3 | `node.type-checking` | TypeScript, JSDoc types, or neither | Counted | 1 |
| 4 | `node.folder-layout` | How code is grouped | Counted | 9 |
| 5 | `node.handler-shape` | How much a route handler does | Read | 9 |
| 6 | `node.data-access` | Where database calls sit | Counted | 8 |
| 7 | `node.dependency-passing` | How a module gets what it depends on | Read | 8 |
| 8 | `node.validation` | How request input is checked | Counted | 6 |
| 9 | `node.response-shape` | What a JSON response looks like | Read | 6 |
| 10 | `node.error-signalling` | How a function reports failure | Read | 7 |
| 11 | `node.error-classes` | What gets thrown | Counted | 3 |
| 12 | `node.error-handling` | Where errors from handlers are caught | Counted | 5 |
| 13 | `node.config-access` | How configuration is read | Counted | 4 |
| 14 | `node.logging` | How things are logged | Counted | 3 |
| 15 | `node.async-style` | How async code is written | Counted | 1 |
| 16 | `node.test-runner` | Which test runner the tests use | Counted | 1 |
| 17 | `node.test-doubles` | Mocks or real collaborators in tests | Counted | 4 |
| 18 | `node.test-location` | Where tests live | Counted | 2 |

Fourteen counted, four read.

---

## Modules and types

### 1. `node.module-system`: How modules are loaded

Ask: "Should the new files use import or require?"

- `esm` (ES modules): "Write modules with import and export."
- `commonjs` (CommonJS): "Write modules with require() and module.exports."

Find out: counted per source file. `import ... from` or `export` at the start of a line means `esm`; `require(` (not `createRequire`), `module.exports` or `exports.x =` means `commonjs`. TypeScript compiled to CommonJS still counts as `esm`: the question is what the source says. Check `"type"` in `package.json` and `module` in `tsconfig.json` too.
Worth asking: never by itself. It is a fact about the package. If the repo is split, it is a migration in progress: ask once which side new files go on, as with `vue.state-library`.
Touched by: every kind of file.

### 2. `node.export-style`: What a module exports

Ask: "How should the new module export what it has?"

```js
// named
export function createOrder(input) { ... }
export function cancelOrder(id) { ... }
```

```js
// default
export default { createOrder, cancelOrder }
```

- `named` (Named exports only): "Export functions and values by name, with no default export."
- `default` (One default export): "Give each module one default export."

Find out: counted. `export default`, or `module.exports =` followed by anything but `{`, means `default`. `export const|function|class|async function|{`, `exports.x =`, or `module.exports = {` means `named`. A file with a default export and named helpers counts as `default`: "named exports only" means no default export.
Worth asking: when the feature adds modules and the repo is split. It changes every import of the new file, but a wrong guess is a short edit.
Touched by: `handler`, `service`, `repository`, `middleware`, `schema`, `cli`, `other`.

### 3. `node.type-checking`: TypeScript, JSDoc types, or neither

Ask: "Should the new files be TypeScript?"

- `ts` (TypeScript): "Write new files in TypeScript."
- `jsdoc` (JavaScript with JSDoc types): "Write JavaScript with JSDoc types (@param, @returns) on exported functions."
- `none` (Plain JavaScript): "Write plain JavaScript without type annotations."

Find out: counted per non-test source file. `.ts`, `.mts` and `.cts` mean `ts`. A JavaScript file with `// @ts-check`, or with `@param {`, `@returns {` or `@type {` in a doc comment, means `jsdoc`. Other JavaScript means `none`. `checkJs` in `tsconfig.json` or `jsconfig.json` is reported as `detected.checkJs`.
Worth asking: only when split, and then it is a migration question. The common split is a JavaScript repo where some files carry JSDoc types and some do not: ask when the feature adds exported functions.
Touched by: every kind of file.

## Structure

### 4. `node.folder-layout`: How code is grouped

Ask: "Where should the new files go?"

- `by-layer`: `src/routes/`, `src/services/`, `src/repositories/`. "Group files by layer, one folder per layer (routes, services, data access)."
- `by-feature`: `src/modules/orders/` holding the routes, service and data access for orders. "Group files by feature, one folder per feature holding its routes, service and data access."

Find out: counted from folder names. A file under a layer folder (`routes`, `controllers`, `handlers`, `services`, `repositories`, `models`, `middleware`, `dal`) counts as `by-layer`; a file under `modules/`, `features/`, `domains/` or `components/` counts as `by-feature`, even when the feature folder has layer folders inside it. Feature folders with other names are found by their shape: when two or more sibling folders each hold the same layer folder (`src/app-sync/services/` and `src/app-gocardless/services/`), they are feature folders, and every file inside them counts as `by-feature`. Look at the tree yourself too: this one is easy to see and easy for a regex to miss.
Worth asking: when the repo is split or the feature is the first of its kind. It decides every path, so rank it high. It is usually settled in the feature plan (step 3) rather than as a style question.
Touched by: every kind of file except `test`.

### 5. `node.handler-shape`: How much a route handler does

Ask: "Should the handler for X do the work itself, or hand it to a service?"

```js
// thin
router.post('/orders', async (req, res) => {
  const order = await orders.create(req.user.id, req.body)
  res.status(201).json(order)
})
```

```js
// fat
router.post('/orders', async (req, res) => {
  const cart = await db.cart.findUnique({ where: { userId: req.user.id } })
  if (!cart || cart.items.length === 0) return res.status(400).json({ error: 'Cart is empty' })
  const order = await db.order.create({ data: { userId: req.user.id, items: cart.items } })
  res.status(201).json(order)
})
```

- `thin` (Thin handlers that call the logic): "Keep route handlers thin: read the request, call the service or repository that does the work, send the response."
- `fat` (The logic lives in the handler): "Write an endpoint's logic in its handler; move it out only when a second caller needs it."

Find out: read four to eight handler files. Count the handlers whose body is more than a call and a response: queries, branches on business rules, loops. The scan's `signals.handlerLines` (lines per handler file) and `signals.handlersImportingServices` are a starting number.
Worth asking: when the feature adds an endpoint. It decides whether a service file exists at all, so rank it first, with folder layout.
Touched by: `handler`, `service`. Words: endpoint, route, API, handler.

### 6. `node.data-access`: Where database calls sit

Ask: "Where should the query for X live?"

- `handler` (In the route handler): "Call the database from the route handler."
- `service` (In the service): "Call the database from the service layer; handlers never touch it."
- `repository` (In a data-access module): "Keep database calls in data-access modules (repositories); handlers and services call those."

Find out: counted by where database calls sit and what kind of file each one is in (see "Kinds of file"): `handler`, `service`, or `repository`; files of other kinds are not counted. A database call is a Prisma call (`prisma.order.findMany(`), a query builder (`knex(`, `knex<Task>(`, `knex.select(`, `db('orders')`, `db.select(`), `.query(` on a pool, client or `db`, a method on a handle named for the database (`accountDb.first(`, `getDb().all(`), a Mongoose or Sequelize model method on a capitalised name (`Order.findOne(`, `User.create(`), `getRepository(`, or `.collection(`. Opening a transaction (`knex.transaction(`) is not a query. `.query(` also matches other things (a URL builder, a GraphQL client): open two files before trusting a close call. A repo with fewer than three data-access files reads as too few examples, however clear it is: read it.
Worth asking: when the feature reads or writes data. It decides which file holds the query, so rank it high.
Touched by: `handler`, `service`, `repository`. Words: load, save, store, query, database, create, update, delete.

### 7. `node.dependency-passing`: How a module gets what it depends on

Ask: "How should the X service get the database and the logger?"

```js
// injected
export function createOrderService({ db, logger }) {
  return {
    async create(userId, input) { ... },
  }
}
```

```js
// imported
import { db } from '../db.js'
import { logger } from '../logger.js'

export async function createOrder(userId, input) { ... }
```

- `injected` (Passed in as arguments): "Pass dependencies (database, logger, other services) in as arguments, through a factory function or a constructor."
- `imported` (Imported directly): "Import dependencies directly from their modules."

Find out: read the services and data-access modules. `injected` shows as factory functions that take their collaborators (`createX({ db })`), constructor parameters, or a container (`awilix`, `tsyringe`, `inversify`). `imported` shows as a shared client imported at the top and used inside functions. The tests tell too: fakes passed in point to `injected`; `vi.mock('../db')` or `jest.mock` of a module points to `imported`.
Worth asking: when the feature adds a service or a data-access module. It decides the shape of the module and of its tests.
Touched by: `service`, `repository`, `cli`.

## HTTP

### 8. `node.validation`: How request input is checked

Ask: "How should the X endpoint check its input?"

```js
// schema
const CreateOrder = z.object({ productId: z.string(), quantity: z.number().int().positive() })

router.post('/orders', async (req, res) => {
  const input = CreateOrder.parse(req.body)
  ...
})
```

```js
// manual
router.post('/orders', async (req, res) => {
  const { productId, quantity } = req.body
  if (typeof productId !== 'string' || !Number.isInteger(quantity) || quantity < 1) {
    return res.status(400).json({ error: 'Invalid order' })
  }
  ...
})
```

- `schema` (A schema at the edge): "Validate request input with a schema before it reaches the logic."
- `manual` (Checks by hand): "Check request input by hand in the handler and answer 400 when it is wrong."

Find out: counted in files that read request input (`req.body`, `req.query`, `req.params`, `request.body`, `ctx.request.body`). Such a file counts as `schema` when it calls a schema (`.parse(`, `.safeParse(`, `.validate(`, `validationResult(`, `celebrate(`, a Fastify `schema:` route option; not `JSON.parse(` or `Date.parse(`) or imports from a schema library (`zod`, `joi`, `yup`, `ajv`, `valibot`, `@sinclair/typebox`, `typebox`, `express-validator`, `superstruct`, `class-validator`). A route file that puts a validator in front of its handler (`router.post('/', validators.createLink, ...)`, `validate(Schema)`, `celebrate(`) counts as `schema` too, even though it never reads the body itself. A file counts as `manual` when it does neither and checks a field itself with a 400 answer close after (`if (typeof req.body.x !== 'string') return res.status(400)...`); a 400 sent for a missing record is not an input check. The installed schema library is reported as `detected.schemaLibrary`; name it in the rule.
Worth asking: when the feature takes input. It decides whether a schema file exists, so rank it above surface habits.
Touched by: `handler`, `schema`. Words: form, input, body, payload, validate, create, update.

### 9. `node.response-shape`: What a JSON response looks like

Ask: "What should the X endpoint send back?"

```js
// bare
res.status(201).json(order)
res.status(404).json({ error: 'Order not found' })
```

```js
// envelope
res.status(201).json({ data: order })
res.status(404).json({ error: { code: 'not_found', message: 'Order not found' } })
```

- `bare` (The resource itself): "Send the resource itself as the JSON body, with no wrapper object."
- `envelope` (One wrapper for every response): "Wrap every JSON response body in the same envelope object."

Find out: read the handlers and any response helper (`sendSuccess`, `ok(`, `reply.send({ data`). Record it with `--rule` in the repo's own names: the envelope's keys and the shape of an error body, and nothing the files do not show.
Worth asking: when the feature adds an endpoint and the repo has fewer than three to read. Clients depend on the shape, so a wrong guess is expensive; most repos are consistent, so it is usually read once and followed.
Touched by: `handler`. Words: endpoint, route, API, respond, response.

## Errors

### 10. `node.error-signalling`: How a function reports failure

Ask: "How should X say that the order was not found?"

```js
// throw
export async function getOrder(id) {
  const order = await orders.find(id)
  if (!order) throw new NotFoundError(`Order ${id}`)
  return order
}
```

```js
// result
export async function getOrder(id) {
  const order = await orders.find(id)
  if (!order) return { ok: false, error: 'not-found' }
  return { ok: true, value: order }
}
```

- `throw` (Throw an error): "Signal an expected failure by throwing; the caller that can handle it catches it."
- `result` (Return a result): "Return expected failures as values (a result object); throw only for bugs."

Find out: read the services and data-access modules. `result` shows as `return { ok: false, ... }`, a `Result<T, E>` type, `neverthrow`, or `[error, value]` pairs. The scan's `signals.throwStatements` and `signals.resultReturns` give the raw ratio.
Worth asking: when the feature has an operation that can fail in an expected way (not found, conflict, invalid state). It decides the code of every caller.
Touched by: `service`, `repository`, `cli`. Words: fail, error, not found, conflict, retry.

### 11. `node.error-classes`: What gets thrown

Ask: "What should X throw when the order does not exist?"

- `custom` (The repo's own error classes): "Throw named error classes that say what failed, not a bare Error."
- `plain` (A plain Error with a message): "Throw a plain Error with a message."

Find out: counted per non-test source file. `throw new Error(` means `plain`. `throw new` with any other class name except the built-ins (`TypeError`, `RangeError`), `class X extends Error`, `throw createError(`, `createHttpError(`, `httpErrors.` or `Boom.` means `custom`.
Worth asking: when the feature throws and the repo is split. If failures are returned as values (`node.error-signalling` is `result`), there is nothing to ask.
Touched by: `service`, `repository`, `middleware`. Words: fail, error, not found.

### 12. `node.error-handling`: Where errors from handlers are caught

Ask: "Should the X handler catch its own errors?"

```js
// edge
router.get('/orders/:id', async (req, res) => {
  res.json(await orders.get(req.params.id))
})
```

```js
// local
router.get('/orders/:id', async (req, res) => {
  try {
    res.json(await orders.get(req.params.id))
  } catch (error) {
    logger.error({ error }, 'loading an order failed')
    res.status(500).json({ error: 'Could not load the order' })
  }
})
```

- `edge` (One handler at the edge): "Let errors from handlers reach the one error handler instead of catching them in each handler."
- `local` (try/catch in each handler): "Catch errors in each handler and send the error response there."

Find out: counted in handler files that do async work (an async function that takes the request, in a file that awaits, or a `.then(` chain; `await` in start-up code does not count). Such a file counts as `local` when one of its catches (`catch {` or `.catch(`) sends the response itself (`res.status(`, `reply.send(`, `ctx.body =`, a helper handed `res`), and as `edge` when none does: no catch, a catch that rethrows, logs or calls `next(err)`, or handlers wrapped in `asyncHandler(`, `catchAsync(` or `express-async-errors`. Whether an error middleware exists (`(err, req, res, next)`, `setErrorHandler(`, `app.on('error'`) is reported as `detected.errorMiddleware`. In Express 4 with no wrapper, an async handler without a catch is a bug, not a habit: say so in the question's "why" instead of counting on it.
Worth asking: when the feature adds a handler that can fail. A wrong guess changes the body of every handler.
Touched by: `handler`, `middleware`. Words: fail, error.

## Configuration and logging

### 13. `node.config-access`: How configuration is read

Ask: "Where should X read its new setting from?"

```js
// config-module
import { config } from '../config.js'

const client = createClient({ url: config.paymentsUrl, timeoutMs: config.paymentsTimeoutMs })
```

```js
// process-env
const client = createClient({ url: process.env.PAYMENTS_URL, timeoutMs: Number(process.env.PAYMENTS_TIMEOUT_MS ?? 5000) })
```

- `config-module` (One config module): "Read configuration from the config module; only that module reads process.env."
- `process-env` (process.env where needed): "Read process.env where the value is needed."

Find out: counted per non-test source file, leaving out the config module itself (`config` kind) and command-line files (`cli` kind: a command or script reads its environment as its input). A file that reads `process.env` counts as `process-env`, except for `process.env.NODE_ENV` alone, which is the runtime's mode rather than a setting; a file that imports from a config module (`from '../config'`, `require('./config')`, `#load-config`, `convict`, `envalid`) or reads the config Fastify's `@fastify/env` decorates the instance with (`fastify.config.X`) counts as `config-module`. Entry points (`server.js`, `main.ts`) often read `PORT` directly in a repo that otherwise has a config module; read before trusting a close call.
Worth asking: when the feature adds a setting (a URL, a key, a limit, a flag).
Touched by: `config`, `cli`. Words: env, environment, config, setting, secret, key, flag, timeout.

### 14. `node.logging`: How things are logged

Ask: "How should X log a failed payment?"

- `structured` (Logger with fields): "Log through the logger, with the details as fields of an object rather than inside the message."
- `message` (Logger with a message string): "Log through the logger, with the details written into the message."
- `console` (console): "Log with console."

Find out: counted per non-test source file. A logger call (`log`, `logger`, `this.logger`, `req.log`, `request.log`, `fastify.log`, then `.info(`, `.warn(`, `.error(`, `.debug(`, `.trace(` or `.fatal(`) with an object among its arguments counts as `structured`; with only a string or template counts as `message`; `console.log(`, `.info(`, `.warn(` or `.error(` counts as `console`. Files of the `cli` kind are not counted: a command-line tool prints its output with `console`, and that is output, not logging. The installed logger is reported as `detected.logger` (`pino`, `winston`, `bunyan`).
Worth asking: when the feature logs and the repo is split.
Touched by: `handler`, `service`, `middleware`. Words: log, audit, trace, monitor.

## Async

### 15. `node.async-style`: How async code is written

- `async-await` (async/await): "Write async code with async and await."
- `then` (Promise chains): "Write async code with .then() chains."
- `callback` (Node-style callbacks): "Write async code with Node-style callbacks (error first)."

Find out: counted. `then` as in `scan-vue.mjs` (a `.then(` that is not inside an `await` statement). `callback` is a function whose first parameter is `err` or `error` (`function (err, rows)`, `(err, rows) =>`), passed as an argument.
Worth asking: no. Follow the repo. Callbacks turn up in older Express code and in stream and event APIs; when they are split against `await`, new code goes with `await` unless the repo is all callbacks.
Touched by: `handler`, `service`, `repository`, `middleware`, `cli`.

## Tests

### 16. `node.test-runner`: Which test runner the tests use

- `node-test` (node:test): "Write tests for node:test, with node:assert."
- `vitest` (Vitest): "Write tests for Vitest."
- `jest` (Jest): "Write tests for Jest."
- `mocha` (Mocha): "Write tests for Mocha."

Find out: counted from the imports in test files (`node:test`, `vitest`, `@jest/globals`) and, for runners that provide globals, from `package.json` (`jest` or `mocha` installed, and `describe(` with no import). While reading, note the assertion style (`assert.equal`, `expect(...).toBe`, `chai`) and the sentence style of test names, and follow both.
Worth asking: only if two runners are in use, and then it is a migration question. With no tests at all, ask in the feature plan whether to write any; that is not a style question.
Touched by: `test`.

### 17. `node.test-doubles`: Mocks or real collaborators in tests

Ask: "How should the tests for X deal with the database?"

```js
// mocks
vi.mock('../db.js')

test('creates an order', async () => {
  db.order.create.mockResolvedValue({ id: 'o1' })
  await createOrder('u1', { productId: 'p1', quantity: 1 })
  expect(db.order.create).toHaveBeenCalledOnce()
})
```

```js
// real
test('creates an order', async () => {
  const db = await testDatabase()
  const order = await createOrder(db, 'u1', { productId: 'p1', quantity: 1 })
  expect(await db.order.findUnique({ where: { id: order.id } })).not.toBeNull()
})
```

- `mocks` (Mock the collaborators): "In tests, replace collaborators with mocks and check the calls made to them."
- `real` (Real collaborators): "In tests, use real collaborators (the app itself, a test database, in-memory fakes) instead of mocking modules."

Find out: counted per test file. A test file that mocks (`vi.mock(`, `jest.mock(`, `vi.fn(`, `jest.fn(`, `vi.spyOn(`, `jest.spyOn(`, `sinon.`, `mock.method(`, `mock.fn(`, `td.replace(`) counts as `mocks`; one that does none of these counts as `real`. Faking the network outside the process (`nock`, `msw`) is neither.
Worth asking: when the feature's tests cover code that has collaborators and the repo is split. It decides how the whole test file is written.
Touched by: `test`.

### 18. `node.test-location`: Where tests live

- `colocated` (Next to the code): "Put each test file next to the file it tests."
- `separate` (A test folder): "Put tests in the separate top-level test folder."

Find out: counted per test file. Under `test/`, `tests/`, `spec/` or `__tests__/` at the package root means `separate`; anywhere else, including a `__tests__/` folder beside the code, means `colocated`.
Worth asking: when the feature adds a test and the repo is split. It decides a path.
Touched by: `test`.

---

## Considered and left out

- **Semicolons, quotes, indentation**: a formatter settles them.
- **File name case** (`order-service.ts`, `orderService.ts`, `order.service.ts`): a lint rule can settle it, and the kind suffix (`.service`) already shows in the kinds of file above. Follow the repo.
- **Import aliases against relative paths**: a fact of `tsconfig.json` paths. Follow the repo.
- **`it` or `test`**: a lint rule settles it (`consistent-test-it`). Follow the repo; note it while reading the tests.
- **`Promise.all` or one step at a time**: the right answer depends on whether the steps depend on each other, not on taste. Write independent steps concurrently.
- **Which framework** (Express, Fastify, Koa): a fact about the repo, never a question.

## Adding a habit

1. Add an entry here: id, plain question, options with ids, labels and rule sentences, how to find out, when it is worth asking, the kinds of file that touch it.
2. If files can be counted for it, add a detector to `scan-node.mjs` with the same `rule` sentence per option, and extend the fixture expectations in `test/` and `eval/fixtures/*/expected.json`.
3. Run `npm test` and `npm run eval`.
