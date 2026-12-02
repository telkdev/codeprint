#!/usr/bin/env node
// Re-scans a real project and stores the result for the graders.
//
//   node eval/real/refresh.mjs <slug> <clean clone at the commit in repo.json>
//
// The project's source never enters this repo. What is stored in
// eval/real/<slug>/scan.json is scan-vue's output: counts per option and a few
// example paths. `npm run eval` grades that stored scan against the hand-written
// expected.json, so after changing the scanner, refresh every project (see
// eval/README.md for how to clone them) and look at what moved.

import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanVue } from '../../skills/codeprint/scripts/scan-vue.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const [slug, clone] = process.argv.slice(2);
if (!slug || !clone) {
  process.stderr.write('usage: node eval/real/refresh.mjs <slug> <clone dir>\n');
  process.exit(1);
}
const repo = JSON.parse(readFileSync(join(HERE, slug, 'repo.json'), 'utf8'));
const sha = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: resolve(clone), encoding: 'utf8' }).stdout.trim();
if (sha !== repo.commit) {
  process.stderr.write(`${clone} is at ${sha || 'no commit'}; repo.json pins ${repo.commit}. Run: git -C ${clone} fetch --depth 1 origin ${repo.commit} && git -C ${clone} checkout ${repo.commit}\n`);
  process.exit(1);
}
const scan = { ...scanVue(resolve(clone)), commit: repo.commit };
writeFileSync(join(HERE, slug, 'scan.json'), `${JSON.stringify(scan, null, 2)}\n`);
process.stdout.write(`eval/real/${slug}/scan.json: ${scan.files.scanned} files at ${repo.commit.slice(0, 7)}\n`);
