// Node.js as a second stack: a Node.js profile, and a repo with a Vue app and a Node.js
// server in one profile. What Vue alone does is checked byte for byte in golden.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { frontier, habitGate } from '../skills/codeprint/scripts/learn.mjs';
import { mergeProfiles } from '../skills/codeprint/scripts/merge-profiles.mjs';
import { mergeScan, readStageLine, renderConventions } from '../skills/codeprint/scripts/profile-core.mjs';
import { scanNode } from '../skills/codeprint/scripts/scan-node.mjs';
import { scanVue } from '../skills/codeprint/scripts/scan-vue.mjs';
import { loadStackDeps } from '../skills/codeprint/scripts/stack-deps.mjs';
import { CATALOG } from '../skills/codeprint/scripts/stacks.mjs';
import { READ, fileRules, openHabits, openReport } from '../skills/codeprint/scripts/touches.mjs';

const CLI = fileURLToPath(new URL('../skills/codeprint/scripts/profile.mjs', import.meta.url));
const FIXTURES = fileURLToPath(new URL('../eval/fixtures/', import.meta.url));
const DATE = '2026-12-05';

const habit = (id, status, choice = null, counts = {}) => ({ id, title: id, status, choice, evidence: { counts, examples: [] }, history: [{ source: 'scan' }], options: [] });
const allRead = (prefix) => [...READ].filter((id) => id.startsWith(prefix)).map((id) => habit(id, 'consistent', 'x'));

test('open, Node.js: a route file and "save orders" read handler shape first and ask data access and validation', () => {
  const profile = {
    stack: 'node',
    habits: [
      habit('node.data-access', 'split', 'service', { handler: 3, service: 4 }),
      habit('node.validation', 'split', 'schema', { schema: 3, manual: 2 }),
      habit('node.error-handling', 'consistent', 'edge'),
      habit('node.module-system', 'consistent', 'esm'),
      habit('node.async-style', 'split', 'async-await', { 'async-await': 5, then: 3 }),
    ],
  };
  const result = openHabits(profile, { files: ['src/routes/orders.ts'], feature: 'save orders' });
  assert.deepEqual(result.unread.map((h) => h.id), ['node.handler-shape', 'node.response-shape']);
  // Once read, the B line comes, and the questions are the ones that change the code most.
  const read = openHabits({ ...profile, habits: [...profile.habits, ...allRead('node.')] }, { files: ['src/routes/orders.ts'], feature: 'save orders' });
  assert.deepEqual(read.ask.map((h) => h.id), ['node.data-access', 'node.validation', 'node.async-style']);
  assert.match(read.ask[0].because, /src\/routes\/orders\.ts/);
  const report = openReport(read);
  assert.match(report, /Settled, follow these: .*error-handling/);
  assert.doesNotMatch(report, /Settled, follow these: .*node\./);
  assert.ok(report.endsWith('B · Ask — 3 questions, about 2 minutes\n'));
});

test('open, Node.js: with failures returned as values there is no error class to ask about', () => {
  const base = [habit('node.error-classes', 'split', 'custom', { custom: 3, plain: 2 }), ...allRead('node.')];
  const files = ['src/services/orders.ts'];
  const asked = (habits) => openHabits({ stack: 'node', habits }, { files, feature: 'fail when the order is not found' }).ask.map((h) => h.id);
  assert.ok(asked(base).includes('node.error-classes'));
  const result = base.map((h) => (h.id === 'node.error-signalling' ? { ...h, choice: 'result' } : h));
  assert.ok(!asked(result).includes('node.error-classes'));
});

test('open, both stacks: a .vue file and a server file share one budget, ranked together; words only bring habits of a planned stack', () => {
  const profile = {
    stack: 'vue',
    stacks: { vue: '.', node: 'server' },
    budget: 5,
    habits: [
      habit('vue.fetch-location', 'split', 'store', { store: 3, component: 2 }),
      habit('vue.props-declaration', 'split', 'type-based', { 'type-based': 4, runtime: 3 }),
      habit('vue.handler-naming', 'split', 'on', { on: 3, handle: 2 }),
      habit('node.data-access', 'split', 'service', { handler: 3, service: 4 }),
      habit('node.validation', 'split', 'schema', { schema: 3, manual: 2 }),
      habit('node.logging', 'split', 'structured', { structured: 3, console: 2 }),
      ...allRead('vue.'),
      ...allRead('node.'),
    ],
  };
  const files = ['web/src/components/OrderForm.vue', 'server/src/routes/orders.ts'];
  const result = openHabits(profile, { files, feature: 'Save an order from a form' });
  assert.equal(result.ask.length, 5);
  assert.deepEqual(result.ask.map((h) => h.id), ['vue.fetch-location', 'node.data-access', 'node.validation', 'vue.props-declaration', 'node.logging']);
  assert.ok(result.guess.some((h) => h.id === 'vue.handler-naming' && /budget/.test(h.reason)));
  // Only the Vue file: no Node.js habit, even with the same words.
  const vueOnly = openHabits(profile, { files: ['web/src/components/OrderForm.vue'], feature: 'Save an order from a form' });
  assert.ok([...vueOnly.ask, ...vueOnly.guess].every((h) => h.id.startsWith('vue.')));
});

test('open: the kind of a file is read from its path inside its package, as the scanner reads it', () => {
  const rules = fileRules({ stack: 'vue', stacks: { vue: '.', node: 'api' } });
  // api/ is the package folder here, not a handler folder.
  assert.deepEqual([rules('api/src/lib/util.ts').stack, rules('api/src/lib/util.ts').kind], ['node', 'other']);
  assert.equal(rules('api/src/routes/orders.ts').kind, 'handler');
  assert.equal(rules('api/src/api/health.ts').kind, 'handler');
  assert.equal(fileRules({ stack: 'node', stacks: { node: 'packages/api' } })('packages/api/src/lib/util.ts').kind, 'other');
  assert.equal(fileRules({ stack: 'node' })('src/lib/util.ts').kind, 'other');
});

test('merge-scan: a Node.js scan joins a Vue profile, which keeps its stack and its Vue habits', () => {
  const vue = mergeScan(null, scanVue(join(FIXTURES, 'shop-consistent')), DATE);
  const node = scanNode(join(FIXTURES, 'node-orders-split'));
  const both = mergeScan(vue, { ...node, root: 'server' }, DATE);
  assert.equal(both.stack, 'vue');
  assert.deepEqual(both.stacks, { vue: '.', node: 'server' });
  assert.deepEqual(both.habits.filter((h) => h.id.startsWith('vue.')), vue.habits);
  assert.equal(both.habits.filter((h) => h.id.startsWith('node.')).length, 14);
  // A second merge of the same scan changes nothing about the stacks.
  assert.deepEqual(mergeScan(both, { ...node, root: 'server' }, DATE).stacks, both.stacks);
  // The A line counts components and route files.
  assert.equal(readStageLine(both, [scanVue(join(FIXTURES, 'shop-consistent')), node]), `A · Read — ${scanVue(join(FIXTURES, 'shop-consistent')).files.scanned + node.files.scanned} files, 10 components, 4 route files: 28 habits settled, 4 mixed, 2 with too few examples`);
  // A Node.js package with no route file says nothing about route files.
  const cli = scanNode(join(FIXTURES, 'node-cli-tiny'));
  assert.match(readStageLine(mergeScan(null, cli, DATE), cli), /^A · Read — 6 files: 3 habits settled, 0 mixed, 11 with too few examples$/);
});

test('conventions name the stack before a rule only when the profile holds two', () => {
  const node = mergeScan(null, scanNode(join(FIXTURES, 'node-api-layered')), DATE);
  assert.doesNotMatch(renderConventions(node), /Node\.js/);
  const both = mergeScan(mergeScan(null, scanVue(join(FIXTURES, 'shop-consistent')), DATE), { ...scanNode(join(FIXTURES, 'node-api-layered')), root: 'server' }, DATE);
  const text = renderConventions(both);
  assert.match(text, /^- \*\*Node\.js \(server\/\): Group files by layer, one folder per layer \(routes, services, data access\)\.\*\*/m);
  assert.match(text, /^- \*\*Vue 3: Write components with <script setup>\.\*\*/m);
});

test('learn: the Node.js map fits its catalog; error classes are ruled out by results; test doubles wait on the runner', () => {
  const deps = loadStackDeps({ stack: 'node' });
  const profile = (habits) => ({ stack: 'node', habits });
  assert.equal(habitGate(profile([]), deps, 'node.test-doubles', CATALOG).state, 'waiting');
  assert.equal(habitGate(profile([habit('node.test-runner', 'consistent', 'vitest')]), deps, 'node.test-doubles', CATALOG).state, 'ready');
  const settled = (choice) => profile([{ ...habit('node.error-signalling', 'confirmed', choice), options: CATALOG['node.error-signalling'].options }]);
  assert.equal(habitGate(settled('result'), deps, 'node.error-classes', CATALOG).state, 'ruled-out');
  assert.equal(habitGate(settled('throw'), deps, 'node.error-classes', CATALOG).state, 'ready');
  // With the queries in the handlers, a thin handler has nothing to hand them to: only "fat" is left.
  const fat = habitGate(profile([habit('node.data-access', 'consistent', 'handler')]), deps, 'node.handler-shape', CATALOG);
  assert.equal(fat.state, 'follows');
  assert.deepEqual(fat.options, ['fat']);
  // A Node.js profile is sent to read Node.js habits only; a Vue one, Vue habits only.
  const nodeRound = frontier(mergeScan(null, scanNode(join(FIXTURES, 'node-orders-split')), DATE), deps, { catalog: CATALOG });
  assert.ok(nodeRound.read.length && nodeRound.read.every((h) => h.id.startsWith('node.')));
  const vueRound = frontier(mergeScan(null, scanVue(join(FIXTURES, 'dashboard-split')), DATE), loadStackDeps({ stack: 'vue' }), { catalog: CATALOG });
  assert.ok(vueRound.read.every((h) => h.id.startsWith('vue.')));
});

test('team merge: the stacks of both branches are kept', () => {
  const base = { version: 1, stack: 'vue', habits: [] };
  const ours = { ...base, stacks: { vue: '.', node: 'server' } };
  const theirs = { ...base, stacks: { vue: '.', node: 'api' }, budget: 5 };
  assert.deepEqual(mergeProfiles(base, ours, theirs, { date: DATE }).profile.stacks, { vue: '.', node: 'server' });
  assert.deepEqual(mergeProfiles(base, base, theirs, { date: DATE }).profile.stacks, { vue: '.', node: 'api' });
  assert.equal(mergeProfiles(base, base, base, { date: DATE }).profile.stacks, undefined);
});

function repoWithBoth() {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-both-'));
  cpSync(join(FIXTURES, 'shop-consistent'), join(dir, 'web'), { recursive: true, filter: (s) => !/node_modules|expected\.json/.test(s) });
  cpSync(join(FIXTURES, 'node-orders-split'), join(dir, 'server'), { recursive: true, filter: (s) => !/node_modules|expected\.json/.test(s) });
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'both', private: true }));
  return dir;
}

test('cli: detect prints the packages and the exact commands; merge-scan takes both scans and says one A line', () => {
  const dir = repoWithBoth();
  const run = (...args) => execFileSync(process.execPath, args, { cwd: dir, encoding: 'utf8' });
  const detected = run(CLI, 'detect');
  assert.match(detected, /- Vue 3 in web\/ \(vue 3\.5\.13\)\n- Node\.js in server\/ \(express\)/);
  const commands = detected.split('\n').filter((l) => l.startsWith('node "'));
  assert.equal(commands.length, 3);
  assert.match(commands[0], /scan-vue\.mjs" web --out \.codeprint\/tmp\/scan\.json$/);
  assert.match(commands[1], /scan-node\.mjs" server --out \.codeprint\/tmp\/scan-node\.json$/);
  assert.match(commands[2], /merge-scan --profile \.codeprint\/profile\.json --scan \.codeprint\/tmp\/scan\.json,\.codeprint\/tmp\/scan-node\.json --write$/);
  for (const command of commands) run(...command.match(/"[^"]+"|\S+/g).slice(1).map((a) => a.replace(/^"|"$/g, '')), ...(command.includes('merge-scan') ? ['--date', DATE] : []));
  const out = readFileSync(join(dir, '.codeprint/profile.json'), 'utf8');
  const profile = JSON.parse(out);
  assert.equal(profile.stack, 'vue');
  assert.deepEqual(profile.stacks, { vue: 'web', node: 'server' });
  const said = run(CLI, 'merge-scan', '--profile', '.codeprint/profile.json', '--scan', '.codeprint/tmp/scan.json,.codeprint/tmp/scan-node.json', '--date', DATE, '--write');
  assert.equal(said.match(/A · Read — /g).length, 1, 'one A line for both packages');
  assert.match(said, /A · Read — \d+ files, \d+ components, 4 route files: /);
  // Each planned file follows its package.
  const open = run(CLI, 'open', '--profile', '.codeprint/profile.json', '--files', 'web/src/components/OrderForm.vue,server/src/routes/cancel.js', '--feature', 'cancel an order');
  assert.match(open, /node\.handler-shape: How much a route handler does \[touched by server\/src\/routes\/cancel\.js\]/);
  assert.match(open, /vue\.composable-extraction/);
  // An excerpt of a Vue habit comes from the Vue package's files, found from the repo root.
  const excerpt = run(CLI, 'excerpt', '--profile', '.codeprint/profile.json', '--habit', 'vue.props-declaration');
  assert.match(excerpt, /^web\/src\/components\/\w+\.vue:\d+-\d+/m);
  const nodeExcerpt = run(CLI, 'excerpt', '--profile', '.codeprint/profile.json', '--habit', 'node.validation');
  assert.match(nodeExcerpt, /^server\/src\/routes\/\w+\.js:\d+-\d+ \(shows "/m);
  const uses = run(CLI, 'uses', '--profile', '.codeprint/profile.json', '--habit', 'node.error-handling', '--option', 'local');
  assert.match(uses, /2 files use "try\/catch in each handler".*\n- server\/src\/routes\/customers\.js\n- server\/src\/routes\/orders\.js/);
});

test('cli: detect prints the scripts folder it was run from, so a linked skill folder keeps its own path', () => {
  const dir = repoWithBoth();
  const link = join(mkdtempSync(join(tmpdir(), 'codeprint-link-')), 'skill');
  symlinkSync(join(CLI, '..', '..'), link);
  const detected = execFileSync(process.execPath, [join(link, 'scripts', 'profile.mjs'), 'detect'], { cwd: dir, encoding: 'utf8' });
  const commands = detected.split('\n').filter((l) => l.startsWith('node "'));
  assert.equal(commands.length, 3);
  for (const command of commands) assert.ok(command.startsWith(`node "${join(link, 'scripts')}/`), command);
});

test('cli: detect with nothing it knows says so; NestJS is named as not covered', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-none-'));
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ dependencies: { '@nestjs/core': '10.0.0' } }));
  const out = execFileSync(process.execPath, [CLI, 'detect'], { cwd: dir, encoding: 'utf8' });
  assert.match(out, /NestJS in the repo root: not covered/);
  assert.match(out, /No Vue 3 app or Node\.js server or tool here/);
});

test('cli: read records a Node.js habit with its own stack, and frontier and render use the Node.js map', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-node-cli-'));
  cpSync(join(FIXTURES, 'node-api-layered'), dir, { recursive: true });
  const run = (...args) => execFileSync(process.execPath, [CLI, ...args], { cwd: dir, encoding: 'utf8' });
  execFileSync(process.execPath, [fileURLToPath(new URL('../skills/codeprint/scripts/scan-node.mjs', import.meta.url)), '.', '--out', '.codeprint/tmp/scan-node.json'], { cwd: dir });
  const said = run('merge-scan', '--profile', '.codeprint/profile.json', '--scan', '.codeprint/tmp/scan-node.json', '--write', '--date', DATE);
  assert.match(said, /A · Read — 18 files, 3 route files: 14 habits settled, 0 mixed, 0 with too few examples/);
  run('read', '--profile', '.codeprint/profile.json', '--habit', 'node.error-signalling', '--counts', 'throw=3', '--rule', 'Throw a NotFoundError or a ValidationError from errors.ts.', '--write', '--date', DATE);
  const profile = JSON.parse(readFileSync(join(dir, '.codeprint/profile.json'), 'utf8'));
  const read = profile.habits.find((h) => h.id === 'node.error-signalling');
  assert.equal(read.stack, 'node');
  assert.equal(read.title, 'How a function reports failure');
  assert.equal(profile.stacks, undefined);
  const round = run('frontier', '--profile', '.codeprint/profile.json');
  assert.match(round, /node\.handler-shape|node\.dependency-passing/);
  const excerpt = run('excerpt', '--profile', '.codeprint/profile.json', '--habit', 'node.data-access');
  assert.match(excerpt, /^src\/repositories\/\w+\.ts:\d+-\d+ \(shows "In a data-access module"\)\n```ts\n/m);
});
