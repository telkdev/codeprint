// /codeprint:codeprint learn: rounds of questions about the habits the code
// leaves open, before anything is built. Pure functions with no Node imports.
//
// The method is adapted from Matt Pocock's grilling skill (github.com/mattpocock/skills,
// MIT; see THIRD_PARTY_NOTICES.md): the habits form a tree, where some only make
// sense once another is settled (setup or option stores only once Pinia is chosen).
// Each round asks what can be asked now without guessing at an answer not given
// yet; the answers move that line outward for the next round. Facts come from the
// code; only decisions go to the developer.

import { READ, WEIGHT, stackOfHabit, stacksOf } from './touches.mjs';
import { answerTime } from './answer-time.mjs';
import { ANCHORS as NODE_ANCHORS } from './node-anchors.mjs';
import { sayLine } from './say-line.mjs';

export const LEARN_BUDGET = 5; // questions per round
export const LEARN_ROUNDS = 3; // rounds per session
// Habits only reading can settle cost Claude a read of several files each. Before a learn
// session only the ones that shape a feature are read (composables, loading, failure);
// the rest wait for a feature that touches them.
const READ_FOR_LEARN = 5;
const OPEN = new Set(['split', 'silent', 'guessed', 'rejected']);
const SETTLED = new Set(['consistent', 'confirmed']);
const asList = (option) => (Array.isArray(option) ? option : [option]);

// --- the dependency map (stacks/<stack>-deps.json) ------------------------------------

/**
 * Check a dependency map against the catalog: known habits and options, no habit
 * that depends on itself through others.
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function checkDeps(deps, catalog) {
  const errors = [];
  const list = deps?.dependencies;
  if (!Array.isArray(list)) return { ok: false, errors: ['dependencies: must be a list'] };
  const optionsOf = (id) => catalog[id]?.options?.map((o) => o.id) ?? null;
  list.forEach((d, i) => {
    const at = `dependencies[${i}]`;
    if (!d || typeof d !== 'object') return errors.push(`${at}: must be an object`);
    if (!optionsOf(d.habit)) errors.push(`${at}.habit: "${d.habit}" is not in the catalog`);
    else if (d.option !== undefined && !optionsOf(d.habit).includes(d.option)) errors.push(`${at}.option: "${d.option}" is not an option of ${d.habit}`);
    const req = d.requires;
    if (!req || typeof req !== 'object') return errors.push(`${at}.requires: needs { habit, option }`);
    if (!optionsOf(req.habit)) errors.push(`${at}.requires.habit: "${req.habit}" is not in the catalog`);
    else {
      const wanted = asList(req.option);
      if (!wanted.length || wanted.some((o) => !optionsOf(req.habit).includes(o))) errors.push(`${at}.requires.option: ${JSON.stringify(req.option)} is not an option of ${req.habit}`);
    }
    if (d.habit === req.habit) errors.push(`${at}: ${d.habit} cannot depend on itself`);
  });
  // A cycle would leave every habit in it waiting forever.
  const edges = new Map();
  for (const d of list) if (d?.habit && d?.requires?.habit) edges.set(d.habit, [...(edges.get(d.habit) ?? []), d.requires.habit]);
  const state = new Map();
  const visit = (id, path) => {
    if (state.get(id) === 'done') return;
    if (state.get(id) === 'visiting') return errors.push(`dependencies: a cycle: ${[...path, id].join(' -> ')}`);
    state.set(id, 'visiting');
    for (const next of edges.get(id) ?? []) visit(next, [...path, id]);
    state.set(id, 'done');
  };
  for (const id of edges.keys()) visit(id, []);
  return { ok: errors.length === 0, errors };
}

/**
 * Where a habit stands against the map, given what is settled now.
 * - ready: it can be asked now
 * - waiting: a habit it depends on is still open (ask that first)
 * - ruled-out: what is settled makes it moot (Vuex settles that there are no Pinia stores)
 * - follows: only one of its options is still possible, so there is nothing to choose
 * @returns {{ state: 'ready'|'waiting'|'ruled-out'|'follows', waitingOn: string[], reasons: string[], options: string[] }}
 */
export function habitGate(profile, deps, habitId, catalog = {}) {
  const habit = profile.habits.find((h) => h.id === habitId);
  let options = (habit?.options ?? catalog[habitId]?.options ?? []).map((o) => o.id);
  const waitingOn = [];
  const reasons = [];
  let ruledOut = false;
  for (const d of deps?.dependencies ?? []) {
    if (d.habit !== habitId) continue;
    const req = profile.habits.find((h) => h.id === d.requires.habit);
    const wanted = asList(d.requires.option);
    if (!req || !SETTLED.has(req.status)) {
      if (!waitingOn.includes(d.requires.habit)) waitingOn.push(d.requires.habit);
      continue;
    }
    if (wanted.includes(req.choice)) continue;
    reasons.push(d.why ?? `${d.requires.habit} is settled as ${req.choice}`);
    if (d.option === undefined) ruledOut = true;
    else options = options.filter((o) => o !== d.option);
  }
  if (ruledOut) return { state: 'ruled-out', waitingOn: [], reasons, options };
  if (options.length < 2) return { state: 'follows', waitingOn: [], reasons, options };
  return { state: waitingOn.length ? 'waiting' : 'ready', waitingOn, reasons, options };
}

/** The repo's own code shows more than one way: a question about it sets the direction for new code. */
export function isMixed(habit) {
  return Object.values(habit?.evidence?.counts ?? {}).filter((n) => n > 0).length >= 2;
}

const evidenceCount = (habit) => Object.values(habit?.evidence?.counts ?? {}).reduce((a, b) => a + b, 0);

/**
 * The questions for one round of `learn`: the open habits whose prerequisites are
 * settled, ranked, capped at LEARN_BUDGET, and nothing after round LEARN_ROUNDS.
 * Ranking: a habit others wait on first (it opens up the next round), then mixed
 * before too few examples (the code shows a view, just not which), then how much a
 * wrong guess costs to undo, then how many files show it.
 * @param {{ round?: number, asked?: string[], catalog?: object }} options
 *   asked: habits already put to the developer earlier in this session (answered or
 *   left open); they are not asked again in the same session.
 */
export function frontier(profile, deps, { round = 1, asked = [], catalog = {} } = {}) {
  const budget = Math.min(LEARN_BUDGET, profile.budget ?? LEARN_BUDGET);
  const result = { round, rounds: LEARN_ROUNDS, budget, ask: [], read: [], later: [], waiting: [], ruledOut: [], askedBefore: [], done: null };
  if (round > LEARN_ROUNDS) {
    result.done = 'last-round';
    return result;
  }
  const inProfile = new Set(profile.habits.map((h) => h.id));
  // Habits only reading can settle are not in the profile until someone has read them.
  // Habits only reading can settle enter the profile when someone reads them (profile.mjs read) or answers them.
  // Only the stacks this profile holds: a Vue repo is never sent to read Node.js habits.
  const stacks = stacksOf(profile);
  const unread = [...READ].filter((id) => !inProfile.has(id) && stacks.includes(stackOfHabit(id)));
  const candidates = [
    ...profile.habits.filter((h) => OPEN.has(h.status) && !(READ.has(h.id) && unread.includes(h.id))).map((h) => h.id),
    ...unread,
  ];
  const entry = (id, gate) => {
    const habit = profile.habits.find((h) => h.id === id);
    return {
      id,
      title: habit?.title ?? catalog[id]?.title ?? id,
      status: habit?.status ?? 'silent',
      choice: habit?.choice ?? null,
      counts: habit?.evidence?.counts ?? {},
      mixed: isMixed(habit),
      weight: WEIGHT[id] ?? 1,
      options: gate.options,
      waitingOn: gate.waitingOn,
      reasons: gate.reasons,
    };
  };
  const ready = [];
  for (const id of candidates) {
    const gate = habitGate(profile, deps, id, catalog);
    const e = entry(id, gate);
    if (gate.state === 'ruled-out' || gate.state === 'follows') result.ruledOut.push({ ...e, state: gate.state });
    else if (asked.includes(id)) result.askedBefore.push(e);
    else if (gate.state === 'waiting') result.waiting.push(e);
    else if (unread.includes(id)) {
      if (e.weight >= READ_FOR_LEARN) result.read.push(e);
    } else ready.push(e);
  }
  // How many open habits wait on each one: those open up the next round.
  const unlocks = (id) => result.waiting.filter((w) => w.waitingOn.includes(id)).length;
  const mixedFirst = (h) => (h.status === 'silent' ? 1 : 0);
  ready.sort((a, b) => unlocks(b.id) - unlocks(a.id) || mixedFirst(a) - mixedFirst(b) || b.weight - a.weight || evidenceCount(profile.habits.find((h) => h.id === b.id)) - evidenceCount(profile.habits.find((h) => h.id === a.id)) || (a.id < b.id ? -1 : 1));
  for (const h of ready) (result.ask.length < budget ? result.ask : result.later).push({ ...h, unlocks: unlocks(h.id) });
  if (!result.ask.length && !result.read.length) result.done = result.waiting.length ? 'stuck' : 'nothing-open';
  return result;
}

const minutesFor = answerTime;
const countsText = (counts) => Object.entries(counts).filter(([, n]) => n > 0).map(([id, n]) => `${id} ${n}`).join(', ');

/** The text Claude reads: the round's B line, then the lists. Plain words; ids only where a question needs them. */
export function frontierReport(f) {
  const out = [];
  if (f.done === 'last-round') {
    return sayLine(`B · Ask — that was the last round (${f.rounds} of ${f.rounds}). Anything still open stays open; codeprint asks when a feature touches it.`).trimStart();
  }
  const n = f.ask.length;
  if (f.read.length) {
    out.push(`Before round ${f.round}: read these first (open up to eight relevant files each, record each with \`profile.mjs read\`, its --rule in this repo's own words and no more than the files show), then run \`frontier\` again. Some will turn out settled and never be asked:`);
    for (const h of f.read) out.push(`- ${h.id}: ${h.title}`);
    return `${out.join('\n')}\n`;
  }
  const bLine = n
    ? `B · Ask — round ${f.round} of up to ${f.rounds}: ${n} question${n === 1 ? '' : 's'}, ${minutesFor(n)}`
    : `B · Ask — nothing left to ask: ${f.done === 'stuck' ? 'what is still open waits on habits already asked this session' : 'your code and your answers settle every habit codeprint can ask about here'}`;
  out.push(bLine, '');
  if (n) {
    out.push(`Ask, in this order. Write one question for each, from an excerpt of the developer's own code (\`profile.mjs excerpt --habit <id>\`):`);
    f.ask.forEach((h, i) => {
      const how = h.mixed
        ? `mixed in your code (${countsText(h.counts)}): ask it as the direction for new code, "direction": true`
        : h.status === 'silent'
          ? `${countsText(h.counts) ? `too few examples (${countsText(h.counts)})` : 'no examples'}: ask which they want when it comes up`
          : h.status === 'guessed' ? 'a best guess from an earlier feature, never confirmed' : 'you ruled one option out; ask with the others';
      const opens = h.unlocks ? `; settles what ${h.unlocks} other habit${h.unlocks === 1 ? '' : 's'} wait${h.unlocks === 1 ? 's' : ''} on` : '';
      out.push(`${i + 1}. ${h.id}: ${h.title}: ${how}; options ${h.options.join(' | ')}; best guess ${h.choice ?? 'what fits the rest of the repo'}${opens}`);
    });
    out.push('');
  }
  if (f.later.length) out.push(`Next round, if the developer goes on: ${f.later.map((h) => h.id).join(', ')}.`, '');
  if (f.waiting.length) out.push(`Waiting on an earlier answer (not this round): ${f.waiting.map((h) => `${h.id} (after ${h.waitingOn.join(', ')})`).join('; ')}.`, '');
  if (f.ruledOut.length) out.push(`Not asked, the code already decides them: ${f.ruledOut.map((h) => `${h.id} (${h.reasons[0] ?? 'only one option is possible'})`).join('; ')}.`, '');
  if (f.askedBefore.length) out.push(`Already asked this session, not asked again: ${f.askedBefore.map((h) => h.id).join(', ')}.`, '');
  return `${out.join('\n').trimEnd()}\n${sayLine(bLine)}`;
}

/** For the hint after a scan: is this habit one `learn` could still ask about? */
export function learnable(profile, deps, catalog = {}) {
  return (habit) => {
    const gate = habitGate(profile, deps, habit.id, catalog);
    return gate.state !== 'ruled-out' && gate.state !== 'follows';
  };
}

// --- excerpts: real code from the developer's repo ----------------------------------

// Where in a file a habit shows. One pattern per option, or one for the whole habit.
// The Node.js anchors are in node-anchors.mjs; ids carry their stack, so one table holds both.
const VUE_ANCHORS = {
  'vue.component-api': { 'script-setup': /<script\b[^>]*\bsetup\b/, 'define-component': /\bdefineComponent\s*\(/, 'options-api': /export\s+default\s*\{/ },
  'vue.script-lang': { ts: /<script\b[^>]*lang=["']ts/, js: /<script\b(?![^>]*lang=)[^>]*>/ },
  'vue.props-declaration': { 'type-based': /\bdefineProps\s*</, runtime: /\bdefineProps\s*\(\s*[{[]/ },
  'vue.emits-declaration': { typed: /\bdefineEmits\s*</, runtime: /\bdefineEmits\s*\(\s*[{[]/ },
  'vue.v-model': { 'define-model': /\bdefineModel\s*[<(]/, 'prop-emit': /['"`]update:[A-Za-z][\w-]*['"`]/ },
  'vue.object-state': { ref: /\bref\s*(?:<[^>()]*>)?\(\s*\{/, reactive: /\breactive\s*(?:<[^>()]*>)?\(\s*\{/ },
  'vue.store-style': { '*': /\bdefineStore\s*\(/ },
  'vue.state-library': { pinia: /from\s+['"]pinia['"]|\bdefineStore\s*\(/, vuex: /from\s+['"]vuex['"]/ },
  'vue.handler-naming': { on: /(?:function\s+|const\s+|^\s*)on[A-Z]\w*\s*(?:=|\()/, handle: /(?:function\s+|const\s+|^\s*)handle[A-Z]\w*\s*(?:=|\()/, verb: /(?:\s@|\sv-on:)[\w.:-]+="\s*(?!on[A-Z]|handle[A-Z]|emit\b|\$emit\b)[a-z]\w*/ },
  'vue.async-style': { 'async-await': /\bawait\s/, then: /\.then\s*\(/ },
  'vue.fetch-location': { '*': /\b(?:fetch|\$fetch|useFetch|axios(?:\.\w+)?|api\.\w+)\s*\(/ },
  'vue.vfor-key': { '*': /\bv-for=/ },
  'vue.styling': { '*': /<style\b|\bclass="/ },
  'vue.import-style': { alias: /from\s+['"][@~#]{1,2}\//, relative: /from\s+['"]\.\.\// },
  'vue.test-library': { '*': /@vue\/test-utils|@testing-library\/vue/ },
  'vue.test-mount': { mount: /(?<![A-Za-z])mount\s*\(/, shallow: /\bshallowMount\s*\(/ },
  'vue.test-naming': { it: /(?<![.\w])it\s*\(\s*['"`]/, test: /(?<![.\w])test\s*\(\s*['"`]/ },
  'vue.composable-extraction': { '*': /export\s+(?:function|const)\s+use[A-Z]/ },
  'vue.composable-state': { '*': /export\s+(?:function|const)\s+use[A-Z]/ },
  'vue.loading-state': { '*': /\b(?:isLoading|loading|pending|status)\b\s*=|\b(?:isLoading|loading|status)\s*=\s*ref/ },
  'vue.error-reporting': { '*': /\bcatch\s*[({]/ },
  'vue.template-conditions': { '*': /\bv-(?:if|show)=/ },
  'vue.derived-state': { '*': /\b(?:computed|watch)\s*\(/ },
  'vue.early-return': { '*': /^\s*if\s*\(/ },
  'vue.comments': { '*': /\/\*\*|^\s*\/\// },
  'vue.auto-imports': { '*': /from\s+['"]vue['"]|\bref\s*\(/ },
};
export const ANCHORS = { ...VUE_ANCHORS, ...NODE_ANCHORS };
const BEFORE = 3;
const WINDOW = 18; // lines; a question's code is 5-25

/**
 * Up to three candidate excerpts for a habit from files already read into memory,
 * one per option first, so a mixed habit shows both of the developer's own ways.
 * @param {string} habitId
 * @param {{ path: string, src: string, option?: string }[]} files  the example files, with the option the scan saw in each
 * @returns {{ path: string, from: number, to: number, option: string|null, code: string }[]}
 */
export function excerpts(habitId, files, { max = 3, fallback = false } = {}) {
  // With no file showing the habit, start where the code starts, in a file of the right kind.
  const start = habitId.startsWith('node.') ? /^\s*(?:export|import)\s|\brequire\s*\(/ : /<script\b|^\s*(?:export|import)\s/;
  const anchors = fallback ? { '*': start } : ANCHORS[habitId] ?? { '*': /\S/ };
  const found = [];
  for (const file of files) {
    const lines = file.src.split('\n');
    const patterns = file.option && anchors[file.option] ? [[file.option, anchors[file.option]]] : Object.entries(anchors);
    let hit = null;
    for (const [option, pattern] of patterns) {
      const at = lines.findIndex((l) => pattern.test(l));
      if (at >= 0 && (hit === null || at < hit.at)) hit = { at, option: option === '*' ? file.option ?? null : option };
    }
    if (!hit) continue;
    // Start at a natural boundary just above the line that shows the habit: a blank line or <script>.
    let from = Math.max(0, hit.at - BEFORE);
    for (let i = hit.at - 1; i >= Math.max(0, hit.at - 6); i -= 1) {
      if (/^<script\b/.test(lines[i])) { from = i; break; }
      if (!lines[i].trim()) { from = i + 1; break; }
    }
    while (from < hit.at && !lines[from].trim()) from += 1;
    let to = Math.min(lines.length, from + WINDOW);
    while (to > hit.at + 1 && !lines[to - 1].trim()) to -= 1;
    found.push({ path: file.path, from: from + 1, to, option: hit.option, code: lines.slice(from, to).join('\n') });
  }
  // One per option first, then the rest, in the order given.
  const picked = [];
  for (const e of found) if (!picked.some((p) => p.option === e.option)) picked.push(e);
  for (const e of found) if (!picked.includes(e)) picked.push(e);
  return picked.slice(0, max);
}

// --- checking a learn batch against what is known ---------------------------------------

/**
 * The checks only a batch for `learn` needs, which need the profile and the map:
 * every question is about an open habit whose prerequisites are settled, and a
 * habit the code is mixed on is asked as the direction for new code.
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function checkLearnBatch(batch, profile, deps, catalog = {}) {
  const errors = [];
  if (batch?.mode !== 'learn') return { ok: true, errors };
  (batch.questions ?? []).forEach((q, i) => {
    const at = `questions[${i}] (${q?.habitId})`;
    const habit = profile.habits.find((h) => h.id === q?.habitId);
    if (habit && SETTLED.has(habit.status)) errors.push(`${at}: already settled (${habit.status}); learn asks only about open habits`);
    const gate = habitGate(profile, deps, q?.habitId, catalog);
    if (gate.state === 'waiting') errors.push(`${at}: waits on ${gate.waitingOn.join(', ')}; ask that first, in this round, and this one in a later round`);
    if (gate.state === 'ruled-out' || gate.state === 'follows') errors.push(`${at}: the code already decides it (${gate.reasons[0] ?? 'only one option is possible'})`);
    const mixed = isMixed(habit);
    if (mixed && q?.direction !== true) errors.push(`${at}: your code does both, so ask it as the direction for new code: set "direction": true`);
    if (!mixed && q?.direction === true) errors.push(`${at}: "direction" is for habits the code is mixed on; this one has ${evidenceCount(habit) ? 'too few examples' : 'no examples'}`);
  });
  return { ok: errors.length === 0, errors };
}
