// The Vue tables for `profile.mjs open` (touches.mjs): what kind of file a planned
// path is, which habits each kind and each request word touch, and how much a wrong
// guess costs. Pure data with no Node imports.

/** What kind of file a planned path is. */
export function fileKind(path) {
  const p = path.replace(/\\/g, '/');
  if (/\.(spec|test)\.[jt]sx?$/.test(p)) return 'test';
  if (p.endsWith('.vue')) return 'component';
  if (/(^|\/)(stores?|pinia|vuex)\//.test(p) || /store\.[jt]s$/i.test(p)) return 'store';
  if (/(^|\/)composables?\//.test(p) || /(^|\/)use[A-Z-][^/]*\.[jt]s$/.test(p)) return 'composable';
  if (/(^|\/)(apis?|services?|http|requests?)(\/|\.[jt]s$)/.test(p)) return 'api';
  return 'other';
}

// The habits each kind of new or changed file has to pick an option for.
export const BY_KIND = {
  component: ['vue.component-api', 'vue.script-lang', 'vue.props-declaration', 'vue.emits-declaration', 'vue.handler-naming', 'vue.styling', 'vue.block-order', 'vue.file-naming', 'vue.folder-layout', 'vue.template-conditions', 'vue.import-style', 'vue.composable-extraction', 'vue.auto-imports'],
  composable: ['vue.composable-state', 'vue.composable-extraction', 'vue.object-state', 'vue.import-style', 'vue.async-style', 'vue.auto-imports'],
  store: ['vue.state-library', 'vue.store-style', 'vue.object-state', 'vue.import-style', 'vue.async-style'],
  api: ['vue.fetch-location', 'vue.async-style', 'vue.import-style'],
  test: ['vue.test-library', 'vue.test-mount', 'vue.test-naming'],
  other: ['vue.import-style'],
};

// Words in the request that bring in habits no file name shows.
export const BY_WORD = [
  [/\b(load|loads|loading|fetch|api|server|sync|save|saves|saving|submit|delete|remove|create|request|endpoint|upload|retry|fail|fails|error)\b/i, ['vue.fetch-location', 'vue.loading-state', 'vue.error-reporting', 'vue.async-style']],
  [/\b(form|input|field|edit|dialog|textarea|select|checkbox|toggle|filter|search)\b/i, ['vue.v-model', 'vue.object-state']],
  [/\b(list|table|rows?|items|tags|menu|history|recent|feed|tabs?)\b/i, ['vue.vfor-key']],
];

// How much a wrong guess costs to undo (stacks/vue.md, "Worth asking"). Shape before surface.
// 0 means never worth a question: follow the repo, or guess.
export const WEIGHT = {
  'vue.fetch-location': 10,
  'vue.composable-extraction': 9,
  'vue.folder-layout': 9,
  'vue.store-style': 8,
  'vue.composable-state': 8,
  'vue.loading-state': 7,
  'vue.error-reporting': 7,
  'vue.object-state': 6,
  'vue.props-declaration': 5,
  'vue.v-model': 5,
  'vue.styling': 4,
  'vue.emits-declaration': 3,
  'vue.template-conditions': 3,
  'vue.test-library': 3,
  'vue.async-style': 2,
  'vue.test-mount': 2,
  'vue.file-naming': 2,
  'vue.handler-naming': 1,
  'vue.component-api': 1,
  'vue.script-lang': 1,
  'vue.derived-state': 1,
  'vue.vfor-key': 0,
  'vue.block-order': 0,
  'vue.import-style': 0,
  'vue.test-naming': 0,
  'vue.comments': 0,
  'vue.auto-imports': 0,
  'vue.early-return': 0,
  'vue.state-library': 0,
};

// Habits only reading can settle. Before Claude has read them they show no evidence at all.
export const READ = new Set(['vue.composable-extraction', 'vue.composable-state', 'vue.loading-state', 'vue.error-reporting', 'vue.template-conditions', 'vue.derived-state', 'vue.early-return', 'vue.comments', 'vue.auto-imports']);
