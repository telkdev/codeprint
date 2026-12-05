#!/usr/bin/env node
// Shows a batch of questions in the browser and waits for the answers.
//
//   scorer.mjs ask --batch <batch.json> [--profile <profile.json>]
//                  [--timeout 600] [--port 0] [--no-open] [--answers <file> | --answers guess]
//                  [--out <answers.json>]
//
// --answers (or the CODEPRINT_ANSWERS environment variable) answers from a file
// instead of opening the page: the terminal fallback, scripted runs, and runs
// where nobody can answer. The format is in answers-file.mjs. The word "guess"
// instead of a path means nobody can answer: every question takes its best guess,
// unless CODEPRINT_ANSWERS names a file, which then wins (scripted runs).
//
// --out also writes the exit-0 result to a file (nothing is written on exit 1 or 2).
//
//   scorer.mjs answerer
//
// `answerer` says whether anyone can answer in a run where Claude has no way to ask
// (no AskUserQuestion, as in claude -p): an answers file named by CODEPRINT_ANSWERS
// stands in for the developer, or nobody can. /codeprint:codeprint learn checks it
// first, so that with nobody there it writes nothing at all.
//
// A batch with "mode": "learn" is also checked against the profile (--profile) and
// the habit dependency map: only open habits, prerequisites first, and a habit the
// code is mixed on asked as the direction for new code.
//
// stdout: exactly one JSON object.
//   exit 0  { status: "submitted" | "closed" | "timeout" | "unanswered", answers, guessed, elapsedSeconds }
//           Unanswered questions are filled with the best guess, so the caller can always proceed.
//   exit 2  { status: "no-browser", reason }   -> ask in the terminal instead
//   exit 1  bad arguments or an invalid batch (message on stderr)
// stderr: the URL and any warnings.
//
// The server listens on 127.0.0.1 only, on a random port, and every path
// starts with a random token. Requests without the token get a bare 403.

import http from 'node:http';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { validateBatch, buildResult } from './batch.mjs';
import { answersFromFile } from './answers-file.mjs';
import { styleSummary } from './profile-core.mjs';
import { minutes } from './touches.mjs';
import { sayLine } from './say-line.mjs';
import { checkLearnBatch } from './learn.mjs';
import { loadStackDeps } from './stack-deps.mjs';
import { CATALOG } from './stacks.mjs';

const UI_DIR = new URL('../ui/', import.meta.url);
const UI_FILES = {
  '': ['index.html', 'text/html; charset=utf-8'],
  'styles.css': ['styles.css', 'text/css; charset=utf-8'],
  'main.js': ['main.js', 'text/javascript; charset=utf-8'],
  'app.js': ['app.js', 'text/javascript; charset=utf-8'],
  'highlight.js': ['highlight.js', 'text/javascript; charset=utf-8'],
  'transport.js': ['transport.js', 'text/javascript; charset=utf-8'],
  // Shared with the scripts, so the page and the terminal give the same time for the same questions.
  'answer-time.mjs': ['../scripts/answer-time.mjs', 'text/javascript; charset=utf-8'],
};
const MAX_BODY_BYTES = 1_000_000;
const DEFAULT_TIMEOUT_S = 600;
// How long a closed tab may stay closed before we stop waiting (covers a reload).
const DEFAULT_GRACE_MS = 4000;
// How long an opened browser has to actually load the page.
const CONNECT_TIMEOUT_MS = 30_000;
const OPENER_WAIT_MS = 3000;
export const NO_BROWSER_HINT =
  'Ask the same questions in the terminal (AskUserQuestion), write the replies to a file and run again with --answers <file>. ' +
  'If nobody can answer here (no AskUserQuestion tool, as in claude -p), run again with --answers guess.';

const HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};

function sameToken(given, expected) {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('body too large'));
        req.destroy();
      } else chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('body is not JSON'));
      }
    });
    req.on('error', reject);
  });
}

/**
 * Start the question server for a validated batch.
 * `done` resolves with the result when answers are submitted, the tab stays
 * closed for `graceMs`, or `timeoutMs` passes. It never rejects.
 */
export async function startScorer({ batch, port = 0, timeoutMs = DEFAULT_TIMEOUT_S * 1000, graceMs = DEFAULT_GRACE_MS }) {
  const token = randomBytes(16).toString('hex');
  const startedAt = Date.now();
  let progress = {}; // latest answers the page has told us about
  let loaded = false;
  let finished = false;
  let graceTimer = null;
  const tabs = new Set(); // open /api/alive connections, one per open tab
  let resolveDone;
  const done = new Promise((resolve) => (resolveDone = resolve));

  const server = http.createServer(async (req, res) => {
    const send = (status, body = '', type = 'text/plain; charset=utf-8') => {
      res.writeHead(status, { ...HEADERS, 'Content-Type': type });
      res.end(body);
    };
    try {
      const address = server.address();
      const { pathname } = new URL(req.url, 'http://127.0.0.1');
      const [, givenToken = '', ...rest] = pathname.split('/');
      const route = rest.join('/');
      // The Host check stops another site from reaching us through a DNS name it controls.
      const hostOk = [`127.0.0.1:${address.port}`, `localhost:${address.port}`].includes(req.headers.host);
      if (!hostOk || !sameToken(givenToken, token) || rest.length === 0) return send(403, 'Forbidden');

      if (req.method === 'GET' && UI_FILES[route]) {
        const [file, type] = UI_FILES[route];
        return send(200, readFileSync(new URL(file, UI_DIR)), type);
      }
      if (req.method === 'GET' && route === 'api/batch') {
        loaded = true;
        return send(200, JSON.stringify(batch), 'application/json');
      }
      if (req.method === 'GET' && route === 'api/alive') {
        // Held open for as long as the tab lives; closing it is how we notice the tab is gone.
        clearTimeout(graceTimer);
        tabs.add(res);
        res.writeHead(200, { ...HEADERS, 'Content-Type': 'text/plain' });
        res.write('ok\n');
        res.on('close', () => {
          tabs.delete(res);
          if (tabs.size === 0 && !finished) graceTimer = setTimeout(() => finish('closed'), graceMs);
        });
        return;
      }
      if (req.method === 'POST' && (route === 'api/progress' || route === 'api/submit')) {
        // Requiring JSON means a cross-site form post can never reach this code.
        if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) return send(415, 'Send JSON');
        const body = await readJsonBody(req);
        if (!body || typeof body.answers !== 'object') return send(400, 'Expected { "answers": { ... } }');
        progress = body.answers;
        if (route === 'api/progress') return send(204);
        res.writeHead(200, { ...HEADERS, 'Content-Type': 'application/json' });
        return res.end('{"ok":true}', () => finish('submitted'));
      }
      return send(404, 'Not found');
    } catch (e) {
      if (!res.headersSent) send(400, e.message);
    }
  });

  const timeoutTimer = setTimeout(() => finish('timeout'), timeoutMs);

  function finish(status) {
    if (finished) return;
    finished = true;
    clearTimeout(timeoutTimer);
    clearTimeout(graceTimer);
    server.close();
    // End the held-open requests properly first, so open tabs see a clean close rather than a network error.
    Promise.all([...tabs].map((tab) => new Promise((ended) => tab.end(ended)))).then(() => server.closeAllConnections());
    resolveDone(buildResult(batch, progress, { status, elapsedSeconds: (Date.now() - startedAt) / 1000 }));
  }

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  });

  return {
    url: `http://127.0.0.1:${server.address().port}/${token}/`,
    done,
    wasLoaded: () => loaded,
    stop: () => finish('closed'),
  };
}

/** Why a browser can't be opened from here, or null when it probably can. */
export function browserProblem(env = process.env, platform = process.platform) {
  if (env.SSH_CONNECTION || env.SSH_TTY) return 'this is an SSH session';
  if (env.CLAUDE_CODE_REMOTE || env.CODESPACES || env.GITPOD_WORKSPACE_ID || env.REMOTE_CONTAINERS) {
    return 'this is a remote or cloud session';
  }
  if (platform === 'linux' && !env.DISPLAY && !env.WAYLAND_DISPLAY && !env.WSL_DISTRO_NAME) {
    return 'no display is available';
  }
  return null;
}

/** Ask the OS to open the URL. Resolves with a problem description, or null when it seemed to work. */
function openBrowser(url) {
  const [command, args] =
    process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  return new Promise((resolve) => {
    const child = spawn(command, args, { stdio: 'ignore', detached: true });
    child.on('error', () => resolve(`could not run "${command}"`));
    child.on('exit', (code) => resolve(code === 0 ? null : `"${command}" failed (exit ${code})`));
    // Some openers keep running for as long as the browser does; that counts as success.
    setTimeout(() => resolve(null), OPENER_WAIT_MS).unref();
    child.unref();
  });
}

/** .codeprint/ paths are relative to the repo root; from a subfolder they would point nowhere. */
function checkRoot(paths) {
  if (existsSync('.codeprint') || !paths.some((p) => typeof p === 'string' && /^\.?\/?\.codeprint[\\/]/.test(p))) return;
  for (let dir = resolve('..'); dir !== dirname(dir); dir = dirname(dir)) {
    if (existsSync(join(dir, '.codeprint'))) throw new Error(`.codeprint/ is in ${dir}, not here (${process.cwd()}); run from the repo root (cd ${dir})`);
  }
}

function readJson(path, what) {
  let text;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    throw new Error(`cannot read ${what} file: ${path}`);
  }
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new Error(`${what} file is not valid JSON (${path}): ${e.message}`);
  }
}

/** The result for answers taken from a file, or for "guess": nobody can answer. */
function answerFromFile(batch, source) {
  if (source.trim().toLowerCase() === 'guess') {
    process.stderr.write(`codeprint: nobody can answer here; all ${batch.questions.length} questions take their best guess\n`);
    return buildResult(batch, {}, { status: 'unanswered' });
  }
  const { raw, warnings, answered } = answersFromFile(batch, readJson(source, 'answers'));
  warnings.forEach((w) => process.stderr.write(`codeprint: warning: ${w}\n`));
  process.stderr.write(`codeprint: answered from ${source}: ${answered} answered, ${batch.questions.length - answered} best guesses\n`);
  return buildResult(batch, raw, { status: 'submitted' });
}

async function main(argv) {
  const { positionals, values } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      batch: { type: 'string' },
      profile: { type: 'string' },
      timeout: { type: 'string', default: String(DEFAULT_TIMEOUT_S) },
      port: { type: 'string', default: '0' },
      'no-open': { type: 'boolean', default: false },
      out: { type: 'string' },
      answers: { type: 'string' },
    },
  });
  if (positionals[0] === 'answerer') {
    const env = process.env.CODEPRINT_ANSWERS;
    process.stdout.write(env
      ? `An answers file stands in for the developer: ${env}. Ask as usual; run the question step with --answers guess and the file answers.\n`
      : 'Nobody can answer here: there is no way to ask, and no answers file (CODEPRINT_ANSWERS) stands in.\n');
    return;
  }
  if (positionals[0] !== 'ask' || !values.batch) {
    throw new Error('usage: scorer.mjs ask --batch <batch.json> [--profile <profile.json>] [--timeout 600] [--port 0] [--no-open] [--answers <file> | --answers guess] [--out <answers.json>]');
  }
  checkRoot([values.batch, values.profile, values.out, values.answers]);
  const timeout = Number(values.timeout);
  const port = Number(values.port);
  if (!(timeout > 0)) throw new Error('--timeout must be a number of seconds above 0');
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('--port must be 0 (any free port) to 65535');

  const batch = readJson(values.batch, 'batch');
  const { ok, errors, warnings } = validateBatch(batch);
  warnings.forEach((w) => process.stderr.write(`codeprint: warning: ${w}\n`));
  if (!ok) {
    throw new Error(`${values.batch} is not a valid batch:\n${errors.map((e) => `  - ${e}`).join('\n')}\nThe format is described in reference/question-design.md.`);
  }
  const profile = values.profile ? readJson(values.profile, 'profile') : null;
  if (batch.mode === 'learn') {
    if (!profile) throw new Error('a learn batch needs --profile, to check that it asks only about open habits, in order');
    const learn = checkLearnBatch(batch, profile, loadStackDeps(profile), CATALOG);
    if (!learn.ok) throw new Error(`${values.batch} is not a valid learn round:\n${learn.errors.map((e) => `  - ${e}`).join('\n')}\nThe rules are in reference/learn.md.`);
  }
  // The side panel shows what is already known; build it from the profile unless the batch brings its own.
  if (!batch.style && profile) batch.style = styleSummary(profile);

  const print = (object) => process.stdout.write(`${JSON.stringify(object, null, 2)}\n`);
  // --out saves the answers as well, so the caller needs no shell redirect (which asks for permission).
  const done = (result) => {
    if (values.out) {
      mkdirSync(dirname(values.out), { recursive: true });
      writeFileSync(values.out, `${JSON.stringify(result, null, 2)}\n`);
    }
    print(result);
    const guessed = result.guessed.length;
    // In learn a question left unanswered stays open; in a feature it takes the best guess.
    process.stderr.write(sayLine(`B · Ask — ${result.answers.length - guessed} answered, ${guessed} ${batch.mode === 'learn' ? 'left open' : 'left to the best guess'}`));
  };

  // An answers file named by whoever started the run beats "guess": guess only means nobody is at the keyboard.
  const env = process.env.CODEPRINT_ANSWERS;
  const fromFile = values.answers && !(values.answers.trim().toLowerCase() === 'guess' && env) ? values.answers : env;
  if (fromFile) return done(answerFromFile(batch, fromFile));
  const noBrowser = (reason) => {
    print({ status: 'no-browser', reason, hint: NO_BROWSER_HINT });
    process.exitCode = 2;
  };

  const open = !values['no-open'];
  const cannotOpen = open ? browserProblem() : null;
  if (cannotOpen) return noBrowser(cannotOpen);

  const scorer = await startScorer({ batch, port, timeoutMs: timeout * 1000 });
  process.stderr.write(`B · Ask — ${batch.questions.length} question${batch.questions.length === 1 ? '' : 's'}, ${minutes(batch.questions.length)}; the page is open at ${scorer.url}\n`);

  let gaveUp = null;
  if (open) {
    const give = (reason) => {
      gaveUp = reason;
      scorer.stop();
    };
    const problem = await openBrowser(scorer.url);
    if (problem) give(problem);
    else {
      const timer = setTimeout(() => !scorer.wasLoaded() && give('a browser was started but never loaded the page'), CONNECT_TIMEOUT_MS);
      scorer.done.then(() => clearTimeout(timer));
    }
  }

  const result = await scorer.done;
  if (gaveUp) noBrowser(gaveUp);
  else done(result);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((e) => {
    process.stderr.write(`codeprint scorer: ${e.message}\n`);
    process.exitCode = 1;
  });
}
