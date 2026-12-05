// Which open habits does a planned feature touch, and which are worth one of the
// few questions? This makes stage B mechanical: Claude passes the files it plans
// to add or change and the request in the developer's words; this lists the
// habits those files have to pick an option for, keeps the open ones, ranks
// them and fills the budget. Claude then only confirms the list, dropping a
// habit only when both options would give the same code for this feature.
// Pure functions with no Node imports.

import { answerTime } from './answer-time.mjs';
import { sayLine } from './say-line.mjs';
import * as VUE from './touches-vue.mjs';
import * as NODE from './touches-node.mjs';

// Per stack: what kind of file a planned path is, and which habits kinds and words touch.
// Habit ids carry their stack ("vue.", "node."), so every lookup by id uses one table.
export const STACK_TOUCHES = { vue: VUE, node: NODE };

/** The Vue kinds, as before Node.js was a stack (stacks other than Vue: STACK_TOUCHES). */
export const fileKind = VUE.fileKind;

// How much a wrong guess costs to undo (stacks/<stack>.md, "Worth asking"). Shape before surface.
// 0 means never worth a question: follow the repo, or guess.
export const WEIGHT = { ...VUE.WEIGHT, ...NODE.WEIGHT };

// Habits only reading can settle. Before Claude has read them they show no evidence at all.
export const READ = new Set([...VUE.READ, ...NODE.READ]);

/** The stack a habit belongs to: the prefix of its id. */
export const stackOfHabit = (id) => id.split('.')[0];

/**
 * The stacks a profile holds: its own, then any other package scanned into it.
 * A profile with no known stack is read as Vue, as every profile was before Node.js.
 */
export function stacksOf(profile) {
  const found = [profile?.stack, ...Object.keys(profile?.stacks ?? {})].filter((s, i, all) => STACK_TOUCHES[s] && all.indexOf(s) === i);
  return found.length ? found : ['vue'];
}

/**
 * Which stack a planned file belongs to: a .vue file is Vue; otherwise the stack whose
 * package folder (profile.stacks) is the deepest one holding the path; otherwise the profile's own.
 */
export function stackOfFile(profile, path) {
  const p = path.replace(/\\/g, '/').replace(/^\.\//, '');
  if (p.endsWith('.vue')) return 'vue';
  let best = null;
  for (const [stack, dir] of Object.entries(profile?.stacks ?? {})) {
    const d = String(dir).replace(/\\/g, '/').replace(/^\.\/?/, '').replace(/\/$/, '');
    if (d && !p.startsWith(`${d}/`)) continue;
    if (!best || d.length > best.d.length) best = { stack, d };
  }
  const stack = best ? best.stack : profile?.stack;
  return STACK_TOUCHES[stack] ? stack : stacksOf(profile)[0];
}

/**
 * The path inside its package: `api/src/lib/util.ts` is `src/lib/util.ts` when the stack's package is api/.
 * The kind of file is read from this, as the scanner reads it, so api/ or server/ never makes a file a handler.
 */
export function pathInPackage(profile, stack, path) {
  const p = path.replace(/\\/g, '/').replace(/^\.\//, '');
  const dir = String(profile?.stacks?.[stack] ?? '').replace(/\\/g, '/').replace(/^\.\/?/, '').replace(/\/$/, '');
  return dir && p.startsWith(`${dir}/`) ? p.slice(dir.length + 1) : p;
}

/** For each planned path: its stack, its kind of file in that stack, and the habits that kind touches. */
export function fileRules(profile) {
  return (path) => {
    const stack = stackOfFile(profile, path);
    const tables = STACK_TOUCHES[stack];
    const kind = tables.fileKind(pathInPackage(profile, stack, path));
    return { stack, kind, habits: tables.BY_KIND[kind] ?? [] };
  };
}

const OPEN = new Set(['split', 'silent', 'guessed', 'rejected']);

// One estimate for every place that says how long the questions take.
export const minutes = answerTime;

/**
 * @param {object} profile
 * @param {{ files: string[], feature?: string, budget?: number, catalog?: object, rules?: Function }} plan
 *   catalog: titles for habits not in the profile yet. rules: path => { stack, kind, habits }; by default
 *   each file follows its package (fileRules), which for a Vue-only profile is the Vue table.
 * @returns {{ ask: object[], guess: object[], unread: object[], settled: object[], why: Record<string, string> }}
 */
export function openHabits(profile, { files, feature = '', budget = profile.budget ?? 5, catalog = {}, rules = fileRules(profile) }) {
  const why = {};
  const touch = (id, reason) => (why[id] ??= reason);
  const planned = files.map((file) => ({ file, ...rules(file) }));
  for (const { file, habits } of planned) for (const id of habits) touch(id, file);
  // The request's words bring in habits only for the stacks a planned file belongs to.
  const stacks = planned.length ? [...new Set(planned.map((p) => p.stack))] : [stacksOf(profile)[0]];
  for (const stack of stacks) {
    for (const [pattern, ids] of STACK_TOUCHES[stack]?.BY_WORD ?? []) {
      const word = feature.match(pattern)?.[0];
      if (word) for (const id of ids) touch(id, `the request says "${word}"`);
    }
  }

  const habit = (id) => profile.habits.find((h) => h.id === id);
  const statusOf = (id) => habit(id)?.status ?? 'silent';
  // A habit only reading can settle enters the profile once it is read (profile.mjs read) or answered,
  // even when the reading found no example at all (and so left no history entry).
  const unreadHabit = (id) => READ.has(id) && !habit(id);
  // Testing Library's render() always mounts fully: there is no shallow option to ask about.
  // Failures returned as values leave nothing to throw, so no error class to name.
  const settledAs = (id, choice) => habit(id)?.choice === choice && !OPEN.has(statusOf(id));
  const skip = (id) => (id === 'vue.test-mount' && settledAs('vue.test-library', 'testing-library')) || (id === 'node.error-classes' && settledAs('node.error-signalling', 'result'));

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
  // One stack: short names. Two: the full ids, since both have a folder-layout and an async-style.
  const oneStack = new Set(result.settled.map((h) => h.id.split('.')[0])).size <= 1;
  out.push(`Settled, follow these: ${result.settled.map((h) => (oneStack ? h.id.replace(/^(vue|node)\./, '') : h.id)).join(', ') || 'none'}.`);
  if (result.unread.length) {
    out.push('', 'No B line yet: read and record the habits above, then run `open` again. That run ends with the B line to say.');
    return `${out.join('\n')}\n`;
  }
  return `${out.join('\n')}\n${sayLine(bLine)}`;
}
