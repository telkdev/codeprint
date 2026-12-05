#!/usr/bin/env node
// Command line for the style profile. The logic lives in profile-core.mjs.
//
//   profile.mjs detect     [--root <dir>]
//   profile.mjs merge-scan --profile <file> --scan <file>[,<file>] [--write]
//   profile.mjs apply      --profile <file> --answers <file> [--own <id=option,...>] [--edits <file>] [--feature <name>] [--write]
//   profile.mjs render     --profile <file> [--out <file>] [--hint]
//   profile.mjs show       --profile <file>
//   profile.mjs read       --profile <file> --habit <id> --counts <option=n,...> --rule <sentence> [--examples <file,...>] [--title <text>] [--write]
//   profile.mjs example    --profile <file> --habit <id> --file <path> --lines <from-to> [--write]
//   profile.mjs open       --profile <file> --files <path,...> [--feature <request>]
//   profile.mjs claude-md  --profile <file> [--add | --decline] [--file CLAUDE.md]
//   profile.mjs frontier   --profile <file> [--round <n>] [--asked <id,...>]
//   profile.mjs excerpt    --profile <file> --habit <id> [--scan <file>]
//   profile.mjs uses       --profile <file> --habit <id> --option <id>
//   profile.mjs check      --profile <file> [--file CLAUDE.md]
//   profile.mjs resolve    --profile <file>
//   profile.mjs merge      --profile <ours> --base <file> --theirs <file> [--write]
//
// For teams (docs/team.md). `check` is for CI: it fails when profile.json is not
// valid JSON (or still has conflict markers), when conventions.md is not what
// profile.json renders to, or when CLAUDE.md does not import the rules.
// `resolve` is run after git reports a conflict in .codeprint/: it reads the three
// versions of profile.json from the git index, merges them (merge-profiles.mjs),
// rewrites profile.json and conventions.md and stages both. `merge` is the same
// merge as a git merge driver (%A %O %B), for teams that configure one.
//
// `detect` says which stack each package of the repo is (stacks.mjs detectStacks) and
// prints the exact scan and merge-scan commands to run, so the stack is never judged
// from package.json by eye. A repo with a Vue app and a Node.js server gets one scan
// per package, both merged into the one profile (`merge-scan --scan a.json,b.json`).
//
// `uses` lists the files that show one option of a habit, over every file (not the
// scan's sample): after a review changes a rule, the code written the old way.
//
// `frontier` and `excerpt` are for /codeprint:codeprint learn (reference/learn.md).
// `frontier` lists the questions for one round: open habits whose prerequisites
// (stacks/vue-deps.json) are settled, ranked, at most 5, and nothing after round 3.
// Round 1 keeps a copy of the profile as it stood in <profile dir>/tmp/learn-start.json,
// so a session can be checked afterwards. `excerpt` prints a few line ranges of the
// developer's own code that show a habit, for the question to be written from.
//
// `render --out` says what it saved; with --hint it adds the one line a scan ends
// with when habits are still open (the wording lives here so it never drifts).
//
// `claude-md` is the one change codeprint makes outside .codeprint/: the line
// `@.codeprint/conventions.md` in CLAUDE.md, so later sessions read the rules.
// Without a flag it only says whether to ask. --add appends the line (once: it is
// never added twice) and records the yes; --decline records the no.
//
// `open` is stage B made mechanical: given the files the plan adds or changes and the
// request in the developer's words, it lists the open habits those touch, ranked, with
// the ones to ask filled up to the budget (touches.mjs has the rules).
//
// `example` copies a few lines (at most 8) of the developer's own code into a habit's
// `example`, shown under its rule in conventions.md.
//
// `read` records a habit the scanner cannot count, from files Claude read: the
// counts go through the same thresholds as a scan, and the title and options
// come from the catalog (scan-vue.mjs READ_HABITS) when the id is in it.
// --rule is the rule for the leading option in this repo's own words, saying no
// more than the files show ("Track a request with a boolean ref named loading."),
// and is required for a catalog read habit whenever the files show one: the
// catalog's generic sentence once put an error ref the repo never had into
// every later session.
//
// `merge-scan --write` also creates <profile dir>/.gitignore (ignoring tmp/) if it
// is missing, and prints the overview that `show` prints: every habit in one line,
// grouped by what is known, with its id.
//
// Without --write / --out the result goes to stdout and no file is touched.
//
// `apply` turns the answers into a short list of edits, each citing the answer
// that caused it, and applies only those. With --write it saves the profile,
// saves the edit list next to it as changes/<date>-<feature>.json, and prints
// a plain "What I learned this time" block. Pass --edits to apply a list you
// adjusted by hand; it is checked the same way (cited, current, under the cap).

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { CATALOG, READ_IDS, STACKS, detectStacks, stackFor, stackOfHabit } from './stacks.mjs';
import { ANCHORS, excerpts, frontier, frontierReport, learnable } from './learn.mjs';
import { loadStackDeps } from './stack-deps.mjs';
import { applyEdits, conventionsCounts, editCap, knownStageLine, learnedLines, mergeScan, nothingAskedStageLine, planEdits, profileOverview, readStageLine, rememberStageLine, renderConventions, scanHint } from './profile-core.mjs';
import { sayLine } from './say-line.mjs';
import { disagreementLines, mergeProfiles } from './merge-profiles.mjs';
import { execFileSync } from 'node:child_process';
import { openHabits, openReport } from './touches.mjs';

const USAGE = `Usage:
  profile.mjs detect     [--root <dir>]
  profile.mjs merge-scan --profile <file> --scan <file>[,<file>] [--write]
  profile.mjs apply      --profile <file> --answers <file> [--own <id=option,...>] [--edits <file>] [--feature <name>] [--write]
  profile.mjs render     --profile <file> [--out <file>] [--hint] [--stage]
  profile.mjs show       --profile <file> [--stage]
  profile.mjs read       --profile <file> --habit <id> --counts <option=n,...> --rule <sentence> [--examples <file,...>] [--title <text>] [--write]
  profile.mjs example    --profile <file> --habit <id> --file <path> --lines <from-to> [--write]
  profile.mjs open       --profile <file> --files <path,...> [--feature <request>]
  profile.mjs claude-md  --profile <file> [--add | --decline] [--file CLAUDE.md]
  profile.mjs frontier   --profile <file> [--round <n>] [--asked <id,...>]
  profile.mjs excerpt    --profile <file> --habit <id> [--scan <file>]
  profile.mjs uses       --profile <file> --habit <id> --option <id>
  profile.mjs check      --profile <file> [--file CLAUDE.md]
  profile.mjs resolve    --profile <file>
  profile.mjs merge      --profile <ours> --base <file> --theirs <file> [--write]`;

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

function save(path, text) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

/** changes/<date>-<feature-slug>.json, with a numeric suffix if that name is taken (e.g. a later review). */
function changesPath(profilePath, date, feature) {
  const slug = (feature ?? 'changes').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'changes';
  const base = join(dirname(profilePath), 'changes', `${date}-${slug}`);
  let path = `${base}.json`;
  for (let n = 2; existsSync(path); n += 1) path = `${base}-${n}.json`;
  return path;
}

/**
 * --own q2=on,q4=status: say which option each own-version answer amounts to
 * (or a new short id), so nobody edits answers.json by hand. An own answer left
 * unmapped is kept as "own", with the developer's text as the example.
 */
function mapOwnAnswers(result, spec) {
  if (!spec) return;
  for (const part of spec.split(',')) {
    const [id, value] = part.split('=').map((x) => x?.trim());
    const answer = (result.answers ?? []).find((a) => a.id === id);
    if (!answer || !value) throw new Error(`--own: "${part}" should be <question id>=<option id>`);
    if (answer.source !== 'own') throw new Error(`--own: ${id} is not an own-version answer`);
    answer.value = value;
    answer.label = null;
  }
}

/** Apply answers as cited edits; print or save the result. */
function apply(values, existing, date) {
  const result = readJson(values.answers, 'answers');
  mapOwnAnswers(result, values.own);
  const feature = values.feature ?? result.feature ?? null;
  const edits = values.edits ? readJson(values.edits, 'edits') : planEdits(existing, result, { catalog: CATALOG });
  if (!Array.isArray(edits)) throw new Error('--edits must be a JSON array of edits');
  const profile = applyEdits(existing, edits, result, { date, feature });
  const learned = learnedLines(edits, profile);
  const changes = { date, feature, cap: editCap(result), edits, learned };

  // A learn round where nothing was answered saves nothing at all: no guesses, no empty change file.
  if (result.mode === 'learn' && edits.length === 0) {
    const nobody = (result.answers ?? []).every((a) => a.source === 'guess');
    process.stdout.write(`${nobody ? 'Nobody answered in this round, so nothing new was saved. Nothing is guessed: the habits stay open.' : 'Nothing new: the answers matched what was already known. Nothing was saved.'}\n${sayLine(rememberStageLine(result))}`);
    return;
  }

  if (!values.write) {
    process.stdout.write(`${JSON.stringify({ changes, profile }, null, 2)}\n`);
    return;
  }
  save(values.profile, `${JSON.stringify(profile, null, 2)}\n`);
  const path = changesPath(values.profile, date, feature);
  save(path, `${JSON.stringify(changes, null, 2)}\n`);
  const lines = learned.length ? learned.map((l) => `- ${l}`) : ['- Nothing new: the answers matched what was already known.'];
  // A review that changes a rule leaves code written the old way; say how to find it, so "nothing uses it" is checked, not assumed.
  const changed = edits.filter((e) => result.answers?.find((a) => (a.id ?? null) === e.sourceAnswerId)?.source === 'review' && e.before?.choice && e.before.choice !== e.after.choice);
  for (const e of changed) lines.push('', `Code written the old way ("${e.before.choice}") stays as it is. Find it before you say anything about it: node <skill>/scripts/profile.mjs uses --profile ${values.profile} --habit ${e.habitId} --option ${e.before.choice}`);
  process.stdout.write(`What I learned this time\n${lines.join('\n')}\n\n${edits.length} edit(s) saved to ${path}\n${sayLine(rememberStageLine(result))}`);
}

const IMPORT_LINE = '@.codeprint/conventions.md';
// The line as a person might have written it by hand: with ./, or with spaces around it.
const IMPORT_PRESENT = /^[ \t]*@(?:\.\/)?\.codeprint\/conventions\.md[ \t]*$/m;

/** Whether to offer the CLAUDE.md line, and adding or declining it. Never adds it twice. */
function claudeMd(values, profile) {
  if (!profile) throw new Error(`no profile at ${values.profile}; run merge-scan first`);
  if (values.add && values.decline) throw new Error('claude-md takes --add or --decline, not both');
  const file = values.file ?? 'CLAUDE.md';
  const text = existsSync(file) ? readFileSync(file, 'utf8') : null;
  const present = text !== null && IMPORT_PRESENT.test(text);
  const record = (status) => {
    if (profile.claudeMdImport === status) return;
    save(values.profile, `${JSON.stringify({ ...profile, claudeMdImport: status }, null, 2)}\n`);
  };

  if (values.decline) {
    record('declined');
    process.stdout.write(`Noted: no CLAUDE.md line. I will not ask again. To add it yourself later, put this line in ${file}: ${IMPORT_LINE}\n`);
    return;
  }
  if (values.add) {
    if (!present) {
      const before = text === null || text === '' ? '' : text.endsWith('\n') ? `${text}\n` : `${text}\n\n`;
      save(file, `${before}${IMPORT_LINE}\n`);
    }
    record('added');
    process.stdout.write(present
      ? `${file} already imports the rules; nothing changed.\n`
      : `Added ${IMPORT_LINE} to ${file}${text === null ? ' (new file)' : ''}. Every new session in this repo reads the rules from now on.\n`);
    return;
  }
  if (present) process.stdout.write(`${file} already imports .codeprint/conventions.md. Do not ask; every new session already reads the rules.\n`);
  else if (profile.claudeMdImport === 'declined') process.stdout.write('The developer said no to the CLAUDE.md line before. Do not ask again.\n');
  else if (profile.claudeMdImport === 'added') process.stdout.write(`The CLAUDE.md line was added once and has since been removed. Do not add it back or ask again.\n`);
  else {
    process.stdout.write(
      `Ask once: add the line ${IMPORT_LINE} to ${file}${text === null ? ' (it does not exist yet; it would be created)' : ''}, so every new session in this repo reads the rules?\n` +
      'Yes: run claude-md --add. No: run claude-md --decline.\n' +
      `Nobody to answer: run neither. Say that the rules take effect in new sessions once ${file} has the line ${IMPORT_LINE}, and that they can add it themselves or say yes the next time codeprint runs.\n`,
    );
  }
}

/** The folder a stack's package was scanned in ('.' for the profile's own stack). */
const packageDir = (profile, stack) => profile?.stacks?.[stack] ?? '.';
/** A path a scan listed, from the repo root: scan-vue lists paths inside its package folder, scan-node from the root. */
const fromRoot = (profile, stack, path) => (stack === 'vue' && packageDir(profile, stack) !== '.' && !existsSync(path) ? join(packageDir(profile, stack), path).split('\\').join('/') : path);
/** The default scan file for a habit's stack: tmp/scan.json for Vue, tmp/scan-<stack>.json for the others. */
const defaultScan = (profilePath, id) => join(dirname(profilePath), 'tmp', stackFor(id).scanFile);

/** Line ranges of the developer's own code that show a habit, for a learn question. */
function printExcerpts(values, profile) {
  if (!profile) throw new Error(`no profile at ${values.profile}; run merge-scan first`);
  if (!values.habit) throw new Error('excerpt needs --habit');
  const scanPath = values.scan ?? defaultScan(values.profile, values.habit);
  const stack = stackFor(values.habit);
  // The scan lists example files for every option; the profile keeps only the leading one's.
  const scan = existsSync(scanPath) ? readJson(scanPath, 'scan') : stack.scan(packageDir(profile, stack.id));
  const examplesOf = (id) => {
    const found = scan.habits?.find((h) => h.id === id);
    const fromScan = Object.entries(found?.examples ?? {}).flatMap(([option, paths]) => paths.map((path) => ({ path: fromRoot(profile, stack.id, path), option })));
    const habit = profile.habits.find((h) => h.id === id);
    const fromProfile = (habit?.evidence?.examples ?? []).map((path) => ({ path: fromRoot(profile, stack.id, path), option: habit.choice ?? undefined }));
    return [...fromScan, ...fromProfile];
  };
  let candidates = examplesOf(values.habit);
  const fallback = candidates.length === 0;
  if (fallback) candidates = stack.fallbackHabits(values.habit).flatMap((id) => examplesOf(id).map((c) => ({ path: c.path })));
  const seen = new Set();
  const files = candidates.filter((c) => !seen.has(c.path) && seen.add(c.path) && existsSync(c.path)).map((c) => ({ ...c, src: readFileSync(c.path, 'utf8') }));
  const found = excerpts(values.habit, files, { fallback });
  const habit = profile.habits.find((h) => h.id === values.habit) ?? { title: CATALOG[values.habit]?.title ?? values.habit, options: CATALOG[values.habit]?.options ?? [] };
  const label = (option) => habit.options?.find((o) => o.id === option)?.label ?? option;
  const out = [`Excerpts for ${values.habit} (${habit.title}).`];
  out.push(fallback
    ? 'No file shows this habit yet. These are files of the kind it would appear in: write the question\'s code in their style, and give the one you started from as "excerptFrom".'
    : 'Pick one and trim it to the 5-25 lines that show the habit. One option keeps it as it is; the other changes only this habit. Give its path:from-to as "excerptFrom".');
  out.push('');
  if (!found.length) out.push('Nothing found to show. Read a file of the kind this habit lives in and take 5-25 lines from it yourself.');
  for (const e of found) {
    const lang = LANG[e.path.slice(e.path.lastIndexOf('.'))] ?? '';
    out.push(`${e.path}:${e.from}-${e.to}${e.option && !fallback ? ` (shows "${label(e.option)}")` : ''}`, `\`\`\`${lang}`, e.code, '```', '');
  }
  process.stdout.write(`${out.join('\n').trimEnd()}\n`);
}

// Every file, not the scan's sample: a review must not miss code written the old way.
const ALL_FILES = 1_000_000;
const MAX_LISTED = 40;

/**
 * Which files show an option of a habit: after a review changes a rule, the code written
 * under the old one. Counted habits use the scanner's own detectors over every file;
 * read habits cannot be found by a regex, so it says what to search for instead.
 */
function printUses(values, profile) {
  if (!values.habit || !values.option) throw new Error('uses needs --habit and --option (the old way, e.g. --habit vue.v-model --option prop-emit)');
  const habit = profile?.habits.find((h) => h.id === values.habit);
  const known = CATALOG[values.habit] ?? habit;
  if (!known) throw new Error(`no habit ${values.habit} in the profile or the catalog`);
  const option = known.options.find((o) => o.id === values.option);
  if (!option) throw new Error(`--option: ${values.option} is not an option of ${values.habit} (options: ${known.options.map((o) => o.id).join(', ')})`);
  const out = [];
  const anchor = ANCHORS[values.habit]?.[values.option];
  const hint = anchor ? `Also search the code yourself (Grep) for this pattern before you report, because the detector is a regex and can miss a file: ${anchor.source}` : 'Also search the code yourself (Grep) for how that way is written, because the detector is a regex and can miss a file.';
  if (READ_IDS.has(values.habit)) {
    out.push(`${values.habit} is a habit Claude reads, not one the scanner counts, so no file list here.`);
    const examples = habit?.choice === values.option ? habit.evidence?.examples ?? [] : [];
    if (examples.length) out.push(`The files it was read from, which showed "${option.label}": ${examples.join(', ')}.`);
    out.push(`Read the files of the kind it lives in and find those that use "${option.label}". ${hint}`);
  } else {
    const stack = stackFor(values.habit);
    const scan = stack.scan(packageDir(profile, stack.id), { maxFiles: ALL_FILES, examplesPerOption: ALL_FILES });
    const files = (scan.habits.find((h) => h.id === values.habit)?.examples?.[values.option] ?? []).map((f) => fromRoot(profile, stack.id, f));
    out.push(files.length
      ? `${files.length} file${files.length === 1 ? ' uses' : 's use'} "${option.label}", by the scanner's count over all ${scan.files.scanned} files:`
      : `No file uses "${option.label}", by the scanner's count over all ${scan.files.scanned} files.`);
    for (const f of files.slice(0, MAX_LISTED)) out.push(`- ${f}`);
    if (files.length > MAX_LISTED) out.push(`- and ${files.length - MAX_LISTED} more`);
    out.push('', hint);
  }
  out.push('', 'Tell the developer what you found, by path, in one or two lines, and offer to bring those files in line with the new rule. Say "no file" only when both this list and your own search found none. Change nothing unless they say yes.');
  process.stdout.write(`${out.join('\n')}\n`);
}

/** The questions for one round of learn. Round 1 keeps a copy of the profile it started from. */
function printFrontier(values, profile) {
  if (!profile) throw new Error(`no profile at ${values.profile}; run merge-scan first`);
  const round = values.round === undefined ? 1 : Number(values.round);
  if (!Number.isInteger(round) || round < 1) throw new Error('--round must be 1, 2 or 3');
  const asked = (values.asked ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const result = frontier(profile, loadStackDeps(profile), { round, asked, catalog: CATALOG });
  if (round === 1) save(join(dirname(values.profile), 'tmp', 'learn-start.json'), `${JSON.stringify(profile, null, 2)}\n`);
  process.stdout.write(frontierReport(result));
}

const MAX_EXAMPLE_LINES = 8;
const LANG = { '.vue': 'vue', '.ts': 'ts', '.tsx': 'ts', '.mts': 'ts', '.cts': 'ts', '.js': 'js', '.jsx': 'js', '.mjs': 'js', '.cjs': 'js', '.css': 'css', '.scss': 'css', '.html': 'html' };

/** Copy lines from one of the developer's files into a habit's example. */
function setExample(values, profile, date) {
  if (!profile) throw new Error(`no profile at ${values.profile}; run merge-scan first`);
  if (!values.habit || !values.file || !values.lines) throw new Error('example needs --habit, --file and --lines (e.g. --lines 4-9)');
  const habit = profile.habits.find((h) => h.id === values.habit);
  if (!habit) throw new Error(`no habit ${values.habit} in the profile`);
  const [from, to = from] = values.lines.split('-').map(Number);
  if (!(from >= 1 && to >= from)) throw new Error('--lines must be a range like 4-9');
  if (to - from + 1 > MAX_EXAMPLE_LINES) throw new Error(`--lines: keep an example to ${MAX_EXAMPLE_LINES} lines or fewer`);
  let text;
  try {
    text = readFileSync(values.file, 'utf8');
  } catch {
    throw new Error(`cannot read ${values.file}`);
  }
  const lines = text.split('\n').slice(from - 1, to);
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^\s*/)[0].length));
  const code = lines.map((l) => l.slice(indent)).join('\n').trimEnd();
  if (!code) throw new Error(`lines ${values.lines} of ${values.file} are empty`);
  const ext = values.file.slice(values.file.lastIndexOf('.'));
  const next = structuredClone(profile);
  next.habits.find((h) => h.id === values.habit).example = { file: values.file.replace(/\\/g, '/'), lang: LANG[ext] ?? '', code };
  next.updated = date;
  const out = `${JSON.stringify(next, null, 2)}\n`;
  if (values.write) {
    save(values.profile, out);
    process.stdout.write(`Saved the example for ${values.habit}:\n${code}\n`);
  } else process.stdout.write(out);
}

/** A one-habit scan from what Claude counted by reading: --counts refs=1,reactive=2. */
function readHabit(values, profile) {
  if (!values.habit || !values.counts) throw new Error('read needs --habit and --counts (e.g. --counts refs=1,reactive=2)');
  const counts = {};
  for (const part of values.counts.split(',')) {
    const [id, n] = part.split('=').map((x) => x.trim());
    if (!id || !/^\d+$/.test(n ?? '')) throw new Error(`--counts: "${part}" is not option=number`);
    counts[id] = Number(n);
  }
  const known = CATALOG[values.habit] ?? profile.habits.find((h) => h.id === values.habit);
  const options = known?.options ?? Object.keys(counts).map((id) => ({ id, label: id }));
  const unknown = Object.keys(counts).filter((id) => !options.some((o) => o.id === id));
  if (unknown.length) throw new Error(`--counts: ${unknown.join(', ')} is not an option of ${values.habit} (options: ${options.map((o) => o.id).join(', ')})`);
  const [top, topCount] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] ?? [];
  const rule = checkRule(values, topCount > 0 ? top : null);
  const examples = values.examples ? values.examples.split(',').map((f) => f.trim()).filter(Boolean) : [];
  // The habit's own stack when codeprint knows it (a Node.js habit in a profile that also has Vue).
  return {
    stack: STACKS[stackOfHabit(values.habit)] ? stackOfHabit(values.habit) : profile.stack,
    rule: rule && { option: top, text: rule },
    habits: [{ id: values.habit, title: values.title ?? known?.title ?? values.habit, options: options.map((o) => ({ ...o })), counts, examples: top ? { [top]: examples } : {} }],
  };
}

const MAX_RULE = 200;
/** The repo's own wording for what Claude read. Required for a catalog read habit once the files show an option. */
function checkRule(values, top) {
  const rule = values.rule?.trim();
  if (!rule) {
    if (top && READ_IDS.has(values.habit)) {
      throw new Error(`read: --rule is required for ${values.habit}: the rule for "${top}" in this repo's own words, saying no more than the files you read show (its real names; no parts the files do not have). For example --rule "Track a request with a boolean ref named loading." (no backticks or $ in it: it goes through the shell)`);
    }
    return null;
  }
  if (/\n/.test(rule) || rule.length > MAX_RULE) throw new Error(`read: --rule must be one sentence on one line, at most ${MAX_RULE} characters`);
  return /[.!?)`]$/.test(rule) ? rule : `${rule}.`;
}

/** Put the repo's own wording on the option it describes, in the profile only (the catalog is never changed). */
function withRule(profile, habitId, rule) {
  if (!rule) return profile;
  const habit = profile.habits.find((h) => h.id === habitId);
  habit.options = habit.options.map((o) => (o.id === rule.option ? { ...o, rule: rule.text } : o));
  return profile;
}

// --- Teams -----------------------------------------------------------------

const CONFLICT = /^(<{7}|>{7}) /m;

/** Problems a CI job should fail on, each with the command that fixes it. */
function check(values) {
  const problems = [];
  const conventionsPath = join(dirname(values.profile), 'conventions.md');
  const claudePath = values.file ?? join(dirname(dirname(resolve(values.profile))), 'CLAUDE.md');
  let profile = null;
  if (!existsSync(values.profile)) problems.push(`${values.profile} is missing. Run /codeprint:codeprint scan.`);
  else {
    const text = readFileSync(values.profile, 'utf8');
    if (CONFLICT.test(text)) problems.push(`${values.profile} still has git conflict markers. Run: node <codeprint>/skills/codeprint/scripts/profile.mjs resolve --profile ${values.profile}`);
    else {
      try {
        profile = JSON.parse(text);
      } catch (e) {
        problems.push(`${values.profile} is not valid JSON: ${e.message}`);
      }
    }
  }
  if (profile) {
    const want = renderConventions(profile);
    const have = existsSync(conventionsPath) ? readFileSync(conventionsPath, 'utf8') : null;
    if (have === null) problems.push(`${conventionsPath} is missing.`);
    else if (have !== want) problems.push(`${conventionsPath} is out of date with ${values.profile} (edited by hand, or merged as text).`);
    if (have !== want) problems.push(`  Fix: node <codeprint>/skills/codeprint/scripts/profile.mjs render --profile ${values.profile} --out ${conventionsPath}`);
    const claude = existsSync(claudePath) ? readFileSync(claudePath, 'utf8') : '';
    if (!IMPORT_PRESENT.test(claude)) problems.push(`${relative(process.cwd(), claudePath) || claudePath} does not import the rules, so Claude sessions never read them. Add this line to it: ${IMPORT_LINE}`);
  }
  if (problems.length) {
    process.stderr.write(`codeprint check: ${problems.filter((p) => !p.startsWith('  ')).length} problem(s)\n${problems.map((p) => (p.startsWith('  ') ? p : `- ${p}`)).join('\n')}\n`);
    process.exitCode = 1;
    return;
  }
  const settled = profile.habits.filter((h) => h.status === 'consistent' || h.status === 'confirmed').length;
  process.stdout.write(`codeprint check: ok. ${settled} rule${settled === 1 ? '' : 's'} in ${conventionsPath}, imported by CLAUDE.md.\n`);
}

const parseProfile = (text, what) => {
  if (!text.trim()) return null;
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new Error(`${what} is not valid JSON: ${e.message}`);
  }
};

function reportMerge(disagreements, out) {
  if (!disagreements.length) return;
  out.write(`codeprint: ${disagreements.length} habit${disagreements.length === 1 ? '' : 's'} settled differently on the two branches:\n${disagreementLines(disagreements).join('\n')}\n`);
}

/** After `git merge` / `git rebase` stops on a conflict in .codeprint/: merge from the index, re-render, stage. */
function resolveConflict(values, date) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  let top;
  try {
    top = git('rev-parse', '--show-toplevel').trim();
  } catch {
    throw new Error('resolve must run inside a git repository');
  }
  const rel = relative(top, resolve(values.profile)).split('\\').join('/');
  const stage = (n) => {
    try {
      return git('show', `:${n}:${rel}`);
    } catch {
      return null;
    }
  };
  const ours = stage(2);
  const theirs = stage(3);
  const conventionsPath = join(dirname(values.profile), 'conventions.md');
  let merged;
  if (ours === null || theirs === null) {
    if (!existsSync(values.profile)) throw new Error(`no ${values.profile} and no conflict for it in git`);
    merged = readJson(values.profile, 'profile');
    if (CONFLICT.test(readFileSync(values.profile, 'utf8'))) throw new Error(`${values.profile} has conflict markers but git has no conflict for it; take one side by hand and run render`);
    process.stdout.write(`No conflict in ${values.profile}; rebuilding ${conventionsPath} from it.\n`);
  } else {
    const r = mergeProfiles(parseProfile(stage(1) ?? '', 'base profile'), parseProfile(ours, 'our profile'), parseProfile(theirs, 'their profile'), { date });
    merged = r.profile;
    save(values.profile, `${JSON.stringify(merged, null, 2)}\n`);
    process.stdout.write(`Merged ${values.profile} (${merged.habits.length} habits).\n`);
    reportMerge(r.disagreements, process.stdout);
  }
  save(conventionsPath, renderConventions(merged));
  git('add', '--', relative(process.cwd(), resolve(values.profile)) || values.profile, conventionsPath);
  process.stdout.write(`Rebuilt ${conventionsPath} and staged both. Continue the merge as usual (git commit, or git rebase --continue).\n`);
}

/** git merge driver: merge --profile %A --base %O --theirs %B --write. The result goes to %A. */
function mergeDriver(values, date) {
  if (!values.base || !values.theirs) throw new Error('merge needs --profile (ours), --base and --theirs');
  const read = (p, what) => parseProfile(readFileSync(p, 'utf8'), what);
  const ours = read(values.profile, 'our profile');
  const theirs = read(values.theirs, 'their profile');
  if (!ours || !theirs) throw new Error('merge: one side is empty');
  const { profile, disagreements } = mergeProfiles(read(values.base, 'base profile'), ours, theirs, { date });
  const text = `${JSON.stringify(profile, null, 2)}\n`;
  if (values.write) save(values.profile, text);
  else process.stdout.write(text);
  reportMerge(disagreements, process.stderr);
  if (values.write) process.stderr.write('codeprint: profile.json merged. Rebuild conventions.md: profile.mjs render --profile .codeprint/profile.json --out .codeprint/conventions.md\n');
}

// --- Which stack each package is ----------------------------------------------------

// The folder as it was run from, not its real path: when the skill folder is reached through a link, the
// printed commands must start with the same path as ${CLAUDE_SKILL_DIR}, or they fall outside allowed-tools.
const SCRIPTS = process.argv[1] && basename(process.argv[1]) === 'profile.mjs' ? dirname(resolve(process.argv[1])) : dirname(fileURLToPath(import.meta.url));

/** The stacks of the repo, per package folder, and the exact commands to scan them. */
function detect(values) {
  const root = values.root ?? '.';
  const found = detectStacks(root);
  const out = [];
  const where = (dir) => (dir === '.' ? 'the repo root' : `${dir}/`);
  const supported = [];
  for (const p of found) {
    if (STACKS[p.stack]) {
      // One package per stack: the profile keeps one folder for each.
      const first = !supported.some((s) => s.stack === p.stack);
      out.push(`- ${STACKS[p.stack].name} in ${where(p.dir)} (${p.why})${first ? '' : `: not scanned, codeprint keeps one ${STACKS[p.stack].name} package per profile; it follows the rules of ${where(supported.find((s) => s.stack === p.stack).dir)}`}`);
      if (first) supported.push(p);
    } else if (p.stack === 'unsupported') out.push(`- ${p.why} in ${where(p.dir)}: not covered; Node.js habits are not asked there, only the general habits.`);
    else out.push(`- ${p.why} in ${where(p.dir)}: not a stack codeprint knows; only the general habits there.`);
  }
  if (!supported.length) {
    process.stdout.write(`${out.length ? `Found:\n${out.join('\n')}\n\n` : ''}No Vue 3 app or Node.js server or tool here. Say in one line that codeprint only knows Vue 3 and Node.js so far and use the general habits (reference/workflow.md, end). \`scan\` and \`learn\` stop here.\n`);
    return;
  }
  const dirArg = (dir) => (root === '.' ? dir : join(root, dir));
  const scans = supported.map((p) => ({ ...p, out: `.codeprint/tmp/${STACKS[p.stack].scanFile}` }));
  out.unshift('Found:');
  out.push('', `Run these from the repo root, one per Bash call:`);
  for (const s of scans) out.push(`node "${join(SCRIPTS, STACKS[s.stack].scanner)}" ${dirArg(s.dir)} --out ${s.out}`);
  out.push(`node "${join(SCRIPTS, 'profile.mjs')}" merge-scan --profile .codeprint/profile.json --scan ${scans.map((s) => s.out).join(',')} --write`);
  if (scans.length > 1) out.push('', 'Each planned file follows its package: a .vue file is Vue; any other file follows the deepest package folder that holds it. One feature that touches both gets one set of questions.');
  process.stdout.write(`${out.join('\n')}\n`);
}

function main(argv) {
  const { positionals, values } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      profile: { type: 'string' },
      scan: { type: 'string' },
      answers: { type: 'string' },
      edits: { type: 'string' },
      feature: { type: 'string' },
      date: { type: 'string' }, // for reproducible output; defaults to today
      habit: { type: 'string' },
      option: { type: 'string' },
      counts: { type: 'string' },
      examples: { type: 'string' },
      title: { type: 'string' },
      rule: { type: 'string' },
      file: { type: 'string' },
      lines: { type: 'string' },
      own: { type: 'string' },
      round: { type: 'string' },
      asked: { type: 'string' },
      files: { type: 'string' },
      out: { type: 'string' },
      base: { type: 'string' },
      root: { type: 'string' },
      theirs: { type: 'string' },
      hint: { type: 'boolean', default: false },
      stage: { type: 'boolean', default: false },
      add: { type: 'boolean', default: false },
      decline: { type: 'boolean', default: false },
      write: { type: 'boolean', default: false },
    },
  });
  const command = positionals[0];
  if (command === 'detect') return detect(values);
  if (!values.profile) throw new Error(`--profile is required\n\n${USAGE}`);
  if (command !== 'merge-scan' && command !== 'merge') checkRoot([values.profile, values.answers, values.edits, values.out]);
  const date = values.date ?? new Date().toISOString().slice(0, 10);

  if (command === 'check') return check(values);
  if (command === 'resolve') return resolveConflict(values, date);
  if (command === 'merge') return mergeDriver(values, date);

  if (command === 'show') {
    const profile = readJson(values.profile, 'profile');
    // --stage: a feature that needs no scan gets its A line from what is already known.
    process.stdout.write(`${profileOverview(profile)}${values.stage ? sayLine(knownStageLine(profile)) : ''}`);
    return;
  }
  if (command === 'open') {
    if (!values.files) throw new Error('open needs --files: the files the plan adds or changes, comma-separated');
    const files = values.files.split(',').map((f) => f.trim()).filter(Boolean);
    process.stdout.write(openReport(openHabits(readJson(values.profile, 'profile'), { files, feature: values.feature ?? '', catalog: CATALOG })));
    return;
  }
  if (command === 'render') {
    const profile = readJson(values.profile, 'profile');
    const text = renderConventions(profile);
    if (!values.out) {
      process.stdout.write(text);
      return;
    }
    save(values.out, text);
    const { rules, tentative, avoid } = conventionsCounts(profile);
    const hint = values.hint ? scanHint(profile, { isOpen: learnable(profile, loadStackDeps(profile), CATALOG) }) : null;
    // --stage: after a feature that asked nothing (so `apply` did not run), the D line comes from here.
    process.stdout.write(`Saved ${values.out}: ${rules} rule${rules === 1 ? '' : 's'}, ${tentative} tentative${avoid ? `, ${avoid} to avoid` : ''}.\n${hint ? `${hint}\n` : ''}${values.stage ? sayLine(nothingAskedStageLine(profile)) : ''}`);
    return;
  }

  // A first scan creates the profile, so a missing file is fine there.
  const existing = existsSync(values.profile) ? readJson(values.profile, 'profile') : null;
  if (command === 'apply') {
    if (!values.answers) throw new Error('--answers is required for apply');
    if (!existing) throw new Error(`no profile at ${values.profile}; run merge-scan first`);
    return apply(values, existing, date);
  }
  if (command === 'example') return setExample(values, existing, date);
  if (command === 'claude-md') return claudeMd(values, existing);
  if (command === 'frontier') return printFrontier(values, existing);
  if (command === 'uses') return printUses(values, existing);
  if (command === 'excerpt') return printExcerpts(values, existing);
  if (command !== 'merge-scan' && command !== 'read') throw new Error(`unknown command "${command ?? ''}"\n\n${USAGE}`);
  let next;
  let scan = null;
  if (command === 'read') {
    if (!existing) throw new Error(`no profile at ${values.profile}; run merge-scan first`);
    const read = readHabit(values, existing);
    next = withRule(mergeScan(existing, read, date, { partial: true }), values.habit, read.rule);
  } else {
    if (!values.scan) throw new Error('--scan is required for merge-scan');
    // One scan per package (profile.mjs detect lists them), merged in the order given.
    scan = values.scan.split(',').map((p) => p.trim()).filter(Boolean).map((p) => readJson(p, 'scan'));
    next = scan.reduce((profile, one) => mergeScan(profile, one, date), existing);
    if (scan.length === 1) [scan] = scan;
  }

  const text = `${JSON.stringify(next, null, 2)}\n`;
  if (!values.write) {
    process.stdout.write(text);
    return;
  }
  save(values.profile, text);
  // Working files for the feature in progress stay out of git.
  const ignore = join(dirname(values.profile), '.gitignore');
  if (!existsSync(ignore)) save(ignore, 'tmp/\n');
  process.stdout.write(`Saved ${values.profile}.\n\n${profileOverview(next)}${scan ? sayLine(readStageLine(next, scan)) : ''}`);
}

try {
  main(process.argv.slice(2));
} catch (e) {
  process.stderr.write(`codeprint profile: ${e.message}\n`);
  process.exit(1);
}
