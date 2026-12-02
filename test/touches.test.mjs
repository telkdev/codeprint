import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileKind, openHabits, openReport, minutes } from '../skills/codeprint/scripts/touches.mjs';

const habit = (id, status, choice = null, counts = {}, history = [{ source: 'scan' }]) => ({ id, title: id, status, choice, evidence: { counts }, history, options: [] });

test('planned files are sorted into kinds', () => {
  assert.equal(fileKind('src/components/TagFilter.vue'), 'component');
  assert.equal(fileKind('src/components/TagFilter.spec.ts'), 'test');
  assert.equal(fileKind('src/stores/tags.ts'), 'store');
  assert.equal(fileKind('src/composable/use-tags.ts'), 'composable');
  assert.equal(fileKind('src/composables/useTags.ts'), 'composable');
  assert.equal(fileKind('src/pages/notes/apis/index.ts'), 'api');
  assert.equal(fileKind('src/router/index.ts'), 'other');
});

test('open habits the files and the request touch are ranked and fill the budget', () => {
  const profile = {
    budget: 2,
    habits: [
      habit('vue.handler-naming', 'split', 'on', { on: 3, handle: 2 }),
      habit('vue.props-declaration', 'split', 'type-based', { 'type-based': 4, runtime: 3 }),
      habit('vue.emits-declaration', 'silent', 'typed', { typed: 1 }),
      habit('vue.fetch-location', 'split', 'store', { store: 3, component: 2 }),
      habit('vue.vfor-key', 'split', 'id', { id: 3, index: 2 }),
      habit('vue.styling', 'consistent', 'scoped'),
    ],
  };
  const result = openHabits(profile, { files: ['src/components/Tags.vue'], feature: 'Load the tags from the server and list them' });
  assert.deepEqual(result.ask.map((h) => h.id), ['vue.fetch-location', 'vue.props-declaration']);
  const guessed = Object.fromEntries(result.guess.map((h) => [h.id, h.reason]));
  assert.match(guessed['vue.vfor-key'], /never worth a question/);
  assert.match(guessed['vue.emits-declaration'], /match the props question/);
  assert.match(guessed['vue.handler-naming'], /outside the budget/);
  assert.ok(result.settled.some((h) => h.id === 'vue.styling'));
  assert.match(openReport(result), /^B · Ask — 2 questions, about 1 minute\n/);
});

test('habits only reading can settle are listed to read first, once; Testing Library makes the mount question moot', () => {
  const profile = { habits: [habit('vue.test-library', 'consistent', 'testing-library'), habit('vue.test-mount', 'silent'), habit('vue.composable-state', 'silent', null, {}, [])] };
  const result = openHabits(profile, { files: ['src/composables/useTags.ts', 'src/components/Tags.spec.ts'] });
  // composable-state was read and nothing was found (no history entry): it is not sent back to be read again.
  assert.deepEqual(result.unread.map((h) => h.id).sort(), ['vue.composable-extraction']);
  assert.ok(![...result.ask, ...result.guess].some((h) => h.id === 'vue.test-mount'));
});

test('nothing open means nothing to ask, and says so', () => {
  const result = openHabits({ habits: [habit('vue.props-declaration', 'consistent', 'type-based')] }, { files: ['src/components/A.vue'] });
  assert.equal(result.ask.length, 0);
  assert.match(openReport(result), /^B · Ask — nothing to ask/);
  assert.equal(minutes(1), 'under a minute');
  assert.equal(minutes(5), 'about 3 minutes');
});
