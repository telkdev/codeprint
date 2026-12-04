import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { answerTime, SECONDS_PER_QUESTION } from '../skills/codeprint/scripts/answer-time.mjs';
import { minutes } from '../skills/codeprint/scripts/touches.mjs';
import { frontierReport } from '../skills/codeprint/scripts/learn.mjs';
import { scanHint } from '../skills/codeprint/scripts/profile-core.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('one estimate, one constant', () => {
  assert.equal(SECONDS_PER_QUESTION, 30);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(answerTime), ['under a minute', 'under a minute', 'about 1 minute', 'about 2 minutes', 'about 2 minutes', 'about 3 minutes', 'about 3 minutes']);
  assert.equal(minutes, answerTime, 'open and the scorer use it');
});

test('scan hint, learn round and feature B line say the same time for the same 5 questions', () => {
  const habit = (id) => ({ id, title: id, status: 'split', choice: 'a', options: [{ id: 'a' }, { id: 'b' }], evidence: { counts: { a: 2, b: 1 }, examples: [] }, history: [] });
  const profile = { habits: ['h1', 'h2', 'h3', 'h4', 'h5'].map(habit) };
  assert.match(scanHint(profile), /learn \(about 3 minutes\)/);
  const round = frontierReport({ round: 1, rounds: 3, ask: profile.habits.map((h) => ({ ...h, options: ['a', 'b'], counts: h.evidence.counts, mixed: true, unlocks: 0 })), read: [], later: [], waiting: [], ruledOut: [], askedBefore: [], done: null });
  assert.match(round, /B · Ask — round 1 of up to 3: 5 questions, about 3 minutes/);
  assert.equal(`B · Ask — 5 questions, ${minutes(5)}`, 'B · Ask — 5 questions, about 3 minutes');
});

test('the question page imports the same function and has no constant of its own', () => {
  const app = read('skills/codeprint/ui/app.js');
  assert.match(app, /^import \{ answerTime \} from '\.\/answer-time\.mjs';$/m);
  assert.doesNotMatch(app, /SECONDS_PER_QUESTION|\* 30\b/);
  assert.match(read('skills/codeprint/scripts/scorer.mjs'), /'answer-time\.mjs': \['\.\.\/scripts\/answer-time\.mjs'/, 'the scorer serves it to the page');
  for (const file of ['learn.mjs', 'profile-core.mjs', 'touches.mjs']) {
    assert.doesNotMatch(read(`skills/codeprint/scripts/${file}`), /\* 30\b|\/ 60\)/, `${file} has no estimate of its own`);
  }
});
