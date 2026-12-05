// Three-way merge of .codeprint/profile.json, for teams: two people answer
// questions on two branches, and git has to put the profiles back together.
// Pure functions, no Node imports.
//
// The rules, per habit:
// - changed on one side only: take that side.
// - changed on both: history is the base history plus both sides' new entries,
//   in date order. The rest comes from the side that knows more (a confirmed or
//   rejected habit beats a scan result, which beats a guess or an open habit; at
//   the same level, the higher confidence).
// - both sides answered it (a person confirmed or rejected), differently: that
//   is a real disagreement. A scan never outvotes an answer, as in mergeScan. Neither
//   answer wins silently: the habit goes back to "mixed" (split), keeps the most
//   recent choice as its leaning, and is asked again the next time a feature
//   touches it. A `merge` entry in its history says what the two answers were.

const LEVEL = { confirmed: 3, rejected: 3, consistent: 2, guessed: 1, split: 1, silent: 0 };
const ANSWERED = 3; // confirmed or rejected: a person said so
const REOPENED_CONFIDENCE = 0.5;

/** Two answers that cannot both stand: confirmed A vs confirmed B, or confirmed A vs "not A". */
const clash = (x, y) => {
  if (x.status === 'confirmed' && y.status === 'confirmed') return x.choice !== y.choice;
  if (x.status === 'rejected' && y.status === 'rejected') return false;
  return x.choice === y.choice;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const latest = (habit) => habit.history.reduce((d, e) => (e.date && e.date > d ? e.date : d), '');
const maxDate = (...dates) => dates.filter(Boolean).sort().at(-1) ?? null;
const label = (habit, id) => habit.options.find((o) => o.id === id)?.label ?? id;

/** Base entries, then the entries each side added, in date order (stable: ours first on the same day). */
function mergeHistory(base, ours, theirs) {
  const seen = new Set(base.map((e) => JSON.stringify(e)));
  const added = [];
  for (const e of [...ours, ...theirs]) {
    const key = JSON.stringify(e);
    if (seen.has(key)) continue;
    seen.add(key);
    added.push(e);
  }
  added.sort((a, b) => ((a.date ?? '') < (b.date ?? '') ? -1 : (a.date ?? '') > (b.date ?? '') ? 1 : 0));
  return [...base, ...added];
}

function unionOptions(first, second) {
  const out = [...first];
  for (const o of second) if (!out.some((x) => x.id === o.id)) out.push(o);
  return out;
}

function mergeHabit(base, ours, theirs, date) {
  if (same(ours, theirs) || same(theirs, base)) return { habit: ours };
  if (same(ours, base)) return { habit: theirs };

  const history = mergeHistory(base?.history ?? [], ours.history, theirs.history);
  const lo = LEVEL[ours.status] ?? 0;
  const lt = LEVEL[theirs.status] ?? 0;
  const disagree = lo === ANSWERED && lt === ANSWERED && clash(ours, theirs);

  if (!disagree) {
    // Same level: a choice ("use B") says more than a "not A"; then the higher confidence.
    const says = (h) => (h.status === 'confirmed' ? 1 : 0);
    const oursWins = lo !== lt ? lo > lt : says(ours) !== says(theirs) ? says(ours) > says(theirs) : ours.confidence >= theirs.confidence;
    const [win, lose] = oursWins ? [ours, theirs] : [theirs, ours];
    // The newer scan's counts, whichever side won: an answer settles the choice, not what the code shows.
    const evidence = same(lose.evidence, base?.evidence) ? win.evidence : lose.evidence;
    return { habit: { ...win, options: unionOptions(win.options, lose.options), evidence, history } };
  }

  const oursNewer = latest(ours) >= latest(theirs);
  const [win, lose] = oursNewer ? [ours, theirs] : [theirs, ours];
  const options = unionOptions(win.options, lose.options);
  const merged = { ...win, options, status: 'split', confidence: Math.min(win.confidence, REOPENED_CONFIDENCE) };
  const detail = `two branches settled this differently: "${label(merged, ours.choice)}" and "${label(merged, theirs.choice)}"; asked again the next time a feature touches it`;
  merged.history = [...history, { date, feature: null, source: 'merge', detail }];
  return {
    habit: merged,
    disagreement: { id: ours.id, title: ours.title, ours: label(merged, ours.choice), theirs: label(merged, theirs.choice), leaning: label(merged, win.choice) },
  };
}

/** One top-level field: the side that changed it, else ours. */
const pick = (base, ours, theirs, key) => (same(ours[key], base?.[key]) ? theirs[key] : ours[key]);

/**
 * Merge two profiles that both came from `base` (null when the file was added on both
 * branches). Returns { profile, disagreements }.
 */
export function mergeProfiles(base, ours, theirs, { date }) {
  const byId = (p) => new Map((p?.habits ?? []).map((h) => [h.id, h]));
  const b = byId(base);
  const o = byId(ours);
  const t = byId(theirs);
  const ids = [...o.keys(), ...[...t.keys()].filter((id) => !o.has(id))];

  const habits = [];
  const disagreements = [];
  for (const id of ids) {
    const bh = b.get(id) ?? null;
    const oh = o.get(id);
    const th = t.get(id);
    // Removed on one side and untouched on the other: removed.
    if (!oh) {
      if (!bh || !same(th, bh)) habits.push(th);
      continue;
    }
    if (!th) {
      if (!bh || !same(oh, bh)) habits.push(oh);
      continue;
    }
    const r = mergeHabit(bh, oh, th, date);
    habits.push(r.habit);
    if (r.disagreement) disagreements.push(r.disagreement);
  }

  const claude = [ours.claudeMdImport, theirs.claudeMdImport];
  // A package of another stack scanned on either branch stays in the profile.
  const stacks = ours.stacks || theirs.stacks ? { ...theirs.stacks, ...ours.stacks } : null;
  const profile = {
    ...ours,
    version: Math.max(ours.version ?? 1, theirs.version ?? 1),
    updated: maxDate(ours.updated, theirs.updated),
    scannedAt: maxDate(ours.scannedAt, theirs.scannedAt),
    budget: pick(base, ours, theirs, 'budget'),
    claudeMdImport: claude.includes('added') ? 'added' : pick(base, ours, theirs, 'claudeMdImport'),
    ...(stacks ? { stacks } : {}),
    habits,
  };
  return { profile, disagreements };
}

export function disagreementLines(disagreements) {
  return disagreements.map((d) => `- ${d.title}: one branch chose "${d.ours}", the other "${d.theirs}". Kept "${d.leaning}" as a tentative rule; codeprint asks again the next time a feature touches it.`);
}
