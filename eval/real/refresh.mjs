#!/usr/bin/env node
// Refresh the stored scan of one real project.
//
//   node eval/real/refresh.mjs <slug> <clone dir>
//
// eval/real/<slug>/scan.json is the stack's scanner output (scan-vue or scan-node):
// counts per option and a few example paths. The stack comes from the habit ids in
// expected.json; a monorepo package is scanned in repo.json's `path`. `npm run eval`
// grades that stored scan against the hand-written expected.json, so after changing
// a scanner, refresh every project of that stack (see eval/README.md for how to
// clone them) and look at what moved.

import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanVue } from '../../skills/codeprint/scripts/scan-vue.mjs';
import { scanNode } from '../../skills/codeprint/scripts/scan-node.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const [slug, clone] = process.argv.slice(2);
if (!slug || !clone) {
  process.stderr.write('usage: node eval/real/refresh.mjs <slug> <clone dir>\n');
  process.exit(1);
}
const repo = JSON.parse(readFileSync(join(HERE, slug, 'repo.json'), 'utf8'));
const expected = JSON.parse(readFileSync(join(HERE, slug, 'expected.json'), 'utf8'));
const stack = Object.keys(expected.habits)[0]?.split('.')[0] ?? 'vue';
const sha = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: resolve(clone), encoding: 'utf8' }).stdout.trim();
if (sha !== repo.commit) {
  process.stderr.write(`${clone} is at ${sha || 'no commit'}; repo.json pins ${repo.commit}. Run: git -C ${clone} fetch --depth 1 origin ${repo.commit} && git -C ${clone} checkout ${repo.commit}\n`);
  process.exit(1);
}
const dir = resolve(clone, repo.path ?? '.');
// The clone lives outside this repo: keep its local path out of the stored scan.
const scan = stack === 'node'
  ? { ...scanNode(dir), root: repo.path ?? '.', commit: repo.commit }
  : { ...scanVue(dir), commit: repo.commit };
writeFileSync(join(HERE, slug, 'scan.json'), `${JSON.stringify(scan, null, 2)}\n`);
process.stdout.write(`eval/real/${slug}/scan.json (${stack}): ${scan.files.scanned} files at ${repo.commit.slice(0, 7)}\n`);
