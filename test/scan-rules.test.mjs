// `scan` leaves the rules where the next session reads them: conventions.md, the
// one-line hint when habits are still open, and the CLAUDE.md line offered once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyAnswers, conventionsCounts, mergeScan, renderConventions, scanHint } from '../skills/codeprint/scripts/profile-core.mjs';

const SCRIPTS = fileURLToPath(new URL('../skills/codeprint/scripts/', import.meta.url));
const FIXTURES = fileURLToPath(new URL('../eval/fixtures/', import.meta.url));
const node = (cwd, script, ...args) => execFileSync('node', [join(SCRIPTS, script), ...args], { cwd, encoding: 'utf8' });
const P = ['--profile', '.codeprint/profile.json'];

const OPTIONS = [
  { id: 'a', label: 'Way A', rule: 'Do it way A.' },
  { id: 'b', label: 'Way B', rule: 'Do it way B.' },
];
const scanOf = (habits) => ({ stack: 'vue', habits: Object.entries(habits).map(([id, counts]) => ({ id, title: `How ${id} is done`, options: OPTIONS, counts, examples: {} })) });

/** A fixture copied to a temp dir and scanned the way the `scan` route does it. */
function scanned(fixture) {
  const dir = mkdtempSync(join(tmpdir(), `codeprint-scan-${fixture}-`));
  cpSync(join(FIXTURES, fixture), dir, { recursive: true, filter: (src) => !src.endsWith('expected.json') });
  node(dir, 'scan-vue.mjs', '.', '--out', '.codeprint/tmp/scan.json');
  node(dir, 'profile.mjs', 'merge-scan', ...P, '--scan', '.codeprint/tmp/scan.json', '--write');
  return dir;
}

test('scan route: render writes conventions.md from the scan alone and says what it saved', () => {
  const dir = scanned('admin-legacy');
  const out = node(dir, 'profile.mjs', 'render', ...P, '--out', '.codeprint/conventions.md', '--hint');
  assert.match(out, /^Saved \.codeprint\/conventions\.md: 16 rules, 0 tentative\.\n/);
  const text = readFileSync(join(dir, '.codeprint/conventions.md'), 'utf8');
  assert.match(text, /- \*\*Write components with the Options API\.\*\* \(from your code, 10 of 10 files; high confidence\)/);
  assert.match(text, /- \*\*Name event handlers handleX/);
  assert.match(text, /- \*\*Name component files in kebab-case/);
  // Only what the code settles is a rule; habits with too few examples are not in it.
  assert.doesNotMatch(text, /defineProps/);
  assert.equal(existsSync(join(dir, 'CLAUDE.md')), false, 'render never touches CLAUDE.md');
});

test('the hint: one fixed line when habits are open, nothing when the code settles everything', () => {
  const open = mergeScan(null, scanOf({ 'x.one': { a: 2, b: 2 }, 'x.two': { a: 1 }, 'x.three': { a: 5 } }), '2026-12-01');
  assert.equal(scanHint(open), '2 habits are still open (1 mixed, 1 with too few examples). To settle them now, run /codeprint:codeprint learn (about a minute); otherwise codeprint asks when a feature touches them.');
  assert.equal(scanHint(open, { isOpen: (h) => h.id !== 'x.two' }), '1 habit is still open (1 mixed). To settle it now, run /codeprint:codeprint learn (about a minute); otherwise codeprint asks when a feature touches it.');
  assert.equal(scanHint(mergeScan(null, scanOf({ 'x.three': { a: 5 } }), '2026-12-01')), null);

  const dir = scanned('shop-consistent');
  assert.doesNotMatch(node(dir, 'profile.mjs', 'render', ...P, '--out', '.codeprint/conventions.md'), /still open/, 'no hint without --hint');
  assert.match(node(dir, 'profile.mjs', 'render', ...P, '--out', '.codeprint/conventions.md', '--hint'), /\n2 habits are still open \(2 with too few examples\)\. To settle them now, run \/codeprint:codeprint learn/);
  // Habits the code makes moot (no defineProps with the Options API, no store style with Vuex) are not counted as open.
  const legacy = scanned('admin-legacy');
  assert.doesNotMatch(node(legacy, 'profile.mjs', 'render', ...P, '--out', '.codeprint/conventions.md', '--hint'), /still open/);
});

test('a repo that settles nothing says so plainly in conventions.md', () => {
  const profile = mergeScan(null, scanOf({ 'x.one': { a: 1 }, 'x.two': { a: 2, b: 2 } }), '2026-12-01');
  const text = renderConventions(profile);
  assert.match(text, /## Rules\n\nHow code is written in this repo\. Follow these\.\n\nNone yet\. The code does not show one clear way for any habit yet.*\/codeprint:codeprint learn/);
  assert.deepEqual(conventionsCounts(profile), { rules: 0, tentative: 1, avoid: 0 });
});

test('scanning again after answers keeps the confirmed rules; only the counts move', () => {
  const first = mergeScan(null, scanOf({ 'x.one': { a: 3, b: 3 } }), '2026-12-01');
  const { profile: answered } = applyAnswers(first, { feature: 'F', answers: [{ id: 'q1', habitId: 'x.one', source: 'pick', value: 'b' }] }, { date: '2026-12-01' });
  const again = mergeScan(answered, scanOf({ 'x.one': { a: 4, b: 3 } }), '2026-12-02');
  const habit = again.habits[0];
  assert.deepEqual([habit.status, habit.choice, habit.evidence.counts], ['confirmed', 'b', { a: 4, b: 3 }]);
  assert.match(renderConventions(again), /- \*\*Do it way B\.\*\* \(confirmed by you; high confidence\)/);
});

test('claude-md: asks once, adds the line once, and never asks again after a yes or a no', () => {
  const dir = scanned('notes-tiny');
  const claudeMd = join(dir, 'CLAUDE.md');
  const status = () => JSON.parse(readFileSync(join(dir, '.codeprint/profile.json'), 'utf8')).claudeMdImport;

  assert.match(node(dir, 'profile.mjs', 'claude-md', ...P), /^Ask once: add the line @\.codeprint\/conventions\.md to CLAUDE\.md \(it does not exist yet/);
  assert.equal(existsSync(claudeMd), false, 'asking changes nothing');
  assert.equal(status(), 'unasked');

  assert.match(node(dir, 'profile.mjs', 'claude-md', ...P, '--add'), /^Added @\.codeprint\/conventions\.md to CLAUDE\.md \(new file\)/);
  assert.equal(readFileSync(claudeMd, 'utf8'), '@.codeprint/conventions.md\n');
  assert.equal(status(), 'added');
  // A second yes (say, a second scan) does not add the line twice.
  assert.match(node(dir, 'profile.mjs', 'claude-md', ...P, '--add'), /already imports the rules; nothing changed/);
  assert.equal(readFileSync(claudeMd, 'utf8'), '@.codeprint/conventions.md\n');
  assert.match(node(dir, 'profile.mjs', 'claude-md', ...P), /already imports .*Do not ask/);

  const declined = scanned('notes-tiny');
  assert.match(execFileSync('node', [join(SCRIPTS, 'profile.mjs'), 'claude-md', ...P, '--decline'], { cwd: declined, encoding: 'utf8' }), /I will not ask again/);
  assert.match(execFileSync('node', [join(SCRIPTS, 'profile.mjs'), 'claude-md', ...P], { cwd: declined, encoding: 'utf8' }), /said no .*Do not ask again/);
  assert.equal(existsSync(join(declined, 'CLAUDE.md')), false);
});

test('claude-md: a CLAUDE.md that already has the line (written by hand) is left alone and nothing is asked', () => {
  const dir = scanned('notes-tiny');
  const original = '# Notes app\n\nUse pnpm.\n@./.codeprint/conventions.md\n';
  writeFileSync(join(dir, 'CLAUDE.md'), original);
  assert.match(node(dir, 'profile.mjs', 'claude-md', ...P), /already imports .*Do not ask/);
  node(dir, 'profile.mjs', 'claude-md', ...P, '--add');
  assert.equal(readFileSync(join(dir, 'CLAUDE.md'), 'utf8'), original);
});

test('claude-md: the line goes at the end of an existing CLAUDE.md, after a blank line, and nothing else changes', () => {
  const dir = scanned('notes-tiny');
  writeFileSync(join(dir, 'CLAUDE.md'), '# Notes app\n\nUse pnpm.');
  node(dir, 'profile.mjs', 'claude-md', ...P, '--add');
  assert.equal(readFileSync(join(dir, 'CLAUDE.md'), 'utf8'), '# Notes app\n\nUse pnpm.\n\n@.codeprint/conventions.md\n');
  assert.throws(() => execFileSync('node', [join(SCRIPTS, 'profile.mjs'), 'claude-md', ...P, '--add', '--decline'], { cwd: dir, stdio: 'pipe' }), /not both/);
  const empty = mkdtempSync(join(tmpdir(), 'codeprint-noprofile-'));
  mkdirSync(join(empty, '.codeprint'));
  assert.throws(() => execFileSync('node', [join(SCRIPTS, 'profile.mjs'), 'claude-md', ...P], { cwd: empty, stdio: 'pipe' }), /no profile at .*run merge-scan first/);
});
