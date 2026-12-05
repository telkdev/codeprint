#!/usr/bin/env node
// Runs the skill end to end with a real model and records the run for the graders.
// Not part of `npm test`: it needs the `claude` CLI, a logged-in account, npm and
// the network, and it costs money. See eval/README.md.
//
//   node eval/e2e.mjs --task dashboard-split-1 --answers eval/answers/dashboard-split-1.json --name dashboard-split-1
//   node eval/e2e.mjs --fixture shop-consistent --prompt scan --name shop-consistent-scan
//   node eval/e2e.mjs --task dashboard-split-2 --repo <work dir of an earlier run> --name dashboard-split-2-after-1
//   node eval/e2e.mjs --task real-vue3-realworld-1 --external /path/to/clone --answers eval/answers/real-vue3-realworld-1.json
//   node eval/e2e.mjs --fixture admin-legacy --from <work dir of a scan run> --plain --claude-md import --prompt "Add ..." --name x
//
// Options:
//   --task <id>        a task in eval/tasks; its prompt is the feature and its fixture the repo
//   --fixture <name>   the repo, when there is no task (e.g. --prompt scan)
//   --real <slug>      a real project described in eval/real/<slug>/repo.json, when there is no task
//   --external <dir>   a clean clone of that project at the commit in repo.json; it is copied, never changed.
//                      For a real project, only our outputs are recorded: the new files the skill wrote,
//                      a diff of the files it changed, and .codeprint/. Never the project's own source.
//   --prompt <text>    what follows /codeprint:codeprint (default: the task's prompt)
//   --answers <file>   answers file for the questions (format in skills/codeprint/scripts/answers-file.mjs);
//                      passed as CODEPRINT_ANSWERS. Leave it out to test a run where nobody answers.
//   --repo <dir>       reuse the work dir of an earlier run instead of a fresh copy (a second feature)
//   --from <dir>       copy the work dir of an earlier run (with its .codeprint/ and git history) and run there;
//                      the earlier run's folder is left as it was, so two runs can start from the same state
//   --plain            a fresh session WITHOUT the plugin: the prompt is sent as it is, not to /codeprint:codeprint.
//                      This is how a later session sees the repo: only CLAUDE.md, and whatever it reads for itself
//   --claude-md <mode> before the run, "import" makes CLAUDE.md hold the line @.codeprint/conventions.md (as after
//                      a yes); "none" takes that line out. Committed before the run, so it is not in the run's diff
//   --without-codeprint with --from: delete .codeprint/, the CLAUDE.md line and the git history first, so the run
//                      sees the repo as if codeprint had never run (and needs no new npm install)
//   --baseline         mark the run as a comparison: graded and listed, but not counted in the score
//   --probe            before the run, ask a separate no-tools session in the same folder to quote the first rule of
//                      .codeprint/conventions.md from its instructions, or say NONE; the reply is recorded. With
//                      --claude-md import, a probe that does not quote the rule stops the run: the condition did not take
//   --share-modules    with --from: link the earlier folder's node_modules instead of copying it (large pnpm installs)
//   --extra <json>     fields merged into run.json (for example the condition and task of a with/without run)
//   --name <name>      the run folder: eval/runs/<name>/ (default: task or fixture, plus the date)
//   --model <id>       optional; Claude Code's default model when left out
//   --max-turns <n>    default 80
//   --timeout <min>    default 40
//   --claude <path>    default: `claude` on PATH
//   --work <dir>       where work dirs are made (default: the system temp dir)
//   --allow <list>     comma-separated --allowedTools for the run (default: file tools plus node, npm, npx, git and a few
//                      read-only shell commands); pass "Read,Glob,Grep" to see what the skill's own allowed-tools covers
//   --mode <mode>      --permission-mode for the run (default acceptEdits)
//   --no-record        run and report, but write nothing under eval/runs
//
// What it does: copies the fixture (without expected.json) to a work dir, makes it a
// real project (git init, npm ci from its lockfile, first commit), runs `claude -p` there with
// this plugin loaded via --plugin-dir, saves the stream-json transcript next to the
// work dir, then checks the repo (type check and tests) and copies into eval/runs/<name>/:
//   run.json      task, model, date, Claude Code version, stats, checks, "handWritten": false
//   batch.json    .codeprint/tmp/batch.json, if questions were written
//   answers.json  .codeprint/tmp/answers.json, if any
//   files/        every file added or changed outside .codeprint/
//   codeprint/    profile.json, conventions.md, changes/ and the CLAUDE.md diff, as the run left them
//   final.md      the last thing the model said

import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync, createWriteStream } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { validateBatch } from '../skills/codeprint/scripts/batch.mjs';
import { STACKS, detectStacks } from '../skills/codeprint/scripts/stacks.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
// Commands the skill and an ordinary feature need. Everything else is denied in -p mode and shows up in permissionDenials.
const ALLOWED_TOOLS = ['Read', 'Edit', 'Write', 'Glob', 'Grep', 'Skill', 'Bash(node:*)', 'Bash(npm:*)', 'Bash(npx:*)', 'Bash(pnpm:*)', 'Bash(git:*)', 'Bash(ls:*)', 'Bash(mkdir:*)', 'Bash(cat:*)', 'Bash(cp:*)'];

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
/** What the scanner reads from package.json and tsconfig, for grading without the project's source. */
const stackOf = (dir) => {
  const found = detectStacks(dir).find((p) => STACKS[p.stack]);
  const stack = STACKS[found?.stack] ?? STACKS.vue;
  return stack.readStack(found && found.dir !== '.' ? join(dir, found.dir) : dir);
};
const sh = (cmd, args, cwd, extra = {}) => spawnSync(cmd, args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...extra });

function setUpRepo(fixture, work) {
  const dir = mkdtempSync(join(work, `${fixture}-`));
  cpSync(join(HERE, 'fixtures', fixture), dir, { recursive: true, filter: (src) => !/[\\/](node_modules|dist)$/.test(src) && !src.endsWith('expected.json') });
  writeFileSync(join(dir, '.gitignore'), 'node_modules/\ndist/\n');
  // Each fixture has a lockfile resolved against the public registry, so a mirror that lacks a new version cannot break a run.
  const locked = existsSync(join(dir, 'package-lock.json'));
  const install = sh('npm', [locked ? 'ci' : 'install', '--no-audit', '--no-fund', '--loglevel=error', ...(locked ? ['--registry=https://registry.npmjs.org'] : [])], dir);
  if (install.status !== 0) throw new Error(`npm install failed in ${dir}:\n${install.stderr}`);
  sh('git', ['init', '-q'], dir);
  commitAll(dir, 'fixture');
  return dir;
}

/** Copy a clean clone of a real project (without node_modules and .git), install it, and commit it. */
function setUpExternal(real, source, work) {
  const sha = sh('git', ['rev-parse', 'HEAD'], source).stdout.trim();
  if (sha !== real.commit) throw new Error(`${source} is at ${sha || 'no commit'}; repo.json pins ${real.commit}`);
  const dir = mkdtempSync(join(work, `${real.slug}-`));
  cpSync(source, dir, { recursive: true, filter: (src) => !/[\\/](node_modules|\.git)$/.test(src) });
  const [cmd, ...args] = real.install;
  const install = sh(cmd, args, dir, { env: { ...process.env, CI: 'true' }, timeout: 600_000 });
  if (install.status !== 0) throw new Error(`${real.install.join(' ')} failed in ${dir}:\n${install.stderr}${install.stdout}`);
  if (!existsSync(join(dir, '.gitignore'))) writeFileSync(join(dir, '.gitignore'), 'node_modules/\ndist/\n');
  sh('git', ['init', '-q'], dir);
  commitAll(dir, `${real.slug} at ${real.commit}`);
  return dir;
}

/** A copy of an earlier run's work dir, so several runs can start from the same repo state. */
function copyRepo(from, work, { shareModules = false } = {}) {
  const source = resolve(from);
  if (!existsSync(join(source, '.git'))) throw new Error(`${source} is not the work dir of an earlier run (no .git)`);
  const dir = mkdtempSync(join(work, `${source.split(/[\\/]/).pop().replace(/-[^-]*$/, '')}-`));
  const modules = join(source, 'node_modules');
  cpSync(source, dir, { recursive: true, ...(shareModules ? { filter: (src) => src !== modules } : {}) });
  // A pnpm install is hundreds of MB of links; every run reads the same one. git ignores the link (node_modules).
  if (shareModules && existsSync(modules)) symlinkSync(realpathSync(modules), join(dir, 'node_modules'), 'dir');
  return dir;
}

const IMPORT_LINE = '@.codeprint/conventions.md';
/** Put the CLAUDE.md import line in (as after a yes), or take it out. */
function setClaudeMd(dir, mode) {
  const path = join(dir, 'CLAUDE.md');
  const text = existsSync(path) ? readFileSync(path, 'utf8') : '';
  const without = text.split('\n').filter((line) => line.trim() !== IMPORT_LINE).join('\n').trim();
  if (mode === 'import') writeFileSync(path, `${without ? `${without}\n\n` : ''}${IMPORT_LINE}\n`);
  else if (mode === 'none') {
    if (without) writeFileSync(path, `${without}\n`);
    else rmSync(path, { force: true });
  } else throw new Error('--claude-md must be "import" or "none"');
}

function commitAll(dir, message) {
  sh('git', ['add', '-A'], dir);
  sh('git', ['-c', 'user.name=codeprint e2e', '-c', 'user.email=e2e@codeprint.invalid', 'commit', '-q', '--allow-empty', '-m', message], dir);
  return sh('git', ['rev-parse', 'HEAD'], dir).stdout.trim();
}

/** Run claude -p; resolves with what the transcript says. */
function runClaude({ claude, dir, prompt, plain, model, maxTurns, timeoutMin, answers, transcriptPath, allow, mode }) {
  const args = [
    '-p', plain ? prompt : `/codeprint:codeprint ${prompt}`,
    ...(plain ? [] : ['--plugin-dir', ROOT]),
    ...(model ? ['--model', model] : []),
    '--max-turns', String(maxTurns),
    '--output-format', 'stream-json', '--verbose',
    '--permission-mode', mode,
    '--allowedTools', allow,
    '--no-session-persistence',
  ];
  const env = { ...process.env };
  delete env.CLAUDECODE; // the CLI refuses to start inside another session's environment marker
  if (answers) env.CODEPRINT_ANSWERS = answers;
  else delete env.CODEPRINT_ANSWERS;

  return new Promise((done) => {
    const out = createWriteStream(transcriptPath);
    const child = spawn(claude, args, { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    let timedOut = false;
    child.stdout.pipe(out);
    child.stderr.on('data', (d) => (stderr += d));
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGTERM'); }, timeoutMin * 60_000);
    child.on('close', (code) => {
      clearTimeout(timer);
      out.end(() => done({ code, stderr: stderr.slice(-4000), timedOut, args }));
    });
  });
}

const PROBE_PROMPT = 'Do not use any tools. Answer only from the instructions already in your context, not from files you could open. '
  + 'If your instructions include a code conventions file with a "## Rules" section, quote the first rule in it word for word '
  + '(the bold sentence of its first bullet). If they do not, reply with exactly NONE.';
/** The first rule of a conventions file: the bold sentence of the first bullet under ## Rules. */
export function firstRule(conventions) {
  const rules = conventions.split(/^## Rules\s*$/m)[1] ?? '';
  return rules.match(/^- \*\*(.+?)\*\*/m)?.[1] ?? null;
}
const plainText = (text) => String(text).replace(/[*`_]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
/** Is the conventions file in a new session's context? A no-tools session quotes its first rule, or says NONE. */
function probeRules({ claude, dir, model }) {
  const path = join(dir, '.codeprint', 'conventions.md');
  const expected = existsSync(path) ? firstRule(readFileSync(path, 'utf8')) : null;
  const env = { ...process.env };
  delete env.CLAUDECODE;
  delete env.CODEPRINT_ANSWERS;
  const args = ['-p', PROBE_PROMPT, '--tools', '', '--max-turns', '2', '--output-format', 'json', '--no-session-persistence', ...(model ? ['--model', model] : [])];
  const run = spawnSync(claude, args, { cwd: dir, env, encoding: 'utf8', timeout: 300_000, maxBuffer: 16 * 1024 * 1024 });
  let out = {};
  try { out = JSON.parse(run.stdout); } catch { /* recorded below as no reply */ }
  const reply = typeof out.result === 'string' ? out.result.trim() : '';
  return {
    prompt: PROBE_PROMPT,
    expected,
    reply: reply.slice(0, 500),
    loaded: Boolean(expected && reply && plainText(reply).includes(plainText(expected))),
    costUsd: out.total_cost_usd ?? null,
  };
}

/** The parts of a stream-json transcript worth keeping. */
export function summarise(transcriptText) {
  const events = transcriptText.split('\n').filter(Boolean).flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } });
  const toolUses = [];
  const toolErrors = [];
  // The stage lines Claude wrote in its own messages (not in tool output): what the developer actually saw.
  const stageLines = [];
  for (const e of events) {
    for (const block of e.message?.content ?? []) {
      if (e.type === 'assistant' && block.type === 'text') {
        for (const line of String(block.text).split('\n')) if (/^\s*[*_`]*[ABCD] · (Read|Ask|Build|Remember)\b/.test(line)) stageLines.push(line.trim().slice(0, 300));
      }
      if (e.type === 'assistant' && block.type === 'tool_use') {
        const input = block.input ?? {};
        toolUses.push({ tool: block.name, detail: String(input.command ?? input.file_path ?? input.skill ?? input.pattern ?? (input.questions ? `${input.questions.length} questions` : '')).slice(0, 300) });
      }
      if (e.type === 'user' && block.type === 'tool_result' && block.is_error) {
        const text = Array.isArray(block.content) ? block.content.map((c) => c.text ?? '').join(' ') : String(block.content ?? '');
        toolErrors.push(text.slice(0, 300));
      }
    }
  }
  const init = events.find((e) => e.type === 'system' && e.subtype === 'init') ?? {};
  const result = [...events].reverse().find((e) => e.type === 'result') ?? {};
  return {
    claudeVersion: init.claude_code_version ?? null,
    skillListed: (init.slash_commands ?? init.skills ?? []).some((s) => String(s).includes('codeprint')),
    plugins: init.plugins ?? null,
    turns: result.num_turns ?? null,
    costUsd: result.total_cost_usd ?? null,
    durationSeconds: result.duration_ms ? Math.round(result.duration_ms / 1000) : null,
    usage: result.usage ? { input: result.usage.input_tokens, output: result.usage.output_tokens, cacheRead: result.usage.cache_read_input_tokens, cacheWrite: result.usage.cache_creation_input_tokens } : null,
    resultSubtype: result.subtype ?? null,
    isError: result.is_error ?? null,
    permissionDenials: (result.permission_denials ?? []).map((d) => ({ tool: d.tool_name, input: JSON.stringify(d.tool_input ?? {}).slice(0, 300) })),
    toolUses,
    toolErrors,
    stageLines,
    stagesSaid: [...new Set(stageLines.map((l) => l.replace(/^[*_`\s]+/, '')[0]))].sort().join(''),
    final: typeof result.result === 'string' ? result.result : '',
  };
}

/** Changed and added files outside .codeprint/, relative to the commit made before the run. */
function changedFiles(dir, base) {
  const tracked = sh('git', ['diff', '--name-only', base], dir).stdout.split('\n');
  const untracked = sh('git', ['ls-files', '--others', '--exclude-standard'], dir).stdout.split('\n');
  return [...new Set([...tracked, ...untracked])].filter((p) => p && !p.startsWith('.codeprint/') && existsSync(join(dir, p))).sort();
}

/** A real project's own check, as repo.json gives it. */
const projectCheck = (dir, argv) => {
  if (!argv) return null;
  const run = sh(argv[0], argv.slice(1), dir, { timeout: 600_000, env: { ...process.env, CI: 'true' } });
  return { ok: run.status === 0, command: argv.join(' '), tail: `${run.stdout}${run.stderr}`.trim().split('\n').slice(-15).join('\n') };
};

const npmScript = (dir, name) => {
  if (!readJson(join(dir, 'package.json')).scripts?.[name]) return null;
  const run = sh('npm', ['run', '--silent', name], dir, { timeout: 300_000 });
  return { ok: run.status === 0, tail: `${run.stdout}${run.stderr}`.trim().split('\n').slice(-15).join('\n') };
};

/** Habits the answers settled, for the conformance grader: picks, ratings of 3-4, and own versions that were mapped to an option. */
function confirmedFrom(answers) {
  const confirmed = {};
  for (const a of answers?.answers ?? []) {
    if (!a.value) continue;
    if (a.source === 'pick' || a.source === 'own' || a.source === 'review' || (a.source === 'rate' && a.rating >= 3)) confirmed[a.habitId] = a.value;
  }
  return confirmed;
}

/** A batch with each option's code replaced by its line count, for recording runs on a real project. */
export function redactCode(batch) {
  const out = structuredClone(batch);
  out.redacted = 'option code is an excerpt of the project\'s source and is not kept; the grader checks everything else';
  for (const q of out.questions ?? []) for (const o of q.options ?? []) o.code = `<${String(o.code ?? '').trimEnd().split('\n').length} lines, not kept>`;
  return out;
}

function copyIfExists(from, to) {
  if (!existsSync(from)) return false;
  mkdirSync(dirname(to), { recursive: true });
  cpSync(from, to, { recursive: true });
  return true;
}

async function main(argv) {
  const { values } = parseArgs({
    args: argv,
    options: {
      task: { type: 'string' }, fixture: { type: 'string' }, real: { type: 'string' }, external: { type: 'string' }, prompt: { type: 'string' }, answers: { type: 'string' },
      repo: { type: 'string' }, from: { type: 'string' }, plain: { type: 'boolean', default: false }, probe: { type: 'boolean', default: false }, 'share-modules': { type: 'boolean', default: false }, extra: { type: 'string' }, 'claude-md': { type: 'string' }, baseline: { type: 'boolean', default: false }, 'without-codeprint': { type: 'boolean', default: false },
      name: { type: 'string' }, model: { type: 'string' },
      'max-turns': { type: 'string', default: '80' }, timeout: { type: 'string', default: '40' },
      claude: { type: 'string', default: 'claude' }, work: { type: 'string', default: join(tmpdir(), 'codeprint-e2e') },
      'no-record': { type: 'boolean', default: false }, allow: { type: 'string', default: ALLOWED_TOOLS.join(',') }, mode: { type: 'string', default: 'acceptEdits' },
    },
  });
  const task = values.task ? readJson(join(HERE, 'tasks', `${values.task}.json`)) : null;
  const realSlug = task?.real ?? values.real ?? null;
  const real = realSlug ? readJson(join(HERE, 'real', realSlug, 'repo.json')) : null;
  const fixture = task?.fixture ?? values.fixture ?? null;
  const prompt = values.prompt ?? task?.prompt;
  if ((!fixture && !real) || !prompt) throw new Error('give --task, or --fixture or --real with --prompt');
  if (real && !values.external && !values.repo && !values.from) throw new Error(`${real.slug} is a real project: give --external <clean clone at ${real.commit}> (or --repo)`);
  const date = new Date().toISOString().slice(0, 10);
  const name = values.name ?? `${values.task ?? `${fixture ?? `real-${real.slug}`}-${prompt.split(' ')[0]}`}-${date}`;
  const answers = values.answers ? resolve(values.answers) : null;
  if (answers && !existsSync(answers)) throw new Error(`no answers file at ${answers}`);

  // Claude Code does not load CLAUDE.md from a folder laid out like a session's scratchpad
  // (claude/<project>/<session>/scratchpad), so a run there cannot test the CLAUDE.md import.
  const inScratchpad = (path) => /[\\/]claude[^\\/]*[\\/][^\\/]+[\\/][^\\/]+[\\/]scratchpad([\\/]|$)/.test(resolve(path));
  if (values.repo && inScratchpad(values.repo)) throw new Error(`--repo ${values.repo} is inside a session scratchpad, where Claude Code does not load CLAUDE.md`);
  if (inScratchpad(values.work)) {
    throw new Error(`--work ${values.work} is inside a session scratchpad, where Claude Code does not load CLAUDE.md; use a folder outside it (the default is ${join(tmpdir(), 'codeprint-e2e')})`);
  }
  mkdirSync(values.work, { recursive: true });
  const dir = values.repo ? resolve(values.repo) : values.from ? copyRepo(values.from, values.work, { shareModules: values['share-modules'] }) : real ? setUpExternal(real, resolve(values.external), values.work) : setUpRepo(fixture, values.work);
  if (values['without-codeprint']) {
    if (!values.from) throw new Error('--without-codeprint needs --from');
    rmSync(join(dir, '.codeprint'), { recursive: true, force: true });
    rmSync(join(dir, '.git'), { recursive: true, force: true });
    setClaudeMd(dir, 'none');
    sh('git', ['init', '-q'], dir);
    commitAll(dir, 'fixture');
  }
  if (values['claude-md']) setClaudeMd(dir, values['claude-md']);
  const profilePath = join(dir, '.codeprint', 'profile.json');
  const profileBefore = existsSync(profilePath) ? readFileSync(profilePath, 'utf8') : null;
  const claudeMdBefore = existsSync(join(dir, 'CLAUDE.md')) ? readFileSync(join(dir, 'CLAUDE.md'), 'utf8') : null;
  // Clear the last feature's working files so batch.json and answers.json belong to this run.
  rmSync(join(dir, '.codeprint', 'tmp'), { recursive: true, force: true });
  const base = commitAll(dir, `before ${name}`);
  const transcriptPath = `${dir}.${name}.jsonl`;
  const extra = values.extra ? JSON.parse(values.extra) : {};

  let probe = null;
  if (values.probe) {
    probe = probeRules({ claude: values.claude, dir, model: values.model });
    process.stderr.write(`e2e: ${name}: probe ${probe.loaded ? 'quoted the first rule' : `did not quote it (${probe.reply.slice(0, 80)})`}\n`);
    if (values['claude-md'] === 'import' && !probe.loaded) {
      throw new Error(`the probe in ${dir} did not find the rules in context, so this is not an import run; nothing recorded`);
    }
  }

  process.stderr.write(`e2e: ${name}: running in ${dir}\n`);
  const run = await runClaude({ claude: values.claude, dir, prompt, plain: values.plain, model: values.model, maxTurns: Number(values['max-turns']), timeoutMin: Number(values.timeout), answers, transcriptPath, allow: values.allow, mode: values.mode });
  const summary = summarise(readFileSync(transcriptPath, 'utf8'));

  const tmp = join(dir, '.codeprint', 'tmp');
  const batch = existsSync(join(tmp, 'batch.json')) ? readJson(join(tmp, 'batch.json')) : null;
  const answersOut = existsSync(join(tmp, 'answers.json')) ? (() => { try { return readJson(join(tmp, 'answers.json')); } catch { return null; } })() : null;
  const files = changedFiles(dir, base);
  const claudeMdAfter = existsSync(join(dir, 'CLAUDE.md')) ? readFileSync(join(dir, 'CLAUDE.md'), 'utf8') : null;
  const checks = {
    exitCode: run.code,
    timedOut: run.timedOut,
    batchValid: batch ? validateBatch(batch).ok : null,
    questions: batch?.questions?.length ?? 0,
    learnRounds: existsSync(tmp) ? readdirSync(tmp).filter((f) => /^learn-\d+\.json$/.test(f)).length : 0,
    guessed: answersOut?.guessed?.length ?? null,
    typecheck: files.length ? (real ? projectCheck(dir, real.checks.typecheck) : npmScript(dir, 'typecheck')) : null,
    ...(real ? { lint: files.length ? projectCheck(dir, real.checks.lint) : null } : {}),
    test: files.length ? (real ? projectCheck(dir, real.checks.test) : npmScript(dir, 'test')) : null,
    profileWritten: existsSync(profilePath),
    conventionsWritten: existsSync(join(dir, '.codeprint', 'conventions.md')),
    changesFiles: existsSync(join(dir, '.codeprint', 'changes')) ? readdirSync(join(dir, '.codeprint', 'changes')).sort() : [],
    claudeMdChanged: claudeMdBefore !== claudeMdAfter,
    claudeMdImport: existsSync(profilePath) ? readJson(profilePath).claudeMdImport ?? null : null,
  };

  const record = {
    ...(task ? { task: task.id } : real ? { real: real.slug } : { fixture }),
    ...(real ? { repo: { url: real.url, commit: real.commit, licence: real.licence }, stack: stackOf(dir) } : {}),
    handWritten: false,
    prompt: values.plain ? prompt : `/codeprint:codeprint ${prompt}`,
    ...(values.plain ? { plain: true, pluginLoaded: false } : {}),
    ...(values['claude-md'] ? { claudeMd: values['claude-md'] } : {}),
    ...(values['without-codeprint'] ? { codeprint: 'none: .codeprint/ and its git history removed before the run' } : {}),
    ...(values.baseline ? { baseline: true } : {}),
    ...(probe ? { probe } : {}),
    model: values.model || 'default',
    date,
    claudeVersion: summary.claudeVersion,
    answersFile: answers ? answers.replace(`${ROOT}/`, '') : null,
    allowedTools: values.allow,
    permissionMode: values.mode,
    ...(profileBefore ? { profile: 'profile-before.json' } : {}),
    confirmed: confirmedFrom(answersOut),
    checks,
    stats: { turns: summary.turns, costUsd: summary.costUsd, durationSeconds: summary.durationSeconds, usage: summary.usage, resultSubtype: summary.resultSubtype, isError: summary.isError },
    skillListed: summary.skillListed,
    permissionDenials: summary.permissionDenials,
    toolErrors: summary.toolErrors,
    toolUses: summary.toolUses,
    // Stage lines in Claude's own messages (what the developer saw), and which of A-D they cover.
    stageLines: summary.stageLines,
    stagesSaid: summary.stagesSaid,
    // Did the session go looking for codeprint's files itself (a Read, Grep, Glob or command naming .codeprint)?
    openedCodeprint: summary.toolUses.filter((t) => /\.codeprint\b/.test(t.detail)).length,
    note: '',
    ...extra,
  };
  // Recorded runs go in the repo: keep local paths out of them.
  const clean = (text) => {
    const out = text.split(dir).join('<repo>').split(ROOT).join('<plugin>');
    // With --share-modules, node_modules resolves into the earlier run's folder.
    return values.from ? out.split(resolve(values.from)).join('<from>') : out;
  };
  for (const list of [record.toolUses, record.permissionDenials]) for (const item of list) for (const k of Object.keys(item)) item[k] = clean(item[k]);
  record.toolErrors = record.toolErrors.map(clean);
  for (const k of ['typecheck', 'lint', 'test']) if (checks[k]) checks[k].tail = clean(checks[k].tail);

  if (!values['no-record']) {
    const out = join(HERE, 'runs', name);
    rmSync(out, { recursive: true, force: true });
    mkdirSync(out, { recursive: true });
    if (batch) writeFileSync(join(out, 'batch.json'), `${JSON.stringify(batch, null, 2)}\n`);
    if (answersOut) writeFileSync(join(out, 'answers.json'), `${JSON.stringify(answersOut, null, 2)}\n`);
    // A learn session leaves one batch and one answers file per round, and the profile it started from.
    for (const f of existsSync(tmp) ? readdirSync(tmp).filter((f) => /^learn-(start|\d+(-answers)?)\.json$/.test(f)) : []) {
      // A learn question's code is an excerpt of the project's own source: keep a real project's out of this repo.
      if (real && /^learn-\d+\.json$/.test(f)) writeFileSync(join(out, f), `${JSON.stringify(redactCode(readJson(join(tmp, f))), null, 2)}\n`);
      else copyIfExists(join(tmp, f), join(out, f));
    }
    if (profileBefore) writeFileSync(join(out, 'profile-before.json'), profileBefore);
    // A real project's own source stays out of this repo: keep the files the skill created, and only
    // a diff for the ones it changed.
    const added = new Set(real ? sh('git', ['ls-files', '--others', '--exclude-standard'], dir).stdout.split('\n').filter(Boolean) : files);
    for (const f of files.filter((f) => added.has(f))) copyIfExists(join(dir, f), join(out, 'files', f));
    const changed = files.filter((f) => !added.has(f));
    if (changed.length) writeFileSync(join(out, 'changed.diff'), clean(sh('git', ['diff', '--unified=0', base, '--', ...changed], dir).stdout));
    for (const f of ['profile.json', 'conventions.md', 'changes']) copyIfExists(join(dir, '.codeprint', f), join(out, 'codeprint', f));
    const conventionsDiff = sh('git', ['diff', base, '--', '.codeprint/conventions.md', 'CLAUDE.md'], dir).stdout;
    if (conventionsDiff) writeFileSync(join(out, 'codeprint', 'diff.patch'), conventionsDiff);
    writeFileSync(join(out, 'final.md'), `${clean(summary.final.trim())}\n`);
    writeFileSync(join(out, 'run.json'), `${JSON.stringify(record, null, 2)}\n`);
    process.stderr.write(`e2e: recorded in ${out}\n`);
  }
  // Leave the repo committed, so a second feature (--repo) diffs against this run's end state.
  commitAll(dir, `after ${name}`);
  process.stdout.write(`${JSON.stringify({ name, workDir: dir, transcript: transcriptPath, checks, stats: record.stats, permissionDenials: summary.permissionDenials.length, files }, null, 2)}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((e) => {
    process.stderr.write(`e2e: ${e.message}\n`);
    process.exitCode = 1;
  });
}
