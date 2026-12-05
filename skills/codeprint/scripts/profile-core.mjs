// The style profile: how scan results and answers change what codeprint
// believes about a developer's habits, and how those beliefs are written out
// as conventions.md. Pure functions with no Node imports (the browser demo
// inlines this file). The rules are documented in reference/profile-format.md;
// keep the two in step.

import { answerTime } from './answer-time.mjs';

export const PROFILE_VERSION = 1;
export const STATUSES = ['consistent', 'split', 'silent', 'confirmed', 'guessed', 'rejected'];
export const SOURCES = ['scan', 'pick', 'rate', 'own', 'review', 'guess', 'merge'];

// Scan thresholds: a repo "answers" a habit when one option clearly dominates.
const CONSISTENT_SHARE = 0.85;
const MIN_EXAMPLES = 3;
const MAX_SCAN_CONFIDENCE = 0.9;

// Answer weights.
const PICK = 0.8; // picked it, or rated it "That's me"
const CLOSE = 0.65; // rated it "Close"
const STRONG = 0.95; // wrote their own, or corrected it in review
const AGREE_BONUS = 0.05;
const MAX_CONFIDENCE = 0.95;
const CONTRADICTION = 0.3; // one contradicting answer lowers confidence, it does not flip the choice
const HARD_CONTRADICTION = 0.4; // "Not me" on a confirmed choice
const CODE_CONTRADICTION = 0.15; // new code in the repo goes against a confirmed choice
const STILL_CONFIRMED = 0.5; // below this a confirmed habit is open for a question again
const STILL_CONFIRMED_AFTER_SCAN = 0.6;

const round = (n) => Math.round(n * 100) / 100;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const optionLabel = (habit, id) => habit.options.find((o) => o.id === id)?.label ?? id;

export function emptyProfile(stack = 'generic') {
  return {
    version: PROFILE_VERSION,
    stack,
    updated: null,
    scannedAt: null,
    budget: 5,
    // 'unasked' | 'added' | 'declined': the CLAUDE.md import is offered once, ever.
    claudeMdImport: 'unasked',
    habits: [],
  };
}

function newHabit({ id, stack, title, options = [] }) {
  return {
    id,
    stack,
    title,
    options,
    status: 'silent',
    choice: null,
    confidence: 0,
    evidence: { counts: {}, examples: [] },
    history: [],
  };
}

/** What a set of counts says on its own, before any answers. */
function readCounts(habit, counts) {
  const ranked = habit.options
    .map((o) => ({ id: o.id, n: counts[o.id] ?? 0 }))
    .sort((a, b) => b.n - a.n);
  const total = ranked.reduce((sum, r) => sum + r.n, 0);
  const top = ranked[0];
  if (!top || total === 0) return { status: 'silent', choice: null, confidence: 0, total, top: null };

  const share = top.n / total;
  if (total < MIN_EXAMPLES) return { status: 'silent', choice: top.id, confidence: 0.2, total, top };
  if (share >= CONSISTENT_SHARE) {
    // Shrink towards zero for small samples: 3 of 3 is weaker than 30 of 30.
    const confidence = Math.min(MAX_SCAN_CONFIDENCE, round((share * total) / (total + 2)));
    return { status: 'consistent', choice: top.id, confidence, total, top };
  }
  return { status: 'split', choice: top.id, confidence: round(share * 0.5), total, top };
}

/**
 * Fold a scan (see scan-vue.mjs) into the profile. The repo can settle open
 * habits, but never overrides something the developer told us directly; it
 * can only lower confidence when new code keeps going the other way.
 */
export function mergeScan(profile, scan, date, { partial = false } = {}) {
  const next = structuredClone(profile ?? emptyProfile(scan.stack));
  // A second package of another stack (a Node.js server beside a Vue app) joins the profile:
  // the profile keeps its stack, and `stacks` says which folder each stack was scanned in.
  // A habit Claude read (a partial merge) belongs to a stack the profile already has.
  const another = scan.stack && STACK_NAMES[next.stack] && STACK_NAMES[scan.stack] && scan.stack !== next.stack;
  const root = scan.root && scan.root !== '.' ? scan.root : null;
  if (another && !partial) next.stacks = { [next.stack]: '.', ...next.stacks, [scan.stack]: root ?? '.' };
  else if (!another) {
    next.stack = scan.stack ?? next.stack;
    // A package scanned in its own folder (web/, server/): the profile says where.
    if (root && !partial && STACK_NAMES[scan.stack]) next.stacks = { ...next.stacks, [scan.stack]: root };
  }

  for (const found of scan.habits ?? []) {
    let habit = next.habits.find((h) => h.id === found.id);
    if (!habit) {
      habit = newHabit({ ...found, stack: scan.stack });
      next.habits.push(habit);
    }
    const read = readCounts(found, found.counts);
    const previousCounts = habit.evidence.counts;
    habit.evidence = { counts: found.counts, examples: (read.top && found.examples?.[read.top.id]) || [] };

    const toldByDeveloper = habit.status === 'confirmed' || habit.status === 'rejected';
    if (habit.status === 'confirmed') {
      const against = habit.options
        .filter((o) => o.id !== habit.choice)
        .reduce((sum, o) => sum + Math.max(0, (found.counts[o.id] ?? 0) - (previousCounts[o.id] ?? 0)), 0);
      if (against >= 2) {
        habit.confidence = round(Math.max(0, habit.confidence - CODE_CONTRADICTION));
        if (habit.confidence < STILL_CONFIRMED_AFTER_SCAN) habit.status = 'split';
        habit.history.push({
          date,
          feature: null,
          source: 'scan',
          detail: `${against} new files go against "${optionLabel(habit, habit.choice)}"; confidence lowered`,
        });
      }
    }
    // A best guess gives way as soon as the repo itself is consistent.
    const repoSettlesIt = habit.status === 'guessed' && read.status === 'consistent';
    const open = !toldByDeveloper && habit.status !== 'guessed' && habit.status !== 'split';
    const stillSplit = habit.status === 'split' && !habit.history.some((e) => e.source !== 'scan');

    if (repoSettlesIt || open || stillSplit) {
      const changed = habit.status !== read.status || habit.choice !== read.choice;
      Object.assign(habit, { status: read.status, choice: read.choice, confidence: read.confidence });
      if (changed && read.top) {
        habit.history.push({
          date,
          feature: null,
          source: 'scan',
          detail: `${read.top.n} of ${read.total} files use "${optionLabel(habit, read.top.id)}"`,
        });
      }
    }
  }
  next.updated = date;
  // A partial merge (habits Claude read for itself) is not a scan of the repo.
  if (!partial) next.scannedAt = date;
  return next;
}

/** Lower confidence without changing the choice; enough of these reopen the question. */
function demote(habit, by) {
  habit.confidence = round(Math.max(0, habit.confidence - by));
  if (habit.confidence < STILL_CONFIRMED) habit.status = 'split';
}

/** The developer chose `value` (or rated it well). Returns true when it contradicted a confirmed habit. */
function support(habit, value, weight, bonus) {
  if (habit.status === 'confirmed' && habit.choice !== value) {
    demote(habit, CONTRADICTION);
    return true;
  }
  if (habit.status === 'confirmed') {
    habit.confidence = round(Math.min(MAX_CONFIDENCE, habit.confidence + bonus));
  } else {
    habit.confidence = habit.choice === value ? Math.max(habit.confidence, weight) : weight;
    habit.choice = value;
    habit.status = 'confirmed';
  }
  return false;
}

/** The developer rated `value` badly. Returns true when it contradicted a confirmed habit. */
function oppose(habit, value, notMe) {
  if (habit.choice !== null && habit.choice !== value) return false; // a low rating for something we weren't using anyway
  if (habit.status === 'confirmed') {
    demote(habit, notMe ? HARD_CONTRADICTION : CONTRADICTION);
    return true;
  }
  if (notMe) {
    Object.assign(habit, { status: 'rejected', choice: value, confidence: PICK });
  } else {
    Object.assign(habit, { status: 'split', choice: value, confidence: Math.min(habit.confidence, 0.3) });
  }
  return false;
}

function ensureOption(habit, id, label) {
  if (id !== null && !habit.options.some((o) => o.id === id)) habit.options.push({ id, label: label ?? id });
}

function applyOne(habit, answer) {
  const { source, value, label } = answer;
  let contradicted = false;
  let detail;

  if (source === 'own') {
    // The agent may add `value`/`label` after reading the text; until then the choice is "own".
    const id = value ?? 'own';
    ensureOption(habit, id, value ? label : 'Your own version');
    Object.assign(habit, { status: 'confirmed', choice: id, confidence: STRONG });
    detail = answer.text.trim();
  } else if (source === 'review') {
    ensureOption(habit, value, label);
    const kept = habit.choice === value;
    Object.assign(habit, { status: 'confirmed', choice: value, confidence: STRONG });
    detail = answer.detail ?? (kept ? `kept "${optionLabel(habit, value)}"` : `corrected to "${optionLabel(habit, value)}"`);
  } else if (source === 'pick') {
    ensureOption(habit, value, label);
    contradicted = support(habit, value, PICK, AGREE_BONUS);
    // Whether the pick was the pre-selected best guess: "confirmed my guess" and "chose against it" read differently later.
    const guessed = answer.guess?.value;
    detail = `chose "${optionLabel(habit, value)}"${guessed === undefined ? '' : guessed === value ? ' (the best guess)' : ` over the best guess "${optionLabel(habit, guessed)}"`}`;
  } else if (source === 'rate') {
    ensureOption(habit, value, label);
    const { rating } = answer;
    if (rating >= 3) contradicted = support(habit, value, rating === 4 ? PICK : CLOSE, rating === 4 ? AGREE_BONUS : 0);
    else contradicted = oppose(habit, value, rating === 1);
    detail = `rated "${optionLabel(habit, value)}" ${rating} of 4 (${answer.ratingLabel ?? rating})`;
  } else if (source === 'guess') {
    ensureOption(habit, value, label);
    const settled = habit.status === 'confirmed' || habit.status === 'consistent' || habit.status === 'rejected';
    if (!settled) {
      Object.assign(habit, { status: 'guessed', choice: value, confidence: clamp(habit.confidence, 0.3, 0.5) });
    }
    detail = `not answered; went with best guess "${optionLabel(habit, value)}"`;
  } else {
    throw new Error(`answer for "${habit.id}" has unknown source "${source}"`);
  }

  if (contradicted) detail += `; goes against "${optionLabel(habit, habit.choice)}", confidence lowered`;
  // A learn question about a habit the code is mixed on decides new code only.
  if (answer.direction && source !== 'guess') detail += `, for new code; existing code stays as it is`;
  return detail;
}

// --- learning from answers: small, cited edits ---------------------------------
//
// Answers never rewrite the profile wholesale. They are first turned into an
// explicit list of edits, each naming the answer that caused it, and only that
// list is applied. The same list is saved per feature so every change to the
// conventions can be traced back to something the developer did. (The idea of
// changing a learned file only through bounded, attributable edits comes from
// Microsoft's SkillOpt.)

export const EDIT_OPS = ['add', 'replace', 'delete', 'demote'];
const snapshot = (habit) => ({ status: habit.status, choice: habit.choice, confidence: habit.confidence });
const sameState = (a, b) => a.status === b.status && a.choice === b.choice && a.confidence === b.confidence;
// Scorer answers carry the question id; hand-written review corrections may not.
const answerId = (answer, n) => answer.id ?? `${answer.source}-${n + 1}`;

/** Default cap on edits for one feature: one per answer, plus a little room for hand-written ones. */
export const editCap = (result) => (result.answers?.length ?? 0) + 2;

function editOp(before, after) {
  if (after.status === 'rejected') return 'delete';
  if (!before || before.choice === null) return 'add';
  if (before.choice === after.choice && after.confidence < before.confidence) return 'demote';
  return 'replace';
}

/**
 * Work out what a scorer result (or a list of review corrections) should
 * change. Nothing is applied. An answer that changes nothing yields no edit.
 * @returns {{ op, habitId, before, after, reason, sourceAnswerId, title?, option? }[]}
 */
export function planEdits(profile, result, { catalog = {} } = {}) {
  const work = structuredClone(profile ?? emptyProfile());
  const edits = [];
  (result.answers ?? []).forEach((answer, n) => {
    if (!answer.habitId) throw new Error('every answer needs a habitId');
    // In learn nothing is built, so nothing needs a guess: a question left unanswered stays open.
    if (result.mode === 'learn' && answer.source === 'guess') return;
    let habit = work.habits.find((h) => h.id === answer.habitId);
    const isNew = !habit;
    if (isNew) {
      // A habit the scan does not count: take its title and options from the catalog when it is there.
      const known = catalog[answer.habitId];
      habit = newHabit({ id: answer.habitId, stack: work.stack, title: known?.title ?? answer.trait ?? answer.habitId, options: structuredClone(known?.options ?? []) });
      work.habits.push(habit);
    }
    const before = isNew ? null : snapshot(habit);
    const knownOptions = habit.options.length;
    const reason = applyOne(habit, answer);
    const after = snapshot(habit);
    if (before && sameState(before, after)) return;

    const edit = { op: editOp(before, after), habitId: habit.id, before, after, reason, sourceAnswerId: answerId(answer, n) };
    if (isNew) edit.title = habit.title;
    if (isNew && habit.options.length) edit.options = habit.options;
    else if (habit.options.length > knownOptions) edit.option = habit.options[habit.options.length - 1];
    edits.push(edit);
  });
  return edits;
}

/**
 * Apply a list of edits. Every edit must name an answer in `result`, describe
 * the habit as it currently is, and the list must fit under the cap; otherwise
 * nothing is applied and an error says why. Returns a new profile.
 */
export function applyEdits(profile, edits, result, { date, feature = result.feature ?? null, cap = editCap(result) } = {}) {
  if (edits.length > cap) {
    throw new Error(`${edits.length} edits is over the cap of ${cap} for one feature; keep the ones the answers support most directly`);
  }
  const answers = new Map((result.answers ?? []).map((a, n) => [answerId(a, n), a]));
  const next = structuredClone(profile ?? emptyProfile());

  edits.forEach((edit, i) => {
    const at = `edit ${i + 1} (${edit.habitId ?? 'no habitId'})`;
    if (!EDIT_OPS.includes(edit.op)) throw new Error(`${at}: op must be one of ${EDIT_OPS.join(', ')}`);
    if (!edit.habitId || !edit.after) throw new Error(`${at}: habitId and after are required`);
    const cause = answers.get(edit.sourceAnswerId);
    if (!cause) throw new Error(`${at}: rejected, it does not cite an answer or review correction (sourceAnswerId "${edit.sourceAnswerId ?? ''}")`);
    if (!edit.reason?.trim()) throw new Error(`${at}: rejected, it has no reason`);
    if (!STATUSES.includes(edit.after.status)) throw new Error(`${at}: after.status "${edit.after.status}" is not a status`);

    let habit = next.habits.find((h) => h.id === edit.habitId);
    if (!habit) {
      habit = newHabit({ id: edit.habitId, stack: next.stack, title: edit.title ?? cause.trait ?? edit.habitId, options: structuredClone(edit.options ?? []) });
      next.habits.push(habit);
    } else if (edit.before && !sameState(edit.before, snapshot(habit))) {
      throw new Error(`${at}: "before" does not match the profile; the edit was made against an older version`);
    }
    if (edit.op === 'demote' && (edit.after.choice !== habit.choice || edit.after.confidence >= habit.confidence)) {
      throw new Error(`${at}: a demote keeps the choice and lowers confidence`);
    }
    if (edit.option) ensureOption(habit, edit.option.id, edit.option.label);
    Object.assign(habit, edit.after);
    // A review keeps what it replaced, so `show` can say "changed from X, which you had chosen" rather than "corrected a guess".
    const was = cause.source === 'review' && edit.before ? { was: { status: edit.before.status, choice: edit.before.choice } } : {};
    habit.history.push({ date, feature, source: cause.source, detail: edit.reason, ...was, ...(cause.direction && cause.source !== 'guess' ? { direction: true } : {}) });
  });

  next.updated = date;
  return next;
}

/** Plan and apply in one step. @returns {{ profile, edits }} */
export function applyAnswers(profile, result, options = {}) {
  const edits = planEdits(profile, result);
  return { profile: applyEdits(profile, edits, result, options), edits };
}

/** "What I learned this time": one plain line per edit, for the end-of-feature summary. */
export function learnedLines(edits, profile) {
  return edits.map((edit) => {
    const habit = profile.habits.find((h) => h.id === edit.habitId);
    const rule = ruleText(habit).replace(/\.$/, '');
    const said = rule[0].toLowerCase() + rule.slice(1);
    if (edit.op === 'delete') return `Dropped: ${habit.title.toLowerCase()}, not "${optionLabel(habit, edit.after.choice)}".`;
    if (edit.op === 'demote') return `Less sure: ${said}. Your last answer went the other way.`;
    if (edit.after.status === 'guessed') return `Best guess for now: ${said}. Not confirmed.`;
    if (edit.after.status === 'split') return `Still open: ${habit.title.toLowerCase()}.`;
    return `Now sure: ${said}.`;
  });
}

// --- conventions.md ---------------------------------------------------------

// Said in conventions.md when the code settles nothing yet.
const NOTHING_SETTLED = 'The code does not show one clear way for any habit yet, so there is nothing to follow from it. The developer can settle them with /codeprint:codeprint learn; otherwise codeprint asks when a feature touches them.';

const MAX_EXAMPLE_LINES = 30; // examples should be far shorter; this only stops a runaway
const level = (c) => (c >= 0.8 ? 'high' : c >= 0.55 ? 'medium' : 'low');
const exampleCount = (habit) => Object.values(habit.evidence.counts).reduce((a, b) => a + b, 0);
const lastAnswer = (habit) => [...habit.history].reverse().find((e) => e.source !== 'scan');

function ruleText(habit) {
  const option = habit.options.find((o) => o.id === habit.choice);
  if (option?.rule) return option.rule;
  return `${habit.title}: ${option?.label ?? habit.choice}.`;
}

/** Reopened by a team merge (merge-profiles.mjs), and not answered since. */
const reopenedByMerge = (habit) => habit.history.at(-1)?.source === 'merge';

function basis(habit) {
  if (habit.status === 'consistent') {
    return `from your code, ${habit.evidence.counts[habit.choice] ?? 0} of ${exampleCount(habit)} files`;
  }
  if (habit.status === 'confirmed') {
    if (!lastAnswer(habit)?.direction) return 'confirmed by you';
    // "Mixed" only when the code shows more than one way; a review of a habit with one old example is not mixed.
    const shown = Object.values(habit.evidence.counts).filter((n) => n > 0).length;
    return shown > 1 ? 'confirmed by you for new code; existing code is mixed and stays as it is' : 'confirmed by you for new code; existing code stays as it is';
  }
  if (habit.status === 'split') return reopenedByMerge(habit) ? 'two branches answered this differently; ask again' : 'your code is mixed';
  return 'best guess, not confirmed';
}

function exampleBlock(habit) {
  const own = habit.choice === 'own' ? lastAnswer(habit) : null;
  const example = habit.example ?? (own?.source === 'own' ? { code: own.detail, lang: '' } : null);
  if (example?.code) {
    const lines = example.code.trimEnd().split('\n');
    const shown = lines.length > MAX_EXAMPLE_LINES ? [...lines.slice(0, MAX_EXAMPLE_LINES), '...'] : lines;
    const intro = example.file ? [`  From \`${example.file}\`:`, ''] : [];
    return [...intro, `  \`\`\`${example.lang ?? ''}`, ...shown.map((l) => `  ${l}`.trimEnd()), '  ```'];
  }
  const file = habit.evidence.examples[0];
  return file ? [`  See \`${file}\`.`] : [];
}

// The stacks codeprint knows, by the prefix of a habit id: their names, and what the A line counts.
export const STACK_NAMES = { vue: 'Vue 3', node: 'Node.js' };
const STACK_UNITS = { vue: { key: 'vue', word: 'component' }, node: { key: 'handlers', word: 'route file', omitWhenZero: true } };

/** "Node.js (server/): " before a rule, only when the profile holds more than one stack. */
function stackLabel(profile, habit) {
  const stacks = profile?.stacks ?? {};
  if (Object.keys(stacks).length < 2) return '';
  const stack = habit.id.split('.')[0];
  if (!STACK_NAMES[stack]) return '';
  const dir = String(stacks[stack] ?? '.').replace(/^\.\/?/, '').replace(/\/$/, '');
  return `${STACK_NAMES[stack]}${dir ? ` (${dir}/)` : ''}: `;
}

function ruleLines(habit, profile) {
  return [`- **${stackLabel(profile, habit)}${ruleText(habit)}** (${basis(habit)}; ${level(habit.confidence)} confidence)`, ...exampleBlock(habit), ''];
}

/**
 * The text of .codeprint/conventions.md. Deterministic: the three sections are
 * always present and rules are ordered by habit id, so the diff between two
 * features shows only the rules that were edited.
 */
export function renderConventions(profile) {
  const byId = [...profile.habits].filter((h) => h.choice !== null).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const section = (title, intro, habits, lines) => [
    `## ${title}`,
    '',
    intro,
    '',
    ...(habits.length ? habits.flatMap(lines) : ['None yet.', '']),
  ];

  const rules = byId.filter((h) => h.status === 'consistent' || h.status === 'confirmed');
  const out = [
    '# Code conventions',
    '',
    '<!-- Generated by codeprint from .codeprint/profile.json. Do not edit by hand: run /codeprint:codeprint review to change a rule. -->',
    '',
    ...(rules.length
      ? section('Rules', 'How code is written in this repo. Follow these.', rules, (h) => ruleLines(h, profile))
      : ['## Rules', '', 'How code is written in this repo. Follow these.', '', `None yet. ${NOTHING_SETTLED}`, '']),
    ...section(
      'Tentative',
      'Best guesses the developer has not confirmed. Follow them, but do not treat them as settled.',
      byId.filter((h) => h.status === 'guessed' || h.status === 'split'),
      (h) => ruleLines(h, profile),
    ),
    ...section(
      'Avoid',
      'Things the developer said are not their style.',
      byId.filter((h) => h.status === 'rejected'),
      (h) => [`- **${stackLabel(profile, h)}${h.title}: not "${optionLabel(h, h.choice)}".**`, ''],
    ),
  ];
  return `${out.join('\n').trimEnd()}\n`;
}

// --- "Your style so far" (side panel in the question UI) --------------------

const GROUP = { consistent: 'known', confirmed: 'confirmed', rejected: 'confirmed' };
const ANSWERED_AS = { pick: 'you chose this', rate: 'you rated this', own: 'you wrote this', review: 'you set this in review' };
const BY_ANSWER = ['pick', 'rate', 'own', 'review'];

/** What a habit was before a review changed it: recorded on the entry since 0.5.2, read back from history before that. */
function beforeReview(habit, index) {
  const entry = habit.history[index];
  if (entry.was) return { source: entry.was.status === 'guessed' ? 'guess' : entry.was.status === 'confirmed' ? 'answer' : 'code', choice: entry.was.choice };
  const earlier = habit.history.slice(0, index).reverse().find((e) => e.source !== 'scan');
  const quoted = (e) => e?.detail?.match(/"([^"]+)"/)?.[1] ?? null;
  const byLabel = (label) => habit.options.find((o) => o.label === label)?.id ?? label;
  if (earlier) return { source: earlier.source === 'guess' ? 'guess' : 'answer', choice: quoted(earlier) && byLabel(quoted(earlier)) };
  const scan = habit.history.slice(0, index).reverse().find((e) => e.source === 'scan');
  return scan ? { source: 'code', choice: quoted(scan) && byLabel(quoted(scan)) } : null;
}

/**
 * How the developer settled a confirmed habit, in plain words, without overstating it:
 * a pick of the pre-selected guess is "you confirmed my best guess", not "you chose";
 * a review that changed an answer the developer gave is "you changed your earlier answer",
 * not "you corrected my guess".
 */
export function answeredAs(habit) {
  const index = habit.history.map((e) => BY_ANSWER.includes(e.source)).lastIndexOf(true);
  const entry = habit.history[index];
  if (!entry) return 'confirmed by you';
  const forNew = entry.direction ? ' for new code' : '';
  if (entry.source === 'pick') {
    if (/\(the best guess\)/.test(entry.detail)) return `you confirmed my best guess${forNew}`;
    if (/over the best guess/.test(entry.detail)) return `you chose this over my best guess${forNew}`;
    return `you chose this${forNew}`;
  }
  if (entry.source !== 'review') return ANSWERED_AS[entry.source];
  const before = beforeReview(habit, index);
  if (!before || before.choice === habit.choice) return 'you confirmed this in review';
  const from = before.choice ? `"${optionLabel(habit, before.choice)}"` : 'the earlier rule';
  if (before.source === 'guess') return `you corrected my best guess, ${from}, in review`;
  if (before.source === 'answer') return `you changed this in review; you had chosen ${from} before`;
  return `you changed this in review; your code shows ${from}`;
}

function evidenceText(habit) {
  const n = exampleCount(habit);
  const counts = Object.values(habit.evidence.counts).sort((a, b) => b - a);
  switch (habit.status) {
    case 'consistent':
      return `${counts[0]} of ${n} files`;
    case 'split':
      if (reopenedByMerge(habit)) return 'two branches answered this differently';
      return n ? `${counts.filter((c) => c > 0).join(' vs ')} files` : 'answers so far disagree';
    case 'silent':
      return n ? `only ${n} example${n === 1 ? '' : 's'}` : 'no examples yet';
    case 'confirmed':
      return answeredAs(habit);
    case 'rejected':
      return 'you said this is not you';
    default:
      return 'best guess, not confirmed';
  }
}

/** A flat, display-ready list for the UI. */
export function styleSummary(profile) {
  return profile.habits.map((habit) => ({
    habitId: habit.id,
    title: habit.title,
    group: GROUP[habit.status] ?? 'guessing',
    choice: habit.choice === null ? null : `${habit.status === 'rejected' ? 'Not: ' : ''}${optionLabel(habit, habit.choice)}`,
    confidence: habit.confidence,
    evidence: evidenceText(habit),
  }));
}

// --- Stage lines: the same A · B · C · D the README and the question page use ----

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * "A · Read — 74 files, 22 components: 13 habits settled, 2 mixed, 5 with too few examples".
 * With a scan per package: "A · Read — 120 files, 22 components, 14 route files: ...".
 */
export function readStageLine(profile, scanOrScans) {
  const scans = Array.isArray(scanOrScans) ? scanOrScans : [scanOrScans];
  const ids = new Set(scans.flatMap((scan) => (scan.habits ?? []).map((h) => h.id)));
  const habits = profile.habits.filter((h) => ids.has(h.id));
  const settled = habits.filter((h) => h.status === 'consistent' || h.status === 'confirmed').length;
  const mixed = habits.filter((h) => h.status === 'split').length;
  const none = habits.filter((h) => h.status === 'silent').length;
  const counted = scans.filter((scan) => scan.files);
  const units = counted.map((scan) => {
    const unit = STACK_UNITS[scan.stack] ?? STACK_UNITS.vue;
    const n = scan.files[unit.key] ?? 0;
    return n === 0 && unit.omitWhenZero ? '' : `, ${plural(n, unit.word)}`;
  }).join('');
  const truncated = counted.filter((scan) => scan.files.truncated);
  const spread = truncated.length ? ` (a spread of ${truncated.length === 1 && counted.length === 1 ? truncated[0].files.sampledFrom ?? 'more' : counted.reduce((n, scan) => n + (scan.files.sampledFrom ?? scan.files.scanned), 0)})` : '';
  const files = counted.length ? `${plural(counted.reduce((n, scan) => n + scan.files.scanned, 0), 'file')}${spread}${units}: ` : '';
  return `A · Read — ${files}${plural(settled, 'habit')} settled, ${mixed} mixed, ${none} with too few examples`;
}

/** The A line when no scan is needed: "A · Read — using what I learned on 2026-12-04: 24 settled (18 from your code, 6 you confirmed), 0 mixed, 1 with too few examples" */
export function knownStageLine(profile) {
  const n = (status) => profile.habits.filter((h) => h.status === status).length;
  const fromCode = n('consistent');
  const told = n('confirmed');
  const guesses = n('guessed');
  return `A · Read — using what I learned on ${profile.scannedAt ?? profile.updated ?? 'an earlier run'}: ${fromCode + told} settled (${fromCode} from your code, ${told} you confirmed), ${n('split')} mixed, ${n('silent')} with too few examples${guesses ? `, ${guesses} still a guess` : ''}`;
}

/** The D line after a feature that asked nothing: what conventions.md now holds. */
export function nothingAskedStageLine(profile) {
  const { rules, tentative } = conventionsCounts(profile);
  return `D · Remember — no questions this time; ${plural(rules, 'rule')}${tentative ? ` and ${tentative} tentative` : ''} in .codeprint/conventions.md`;
}

/** "D · Remember — 2 confirmed, 1 still a guess; see .codeprint/conventions.md" */
export function rememberStageLine(result) {
  const answers = result.answers ?? [];
  const confirmed = answers.filter((a) => ['pick', 'own', 'review'].includes(a.source) || (a.source === 'rate' && a.rating >= 3)).length;
  const ruledOut = answers.filter((a) => a.source === 'rate' && a.rating <= 2).length;
  const guessed = answers.filter((a) => a.source === 'guess').length;
  const parts = [`${confirmed} confirmed`, ...(ruledOut ? [`${ruledOut} ruled out`] : []), result.mode === 'learn' ? `${guessed} left open` : `${guessed} still a guess`];
  return `D · Remember — ${parts.join(', ')}; see .codeprint/conventions.md`;
}

/** "16 rules, 3 tentative": what a rendered conventions.md holds. */
export function conventionsCounts(profile) {
  const known = profile.habits.filter((h) => h.choice !== null);
  return {
    rules: known.filter((h) => h.status === 'consistent' || h.status === 'confirmed').length,
    tentative: known.filter((h) => h.status === 'guessed' || h.status === 'split').length,
    avoid: known.filter((h) => h.status === 'rejected').length,
  };
}

const OPEN_STATUSES = ['split', 'silent', 'guessed', 'rejected'];

/**
 * The one line a scan ends with when habits are still open, so the wording is fixed.
 * `isOpen` lets the caller leave out habits that cannot come up in this repo.
 * Returns null when nothing is open.
 */
export function scanHint(profile, { isOpen = () => true } = {}) {
  const open = profile.habits.filter((h) => OPEN_STATUSES.includes(h.status) && isOpen(h));
  if (!open.length) return null;
  const n = (status) => open.filter((h) => h.status === status).length;
  const parts = [
    n('split') && `${n('split')} mixed`,
    n('silent') && `${n('silent')} with too few examples`,
    n('guessed') && `${n('guessed')} still a guess`,
    n('rejected') && `${n('rejected')} with an option ruled out`,
  ].filter(Boolean);
  const asked = Math.min(open.length, 15);
  const time = answerTime(asked);
  return `${plural(open.length, 'habit')} ${open.length === 1 ? 'is' : 'are'} still open (${parts.join(', ')}). To settle ${open.length === 1 ? 'it' : 'them'} now, run /codeprint:codeprint learn (${time}); otherwise codeprint asks when a feature touches ${open.length === 1 ? 'it' : 'them'}.`;
}

// --- A plain overview, for Claude and for `/codeprint:codeprint profile` ----

const OVERVIEW_GROUPS = [
  ['consistent', 'Your code answers these. Follow them; never ask.'],
  ['confirmed', 'You told me these. Follow them; never ask.'],
  ['split', 'Your code does both. Ask only if the feature touches it.'],
  ['silent', 'Too few examples to tell. Ask only if the feature touches it.'],
  ['guessed', 'Best guesses, not confirmed. May be asked in a later feature.'],
  ['rejected', 'You said this is not you. Avoid it.'],
];

/** Every habit in one line, grouped by status, with the id Claude needs for a question. */
export function profileOverview(profile) {
  const out = [];
  for (const [status, heading] of OVERVIEW_GROUPS) {
    const habits = profile.habits.filter((h) => h.status === status).sort((a, b) => (a.id < b.id ? -1 : 1));
    if (!habits.length) continue;
    out.push(heading);
    for (const h of habits) {
      const counts = Object.entries(h.evidence.counts).filter(([, n]) => n > 0).map(([id, n]) => `${id} ${n}`).join(', ');
      const choice = h.choice === null ? 'no leaning yet' : optionLabel(h, h.choice);
      const evidence = counts && (status === 'split' || status === 'silent') ? `files: ${counts}` : evidenceText(h);
      // The ids are what a question's habitId and option values must use.
      out.push(`- ${h.title}: ${status === 'rejected' ? `not "${choice}"` : choice} (${evidence}) [${h.id}: ${h.options.map((o) => o.id).join(' | ')}]`);
    }
    out.push('');
  }
  return out.length ? out.join('\n') : 'Nothing known yet.\n';
}
