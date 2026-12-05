import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handlerStyle, scanFiles, scanVue } from '../skills/codeprint/scripts/scan-vue.mjs';
import { mergeScan } from '../skills/codeprint/scripts/profile-core.mjs';

const FIXTURE = fileURLToPath(new URL('./fixtures/vue-app', import.meta.url));
const CLI = fileURLToPath(new URL('../skills/codeprint/scripts/scan-vue.mjs', import.meta.url));
const scan = scanVue(FIXTURE);
const habit = (id) => scan.habits.find((h) => h.id === id);

test('reports what it looked at and says plainly that it is a heuristic', () => {
  assert.equal(scan.heuristic, true);
  assert.match(scan.note, /Regex counts, not a parser/);
  assert.deepEqual(scan.files, { scanned: 7, vue: 4, tests: 1, truncated: false });
  assert.equal(scan.stack, 'vue');
  assert.deepEqual(scan.detected, { vue: '^3.4.0', typescript: true, pinia: true, vuex: false, utilityCss: false, autoImports: false, vitest: true });
});

test('counts the habits of the fixture repo', () => {
  const counts = Object.fromEntries(scan.habits.map((h) => [h.id, h.counts]));
  assert.deepEqual(counts, {
    'vue.component-api': { 'script-setup': 3, 'define-component': 0, 'options-api': 1 },
    'vue.script-lang': { ts: 3, js: 1 },
    'vue.props-declaration': { 'type-based': 2, runtime: 1 },
    'vue.emits-declaration': { typed: 1, runtime: 0 },
    'vue.v-model': { 'define-model': 0, 'prop-emit': 0 },
    'vue.object-state': { ref: 1, reactive: 0 },
    'vue.store-style': { setup: 1, options: 0 },
    'vue.state-library': { pinia: 1, vuex: 0 },
    'vue.block-order': { 'script-first': 3, 'template-first': 1 },
    'vue.styling': { scoped: 3, modules: 0, utility: 0, global: 0 },
    'vue.handler-naming': { on: 2, handle: 1, verb: 0 },
    'vue.file-naming': { pascal: 3, kebab: 1 },
    'vue.folder-layout': { 'by-feature': 0, 'by-type': 4 },
    'vue.import-style': { alias: 3, relative: 0 },
    'vue.async-style': { 'async-await': 1, then: 0 },
    'vue.fetch-location': { component: 0, composable: 1, store: 0, service: 0 },
    'vue.vfor-key': { id: 1, index: 0 },
    'vue.test-library': { 'test-utils': 1, 'testing-library': 0 },
    'vue.test-mount': { mount: 1, shallow: 0 },
    'vue.test-naming': { it: 1, test: 0 },
  });
});

test('gives example files for each option, as paths relative to the repo', () => {
  assert.deepEqual(habit('vue.props-declaration').examples, {
    'type-based': ['src/components/UserCard.vue', 'src/components/UserList.vue'],
    runtime: ['src/components/UserBadge.vue'],
  });
  assert.deepEqual(habit('vue.file-naming').examples.kebab, ['src/components/user-avatar.vue']);
});

test('every habit has a plain title and options with a rule to write down', () => {
  for (const h of scan.habits) {
    assert.match(h.id, /^vue\.[a-z-]+$/);
    assert.ok(h.title.length > 5);
    assert.ok(h.options.length >= 2);
    for (const o of h.options) assert.ok(o.id && o.label && o.rule.endsWith('.'), `${h.id}/${o.id}`);
  }
});

test('test files are only read by the test habits', () => {
  // The spec file imports with a relative path and has no handlers: neither may leak into source habits.
  assert.equal(habit('vue.import-style').counts.relative, 0);
  assert.equal(scan.signals.composableFiles, 1);
});

test('skips node_modules and build output, and honours the file cap', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-scan-'));
  cpSync(FIXTURE, dir, { recursive: true });
  for (const skipped of ['node_modules/pkg', 'dist', '.git']) {
    mkdirSync(join(dir, skipped), { recursive: true });
    writeFileSync(join(dir, skipped, 'Leak.vue'), '<script>\nexport default {}\n</script>\n');
  }
  assert.deepEqual(scanVue(dir).files, scan.files);

  const capped = scanVue(dir, { maxFiles: 3 });
  assert.deepEqual([capped.files.scanned, capped.files.truncated], [3, true]);
});

test('a folder with a package of its own (a server in server/) is left to its own scan', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-scan-nested-'));
  cpSync(FIXTURE, dir, { recursive: true });
  mkdirSync(join(dir, 'server/src/routes'), { recursive: true });
  writeFileSync(join(dir, 'server/package.json'), JSON.stringify({ name: 'server', dependencies: { express: '^4.19.0' } }));
  for (const n of [1, 2, 3]) writeFileSync(join(dir, `server/src/routes/r${n}.js`), "export async function get(req, res) { res.json(await fetch('/x')); }\n");
  assert.deepEqual(scanVue(dir).files, scan.files);
});

test('an empty folder scans cleanly', () => {
  const empty = scanVue(mkdtempSync(join(tmpdir(), 'codeprint-empty-')));
  assert.equal(empty.files.scanned, 0);
  assert.ok(empty.habits.every((h) => Object.values(h.counts).every((n) => n === 0)));
});

test('cli: prints JSON, writes --out, and fails clearly on a bad path', () => {
  assert.deepEqual(JSON.parse(execFileSync('node', [CLI, FIXTURE], { encoding: 'utf8' })), JSON.parse(JSON.stringify(scan)));

  const out = join(mkdtempSync(join(tmpdir(), 'codeprint-out-')), 'scan.json');
  execFileSync('node', [CLI, FIXTURE, '--out', out]);
  assert.equal(JSON.parse(readFileSync(out, 'utf8')).files.scanned, 7);

  assert.throws(() => execFileSync('node', [CLI, join(FIXTURE, 'nope')], { stdio: 'pipe' }), /not a directory/);
  assert.throws(() => execFileSync('node', [CLI], { stdio: 'pipe' }), /usage: scan-vue\.mjs <repoDir>/);
});

test('real-project readings: tsconfig aliases, .then() inside await, auto-imported Pinia, calls into an API module', async () => {
  const { scanFiles } = await import('../skills/codeprint/scripts/scan-vue.mjs');
  const counts = (files, stack = {}) => Object.fromEntries(scanFiles(files, stack).habits.map((h) => [h.id, h.counts]));
  const c = counts([
    { path: 'src/components/A.vue', src: "<template><p/></template>\n<script setup lang=\"ts\">\nimport { api } from 'src/services'\nasync function load() {\n  const user = await api.users\n    .getUser(1)\n    .then(res => res.data)\n}\n</script>" },
    { path: 'src/stores/user.ts', src: "export const useUser = defineStore('user', () => {\n  return {}\n})" },
    { path: 'src/pages/x/apis/index.ts', src: "import { request } from '@/http/axios'\nexport function getXApi() {\n  return request({ url: 'x' }).then(r => r.data)\n}" },
  ], { aliases: ['src'], pinia: true, autoImports: true });
  assert.deepEqual(c['vue.import-style'], { alias: 2, relative: 0 });
  assert.deepEqual(c['vue.async-style'], { 'async-await': 1, then: 1 });
  assert.deepEqual(c['vue.state-library'], { pinia: 1, vuex: 0 });
  // The API module only counts when nothing else calls the network.
  assert.deepEqual(c['vue.fetch-location'], { component: 1, composable: 0, store: 0, service: 0 });
  // A GraphQL client imported from its own module: store actions that call it fetch (skywalking-booster-ui).
  const g = counts([
    { path: 'src/store/modules/alarm.ts', src: "import { defineStore } from 'pinia'\nimport graphql from '@/graphql'\nexport const alarmStore = defineStore({ id: 'alarm', actions: { async getAlarms(params) {\n  const res = await graphql.query('queryAlarms').params(params)\n  return res\n} } })" },
    { path: 'src/utils/format.ts', src: "import { graphqlLabel } from '@/constants'\nexport const f = (x) => graphqlLabel(x)" },
  ], { aliases: ['@'], pinia: true });
  assert.deepEqual(g['vue.fetch-location'], { component: 0, composable: 0, store: 1, service: 0 });
});

test('a capped scan reads an even spread of the tree, not the first files in alphabetical order', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-cap-'));
  writeFileSync(join(dir, 'package.json'), '{}');
  for (const folder of ['a', 'm', 'z']) {
    mkdirSync(join(dir, folder));
    for (let i = 0; i < 10; i += 1) writeFileSync(join(dir, folder, `f${i}.ts`), 'export const x = 1\n');
  }
  const scan = scanVue(dir, { maxFiles: 6 });
  assert.deepEqual([scan.files.scanned, scan.files.truncated, scan.files.sampledFrom], [6, true, 30]);
});

test('components inside a page folder count as by feature; shared component folders do not count', () => {
  const dir = mkdtempSync(join(tmpdir(), 'codeprint-layout-'));
  const sfc = '<script setup lang="ts">\n</script>\n<template><div /></template>\n';
  const files = [
    'src/pages/login/components/Owl.vue',
    'src/pages/dashboard/components/Chart.vue',
    'src/pages/dashboard/components/Card.vue',
    'src/common/components/Notify.vue',
    'src/layouts/components/Sidebar.vue',
  ];
  for (const f of files) {
    mkdirSync(join(dir, f, '..'), { recursive: true });
    writeFileSync(join(dir, f), sfc);
  }
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ dependencies: { vue: '^3.4.0' } }));
  const habit = scanVue(dir).habits.find((h) => h.id === 'vue.folder-layout');
  assert.deepEqual(habit.counts, { 'by-feature': 3, 'by-type': 0 });
});

test('handlers with neither prefix count as plain verbs, so a few handleX files do not make a rule', () => {
  const component = (script, template) => `<template>\n${template}\n</template>\n<script setup lang="ts">\n${script}\n</script>\n`;
  const files = [
    { path: 'src/views/A.vue', src: component('function handleSave() {}', '  <button @click="handleSave">Save</button>') },
    { path: 'src/views/B.vue', src: component('function changeLayer(v: string) {}\nconst setDates = () => {};', '  <Picker @change="changeLayer($event)" @pick="setDates" />') },
    { path: 'src/views/C.vue', src: component('function toggle() {}', '  <button v-on:click.stop="toggle">x</button>') },
    { path: 'src/views/D.vue', src: component('function changeTab() {}', '  <Tabs @select="changeTab" />') },
    // Bound to emit or to something the script does not declare: not this component's handler.
    { path: 'src/views/E.vue', src: component('const emit = defineEmits(["x"]);\nconst { save } = useThing();', '  <button @click="emit(\'x\')" @dblclick="save">x</button>') },
  ];
  const { habits } = scanFiles(files, {});
  const naming = habits.find((h) => h.id === 'vue.handler-naming');
  assert.deepEqual(naming.counts, { on: 0, handle: 1, verb: 3 });
  assert.deepEqual(naming.examples.verb, ['src/views/B.vue', 'src/views/C.vue', 'src/views/D.vue']);
  assert.equal(naming.options.find((o) => o.id === 'verb').label, 'Plain verb names');
  assert.equal(handlerStyle('onSelect'), 'on');
  assert.equal(handlerStyle('handleSelect'), 'handle');
  assert.equal(handlerStyle('online'), 'verb', 'a word starting with "on" is not the prefix');
  // Before 0.5.2 only the prefixes were counted, and this repo read as "handleX, 1 of 1 files".
  const profile = mergeScan(null, { stack: 'vue', habits }, '2026-12-04');
  const h = profile.habits.find((x) => x.id === 'vue.handler-naming');
  assert.equal(h.status, 'split');
  assert.equal(h.choice, 'verb');
});

test('a component that emits update:x counts as prop + emit for v-model; a parent listening to it does not', () => {
  const files = [
    { path: 'src/Pagination.vue', src: '<template><el-pagination v-model:current-page="page" /></template>\n<script setup lang="ts">\nconst emits = defineEmits<{ (e: "update:currentPage", page: number): void }>();\n</script>\n' },
    { path: 'src/Box.vue', src: '<script setup>\nconst emit = defineEmits(["update:modelValue"]);\n</script>\n<template><input /></template>\n' },
    { path: 'src/Parent.vue', src: '<template><Pagination @update:currentPage="go" /></template>\n<script setup>\nfunction go() {}\n</script>\n' },
  ];
  const vModel = scanFiles(files, {}).habits.find((h) => h.id === 'vue.v-model');
  assert.deepEqual(vModel.counts, { 'define-model': 0, 'prop-emit': 2 });
  assert.deepEqual(vModel.examples['prop-emit'], ['src/Pagination.vue', 'src/Box.vue']);
});
