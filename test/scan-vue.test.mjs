import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanVue } from '../skills/codeprint/scripts/scan-vue.mjs';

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
    'vue.handler-naming': { on: 2, handle: 1 },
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
