// /codeprint:codeprint learn: the dependency map, the rounds, excerpts from the
// developer's own code, the learn batch, and "nobody answered, nothing saved".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildResult, validateBatch } from '../skills/codeprint/scripts/batch.mjs';
import { checkDeps, checkLearnBatch, excerpts, frontier, frontierReport, habitGate, isMixed } from '../skills/codeprint/scripts/learn.mjs';
import { applyAnswers, mergeScan, renderConventions } from '../skills/codeprint/scripts/profile-core.mjs';
import { CATALOG } from '../skills/codeprint/scripts/scan-vue.mjs';
import { loadDeps } from '../skills/codeprint/scripts/stack-deps.mjs';

const SCRIPTS = fileURLToPath(new URL('../skills/codeprint/scripts/', import.meta.url));
const FIXTURES = fileURLToPath(new URL('../eval/fixtures/', import.meta.url));
const EXAMPLE = fileURLToPath(new URL('../examples/vue-demo/', import.meta.url));
const DEPS = loadDeps();
const DATE = '2026-12-02';
const P = ['--profile', '.codeprint/profile.json'];

/** A profile from counts per habit, using the catalog's real options. */
function profileOf(habits) {
  const scan = {
    stack: 'vue',
    habits: Object.entries(habits).map(([id, counts]) => ({ id, title: CATALOG[id].title, options: CATALOG[id].options, counts, examples: {} })),
  };
  return mergeScan(null, scan, DATE);
}
// A Composition API, TypeScript repo where these habits are settled, and others as given.
const BASE = { 'vue.component-api': { 'script-setup': 9 }, 'vue.script-lang': { ts: 9 }, 'vue.test-library': { 'test-utils': 3 } };
const pick = (profile, habitId, value, extra = {}) =>
  applyAnswers(profile, { feature: 'Learn', mode: 'learn', round: 1, answers: [{ id: 'q1', habitId, source: 'pick', value, ...extra }] }, { date: DATE }).profile;
const ids = (list) => list.map((h) => h.id);
// Every habit only reading can settle, marked as read with nothing found, so frontier asks rather than sends Claude to read.
const READ_DONE = Object.fromEntries(['vue.composable-extraction', 'vue.composable-state', 'vue.loading-state', 'vue.error-reporting'].map((id) => [id, { [CATALOG[id].options[0].id]: 4 }]));

// --- the map ---------------------------------------------------------------------------------

test('the Vue dependency map fits the catalog', () => {
  assert.deepEqual(checkDeps(DEPS, CATALOG), { ok: true, errors: [] });
  assert.ok(DEPS.dependencies.length >= 8);
  for (const d of DEPS.dependencies) assert.ok(d.why, `${d.habit} says why`);
});

test('checkDeps refuses unknown habits and options, self-dependency and cycles', () => {
  const bad = (dependencies) => checkDeps({ dependencies }, CATALOG).errors.join('\n');
  assert.match(bad([{ habit: 'vue.nope', requires: { habit: 'vue.state-library', option: 'pinia' } }]), /"vue\.nope" is not in the catalog/);
  assert.match(bad([{ habit: 'vue.store-style', requires: { habit: 'vue.state-library', option: 'mobx' } }]), /"mobx" is not an option of vue\.state-library/);
  assert.match(bad([{ habit: 'vue.store-style', option: 'classes', requires: { habit: 'vue.state-library', option: 'pinia' } }]), /"classes" is not an option of vue\.store-style/);
  assert.match(bad([{ habit: 'vue.store-style', requires: { habit: 'vue.store-style', option: 'setup' } }]), /cannot depend on itself/);
  assert.match(bad([
    { habit: 'vue.store-style', requires: { habit: 'vue.state-library', option: 'pinia' } },
    { habit: 'vue.state-library', requires: { habit: 'vue.store-style', option: 'setup' } },
  ]), /a cycle: vue\.store-style -> vue\.state-library -> vue\.store-style/);
  assert.match(checkDeps({}, CATALOG).errors[0], /must be a list/);
});

test('a habit waits while its prerequisite is open, and is ruled out once it is settled the other way', () => {
  const open = profileOf({ ...BASE, 'vue.state-library': {}, 'vue.store-style': {} });
  assert.deepEqual([habitGate(open, DEPS, 'vue.store-style').state, habitGate(open, DEPS, 'vue.store-style').waitingOn], ['waiting', ['vue.state-library']]);
  assert.equal(habitGate(pick(open, 'vue.state-library', 'pinia'), DEPS, 'vue.store-style').state, 'ready');
  const vuex = habitGate(pick(open, 'vue.state-library', 'vuex'), DEPS, 'vue.store-style');
  assert.equal(vuex.state, 'ruled-out');
  assert.match(vuex.reasons[0], /with Vuex there is nothing to choose/);
});

test('an option that needs another habit is dropped; a habit left with one option follows from the code', () => {
  const js = profileOf({ 'vue.component-api': { 'script-setup': 9 }, 'vue.script-lang': { js: 9 }, 'vue.props-declaration': { runtime: 1 } });
  const gate = habitGate(js, DEPS, 'vue.props-declaration');
  assert.deepEqual([gate.state, gate.options], ['follows', ['runtime']]);
  const optionsApi = profileOf({ 'vue.component-api': { 'options-api': 9 }, 'vue.v-model': {} });
  assert.deepEqual([habitGate(optionsApi, DEPS, 'vue.v-model').state, habitGate(optionsApi, DEPS, 'vue.v-model').options], ['follows', ['prop-emit']]);
  assert.equal(habitGate(optionsApi, DEPS, 'vue.object-state').state, 'ruled-out');
});

// --- rounds ----------------------------------------------------------------------------------

test('round 1 asks the prerequisite; its answer opens the dependent question in round 2 or rules it out', () => {
  const start = profileOf({ ...BASE, 'vue.state-library': {}, 'vue.store-style': {}, 'vue.handler-naming': { on: 3, handle: 3 }, ...READ_DONE });
  const one = frontier(start, DEPS, { round: 1, catalog: CATALOG });
  assert.ok(ids(one.ask).includes('vue.state-library'));
  assert.ok(!ids(one.ask).includes('vue.store-style'), 'never asked before its prerequisite');
  assert.deepEqual(one.waiting.map((h) => [h.id, h.waitingOn]), [['vue.store-style', ['vue.state-library']]]);
  assert.equal(one.ask[0].id, 'vue.state-library', 'a habit others wait on comes first');

  const pinia = pick(start, 'vue.state-library', 'pinia');
  const two = frontier(pinia, DEPS, { round: 2, asked: ids(one.ask), catalog: CATALOG });
  assert.deepEqual(ids(two.ask), ['vue.store-style']);
  assert.deepEqual(ids(two.askedBefore), ['vue.handler-naming'], 'asked and left open: not asked again this session');

  const vuex = pick(start, 'vue.state-library', 'vuex');
  const other = frontier(vuex, DEPS, { round: 2, asked: ids(one.ask), catalog: CATALOG });
  assert.deepEqual(ids(other.ask), []);
  assert.ok(ids(other.ruledOut).includes('vue.store-style'));
  assert.equal(other.done, 'nothing-open');
});

test('rounds ask at most five, never a settled habit, and stop after round three', () => {
  const many = profileOf({
    ...BASE,
    'vue.props-declaration': { 'type-based': 3, runtime: 3 },
    'vue.handler-naming': { on: 3, handle: 2 },
    'vue.object-state': { ref: 2, reactive: 2 },
    'vue.styling': { scoped: 2, modules: 2 },
    'vue.import-style': { alias: 3, relative: 3 },
    'vue.v-model': {},
    'vue.async-style': { 'async-await': 1 },
    'vue.file-naming': { pascal: 9 },
    ...READ_DONE,
  });
  const one = frontier(many, DEPS, { round: 1, catalog: CATALOG });
  assert.equal(one.ask.length, 5);
  assert.ok(one.later.length > 0);
  for (const h of one.ask) assert.ok(['split', 'silent', 'guessed', 'rejected'].includes(h.status), h.id);
  assert.ok(!ids([...one.ask, ...one.later]).includes('vue.file-naming'), 'settled habits are never asked');
  // Mixed before too few examples.
  const firstSilent = one.ask.findIndex((h) => h.status === 'silent');
  assert.ok(firstSilent === -1 || one.ask.slice(firstSilent).every((h) => h.status === 'silent'));
  assert.ok(one.ask.filter((h) => h.status === 'split').every((h) => h.mixed));

  assert.equal(frontier(many, DEPS, { round: 4 }).done, 'last-round');
  assert.match(frontierReport(frontier(many, DEPS, { round: 4 })), /^Say this line to the developer.*\nB · Ask — that was the last round \(3 of 3\)/);
  const report = frontierReport(one);
  assert.match(report, /^B · Ask — round 1 of up to 3: 5 questions, about 3 minutes\n/);
  assert.ok(report.endsWith('\nSay this line to the developer, word for word, as the first line of your next message (they do not see tool output):\nB · Ask — round 1 of up to 3: 5 questions, about 3 minutes\n'), 'and ends with it, marked');
  assert.match(report, /ask it as the direction for new code, "direction": true/);
  assert.doesNotMatch(report, /frontier|hypothes|dimension/i, 'the round text Claude relays is plain');
});

test('habits only reading can settle are read before round 1, and only the ones worth a question', () => {
  const f = frontier(profileOf(BASE), DEPS, { round: 1, catalog: CATALOG });
  assert.deepEqual(ids(f.read).sort(), ['vue.composable-extraction', 'vue.composable-state', 'vue.error-reporting', 'vue.loading-state']);
  assert.match(frontierReport(f), /^Before round 1: read these first/);
  assert.doesNotMatch(frontierReport(f), /B · Ask/);
});

test('a habit is mixed when the code shows more than one way', () => {
  assert.equal(isMixed({ evidence: { counts: { a: 3, b: 1 } } }), true);
  assert.equal(isMixed({ evidence: { counts: { a: 2, b: 0 } } }), false);
  assert.equal(isMixed(undefined), false);
});

// --- excerpts --------------------------------------------------------------------------------

test('excerpts come from the developer\'s files, one per option first, at a natural starting line', () => {
  const read = (path) => ({ path, src: readFileSync(join(FIXTURES, 'dashboard-split', path), 'utf8') });
  const files = [
    { ...read('src/components/AlertBanner.vue'), option: 'on' },
    { ...read('src/components/DateRangeSelect.vue'), option: 'on' },
    { ...read('src/components/ExportButton.vue'), option: 'handle' },
  ];
  const found = excerpts('vue.handler-naming', files);
  assert.deepEqual(found.map((e) => e.option), ['on', 'handle', 'on']);
  for (const e of found) {
    const lines = e.code.split('\n');
    assert.equal(lines.length, e.to - e.from + 1);
    assert.ok(lines.length >= 5 && lines.length <= 25, `${e.path}: ${lines.length} lines`);
    assert.deepEqual(lines, readFileSync(join(FIXTURES, 'dashboard-split', e.path), 'utf8').split('\n').slice(e.from - 1, e.to));
  }
  assert.match(found[0].code, /^function onDismiss\(\) \{/);
  assert.match(found[1].code, /async function handleExport/);
  // Nothing shows the habit: start at the top of the script in a file of the right kind.
  const fallback = excerpts('vue.v-model', [read('src/components/AlertBanner.vue')], { fallback: true });
  assert.match(fallback[0].code, /^<script setup lang="ts">/);
});

test('cli: excerpt prints path:from-to and the code; frontier keeps the starting profile for checking later', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-learn-'));
  cpSync(join(FIXTURES, 'dashboard-split'), dir, { recursive: true, filter: (src) => !src.endsWith('expected.json') });
  const node = (script, ...args) => execFileSync('node', [join(SCRIPTS, script), ...args], { cwd: dir, encoding: 'utf8' });
  node('scan-vue.mjs', '.', '--out', '.codeprint/tmp/scan.json');
  node('profile.mjs', 'merge-scan', ...P, '--scan', '.codeprint/tmp/scan.json', '--write');
  const out = node('profile.mjs', 'excerpt', ...P, '--habit', 'vue.object-state');
  assert.match(out, /^Excerpts for vue\.object-state \(How object state is held\)\./);
  assert.match(out, /\nsrc\/[\w/]+\.(vue|ts):\d+-\d+ \(shows "ref\(\) for objects too"\)\n```(vue|ts)\n/);
  assert.match(out, /\(shows "reactive\(\) for objects"\)/);
  assert.match(node('profile.mjs', 'frontier', ...P, '--round', '1'), /^Before round 1: read these first/);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, '.codeprint/tmp/learn-start.json'), 'utf8')), JSON.parse(readFileSync(join(dir, '.codeprint/profile.json'), 'utf8')));
  assert.throws(() => execFileSync('node', [join(SCRIPTS, 'profile.mjs'), 'excerpt', ...P], { cwd: dir, stdio: 'pipe' }), /excerpt needs --habit/);
});

// --- the learn batch -------------------------------------------------------------------------

const learnBatch = () => JSON.parse(readFileSync(join(EXAMPLE, 'learn-batch.json'), 'utf8'));
const exampleProfile = () => JSON.parse(readFileSync(join(EXAMPLE, 'profile.json'), 'utf8'));

test('a learn batch has a round, at most five questions, and says where each excerpt is from', () => {
  assert.deepEqual(validateBatch(learnBatch()), { ok: true, errors: [], warnings: [] });
  const errors = (change) => {
    const batch = learnBatch();
    change(batch);
    return validateBatch(batch).errors.join('\n');
  };
  assert.match(errors((b) => delete b.round), /a learn batch needs its round, 1 to 3/);
  assert.match(errors((b) => (b.round = 4)), /round: a learn batch needs its round/);
  assert.match(errors((b) => delete b.questions[1].excerptFrom), /questions\[1\]\.excerptFrom: a learn question shows the developer's own code/);
  assert.match(errors((b) => (b.questions[0].excerptFrom = 'somewhere')), /excerptFrom/);
  assert.match(errors((b) => (b.mode = 'quiz')), /mode: must be "feature" or "learn"/);
  assert.match(errors((b) => { b.budget = 10; b.questions = Array.from({ length: 6 }, (_, i) => ({ ...b.questions[i % 3], id: `q${i}` })); }), /a learn round asks at most 5/);
  // A feature batch has neither rounds nor directions.
  const feature = JSON.parse(readFileSync(join(EXAMPLE, 'batch.json'), 'utf8'));
  feature.questions[0].direction = true;
  feature.round = 1;
  assert.match(validateBatch(feature).errors.join('\n'), /only a learn batch has rounds[\s\S]*only a learn question sets the direction/);
});

test('a learn batch is checked against what is known: open habits only, prerequisites first, mixed ones as a direction', () => {
  const profile = exampleProfile();
  assert.deepEqual(checkLearnBatch(learnBatch(), profile, DEPS, CATALOG), { ok: true, errors: [] });
  const errors = (change, p = profile) => {
    const batch = learnBatch();
    change(batch);
    return checkLearnBatch(batch, p, DEPS, CATALOG).errors.join('\n');
  };
  assert.match(errors((b) => (b.questions[1].habitId = 'vue.handler-naming')), /already settled \(consistent\); learn asks only about open habits/);
  assert.match(errors((b) => delete b.questions[0].direction), /your code does both, so ask it as the direction for new code/);
  assert.match(errors((b) => (b.questions[1].direction = true)), /"direction" is for habits the code is mixed on/);
  const noPinia = structuredClone(profile);
  Object.assign(noPinia.habits.find((h) => h.id === 'vue.state-library'), { status: 'silent', choice: null });
  Object.assign(noPinia.habits.find((h) => h.id === 'vue.store-style'), { status: 'silent', choice: null, evidence: { counts: {}, examples: [] } });
  assert.match(errors((b) => { b.questions[1].habitId = 'vue.store-style'; }, noPinia), /waits on vue\.state-library; ask that first/);
  assert.deepEqual(checkLearnBatch({ questions: [{ habitId: 'vue.handler-naming' }] }, profile, DEPS), { ok: true, errors: [] }, 'a feature batch is not held to these');
});

test('learn answers: a skipped question records nothing, a direction is recorded as one for new code', () => {
  const batch = learnBatch();
  const result = buildResult(batch, { q1: { source: 'pick', choice: 1 } });
  assert.deepEqual([result.mode, result.round, result.answers[0].direction, result.answers[1].direction], ['learn', 1, true, undefined]);
  const { profile, edits } = applyAnswers(exampleProfile(), result, { date: DATE });
  assert.deepEqual(edits.map((e) => e.habitId), ['vue.props-declaration'], 'the two skipped questions stay open: no guesses');
  const habit = profile.habits.find((h) => h.id === 'vue.props-declaration');
  assert.deepEqual([habit.status, habit.choice], ['confirmed', 'runtime']);
  assert.match(habit.history.at(-1).detail, /chose "Props as a runtime object" over the best guess "Props typed with a TypeScript type", for new code; existing code stays as it is/);
  assert.equal(habit.history.at(-1).direction, true);
  assert.match(renderConventions(profile), /- \*\*Declare props with a runtime object: defineProps\(\{ \.\.\. \}\)\.\*\* \(confirmed by you for new code; existing code is mixed and stays as it is; high confidence\)/);
  assert.equal(profile.habits.find((h) => h.id === 'vue.v-model').status, 'silent');
});

// --- nobody to answer (FR-008) ---------------------------------------------------------------

test('cli: with nobody to answer, a learn round saves nothing and says so', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-nobody-'));
  cpSync(EXAMPLE, join(dir, '.codeprint'), { recursive: true });
  const run = (script, args, env = {}) => spawnSync('node', [join(SCRIPTS, script), ...args], { cwd: dir, encoding: 'utf8', env: { ...process.env, CODEPRINT_ANSWERS: '', ...env } });
  const profileBefore = readFileSync(join(dir, '.codeprint/profile.json'), 'utf8');

  assert.match(run('scorer.mjs', ['answerer']).stdout, /^Nobody can answer here/);
  assert.match(run('scorer.mjs', ['answerer'], { CODEPRINT_ANSWERS: 'answers.json' }).stdout, /^An answers file stands in for the developer: answers\.json/);

  const ask = run('scorer.mjs', ['ask', '--batch', '.codeprint/learn-batch.json', ...P, '--answers', 'guess', '--out', '.codeprint/tmp/learn-1-answers.json']);
  assert.equal(ask.status, 0, ask.stderr);
  assert.equal(JSON.parse(ask.stdout).status, 'unanswered');
  const apply = run('profile.mjs', ['apply', ...P, '--answers', '.codeprint/tmp/learn-1-answers.json', '--write']);
  assert.equal(apply.status, 0, apply.stderr);
  assert.match(apply.stdout, /^Nobody answered in this round, so nothing new was saved\..*\n\nSay this line to the developer[^\n]*\nD · Remember — 0 confirmed, 3 left open; see \.codeprint\/conventions\.md\n$/);
  assert.equal(readFileSync(join(dir, '.codeprint/profile.json'), 'utf8'), profileBefore, 'the profile is untouched');
  assert.ok(!existsSync(join(dir, '.codeprint/changes')) || readdirSync(join(dir, '.codeprint/changes')).length === 0, 'no change file');
});

test('cli: the question step refuses a learn round that asks a settled habit', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-refuse-'));
  const batch = learnBatch();
  batch.questions[1].habitId = 'vue.handler-naming';
  writeFileSync(join(dir, 'learn.json'), JSON.stringify(batch));
  const run = spawnSync('node', [join(SCRIPTS, 'scorer.mjs'), 'ask', '--batch', join(dir, 'learn.json'), '--profile', join(EXAMPLE, 'profile.json'), '--answers', 'guess'], { encoding: 'utf8', env: { ...process.env, CODEPRINT_ANSWERS: '' } });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /not a valid learn round:\n {2}- questions\[1\] \(vue\.handler-naming\): already settled/);
  const noProfile = spawnSync('node', [join(SCRIPTS, 'scorer.mjs'), 'ask', '--batch', join(EXAMPLE, 'learn-batch.json'), '--answers', 'guess'], { encoding: 'utf8', env: { ...process.env, CODEPRINT_ANSWERS: '' } });
  assert.match(noProfile.stderr, /a learn batch needs --profile/);
});

// --- the grader for learn sessions ----------------------------------------------------------

test('grader: a learn session that asks a habit before its prerequisite fails, the same order a round later passes', async () => {
  const { gradeLearn } = await import('../eval/score.mjs');
  const start = profileOf({ ...BASE, 'vue.state-library': {}, 'vue.store-style': {}, ...READ_DONE });
  const store = (style) => `import { defineStore } from 'pinia'\n\nexport const useMuted = defineStore('muted', ${style === 'setup' ? "() => {\n  const ids = ref<string[]>([])\n  return { ids }\n})" : "{\n  state: () => ({ ids: [] as string[] }),\n})"}`;
  const question = (habitId, options) => ({ id: 'q1', habitId, kind: 'pick', guess: 0, excerptFrom: 'src/stores/a.ts:1-9', title: 'Which do you want when this comes up?', why: 'Your repo has no example yet.', affects: 'Decides the next one.', traitRevealed: 'x', options });
  const library = question('vue.state-library', [{ label: 'Pinia', value: 'pinia', lang: 'ts', code: "import { defineStore } from 'pinia'\n\nexport const useA = defineStore('a', () => {\n  return {}\n})" }, { label: 'Vuex', value: 'vuex', lang: 'ts', code: "import { createStore } from 'vuex'\n\nexport const store = createStore({\n  state: () => ({}),\n})" }]);
  const styleQ = question('vue.store-style', [{ label: 'Setup', value: 'setup', lang: 'ts', code: store('setup') }, { label: 'Options', value: 'options', lang: 'ts', code: store('options') }]);
  const round = (n, q) => ({ feature: 'Learn', mode: 'learn', round: n, questions: [q] });
  const pickFirst = (batch) => buildResult(batch, { q1: { source: 'pick', choice: 0 } });

  const inOrder = gradeLearn({ start, rounds: [round(1, library), round(2, styleQ)].map((batch) => ({ batch, answers: pickFirst(batch) })) });
  assert.equal(inOrder.score, 100, JSON.stringify(inOrder.checks.filter((c) => !c.pass)));
  const tooEarly = gradeLearn({ start, rounds: [{ batch: round(1, styleQ), answers: null }] });
  assert.match(tooEarly.checks.find((c) => c.id === 'prerequisites-first').detail, /round 1 vue\.store-style waiting on vue\.state-library/);
});
