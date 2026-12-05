import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ANCHORS, CATALOG, READ_IDS, STACKS, WEIGHT, classifyPackage, detectStacks, pnpmWorkspaces, stackOfFile, stackOfHabit, stacksOf } from '../skills/codeprint/scripts/stacks.mjs';
import { checkDeps } from '../skills/codeprint/scripts/learn.mjs';
import { loadDeps, loadStackDeps } from '../skills/codeprint/scripts/stack-deps.mjs';
import * as NODE from '../skills/codeprint/scripts/touches-node.mjs';

const SCRIPTS = fileURLToPath(new URL('../skills/codeprint/scripts/', import.meta.url));

test('every stack has a scanner, a catalog, and a dependency map that fits its own catalog', () => {
  assert.deepEqual(Object.keys(STACKS), ['vue', 'node']);
  for (const [id, stack] of Object.entries(STACKS)) {
    assert.ok(existsSync(join(SCRIPTS, stack.scanner)), `${id}: ${stack.scanner}`);
    assert.equal(typeof stack.scan, 'function');
    assert.ok(Object.keys(stack.CATALOG).length >= 12, id);
    for (const habit of Object.keys(stack.CATALOG)) assert.equal(stackOfHabit(habit), id);
    const deps = loadDeps(stack.depsFile, stack.CATALOG);
    assert.deepEqual(checkDeps(deps, stack.CATALOG), { ok: true, errors: [] });
  }
  assert.equal(Object.keys(CATALOG).length, Object.values(STACKS).reduce((n, s) => n + Object.keys(s.CATALOG).length, 0), 'no id clashes between stacks');
});

test('WEIGHT has an entry for every catalog id, and READ_IDS are the read habits of each stack', () => {
  for (const id of Object.keys(CATALOG)) assert.equal(typeof WEIGHT[id], 'number', id);
  assert.deepEqual([...READ_IDS].filter((id) => id.startsWith('node.')).sort(), ['node.dependency-passing', 'node.error-signalling', 'node.handler-shape', 'node.response-shape']);
  for (const id of Object.keys(ANCHORS)) assert.ok(CATALOG[id], `${id} anchors a habit in the catalog`);
});

test('the tables of each stack name only ids of their own stack', () => {
  for (const [id, stack] of Object.entries(STACKS)) {
    const named = [...Object.values(stack.touches.BY_KIND).flat(), ...stack.touches.BY_WORD.flatMap(([, ids]) => ids), ...Object.keys(stack.touches.WEIGHT), ...stack.touches.READ];
    for (const habit of named) {
      assert.equal(stackOfHabit(habit), id, `${habit} in the ${id} tables`);
      assert.ok(stack.CATALOG[habit], `${habit} is in the ${id} catalog`);
    }
  }
});

test('Node.js kinds of file follow the table in stacks/node.md, from the most specific part', () => {
  const cases = {
    'src/routes/orders.ts': 'handler', 'src/controllers/user.js': 'handler', 'src/api/health.ts': 'handler', 'src/orders.routes.ts': 'handler', 'src/orders.controller.ts': 'handler',
    'src/modules/orders/orders.service.ts': 'service', 'src/usecases/pay.js': 'service',
    'src/models/user.js': 'repository', 'src/db/orders.ts': 'repository', 'src/orders.repo.ts': 'repository', 'src/modules/orders/order.model.ts': 'repository',
    'src/middleware/auth.js': 'middleware', 'src/plugins/db.ts': 'middleware', 'src/auth.middleware.ts': 'middleware',
    'src/schemas/order.ts': 'schema', 'src/dto/create-order.dto.ts': 'schema', 'src/validators/order.js': 'schema',
    'src/config/index.ts': 'config', 'src/config.ts': 'config', 'env.js': 'config', 'src/settings.mjs': 'config',
    'bin/tidy.js': 'cli', 'src/commands/build.ts': 'cli',
    'test/orders.test.ts': 'test', 'src/orders.spec.js': 'test', 'src/__tests__/orders.js': 'test', 'tests/helpers.js': 'test',
    'spec/user.js': 'test',
    'src/app.ts': 'other', 'src/lib/format.js': 'other',
    // The deepest folder wins: a service folder inside the routes folder is a service.
    'src/routes/services/mailer.ts': 'service',
  };
  for (const [path, kind] of Object.entries(cases)) assert.equal(NODE.fileKind(path), kind, path);
});

function makeTree(files) {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-detect-'));
  for (const [path, json] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), JSON.stringify(json));
  }
  return dir;
}

test('detectStacks: Vue, a Node.js server, NestJS, other front ends, and a repo with both', () => {
  const brief = (dir) => detectStacks(dir).map(({ stack, dir: d }) => `${stack} ${d}`);
  assert.deepEqual(brief(makeTree({ 'package.json': { dependencies: { vue: '^3.4.0' } } })), ['vue .']);
  assert.deepEqual(brief(makeTree({ 'package.json': { dependencies: { express: '4.21.2' } } })), ['node .']);
  assert.deepEqual(brief(makeTree({ 'package.json': { dependencies: { '@nestjs/core': '10.0.0', express: '4.21.2' } } })), ['unsupported .']);
  assert.deepEqual(brief(makeTree({ 'package.json': { dependencies: { next: '14.0.0', react: '18.0.0' }, engines: { node: '>=18' } } })), ['other .']);
  assert.deepEqual(brief(makeTree({ 'package.json': { dependencies: { vue: '2.7.16' } } })), ['other .']);
  assert.deepEqual(brief(makeTree({ 'package.json': { name: 'tool', bin: { tool: 'bin/tool.js' } } })), ['node .']);
  assert.deepEqual(brief(makeTree({ 'package.json': { name: 'nothing' } })), []);
  // Vue in web/ and Fastify in server/: both, each with its folder, Vue first.
  assert.deepEqual(brief(makeTree({
    'package.json': { name: 'root', private: true },
    'server/package.json': { dependencies: { fastify: '5.0.0' } },
    'web/package.json': { dependencies: { vue: '3.5.0' } },
  })), ['vue web', 'node server']);
  // Workspaces, one level deep; a root that only holds workspaces is not a Node.js package for its engines field.
  assert.deepEqual(brief(makeTree({
    'package.json': { private: true, workspaces: ['apps/*'], engines: { node: '>=20' } },
    'apps/api/package.json': { dependencies: { koa: '2.15.0' } },
    'apps/site/package.json': { dependencies: { vue: '3.5.0' } },
  })), ['vue apps/site', 'node apps/api']);
  assert.equal(classifyPackage(null), null);
});

test('detectStacks: a pnpm monorepo lists its packages in pnpm-workspace.yaml; its root with engines.node is no package', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-pnpm-'));
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ private: true, engines: { node: '>=18' } }));
  writeFileSync(join(dir, 'pnpm-workspace.yaml'), "packages:\n  # the apps\n  - 'packages/*'\n  - \"!**/test/**\"\ncatalog:\n  vue: ^3.4.0\n");
  for (const [name, deps] of [['api', { fastify: '^4.0.0' }], ['web', { vue: '^3.4.0' }]]) {
    mkdirSync(join(dir, 'packages', name), { recursive: true });
    writeFileSync(join(dir, 'packages', name, 'package.json'), JSON.stringify({ name, dependencies: deps }));
  }
  assert.deepEqual(detectStacks(dir), [
    { stack: 'vue', dir: 'packages/web', why: 'vue ^3.4.0' },
    { stack: 'node', dir: 'packages/api', why: 'fastify' },
  ]);
  assert.deepEqual(pnpmWorkspaces(dir), ['packages/*']);
  writeFileSync(join(dir, 'pnpm-workspace.yaml'), "packages: ['packages/*', \"tools/cli\"]\n");
  assert.deepEqual(pnpmWorkspaces(dir), ['packages/*', 'tools/cli']);
});

test('stackOfFile: a .vue file is Vue; any other file follows the deepest package folder that holds it', () => {
  const profile = { stack: 'vue', stacks: { vue: '.', node: 'server', other: 'nowhere' } };
  assert.equal(stackOfFile(profile, 'server/src/routes/orders.ts'), 'node');
  assert.equal(stackOfFile(profile, './server/src/app.js'), 'node');
  assert.equal(stackOfFile(profile, 'src/stores/orders.ts'), 'vue');
  assert.equal(stackOfFile(profile, 'server/src/Widget.vue'), 'vue');
  assert.equal(stackOfFile({ stack: 'vue', stacks: { vue: 'web', node: 'web/server' } }, 'web/server/api.ts'), 'node');
  assert.equal(stackOfFile({ stack: 'node' }, 'src/app.ts'), 'node');
  assert.equal(stackOfFile({}, 'src/app.ts'), 'vue', 'a profile from before Node.js is Vue');
  assert.deepEqual(stacksOf({ stack: 'vue', stacks: { vue: '.', node: 'server' } }), ['vue', 'node']);
  assert.deepEqual(stacksOf({ stack: 'generic' }), ['vue']);
});

test('loadStackDeps: a Vue profile gets exactly the Vue map; a profile with both gets both, each checked on its own', () => {
  assert.deepEqual(loadStackDeps({ stack: 'vue' }), loadDeps());
  const both = loadStackDeps({ stack: 'vue', stacks: { vue: '.', node: 'server' } });
  assert.equal(both.dependencies.length, loadDeps().dependencies.length + 3);
  assert.deepEqual(loadStackDeps({ stack: 'node' }).dependencies.map((d) => d.habit), ['node.handler-shape', 'node.error-classes', 'node.test-doubles']);
});
