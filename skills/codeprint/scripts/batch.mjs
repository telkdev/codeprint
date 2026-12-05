// The question batch: its shape, validation, and how raw answers become the
// result Claude reads. Pure functions with no Node imports, so the browser
// demo can inline this file unchanged.

export const DEFAULT_BUDGET = 5;
export const MAX_BUDGET = 10;
export const RATINGS = { 1: 'Not me', 2: 'Off', 3: 'Close', 4: "That's me" };
export const LANGS = ['vue', 'ts', 'js', 'html', 'css', 'text'];
// `learn` asks in rounds, before anything is built: at most this many questions a round, and rounds.
export const LEARN_LIMITS = { questions: 5, rounds: 3 };
// Where a learn question's code comes from: a file in the developer's repo and its lines.
const EXCERPT_FROM = /^[^\s:]+:\d+-\d+$/;

// Options should be real code for the feature, short enough to compare at a glance.
const MIN_LINES = 5;
const MAX_LINES = 25;
// Below this, an option is a snippet, not the code about to be written.
const HARD_MIN_LINES = 4;
// Above this share of differing lines, two options are not "the same code with one thing changed".
export const MAX_DIFFERING_SHARE = 0.75;
// Habits whose options reshape the whole snippet: a setup store and an option store share almost
// no lines, and that is still one difference. For these the options only have to share something
// (the same names, the same first line), which still catches two unrelated pieces of code.
export const WHOLE_SHAPE = new Set([
  'vue.component-api', 'vue.store-style', 'vue.composable-state', 'vue.state-library', 'vue.test-library', 'vue.fetch-location', 'vue.composable-extraction', 'vue.folder-layout',
  'node.handler-shape', 'node.dependency-passing', 'node.error-signalling', 'node.folder-layout', 'node.data-access', 'node.validation', 'node.module-system', 'node.test-runner', 'node.test-doubles',
]);

/**
 * How much two or three options differ, line by line (trimmed). A line differs when
 * some other option does not have it. Same rule as the marked lines on the page.
 * @returns {{ differing: number, lines: number, share: number }}
 */
export function optionDifference(codes) {
  const lists = codes.map((code) => code.trimEnd().split('\n').map((l) => l.trim()).filter(Boolean));
  const sets = lists.map((list) => new Set(list));
  let differing = 0;
  lists.forEach((list, i) => list.forEach((line) => {
    if (sets.some((set, j) => j !== i && !set.has(line))) differing += 1;
  }));
  const lines = lists.reduce((sum, list) => sum + list.length, 0);
  return { differing, lines, share: lines ? differing / lines : 0 };
}
const MAX_OWN_LENGTH = 20000;

const isText = (v) => typeof v === 'string' && v.trim().length > 0;

/**
 * Check a batch before it is shown to anyone.
 * Errors make the batch unusable; warnings are style problems worth fixing.
 * @returns {{ ok: boolean, errors: string[], warnings: string[] }}
 */
export function validateBatch(batch) {
  const errors = [];
  const warnings = [];
  const fail = (msg) => errors.push(msg);

  if (!batch || typeof batch !== 'object' || Array.isArray(batch)) {
    return { ok: false, errors: ['batch must be a JSON object'], warnings };
  }
  if (!isText(batch.feature)) fail('feature: required, a short name for what is being built');
  const mode = batch.mode ?? 'feature';
  if (mode !== 'feature' && mode !== 'learn') fail('mode: must be "feature" or "learn"');
  const learn = mode === 'learn';
  if (learn && !(Number.isInteger(batch.round) && batch.round >= 1 && batch.round <= LEARN_LIMITS.rounds)) {
    fail(`round: a learn batch needs its round, 1 to ${LEARN_LIMITS.rounds}`);
  }
  if (!learn && batch.round !== undefined) fail('round: only a learn batch has rounds');

  const budget = batch.budget ?? DEFAULT_BUDGET;
  if (!Number.isInteger(budget) || budget < 1 || budget > MAX_BUDGET) {
    fail(`budget: must be a whole number from 1 to ${MAX_BUDGET}`);
  }

  if (!Array.isArray(batch.questions) || batch.questions.length === 0) {
    fail('questions: required, at least one question');
    return { ok: false, errors, warnings };
  }
  if (Number.isInteger(budget) && batch.questions.length > budget) {
    fail(`questions: ${batch.questions.length} questions is over the budget of ${budget}; drop the ones that change the code least`);
  }
  if (learn && batch.questions.length > LEARN_LIMITS.questions) {
    fail(`questions: a learn round asks at most ${LEARN_LIMITS.questions}; keep the rest for the next round`);
  }

  const seen = new Set();
  batch.questions.forEach((q, i) => {
    const at = `questions[${i}]`;
    if (!q || typeof q !== 'object') return fail(`${at}: must be an object`);
    if (!isText(q.id)) fail(`${at}.id: required`);
    else if (seen.has(q.id)) fail(`${at}.id: "${q.id}" is used twice`);
    else seen.add(q.id);

    for (const field of ['habitId', 'title', 'why', 'affects', 'traitRevealed']) {
      if (!isText(q[field])) fail(`${at}.${field}: required, plain text`);
    }
    if (learn && !(typeof q.excerptFrom === 'string' && EXCERPT_FROM.test(q.excerptFrom))) {
      fail(`${at}.excerptFrom: a learn question shows the developer's own code; say where it is from, as path:from-to`);
    }
    if (q.direction !== undefined && typeof q.direction !== 'boolean') fail(`${at}.direction: must be true or false`);
    if (!learn && q.direction) fail(`${at}.direction: only a learn question sets the direction for new code`);
    if (q.kind !== 'pick' && q.kind !== 'rate') {
      fail(`${at}.kind: must be "pick" or "rate"`);
      return;
    }

    const options = Array.isArray(q.options) ? q.options : [];
    if (q.kind === 'pick' && (options.length < 2 || options.length > 3)) {
      fail(`${at}.options: a "pick" question needs 2 or 3 options`);
    }
    if (q.kind === 'rate' && options.length !== 1) {
      fail(`${at}.options: a "rate" question needs exactly 1 option`);
    }
    options.forEach((o, j) => {
      const oat = `${at}.options[${j}]`;
      if (!o || typeof o !== 'object') return fail(`${oat}: must be an object`);
      if (!isText(o.label)) fail(`${oat}.label: required`);
      if (!isText(o.code)) fail(`${oat}.code: required, the real code for this feature`);
      if (!LANGS.includes(o.lang)) fail(`${oat}.lang: must be one of ${LANGS.join(', ')}`);
      if (o.note !== undefined && typeof o.note !== 'string') fail(`${oat}.note: must be text`);
      if (o.value !== undefined && !isText(o.value)) fail(`${oat}.value: must be text`);
      if (isText(o.code)) {
        const lines = o.code.trimEnd().split('\n').length;
        if (o.code.trimEnd().split('\n').filter((l) => l.trim()).length < HARD_MIN_LINES) {
          fail(`${oat}.code: ${lines} lines is a snippet; show the real code for this feature, ${MIN_LINES}-${MAX_LINES} lines`);
        } else if (lines < MIN_LINES || lines > MAX_LINES) {
          warnings.push(`${oat}.code: ${lines} lines; aim for ${MIN_LINES}-${MAX_LINES} so it can be compared at a glance`);
        }
      }
    });

    // Options must be the same code with one thing changed, or the answer says nothing about the habit.
    if (q.kind === 'pick' && options.length >= 2 && options.every((o) => o && isText(o.code))) {
      const { differing, lines, share } = optionDifference(options.map((o) => o.code));
      if (differing === 0) fail(`${at}.options: the options are the same code; they must differ in the habit being asked about`);
      else if (WHOLE_SHAPE.has(q.habitId) ? differing === lines : share > MAX_DIFFERING_SHARE) {
        fail(`${at}.options: ${differing} of ${lines} lines differ; keep everything but the one thing being asked the same (same names, same order), so only the lines that show the habit differ`);
      }
    }

    const guess = q.guess ?? (q.kind === 'rate' ? 0 : undefined);
    if (!Number.isInteger(guess) || guess < 0 || guess >= Math.max(options.length, 1)) {
      fail(`${at}.guess: required, the index of the best-guess option (0 = first)`);
    }
  });

  if (batch.style !== undefined && !Array.isArray(batch.style)) fail('style: must be an array');
  return { ok: errors.length === 0, errors, warnings };
}

// Stored in the profile as the choice. Falls back to the label when the batch has no value.
const optionValue = (o) => o.value ?? o.label;

/** Keep only an answer that makes sense for the question; anything else counts as unanswered. */
function cleanAnswer(q, raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.source === 'own' && isText(raw.text)) {
    return { source: 'own', text: raw.text.slice(0, MAX_OWN_LENGTH) };
  }
  if (raw.source === 'pick' && q.kind === 'pick' && Number.isInteger(raw.choice) && q.options[raw.choice]) {
    return { source: 'pick', choice: raw.choice };
  }
  if (raw.source === 'rate' && q.kind === 'rate' && RATINGS[raw.rating]) {
    return { source: 'rate', choice: 0, rating: raw.rating };
  }
  return null;
}

/**
 * Turn raw answers ({ [questionId]: { source, choice?, rating?, text? } }) into
 * the result printed for Claude. Every question gets an entry: unanswered ones
 * fall back to the best guess and are listed in `guessed`.
 */
export function buildResult(batch, rawAnswers, { status = 'submitted', elapsedSeconds = 0 } = {}) {
  const answers = batch.questions.map((q) => {
    const guessIndex = q.guess ?? 0;
    const guessOption = q.options[guessIndex];
    const guess = { choice: guessIndex, value: optionValue(guessOption), label: guessOption.label };
    const base = { id: q.id, habitId: q.habitId, trait: q.traitRevealed, kind: q.kind, ...(q.direction ? { direction: true } : {}) };

    const a = cleanAnswer(q, rawAnswers?.[q.id]);
    if (!a) return { ...base, source: 'guess', ...guess, guess };
    if (a.source === 'own') {
      return { ...base, source: 'own', choice: null, value: null, label: 'Your own version', text: a.text, guess };
    }
    const option = q.options[a.choice];
    const entry = { ...base, source: a.source, choice: a.choice, value: optionValue(option), label: option.label, guess };
    if (a.source === 'rate') {
      entry.rating = a.rating;
      entry.ratingLabel = RATINGS[a.rating];
    }
    return entry;
  });

  return {
    feature: batch.feature,
    ...(batch.mode === 'learn' ? { mode: 'learn', round: batch.round } : {}),
    status,
    elapsedSeconds: Math.round(elapsedSeconds),
    answers,
    guessed: answers.filter((a) => a.source === 'guess').map((a) => a.id),
  };
}
