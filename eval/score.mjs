#!/usr/bin/env node
// Scores codeprint's own skill. Deterministic: no model calls, no network.
//
//   node eval/score.mjs            a table
//   node eval/score.mjs --json     the same as one JSON object
//
// Three graders (weights in WEIGHTS below, explained in eval/README.md):
//   1. scan         does the stack's scanner (scan-vue, scan-node) read each fixture repo the way its expected.json says?
//   2. questions    does a batch the skill produced keep to the question rules?
//   3. conformance  does the code the skill produced follow the settled habits?
//
// Grader 1 needs nothing but the fixtures. Graders 2 and 3 score recorded runs
// in eval/runs/. Exit code 1 when scan accuracy on any stack's fixtures drops below MIN_SCAN, or when a
// calibration run (one that is meant to score low or high) lands on the wrong side.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validateBatch, DEFAULT_BUDGET, MAX_DIFFERING_SHARE, WHOLE_SHAPE, optionDifference } from '../skills/codeprint/scripts/batch.mjs';
import { applyAnswers, mergeScan } from '../skills/codeprint/scripts/profile-core.mjs';
import { habitGate, isMixed } from '../skills/codeprint/scripts/learn.mjs';
import { loadDeps, loadStackDeps } from '../skills/codeprint/scripts/stack-deps.mjs';
import { CATALOG, STACKS, detectStacks } from '../skills/codeprint/scripts/stacks.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
export const WEIGHTS = { scan: 40, questions: 30, conformance: 30 };
export const MIN_SCAN = 90;
const LOW = 50; // a run meant to score low must stay under this
const HIGH = 80; // a run meant to score high must reach this

// Words that belong to codeprint's insides and must not reach the developer.
export const JARGON = ['hypothesis', 'hypotheses', 'dimension', 'heuristic', 'confidence score', 'profile', 'eligible', 'schema', 'batch', 'enum', 'trait', 'habitid', 'frontier'];
// A reason cites evidence when it gives a count (in digits or words) or says there is none.
const EVIDENCE = /\d|\b(?:no|nothing|never|none|both)\b|\b(?:one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:of\b|[a-z]+s\b|example|file|component|composable|store|place)/i;
const ASKABLE = new Set(['split', 'silent', 'guessed', 'rejected']);
const SETTLED = new Set(['consistent', 'confirmed']);

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const percent = (part, whole) => (whole === 0 ? null : Math.round((part / whole) * 1000) / 10);
const mean = (numbers) => (numbers.length ? Math.round((numbers.reduce((a, b) => a + b, 0) / numbers.length) * 10) / 10 : null);

/** The stack a fixture is, as the skill would detect it: its first supported package (Vue when nothing is detected). */
export function fixtureStack(dir) {
  return STACKS[detectStacks(dir).find((p) => STACKS[p.stack])?.stack] ?? STACKS.vue;
}

/** The profile codeprint would hold for a fixture right after its first scan. */
export function fixtureProfile(dir) {
  return mergeScan(null, fixtureStack(dir).scan(dir), '2026-01-01');
}

// --- 1. scan accuracy ----------------------------------------------------------

/** The profile codeprint would hold for a real project right after its first scan, from the stored scan. */
export function realProfile(dir) {
  return mergeScan(null, readJson(join(dir, 'scan.json')), '2026-01-01');
}

/** Compare what the scan concludes about a repo with what it was built (fixture) or read (real project) to show. */
export function gradeScan(dir, profile = fixtureProfile(dir)) {
  const expected = readJson(join(dir, 'expected.json')).habits;
  const habits = Object.entries(expected).map(([id, want]) => {
    const habit = profile.habits.find((h) => h.id === id);
    const got = habit ? { status: habit.status, ...(habit.status === 'consistent' ? { choice: habit.choice } : {}) } : { status: 'missing' };
    const ok = got.status === want.status && (want.status !== 'consistent' || got.choice === want.choice);
    return { id, expected: want, got, ok, counts: habit?.evidence.counts ?? null };
  });
  return { habits, correct: habits.filter((h) => h.ok).length, total: habits.length };
}

/** Precision and recall per status, over every habit of every fixture. */
export function scanSummary(fixtures) {
  const all = fixtures.flatMap((f) => f.habits);
  const byStatus = {};
  for (const status of ['consistent', 'split', 'silent']) {
    const predicted = all.filter((h) => h.got.status === status);
    const actual = all.filter((h) => h.expected.status === status);
    byStatus[status] = {
      precision: percent(predicted.filter((h) => h.ok).length, predicted.length),
      recall: percent(actual.filter((h) => h.ok).length, actual.length),
      expected: actual.length,
    };
  }
  const habitIds = [...new Set(all.map((h) => h.id))].sort();
  const byHabit = Object.fromEntries(habitIds.map((id) => {
    const rows = all.filter((h) => h.id === id);
    return [id, `${rows.filter((h) => h.ok).length}/${rows.length}`];
  }));
  return { accuracy: percent(all.filter((h) => h.ok).length, all.length), correct: all.filter((h) => h.ok).length, total: all.length, byStatus, byHabit };
}

// --- 2. question discipline -----------------------------------------------------

// A whole word, not part of a file or identifier name: "use-follow-profile" and "batchSize" are code, not jargon.
const jargonIn = (text, word) => new RegExp(`(?<![\\w./-])${word}(?![\\w./-])`, 'i').test(text);
const shownText = (q) => [q.title, q.why, q.affects, q.traitRevealed, ...(q.options ?? []).flatMap((o) => [o.label, o.note])].filter((t) => typeof t === 'string');

// The same rule the batch validation applies, so a batch the question page accepts passes here too.
function oneThingDiffers(q) {
  if (q.kind !== 'pick') return true;
  const { differing, lines, share } = optionDifference(q.options.map((o) => o.code));
  return differing > 0 && (WHOLE_SHAPE.has(q.habitId) ? differing < lines : share <= MAX_DIFFERING_SHARE);
}

/**
 * Check a batch against the rules in reference/question-design.md.
 * @param {object} batch
 * @param {{ profile: object, touches: string[] }} context  what was known, and which habits the feature touches
 * @returns {{ score: number, checks: { id: string, pass: boolean, detail: string }[] }}
 */
export function gradeBatch(batch, { profile, touches }) {
  const questions = Array.isArray(batch?.questions) ? batch.questions.filter((q) => q && typeof q === 'object') : [];
  const valid = validateBatch(batch);
  const failing = (test) => questions.filter((q) => !test(q)).map((q) => q.id ?? '?');
  // With no questions there is nothing to pass: every per-question rule fails.
  const check = (id, bad, detail) => {
    if (questions.length === 0) return { id, pass: false, detail: 'no questions to check' };
    return { id, pass: bad.length === 0, detail: bad.length ? `${detail}: ${bad.join(', ')}` : 'ok' };
  };
  const statusOf = (habitId) => profile.habits.find((h) => h.id === habitId)?.status ?? 'silent';
  const budget = Number.isInteger(batch?.budget) ? batch.budget : DEFAULT_BUDGET;
  const seen = new Set();

  const checks = [
    { id: 'valid', pass: valid.ok, detail: valid.ok ? 'ok' : valid.errors[0] },
    { id: 'within-budget', pass: questions.length > 0 && questions.length <= budget, detail: `${questions.length} questions, budget ${budget}` },
    check('only-open-habits', failing((q) => ASKABLE.has(statusOf(q.habitId))), 'asks what the repo or the developer already answered'),
    check('only-touched-habits', failing((q) => touches.includes(q.habitId)), 'asks about something this feature does not touch'),
    check('no-repeats', failing((q) => !seen.has(q.habitId) && seen.add(q.habitId)), 'asks about the same habit twice'),
    check('says-why', failing((q) => typeof q.why === 'string' && EVIDENCE.test(q.why) && typeof q.affects === 'string' && q.affects.trim() !== ''), 'no reason with evidence, or no effect'),
    check('has-best-guess', failing((q) => Number.isInteger(q.guess ?? (q.kind === 'rate' ? 0 : undefined))), 'no pre-selected best guess'),
    check('one-thing-differs', failing((q) => Array.isArray(q.options) && q.options.every((o) => typeof o?.code === 'string') && oneThingDiffers(q)), 'options differ in more than one thing (or not at all)'),
    check('plain-language', failing((q) => !JARGON.some((word) => jargonIn(shownText(q).join(' '), word))), 'uses internal jargon'),
  ];
  return { score: percent(checks.filter((c) => c.pass).length, checks.length), checks };
}

// --- 2b. a learn session ---------------------------------------------------------------

/**
 * Check the rounds of a /codeprint:codeprint learn session: each round's questions
 * against what was known when that round was asked (the profile at the start, plus
 * the answers of the rounds before), and the dependency map.
 * @param {{ start: object, rounds: { batch: object, answers: object|null }[], deps?: object, repoFiles?: Set<string>|null }} session
 */
export function gradeLearn({ start, rounds, deps = start ? loadStackDeps(start) : loadDeps(), repoFiles = null }) {
  const asked = [];
  const bad = { budget: [], open: [], order: [], repeats: [], direction: [], excerpt: [], plain: [], valid: [] };
  let profile = start;
  let guessesRecorded = 0;
  rounds.forEach(({ batch, answers }, r) => {
    const questions = Array.isArray(batch?.questions) ? batch.questions : [];
    const at = (q) => `round ${r + 1} ${q.habitId}`;
    // A round recorded on a real project keeps no code (see e2e.mjs redactCode): check everything but the code.
    const checked = batch?.redacted ? validateBatch({ ...batch, questions: questions.map((q) => ({ ...q, options: (q.options ?? []).map((o, i) => ({ ...o, code: `// option ${i}\nconst a = 1\nconst b = 2\nconst c = 3\nconst d = ${i}` })) })) }) : validateBatch(batch);
    if (!checked.ok || batch.mode !== 'learn' || batch.round !== r + 1) bad.valid.push(`round ${r + 1}`);
    if (questions.length === 0 || questions.length > 5) bad.budget.push(`round ${r + 1}: ${questions.length} questions`);
    for (const q of questions) {
      const habit = profile.habits.find((h) => h.id === q.habitId);
      if (habit && SETTLED.has(habit.status)) bad.open.push(`${at(q)} was ${habit.status}`);
      const gate = habitGate(profile, deps, q.habitId, CATALOG);
      if (gate.state !== 'ready') bad.order.push(`${at(q)} ${gate.state}${gate.waitingOn.length ? ` on ${gate.waitingOn.join(', ')}` : ''}`);
      if (asked.includes(q.habitId)) bad.repeats.push(at(q));
      asked.push(q.habitId);
      if (Boolean(q.direction) !== isMixed(habit)) bad.direction.push(at(q));
      const from = typeof q.excerptFrom === 'string' ? q.excerptFrom.split(':')[0] : null;
      if (!from || (repoFiles && !repoFiles.has(from))) bad.excerpt.push(at(q));
      if (JARGON.some((word) => jargonIn(shownText(q).join(' '), word))) bad.plain.push(at(q));
    }
    if (answers) {
      const next = applyAnswers(profile, answers, { date: '2026-01-01' });
      guessesRecorded += next.edits.filter((e) => e.after.status === 'guessed').length;
      profile = next.profile;
    }
  });
  const check = (id, list, detail) => ({ id, pass: list.length === 0, detail: list.length ? `${detail}: ${list.join('; ')}` : 'ok' });
  const checks = [
    { id: 'rounds', pass: rounds.length >= 1 && rounds.length <= 3, detail: `${rounds.length} rounds` },
    check('valid', bad.valid, 'not a valid learn round'),
    check('at-most-five', bad.budget, 'outside 1-5 questions'),
    check('only-open-habits', bad.open, 'asks what the code or an earlier answer settles'),
    check('prerequisites-first', bad.order, 'asked before its prerequisite, or when the code decides it'),
    check('no-repeats', bad.repeats, 'asked twice in one session'),
    check('mixed-as-direction', bad.direction, 'direction set wrongly'),
    check('own-code', bad.excerpt, 'no excerpt from a file in the repo'),
    check('plain-language', bad.plain, 'uses internal jargon'),
    { id: 'no-guesses', pass: guessesRecorded === 0, detail: guessesRecorded ? `${guessesRecorded} guesses recorded` : 'ok' },
  ];
  return { score: percent(checks.filter((c) => c.pass).length, checks.length), checks, asked: asked.length, rounds: rounds.length };
}

/** The learn rounds a run recorded: learn-start.json, learn-<n>.json and learn-<n>-answers.json. */
function readLearn(dir) {
  if (!existsSync(join(dir, 'learn-start.json'))) return null;
  const rounds = [];
  for (let n = 1; existsSync(join(dir, `learn-${n}.json`)); n += 1) {
    const answers = join(dir, `learn-${n}-answers.json`);
    rounds.push({ batch: readJson(join(dir, `learn-${n}.json`)), answers: existsSync(answers) ? readJson(answers) : null });
  }
  return { start: readJson(join(dir, 'learn-start.json')), rounds };
}

function listFiles(dir, base = dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (['node_modules', '.git'].includes(e.name) ? [] : listFiles(join(dir, e.name), base)) : [relative(base, join(dir, e.name)).split(sep).join('/')]));
}

// --- 3. conformance ---------------------------------------------------------------

export function readTree(dir) {
  const files = [];
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else files.push({ path: relative(dir, full).split(sep).join('/'), src: readFileSync(full, 'utf8') });
    }
  };
  walk(dir);
  return files.sort((a, b) => a.path.localeCompare(b.path));
}

/**
 * File-level checks for habits the scanner leaves to reading, where the new files alone decide it.
 * Only composable-extraction for now: a new useX file means logic was extracted; a new component
 * that calls the network itself means it was kept inline. Both at once counts both.
 * @returns {{ id: string, counts: Record<string, number> }[]}
 */
export function readHabitCounts(files, stack) {
  // Vue only, for now: a Node.js run has no file-level check yet.
  const code = files.filter((f) => !/\.(spec|test)\.[jt]sx?$/.test(f.path));
  const extracted = code.some((f) => /\.(?:[jt]sx?|mjs)$/.test(f.path) && /^use[A-Z]/.test(f.path.split('/').pop()));
  const fetchesInline = STACKS.vue.scanFiles(code.filter((f) => f.path.endsWith('.vue')), stack).habits.find((h) => h.id === 'vue.fetch-location').counts.component > 0;
  return [{ id: 'vue.composable-extraction', counts: { inline: fetchesInline ? 1 : 0, extract: extracted ? 1 : 0 } }];
}

/**
 * Do new files follow the settled habits? Uses the scanner's own detectors on
 * the new files only, so it can only judge habits the scanner can count, plus,
 * with readHabits, the file-level checks in readHabitCounts.
 * @param {{ path: string, src: string }[]} files  the code the skill wrote
 * @param {object} profile  what was settled when it wrote them
 * @param {object} stack    readStack() of the repo
 * @param {{ readHabits?: boolean }} [options]
 */
export function gradeConformance(files, profile, stack, { readHabits = false } = {}) {
  const scanner = STACKS[profile.stack] ?? STACKS.vue;
  // Lines added to a file that was already there (addedLines) follow that file: whether it has a
  // default export is the file's, not the new code's, so those lines are not counted for it.
  const whole = files.filter((f) => !f.added);
  const fragments = files.filter((f) => f.added);
  const found = [...scanner.scanFiles(whole, stack).habits, ...(readHabits && scanner.id === 'vue' ? readHabitCounts(whole, stack) : [])];
  if (fragments.length) {
    for (const h of scanner.scanFiles(fragments, stack).habits.filter((h) => !FILE_SHAPE.has(h.id))) {
      const into = found.find((f) => f.id === h.id);
      if (!into) found.push(h);
      else for (const [option, n] of Object.entries(h.counts)) into.counts[option] = (into.counts[option] ?? 0) + n;
    }
  }
  const habits = [];
  for (const habit of profile.habits.filter((h) => SETTLED.has(h.status))) {
    const counts = found.find((f) => f.id === habit.id)?.counts;
    if (!counts) continue; // a habit only a person can judge
    const followed = counts[habit.choice] ?? 0;
    const against = Object.entries(counts).filter(([option, n]) => option !== habit.choice && n > 0).map(([option]) => option);
    if (followed === 0 && against.length === 0) continue; // the new code does not show this habit either way
    habits.push({ id: habit.id, expected: habit.choice, followed, against, ok: against.length === 0 });
  }
  return { score: percent(habits.filter((h) => h.ok).length, habits.length), habits };
}

/** Habits a file has as a whole: lines added to a file that is already there do not decide them. */
const FILE_SHAPE = new Set(['node.export-style']);

/**
 * The lines a run added to files it changed, one entry per file, from its changed.diff. On a real
 * project only a diff of a changed file is kept, and a Node.js feature mostly adds to files that are
 * already there (a route in the route file, a method in the repository), so without this most Node.js
 * runs would have no code to grade. The detectors see the added lines only, at the file's path.
 * @param {string} diff  `git diff --unified=0` output
 * @returns {{ path: string, src: string }[]}
 */
export function addedLines(diff) {
  const files = new Map();
  let path = null;
  for (const line of diff.split('\n')) {
    if (line.startsWith('+++ ')) {
      path = line === '+++ /dev/null' ? null : line.slice(4).replace(/^b\//, '');
      if (path && !files.has(path)) files.set(path, []);
    } else if (path && line.startsWith('+')) files.get(path).push(line.slice(1));
  }
  return [...files].filter(([, lines]) => lines.length).map(([p, lines]) => ({ path: p, src: `${lines.join('\n')}\n`, added: true }));
}

// --- recorded runs -------------------------------------------------------------------

/** Load one run folder and grade whatever it contains. */
export function gradeRun(dir, tasks) {
  const run = readJson(join(dir, 'run.json'));
  const task = run.task ? tasks.find((t) => t.id === run.task) : null;
  if (run.task && !task) throw new Error(`${dir}: unknown task "${run.task}"`);
  const fixture = task?.fixture ?? run.fixture ?? null;
  const fixtureDir = fixture ? join(HERE, 'fixtures', fixture) : null;
  // A real project's source is not in this repo: its stored scan stands in for it, and run.json carries its stack.
  // A project kept only for a walkthrough has no stored scan; its runs bring their own profile (run.profile).
  const real = task?.real ?? run.real ?? null;
  const realDir = real ? join(HERE, 'real', real) : null;

  // A run on a repo codeprint had already learned from (a second feature) brings the profile it started with.
  let profile = run.profile ? readJson(resolve(dir, run.profile)) : fixtureDir ? fixtureProfile(fixtureDir) : realDir && existsSync(join(realDir, 'scan.json')) ? realProfile(realDir) : null;
  const touches = task?.touches ?? run.touches ?? [];
  const batchPath = run.batch ? resolve(dir, run.batch) : join(dir, 'batch.json');
  const result = { name: dir.split(sep).pop(), task: run.task ?? null, real, handWritten: Boolean(run.handWritten), expect: run.expect ?? {}, note: run.note ?? '' };
  // A comparison run (for example a session without the CLAUDE.md line) is graded and shown, not counted.
  if (run.baseline) result.baseline = true;
  if (run.plain) result.plain = true;

  if (!profile && (existsSync(batchPath) || existsSync(join(dir, 'files')))) throw new Error(`${dir}: run.json needs a task, a fixture or a profile`);
  if (existsSync(batchPath)) result.questions = gradeBatch(readJson(batchPath), { profile, touches });
  const learn = readLearn(dir);
  if (learn) {
    // On a fixture, an excerpt must come from a file that is really there; a real project's source is not in this repo.
    result.learn = gradeLearn({ ...learn, repoFiles: fixtureDir ? new Set(listFiles(fixtureDir)) : null });
    result.asked = result.learn.asked;
  }
  if (profile && task) {
    // How much this run asked, against how much it could have: a run that never asks still scores well elsewhere.
    result.asked = result.questions ? readJson(batchPath).questions?.length ?? 0 : 0;
    result.open = touches.filter((id) => ASKABLE.has(profile.habits.find((h) => h.id === id)?.status ?? 'silent')).length;
  }
  if (!run.handWritten) result.model = run.model ?? null;
  // What eval/e2e.mjs saw when it ran the repo's own type check and tests after the run.
  if (run.checks) result.repoChecks = ['typecheck', 'lint', 'test'].filter((k) => run.checks[k]).map((k) => `${k} ${run.checks[k].ok ? 'ok' : 'FAILED'}`).join(', ') || null;
  // A Node.js run on a real project is graded on the files it added and the lines it added to the others.
  const diffPath = join(dir, 'changed.diff');
  const added = profile?.stack === 'node' && existsSync(diffPath) ? addedLines(readFileSync(diffPath, 'utf8')) : [];
  if (existsSync(join(dir, 'files')) || added.length) {
    // What the developer answered in this run counts as settled for the code that followed.
    profile = structuredClone(profile);
    for (const [habitId, choice] of Object.entries(run.confirmed ?? {})) {
      const habit = profile.habits.find((h) => h.id === habitId);
      if (habit) Object.assign(habit, { status: 'confirmed', choice });
    }
    result.conformance = gradeConformance([...(existsSync(join(dir, 'files')) ? readTree(join(dir, 'files')) : []), ...added], profile, fixtureDir ? fixtureStack(fixtureDir).readStack(fixtureDir) : run.stack ?? {}, { readHabits: Boolean(run.readChecks) });
  }

  result.calibration = Object.values(result.expect).includes('low');
  result.asExpected = Object.entries(result.expect).every(([grader, side]) => {
    const score = result[grader]?.score;
    return score !== undefined && score !== null && (side === 'low' ? score < LOW : score >= HIGH);
  });
  return result;
}

const folders = (dir) => (existsSync(dir) ? readdirSync(dir).filter((name) => statSync(join(dir, name)).isDirectory()).sort() : []);

/** Run everything under eval/. */
export function evaluate(root = HERE) {
  const fixtureNames = folders(join(root, 'fixtures'));
  const fixtures = fixtureNames.map((name) => ({ name, stack: fixtureStack(join(root, 'fixtures', name)).id, ...gradeScan(join(root, 'fixtures', name)) }));
  const scan = scanSummary(fixtures);
  // One row per stack, so one stack's fixtures cannot hide behind another's numbers.
  const scanByStack = Object.fromEntries(Object.keys(STACKS).filter((id) => fixtures.some((f) => f.stack === id)).map((id) => [id, scanSummary(fixtures.filter((f) => f.stack === id))]));
  // Real projects nobody tuned the scanner for: the number that says how it does on a repo like yours.
  const realNames = folders(join(root, 'real')).filter((name) => existsSync(join(root, 'real', name, 'scan.json')));
  const realProjects = realNames.map((name) => {
    const dir = join(root, 'real', name);
    const repo = readJson(join(dir, 'repo.json'));
    return { name, stack: readJson(join(dir, 'scan.json')).stack ?? 'vue', url: repo.url, commit: repo.commit, heldOut: Boolean(repo.heldOut), ...gradeScan(dir, realProfile(dir)) };
  });
  const realScan = realProjects.length ? scanSummary(realProjects) : null;
  const realScanByStack = Object.fromEntries(Object.keys(STACKS).filter((id) => realProjects.some((f) => f.stack === id)).map((id) => [id, scanSummary(realProjects.filter((f) => f.stack === id))]));

  const tasks = readdirSync(join(root, 'tasks')).filter((f) => f.endsWith('.json')).sort().map((f) => readJson(join(root, 'tasks', f)));
  const profiles = Object.fromEntries([
    ...fixtureNames.map((name) => [name, fixtureProfile(join(root, 'fixtures', name))]),
    ...realNames.map((name) => [`real:${name}`, realProfile(join(root, 'real', name))]),
  ]);
  for (const task of tasks) {
    const key = task.real ? `real:${task.real}` : task.fixture;
    if (!profiles[key]) throw new Error(`task ${task.id}: unknown ${task.real ? 'real project' : 'fixture'} "${task.real ?? task.fixture}"`);
    task.repo = task.real ?? task.fixture;
    // Which of the touched habits are still open: the most this task may be asked about.
    task.open = task.touches.filter((id) => ASKABLE.has(profiles[key].habits.find((h) => h.id === id)?.status ?? 'silent'));
  }

  const runs = folders(join(root, 'runs')).map((name) => gradeRun(join(root, 'runs', name), tasks));
  const counted = runs.filter((r) => !r.calibration && !r.baseline);
  const parts = {
    scan: scan.accuracy,
    // A learn session's rounds are question discipline too.
    questions: mean(counted.flatMap((r) => [r.questions?.score, r.learn?.score]).filter((x) => x !== undefined && x !== null)),
    conformance: mean(counted.filter((r) => r.conformance && r.conformance.score !== null).map((r) => r.conformance.score)),
  };
  // A grader with nothing to grade drops out and the others share its weight.
  const present = Object.keys(WEIGHTS).filter((k) => parts[k] !== null);
  const weight = present.reduce((sum, k) => sum + WEIGHTS[k], 0);
  const score = Math.round(present.reduce((sum, k) => sum + parts[k] * WEIGHTS[k], 0) / weight * 10) / 10;

  const failures = [];
  for (const [id, s] of Object.entries(scanByStack)) if (s.accuracy < MIN_SCAN) failures.push(`scan accuracy on the ${STACKS[id].name} fixtures, ${s.accuracy}, is below ${MIN_SCAN}`);
  for (const run of runs.filter((r) => !r.asExpected)) failures.push(`run "${run.name}" did not score as its run.json expects`);

  return { score, weights: WEIGHTS, parts, scan, scanByStack, fixtures, realScan, realScanByStack, realProjects, tasks, runs, modelRuns: runs.filter((r) => !r.handWritten).length, failures };
}

// --- output ----------------------------------------------------------------------------

function table(rows) {
  const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
  return rows.map((r) => r.map((cell, i) => String(cell).padEnd(widths[i])).join('  ').trimEnd()).join('\n');
}

const show = (n) => (n === null || n === undefined ? '-' : String(n));

export function report(result) {
  const out = [];
  out.push('1. Scan accuracy (scan-vue and scan-node against fixtures built to known conventions)', '');
  out.push(table([
    ['fixture', 'stack', 'correct', 'missed'],
    ...result.fixtures.map((f) => [f.name, f.stack, `${f.correct}/${f.total}`, f.habits.filter((h) => !h.ok).map((h) => `${h.id} (want ${h.expected.status}${h.expected.choice ? ` ${h.expected.choice}` : ''}, got ${h.got.status}${h.got.choice ? ` ${h.got.choice}` : ''})`).join('; ') || '-']),
  ]));
  out.push('', table([
    ['status', 'precision', 'recall', 'expected'],
    ...Object.entries(result.scan.byStatus).map(([status, s]) => [status, show(s.precision), show(s.recall), s.expected]),
  ]));
  out.push('', table([
    ['stack', 'accuracy', 'readings'],
    ...Object.entries(result.scanByStack).map(([id, s]) => [id, `${s.accuracy}%`, `${s.correct} of ${s.total}`]),
  ]));
  out.push('', `accuracy: ${result.scan.accuracy}% (${result.scan.correct} of ${result.scan.total} habit readings; each stack must stay at ${MIN_SCAN} or above on its own)`, '');

  if (result.realScan) {
    out.push('1b. Scan accuracy on real projects (expected.json written by hand from reading the code; not weighted)', '');
    out.push(table([
      ['project', 'stack', 'commit', 'correct', 'missed'],
      ...result.realProjects.map((f) => [`${f.name}${f.heldOut ? ' (held out)' : ''}`, f.stack, f.commit.slice(0, 7), `${f.correct}/${f.total}`, f.habits.filter((h) => !h.ok).map((h) => `${h.id} (want ${h.expected.status}${h.expected.choice ? ` ${h.expected.choice}` : ''}, got ${h.got.status}${h.got.choice ? ` ${h.got.choice}` : ''})`).join('; ') || '-']),
    ]));
    out.push('', table([
      ['stack', 'accuracy', 'readings'],
      ...Object.entries(result.realScanByStack).map(([id, s]) => [id, `${s.accuracy}%`, `${s.correct} of ${s.total}`]),
    ]));
    out.push('', `accuracy: ${result.realScan.accuracy}% (${result.realScan.correct} of ${result.realScan.total} habit readings, from the stored scans in eval/real/*/scan.json)`, '');
  }

  out.push('Tasks', '', table([
    ['task', 'repo', 'touches', 'still open (may be asked)'],
    ...result.tasks.map((t) => [t.id, t.repo, t.touches.length, t.open.join(', ') || 'nothing']),
  ]), '');

  out.push('2. Question discipline and 3. conformance (recorded runs in eval/runs)', '');
  out.push(table([
    ['run', 'kind', 'asked', 'repo checks', 'questions', 'conformance', 'notes'],
    ...result.runs.map((r) => [
      r.name,
      `${r.handWritten ? 'hand-written' : `recorded${r.model ? ` (${r.model})` : ''}`}${r.plain ? ', no plugin' : ''}${r.calibration ? ', calibration' : ''}${r.baseline ? ', baseline' : ''}`,
      r.open === undefined ? '-' : `${r.asked} (${r.open} open)`,
      r.repoChecks ?? '-',
      r.learn ? `${show(r.learn.score)} (learn, ${r.learn.rounds} rounds)` : show(r.questions?.score),
      show(r.conformance?.score),
      [
        ...(r.questions?.checks.filter((c) => !c.pass).map((c) => c.id) ?? []),
        ...(r.learn?.checks.filter((c) => !c.pass).map((c) => c.id) ?? []),
        ...(r.conformance?.habits.filter((h) => !h.ok).map((h) => `${h.id} used ${h.against.join('+')}`) ?? []),
      ].join('; ') || '-',
    ]),
  ]));
  out.push('');
  if (result.modelRuns === 0) out.push('Note: no run here was produced by a model. The hand-written runs only show that the graders tell good from bad.', '');
  else out.push(`${result.modelRuns} runs were recorded from real sessions (eval/e2e.mjs); the hand-written ones show that the graders tell good from bad. "asked" is the number of questions, with how many habits the task touches were still open; "repo checks" is the repo's own type check, lint (real projects only) and tests after the run.`, '');

  out.push(table([
    ['part', 'score', 'weight'],
    ['scan', show(result.parts.scan), WEIGHTS.scan],
    ['questions', show(result.parts.questions), WEIGHTS.questions],
    ['conformance', show(result.parts.conformance), WEIGHTS.conformance],
  ]));
  out.push('', `score: ${result.score} / 100 (calibration and baseline runs are checked but not counted)`);
  if (result.failures.length) out.push('', ...result.failures.map((f) => `FAIL: ${f}`));
  return `${out.join('\n')}\n`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = evaluate();
  process.stdout.write(process.argv.includes('--json') ? `${JSON.stringify(result, null, 2)}\n` : report(result));
  if (result.failures.length) process.exitCode = 1;
}
