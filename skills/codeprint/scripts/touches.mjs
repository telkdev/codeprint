// Which open habits does a planned feature touch, and which are worth one of the
// few questions? This makes stage B mechanical: Claude passes the files it plans
// to add or change and the request in the developer's words; this lists the
// habits those files have to pick an option for, keeps the open ones, ranks
// them and fills the budget. Claude then only confirms the list, dropping a
// habit only when both options would give the same code for this feature.
// Pure functions with no Node imports.

import { answerTime } from './answer-time.mjs';
import { sayLine } from './say-line.mjs';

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
const BY_KIND = {
  component: ['vue.component-api', 'vue.script-lang', 'vue.props-declaration', 'vue.emits-declaration', 'vue.handler-naming', 'vue.styling', 'vue.block-order', 'vue.file-naming', 'vue.folder-layout', 'vue.template-conditions', 'vue.import-style', 'vue.composable-extraction', 'vue.auto-imports'],
  composable: ['vue.composable-state', 'vue.composable-extraction', 'vue.object-state', 'vue.import-style', 'vue.async-style', 'vue.auto-imports'],
  store: ['vue.state-library', 'vue.store-style', 'vue.object-state', 'vue.import-style', 'vue.async-style'],
  api: ['vue.fetch-location', 'vue.async-style', 'vue.import-style'],
  test: ['vue.test-library', 'vue.test-mount', 'vue.test-naming'],
  other: ['vue.import-style'],
};

// Words in the request that bring in habits no file name shows.
const BY_WORD = [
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

const OPEN = new Set(['split', 'silent', 'guessed', 'rejected']);
// Habits only reading can settle. Before Claude has read them they show no evidence at all.
export const READ = new Set(['vue.composable-extraction', 'vue.composable-state', 'vue.loading-state', 'vue.error-reporting', 'vue.template-conditions', 'vue.derived-state', 'vue.early-return', 'vue.comments', 'vue.auto-imports']);

// One estimate for every place that says how long the questions take.
export const minutes = answerTime;

/**
 * @param {object} profile
 * @param {{ files: string[], feature?: string, budget?: number, catalog?: object }} plan  catalog: titles for habits not in the profile yet
 * @returns {{ ask: object[], guess: object[], unread: object[], settled: object[], why: Record<string, string> }}
 */
export function openHabits(profile, { files, feature = '', budget = profile.budget ?? 5, catalog = {} }) {
  const why = {};
  const touch = (id, reason) => (why[id] ??= reason);
  for (const file of files) for (const id of BY_KIND[fileKind(file)]) touch(id, file);
  for (const [pattern, ids] of BY_WORD) {
    const word = feature.match(pattern)?.[0];
    if (word) for (const id of ids) touch(id, `the request says "${word}"`);
  }

  const habit = (id) => profile.habits.find((h) => h.id === id);
  const statusOf = (id) => habit(id)?.status ?? 'silent';
  // A habit only reading can settle enters the profile once it is read (profile.mjs read) or answered,
  // even when the reading found no example at all (and so left no history entry).
  const unreadHabit = (id) => READ.has(id) && !habit(id);
  // Testing Library's render() always mounts fully: there is no shallow option to ask about.
  const skip = (id) => id === 'vue.test-mount' && habit('vue.test-library')?.choice === 'testing-library' && !OPEN.has(statusOf('vue.test-library'));

  // A counted habit missing from the profile was never scanned (another stack): leave it out.
  const touched = Object.keys(why).filter((id) => !skip(id) && (habit(id) || READ.has(id)));
  const entry = (id) => ({ id, title: habit(id)?.title ?? catalog[id]?.title ?? id, status: statusOf(id), choice: habit(id)?.choice ?? null, counts: habit(id)?.evidence?.counts ?? {}, weight: WEIGHT[id] ?? 1, because: why[id] });
  const settled = touched.filter((id) => !OPEN.has(statusOf(id))).map(entry);
  const unread = touched.filter((id) => OPEN.has(statusOf(id)) && unreadHabit(id) && (WEIGHT[id] ?? 1) > 0).map(entry);
  const open = touched
    .filter((id) => OPEN.has(statusOf(id)) && !(unreadHabit(id) && (WEIGHT[id] ?? 1) > 0))
    .map(entry)
    // Shape before surface; then split before silent (the repo shows a view, just not which).
    .sort((a, b) => b.weight - a.weight || (a.status === 'split' ? -1 : 0) - (b.status === 'split' ? -1 : 0) || (a.id < b.id ? -1 : 1));
  const ask = [];
  const guess = [];
  for (const h of open) {
    // Emits follow props: guess them to match instead of spending a second question.
    const followsProps = h.id === 'vue.emits-declaration' && ask.some((a) => a.id === 'vue.props-declaration');
    if (h.weight > 0 && ask.length < budget && !followsProps) ask.push(h);
    else guess.push({ ...h, reason: h.weight === 0 ? 'never worth a question: follow the majority' : followsProps ? 'guess it to match the props question' : 'outside the budget' });
  }
  return { ask, guess, unread, settled, budget };
}

const countsText = (counts) => Object.entries(counts).filter(([, n]) => n > 0).map(([id, n]) => `${id} ${n}`).join(', ');
const stateText = (h) => (h.status === 'split' ? `your code does both (${countsText(h.counts)})` : h.status === 'silent' ? (countsText(h.counts) ? `too few examples (${countsText(h.counts)})` : 'no examples') : h.status === 'guessed' ? 'a best guess from an earlier feature' : 'you ruled one option out');

/** The text Claude reads: the stage B line first, then the lists. */
export function openReport(result) {
  const out = [];
  const n = result.ask.length;
  const bLine = n ? `B · Ask — ${n} question${n === 1 ? '' : 's'}, ${minutes(n)}` : 'B · Ask — nothing to ask: your code already answers everything this feature touches';
  // With habits still to read, the list can change, so there is no B line yet: the next `open` gives it.
  if (result.unread.length) {
    out.push('Read these first (open up to eight relevant files, record each with `profile.mjs read`, its --rule in the repo\'s own words and no more than the files show), then run `open` again:');
    for (const h of result.unread) out.push(`- ${h.id}: ${h.title} [touched by ${h.because}]`);
    out.push('');
  }
  if (n) {
    out.push(`Ask, in this order (budget ${result.budget}). Write one question for each. Drop one only if this feature does not do that thing at all, or both options would give the same code; say which and why in one line:`);
    result.ask.forEach((h, i) => out.push(`${i + 1}. ${h.id}: ${h.title}: ${stateText(h)}; best guess ${h.choice ?? 'what fits the rest of the repo'} [touched by ${h.because}]`));
    out.push('');
  }
  if (result.guess.length) {
    out.push('Do not ask; use the best guess and list it under "Decisions I made for you":');
    for (const h of result.guess) out.push(`- ${h.id}: ${h.title}: ${h.choice ?? 'what fits the rest of the repo'} (${h.reason})`);
    out.push('');
  }
  out.push(`Settled, follow these: ${result.settled.map((h) => h.id.replace('vue.', '')).join(', ') || 'none'}.`);
  if (result.unread.length) {
    out.push('', 'No B line yet: read and record the habits above, then run `open` again. That run ends with the B line to say.');
    return `${out.join('\n')}\n`;
  }
  return `${out.join('\n')}\n${sayLine(bLine)}`;
}
