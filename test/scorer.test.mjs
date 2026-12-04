import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startScorer, browserProblem, NO_BROWSER_HINT } from '../skills/codeprint/scripts/scorer.mjs';

const CLI = fileURLToPath(new URL('../skills/codeprint/scripts/scorer.mjs', import.meta.url));
const BATCH = fileURLToPath(new URL('../examples/vue-demo/batch.json', import.meta.url));
const PROFILE = fileURLToPath(new URL('../examples/vue-demo/profile.json', import.meta.url));
const batch = () => JSON.parse(readFileSync(BATCH, 'utf8'));
const postJson = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** Run the CLI; resolves with the URL it announces and a promise for how it ended. */
function runCli(args, env = {}) {
  const child = spawn('node', [CLI, ...args], { env: { ...process.env, ...env } });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (d) => (stdout += d));
  const ended = new Promise((resolve) => child.on('close', (code) => resolve({ code, stdout, stderr })));
  const url = new Promise((resolve) => {
    child.stderr.on('data', (d) => {
      stderr += d;
      const found = stderr.match(/http:\/\/127\.0\.0\.1:\d+\/[0-9a-f]+\//);
      if (found) resolve(found[0]);
    });
    ended.then(() => resolve(null));
  });
  return { url, ended };
}

test('serves the UI and the batch under the token, and nothing without it', async () => {
  const scorer = await startScorer({ batch: batch(), timeoutMs: 5000 });
  try {
    assert.match(scorer.url, /^http:\/\/127\.0\.0\.1:\d+\/[0-9a-f]{32}\/$/);

    const page = await fetch(scorer.url);
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-type'), /text\/html/);
    assert.match(await page.text(), /<div id="app"><\/div>/);
    assert.equal(page.headers.get('access-control-allow-origin'), null, 'no CORS');
    assert.match(page.headers.get('content-security-policy'), /default-src 'self'/);

    for (const file of ['styles.css', 'main.js', 'app.js', 'highlight.js', 'transport.js']) {
      assert.equal((await fetch(scorer.url + file)).status, 200, file);
    }
    assert.equal(scorer.wasLoaded(), false);
    assert.equal((await (await fetch(`${scorer.url}api/batch`)).json()).feature, batch().feature);
    assert.equal(scorer.wasLoaded(), true);

    const origin = new URL(scorer.url).origin;
    const wrong = scorer.url.replace(/[0-9a-f]{32}/, 'f'.repeat(32));
    for (const url of [`${origin}/`, `${origin}/api/batch`, `${origin}/styles.css`, wrong, `${wrong}api/batch`, scorer.url.slice(0, -1)]) {
      const res = await fetch(url);
      assert.equal(res.status, 403, url);
      assert.equal(await res.text(), 'Forbidden');
    }
    assert.equal((await fetch(`${scorer.url}../../etc/passwd`)).status, 403);
    assert.equal((await fetch(`${scorer.url}scorer.mjs`)).status, 404);
    assert.equal((await postJson(`${wrong}api/submit`, { answers: {} })).status, 403);
  } finally {
    scorer.stop();
    await scorer.done;
  }
});

test('refuses requests that arrive under another host name, and posts that are not JSON', async () => {
  const scorer = await startScorer({ batch: batch(), timeoutMs: 5000 });
  try {
    const { port, pathname } = new URL(scorer.url);
    const status = await new Promise((resolve, reject) => {
      http.get({ host: '127.0.0.1', port, path: pathname, headers: { Host: 'evil.example' } }, (res) => resolve(res.statusCode)).on('error', reject);
    });
    assert.equal(status, 403);

    const form = await fetch(`${scorer.url}api/submit`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{"answers":{}}' });
    assert.equal(form.status, 415);
    assert.equal((await postJson(`${scorer.url}api/submit`, { nope: 1 })).status, 400);
    const broken = await fetch(`${scorer.url}api/submit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
    assert.equal(broken.status, 400);
  } finally {
    scorer.stop();
    await scorer.done;
  }
});

test('submitting answers resolves with them and shuts the server down', async () => {
  const scorer = await startScorer({ batch: batch(), timeoutMs: 5000 });
  const res = await postJson(`${scorer.url}api/submit`, { answers: { q1: { source: 'pick', choice: 1 }, q4: { source: 'rate', rating: 3 } } });
  assert.deepEqual(await res.json(), { ok: true });

  const result = await scorer.done;
  assert.equal(result.status, 'submitted');
  assert.deepEqual(result.guessed, ['q2', 'q3']);
  assert.deepEqual(result.answers.map((a) => [a.id, a.source, a.value]), [
    ['q1', 'pick', 'runtime'],
    ['q2', 'guess', 'refs'],
    ['q3', 'guess', 'flags'],
    ['q4', 'rate', 'toast'],
  ]);
  await assert.rejects(fetch(scorer.url), 'the server is gone after submit');
});

test('timeout: whatever was answered is kept and the rest becomes best guesses', async () => {
  const scorer = await startScorer({ batch: batch(), timeoutMs: 300 });
  assert.equal((await postJson(`${scorer.url}api/progress`, { answers: { q2: { source: 'pick', choice: 1 } } })).status, 204);
  const result = await scorer.done;
  assert.equal(result.status, 'timeout');
  assert.deepEqual(result.guessed, ['q1', 'q3', 'q4']);
  assert.equal(result.answers[1].value, 'reactive');
});

test('a closed tab ends the wait after a short grace period', async () => {
  const scorer = await startScorer({ batch: batch(), timeoutMs: 10_000, graceMs: 150 });
  const tab = new AbortController();
  const alive = await fetch(`${scorer.url}api/alive`, { signal: tab.signal });
  assert.equal(alive.status, 200);
  await postJson(`${scorer.url}api/progress`, { answers: { q1: { source: 'pick', choice: 0 } } });
  const started = Date.now();
  tab.abort();

  const result = await scorer.done;
  assert.equal(result.status, 'closed');
  assert.deepEqual(result.guessed, ['q2', 'q3', 'q4']);
  assert.ok(Date.now() - started < 3000, 'did not wait for the full timeout');
});

test('a reload within the grace period keeps the session going', async () => {
  const scorer = await startScorer({ batch: batch(), timeoutMs: 10_000, graceMs: 400 });
  const first = new AbortController();
  await fetch(`${scorer.url}api/alive`, { signal: first.signal });
  first.abort();
  const second = new AbortController();
  await fetch(`${scorer.url}api/alive`, { signal: second.signal });
  await new Promise((resolve) => setTimeout(resolve, 700));

  const res = await postJson(`${scorer.url}api/submit`, { answers: {} });
  assert.equal(res.status, 200, 'still accepting answers after the first tab went away');
  assert.equal((await scorer.done).status, 'submitted');
});

test('browserProblem recognises sessions that cannot open a browser', () => {
  assert.equal(browserProblem({ DISPLAY: ':0' }, 'linux'), null);
  assert.equal(browserProblem({}, 'darwin'), null);
  assert.equal(browserProblem({}, 'win32'), null);
  assert.equal(browserProblem({ WSL_DISTRO_NAME: 'Ubuntu' }, 'linux'), null);
  assert.equal(browserProblem({}, 'linux'), 'no display is available');
  assert.equal(browserProblem({ DISPLAY: ':0', SSH_CONNECTION: '1.2.3.4 1 5.6.7.8 22' }, 'linux'), 'this is an SSH session');
  assert.equal(browserProblem({ CLAUDE_CODE_REMOTE: 'true' }, 'darwin'), 'this is a remote or cloud session');
  assert.equal(browserProblem({ CODESPACES: 'true' }, 'linux'), 'this is a remote or cloud session');
});

test('cli end to end: prints the URL on stderr and one JSON result on stdout, exit 0', async () => {
  const cli = runCli(['ask', '--batch', BATCH, '--profile', PROFILE, '--no-open', '--timeout', '20']);
  const url = await cli.url;
  assert.ok(url, 'the URL is announced on stderr');

  const served = await (await fetch(`${url}api/batch`)).json();
  assert.equal(served.questions.length, 4);
  assert.ok(served.style.some((s) => s.habitId === 'vue.component-api' && s.group === 'known'), '--profile fills the side panel');

  await postJson(`${url}api/submit`, { answers: { q1: { source: 'pick', choice: 0 }, q2: { source: 'own', text: 'export function useSavedFilters() {}' } } });
  const { code, stdout, stderr } = await cli.ended;
  assert.equal(code, 0);
  assert.match(stderr, /^B · Ask — \d+ questions?, [a-z0-9 ]+; the page is open at http:\/\/127\.0\.0\.1:/);
  assert.match(stderr, /\nSay this line to the developer[^\n]*\nB · Ask — \d+ answered, \d+ left to the best guess\n$/, "the after-line is the last thing on stderr, marked");

  const result = JSON.parse(stdout);
  assert.equal(result.status, 'submitted');
  assert.equal(result.feature, 'Add a saved-filters dropdown to the orders table');
  assert.deepEqual(result.guessed, ['q3', 'q4']);
  assert.equal(result.answers[1].text, 'export function useSavedFilters() {}');
  assert.equal(typeof result.elapsedSeconds, 'number');
});

test('cli: a timeout still exits 0 with every question on its best guess', async () => {
  const { code, stdout } = await runCli(['ask', '--batch', BATCH, '--no-open', '--timeout', '0.3']).ended;
  assert.equal(code, 0);
  const result = JSON.parse(stdout);
  assert.equal(result.status, 'timeout');
  assert.deepEqual(result.guessed, ['q1', 'q2', 'q3', 'q4']);
});

test('cli: without a browser it says so on stdout and exits 2, so the caller can ask in the terminal', async () => {
  const { code, stdout } = await runCli(['ask', '--batch', BATCH], { SSH_CONNECTION: '10.0.0.1 1 10.0.0.2 22' }).ended;
  assert.equal(code, 2);
  assert.deepEqual(JSON.parse(stdout), { status: 'no-browser', reason: 'this is an SSH session', hint: NO_BROWSER_HINT });
  assert.match(NO_BROWSER_HINT, /--answers <file>/);
  assert.match(NO_BROWSER_HINT, /--answers guess/);
});

test('cli: an invalid batch fails with every problem listed', async () => {
  const bad = batch();
  bad.questions[0].options.pop();
  delete bad.questions[1].why;
  const path = join(mkdtempSync(join(tmpdir(), 'codeprint-batch-')), 'batch.json');
  writeFileSync(path, JSON.stringify(bad));

  const { code, stdout, stderr } = await runCli(['ask', '--batch', path, '--no-open']).ended;
  assert.equal(code, 1);
  assert.equal(stdout, '');
  assert.match(stderr, /is not a valid batch:/);
  assert.match(stderr, /- questions\[0\]\.options: a "pick" question needs 2 or 3 options/);
  assert.match(stderr, /- questions\[1\]\.why: required, plain text/);
  assert.match(stderr, /reference\/question-design\.md/);
});

test('cli: clear messages for a missing file, broken JSON and bad arguments', async () => {
  const stderrOf = async (...args) => (await runCli(args).ended).stderr;
  assert.match(await stderrOf('ask', '--batch', 'nope.json', '--no-open'), /cannot read batch file: nope\.json/);
  assert.match(await stderrOf('ask', '--batch', CLI, '--no-open'), /batch file is not valid JSON/);
  assert.match(await stderrOf('ask'), /usage: scorer\.mjs ask --batch/);
  assert.match(await stderrOf('ask', '--batch', BATCH, '--timeout', 'soon'), /--timeout must be a number of seconds above 0/);
});

test('cli: --answers answers from a file without opening anything, same shape as the page', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-answers-'));
  const path = join(dir, 'answers.json');
  writeFileSync(path, JSON.stringify({ q1: 'B', 'vue.composable-state': { own: 'export const x = 1' }, q3: 'guess', q9: 'A' }));
  // An SSH session would normally exit 2; with answers in hand no browser is needed.
  const { code, stdout, stderr } = await runCli(['ask', '--batch', BATCH, '--answers', path], { SSH_CONNECTION: '10.0.0.1 1 10.0.0.2 22' }).ended;
  assert.equal(code, 0);
  const result = JSON.parse(stdout);
  assert.deepEqual(Object.keys(result), ['feature', 'status', 'elapsedSeconds', 'answers', 'guessed']);
  assert.equal(result.status, 'submitted');
  assert.deepEqual(result.answers.map((a) => a.source), ['pick', 'own', 'guess', 'guess']);
  assert.equal(result.answers[0].value, 'runtime');
  assert.deepEqual(result.guessed, ['q3', 'q4']);
  assert.match(stderr, /"q9" matches no question/);
  assert.match(stderr, /2 answered, 2 best guesses/);

  const env = await runCli(['ask', '--batch', BATCH], { CODEPRINT_ANSWERS: path, SSH_CONNECTION: '10.0.0.1 1 10.0.0.2 22' }).ended;
  assert.equal(env.code, 0);
  assert.equal(JSON.parse(env.stdout).answers[0].value, 'runtime', 'CODEPRINT_ANSWERS does the same');

  const both = await runCli(['ask', '--batch', BATCH, '--answers', 'guess'], { CODEPRINT_ANSWERS: path }).ended;
  assert.equal(JSON.parse(both.stdout).status, 'submitted', 'a file named by CODEPRINT_ANSWERS beats --answers guess');
});

test('cli: --answers guess means nobody can answer: every question takes its best guess', async () => {
  const out = join(mkdtempSync(join(tmpdir(), 'codeprint-out-')), 'tmp', 'answers.json');
  const { code, stdout, stderr } = await runCli(['ask', '--batch', BATCH, '--answers', 'guess', '--out', out]).ended;
  assert.equal(code, 0);
  const result = JSON.parse(stdout);
  assert.deepEqual(JSON.parse(readFileSync(out, 'utf8')), result, '--out saves the same result, no shell redirect needed');
  assert.equal(result.status, 'unanswered');
  assert.deepEqual(result.guessed, ['q1', 'q2', 'q3', 'q4']);
  assert.match(stderr, /all 4 questions take their best guess/);
  assert.match((await runCli(['ask', '--batch', BATCH, '--answers', 'missing.json']).ended).stderr, /cannot read answers file: missing\.json/);
});
