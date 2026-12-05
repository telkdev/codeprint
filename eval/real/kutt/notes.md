# kutt: what the code really does

Repo: https://github.com/thedevs-network/kutt, commit `029da42b2459693681886665589fd9512d6b473c`, MIT licence. A URL shortener: Express 4, knex (SQLite, Postgres or MySQL), Handlebars pages driven by htmx, a JSON API under `/api/v2`. 64 JavaScript files: 53 under `server/` (10 of them knex migrations), `knexfile.js`, two files under `docs/api/`, and two browser scripts under `static/scripts/` that are not Node.js code. No tests. Labelled by hand before any scanner for Node.js was run on it; the source is not copied here.

| Habit | Real convention | Evidence |
| --- | --- | --- |
| Modules | CommonJS everywhere: `require()` and `module.exports` (no `import` in any server file) | all of `server/` |
| Exports | Mixed by kind of file. 42 files export an object of functions (`module.exports = { get, create, ... }`), 14 export one value: the router in each of the 6 route files, `env.js`, `knex.js`, `utils/asyncHandler.js`, `queues/visit.js`, and three `index.js` files that re-export another module | `handlers/links.handler.js`, `queries/link.queries.js`, `routes/link.routes.js`, `env.js` |
| Types | Plain JavaScript. 5 files carry a JSDoc `@param {...}` (4 migrations and `utils/utils.js`, for knex and express-useragent types) | `utils/utils.js`, `migrations/20241103083933_user-roles.js` |
| Folders | By layer: `handlers/`, `routes/`, `queries/`, `models/`, `queues/`, `mail/`, `utils/` | tree of `server/` |
| Handlers | Fat. There is no service layer: a handler reads the request, calls `query.*` several times, applies the business rules (reuse an existing link, custom URL taken, ban cascades to domain, host and user) and renders HTML or sends JSON | `handlers/links.handler.js` (`create`, `edit`, `ban`), `handlers/auth.handler.js`, `handlers/domains.handler.js` |
| Data access | In data-access modules: every knex query is in `queries/*.queries.js`, which handlers call as `query.link.find(...)`. `models/*.model.js` only create tables | `queries/link.queries.js`, `queries/user.queries.js` |
| Dependencies | Imported: `require("../queries")`, `require("../redis")`, `require("../env")` at the top of each module | `handlers/links.handler.js`, `queries/link.queries.js` |
| Validation | Schema at the edge: express-validator chains (`body("target").exists()...`) in `validators.handler.js`, put in each route's middleware chain before `helpers.verify`, which calls `validationResult` and throws a 400 | `routes/link.routes.js`, `handlers/validators.handler.js`, `handlers/helpers.handler.js` |
| Responses | Bare: the sanitised resource (`res.status(201).send(utils.sanitize.link(link))`); lists as `{ total, limit, skip, data }`; errors as `{ error: message }` from the error middleware | `handlers/links.handler.js`, `handlers/helpers.handler.js` (`error`) |
| Failure | Thrown: `throw new CustomError("Link was not found.")`, with a status code as the second argument | `handlers/links.handler.js`, `handlers/users.handler.js` |
| Error classes | The repo's own `CustomError` (`class CustomError extends Error` in `utils/utils.js`) in 9 files. Plain `Error` in 4: start-up and wiring guards (`passport.js` missing env, `utils/knex.js` unknown database client, `mail/mail.js` mail not enabled, `utils/utils.js` "Unknown type.") | |
| Error handling | One handler at the edge: every async handler is wrapped in `asyncHandler` in the route files, and `helpers.error` is the last `app.use`. The `.catch(` calls in handlers turn a failure into a `CustomError` and rethrow; none sends a response | `utils/asyncHandler.js`, `server.js`, `routes/*.routes.js` |
| Config | One config module: `env.js` (dotenv + envalid `cleanEnv`), required by 25 files. `process.env` is read only in `env.js`, `knexfile.js` (the knex CLI's own config) and one migration | `env.js`, `knexfile.js` |
| Logging | `console` (`console.error`, `console.log`, `console.warn`) in 6 server files; no logger installed | `handlers/helpers.handler.js`, `queues/queues.js`, `server.js` |
| Async | `async`/`await` (about 35 files). No `.then(` in server code. Error-first callbacks only where a library asks for one: `passport.authenticate(type, (err, user, info) => ...)` in `auth.handler.js`, `fs.readdir(..., function(error, files)` in `utils.js` | |
| Tests | None, so runner, doubles and location are silent | |

Judgement calls:

- **Error classes**: by file count it is 9 files with `CustomError` against 4 with a plain `Error` (2 files have both), 82%, just under the 85% line. I call it consistent `custom`: every failure a request can hit is a `CustomError`; the plain ones are guards for a misconfigured server.
- **Exports**: 42 to 14 is 75%. Route files and single-value modules default-export, everything else exports an object of named functions. Split, because which one a new file gets depends on its kind.
- **Validation**: handler files read `req.body` without importing a schema library themselves; the schema runs earlier in the same route chain. A count per file can miss that.
- **Data access**: `queries/` is not one of the folder names in the catalog's "Kinds of file", so a path-based count may not see these files as data access at all.
- `static/scripts/*.js` is browser code for the htmx pages and `docs/api/` builds the OpenAPI file; neither was counted.

## First scan

The scanner as it was before the fixes in eval/README.md ("Node.js") read 10 of 14 habits of this label set right. Missed: data access, validation, error classes, error handling. That scan was graded with `npm run eval`'s grader against this `expected.json` and is not stored here; `scan.json` is the latest scan.
