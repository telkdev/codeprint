import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { addedLines, evaluate, gradeBatch, gradeConformance, gradeScan, readHabitCounts, report, JARGON, MIN_SCAN, WEIGHTS } from '../eval/score.mjs';
import { mergeScan } from '../skills/codeprint/scripts/profile-core.mjs';
import { scanVue } from '../skills/codeprint/scripts/scan-vue.mjs';
import { scanNode } from '../skills/codeprint/scripts/scan-node.mjs';

const EVAL = fileURLToPath(new URL('../eval/', import.meta.url));
const readJson = (...parts) => JSON.parse(readFileSync(join(EVAL, ...parts), 'utf8'));
const result = evaluate();
const run = (name) => result.runs.find((r) => r.name === name);

// Installed dependencies and build output are not part of a fixture.
const countFiles = (dir) => readdirSync(dir, { withFileTypes: true })
  .filter((e) => !['node_modules', 'dist'].includes(e.name) && e.name !== 'package-lock.json')
  .reduce((n, e) => n + (e.isDirectory() ? countFiles(join(dir, e.name)) : 1), 0);

test('fixtures: four small Vue repos and three small Node.js ones, each with its expected readings and two tasks', () => {
  assert.deepEqual(result.fixtures.filter((f) => f.stack === 'vue').map((f) => f.name), ['admin-legacy', 'dashboard-split', 'notes-tiny', 'shop-consistent']);
  assert.deepEqual(result.fixtures.filter((f) => f.stack === 'node').map((f) => f.name), ['node-api-layered', 'node-cli-tiny', 'node-orders-split']);
  for (const { name, stack } of result.fixtures) {
    const files = countFiles(join(EVAL, 'fixtures', name));
    // A Node.js fixture is 8 to 20 files of its own, besides expected.json.
    const [min, max] = stack === 'node' ? [9, 21] : [10, 30];
    assert.ok(files >= min && files <= max, `${name} has ${files} files`);
    assert.equal(result.tasks.filter((t) => t.fixture === name).length, 2, `${name} has two tasks`);
    assert.ok(result.tasks.filter((t) => t.fixture === name).every((t) => t.touches.every((id) => id.startsWith(`${stack}.`))), `${name}'s tasks touch ${stack} habits`);
  }
  for (const task of result.tasks) assert.ok(task.prompt.length > 20 && task.touches.length >= 3, task.id);
});

test('fixtures: the split repo is split exactly where it was built to be', () => {
  const { habits } = readJson('fixtures', 'dashboard-split', 'expected.json');
  const split = Object.keys(habits).filter((id) => habits[id].status === 'split');
  assert.deepEqual(split, ['vue.props-declaration', 'vue.object-state', 'vue.handler-naming']);
  const counts = Object.fromEntries(gradeScan(join(EVAL, 'fixtures', 'dashboard-split')).habits.map((h) => [h.id, h.counts]));
  assert.deepEqual(counts['vue.props-declaration'], { 'type-based': 5, runtime: 4 });
  assert.deepEqual(counts['vue.handler-naming'], { on: 4, handle: 3, verb: 0 });
  assert.deepEqual(counts['vue.object-state'], { ref: 3, reactive: 3 });
});

test('scan accuracy stays above the floor on every fixture', () => {
  assert.ok(result.scan.accuracy >= MIN_SCAN, `scan accuracy is ${result.scan.accuracy}`);
  for (const fixture of result.fixtures) {
    const missed = fixture.habits.filter((h) => !h.ok).map((h) => h.id);
    assert.deepEqual(missed, [], `${fixture.name} misread`);
  }
});

test('a task about settled habits leaves only what the scanner cannot count', () => {
  // Every counted habit admin-legacy-1 touches is settled; loading and failure have to be read, so they stay open.
  assert.deepEqual(result.tasks.find((t) => t.id === 'admin-legacy-1').open, ['vue.loading-state', 'vue.error-reporting']);
  assert.deepEqual(result.tasks.find((t) => t.id === 'dashboard-split-1').open, ['vue.props-declaration', 'vue.handler-naming']);
});

test('question grader: the good batches pass every check, the bad ones score low', () => {
  assert.equal(run('vue-demo-batch').questions.score, 100);
  assert.equal(run('dashboard-alerts-good').questions.score, 100);
  assert.equal(run('dashboard-alerts-bad-batch').questions.score, 0);
  assert.ok(run('notes-tags-bad-batch').questions.score < 50);
});

test('question grader: each rule fails on its own', () => {
  const dir = join(EVAL, 'fixtures', 'dashboard-split');
  const profile = mergeScan(null, scanVue(dir), '2026-01-01');
  const touches = readJson('tasks', 'dashboard-split-1.json').touches;
  const good = () => readJson('runs', 'dashboard-alerts-good', 'batch.json');
  const failed = (change) => {
    const batch = good();
    change(batch);
    return gradeBatch(batch, { profile, touches }).checks.filter((c) => !c.pass).map((c) => c.id);
  };

  assert.deepEqual(failed(() => {}), []);
  assert.deepEqual(failed((b) => (b.budget = 1)), ['valid', 'within-budget']);
  assert.deepEqual(failed((b) => (b.questions[0].habitId = 'vue.vfor-key')), ['only-open-habits']);
  assert.deepEqual(failed((b) => (b.questions[0].habitId = 'vue.object-state')), ['only-touched-habits']);
  assert.deepEqual(failed((b) => (b.questions[1].habitId = 'vue.props-declaration')), ['no-repeats']);
  assert.deepEqual(failed((b) => (b.questions[0].why = 'I was not sure about this one.')), ['says-why']);
  assert.deepEqual(failed((b) => (b.questions[0].why = 'Your repo has one example: the users store.')), [], 'a count in words is evidence');
  assert.deepEqual(failed((b) => (b.questions[0].why = 'Your composables go both ways.')), []);
  assert.deepEqual(failed((b) => delete b.questions[0].guess), ['valid', 'has-best-guess']);
  // The page refuses these batches too, so they also fail `valid`.
  assert.deepEqual(failed((b) => (b.questions[0].options[1].code = b.questions[0].options[0].code)), ['valid', 'one-thing-differs']);
  assert.deepEqual(failed((b) => (b.questions[0].options[1].code = 'export default {\n  data() {\n    return { open: false }\n  },\n  methods: {},\n}')), ['valid', 'one-thing-differs']);
  for (const word of JARGON) {
    assert.deepEqual(failed((b) => (b.questions[1].title = `About this ${word}`)), ['plain-language'], word);
  }
});

test('question grader: a batch that is not even a batch scores zero without throwing', () => {
  const profile = { habits: [] };
  for (const broken of [null, {}, { questions: 'no' }, { feature: 'x', questions: [null, 3] }]) {
    assert.equal(gradeBatch(broken, { profile, touches: [] }).score, 0);
  }
});

test('conformance grader: code that follows the settled habits passes, code that ignores them does not', () => {
  const good = run('dashboard-alerts-good').conformance;
  assert.equal(good.score, 100);
  assert.ok(good.habits.length >= 10, 'the good sample shows enough habits to mean something');
  // What the developer answered in the run is held to as well.
  assert.deepEqual(good.habits.find((h) => h.id === 'vue.handler-naming'), { id: 'vue.handler-naming', expected: 'on', followed: 1, against: [], ok: true });

  const bad = run('shop-wishlist-bad-code').conformance;
  assert.ok(bad.score < 50, `bad code scored ${bad.score}`);
  const broke = bad.habits.filter((h) => !h.ok).map((h) => h.id);
  for (const id of ['vue.component-api', 'vue.props-declaration', 'vue.handler-naming', 'vue.import-style', 'vue.async-style', 'vue.vfor-key', 'vue.store-style']) {
    assert.ok(broke.includes(id), `${id} should be reported`);
  }
});

test('conformance grader: habits the new code does not show are left out, not counted as passes', () => {
  const profile = mergeScan(null, scanVue(join(EVAL, 'fixtures', 'shop-consistent')), '2026-01-01');
  const graded = gradeConformance([{ path: 'src/utils/slug.ts', src: 'export const slug = (s: string) => s.toLowerCase()\n' }], profile, {});
  assert.deepEqual(graded, { score: null, habits: [] });
});

test('the overall score uses the documented weights and leaves calibration runs out', () => {
  assert.deepEqual(WEIGHTS, { scan: 40, questions: 30, conformance: 30 });
  const { scan, questions, conformance } = result.parts;
  assert.equal(result.score, Math.round((scan * 40 + questions * 30 + conformance * 30) / 100 * 10) / 10);
  assert.deepEqual(result.runs.filter((r) => r.calibration).map((r) => r.name), ['dashboard-alerts-bad-batch', 'learn-dashboard-bad', 'notes-tags-bad-batch', 'shop-wishlist-bad-code']);
  assert.deepEqual(result.failures, []);
});

test('hand-written runs are labelled, recorded runs say which model, and the report tells them apart', () => {
  const handWritten = ['dashboard-alerts-bad-batch', 'dashboard-alerts-good', 'learn-dashboard-bad', 'learn-dashboard-good', 'notes-tags-bad-batch', 'shop-wishlist-bad-code', 'vue-demo-batch'];
  assert.deepEqual(result.runs.filter((r) => r.handWritten).map((r) => r.name), handWritten);
  for (const name of readdirSync(join(EVAL, 'runs')).filter((n) => !handWritten.includes(n))) {
    const recorded = readJson('runs', name, 'run.json');
    assert.equal(recorded.handWritten, false, name);
    assert.ok(recorded.model && /^\d{4}-\d\d-\d\d$/.test(recorded.date) && recorded.claudeVersion, `${name} says which model, when, and which Claude Code`);
  }
  assert.equal(result.modelRuns, result.runs.length - handWritten.length);
  const text = report(result);
  assert.match(text, result.modelRuns ? /runs were recorded from real sessions/ : /no run here was produced by a model/);
  assert.match(text, /\nvue +\d+(\.\d)?% +\d+ of 80\n/);
  assert.match(text, /\nnode +\d+(\.\d)?% +\d+ of 42\n/);
  assert.match(text, /accuracy: \d+(\.\d)?% \(\d+ of 122 habit readings; each stack must stay at 90 or above on its own\)/);
  assert.match(text, /score: \d+(\.\d)? \/ 100/);
});

test('Node.js fixtures are real projects: exact dependency versions, and tests that node:test runs', () => {
  for (const { name } of result.fixtures.filter((f) => f.stack === 'node')) {
    const pkg = readJson('fixtures', name, 'package.json');
    for (const [dep, version] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) assert.match(version, /^\d+\.\d+\.\d+$/, `${name}: ${dep} is pinned`);
    assert.match(pkg.scripts.test, /^node (?:--experimental-strip-types )?--test\b/, `${name} runs its tests with node:test`);
  }
});

test('a Node.js fixture is read by scan-node, and a run on it is graded with the Node.js detectors', () => {
  const split = result.fixtures.find((f) => f.name === 'node-orders-split');
  const counts = Object.fromEntries(split.habits.map((h) => [h.id, h.counts]));
  assert.deepEqual(counts['node.validation'], { schema: 2, manual: 2 });
  assert.deepEqual(counts['node.error-handling'], { edge: 2, local: 2 });
  assert.deepEqual(counts['node.logging'], { structured: 3, message: 2, console: 3 });
  const profile = mergeScan(null, scanNode(join(EVAL, 'fixtures', 'node-api-layered')), '2026-01-01');
  const handler = { path: 'src/routes/refunds.ts', src: "import { CreateRefund } from '../schemas.ts'\nexport function refundRoutes(refunds) {\n  return [{ handler: async (request) => {\n    try {\n      return { status: 201, body: await refunds.create(CreateRefund.parse(request.body)) }\n    } catch (error) {\n      return { status: 500, body: {} }\n    }\n  } }]\n}\n" };
  const graded = gradeConformance([handler], profile, {});
  assert.deepEqual(graded.habits.find((h) => h.id === 'node.error-handling'), { id: 'node.error-handling', expected: 'edge', followed: 0, against: ['local'], ok: false });
  assert.ok(graded.habits.find((h) => h.id === 'node.validation').ok);
});

test('a Node.js run that only changed files is graded on the lines it added, and those lines do not decide the file\'s exports', () => {
  // The first recorded Node.js feature (fastify-demo) added to four existing files and created none, so it had no conformance score.
  const diff = [
    'diff --git a/src/routes/api/tasks/index.ts b/src/routes/api/tasks/index.ts',
    '--- a/src/routes/api/tasks/index.ts',
    '+++ b/src/routes/api/tasks/index.ts',
    '@@ -34,0 +35,3 @@',
    "+  fastify.get('/stats', { schema: { querystring: QueryTaskStatsSchema } }, async function (request) {",
    '+    return tasksRepository.countByStatus(request.query)',
    '+  })',
    'diff --git a/src/schemas/tasks.ts b/src/schemas/tasks.ts',
    '--- a/src/schemas/tasks.ts',
    '+++ b/src/schemas/tasks.ts',
    '@@ -63,0 +64,1 @@',
    '+export const QueryTaskStatsSchema = Type.Object({})',
    '',
  ].join('\n');
  const added = addedLines(diff);
  assert.deepEqual(added.map((f) => [f.path, f.src.split('\n').length - 1, f.added]), [['src/routes/api/tasks/index.ts', 3, true], ['src/schemas/tasks.ts', 1, true]]);
  const profile = mergeScan(null, scanNode(join(EVAL, 'fixtures', 'node-orders-split')), '2026-01-01');
  const exportsHabit = profile.habits.find((h) => h.id === 'node.export-style');
  Object.assign(exportsHabit, { status: 'consistent', choice: 'default' });
  const graded = gradeConformance(added, profile, {});
  assert.equal(graded.habits.find((h) => h.id === 'node.export-style'), undefined);
  // As a new file, the same named export is held to the repo's default export.
  assert.deepEqual(gradeConformance([{ path: 'src/schemas/stats.ts', src: added[1].src }], profile, {}).habits.find((h) => h.id === 'node.export-style')?.against, ['named']);
  assert.ok(run('real-node-fastify-demo-1-guess').conformance.habits.length >= 5);
});

test('fixtures are real projects: exact dependency versions, vitest configured, a test script', () => {
  for (const { name } of result.fixtures.filter((f) => f.stack === 'vue')) {
    const pkg = readJson('fixtures', name, 'package.json');
    const versions = { ...pkg.dependencies, ...pkg.devDependencies };
    for (const [dep, version] of Object.entries(versions)) assert.match(version, /^\d+\.\d+\.\d+$/, `${name}: ${dep} is pinned`);
    assert.ok(versions.vitest && versions['@vitejs/plugin-vue'] && versions.jsdom, `${name} can run its tests`);
    assert.match(pkg.scripts.test, /^vitest run/);
    if (versions.typescript) assert.equal(pkg.scripts.typecheck, 'vue-tsc --noEmit', `${name} type checks`);
    const config = readdirSync(join(EVAL, 'fixtures', name)).find((f) => /^vite\.config\.[jt]s$/.test(f));
    assert.match(readFileSync(join(EVAL, 'fixtures', name, config), 'utf8'), /environment: 'jsdom'/);
  }
});

test('conformance: composable extraction is judged from the new files, only when a run asks for it', () => {
  const page = { path: 'src/pages/a/index.vue', src: '<script setup lang="ts">\nimport { getAApi } from "./apis"\ngetAApi()\n</script>\n' };
  const thin = { path: 'src/pages/a/index.vue', src: '<script setup lang="ts">\nimport { useA } from "./composables/useA"\nconst { list } = useA()\n</script>\n' };
  const composable = { path: 'src/pages/a/composables/useA.ts', src: 'import { getAApi } from "../apis"\nexport function useA() { getAApi() }\n' };
  const counts = (files) => readHabitCounts(files, {})[0].counts;
  assert.deepEqual(counts([page]), { inline: 1, extract: 0 });
  assert.deepEqual(counts([thin, composable]), { inline: 0, extract: 1 });
  assert.deepEqual(counts([page, composable]), { inline: 1, extract: 1 });
  assert.deepEqual(counts([{ path: 'src/a.ts', src: 'export const a = 1\n' }]), { inline: 0, extract: 0 });
  const profile = { habits: [{ id: 'vue.composable-extraction', status: 'confirmed', choice: 'extract' }] };
  assert.equal(gradeConformance([page], profile, {}).habits.length, 0);
  assert.deepEqual(gradeConformance([page], profile, {}, { readHabits: true }).habits[0].against, ['inline']);
  assert.equal(gradeConformance([thin, composable], profile, {}, { readHabits: true }).score, 100);
});

test('with/without runs: every "with" run was checked to have the rules in context, and all are graded against the learned profile', async () => {
  const { wwReport } = await import('../eval/ww.mjs');
  const ww = wwReport();
  assert.equal(ww.runs.length, 18);
  for (const r of ww.runs) {
    assert.equal(r.probe, r.condition === 'with' ? 'quoted' : 'NONE', r.name);
    assert.ok(!Object.values(r.verdicts).includes('not learned'), r.name);
  }
  assert.equal(ww.byCondition.with.against.followed, ww.byCondition.with.against.applicable);
});
