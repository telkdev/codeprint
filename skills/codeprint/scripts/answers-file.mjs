// Answers that come from a file instead of a person at the question page:
// the terminal fallback, scripted runs, and runs where nobody can answer.
//
// The file maps a question id or a habit id to an answer:
//
//   {
//     "q1": "B",                                  pick by letter (A, B, C)
//     "vue.handler-naming": "on",                 pick by option value (or label)
//     "q3": 0,                                    pick by index; for a rate question, 1-4 is the rating
//     "q4": { "rate": 3 },                        rate the single candidate 1-4
//     "q5": { "own": "function onDismiss() {}" }, the developer's own version
//     "q6": "guess",                              leave it to the best guess
//     "q7": "accept",                             pick the pre-selected best guess, as a person pressing it does
//     "*": "accept"                               for every question not named: what a developer who mostly agrees does
//   }
//
// It may also be wrapped as { "answers": { ... } }. Question ids win over habit
// ids. Anything missing or unusable falls back to the best guess, with a warning,
// so a run can always proceed.

const LETTERS = ['a', 'b', 'c'];
const isText = (v) => typeof v === 'string' && v.trim().length > 0;

function optionIndex(q, wanted) {
  if (Number.isInteger(wanted)) return q.options[wanted] ? wanted : -1;
  if (!isText(wanted)) return -1;
  const w = wanted.trim().toLowerCase();
  if (w.length === 1 && LETTERS.includes(w)) return q.options[LETTERS.indexOf(w)] ? LETTERS.indexOf(w) : -1;
  return q.options.findIndex((o) => [o.value, o.label].some((v) => typeof v === 'string' && v.trim().toLowerCase() === w));
}

/** One spec entry to the raw answer the page would have sent, or null for "use the guess". */
function toRaw(q, spec) {
  if (spec === undefined || spec === null || spec === 'guess') return { raw: null };
  // Pressing the option that is already selected: a real answer, not a skip.
  if (spec === 'accept') {
    if (q.kind === 'rate') return { raw: { source: 'rate', rating: 4 } };
    return Number.isInteger(q.guess) && q.options[q.guess] ? { raw: { source: 'pick', choice: q.guess } } : { problem: 'has no best guess to accept' };
  }
  if (typeof spec === 'object' && !Array.isArray(spec)) {
    if (isText(spec.own)) return { raw: { source: 'own', text: spec.own } };
    if (spec.rate !== undefined) {
      if (q.kind !== 'rate') return { problem: 'is a rating, but this is a pick question' };
      return Number.isInteger(spec.rate) && spec.rate >= 1 && spec.rate <= 4 ? { raw: { source: 'rate', rating: spec.rate } } : { problem: 'rate must be 1 to 4' };
    }
    if (spec.pick !== undefined) return toRaw(q, spec.pick);
    return { problem: 'expects "own", "rate" or "pick"' };
  }
  if (q.kind === 'rate') {
    if (Number.isInteger(spec) && spec >= 1 && spec <= 4) return { raw: { source: 'rate', rating: spec } };
    // Naming the single candidate means "That's me".
    if (optionIndex(q, spec) === 0) return { raw: { source: 'rate', rating: 4 } };
    return { problem: 'a rate question takes 1-4 or { "rate": n }' };
  }
  const index = optionIndex(q, spec);
  return index >= 0 ? { raw: { source: 'pick', choice: index } } : { problem: `"${spec}" is not one of its options` };
}

/**
 * Turn an answers file into the raw answers buildResult() takes.
 * @param {object} batch  a validated batch
 * @param {object} file   the parsed answers file
 * @returns {{ raw: Record<string, object>, warnings: string[], answered: number }}
 */
export function answersFromFile(batch, file) {
  const warnings = [];
  if (!file || typeof file !== 'object' || Array.isArray(file)) {
    return { raw: {}, warnings: ['the answers file is not a JSON object; every question takes its best guess'], answered: 0 };
  }
  const specs = file.answers && typeof file.answers === 'object' && !Array.isArray(file.answers) ? file.answers : file;
  const known = new Set(batch.questions.flatMap((q) => [q.id, q.habitId]));
  for (const key of Object.keys(specs)) {
    if (!known.has(key) && key !== 'answers' && key !== '*') warnings.push(`"${key}" matches no question or habit in this batch; ignored`);
  }
  const raw = {};
  for (const q of batch.questions) {
    const key = q.id in specs ? q.id : q.habitId in specs ? q.habitId : '*' in specs ? '*' : null;
    const { raw: answer, problem } = toRaw(q, key === null ? undefined : specs[key]);
    if (problem) warnings.push(`${q.id} (${q.habitId}): ${problem}; using the best guess`);
    if (answer) raw[q.id] = answer;
  }
  return { raw, warnings, answered: Object.keys(raw).length };
}
