#!/usr/bin/env node
// Command line for the style profile. The logic lives in profile-core.mjs.
//
//   profile.mjs merge-scan --profile <file> --scan <file> [--write]
//   profile.mjs apply      --profile <file> --answers <file> [--edits <file>] [--feature <name>] [--write]
//   profile.mjs render     --profile <file> [--out <file>]
//
// Without --write / --out the result goes to stdout and no file is touched.
//
// `apply` turns the answers into a short list of edits, each citing the answer
// that caused it, and applies only those. With --write it saves the profile,
// saves the edit list next to it as changes/<date>-<feature>.json, and prints
// a plain "What I learned this time" block. Pass --edits to apply a list you
// adjusted by hand; it is checked the same way (cited, current, under the cap).

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { applyEdits, editCap, learnedLines, mergeScan, planEdits, renderConventions } from './profile-core.mjs';

const USAGE = `Usage:
  profile.mjs merge-scan --profile <file> --scan <file> [--write]
  profile.mjs apply      --profile <file> --answers <file> [--edits <file>] [--feature <name>] [--write]
  profile.mjs render     --profile <file> [--out <file>]`;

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

/** Apply answers as cited edits; print or save the result. */
function apply(values, existing, date) {
  const result = readJson(values.answers, 'answers');
  const feature = values.feature ?? result.feature ?? null;
  const edits = values.edits ? readJson(values.edits, 'edits') : planEdits(existing, result);
  if (!Array.isArray(edits)) throw new Error('--edits must be a JSON array of edits');
  const profile = applyEdits(existing, edits, result, { date, feature });
  const learned = learnedLines(edits, profile);
  const changes = { date, feature, cap: editCap(result), edits, learned };

  if (!values.write) {
    process.stdout.write(`${JSON.stringify({ changes, profile }, null, 2)}\n`);
    return;
  }
  save(values.profile, `${JSON.stringify(profile, null, 2)}\n`);
  const path = changesPath(values.profile, date, feature);
  save(path, `${JSON.stringify(changes, null, 2)}\n`);
  const lines = learned.length ? learned.map((l) => `- ${l}`) : ['- Nothing new: the answers matched what was already known.'];
  process.stdout.write(`What I learned this time\n${lines.join('\n')}\n\n${edits.length} edit(s) saved to ${path}\n`);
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
      out: { type: 'string' },
      write: { type: 'boolean', default: false },
    },
  });
  const command = positionals[0];
  if (!values.profile) throw new Error(`--profile is required\n\n${USAGE}`);
  const date = values.date ?? new Date().toISOString().slice(0, 10);

  if (command === 'render') {
    const text = renderConventions(readJson(values.profile, 'profile'));
    if (values.out) save(values.out, text);
    else process.stdout.write(text);
    return;
  }

  // A first scan creates the profile, so a missing file is fine there.
  const existing = existsSync(values.profile) ? readJson(values.profile, 'profile') : null;
  if (command === 'apply') {
    if (!values.answers) throw new Error('--answers is required for apply');
    if (!existing) throw new Error(`no profile at ${values.profile}; run merge-scan first`);
    return apply(values, existing, date);
  }
  if (command !== 'merge-scan') throw new Error(`unknown command "${command ?? ''}"\n\n${USAGE}`);
  if (!values.scan) throw new Error('--scan is required for merge-scan');
  const next = mergeScan(existing, readJson(values.scan, 'scan'), date);

  const text = `${JSON.stringify(next, null, 2)}\n`;
  if (values.write) save(values.profile, text);
  else process.stdout.write(text);
}

try {
  main(process.argv.slice(2));
} catch (e) {
  process.stderr.write(`codeprint profile: ${e.message}\n`);
  process.exit(1);
}
