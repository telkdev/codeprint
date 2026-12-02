import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBatch, buildResult } from '../skills/codeprint/scripts/batch.mjs';

const example = () => JSON.parse(readFileSync(new URL('../examples/vue-demo/batch.json', import.meta.url), 'utf8'));

test('the example batch is valid, with no warnings', () => {
  assert.deepEqual(validateBatch(example()), { ok: true, errors: [], warnings: [] });
});

test('a batch must be an object with a feature and questions', () => {
  assert.equal(validateBatch(null).ok, false);
  assert.equal(validateBatch([]).ok, false);
  const { ok, errors } = validateBatch({});
  assert.equal(ok, false);
  assert.match(errors.join('\n'), /feature: required/);
  assert.match(errors.join('\n'), /questions: required/);
});

test('more questions than the budget is an error', () => {
  const batch = example();
  batch.budget = 2;
  const { ok, errors } = validateBatch(batch);
  assert.equal(ok, false);
  assert.match(errors[0], /4 questions is over the budget of 2/);
});

test('each question needs its plain-language fields and a best guess', () => {
  const batch = example();
  delete batch.questions[0].why;
  delete batch.questions[0].guess;
  batch.questions[1].affects = '   ';
  const { errors } = validateBatch(batch);
  assert.deepEqual(errors, [
    'questions[0].why: required, plain text',
    'questions[0].guess: required, the index of the best-guess option (0 = first)',
    'questions[1].affects: required, plain text',
  ]);
});

test('option counts depend on the kind of question', () => {
  const batch = example();
  batch.questions[0].options.pop(); // a pick with one option
  batch.questions[3].options.push({ ...batch.questions[3].options[0] }); // a rate with two
  const text = validateBatch(batch).errors.join('\n');
  assert.match(text, /questions\[0\]\.options: a "pick" question needs 2 or 3 options/);
  assert.match(text, /questions\[3\]\.options: a "rate" question needs exactly 1 option/);
});

test('duplicate ids, unknown kinds and unknown languages are errors', () => {
  const batch = example();
  batch.questions[1].id = 'q1';
  batch.questions[2].kind = 'swipe';
  batch.questions[3].options[0].lang = 'python';
  const text = validateBatch(batch).errors.join('\n');
  assert.match(text, /"q1" is used twice/);
  assert.match(text, /kind: must be "pick" or "rate"/);
  assert.match(text, /lang: must be one of/);
});

test('code a little short or long is a warning; a one-line snippet is an error', () => {
  const batch = example();
  const option = batch.questions[0].options[0];
  option.code = option.code.split('\n').filter((l) => l.trim()).slice(0, 4).join('\n');
  const short = validateBatch(batch);
  assert.equal(short.ok, true, short.errors.join('; '));
  assert.match(short.warnings[0], /4 lines; aim for 5-25/);

  option.code = 'const a = 1';
  const snippet = validateBatch(batch);
  assert.equal(snippet.ok, false);
  assert.match(snippet.errors.join('\n'), /1 lines is a snippet/);
});

test('options must be the same code with one thing changed', () => {
  const batch = example();
  const q = batch.questions[0];
  q.options[1].code = q.options[0].code;
  assert.match(validateBatch(batch).errors.join('\n'), /the options are the same code/);

  q.options[1].code = ['<template>', '  <ul class="tags">', '    <li v-for="t in tags" :key="t">{{ t }}</li>', '  </ul>', '</template>'].join('\n');
  assert.match(validateBatch(batch).errors.join('\n'), /lines differ; keep everything but the one thing/);

  // A habit that reshapes the whole snippet may differ in most lines, but not in all of them.
  q.habitId = 'vue.store-style';
  q.options[0].code = ["export const useTags = defineStore('tags', () => {", '  const tags = ref<string[]>([])', '  function add(t: string) { tags.value.push(t) }', '  return { tags, add }', '})'].join('\n');
  q.options[1].code = ["export const useTags = defineStore('tags', {", '  state: () => ({ tags: [] as string[] }),', '  actions: {', '    add(t: string) { this.tags.push(t) },', '  },', '})'].join('\n');
  assert.equal(validateBatch(batch).ok, true, validateBatch(batch).errors.join('; '));
  q.options[1].code = ['<template>', '  <ul class="tags">', '    <li v-for="t in tags" :key="t">{{ t }}</li>', '  </ul>', '</template>'].join('\n');
  assert.match(validateBatch(batch).errors.join('\n'), /lines differ/);
});

test('buildResult keeps real answers and fills the rest with the best guess', () => {
  const batch = example();
  const result = buildResult(
    batch,
    { q1: { source: 'pick', choice: 1 }, q2: { source: 'own', text: 'const mine = true' }, q4: { source: 'rate', rating: 2 } },
    { status: 'submitted', elapsedSeconds: 41.6 },
  );
  assert.equal(result.status, 'submitted');
  assert.equal(result.elapsedSeconds, 42);
  assert.deepEqual(result.guessed, ['q3']);

  const [q1, q2, q3, q4] = result.answers;
  assert.deepEqual([q1.source, q1.choice, q1.value], ['pick', 1, 'runtime']);
  assert.deepEqual([q2.source, q2.choice, q2.text], ['own', null, 'const mine = true']);
  assert.deepEqual([q3.source, q3.value, q3.label], ['guess', 'flags', 'An isLoading flag and an error ref']);
  assert.deepEqual([q4.source, q4.rating, q4.ratingLabel, q4.value], ['rate', 2, 'Off', 'toast']);
  assert.equal(q1.trait, 'declaring props');
  assert.deepEqual(q1.guess, { choice: 0, value: 'type-based', label: 'Props typed with a TypeScript type' });
});

test('answers that do not fit the question count as unanswered', () => {
  const batch = example();
  const result = buildResult(batch, {
    q1: { source: 'pick', choice: 7 }, // no such option
    q2: { source: 'rate', rating: 4 }, // a rating on a pick question
    q3: { source: 'own', text: '   ' }, // empty
    q4: { source: 'rate', rating: 9 }, // out of range
    nope: { source: 'pick', choice: 0 }, // not a question
  });
  assert.deepEqual(result.guessed, ['q1', 'q2', 'q3', 'q4']);
  assert.equal(result.answers.length, 4);
});

test('an option without a value falls back to its label', () => {
  const batch = example();
  delete batch.questions[0].options[0].value;
  assert.equal(buildResult(batch, {}).answers[0].value, 'Props typed with a TypeScript type');
});
