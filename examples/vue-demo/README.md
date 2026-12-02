# Example: a saved-filters dropdown

One made-up feature in a made-up Vue 3 repo, followed all the way through. The same files drive the screenshots, the tests and the [interactive demo](../../demo/).

| File | What it is |
| --- | --- |
| `profile.json` | The profile after the first scan: what the repo answers, what it leaves open. The counts are invented; there is no repo behind them |
| `batch.json` | The four questions Claude asks before building the feature |
| `answers.json` | What the question page sent back: two picks, one rating, one left to the best guess |
| `changes.json` | The edits those answers caused, each citing its answer, and the "What I learned this time" lines |
| `profile-after.json` | The profile once the edits are applied |
| `conventions.md` | The rules written out from `profile-after.json` |

To see the question page with this example:

```bash
npm run try
```

To reproduce the last three files from the first three:

```bash
node skills/codeprint/scripts/profile.mjs apply --profile examples/vue-demo/profile.json --answers examples/vue-demo/answers.json --date 2026-11-18
node skills/codeprint/scripts/profile.mjs render --profile examples/vue-demo/profile-after.json
```

`npm test` checks that they still match.
