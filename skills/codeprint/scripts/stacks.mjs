// The stacks codeprint knows, in one place: which scanner reads a package, its
// catalog, its dependency map and its tables for `open`, and which stack each
// package of a repo is. Habit ids carry their stack ("vue.", "node."), so every
// lookup by id goes through one table that holds both stacks; only four things
// need a real choice of stack: which scanner runs, which kinds of file a path
// has, which dependency map applies, and the noun in the A line.
//
// This module reads files (through the scanners), so the pure modules (touches,
// learn, profile-core, batch) never import it.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as vueScanner from './scan-vue.mjs';
import * as nodeScanner from './scan-node.mjs';
import { ANCHORS as ALL_ANCHORS } from './learn.mjs';
import { STACK_TOUCHES, stackOfFile, stackOfHabit, stacksOf } from './touches.mjs';

export { stackOfFile, stackOfHabit, stacksOf };

// Where to look when no file shows a habit yet: files of the kind it would appear in (`profile.mjs excerpt`).
const VUE_SOURCE_HABITS = new Set(['vue.composable-extraction', 'vue.composable-state', 'vue.store-style', 'vue.state-library', 'vue.object-state', 'vue.async-style', 'vue.fetch-location', 'vue.loading-state', 'vue.error-reporting', 'vue.derived-state', 'vue.early-return', 'vue.comments', 'vue.auto-imports', 'vue.import-style']);

export const STACKS = {
  vue: {
    id: 'vue',
    name: 'Vue 3',
    scanner: 'scan-vue.mjs',
    scanFile: 'scan.json',
    scan: (root, opts) => vueScanner.scanVue(root, opts),
    scanFiles: vueScanner.scanFiles,
    readStack: vueScanner.readStack,
    CATALOG: vueScanner.CATALOG,
    READ_HABITS: vueScanner.READ_HABITS,
    depsFile: new URL('../stacks/vue-deps.json', import.meta.url),
    touches: STACK_TOUCHES.vue,
    ANCHORS: Object.fromEntries(Object.entries(ALL_ANCHORS).filter(([id]) => id.startsWith('vue.'))),
    fallbackHabits: (id) => (id.startsWith('vue.test-') ? ['vue.test-naming'] : VUE_SOURCE_HABITS.has(id) ? ['vue.fetch-location', 'vue.async-style', 'vue.import-style'] : ['vue.component-api']),
    unit: { key: 'vue', word: 'component' },
  },
  node: {
    id: 'node',
    name: 'Node.js',
    scanner: 'scan-node.mjs',
    scanFile: 'scan-node.json',
    scan: (root, opts) => nodeScanner.scanNode(root, opts),
    scanFiles: nodeScanner.scanFiles,
    readStack: nodeScanner.readStack,
    CATALOG: nodeScanner.CATALOG,
    READ_HABITS: nodeScanner.READ_HABITS,
    depsFile: new URL('../stacks/node-deps.json', import.meta.url),
    touches: STACK_TOUCHES.node,
    ANCHORS: nodeScanner.ANCHORS,
    fallbackHabits: (id) => (/^node\.test-/.test(id) ? ['node.test-runner', 'node.test-doubles'] : ['node.data-access', 'node.error-handling', 'node.module-system']),
    unit: { key: 'handlers', word: 'route file', omitWhenZero: true },
  },
};

/** Every habit of every stack, by id. */
export const CATALOG = Object.assign({}, ...Object.values(STACKS).map((s) => s.CATALOG));
/** The habits Claude reads rather than the scanner counts, every stack. */
export const READ_IDS = new Set(Object.values(STACKS).flatMap((s) => s.READ_HABITS.map((h) => h.id)));
export const WEIGHT = Object.assign({}, ...Object.values(STACKS).map((s) => s.touches.WEIGHT));
export const ANCHORS = Object.assign({}, ...Object.values(STACKS).map((s) => s.ANCHORS));

/** The registry entry for a habit's stack (Vue for an id with no known stack). */
export const stackFor = (id) => STACKS[stackOfHabit(id)] ?? STACKS.vue;

// --- which stack each package of a repo is -------------------------------------------------

const FRONT_END = ['next', 'nuxt', 'react', 'svelte', '@angular/core'];
const SERVER = ['express', 'fastify', 'koa', '@hapi/hapi', 'hono', 'restify', 'polka'];
// Where a repo keeps a front end or a server of its own, beside the root package.
const PACKAGE_DIRS = ['client', 'web', 'frontend', 'server', 'api', 'backend'];

function readPackage(dir) {
  try {
    return JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  } catch {
    return null;
  }
}

/**
 * What one package.json is: 'vue' (Vue 3), 'node' (a server or a tool), 'unsupported'
 * (NestJS), 'other' (another front end, Vue 2) or null (nothing to go on).
 * @returns {{ stack: string, why: string } | null}
 */
export function classifyPackage(pkg, { frameworksOnly = false } = {}) {
  if (!pkg) return null;
  const deps = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies };
  const has = (name) => name in deps;
  if (has('vue')) {
    const major = String(deps.vue).match(/\d+/)?.[0];
    if (major === undefined || Number(major) >= 3) return { stack: 'vue', why: `vue ${deps.vue}` };
    return { stack: 'other', why: `Vue ${major}` };
  }
  if (has('@nestjs/core')) return { stack: 'unsupported', why: 'NestJS' };
  const front = FRONT_END.find(has);
  if (front) return { stack: 'other', why: front };
  const server = SERVER.find(has);
  if (server) return { stack: 'node', why: server };
  // A root that only holds workspaces often has engines.node for its tooling: that is no server.
  if (frameworksOnly) return null;
  if (pkg.bin) return { stack: 'node', why: 'a bin field' };
  if (pkg.engines?.node) return { stack: 'node', why: 'engines.node' };
  return null;
}

/**
 * The `packages:` list of pnpm-workspace.yaml, read line by line (no YAML parser): the
 * block form (`- 'packages/*'`) and the flow form (`packages: [apps/*, tools/cli]`).
 * Exclusions (`!**\/test/**`) are left out. null when there is no such file.
 */
export function pnpmWorkspaces(root) {
  let text;
  try {
    text = readFileSync(join(root, 'pnpm-workspace.yaml'), 'utf8');
  } catch {
    return null;
  }
  const unquote = (v) => v.trim().replace(/\s+#.*$/, '').replace(/^['"]|['"]$/g, '');
  const patterns = [];
  let inList = false;
  for (const line of text.split(/\r?\n/)) {
    const flow = line.match(/^packages\s*:\s*\[(.*)\]/);
    if (flow) {
      patterns.push(...flow[1].split(',').map(unquote).filter(Boolean));
      continue;
    }
    if (/^packages\s*:\s*(?:#.*)?$/.test(line)) {
      inList = true;
      continue;
    }
    if (!inList || /^\s*(?:#.*)?$/.test(line)) continue;
    const item = line.match(/^\s+-\s*(.+)$/);
    if (item) patterns.push(unquote(item[1]));
    else if (/^\S/.test(line)) inList = false;
  }
  return patterns.filter((p) => p && !p.startsWith('!'));
}

/** The workspace folders package.json or pnpm-workspace.yaml names, one level deep (`packages/*`, `apps/api`). */
function workspaceDirs(root, pkg) {
  const patterns = [...(Array.isArray(pkg?.workspaces) ? pkg.workspaces : pkg?.workspaces?.packages ?? []), ...(pnpmWorkspaces(root) ?? [])];
  const dirs = [];
  for (const pattern of patterns) {
    const clean = String(pattern).replace(/\/+$/, '');
    if (clean.endsWith('/*') && !clean.slice(0, -2).includes('*')) {
      const parent = clean.slice(0, -2);
      let entries = [];
      try {
        entries = readdirSync(join(root, parent), { withFileTypes: true });
      } catch {
        continue;
      }
      for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) if (e.isDirectory()) dirs.push(`${parent}/${e.name}`);
    } else if (!clean.includes('*')) dirs.push(clean);
  }
  return dirs;
}

/**
 * Every package of the repo at `root` and what it is: the root package.json, the
 * folders its `workspaces` (or pnpm-workspace.yaml) name, and client/, web/, frontend/, server/, api/ or
 * backend/ when they have a package.json of their own. Vue sorts first, so a repo
 * that was a Vue repo keeps Vue as its profile's stack.
 * @returns {{ stack: string, dir: string, why: string }[]}  dir is '.' or a folder relative to root
 */
export function detectStacks(root = '.') {
  const rootPkg = readPackage(root);
  const workspaces = workspaceDirs(root, rootPkg);
  const isWorkspaceRoot = Boolean(rootPkg?.workspaces) || pnpmWorkspaces(root) !== null;
  const dirs = ['.', ...workspaces, ...PACKAGE_DIRS];
  const found = [];
  for (const dir of [...new Set(dirs)]) {
    if (dir !== '.' && !existsSync(join(root, dir, 'package.json'))) continue;
    const kind = classifyPackage(dir === '.' ? rootPkg : readPackage(join(root, dir)), { frameworksOnly: dir === '.' && isWorkspaceRoot });
    if (kind) found.push({ stack: kind.stack, dir, why: kind.why });
  }
  const rank = { vue: 0, node: 1, unsupported: 2, other: 3 };
  return found.sort((a, b) => rank[a.stack] - rank[b.stack] || (a.dir === '.' ? -1 : b.dir === '.' ? 1 : a.dir.localeCompare(b.dir)));
}

/** The supported packages only: what gets scanned. */
export const supportedStacks = (root = '.') => detectStacks(root).filter((p) => STACKS[p.stack]);
