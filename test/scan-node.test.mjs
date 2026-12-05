import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATALOG, READ_HABITS, readStack, scanFiles, scanNode } from '../skills/codeprint/scripts/scan-node.mjs';

const SCANNER = fileURLToPath(new URL('../skills/codeprint/scripts/scan-node.mjs', import.meta.url));
const STACK = { jest: false, mocha: false, vitest: false };

/** Counts for one habit over files held in memory: { path: src }. */
function counts(id, files, stack = STACK) {
  const { habits } = scanFiles(Object.entries(files).map(([path, src]) => ({ path, src })), stack);
  return habits.find((h) => h.id === id).counts;
}

test('module system: import/export is esm, require and module.exports are CommonJS; a TS file counts as esm', () => {
  assert.deepEqual(counts('node.module-system', {
    'src/a.js': "import express from 'express'\nexport const app = express()\n",
    'src/b.js': "const express = require('express')\nmodule.exports = express()\n",
    'src/c.ts': "import type { Request } from 'express'\nexport function f(req: Request) { return req }\n",
    // createRequire inside an ES module is still an ES module.
    'src/d.mjs': "import { createRequire } from 'node:module'\nconst require = createRequire(import.meta.url)\nconst pkg = require('./package.json')\nexport default pkg\n",
    // A dynamic import() is neither.
    'src/e.js': "const load = () => import('./a.js')\n",
  }), { esm: 3, commonjs: 1 });
});

test('export style: named or default; a file with a default export and named helpers counts as default', () => {
  assert.deepEqual(counts('node.export-style', {
    'src/a.js': 'export function a() {}\n',
    'src/b.js': 'export default function b() {}\n',
    'src/c.js': 'module.exports = router\n',
    'src/d.js': 'module.exports = { a, b }\n',
    'src/e.js': 'exports.e = 1\n',
    'src/f.js': 'export const f = 1\nexport default f\n',
  }), { named: 3, default: 3 });
});

test('type checking: .ts/.mts/.cts are TypeScript; JSDoc types or @ts-check mark JavaScript; tests are not counted', () => {
  assert.deepEqual(counts('node.type-checking', {
    'src/a.ts': 'export const a = 1\n', 'src/b.mts': 'export const b = 1\n', 'src/c.cts': 'export const c = 1\n',
    'src/d.js': '/**\n * @param {string} id\n */\nexport function d(id) {}\n',
    'src/e.js': '// @ts-check\nexport const e = 1\n',
    'src/f.js': '/** Plain words, no types. */\nexport const f = 1\n',
    'test/f.test.js': 'test("x", () => {})\n',
  }), { ts: 3, jsdoc: 2, none: 1 });
});

test('folder layout: layer folders are by layer; modules/ and features/ are by feature even with layers inside', () => {
  assert.deepEqual(counts('node.folder-layout', {
    'src/routes/orders.js': '', 'src/services/orders.js': '', 'src/repositories/orders.js': '',
    'src/modules/orders/orders.service.ts': '', 'src/features/cart/routes/cart.ts': '',
    'src/lib/format.js': '',
  }), { 'by-layer': 3, 'by-feature': 2 });
});

test('data access: by the kind of file the database call sits in; .query( on other things is not a database call', () => {
  assert.deepEqual(counts('node.data-access', {
    'src/routes/orders.js': "router.get('/', async (req, res) => res.json(await prisma.order.findMany()))\n",
    'src/services/orders.js': "export const list = () => knex('orders').select()\n",
    'src/services/users.js': 'export const one = (id) => User.findOne({ id })\n',
    'src/repositories/orders.js': "export const byId = (id) => pool.query('select 1', [id])\n",
    'src/repositories/items.js': "export const items = () => db.collection('items').find().toArray()\n",
    // Not database calls: request query strings, a URL builder, built-ins with a create().
    'src/routes/search.js': "router.get('/', (req, res) => res.json(search(req.query.q, url.query('a'), Object.create(null))))\n",
    'src/services/promises.js': 'export const all = (xs) => Promise.all(xs)\n',
    // Files of other kinds are not counted.
    'src/db.js': "export const ping = () => pool.query('select 1')\n",
  }), { handler: 1, service: 2, repository: 2 });
});

test('validation: a schema call or library wins over checks by hand; JSON.parse is no schema; files without request input are not counted', () => {
  assert.deepEqual(counts('node.validation', {
    'src/routes/a.js': "router.post('/', (req, res) => { const input = CreateOrder.parse(req.body) })\n",
    'src/routes/b.js': "const { body } = require('express-validator')\nrouter.post('/', body('email').isEmail(), (req, res) => res.json(req.body))\n",
    'src/routes/c.js': "fastify.post('/', { schema: { body: Order } }, async (request) => request.body)\n",
    'src/routes/d.js': "router.post('/', (req, res) => {\n  if (typeof req.body.name !== 'string') return res.status(400).json({})\n})\n",
    'src/routes/e.js': "router.post('/', (req, res) => {\n  const data = JSON.parse(req.body.raw)\n  if (!req.body.name) return res.status(400).end()\n})\n",
    'src/routes/f.js': "router.get('/', (req, res) => res.json(req.query))\n",
    'src/services/g.js': 'export const g = (input) => Schema.parse(input)\n',
  }), { schema: 3, manual: 2 });
});

test('error classes: a bare Error is plain; own classes, createError and Boom are custom; TypeError is neither', () => {
  assert.deepEqual(counts('node.error-classes', {
    'src/a.js': "throw new Error('nope')\n",
    'src/b.js': 'throw new NotFoundError(id)\n',
    'src/c.js': 'export class ConflictError extends AppError {}\n',
    'src/d.js': "throw createError(404, 'nope')\n",
    'src/e.js': "throw Boom.notFound('nope')\n",
    'src/f.js': "throw new TypeError('bad')\n",
  }), { custom: 4, plain: 1 });
});

test('error handling: only async handler files count; a catch that answers is local; none, a wrapper or a catch that passes the error on is the edge', () => {
  assert.deepEqual(counts('node.error-handling', {
    'src/routes/a.js': "router.get('/', async (req, res) => {\n  try { res.json(await get()) } catch (err) { res.status(500).end() }\n})\n",
    'src/routes/b.js': "router.get('/', async (req, res) => res.json(await get()))\n",
    'src/routes/c.js': "router.get('/', asyncHandler(async (req, res) => {\n  try { res.json(await get()) } catch (err) { next(err) }\n}))\n",
    'src/routes/d.js': "router.get('/', (req, res) => get().then((x) => res.json(x)).catch(next))\n",
    'src/routes/e.js': "router.get('/', (req, res) => res.json({ ok: true }))\n",
    'src/services/f.js': 'export async function f() { try { await g() } catch {} }\n',
    // A catch that turns the error into another and rethrows leaves the answer to the edge.
    'src/handlers/g.js': 'async function ban(req, res) {\n  await Promise.all(tasks).catch(() => { throw new CustomError(\'failed\') })\n  res.send({})\n}\n',
    // A helper handed the response answers in the handler.
    'src/routes/h.js': "router.post('/', async (req, res) => {\n  try { res.send(await get()) } catch (e) { serverDown(e, res) }\n})\n",
    // A route file whose path says nothing is still a route file; its await in start-up code is not a handler's.
    'src/app.js': "app.get('/health', (req, res) => res.send('ok'))\nexport async function run() { try { await listen() } catch (e) { console.error(e) } }\n",
    // Async handlers that await nothing do no async work.
    'src/routes/i.js': "router.get('/', async (req, res) => { try { res.json(read()) } catch { res.status(500).end() } })\n",
  }), { edge: 4, local: 2 });
  const { errorMiddleware } = scanFiles([{ path: 'src/app.js', src: 'app.use((err, req, res, next) => res.status(500).end())\n' }], STACK);
  assert.equal(errorMiddleware, true);
});

test('config access: process.env and config imports count; the config module itself does not', () => {
  assert.deepEqual(counts('node.config-access', {
    'src/a.js': "import { config } from './config.js'\n",
    'src/b.js': "const config = require('../../config')\n",
    'src/c.js': 'const port = process.env.PORT\n',
    'src/config.js': 'export const config = { port: process.env.PORT }\n',
    'src/config/index.js': 'export const db = process.env.DATABASE_URL\n',
  }), { 'config-module': 2, 'process-env': 1 });
});

test('logging: fields, a message string, or console; a command-line tool printing with console is not logging', () => {
  assert.deepEqual(counts('node.logging', {
    'src/a.js': "logger.info({ orderId }, 'order created')\n",
    'src/b.js': "req.log.error(err, 'failed')\n",
    'src/c.js': 'logger.warn(`order ${id} refused`)\n',
    'src/d.js': "this.logger.info('order ' + id + ' created', )\n",
    'src/e.js': "console.error('failed', err)\n",
    'bin/cli.js': "console.log('done')\nlogger.info('x')\n",
    // A comment that shows a logger call is not a call.
    'src/f.js': "// logger.info({ id }, 'example')\n",
  }), { structured: 2, message: 2, console: 1 });
});

test('async style: await, .then() chains (not inside an await), and error-first callbacks', () => {
  assert.deepEqual(counts('node.async-style', {
    'src/a.js': 'export async function a() { return await b() }\n',
    'src/b.js': 'export const b = () => fetch(u).then((r) => r.json())\n',
    'src/c.js': 'export const c = async () => { const x = await fetch(u).then((r) => r.json()) }\n',
    'src/d.js': "fs.readFile(p, (err, data) => {})\n",
    'src/e.js': "pool.query(sql, function (error, rows) {})\n",
    // Not callbacks: error middleware, .catch(), an error event.
    'src/f.js': "app.use((err, req, res, next) => {})\np.catch((err) => {})\nserver.on('error', (err) => {})\n",
  }), { 'async-await': 2, then: 1, callback: 2 });
});

test('tests: runner from imports or from package.json; mocks against real collaborators; where the test lives', () => {
  const files = {
    'test/a.test.js': "import { test } from 'node:test'\ntest('a', () => {})\n",
    'src/b.test.ts': "import { it, vi } from 'vitest'\nvi.mock('../db.js')\nit('b', () => {})\n",
    'src/__tests__/c.spec.js': "describe('c', () => { it('c', () => { jest.fn() }) })\n",
    'test/d.test.js': "const nock = require('nock')\ntest('d', () => {})\n",
    'tests/e.test.mjs': "import { test, mock } from 'node:test'\ntest('e', (t) => { t.mock.method(db, 'query') })\n",
    'test/helpers.js': 'export const helper = 1\n',
  };
  assert.deepEqual(counts('node.test-runner', files, { ...STACK, jest: true }), { 'node-test': 2, vitest: 1, jest: 2, mocha: 0 });
  assert.deepEqual(counts('node.test-runner', files, { ...STACK, mocha: true }).mocha, 2);
  assert.deepEqual(counts('node.test-doubles', files), { mocks: 3, real: 1 });
  assert.deepEqual(counts('node.test-location', files), { colocated: 2, separate: 3 });
});

test('folder layout: sibling folders that each hold the same layer folder are feature folders, whatever their names', () => {
  assert.deepEqual(counts('node.folder-layout', {
    'src/app-sync/services/files.ts': '', 'src/app-sync/app-sync.ts': '', 'src/app-sync/banks/a.ts': '',
    'src/app-bank/services/bank.ts': '', 'src/app-bank/app-bank.ts': '',
    // A shared services/ folder at the top is still a layer.
    'src/services/users.ts': '',
    // One layer folder under one parent says nothing about features.
    'server/handlers/links.js': '', 'server/queries/links.js': '',
  }), { 'by-layer': 2, 'by-feature': 5 });
});

test('data access: queries/ and *-repository files are data access; knex with a type argument; a database handle by its name; opening a transaction is no query', () => {
  assert.deepEqual(counts('node.data-access', {
    'server/queries/link.queries.js': "const find = (match) => knex('links').where(match).first()\n",
    'src/plugins/app/tasks/tasks-repository.ts': "export const one = (id) => knex<Task>('tasks').where({ id }).first()\n",
    'src/plugins/app/users/users-repository.ts': "export const all = () => fastify.knex.select('*').from('users')\n",
    'src/services/user-service.ts': "export const get = (id) => getAccountDb().first('SELECT * FROM users WHERE id = ?', [id])\n",
    'src/app-keys.ts': "app.get('/keys', (req, res) => res.send(accountDb.all('SELECT * FROM keys')))\n",
    'src/routes/tasks.ts': "fastify.post('/', async (request) => fastify.knex.transaction(async (trx) => tasksRepository.create(request.body, trx)))\n",
  }), { handler: 1, service: 1, repository: 3 });
});

test('validation: a validator in the route chain is at the edge; a 400 for a missing record is no check by hand; Date.parse is no schema', () => {
  assert.deepEqual(counts('node.validation', {
    'server/routes/link.routes.js': "router.post('/', validators.createLink, helpers.verify, asyncHandler(link.create))\n",
    'src/routes/a.js': "router.post('/', validate(CreateOrder), (req, res) => res.json(req.body))\n",
    // A route guarded by a session check is not validated by it.
    'src/routes/b.js': "app.get('/users/', validateSessionMiddleware, (req, res) => res.json(req.query))\n",
    'src/routes/c.js': "router.delete('/:id', async (req, res) => {\n  const user = await find(req.params.id)\n  if (!user) {\n    return res.status(400).send({ message: 'not found' })\n  }\n})\n",
    'src/routes/d.js': "router.post('/', (req, res) => {\n  const at = Date.parse(req.body.at)\n  if (typeof req.body.name !== 'string') return res.status(400).send({})\n})\n",
  }), { schema: 2, manual: 1 });
});

test('error classes: a class reached through a module (new utils.CustomError) is the repo\'s own', () => {
  assert.deepEqual(counts('node.error-classes', {
    'src/a.js': "throw new utils.CustomError('Domain is banned.', 400)\n",
    'src/b.js': "throw new Error('Unknown type.')\n",
  }), { custom: 1, plain: 1 });
});

test('config access: a #subpath or prefixed config module and fastify.config count; NODE_ENV and command-line files do not', () => {
  assert.deepEqual(counts('node.config-access', {
    'src/a.ts': "import { config } from '#load-config'\n",
    'src/b.ts': "import { config } from './load-config.js'\n",
    'src/plugins/knex.ts': 'export default fp(async (fastify) => fastify.register(knex, { host: fastify.config.MYSQL_HOST }))\n',
    'src/c.ts': "const dev = process.env.NODE_ENV === 'development'\n",
    'src/d.ts': 'const port = process.env.PORT\n',
    'src/load-config.js': 'export const config = { port: process.env.PORT }\n',
    'bin/server.ts': 'process.env.DATA_DIR = dir\n',
    'scripts/migrate.ts': 'const host = process.env.MYSQL_HOST\n',
  }), { 'config-module': 3, 'process-env': 1 });
});

test('the catalog: every counted and read habit has a title and options with rules', () => {
  assert.equal(Object.keys(CATALOG).length, 18);
  assert.equal(READ_HABITS.length, 4);
  for (const [id, habit] of Object.entries(CATALOG)) {
    assert.match(id, /^node\.[a-z-]+$/);
    assert.ok(habit.title && habit.options.length >= 2, id);
    for (const o of habit.options) assert.ok(o.id && o.label && /\.$/.test(o.rule), `${id} ${o.id}`);
  }
});

function makeRepo(files) {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-node-'));
  for (const [path, src] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), src);
  }
  return dir;
}

test('the thin-handler and data-access rules fit a repo whose handlers call repositories directly, with no services', () => {
  // fastify-demo has repositories and no services; a recorded run confirmed "thin" and "repository", and the
  // saved rules then told it to "call a service" that does not exist.
  for (const [id, option] of [['node.handler-shape', 'thin'], ['node.data-access', 'repository']]) {
    assert.match(CATALOG[id].options.find((o) => o.id === option).rule, /repositor/, `${id} ${option}`);
  }
});

test('TypeBox 1.x is published as typebox: it is the schema library, and importing it counts as a schema', () => {
  // fastify/demo depends on `typebox`, not `@sinclair/typebox`; the first recorded Node.js run read its library as none.
  const dir = makeRepo({
    'package.json': JSON.stringify({ type: 'module', dependencies: { fastify: '^5.0.0', typebox: '^1.0.0', '@fastify/type-provider-typebox': '^6.0.0' } }),
    'src/routes/tasks.ts': "import { Type } from 'typebox'\nexport default async function routes (app) {\n  app.post('/', async (request) => request.body)\n}\n",
  });
  assert.equal(readStack(dir).schemaLibrary, 'typebox');
  assert.deepEqual(scanNode(dir).habits.find((h) => h.id === 'node.validation').counts, { schema: 1, manual: 0 });
});

test('scanNode: the output shape, what package.json says, and what is skipped', () => {
  const dir = makeRepo({
    'package.json': JSON.stringify({ type: 'module', engines: { node: '>=20' }, dependencies: { fastify: '5.0.0', zod: '3.0.0', pino: '9.0.0', '@prisma/client': '5.0.0' } }),
    'tsconfig.json': '{ // comment\n "compilerOptions": { "module": "NodeNext", "checkJs": true, }\n}',
    'src/routes/orders.ts': "export default async function routes(app) { app.get('/', async () => prisma.order.findMany()) }\n",
    'src/services/orders.ts': 'export const s = 1\n',
    'src/types.d.ts': 'export type T = 1\n',
    'src/generated/client.js': 'export const g = 1\n',
    'src/client.gen.js': '// Code generated by a tool. DO NOT EDIT.\nexport const g = 1\n',
    'dist/index.js': 'export const d = 1\n',
    'node_modules/x/index.js': 'export const x = 1\n',
    'test/orders.test.ts': "import { test } from 'node:test'\ntest('x', () => {})\n",
    // Tool configuration at the root and documentation scripts are not the app's code.
    'eslint.config.js': 'export default []\n',
    'knexfile.js': 'module.exports = { client: process.env.DB_CLIENT }\n',
    'docs/api/generate.js': "import fs from 'node:fs'\n",
  });
  const scan = scanNode(dir);
  assert.equal(scan.tool, 'codeprint scan-node');
  assert.equal(scan.stack, 'node');
  assert.equal(scan.heuristic, true);
  assert.deepEqual(scan.files, { scanned: 3, handlers: 1, tests: 1, truncated: false });
  assert.deepEqual(Object.keys(scan.habits[0]), ['id', 'title', 'options', 'counts', 'examples']);
  assert.equal(scan.habits.length, 14);
  assert.equal(scan.detected.framework, 'fastify');
  assert.equal(scan.detected.schemaLibrary, 'zod');
  assert.equal(scan.detected.logger, 'pino');
  assert.equal(scan.detected.database, '@prisma/client');
  assert.equal(scan.detected.tsModule, 'NodeNext');
  assert.equal(scan.detected.checkJs, true);
  assert.deepEqual(readStack(dir), (({ errorMiddleware, ...rest }) => rest)(scan.detected));
  assert.ok('handlerLines' in scan.signals && 'throwStatements' in scan.signals && 'resultReturns' in scan.signals);
  // Outside the current folder, paths are relative to the package.
  assert.deepEqual(scan.habits.find((h) => h.id === 'node.data-access').examples.handler, ['src/routes/orders.ts']);
});

test('cli: paths are relative to the current folder, so a server/ package lists server/src/...', () => {
  const repo = makeRepo({
    'package.json': JSON.stringify({ dependencies: { vue: '3.5.0' } }),
    'server/package.json': JSON.stringify({ dependencies: { express: '4.21.2' } }),
    'server/src/routes/orders.js': "const router = require('express').Router()\nrouter.get('/', async (req, res) => res.json(await Order.find()))\nmodule.exports = router\n",
  });
  const out = JSON.parse(execFileSync(process.execPath, [SCANNER, 'server'], { cwd: repo, encoding: 'utf8' }));
  assert.equal(out.root, 'server');
  assert.deepEqual(out.habits.find((h) => h.id === 'node.data-access').examples.handler, ['server/src/routes/orders.js']);
  const file = join(repo, 'scan.json');
  execFileSync(process.execPath, [SCANNER, 'server', '--out', file], { cwd: repo });
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), out);
  assert.throws(() => execFileSync(process.execPath, [SCANNER, 'nowhere'], { cwd: repo, stdio: 'pipe' }), /not a directory/);
});

test('code only: an import or a throw in a comment or a string is not code', () => {
  assert.deepEqual(counts('node.module-system', {
    'src/b.js': "/*\nimport z from 'w'\n*/\nconst a = require('a');\nmodule.exports = a;\n",
    'src/c.js': "const t = `\nimport z from 'w'\n`;\nconst a = require('a');\nmodule.exports = a;\n",
    // A regex literal with a quote in it does not swallow the rest of the file.
    'src/d.js': "const q = /['\"]/g;\nimport x from 'x';\nexport default x;\n",
  }), { esm: 1, commonjs: 2 });
  assert.deepEqual(counts('node.error-classes', {
    'src/routes/k.js': "// TODO: throw new Error('x')\nconst msg = \"throw new NotFoundError()\";\nmodule.exports = {};\n",
  }), { custom: 0, plain: 0 });
});

test('export style: export { x as default } is a default export', () => {
  assert.deepEqual(counts('node.export-style', { 'src/a.mjs': 'const foo = 1;\nexport { foo as default };\n' }), { named: 0, default: 1 });
});

test('validation: cookie.parse is a parser, not a schema; a schema by its name still counts', () => {
  assert.deepEqual(counts('node.validation', {
    'src/routes/f.js': "const cookie = require('cookie');\nmodule.exports = (req, res) => { const c = cookie.parse(req.headers.cookie); res.json(req.body.x); };\n",
    'src/routes/g.js': "module.exports = (req, res) => { const input = createUserSchema.parse(req.body); res.json(input); };\n",
    'src/routes/h.js': "module.exports = (req, res) => { const q = schemas.list.parse(req.query); res.json(q); };\n",
  }), { schema: 2, manual: 0 });
});

test('error handling: a Hono handler (c) and a destructured request count', () => {
  assert.deepEqual(counts('node.error-handling', {
    'src/routes/h.ts': "app.get('/x', async (c) => { try { const r = await db.query('x'); return c.json(r) } catch (e) { return c.json({ error: 'x' }, 500) } })\n",
    'src/routes/d.js': "router.get('/x', async ({ body }, res) => { try { await db.query('x'); res.json(1) } catch (e) { res.status(500).end(); } });\n",
  }), { edge: 0, local: 2 });
});

test('config access: a file inside the config folder is the config module', () => {
  assert.deepEqual(counts('node.config-access', { 'src/services/a.js': "const { port } = require('../config/server');\nmodule.exports = () => port;\n" }), { 'config-module': 1, 'process-env': 0 });
});

test('route files: an API client calling a path is not a route; a route passes a handler after the path', () => {
  const seen = (files) => scanFiles(Object.entries(files).map(([path, src]) => ({ path, src })), STACK).seen.handlers;
  assert.equal(seen({ 'src/lib/github.js': "export async function repos(api) { const r = await api.get('/user/repos'); return r.data; }\n" }), 0);
  assert.equal(seen({ 'src/lib/client.js': "export const me = (http) => http.get('/me', { params: {} });\n" }), 0);
  assert.equal(seen({ 'src/app-sync.js': "app.get('/sync', handler);\nbankSync.post('/x', async (req, res) => res.json(1));\n" }), 1);
});

test('tests: a spec/ folder holds tests, as Mocha and Jasmine keep them', () => {
  assert.deepEqual(counts('node.test-location', { 'spec/user.js': "describe('u', () => { it('w', () => {}); });\n" }), { colocated: 0, separate: 1 });
});

test('scanNode: a folder with a package of its own (a Vue app in web/) is left to its own scan', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-node-nested-'));
  mkdirSync(join(dir, 'src/routes'), { recursive: true });
  mkdirSync(join(dir, 'web/src/stores'), { recursive: true });
  mkdirSync(join(dir, 'src/esm'), { recursive: true });
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ type: 'module', dependencies: { express: '^4.19.0' } }));
  writeFileSync(join(dir, 'src/routes/users.js'), "export async function list(req, res) { res.json(await db.query('x')) }\n");
  writeFileSync(join(dir, 'web/package.json'), JSON.stringify({ name: 'web', dependencies: { vue: '^3.4.0' } }));
  for (const n of [1, 2, 3, 4]) writeFileSync(join(dir, `web/src/stores/s${n}.js`), "const x = require('pinia');\nmodule.exports = () => fetch('/a').then((r) => r);\n");
  // A package.json that only sets the module type belongs to the package around it.
  writeFileSync(join(dir, 'src/esm/package.json'), JSON.stringify({ type: 'module' }));
  writeFileSync(join(dir, 'src/esm/a.js'), 'export const a = 1;\n');
  const scan = scanNode(dir);
  assert.equal(scan.files.scanned, 2);
  assert.deepEqual(scan.habits.find((h) => h.id === 'node.module-system').counts, { esm: 2, commonjs: 0 });
});
