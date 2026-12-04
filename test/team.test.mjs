import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyAnswers, mergeScan, renderConventions } from '../skills/codeprint/scripts/profile-core.mjs';
import { mergeProfiles } from '../skills/codeprint/scripts/merge-profiles.mjs';

const CLI = fileURLToPath(new URL('../skills/codeprint/scripts/profile.mjs', import.meta.url));
const OPTIONS = [
  { id: 'a', label: 'Way A', rule: 'Do it way A.' },
  { id: 'b', label: 'Way B', rule: 'Do it way B.' },
];
const scan = (...ids) => ({ stack: 'vue', habits: ids.map((id) => ({ id, title: `Habit ${id}`, options: OPTIONS, counts: { a: 1, b: 1 }, examples: {} })) });
const base = () => mergeScan(null, scan('x', 'y'), '2026-12-01');
const pick = (profile, habitId, value, date, feature = 'F') =>
  applyAnswers(profile, { feature, answers: [{ id: `${habitId}-${value}`, habitId, source: 'pick', value }] }, { date }).profile;
const habit = (p, id) => p.habits.find((h) => h.id === id);

test('merge: each branch answered a different habit, both answers are kept', () => {
  const b = base();
  const { profile, disagreements } = mergeProfiles(b, pick(b, 'x', 'a', '2026-12-02'), pick(b, 'y', 'b', '2026-12-03'), { date: '2026-12-04' });
  assert.deepEqual([habit(profile, 'x').status, habit(profile, 'x').choice], ['confirmed', 'a']);
  assert.deepEqual([habit(profile, 'y').status, habit(profile, 'y').choice], ['confirmed', 'b']);
  assert.equal(disagreements.length, 0);
  assert.equal(profile.updated, '2026-12-03');
});

test('merge: the same answer on both branches merges cleanly and keeps both history entries', () => {
  const b = base();
  const { profile, disagreements } = mergeProfiles(b, pick(b, 'x', 'a', '2026-12-02', 'F1'), pick(b, 'x', 'a', '2026-12-03', 'F2'), { date: '2026-12-04' });
  assert.equal(disagreements.length, 0);
  assert.equal(habit(profile, 'x').status, 'confirmed');
  assert.deepEqual(habit(profile, 'x').history.filter((e) => e.source === 'pick').map((e) => e.feature), ['F1', 'F2']);
});

test('merge: different answers on two branches reopen the habit instead of one silently winning', () => {
  const b = base();
  const { profile, disagreements } = mergeProfiles(b, pick(b, 'x', 'a', '2026-12-02'), pick(b, 'x', 'b', '2026-12-03'), { date: '2026-12-04' });
  const h = habit(profile, 'x');
  assert.equal(h.status, 'split');
  assert.equal(h.choice, 'b', 'the more recent answer is the leaning');
  assert.ok(h.confidence <= 0.5);
  assert.equal(h.history.at(-1).source, 'merge');
  assert.deepEqual(disagreements.map((d) => [d.ours, d.theirs]), [['Way A', 'Way B']]);
  // It moves out of Rules into Tentative, so nobody's later sessions follow a rule the team never agreed on.
  const text = renderConventions(profile);
  assert.match(text.split('## Tentative')[1], /Do it way B\./);
  assert.doesNotMatch(text.split('## Tentative')[0], /Do it way/);
});

test('merge: an answer beats a scan on the other branch', () => {
  const b = base();
  const rescanned = mergeScan(b, { stack: 'vue', habits: [{ id: 'x', title: 'Habit x', options: OPTIONS, counts: { a: 1, b: 9 }, examples: {} }] }, '2026-12-03');
  const { profile } = mergeProfiles(b, pick(b, 'x', 'a', '2026-12-02'), rescanned, { date: '2026-12-04' });
  assert.equal(habit(profile, 'x').choice, 'a');
  assert.equal(habit(profile, 'x').status, 'confirmed');
});

test('merge: habits added on one side are kept; the CLAUDE.md yes from either side sticks', () => {
  const b = base();
  const ours = { ...b, claudeMdImport: 'added' };
  const theirs = mergeScan(b, scan('z'), '2026-12-03', { partial: true });
  const { profile } = mergeProfiles(b, ours, theirs, { date: '2026-12-04' });
  assert.deepEqual(profile.habits.map((h) => h.id).sort(), ['x', 'y', 'z']);
  assert.equal(profile.claudeMdImport, 'added');
});

// --- the real thing: git, two branches, a conflict, resolve, check ----------

const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const cli = (cwd, ...args) => spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: 'utf8' });
const write = (dir, profile) => {
  writeFileSync(join(dir, '.codeprint/profile.json'), `${JSON.stringify(profile, null, 2)}\n`);
  writeFileSync(join(dir, '.codeprint/conventions.md'), renderConventions(profile));
};

function repo() {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-team-'));
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'config', 'user.email', 'test@example.com');
  git(dir, 'config', 'user.name', 'Test');
  git(dir, 'config', 'commit.gpgsign', 'false');
  mkdirSync(join(dir, '.codeprint'));
  writeFileSync(join(dir, 'CLAUDE.md'), '# Project\n\n@.codeprint/conventions.md\n');
  write(dir, base());
  git(dir, 'add', '.');
  git(dir, 'commit', '-q', '-m', 'base');
  return dir;
}

test('resolve: a git conflict in .codeprint/ is merged, re-rendered and staged in one command', () => {
  const dir = repo();
  const b = base();
  git(dir, 'checkout', '-q', '-b', 'alice');
  write(dir, pick(pick(b, 'x', 'a', '2026-12-02'), 'y', 'a', '2026-12-02'));
  git(dir, 'commit', '-qam', 'alice answers');
  git(dir, 'checkout', '-q', 'main');
  git(dir, 'checkout', '-q', '-b', 'bob');
  write(dir, pick(b, 'x', 'b', '2026-12-03'));
  git(dir, 'commit', '-qam', 'bob answers');

  const merge = spawnSync('git', ['merge', '-q', 'alice'], { cwd: dir, encoding: 'utf8' });
  assert.notEqual(merge.status, 0, 'plain git cannot merge the two profiles');
  assert.equal(cli(dir, 'check', '--profile', '.codeprint/profile.json').status, 1);

  const r = cli(dir, 'resolve', '--profile', '.codeprint/profile.json', '--date', '2026-12-04');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /settled differently/);
  assert.equal(git(dir, 'diff', '--name-only', '--diff-filter=U').trim(), '', 'nothing left unmerged');
  git(dir, 'commit', '-q', '--no-edit');

  const merged = JSON.parse(readFileSync(join(dir, '.codeprint/profile.json'), 'utf8'));
  assert.equal(habit(merged, 'x').status, 'split', 'alice and bob disagreed on x');
  assert.deepEqual([habit(merged, 'y').status, habit(merged, 'y').choice], ['confirmed', 'a'], "alice's answer on y is kept");
  const ok = cli(dir, 'check', '--profile', '.codeprint/profile.json');
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /check: ok/);
});

test('check: a hand-edited conventions.md and a missing CLAUDE.md line both fail, with the fix', () => {
  const dir = repo();
  writeFileSync(join(dir, '.codeprint/conventions.md'), '# my own rules\n');
  writeFileSync(join(dir, 'CLAUDE.md'), '# Project\n');
  const r = cli(dir, 'check', '--profile', '.codeprint/profile.json');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /out of date/);
  assert.match(r.stderr, /render --profile/);
  assert.match(r.stderr, /@\.codeprint\/conventions\.md/);
});

test('merge driver: %A %O %B in, merged profile written to %A', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-driver-'));
  const b = base();
  const files = { O: b, A: pick(b, 'x', 'a', '2026-12-02'), B: pick(b, 'y', 'b', '2026-12-03') };
  for (const [k, p] of Object.entries(files)) writeFileSync(join(dir, k), JSON.stringify(p));
  const r = cli(dir, 'merge', '--profile', 'A', '--base', 'O', '--theirs', 'B', '--write', '--date', '2026-12-04');
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(readFileSync(join(dir, 'A'), 'utf8'));
  assert.equal(habit(out, 'x').choice, 'a');
  assert.equal(habit(out, 'y').choice, 'b');
});

test('merge: "not A" on one branch and "B" on the other agree; "A" against "not A" does not', () => {
  const b = base();
  const notA = (p, date) => applyAnswers(p, { feature: 'F', answers: [{ id: 'r', habitId: 'x', source: 'rate', value: 'a', rating: 1 }] }, { date }).profile;
  const r1 = mergeProfiles(b, notA(b, '2026-12-02'), pick(b, 'x', 'b', '2026-12-03'), { date: '2026-12-04' });
  assert.equal(r1.disagreements.length, 0);
  assert.equal(habit(r1.profile, 'x').status, 'confirmed');
  const r2 = mergeProfiles(b, notA(b, '2026-12-02'), pick(b, 'x', 'a', '2026-12-03'), { date: '2026-12-04' });
  assert.equal(r2.disagreements.length, 1);
});

test('a habit reopened by a merge says so in conventions.md, not "your code is mixed"', () => {
  const b = base();
  const { profile } = mergeProfiles(b, pick(b, 'x', 'a', '2026-12-02'), pick(b, 'x', 'b', '2026-12-03'), { date: '2026-12-04' });
  const text = renderConventions(profile);
  assert.match(text, /two branches answered this differently/);
  assert.doesNotMatch(text, /your code is mixed/);
});
