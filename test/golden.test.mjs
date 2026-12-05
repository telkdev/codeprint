// Vue behaves exactly as it did before Node.js became a second stack: every output
// captured in test/fixtures/golden-vue/ (see test/golden.mjs) is printed again, byte for byte.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VUE_FIXTURES, captureEval, captureFixture, readGolden } from './golden.mjs';

for (const fixture of VUE_FIXTURES) {
  test(`golden: scan, profile and every command print the same for ${fixture.name}`, async () => {
    const want = readGolden(fixture.name);
    const got = await captureFixture(fixture);
    assert.deepEqual(Object.keys(got).sort(), Object.keys(want).sort());
    for (const key of Object.keys(want)) assert.equal(got[key], want[key], `${fixture.name}: ${key}`);
  });
}

test('golden: the eval readings of the Vue fixtures, their tasks and the recorded runs are unchanged', async () => {
  assert.deepEqual(await captureEval(), readGolden('eval'));
});
