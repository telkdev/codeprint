// Golden outputs for the Vue stack: what the scanner and the profile commands print
// for every Vue fixture. They were captured before Node.js became a second stack, and
// test/golden.test.mjs checks that every one is still printed byte for byte, so
// "Vue behaves as before" is checked, not assumed.
//
//   node test/golden.mjs --write    capture again (only when a Vue change is meant)

import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const SCRIPTS = join(ROOT, 'skills/codeprint/scripts');
export const GOLDEN_DIR = join(ROOT, 'test/fixtures/golden-vue');
const DATE = '2026-01-01';

/** The Vue repos: the eval fixtures and the scanner's own test fixture. */
export const VUE_FIXTURES = [
  ...['admin-legacy', 'dashboard-split', 'notes-tiny', 'shop-consistent'].map((name) => ({ name, dir: join(ROOT, 'eval/fixtures', name) })),
  { name: 'vue-app', dir: join(ROOT, 'test/fixtures/vue-app') },
];

// One plan per repo for `open`: a component, a store, a composable, an API module and a test.
const PLAN = 'src/components/WishList.vue,src/stores/wishlist.ts,src/composables/useWishlist.ts,src/api/wishlist.ts,src/components/WishList.spec.ts';

async function node(script, args, cwd) {
  try {
    const { stdout, stderr } = await run(process.execPath, [join(SCRIPTS, script), ...args], { cwd, maxBuffer: 64 * 1024 * 1024 });
    return stdout + (stderr ? `\n[stderr]\n${stderr}` : '');
  } catch (e) {
    return `${e.stdout ?? ''}\n[exit ${e.code}]\n${e.stderr ?? ''}`;
  }
}

/** Every output for one fixture, keyed by the command that printed it. */
export async function captureFixture({ name, dir }) {
  const tmp = mkdtempSync(join(tmpdir(), `codeprint-golden-${name}-`));
  const clean = (text) => text.split(tmp).join('<tmp>');
  const profile = join(tmp, 'profile.json');
  const scan = join(tmp, 'tmp', 'scan.json');
  const out = {};
  try {
    await node('scan-vue.mjs', ['.', '--out', scan], dir);
    out.scan = readFileSync(scan, 'utf8');
    out['merge-scan'] = clean(await node('profile.mjs', ['merge-scan', '--profile', profile, '--scan', scan, '--write', '--date', DATE], dir));
    out.profile = readFileSync(profile, 'utf8');
    out.show = await node('profile.mjs', ['show', '--profile', profile, '--stage'], dir);
    out.render = await node('profile.mjs', ['render', '--profile', profile], dir);
    out['render-hint'] = clean(await node('profile.mjs', ['render', '--profile', profile, '--out', join(tmp, 'conventions.md'), '--hint', '--stage'], dir));
    const tasks = existsSync(join(ROOT, 'eval/tasks')) ? (await import('node:fs')).readdirSync(join(ROOT, 'eval/tasks')).filter((f) => f.endsWith('.json')).sort()
      .map((f) => JSON.parse(readFileSync(join(ROOT, 'eval/tasks', f), 'utf8'))).filter((t) => t.fixture === name) : [];
    const plans = tasks.length ? tasks.map((t) => [t.id, t.prompt]) : [['plan', 'Load the saved items from the server and list them in a form']];
    for (const [id, prompt] of plans) out[`open ${id}`] = await node('profile.mjs', ['open', '--profile', profile, '--files', PLAN, '--feature', prompt], dir);
    for (const round of [1, 2, 3]) out[`frontier ${round}`] = await node('profile.mjs', ['frontier', '--profile', profile, '--round', String(round)], dir);
    const { CATALOG } = await import(pathToFileURL(join(SCRIPTS, 'scan-vue.mjs')).href);
    const ids = Object.keys(CATALOG).filter((id) => id.startsWith('vue.')).sort();
    const jobs = [];
    for (const id of ids) {
      jobs.push([`excerpt ${id}`, node('profile.mjs', ['excerpt', '--profile', profile, '--habit', id], dir)]);
      for (const option of CATALOG[id].options) jobs.push([`uses ${id} ${option.id}`, node('profile.mjs', ['uses', '--profile', profile, '--habit', id, '--option', option.id], dir)]);
    }
    for (const [key, text] of await Promise.all(jobs.map(async ([key, p]) => [key, await p]))) out[key] = text;
    // Once the habits only reading settles are recorded, frontier and open give their questions.
    const { READ_HABITS } = await import(pathToFileURL(join(SCRIPTS, 'scan-vue.mjs')).href);
    for (const [i, h] of READ_HABITS.entries()) {
      const counts = i % 3 === 0 ? `${h.options[0].id}=2,${h.options[1].id}=2` : `${h.options[i % 2].id}=4`;
      out[`read ${h.id}`] = clean(await node('profile.mjs', ['read', '--profile', profile, '--habit', h.id, '--counts', counts, '--rule', `Read rule for ${h.id}.`, '--write', '--date', DATE], dir));
    }
    out['profile after read'] = readFileSync(profile, 'utf8');
    for (const [id, prompt] of plans) out[`open after read ${id}`] = await node('profile.mjs', ['open', '--profile', profile, '--files', PLAN, '--feature', prompt], dir);
    for (const round of [1, 2, 3]) out[`frontier after read ${round}`] = await node('profile.mjs', ['frontier', '--profile', profile, '--round', String(round)], dir);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  return out;
}

/** The parts of `npm run eval` that only Vue decides: the Vue fixtures' readings, the tasks on them, the recorded runs. */
export async function captureEval() {
  const { evaluate } = await import(pathToFileURL(join(ROOT, 'eval/score.mjs')).href);
  const result = evaluate();
  const vue = new Set(VUE_FIXTURES.map((f) => f.name));
  // Runs on a Node.js fixture or a Node.js real project (recorded since 006) are not Vue's, so they are left out,
  // and the two run-based parts are averaged over the Vue runs only, the same way score.mjs averages them.
  const nodeTasks = new Set(result.tasks.filter((t) => t.touches.every((id) => id.startsWith('node.'))).map((t) => t.id));
  const nodeReal = new Set(result.realProjects.filter((p) => p.stack === 'node').map((p) => p.name));
  const runs = result.runs.filter((r) => !nodeTasks.has(r.task) && !nodeReal.has(r.real));
  const counted = runs.filter((r) => !r.calibration && !r.baseline);
  const mean = (numbers) => (numbers.length ? Math.round((numbers.reduce((a, b) => a + b, 0) / numbers.length) * 10) / 10 : null);
  return {
    // `stack` was added to each fixture's row with Node.js; the readings themselves are what must not move.
    fixtures: result.fixtures.filter((f) => vue.has(f.name)).map(({ stack, ...f }) => f),
    tasks: result.tasks.filter((t) => vue.has(t.fixture) || (t.real && t.touches.every((id) => id.startsWith('vue.')))).map(({ id, repo, touches, open }) => ({ id, repo, touches, open })),
    runs,
    questions: mean(counted.flatMap((r) => [r.questions?.score, r.learn?.score]).filter((x) => x !== undefined && x !== null)),
    conformance: mean(counted.filter((r) => r.conformance && r.conformance.score !== null).map((r) => r.conformance.score)),
  };
}

const goldenPath = (name) => join(GOLDEN_DIR, `${name}.json`);
export const readGolden = (name) => JSON.parse(readFileSync(goldenPath(name), 'utf8'));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.argv.includes('--write')) {
  mkdirSync(GOLDEN_DIR, { recursive: true });
  for (const fixture of VUE_FIXTURES) writeFileSync(goldenPath(fixture.name), `${JSON.stringify(await captureFixture(fixture), null, 2)}\n`);
  writeFileSync(goldenPath('eval'), `${JSON.stringify(await captureEval(), null, 2)}\n`);
  process.stdout.write(`Captured ${VUE_FIXTURES.length + 1} golden files in ${GOLDEN_DIR}\n`);
}
