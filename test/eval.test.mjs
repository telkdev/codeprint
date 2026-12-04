import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluate, gradeBatch, gradeConformance, gradeScan, readHabitCounts, report, JARGON, MIN_SCAN, WEIGHTS } from '../eval/score.mjs';
import { mergeScan } from '../skills/codeprint/scripts/profile-core.mjs';
import { scanVue } from '../skills/codeprint/scripts/scan-vue.mjs';

const EVAL = fileURLToPath(new URL('../eval/', import.meta.url));
const readJson = (...parts) => JSON.parse(readFileSync(join(EVAL, ...parts), 'utf8'));
const result = evaluate();
const run = (name) => result.runs.find((r) => r.name === name);

// Installed dependencies and build output are not part of a fixture.
const countFiles = (dir) => readdirSync(dir, { withFileTypes: true })
  .filter((e) => !['node_modules', 'dist'].includes(e.name) && e.name !== 'package-lock.json')
  .reduce((n, e) => n + (e.isDirectory() ? countFiles(join(dir, e.name)) : 1), 0);

test('fixtures: four small repos, each with its expected readings and two tasks', () => {
  assert.deepEqual(result.fixtures.map((f) => f.name), ['admin-legacy', 'dashboard-split', 'notes-tiny', 'shop-consistent']);
  for (const { name } of result.fixtures) {
    const files = countFiles(join(EVAL, 'fixtures', name));
    assert.ok(files >= 10 && files <= 30, `${name} has ${files} files`);
    assert.equal(result.tasks.filter((t) => t.fixture === name).length, 2, `${name} has two tasks`);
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
  assert.match(text, /accuracy: \d+(\.\d)?% \(\d+ of 80 habit readings\)/);
  assert.match(text, /score: \d+(\.\d)? \/ 100/);
});

test('fixtures are real projects: exact dependency versions, vitest configured, a test script', () => {
  for (const { name } of result.fixtures) {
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
