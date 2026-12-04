#!/usr/bin/env node
// With and without the learned rules, repeated, on a real project. Design: eval/README.md
// ("With and without the rules, repeated") and eval/ww/design.json.
//
//   node eval/ww.mjs run --learned <work dir of ww-learn> --condition with --task ww-1 --rep 1
//   node eval/ww.mjs                 the report: per condition and habit, from eval/runs/ww-*
//   node eval/ww.mjs --json          the same as JSON
//   --round ww2                      a later round (0.5.2): runs ww2-*, graded against ww2-learn
//
// `run` calls e2e.mjs with the condition's flags. The report grades every run against the
// frozen learned profile (eval/runs/ww-learn/codeprint/profile.json), whatever its condition,
// so "without" runs are held to the same yardstick they never saw.

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { gradeConformance, readTree } from './score.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const design = readJson(join(HERE, 'ww', 'design.json'));
const CONDITIONS = Object.keys(design.conditions);
const ROUNDS = ['ww', 'ww2'];
const checkRound = (round) => {
  if (!ROUNDS.includes(round)) throw new Error(`--round must be one of ${ROUNDS.join(', ')}`);
  return round;
};

/** The e2e.mjs arguments for one run. */
export function runArgs({ learned, condition, task, rep, work = '/tmp/claude-0/ww', round = 'ww' }) {
  checkRound(round);
  const LEARNED_PROFILE = `../${round}-learn/codeprint/profile.json`;
  if (!CONDITIONS.includes(condition)) throw new Error(`--condition must be one of ${CONDITIONS.join(', ')}`);
  if (!design.tasks[task]) throw new Error(`--task must be one of ${Object.keys(design.tasks).join(', ')}`);
  const name = `${round}-${task.replace(/^ww-/, '')}-${condition}-${rep}`;
  const extra = { condition, wwTask: task, repeat: Number(rep), profile: LEARNED_PROFILE, readChecks: true };
  return [
    join(HERE, 'e2e.mjs'), '--real', design.real, '--from', learned, '--share-modules', '--plain', '--probe',
    '--work', work, '--prompt', design.tasks[task], '--name', name, '--extra', JSON.stringify(extra),
    ...(condition === 'with' ? ['--claude-md', 'import'] : condition === 'files-only' ? ['--claude-md', 'none', '--baseline'] : ['--without-codeprint', '--baseline']),
  ];
}

/** Grade one run: for each habit in the design, followed, not followed, or not shown. */
export function gradeWw(dir, profile) {
  const run = readJson(join(dir, 'run.json'));
  const files = existsSync(join(dir, 'files')) ? readTree(join(dir, 'files')) : [];
  const graded = gradeConformance(files, profile, run.stack ?? {}, { readHabits: true });
  const verdicts = {};
  for (const id of Object.keys(design.habits)) {
    const learned = profile.habits.find((h) => h.id === id);
    if (!learned || learned.status !== 'confirmed') { verdicts[id] = 'not learned'; continue; }
    const h = graded.habits.find((x) => x.id === id);
    verdicts[id] = !h ? 'n/a' : h.ok ? 'yes' : 'no';
  }
  return {
    name: dir.split('/').pop(),
    condition: run.condition,
    task: run.wwTask,
    repeat: run.repeat,
    verdicts,
    probe: run.probe ? (run.probe.loaded ? 'quoted' : 'NONE') : null,
    openedCodeprint: run.openedCodeprint ?? null,
    checks: ['typecheck', 'lint', 'test'].map((k) => `${k} ${run.checks?.[k] ? (run.checks[k].ok ? 'ok' : 'FAILED') : '-'}`).join(', '),
    turns: run.stats?.turns ?? null,
    costUsd: run.stats?.costUsd ?? null,
    probeCostUsd: run.probe?.costUsd ?? null,
    files: files.map((f) => f.path),
  };
}

export function wwReport(root = HERE, round = 'ww') {
  checkRound(round);
  const runsDir = join(root, 'runs');
  const learnDir = join(runsDir, `${round}-learn`);
  if (!existsSync(join(learnDir, 'codeprint', 'profile.json'))) return null;
  const profile = readJson(join(learnDir, 'codeprint', 'profile.json'));
  const runs = readdirSync(runsDir).filter((n) => n.startsWith(`${round}-`) && /^\d/.test(n.slice(round.length + 1))).sort().map((n) => gradeWw(join(runsDir, n), profile));
  const against = Object.entries(design.habits).filter(([, h]) => h.class === 'against').map(([id]) => id);
  const cell = (list, ids) => {
    const shown = list.flatMap((r) => ids.map((id) => r.verdicts[id])).filter((v) => v === 'yes' || v === 'no');
    return { followed: shown.filter((v) => v === 'yes').length, applicable: shown.length };
  };
  const byCondition = Object.fromEntries(CONDITIONS.map((c) => {
    const list = runs.filter((r) => r.condition === c);
    const perHabit = Object.fromEntries(Object.keys(design.habits).map((id) => [id, cell(list, [id])]));
    // The spread: each run's share of the against-majority habits it shows, lowest and highest per task.
    const spread = Object.fromEntries(Object.keys(design.tasks).map((t) => {
      const shares = list.filter((r) => r.task === t).map((r) => cell([r], against)).filter((x) => x.applicable).map((x) => x.followed / x.applicable);
      return [t, shares.length ? [Math.min(...shares), Math.max(...shares)].map((x) => Math.round(x * 100)) : null];
    }));
    const sum = (k) => Math.round(list.reduce((a, r) => a + (r[k] ?? 0), 0) * 100) / 100;
    return [c, { runs: list.length, against: cell(list, against), perHabit, spread, costUsd: sum('costUsd'), probeCostUsd: sum('probeCostUsd'), turns: list.map((r) => r.turns), openedCodeprint: list.filter((r) => r.openedCodeprint).length, checksFailed: list.filter((r) => r.checks.includes('FAILED')).length }];
  }));
  return { design, against, runs, byCondition };
}

function table(rows) {
  const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
  return rows.map((r) => r.map((c, i) => String(c).padEnd(widths[i])).join('  ').trimEnd()).join('\n');
}

export function formatReport(result) {
  if (!result) return 'No ww-learn run recorded yet.\n';
  const out = [];
  const short = (id) => id.replace(/^vue\./, '');
  out.push('Per condition and habit: followed / runs whose new files show the habit (* = against the majority of the existing code)', '');
  out.push(table([
    ['habit', 'learned', ...CONDITIONS],
    ...Object.entries(design.habits).map(([id, h]) => [`${h.class === 'against' ? '*' : ' '} ${short(id)}`, h.learned, ...CONDITIONS.map((c) => { const x = result.byCondition[c].perHabit[id]; return `${x.followed}/${x.applicable}`; })]),
    ['* all against-majority', '', ...CONDITIONS.map((c) => { const x = result.byCondition[c].against; return `${x.followed}/${x.applicable}`; })],
  ]));
  out.push('', 'Spread across repeats (each run\'s share of the against-majority habits it shows, min-max %), cost, sessions that opened .codeprint/', '');
  out.push(table([
    ['condition', 'runs', ...Object.keys(design.tasks), 'cost $', 'probe $', 'turns', 'opened .codeprint', 'repo checks failed'],
    ...CONDITIONS.map((c) => { const b = result.byCondition[c]; return [c, b.runs, ...Object.keys(design.tasks).map((t) => (b.spread[t] ? `${b.spread[t][0]}-${b.spread[t][1]}` : '-')), b.costUsd, b.probeCostUsd, b.turns.join(' '), b.openedCodeprint, b.checksFailed]; }),
  ]));
  out.push('', 'Runs', '');
  out.push(table([
    ['run', 'probe', ...Object.keys(design.habits).map(short), 'opened', 'checks', 'turns', 'cost'],
    ...result.runs.map((r) => [r.name, r.probe ?? '-', ...Object.keys(design.habits).map((id) => r.verdicts[id]), r.openedCodeprint ?? '-', r.checks, r.turns ?? '-', r.costUsd?.toFixed(2) ?? '-']),
  ]));
  return `${out.join('\n')}\n`;
}

function main(argv) {
  if (argv[0] === 'run') {
    const { values } = parseArgs({ args: argv.slice(1), options: { learned: { type: 'string' }, condition: { type: 'string' }, task: { type: 'string' }, rep: { type: 'string' }, work: { type: 'string' }, round: { type: 'string' } } });
    if (!values.learned || !values.condition || !values.task || !values.rep) throw new Error('run needs --learned, --condition, --task and --rep');
    const run = spawnSync(process.execPath, runArgs(values), { stdio: 'inherit' });
    process.exitCode = run.status ?? 1;
    return;
  }
  const { values } = parseArgs({ args: argv, options: { json: { type: 'boolean', default: false }, round: { type: 'string', default: 'ww' } } });
  const result = wwReport(HERE, values.round);
  process.stdout.write(values.json ? `${JSON.stringify(result, null, 2)}\n` : formatReport(result));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`ww: ${e.message}\n`);
    process.exitCode = 1;
  }
}
