import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  applyAnswers,
  answeredAs,
  applyEdits,
  editCap,
  learnedLines,
  mergeScan,
  planEdits,
  renderConventions,
  styleSummary,
} from '../skills/codeprint/scripts/profile-core.mjs';

const DATE = '2026-11-18';
const CLI = fileURLToPath(new URL('../skills/codeprint/scripts/profile.mjs', import.meta.url));
const example = (name) => fileURLToPath(new URL(`../examples/vue-demo/${name}`, import.meta.url));
const readExample = (name) => JSON.parse(readFileSync(example(name), 'utf8'));

const OPTIONS = [
  { id: 'a', label: 'Way A', rule: 'Do it way A.' },
  { id: 'b', label: 'Way B', rule: 'Do it way B.' },
];
const scanOf = (counts, id = 'x.habit') => ({
  stack: 'vue',
  habits: [{ id, title: 'How it is done', options: OPTIONS, counts, examples: { a: ['src/A.vue'], b: ['src/B.vue'] } }],
});
const profileOf = (counts) => mergeScan(null, scanOf(counts), DATE);
const habitOf = (profile, id = 'x.habit') => profile.habits.find((h) => h.id === id);
const state = (profile) => {
  const { status, choice, confidence } = habitOf(profile);
  return { status, choice, confidence };
};
const answer = (source, value, extra = {}) => ({ id: `${source}-${value}`, habitId: 'x.habit', source, value, ...extra });
const answered = (profile, ...answers) => applyAnswers(profile, { feature: 'Feature', answers }, { date: DATE });

// --- what a scan says ---------------------------------------------------------

test('scan: one clear winner is "consistent", and more files mean more confidence', () => {
  assert.deepEqual(state(profileOf({ a: 3, b: 0 })), { status: 'consistent', choice: 'a', confidence: 0.6 });
  assert.deepEqual(state(profileOf({ a: 12, b: 1 })), { status: 'consistent', choice: 'a', confidence: 0.8 });
  assert.deepEqual(state(profileOf({ a: 40, b: 0 })), { status: 'consistent', choice: 'a', confidence: 0.9 });
});

test('scan: a repo that does both is "split", leaning to the majority with low confidence', () => {
  assert.deepEqual(state(profileOf({ a: 9, b: 12 })), { status: 'split', choice: 'b', confidence: 0.29 });
});

test('scan: no examples, or fewer than three, is "silent"', () => {
  assert.deepEqual(state(profileOf({ a: 0, b: 0 })), { status: 'silent', choice: null, confidence: 0 });
  assert.deepEqual(state(profileOf({ a: 2, b: 0 })), { status: 'silent', choice: 'a', confidence: 0.2 });
});

test('scan: evidence keeps the counts and example files of the leading option', () => {
  const habit = habitOf(profileOf({ a: 2, b: 7 }));
  assert.deepEqual(habit.evidence, { counts: { a: 2, b: 7 }, examples: ['src/B.vue'] });
  assert.deepEqual(habit.history, [{ date: DATE, feature: null, source: 'scan', detail: '7 of 9 files use "Way B"' }]);
});

test('scan: never overrides what the developer confirmed', () => {
  const { profile } = answered(profileOf({ a: 9, b: 12 }), answer('pick', 'a'));
  const rescanned = mergeScan(profile, scanOf({ a: 9, b: 12 }), '2026-12-01');
  assert.deepEqual(state(rescanned), { status: 'confirmed', choice: 'a', confidence: 0.8 });
});

test('scan: new code against a confirmed habit lowers confidence, then reopens it', () => {
  const { profile } = answered(profileOf({ a: 9, b: 12 }), answer('pick', 'a'));
  const once = mergeScan(profile, scanOf({ a: 9, b: 14 }), '2026-12-01');
  assert.deepEqual(state(once), { status: 'confirmed', choice: 'a', confidence: 0.65 });
  const twice = mergeScan(once, scanOf({ a: 9, b: 17 }), '2026-12-08');
  assert.deepEqual(state(twice), { status: 'split', choice: 'a', confidence: 0.5 });
  assert.match(habitOf(twice).history.at(-1).detail, /3 new files go against "Way A"/);
});

test('scan: a best guess gives way once the repo is consistent', () => {
  const { profile } = answered(profileOf({ a: 0, b: 0 }), answer('guess', 'a'));
  assert.equal(state(profile).status, 'guessed');
  const later = mergeScan(profile, scanOf({ a: 0, b: 8 }), '2026-12-01');
  assert.deepEqual(state(later), { status: 'consistent', choice: 'b', confidence: 0.8 });
});

// --- what answers do ----------------------------------------------------------

test('a pick confirms the habit', () => {
  const { profile, edits } = answered(profileOf({ a: 9, b: 12 }), answer('pick', 'a'));
  assert.deepEqual(state(profile), { status: 'confirmed', choice: 'a', confidence: 0.8 });
  assert.deepEqual(habitOf(profile).history.at(-1), { date: DATE, feature: 'Feature', source: 'pick', detail: 'chose "Way A"' });
  assert.equal(edits[0].op, 'replace');
});

test('an unanswered question is recorded as guessed, never as confirmed', () => {
  const { profile, edits } = answered(profileOf({ a: 0, b: 0 }), answer('guess', 'b'));
  assert.deepEqual(state(profile), { status: 'guessed', choice: 'b', confidence: 0.3 });
  assert.equal(habitOf(profile).history.at(-1).source, 'guess');
  assert.equal(edits[0].op, 'add');
});

test('a guess never touches a habit that is already settled', () => {
  const settled = profileOf({ a: 20, b: 0 });
  const { profile, edits } = answered(settled, answer('guess', 'b'));
  assert.deepEqual(state(profile), state(settled));
  assert.deepEqual(edits, []);
});

test('writing your own and correcting in review weigh most', () => {
  const own = answered(profileOf({ a: 9, b: 12 }), { id: 'q1', habitId: 'x.habit', source: 'own', value: null, text: 'my code\n' });
  assert.deepEqual(state(own.profile), { status: 'confirmed', choice: 'own', confidence: 0.95 });
  assert.equal(habitOf(own.profile).history.at(-1).detail, 'my code');

  const guessed = answered(profileOf({ a: 0, b: 0 }), answer('guess', 'a')).profile;
  const review = answered(guessed, answer('review', 'b'));
  assert.deepEqual(state(review.profile), { status: 'confirmed', choice: 'b', confidence: 0.95 });
  assert.equal(habitOf(review.profile).history.at(-1).detail, 'corrected to "Way B"');
});

test('one contradicting answer demotes; it does not flip the choice', () => {
  const confirmed = answered(profileOf({ a: 9, b: 12 }), answer('pick', 'a')).profile;
  const { profile, edits } = answered(confirmed, answer('pick', 'b'));
  assert.deepEqual(state(profile), { status: 'confirmed', choice: 'a', confidence: 0.5 });
  assert.equal(edits.length, 1);
  assert.equal(edits[0].op, 'demote');
  assert.match(edits[0].reason, /chose "Way B"; goes against "Way A", confidence lowered/);
});

test('repeated contradiction reopens the habit, and only then can it flip', () => {
  let profile = answered(profileOf({ a: 9, b: 12 }), answer('pick', 'a')).profile;
  profile = answered(profile, answer('pick', 'b')).profile;
  profile = answered(profile, answer('pick', 'b')).profile;
  assert.deepEqual(state(profile), { status: 'split', choice: 'a', confidence: 0.2 });
  profile = answered(profile, answer('pick', 'b')).profile;
  assert.deepEqual(state(profile), { status: 'confirmed', choice: 'b', confidence: 0.8 });
});

test('agreeing again raises confidence, up to a ceiling', () => {
  let profile = profileOf({ a: 9, b: 12 });
  for (let i = 0; i < 6; i += 1) profile = answered(profile, answer('pick', 'a')).profile;
  assert.equal(state(profile).confidence, 0.95);
});

test('ratings: 4 confirms, 3 confirms weakly, 2 leaves it open, 1 rejects', () => {
  const start = profileOf({ a: 2, b: 0 });
  const rate = (rating) => state(answered(start, answer('rate', 'a', { rating })).profile);
  assert.deepEqual(rate(4), { status: 'confirmed', choice: 'a', confidence: 0.8 });
  assert.deepEqual(rate(3), { status: 'confirmed', choice: 'a', confidence: 0.65 });
  assert.deepEqual(rate(2), { status: 'split', choice: 'a', confidence: 0.2 });
  assert.deepEqual(rate(1), { status: 'rejected', choice: 'a', confidence: 0.8 });
  assert.equal(answered(start, answer('rate', 'a', { rating: 1 })).edits[0].op, 'delete');
});

test('an answer for a habit the profile has never seen creates it', () => {
  const { profile, edits } = applyAnswers(
    profileOf({ a: 5, b: 0 }),
    { feature: 'F', answers: [{ id: 'q9', habitId: 'x.new', trait: 'naming things', source: 'pick', value: 'short', label: 'Short names' }] },
    { date: DATE },
  );
  const habit = habitOf(profile, 'x.new');
  assert.equal(habit.title, 'naming things');
  assert.deepEqual(habit.options, [{ id: 'short', label: 'Short names' }]);
  assert.equal(habit.status, 'confirmed');
  assert.deepEqual([edits[0].op, edits[0].before, edits[0].title], ['add', null, 'naming things']);
});

test('applying answers does not change the profile passed in', () => {
  const before = profileOf({ a: 9, b: 12 });
  const copy = structuredClone(before);
  answered(before, answer('pick', 'a'));
  assert.deepEqual(before, copy);
});

// --- edits: small, cited, capped ----------------------------------------------

test('every planned edit cites the answer that caused it and records before and after', () => {
  const edits = planEdits(readExample('profile.json'), readExample('answers.json'));
  assert.deepEqual(edits.map((e) => [e.op, e.habitId, e.sourceAnswerId]), [
    ['replace', 'vue.props-declaration', 'q1'],
    ['replace', 'vue.composable-state', 'q2'],
    ['add', 'vue.loading-state', 'q3'],
    ['replace', 'vue.error-reporting', 'q4'],
  ]);
  assert.deepEqual(edits[0].before, { status: 'split', choice: 'type-based', confidence: 0.29 });
  assert.deepEqual(edits[0].after, { status: 'confirmed', choice: 'type-based', confidence: 0.8 });
  for (const edit of edits) assert.ok(edit.reason.length > 0);
});

test('an edit that cites no answer is rejected, and nothing is applied', () => {
  const profile = profileOf({ a: 9, b: 12 });
  const result = { feature: 'F', answers: [answer('pick', 'a')] };
  const [edit] = planEdits(profile, result);
  for (const sourceAnswerId of [undefined, 'made-up']) {
    assert.throws(() => applyEdits(profile, [{ ...edit, sourceAnswerId }], result, { date: DATE }), /rejected, it does not cite an answer or review correction/);
  }
  assert.throws(() => applyEdits(profile, [{ ...edit, reason: ' ' }], result, { date: DATE }), /rejected, it has no reason/);
  assert.equal(state(profile).status, 'split');
});

test('the number of edits per feature is capped at answers + 2', () => {
  const profile = profileOf({ a: 9, b: 12 });
  const result = { feature: 'F', answers: [answer('pick', 'a')] };
  assert.equal(editCap(result), 3);
  const extra = (n) => ({ op: 'add', habitId: `x.extra-${n}`, before: null, after: { status: 'confirmed', choice: 'a', confidence: 0.8 }, reason: 'follows from the same answer', sourceAnswerId: 'pick-a' });
  const edits = [...planEdits(profile, result), extra(1), extra(2)];
  assert.equal(applyEdits(profile, edits, result, { date: DATE }).habits.length, 3);
  assert.throws(() => applyEdits(profile, [...edits, extra(3)], result, { date: DATE }), /4 edits is over the cap of 3/);
  assert.throws(() => applyEdits(profile, edits, result, { date: DATE, cap: 1 }), /over the cap of 1/);
});

test('an edit made against an older profile, or a demote that is not one, is rejected', () => {
  const profile = profileOf({ a: 9, b: 12 });
  const result = { feature: 'F', answers: [answer('pick', 'a')] };
  const [edit] = planEdits(profile, result);
  const stale = { ...edit, before: { ...edit.before, confidence: 0.99 } };
  assert.throws(() => applyEdits(profile, [stale], result, { date: DATE }), /"before" does not match the profile/);
  assert.throws(() => applyEdits(profile, [{ ...edit, op: 'demote' }], result, { date: DATE }), /a demote keeps the choice and lowers confidence/);
  assert.throws(() => applyEdits(profile, [{ ...edit, op: 'rewrite' }], result, { date: DATE }), /op must be one of add, replace, delete, demote/);
});

test('"What I learned this time" says each change in plain words', () => {
  const { profile, edits } = applyAnswers(readExample('profile.json'), readExample('answers.json'), { date: DATE });
  assert.deepEqual(learnedLines(edits, profile), [
    'Now sure: declare props with a TypeScript type: defineProps<Props>().',
    'Now sure: in composables, keep state in separate refs and return them as a plain object.',
    'Best guess for now: track requests with an isLoading ref and an error ref. Not confirmed.',
    'Now sure: when a user action fails, catch the error, show a toast, and report it.',
  ]);
  const demoted = answered(answered(profileOf({ a: 9, b: 12 }), answer('pick', 'a')).profile, answer('pick', 'b'));
  assert.deepEqual(learnedLines(demoted.edits, demoted.profile), ['Less sure: do it way A. Your last answer went the other way.']);
  const dropped = answered(profileOf({ a: 2, b: 0 }), answer('rate', 'a', { rating: 1 }));
  assert.deepEqual(learnedLines(dropped.edits, dropped.profile), ['Dropped: how it is done, not "Way A".']);
});

// --- conventions.md ------------------------------------------------------------

test('render: rules, tentative guesses and rejected options land in their own sections', () => {
  let profile = mergeScan(null, { stack: 'vue', habits: [scanOf({ a: 20, b: 0 }, 'x.known').habits[0], scanOf({ a: 0, b: 0 }, 'x.guess').habits[0], scanOf({ a: 2, b: 0 }, 'x.not').habits[0]] }, DATE);
  profile = applyAnswers(profile, { feature: 'F', answers: [{ id: '1', habitId: 'x.guess', source: 'guess', value: 'b' }, { id: '2', habitId: 'x.not', source: 'rate', value: 'a', rating: 1 }] }, { date: DATE }).profile;
  const text = renderConventions(profile);
  const section = (name) => text.split(/^## /m).find((s) => s.startsWith(name));
  assert.match(section('Rules'), /- \*\*Do it way A\.\*\* \(from your code, 20 of 20 files; high confidence\)\n {2}See `src\/A\.vue`\./);
  assert.match(section('Tentative'), /- \*\*Do it way B\.\*\* \(best guess, not confirmed; low confidence\)/);
  assert.match(section('Avoid'), /- \*\*How it is done: not "Way A"\.\*\*/);
  assert.doesNotMatch(section('Rules'), /way B/);
});

test('render: a habit with an example from the developer\'s code shows it', () => {
  const profile = profileOf({ a: 20, b: 0 });
  habitOf(profile).example = { file: 'src/A.vue', lang: 'ts', code: 'const a = 1\n' };
  assert.match(renderConventions(profile), / {2}From `src\/A\.vue`:\n\n {2}```ts\n {2}const a = 1\n {2}```/);
});

test('render: the same profile always gives the same text, ordered by habit id', () => {
  const profile = readExample('profile-after.json');
  const text = renderConventions(profile);
  assert.equal(renderConventions(structuredClone(profile)), text);
  const shuffled = { ...profile, habits: [...profile.habits].reverse() };
  assert.equal(renderConventions(shuffled), text);
  assert.ok(text.indexOf('async/await') < text.indexOf('<script setup>'), 'vue.async-style sorts before vue.component-api');
});

test('render: one edit changes only the lines of that rule', () => {
  const before = readExample('profile-after.json');
  const result = { feature: 'Next feature', answers: [{ id: 'review-1', habitId: 'vue.loading-state', source: 'review', value: 'status' }] };
  const { profile: after, edits } = applyAnswers(before, result, { date: '2026-11-25' });
  assert.equal(edits.length, 1);

  const a = renderConventions(before).split('\n');
  const b = renderConventions(after).split('\n');
  const removed = a.filter((line) => !b.includes(line));
  const added = b.filter((line) => !a.includes(line));
  assert.deepEqual(removed, ['- **Track requests with an isLoading ref and an error ref.** (best guess, not confirmed; low confidence)']);
  assert.deepEqual(added, ["- **Track requests with a single status ref ('idle' | 'loading' | 'ready' | 'failed').** (confirmed by you; high confidence)"]);
});

test('the example conventions.md and changes.json are what the code produces', () => {
  const { profile, edits } = applyAnswers(readExample('profile.json'), readExample('answers.json'), { date: DATE });
  assert.deepEqual(profile, readExample('profile-after.json'));
  assert.deepEqual(readExample('changes.json').edits, edits);
  assert.equal(renderConventions(profile), readFileSync(example('conventions.md'), 'utf8'));
});

// --- side panel ------------------------------------------------------------------

test('styleSummary groups habits the way the UI shows them', () => {
  const summary = styleSummary(readExample('profile-after.json'));
  const find = (id) => summary.find((s) => s.habitId === id);
  assert.deepEqual(find('vue.component-api'), { habitId: 'vue.component-api', title: 'How components are written', group: 'known', choice: '<script setup>', confidence: 0.9, evidence: '21 of 21 files' });
  assert.deepEqual([find('vue.props-declaration').group, find('vue.props-declaration').evidence], ['confirmed', 'you confirmed my best guess']);
  assert.deepEqual([find('vue.loading-state').group, find('vue.loading-state').evidence], ['guessing', 'best guess, not confirmed']);
  assert.equal(find('vue.fetch-location').evidence, '4 vs 3 vs 1 files');
  assert.equal(find('vue.v-model').evidence, 'only 2 examples');
});

// --- command line ------------------------------------------------------------------

test('cli: apply --write saves the profile and a cited change file, and prints what was learned', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-'));
  const profilePath = join(dir, '.codeprint', 'profile.json');
  mkdirSync(join(dir, '.codeprint'));
  copyFileSync(example('profile.json'), profilePath);

  const run = () => execFileSync('node', [CLI, 'apply', '--profile', profilePath, '--answers', example('answers.json'), '--date', DATE, '--write'], { encoding: 'utf8' });
  const out = run();
  assert.match(out, /^What I learned this time\n- Now sure: declare props with a TypeScript type/);
  assert.match(out, /\nSay this line to the developer, word for word, as the first line of your next message \(they do not see tool output\):\nD · Remember — 3 confirmed, 1 still a guess; see \.codeprint\/conventions\.md\n$/);
  assert.match(out, /4 edit\(s\) saved to .*changes[\\/]2026-11-18-add-a-saved-filters-dropdown-to-the-orders-table\.json/);
  assert.deepEqual(JSON.parse(readFileSync(profilePath, 'utf8')), readExample('profile-after.json'));

  const changes = JSON.parse(readFileSync(join(dir, '.codeprint', 'changes', '2026-11-18-add-a-saved-filters-dropdown-to-the-orders-table.json'), 'utf8'));
  assert.deepEqual([changes.date, changes.cap, changes.edits.length, changes.learned.length], [DATE, 6, 4, 4]);

  // A second run the same day (say, a review) must not overwrite the first change file.
  run();
  assert.equal(readdirSync(join(dir, '.codeprint', 'changes')).length, 2);

  const rendered = execFileSync('node', [CLI, 'render', '--profile', profilePath], { encoding: 'utf8' });
  assert.match(rendered, /^# Code conventions\n/);
});

test('cli: a hand-written edit list goes through the same checks', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-'));
  const editsPath = join(dir, 'edits.json');
  const edits = planEdits(readExample('profile.json'), readExample('answers.json')).map((e) => ({ ...e, sourceAnswerId: 'nobody' }));
  writeFileSync(editsPath, JSON.stringify(edits));
  assert.throws(
    () => execFileSync('node', [CLI, 'apply', '--profile', example('profile.json'), '--answers', example('answers.json'), '--edits', editsPath], { stdio: 'pipe' }),
    /does not cite an answer or review correction/,
  );
});

test('cli: clear messages for missing or broken input', () => {
  const run = (...args) => {
    try {
      execFileSync('node', [CLI, ...args], { stdio: 'pipe' });
      return '';
    } catch (e) {
      return String(e.stderr);
    }
  };
  assert.match(run('render'), /--profile is required/);
  assert.match(run('render', '--profile', 'nope.json'), /cannot read profile file: nope\.json/);
  assert.match(run('apply', '--profile', 'nope.json', '--answers', 'x.json'), /no profile at nope\.json; run merge-scan first/);
  assert.match(run('frobnicate', '--profile', example('profile.json')), /unknown command "frobnicate"/);
});

test('a habit the scan does not count gets its title, options and rules from the catalog', async () => {
  const { CATALOG } = await import('../skills/codeprint/scripts/scan-vue.mjs');
  const result = { feature: 'Sync', answers: [{ id: 'q1', habitId: 'vue.loading-state', trait: 'tracking loading', source: 'guess', value: 'status', label: 'One status' }] };
  const edits = planEdits(profileOf({ a: 3 }), result, { catalog: CATALOG });
  assert.equal(edits[0].title, 'How loading and failure are tracked');
  assert.deepEqual(edits[0].options.map((o) => o.id), ['flags', 'status']);
  const profile = applyEdits(profileOf({ a: 3 }), edits, result, { date: DATE });
  assert.match(renderConventions(profile), /- \*\*Track a request with a single status value/);
  for (const habit of Object.values(CATALOG)) assert.ok(habit.title && habit.options.every((o) => o.id && o.label && o.rule), habit.title);
});

test('the catalog\'s rules for read habits name no parts a repo may not have', async () => {
  const { READ_HABITS } = await import('../skills/codeprint/scripts/scan-vue.mjs');
  const text = READ_HABITS.flatMap((h) => h.options.flatMap((o) => [o.label, o.rule])).join('\n');
  // An "isLoading ref and an error ref" rule put an error ref the repo never had into every later session.
  assert.doesNotMatch(text, /isLoading|error ref|and report it/);
  const loading = READ_HABITS.find((h) => h.id === 'vue.loading-state');
  assert.equal(loading.options.find((o) => o.id === 'flags').rule, 'Track whether a request is running with a boolean flag, not a single status value.');
});

test('cli: show lists every habit by what is known, with the ids a question needs; merge-scan --write prints it and ignores tmp/', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-show-'));
  const scan = join(dir, 'scan.json');
  writeFileSync(scan, JSON.stringify(scanOf({ a: 3, b: 3 })));
  const profile = join(dir, '.codeprint', 'profile.json');
  const printed = execFileSync('node', [CLI, 'merge-scan', '--profile', profile, '--scan', scan, '--write'], { encoding: 'utf8' });
  assert.match(printed, /Your code does both\. Ask only if the feature touches it\.\n- How it is done: Way A \(files: a 3, b 3\) \[x\.habit: a \| b\]/);
  assert.equal(readFileSync(join(dir, '.codeprint', '.gitignore'), 'utf8'), 'tmp/\n');
  assert.match(printed, /^Saved /);
  assert.match(printed, /\nSay this line to the developer[^\n]*\nA · Read — 0 habits settled, 1 mixed, 0 with too few examples\n$/);
  assert.ok(printed.includes(execFileSync('node', [CLI, 'show', '--profile', profile], { encoding: 'utf8' })), 'merge-scan prints what show prints');
});

test('cli: read records a habit Claude counted by reading, in the repo\'s own words, with the scan\'s thresholds', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-read-'));
  const scan = join(dir, 'scan.json');
  writeFileSync(scan, JSON.stringify(scanOf({ a: 3 })));
  const profile = join(dir, 'profile.json');
  execFileSync('node', [CLI, 'merge-scan', '--profile', profile, '--scan', scan, '--write', '--date', DATE]);
  const printed = execFileSync('node', [CLI, 'read', '--profile', profile, '--habit', 'vue.loading-state', '--counts', 'flags=3,status=0', '--rule', 'Track a request with a boolean ref named loading', '--examples', 'src/useA.ts,src/useB.ts', '--write', '--date', '2026-11-20'], { encoding: 'utf8' });
  assert.match(printed, /How loading and failure are tracked: A boolean loading flag \(3 of 3 files\) \[vue\.loading-state: flags \| status\]/);
  const saved = JSON.parse(readFileSync(profile, 'utf8'));
  const habit = saved.habits.find((h) => h.id === 'vue.loading-state');
  assert.deepEqual([habit.status, habit.choice, habit.evidence.examples], ['consistent', 'flags', ['src/useA.ts', 'src/useB.ts']]);
  assert.equal(saved.scannedAt, DATE, 'reading one habit is not a scan of the repo');
  // The rule is the repo's wording, ended with a full stop; the other option keeps the catalog's.
  assert.equal(habit.options.find((o) => o.id === 'flags').rule, 'Track a request with a boolean ref named loading.');
  assert.match(habit.options.find((o) => o.id === 'status').rule, /^Track a request with a single status value/);
  const conventions = renderConventions(saved);
  assert.match(conventions, /- \*\*Track a request with a boolean ref named loading\.\*\* \(from your code, 3 of 3 files; medium confidence\)/);
  assert.doesNotMatch(conventions, /error ref|isLoading/);
  assert.throws(() => execFileSync('node', [CLI, 'read', '--profile', profile, '--habit', 'vue.loading-state', '--counts', 'flag=3', '--rule', 'x'], { stdio: 'pipe' }), /flag is not an option of vue\.loading-state/);
});

test('cli: read refuses a read habit the files show without the repo\'s own wording, and an over-long one', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-read-rule-'));
  const scan = join(dir, 'scan.json');
  writeFileSync(scan, JSON.stringify(scanOf({ a: 3 })));
  const profile = join(dir, 'profile.json');
  execFileSync('node', [CLI, 'merge-scan', '--profile', profile, '--scan', scan, '--write', '--date', DATE]);
  const before = readFileSync(profile, 'utf8');
  const read = (...args) => execFileSync('node', [CLI, 'read', '--profile', profile, '--habit', 'vue.loading-state', ...args, '--write'], { stdio: 'pipe', encoding: 'utf8' });
  assert.throws(() => read('--counts', 'flags=4'), /--rule is required for vue\.loading-state: the rule for "flags" in this repo's own words, saying no more than the files you read show/);
  assert.throws(() => read('--counts', 'flags=4', '--rule', 'x'.repeat(201)), /one sentence on one line, at most 200 characters/);
  assert.equal(readFileSync(profile, 'utf8'), before, 'a refused read changes nothing');
  // Nothing found: there is no rule to word, so none is needed.
  read('--counts', 'flags=0,status=0');
  assert.equal(JSON.parse(readFileSync(profile, 'utf8')).habits.find((h) => h.id === 'vue.loading-state').status, 'silent');
  // A habit outside the catalog may go without one.
  execFileSync('node', [CLI, 'read', '--profile', profile, '--habit', 'x.other', '--counts', 'yes=3', '--write'], { stdio: 'pipe' });
});

test('cli: example copies a few lines of the developer\'s code under a habit, and refuses long ones', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-example-'));
  const scan = join(dir, 'scan.json');
  writeFileSync(scan, JSON.stringify(scanOf({ a: 3 })));
  const profile = join(dir, 'profile.json');
  execFileSync('node', [CLI, 'merge-scan', '--profile', profile, '--scan', scan, '--write']);
  const source = join(dir, 'A.vue');
  writeFileSync(source, '<script setup>\n  function onSave() {\n    save()\n  }\n</script>\n');
  execFileSync('node', [CLI, 'example', '--profile', profile, '--habit', 'x.habit', '--file', source, '--lines', '2-4', '--write']);
  const habit = JSON.parse(readFileSync(profile, 'utf8')).habits[0];
  assert.deepEqual(habit.example, { file: source.replace(/\\/g, '/'), lang: 'vue', code: 'function onSave() {\n  save()\n}' });
  assert.throws(() => execFileSync('node', [CLI, 'example', '--profile', profile, '--habit', 'x.habit', '--file', source, '--lines', '1-9'], { stdio: 'pipe' }), /8 lines or fewer/);
});

test('cli: --own says which option a written-out answer amounts to, without editing answers.json', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-own-'));
  const scan = join(dir, 'scan.json');
  writeFileSync(scan, JSON.stringify(scanOf({ a: 2, b: 2 })));
  const profile = join(dir, 'profile.json');
  execFileSync('node', [CLI, 'merge-scan', '--profile', profile, '--scan', scan, '--write']);
  const answers = join(dir, 'answers.json');
  writeFileSync(answers, JSON.stringify({ feature: 'F', answers: [{ id: 'q1', habitId: 'x.habit', source: 'own', value: null, label: 'Your own version', text: 'doItWayB()' }] }));
  execFileSync('node', [CLI, 'apply', '--profile', profile, '--answers', answers, '--own', 'q1=b', '--write']);
  const habit = JSON.parse(readFileSync(profile, 'utf8')).habits[0];
  assert.deepEqual([habit.status, habit.choice, habit.confidence], ['confirmed', 'b', 0.95]);
  assert.throws(() => execFileSync('node', [CLI, 'apply', '--profile', profile, '--answers', answers, '--own', 'q9=b'], { stdio: 'pipe' }), /--own: "q9=b" should be/);
});

test('cli: run from a subfolder of the repo, the scripts say so instead of writing in the wrong place', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-root-'));
  mkdirSync(join(dir, '.codeprint'));
  mkdirSync(join(dir, 'src'));
  writeFileSync(join(dir, 'package.json'), '{}');
  const fail = (args) => {
    try {
      execFileSync('node', args, { cwd: join(dir, 'src'), stdio: 'pipe' });
      return '';
    } catch (e) {
      return String(e.stderr);
    }
  };
  assert.match(fail([CLI, 'show', '--profile', '.codeprint/profile.json']), /\.codeprint\/ is in .*, not here .*run from the repo root/);
  assert.match(fail([fileURLToPath(new URL('../skills/codeprint/scripts/scan-vue.mjs', import.meta.url)), '.']), /is inside the repo at .*; run from the repo root/);
});

test('cli: open lists the open habits the planned files touch, ranked, filled up to the budget', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-open-'));
  const profilePath = join(dir, 'profile.json');
  copyFileSync(example('profile.json'), profilePath);
  const out = execFileSync('node', [CLI, 'open', '--profile', profilePath, '--files', 'src/components/SavedFilters.vue,src/composables/useSavedFilters.ts,src/components/SavedFilters.spec.ts', '--feature', 'Add a saved-filters dropdown that loads filters from the server'], { encoding: 'utf8' });
  // The example profile has read habits nobody has read: no B line until they are recorded.
  assert.match(out, /No B line yet/);
  assert.doesNotMatch(out, /B · Ask —/);
  const asked = [...out.matchAll(/^\d\. (vue\.[a-z-]+):/gm)].map((m) => m[1]);
  assert.ok(asked.length >= 1 && asked.length <= 5, out);
  assert.ok(!asked.includes('vue.vfor-key') && !asked.includes('vue.import-style'), 'never asks what is never worth a question');
  // Ranked: shape before surface.
  if (asked.includes('vue.handler-naming')) assert.equal(asked.at(-1), 'vue.handler-naming');
});

test('show says how a habit was settled: a confirmed guess, a choice against it, a review change, a corrected guess', () => {
  const start = profileOf({ a: 0, b: 0 });
  const guess = { value: 'a', choice: 0, label: 'Way A' };
  // Picked the pre-selected best guess: confirmed, not "chosen", and never a guess.
  const confirmed = answered(start, answer('pick', 'a', { guess })).profile;
  assert.equal(answeredAs(habitOf(confirmed)), 'you confirmed my best guess');
  // Picked the other option.
  const against = answered(start, answer('pick', 'b', { guess })).profile;
  assert.equal(answeredAs(habitOf(against)), 'you chose this over my best guess');
  // A review that changes an answer the developer gave: it was their answer, not a guess (the guide run said "corrected my earlier guess").
  const reviewed = answered(confirmed, answer('review', 'b')).profile;
  assert.equal(answeredAs(habitOf(reviewed)), 'you changed this in review; you had chosen "Way A" before');
  assert.match(execShow(reviewed), /Way B \(you changed this in review; you had chosen "Way A" before\)/);
  assert.doesNotMatch(execShow(reviewed), /guess/);
  // A review that changes a real guess.
  const guessedOnly = answered(start, answer('guess', 'a')).profile;
  assert.equal(habitOf(guessedOnly).status, 'guessed');
  assert.equal(answeredAs(habitOf(answered(guessedOnly, answer('review', 'b')).profile)), 'you corrected my best guess, "Way A", in review');
  // A review that keeps the choice.
  assert.equal(answeredAs(habitOf(answered(confirmed, answer('review', 'a')).profile)), 'you confirmed this in review');
  // A profile written before 0.5.2 has no "was" on the review entry: read it from the history.
  const old = structuredClone(reviewed);
  delete habitOf(old).history.at(-1).was;
  habitOf(old).history[habitOf(old).history.length - 2].detail = 'chose "Way A"';
  assert.equal(answeredAs(habitOf(old)), 'you changed this in review; you had chosen "Way A" before');
});

function execShow(profile) {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-show-'));
  writeFileSync(join(dir, 'profile.json'), JSON.stringify(profile));
  return execFileSync('node', [CLI, 'show', '--profile', join(dir, 'profile.json')], { cwd: dir, encoding: 'utf8' });
}

test('cli: show --stage and render --stage give the A and D lines when no scan and no question were needed', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-stage-'));
  const profilePath = join(dir, 'profile.json');
  copyFileSync(example('profile-after.json'), profilePath);
  const show = execFileSync('node', [CLI, 'show', '--profile', profilePath, '--stage'], { encoding: 'utf8' });
  assert.match(show, /\nSay this line to the developer[^\n]*\nA · Read — using what I learned on \d{4}-\d\d-\d\d: \d+ settled \(\d+ from your code, \d+ you confirmed\), \d+ mixed, \d+ with too few examples(, \d+ still a guess)?\n$/);
  assert.doesNotMatch(execFileSync('node', [CLI, 'show', '--profile', profilePath], { encoding: 'utf8' }), /Say this line/, 'plain show, as for /codeprint:codeprint profile, has no stage line');
  const render = execFileSync('node', [CLI, 'render', '--profile', profilePath, '--out', join(dir, 'conventions.md'), '--stage'], { encoding: 'utf8' });
  assert.match(render, /\nSay this line to the developer[^\n]*\nD · Remember — no questions this time; \d+ rules?( and \d+ tentative)? in \.codeprint\/conventions\.md\n$/);
});

test('cli: after a review changes a rule, apply says how to find the old code, and uses lists every file written the old way', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-uses-'));
  mkdirSync(join(dir, '.codeprint'));
  mkdirSync(join(dir, 'src', 'views', 'components'), { recursive: true });
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ dependencies: { vue: '^3.4.0' } }));
  // The guide run's miss: a named model (update:currentPage) in a shared component.
  writeFileSync(join(dir, 'src', 'views', 'components', 'Pagination.vue'), '<template><el-pagination v-model:current-page="page" /></template>\n<script setup lang="ts">\nconst emits = defineEmits<{ (e: "update:currentPage", page: number): void }>();\n</script>\n');
  writeFileSync(join(dir, 'src', 'Other.vue'), '<template><div /></template>\n<script setup lang="ts">\nconst model = defineModel<string>();\n</script>\n');
  const profilePath = join(dir, '.codeprint', 'profile.json');
  const learned = answered(mergeScan(null, { stack: 'vue', habits: [] }, DATE), { id: 'q1', habitId: 'vue.v-model', source: 'pick', value: 'prop-emit', label: 'modelValue prop + update event' }).profile;
  writeFileSync(profilePath, JSON.stringify(learned));
  writeFileSync(join(dir, 'answers.json'), JSON.stringify({ feature: 'Review', answers: [{ id: 'review-1', habitId: 'vue.v-model', source: 'review', value: 'define-model' }] }));
  const run = (...args) => execFileSync('node', [CLI, ...args], { cwd: dir, encoding: 'utf8' });
  const applied = run('apply', '--profile', '.codeprint/profile.json', '--answers', 'answers.json', '--write');
  assert.match(applied, /Find it before you say anything about it: node <skill>\/scripts\/profile\.mjs uses --profile \.codeprint\/profile\.json --habit vue\.v-model --option prop-emit/);
  const uses = run('uses', '--profile', '.codeprint/profile.json', '--habit', 'vue.v-model', '--option', 'prop-emit');
  assert.match(uses, /^1 file uses "modelValue prop \+ update event", by the scanner's count over all 2 files:\n- src\/views\/components\/Pagination\.vue\n/);
  assert.match(uses, /Also search the code yourself \(Grep\)/);
  assert.match(uses, /Change nothing unless they say yes\./);
  assert.match(run('uses', '--profile', '.codeprint/profile.json', '--habit', 'vue.v-model', '--option', 'define-model'), /^1 file uses "defineModel\(\)"/);
  // A review that keeps the rule points at nothing.
  writeFileSync(join(dir, 'keep.json'), JSON.stringify({ feature: 'Review', answers: [{ id: 'review-1', habitId: 'vue.v-model', source: 'review', value: 'define-model' }] }));
  assert.doesNotMatch(run('apply', '--profile', '.codeprint/profile.json', '--answers', 'keep.json', '--write'), /profile\.mjs uses/);
  assert.throws(() => execFileSync('node', [CLI, 'uses', '--profile', '.codeprint/profile.json', '--habit', 'vue.v-model', '--option', 'nope'], { cwd: dir, stdio: 'pipe' }), /not an option of vue\.v-model/);
});

test('a rule for new code says "mixed" only when the code shows more than one way', () => {
  // The 0.5.2 guide review marked its v-model correction as for new code; the repo had one file, the other way.
  const oneWay = answered(profileOf({ a: 1, b: 0 }), answer('review', 'b', { direction: true })).profile;
  assert.match(renderConventions(oneWay), /\*\*Do it way B\.\*\* \(confirmed by you for new code; existing code stays as it is; high confidence\)/);
  const mixed = answered(profileOf({ a: 3, b: 3 }), answer('pick', 'b', { direction: true })).profile;
  assert.match(renderConventions(mixed), /\(confirmed by you for new code; existing code is mixed and stays as it is;/);
});
