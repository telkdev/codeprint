import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { answersFromFile } from '../skills/codeprint/scripts/answers-file.mjs';
import { buildResult } from '../skills/codeprint/scripts/batch.mjs';

// q1 props (pick: type-based, runtime), q2 composable-state (pick: refs, reactive),
// q3 loading-state (pick: flags, status), q4 error-reporting (rate: toast)
const batch = () => JSON.parse(readFileSync(new URL('../examples/vue-demo/batch.json', import.meta.url), 'utf8'));
const resultFor = (file) => buildResult(batch(), answersFromFile(batch(), file).raw);

test('answers by question id: letter, index, option value, rating, own text, guess', () => {
  const result = resultFor({ q1: 'B', q2: { own: 'export function useSavedFilters() {}' }, q3: 'status', q4: { rate: 2 } });
  assert.deepEqual(result.answers.map((a) => [a.source, a.value]), [['pick', 'runtime'], ['own', null], ['pick', 'status'], ['rate', 'toast']]);
  assert.equal(result.answers[3].rating, 2);
  assert.equal(result.answers[1].text, 'export function useSavedFilters() {}');
  assert.deepEqual(result.guessed, []);

  assert.equal(resultFor({ q1: 1 }).answers[0].value, 'runtime');
  assert.equal(resultFor({ q1: { pick: 'a' } }).answers[0].value, 'type-based');
  assert.equal(resultFor({ q4: 3 }).answers[3].rating, 3, 'a number on a rate question is the rating');
  assert.equal(resultFor({ q4: 'toast' }).answers[3].rating, 4, 'naming the candidate means "That\'s me"');
});

test('answers by habit id, with the question id winning when both are given', () => {
  const result = resultFor({ 'vue.props-declaration': 'runtime', 'vue.loading-state': 'B', q3: 'guess' });
  assert.equal(result.answers[0].value, 'runtime');
  assert.equal(result.answers[2].source, 'guess');
  assert.deepEqual(resultFor({ answers: { 'vue.props-declaration': 'runtime' } }).answers[0].value, 'runtime', 'may be wrapped in { answers }');
});

test('missing, unknown or unusable answers fall back to the best guess with a warning', () => {
  const { raw, warnings, answered } = answersFromFile(batch(), { q1: 'D', q2: { rate: 4 }, q4: 9, 'vue.nothing': 'x', q9: 'A' });
  assert.equal(answered, 0);
  assert.deepEqual(raw, {});
  assert.equal(warnings.length, 5);
  assert.ok(warnings.some((w) => /"vue\.nothing" matches no question/.test(w)));
  assert.ok(warnings.some((w) => /q1 .*"D" is not one of its options/.test(w)));
  assert.ok(warnings.some((w) => /q2 .*is a rating, but this is a pick question/.test(w)));

  const empty = resultFor({});
  assert.deepEqual(empty.guessed, ['q1', 'q2', 'q3', 'q4']);
  assert.deepEqual(answersFromFile(batch(), []).raw, {});
});

test('"accept" picks the pre-selected best guess as a real answer, and "*" answers every question not named', () => {
  const accepted = resultFor({ q1: 'accept', q4: 'accept' });
  assert.deepEqual([accepted.answers[0].source, accepted.answers[0].value], ['pick', batch().questions[0].options[batch().questions[0].guess].value]);
  assert.deepEqual([accepted.answers[3].source, accepted.answers[3].rating], ['rate', 4]);
  assert.deepEqual(accepted.guessed, ['q2', 'q3']);
  const most = resultFor({ '*': 'accept', 'vue.loading-state': 'status', q2: 'guess' });
  assert.deepEqual(most.answers.map((a) => a.source), ['pick', 'guess', 'pick', 'rate']);
  assert.equal(most.answers[2].value, 'status');
  assert.deepEqual(answersFromFile(batch(), { '*': 'accept' }).warnings, [], '"*" is not an unknown key');
});
