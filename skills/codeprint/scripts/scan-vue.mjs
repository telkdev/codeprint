#!/usr/bin/env node
// Counts the Vue habits that can be counted mechanically.
//
//   scan-vue.mjs <repoDir> [--max-files 600] [--out scan.json]
//
// This is regex over source text, not a parser. It is good at "how many files
// do X" and bad at intent: it can be fooled by comments, strings and unusual
// formatting. Treat the counts as evidence to check against a few real files,
// not as facts. Habits that need judgment (see stacks/vue.md) are not here.

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';

const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', 'coverage', 'public', '.git', '.nuxt', '.output', '.codeprint', '.vite']);
const EXTENSIONS = new Set(['.vue', '.ts', '.tsx', '.js', '.jsx', '.mjs']);
const MAX_FILE_BYTES = 200_000;
const DEFAULT_MAX_FILES = 600;
const EXAMPLES_PER_OPTION = 3;

const TEST_FILE = /\.(spec|test)\.[jt]sx?$/;
// axios.create() configures a client; it does not fetch anything.
const FETCH_CALL = /(?:\bfetch|\$fetch|\buseFetch|\baxios(?:\.(?!create\b)\w+)?|\bapi\.\w+)\s*\(/;
// A handler is a function, a const, or (in the Options API) a method: `handleSave() {`.
const handlerNamed = (prefix) => new RegExp(`(?:function\\s+|const\\s+)${prefix}[A-Z]\\w*|^\\s*(?:async\\s+)?${prefix}[A-Z]\\w*\\s*\\([^)]*\\)\\s*\\{`, 'm');
const KEY_ATTR = /(?::|v-bind:)key="([^"]*)"/g;

// Each detector looks at one file and returns the option ids it shows.
// `on` picks the files: 'vue' (components), 'source' (non-test code), 'test'.
const DETECTORS = [
  {
    id: 'vue.component-api',
    title: 'How components are written',
    on: 'vue',
    options: [
      { id: 'script-setup', label: '<script setup>', rule: 'Write components with <script setup>.' },
      { id: 'define-component', label: 'defineComponent()', rule: 'Write components with defineComponent() and a setup() function.' },
      { id: 'options-api', label: 'Options API', rule: 'Write components with the Options API.' },
    ],
    detect: ({ scripts }) => {
      if (scripts.length === 0) return [];
      if (scripts.some((s) => /\bsetup\b/.test(s.attrs))) return ['script-setup'];
      if (scripts.some((s) => /\bdefineComponent\s*\(/.test(s.body))) return ['define-component'];
      return scripts.some((s) => /export\s+default\s*\{/.test(s.body)) ? ['options-api'] : [];
    },
  },
  {
    id: 'vue.script-lang',
    title: 'TypeScript or JavaScript in components',
    on: 'vue',
    options: [
      { id: 'ts', label: 'TypeScript', rule: 'Use TypeScript in components (lang="ts").' },
      { id: 'js', label: 'JavaScript', rule: 'Use plain JavaScript in components.' },
    ],
    detect: ({ scripts }) => {
      if (scripts.length === 0) return [];
      return scripts.some((s) => /lang=["']tsx?["']/.test(s.attrs)) ? ['ts'] : ['js'];
    },
  },
  {
    id: 'vue.props-declaration',
    title: 'How props are declared',
    on: 'vue',
    options: [
      { id: 'type-based', label: 'Props typed with a TypeScript type', rule: 'Declare props with a TypeScript type: defineProps<Props>().' },
      { id: 'runtime', label: 'Props as a runtime object', rule: 'Declare props with a runtime object: defineProps({ ... }).' },
    ],
    detect: ({ src }) => flags(src, { 'type-based': /\bdefineProps\s*</, runtime: /\bdefineProps\s*\(\s*[{[]/ }),
  },
  {
    id: 'vue.emits-declaration',
    title: 'How emitted events are declared',
    on: 'vue',
    options: [
      { id: 'typed', label: 'Emits typed with a TypeScript type', rule: 'Declare emits with a TypeScript type: defineEmits<{ ... }>().' },
      { id: 'runtime', label: 'Emits as a list of names', rule: 'Declare emits as a list of event names: defineEmits([...]).' },
    ],
    detect: ({ src }) => flags(src, { typed: /\bdefineEmits\s*</, runtime: /\bdefineEmits\s*\(\s*[{[]/ }),
  },
  {
    id: 'vue.v-model',
    title: 'How a component supports v-model',
    on: 'vue',
    options: [
      { id: 'define-model', label: 'defineModel()', rule: 'Support v-model with defineModel().' },
      { id: 'prop-emit', label: 'modelValue prop + update event', rule: 'Support v-model with a modelValue prop and an update:modelValue emit.' },
    ],
    detect: ({ src }) => flags(src, { 'define-model': /\bdefineModel\s*[<(]/, 'prop-emit': /update:modelValue/ }),
  },
  {
    id: 'vue.object-state',
    title: 'How object state is held',
    on: 'source',
    options: [
      { id: 'ref', label: 'ref() for objects too', rule: 'Hold object state in ref(), not reactive().' },
      { id: 'reactive', label: 'reactive() for objects', rule: 'Hold object state in reactive().' },
    ],
    detect: ({ src }) => flags(src, { ref: /\bref\s*(?:<[^>()]*>)?\(\s*\{/, reactive: /\breactive\s*(?:<[^>()]*>)?\(\s*\{/ }),
  },
  {
    id: 'vue.store-style',
    title: 'How Pinia stores are written',
    on: 'source',
    options: [
      { id: 'setup', label: 'Setup stores (a function)', rule: 'Write Pinia stores as setup stores: defineStore(id, () => { ... }).' },
      { id: 'options', label: 'Option stores (state/getters/actions)', rule: 'Write Pinia stores as option stores with state, getters and actions.' },
    ],
    detect: ({ src }) =>
      flags(src, {
        setup: /\bdefineStore\(\s*['"`][^'"`]+['"`]\s*,\s*(?:async\s*)?(?:\(\s*\)\s*=>|function\b)/,
        options: /\bdefineStore\(\s*(?:['"`][^'"`]+['"`]\s*,\s*)?\{/,
      }),
  },
  {
    id: 'vue.state-library',
    title: 'Which library holds shared state',
    on: 'source',
    options: [
      { id: 'pinia', label: 'Pinia', rule: 'Keep shared state in Pinia stores.' },
      { id: 'vuex', label: 'Vuex', rule: 'Keep shared state in the Vuex store.' },
    ],
    detect: ({ src }) => flags(src, { pinia: /from\s+['"]pinia['"]/, vuex: /from\s+['"]vuex['"]/ }),
  },
  {
    id: 'vue.block-order',
    title: 'Order of blocks in a component file',
    on: 'vue',
    options: [
      { id: 'script-first', label: 'Script, then template', rule: 'Order component blocks: <script>, <template>, <style>.' },
      { id: 'template-first', label: 'Template, then script', rule: 'Order component blocks: <template>, <script>, <style>.' },
    ],
    detect: ({ src }) => {
      const script = src.search(/<script\b/);
      const template = src.search(/<template\b/);
      if (script < 0 || template < 0) return [];
      return [script < template ? 'script-first' : 'template-first'];
    },
  },
  {
    id: 'vue.styling',
    title: 'How components are styled',
    on: 'vue',
    options: [
      { id: 'scoped', label: 'Scoped CSS', rule: 'Style components with <style scoped>.' },
      { id: 'modules', label: 'CSS modules', rule: 'Style components with CSS modules (<style module>).' },
      { id: 'utility', label: 'Utility classes', rule: 'Style components with utility classes in the template, not <style> blocks.' },
      { id: 'global', label: 'Plain, unscoped style blocks', rule: 'Style components with a plain <style> block, not scoped and not a CSS module.' },
    ],
    detect: ({ src, stack }) => {
      const styles = [...src.matchAll(/<style\b([^>]*)>/g)].map((m) => m[1]);
      if (styles.some((a) => /\bscoped\b/.test(a))) return ['scoped'];
      if (styles.some((a) => /\bmodule\b/.test(a))) return ['modules'];
      if (styles.length > 0) return ['global'];
      return stack.utilityCss && /\bclass="/.test(src) ? ['utility'] : [];
    },
  },
  {
    id: 'vue.handler-naming',
    title: 'How event handlers are named',
    on: 'vue',
    options: [
      { id: 'on', label: 'onSomething', rule: 'Name event handlers onX (onSubmit, onSelect).' },
      { id: 'handle', label: 'handleSomething', rule: 'Name event handlers handleX (handleSubmit, handleSelect).' },
    ],
    detect: ({ src }) => flags(src, { on: handlerNamed('on'), handle: handlerNamed('handle') }),
  },
  {
    id: 'vue.file-naming',
    title: 'How component files are named',
    on: 'vue',
    options: [
      { id: 'pascal', label: 'PascalCase.vue', rule: 'Name component files in PascalCase (OrderRow.vue).' },
      { id: 'kebab', label: 'kebab-case.vue', rule: 'Name component files in kebab-case (order-row.vue).' },
    ],
    // File-based routing dictates names under pages/, so those say nothing about habit.
    detect: ({ path, name }) => {
      if (/(^|\/)pages\//.test(path)) return [];
      if (/^[A-Z][A-Za-z0-9]*$/.test(name)) return ['pascal'];
      return /^[a-z0-9]+(-[a-z0-9]+)+$/.test(name) ? ['kebab'] : [];
    },
  },
  {
    id: 'vue.folder-layout',
    title: 'Where components live',
    on: 'vue',
    options: [
      { id: 'by-feature', label: 'Grouped by feature', rule: 'Put a component in its feature folder, next to the code it belongs with.' },
      { id: 'by-type', label: 'Grouped by type', rule: 'Put components under components/, composables under composables/, stores under stores/.' },
    ],
    detect: ({ path }) => {
      if (/(^|\/)(features|modules|domains)\//.test(path)) return ['by-feature'];
      return /(^|\/)components\//.test(path) ? ['by-type'] : [];
    },
  },
  {
    id: 'vue.import-style',
    title: 'How files import from other folders',
    on: 'source',
    options: [
      { id: 'alias', label: 'Alias imports (@/...)', rule: 'Import across folders with the @/ alias, not ../ paths.' },
      { id: 'relative', label: 'Relative imports (../...)', rule: 'Import across folders with relative ../ paths.' },
    ],
    detect: ({ src }) => flags(src, { alias: /from\s+['"][@~]\//, relative: /from\s+['"]\.\.\// }),
  },
  {
    id: 'vue.async-style',
    title: 'How async code is written',
    on: 'source',
    options: [
      { id: 'async-await', label: 'async / await', rule: 'Write async code with async/await.' },
      { id: 'then', label: '.then() chains', rule: 'Write async code with .then() chains.' },
    ],
    detect: ({ src }) => flags(src, { 'async-await': /\bawait\s/, then: /\.then\s*\(/ }),
  },
  {
    id: 'vue.fetch-location',
    title: 'Where data is fetched',
    on: 'source',
    options: [
      { id: 'component', label: 'In the component', rule: 'Fetch data in the component that shows it.' },
      { id: 'composable', label: 'In a composable', rule: 'Fetch data in a composable; components call the composable.' },
      { id: 'store', label: 'In a store', rule: 'Fetch data in a store action; components read the store.' },
      { id: 'service', label: 'In an API module', rule: 'Fetch data through a plain API module; components and stores call it.' },
    ],
    detect: ({ src, path, name, ext }) => {
      if (!FETCH_CALL.test(src)) return [];
      if (ext === '.vue') return ['component'];
      if (/\bdefineStore\s*\(/.test(src) || /(^|\/)stores?\//.test(path)) return ['store'];
      if (/^use[A-Z]/.test(name) || /(^|\/)composables\//.test(path)) return ['composable'];
      return ['service'];
    },
  },
  {
    id: 'vue.vfor-key',
    title: 'What v-for uses as a key',
    on: 'vue',
    options: [
      { id: 'id', label: "The item's own id", rule: 'Key v-for lists by a stable id from the item, never the index.' },
      { id: 'index', label: 'The loop index', rule: 'Key v-for lists by index.' },
    ],
    detect: ({ src }) => {
      if (!/\bv-for=/.test(src)) return [];
      const keys = [...src.matchAll(KEY_ATTR)].map((m) => m[1].trim());
      const found = new Set(keys.map((k) => (/^(index|idx|i)$/.test(k) ? 'index' : 'id')));
      return [...found];
    },
  },
  {
    id: 'vue.test-library',
    title: 'Which library component tests use',
    on: 'test',
    options: [
      { id: 'test-utils', label: 'Vue Test Utils', rule: 'Test components with Vitest and Vue Test Utils.' },
      { id: 'testing-library', label: 'Testing Library', rule: 'Test components with Vitest and Testing Library.' },
    ],
    detect: ({ src }) => flags(src, { 'test-utils': /['"]@vue\/test-utils['"]/, 'testing-library': /['"]@testing-library\/vue['"]/ }),
  },
  {
    id: 'vue.test-mount',
    title: 'How tests mount a component',
    on: 'test',
    options: [
      { id: 'mount', label: 'mount()', rule: 'Mount components fully in tests with mount().' },
      { id: 'shallow', label: 'shallowMount()', rule: 'Mount components with shallowMount() and stub children.' },
    ],
    detect: ({ src }) => flags(src, { mount: /(?<![A-Za-z])mount\s*\(/, shallow: /\bshallowMount\s*\(/ }),
  },
  {
    id: 'vue.test-naming',
    title: 'How test cases are declared',
    on: 'test',
    options: [
      { id: 'it', label: "it('does something')", rule: "Declare test cases with it('...')." },
      { id: 'test', label: "test('does something')", rule: "Declare test cases with test('...')." },
    ],
    detect: ({ src }) => flags(src, { it: /(?<![.\w])it\s*\(\s*['"`]/, test: /(?<![.\w])test\s*\(\s*['"`]/ }),
  },
];

/** Option ids whose pattern appears in the text. */
// Habits no regex can count: Claude reads code for them (stacks/vue.md says how).
// Listed here so that when one is asked about, the profile gets its proper
// title, option labels and rules instead of whatever the question said.
const pair = (a, b) => [a, b].map(([id, label, rule]) => ({ id, label, rule }));
export const READ_HABITS = [
  { id: 'vue.composable-extraction', title: 'When logic moves into a composable', options: pair(
    ['inline', 'Inline until a second component needs it', 'Keep logic in the component until a second component needs it; then move it to a composable.'],
    ['extract', 'Extract into a composable early', 'Move anything beyond wiring (fetching, derived state, handlers) into a useX composable straight away.']) },
  { id: 'vue.composable-state', title: 'How a composable holds and returns its state', options: pair(
    ['refs', 'Separate refs, returned as an object', 'In composables, keep state in separate refs and return them as a plain object.'],
    ['reactive', 'One reactive object', 'In composables, keep state in one reactive() object and return it.']) },
  { id: 'vue.loading-state', title: 'How loading and failure are tracked', options: pair(
    ['flags', 'An isLoading flag and an error ref', 'Track requests with an isLoading ref and an error ref.'],
    ['status', "One status ref ('idle' | 'loading' | ...)", "Track requests with a single status ref ('idle' | 'loading' | 'ready' | 'failed')."]) },
  { id: 'vue.error-reporting', title: 'What the user sees when an action fails', options: pair(
    ['toast', 'Catch it and show a toast', 'When a user action fails, catch the error, show a toast, and report it.'],
    ['error-state', 'Keep it in state and show it inline', 'When a user action fails, keep the error in state and show it next to the control.']) },
  { id: 'vue.template-conditions', title: 'Where template conditions live', options: pair(
    ['inline', 'Inline expressions in the template', 'Write template conditions inline in the template.'],
    ['computed', 'A named computed flag', 'Give template conditions a name with a computed (v-if="canEdit").']) },
  { id: 'vue.derived-state', title: 'Computed values or watchers', options: pair(
    ['computed', 'computed()', 'Derive values with computed(), not by syncing them in a watcher.'],
    ['watch', 'A watcher keeps it in sync', 'Keep derived values in sync with watch().']) },
  { id: 'vue.early-return', title: 'How conditions are laid out in script', options: pair(
    ['early-return', 'Return early', 'In script, return early instead of nesting conditions.'],
    ['nested', 'Nested conditions', 'In script, nest conditions rather than returning early.']) },
  { id: 'vue.comments', title: 'How much is commented', options: pair(
    ['doc-comments', 'Doc comments on exports', 'Write doc comments on exported functions, composables and props.'],
    ['sparse', 'Comments only where the code surprises', 'Comment only where the code would surprise a reader.']) },
  { id: 'vue.auto-imports', title: 'Whether Vue APIs are imported by hand', options: pair(
    ['explicit', 'Imported by hand', "Import Vue APIs explicitly (import { ref } from 'vue') in every file."],
    ['auto', 'Auto-imported', 'Do not import Vue APIs by hand; they are auto-imported.']) },
];

/** Title and options for every habit in the catalog, counted or read, by id. */
export const CATALOG = Object.fromEntries([...DETECTORS, ...READ_HABITS].map(({ id, title, options }) => [id, { title, options }]));

function flags(src, patterns) {
  return Object.keys(patterns).filter((id) => patterns[id].test(src));
}

function listFiles(root, maxFiles) {
  const found = [];
  let truncated = false;
  const walk = (dir) => {
    // Sorted so that a capped scan looks at the same files every time.
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (truncated) return;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) walk(full);
      } else if (EXTENSIONS.has(extname(entry.name)) && !entry.name.endsWith('.d.ts') && !entry.name.includes('.min.')) {
        if (statSync(full).size > MAX_FILE_BYTES) continue;
        if (found.length >= maxFiles) truncated = true;
        else found.push(full);
      }
    }
  };
  walk(root);
  return { found, truncated };
}

/** What package.json says about the stack. */
export function readStack(root) {
  let pkg = {};
  try {
    pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  } catch {
    // No readable package.json: report what the files show and leave versions empty.
  }
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const has = (...names) => names.some((n) => n in deps);
  return {
    vue: deps.vue ?? null,
    typescript: has('typescript'),
    pinia: has('pinia'),
    vuex: has('vuex'),
    utilityCss: has('tailwindcss', 'unocss', '@unocss/core', 'windicss'),
    autoImports: has('unplugin-auto-import', 'nuxt'),
    vitest: has('vitest'),
  };
}

const count = (src, pattern) => (src.match(pattern) ?? []).length;

/**
 * Count habits in files that are already in memory.
 * @param {{ path: string, src: string }[]} files  paths relative to the repo, with forward slashes
 * @param {object} stack  what readStack() found in package.json
 */
export function scanFiles(files, stack) {
  const habits = DETECTORS.map(({ id, title, options }) => ({
    id,
    title,
    options,
    counts: Object.fromEntries(options.map((o) => [o.id, 0])),
    examples: Object.fromEntries(options.map((o) => [o.id, []])),
  }));
  const signals = { watch: 0, watchEffect: 0, computed: 0, tryCatch: 0, jsdocBlocks: 0, commentLines: 0, codeLines: 0, composableFiles: 0 };
  const seen = { vue: 0, tests: 0 };

  for (const { path, src } of files) {
    const ext = extname(path);
    const name = basename(path, ext);
    const isTest = TEST_FILE.test(path);
    const kind = isTest ? 'test' : ext === '.vue' ? 'vue' : 'source';
    if (kind === 'vue') seen.vue += 1;
    if (isTest) seen.tests += 1;

    const scripts = ext === '.vue' ? [...src.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].map((m) => ({ attrs: m[1], body: m[2] })) : [];
    const file = { src, path, ext, name, scripts, stack };

    DETECTORS.forEach((detector, i) => {
      // 'source' detectors also read components; 'vue' and 'test' ones read only their own kind.
      const applies = detector.on === kind || (detector.on === 'source' && kind === 'vue');
      if (!applies) return;
      for (const option of detector.detect(file)) {
        habits[i].counts[option] += 1;
        if (habits[i].examples[option].length < EXAMPLES_PER_OPTION) habits[i].examples[option].push(path);
      }
    });

    if (isTest) continue;
    signals.watch += count(src, /\bwatch\s*\(/g);
    signals.watchEffect += count(src, /\bwatchEffect\s*\(/g);
    signals.computed += count(src, /\bcomputed\s*(?:<[^>()]*>)?\(/g);
    signals.tryCatch += count(src, /\btry\s*\{/g);
    signals.jsdocBlocks += count(src, /\/\*\*/g);
    signals.commentLines += count(src, /^\s*(?:\/\/|\/\*|\*|<!--)/gm);
    signals.codeLines += count(src, /\S.*$/gm);
    if (ext !== '.vue' && /^use[A-Z]/.test(name)) signals.composableFiles += 1;
  }
  return { habits, signals, seen };
}

/** Scan a repo on disk. Returns the JSON described in reference/profile-format.md. */
export function scanVue(root, { maxFiles = DEFAULT_MAX_FILES } = {}) {
  const stack = readStack(root);
  const { found, truncated } = listFiles(root, maxFiles);
  const files = found.map((full) => ({ path: relative(root, full).split(sep).join('/'), src: readFileSync(full, 'utf8') }));
  const { habits, signals, seen } = scanFiles(files, stack);

  return {
    tool: 'codeprint scan-vue',
    heuristic: true,
    note: 'Regex counts, not a parser. Each count is the number of files showing that option; a file can count for more than one. Check a few example files before trusting a close call.',
    stack: 'vue',
    detected: stack,
    files: { scanned: found.length, ...seen, truncated },
    habits,
    // Raw numbers for habits that need judgment (see stacks/vue.md); not turned into habits here.
    signals,
  };
}

function main(argv) {
  const { positionals, values } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { 'max-files': { type: 'string' }, out: { type: 'string' } },
  });
  const root = positionals[0];
  if (!root) throw new Error('usage: scan-vue.mjs <repoDir> [--max-files 600] [--out scan.json]');
  const maxFiles = values['max-files'] ? Number(values['max-files']) : DEFAULT_MAX_FILES;
  if (!Number.isInteger(maxFiles) || maxFiles < 1) throw new Error('--max-files must be a positive whole number');

  let isDir = false;
  try {
    isDir = statSync(root).isDirectory();
  } catch {
    // handled below
  }
  if (!isDir) throw new Error(`not a directory: ${root}`);
  // A scan from a subfolder would quietly describe only part of the repo, and put .codeprint/ in the wrong place.
  if (!existsSync(join(root, 'package.json'))) {
    for (let dir = resolve(root, '..'); dir !== dirname(dir); dir = dirname(dir)) {
      if (existsSync(join(dir, 'package.json'))) throw new Error(`${resolve(root)} is inside the repo at ${dir}; run from the repo root (cd ${dir})`);
    }
  }

  const text = `${JSON.stringify(scanVue(root, { maxFiles }), null, 2)}\n`;
  if (values.out) {
    mkdirSync(dirname(values.out), { recursive: true });
    writeFileSync(values.out, text);
  } else process.stdout.write(text);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`codeprint scan-vue: ${e.message}\n`);
    process.exit(1);
  }
}
