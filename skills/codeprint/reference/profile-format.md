# The profile, and how it changes

`.codeprint/profile.json` holds what codeprint believes about how this developer writes code, with the evidence for each belief and the history of how it got there. `.codeprint/conventions.md` is that belief written out as rules. The logic described here is in `scripts/profile-core.mjs`; if this file and the code disagree, the code is right and this file has a bug.

## Shape

```json
{
  "version": 1,
  "stack": "vue",
  "updated": "2026-11-18",
  "scannedAt": "2026-11-18",
  "budget": 5,
  "claudeMdImport": "unasked",
  "habits": [
    {
      "id": "vue.props-declaration",
      "stack": "vue",
      "title": "How props are declared",
      "options": [
        { "id": "type-based", "label": "Props typed with a TypeScript type", "rule": "Declare props with a TypeScript type: defineProps<Props>()." },
        { "id": "runtime", "label": "Props as a runtime object", "rule": "Declare props with a runtime object: defineProps({ ... })." }
      ],
      "status": "confirmed",
      "choice": "type-based",
      "confidence": 0.8,
      "evidence": { "counts": { "type-based": 12, "runtime": 9 }, "examples": ["src/components/orders/OrderRow.vue"] },
      "example": { "file": "src/components/orders/OrderRow.vue", "lang": "vue", "code": "..." },
      "history": [
        { "date": "2026-11-18", "feature": null, "source": "scan", "detail": "12 of 21 files use \"Props typed with a TypeScript type\"" },
        { "date": "2026-11-18", "feature": "Add a saved-filters dropdown to the orders table", "source": "pick", "detail": "chose \"Props typed with a TypeScript type\"" }
      ]
    }
  ]
}
```

| Field | Meaning |
| --- | --- |
| `stack` | The repo's main stack: `vue` or `node` (Vue when the repo has both). |
| `stacks` | Only in a repo with more than one stack: each stack and its package folder, as `{ "vue": ".", "node": "server" }`. `profile.mjs open` uses it to tell which stack a planned file belongs to, and `conventions.md` puts the stack's name before each rule ("Node.js (server/): ..."). |
| `budget` | Most questions per feature. Edit it to ask fewer. |
| `claudeMdImport` | `unasked`, `added` or `declined`. The CLAUDE.md line is offered once, through `profile.mjs claude-md`. |
| `habits[].title` | Plain language. Shown to the developer. |
| `habits[].options[].rule` | The imperative sentence written to conventions.md when this option is the choice. |
| `habits[].status` | See below. |
| `habits[].choice` | An option id: the current answer, or the current leaning when the status is not settled. `null` when nothing is known. For `rejected`, the option the developer does not want. |
| `habits[].confidence` | 0 to 1. |
| `habits[].evidence` | File counts per option from the last scan, and example files for the leading option. |
| `habits[].example` | Optional. A few lines from the developer's own code, shown under the rule. |
| `habits[].history` | Every change, in order. `source` is `scan`, `pick`, `rate`, `own`, `review` or `guess`. A pick says whether it was the best guess ("(the best guess)" or "over the best guess ..."); a review entry keeps `was`, the status and choice it replaced, so `show` can tell "you changed your earlier answer" from "you corrected my guess". |

`merge` is written by `profile.mjs resolve` (or the merge driver) when two branches answered a habit differently: the habit goes back to `split`, keeps the more recent answer as its leaning, and is asked again (rules in `scripts/merge-profiles.mjs`, team use in `docs/team.md`).

`guess` as a history source is an addition to the five ways a developer can answer: it records that a question went unanswered, which is how codeprint knows not to ask again during the same feature.

## Status

| Status | Meaning | Where it lands in conventions.md | Asked again? |
| --- | --- | --- | --- |
| `consistent` | The repo answers it: one option in at least 85% of at least 3 files | Rules | No |
| `confirmed` | The developer answered it | Rules | Only if it gets contradicted enough to reopen |
| `split` | The repo, or the answers so far, go both ways | Tentative (the leaning) | Yes, when a feature touches it |
| `silent` | Fewer than 3 examples | Tentative if there is a leaning, otherwise nowhere | Yes, when a feature touches it |
| `guessed` | A question went unanswered and the best guess was used | Tentative | Yes, in a later feature. Never in the same one |
| `rejected` | The developer said an option is not them, without saying what is | Avoid | Yes, with a different candidate |

## What a scan does

For each habit the scanner counts, with `n` files in total and `top` the leading option's share:

| Counts | Status | Choice | Confidence |
| --- | --- | --- | --- |
| `n = 0` | `silent` | none | 0 |
| `n < 3` | `silent` | leading option | 0.2 |
| `top >= 85%` | `consistent` | leading option | `top * n / (n + 2)`, at most 0.9. So 3 of 3 is 0.6 and 21 of 21 is 0.9 |
| otherwise | `split` | leading option | `top / 2` |

A scan is weaker than an answer:

- It never changes a `confirmed` or `rejected` habit's choice.
- If a `confirmed` habit's other options have gained 2 or more files since the last scan, the developer's own new code is going against it: confidence drops by 0.15, and below 0.6 the habit becomes `split` and is open for a question again.
- A `guessed` habit becomes `consistent` as soon as the repo is consistent. Evidence beats a guess.
- A habit that became `split` because of answers stays as it is; a scan does not settle an argument between answers.

## What an answer does

| Answer | Effect |
| --- | --- |
| Picked an option, or rated it 4 "That's me" | `confirmed`, confidence 0.8. If it was already the confirmed choice, +0.05, up to 0.95 |
| Rated it 3 "Close" | `confirmed`, confidence 0.65 |
| Rated it 2 "Off" | Not confirmed: `split`, confidence at most 0.3. It stays the leaning until there is a better candidate |
| Rated it 1 "Not me" | `rejected`. The rule is removed and the option is listed under Avoid |
| Wrote their own version | `confirmed`, confidence 0.95, with their text kept as the example |
| Corrected it in review | `confirmed`, confidence 0.95, immediately, whatever was there before |
| Did not answer | `guessed`, confidence between 0.3 and 0.5. A habit that is already settled is left alone. In `learn` (nothing is built, so nothing needs a guess) an unanswered question changes nothing |
| Picked an option in `learn` for a habit the code is mixed on (`direction`) | As a pick, and the history entry says it is for new code; conventions.md says existing code stays as it is |

Writing your own and correcting in review weigh most, because they are the only answers where the developer produced the content rather than choosing from ours.

### One contradicting answer demotes; it does not flip

When a pick or a rating goes against a habit that is already `confirmed`, the choice stays and confidence drops by 0.3 (0.4 for "Not me"). One odd answer might be about that one piece of code rather than the habit. Below 0.5 the habit becomes `split`, which reopens it; the next answer then settles it either way.

So from a habit confirmed by a pick (0.8): one contradiction leaves it confirmed at 0.5, a second reopens it at 0.2, and a third answer decides. From one the developer wrote themselves (0.95) it takes the same number of steps but stays confirmed longer: 0.65, then 0.35 and open.

A review correction is the exception. It is the developer telling us directly, so it applies at once.

## Changes are small, cited edits

`profile.mjs apply` does not rewrite habits. It first turns the answers into an explicit list of edits, checks the list, and only then applies it:

```json
{
  "op": "replace",
  "habitId": "vue.props-declaration",
  "before": { "status": "split", "choice": "type-based", "confidence": 0.29 },
  "after": { "status": "confirmed", "choice": "type-based", "confidence": 0.8 },
  "reason": "chose \"Props typed with a TypeScript type\"",
  "sourceAnswerId": "q1"
}
```

| `op` | When |
| --- | --- |
| `add` | The habit had no choice before |
| `replace` | The choice or its standing changed |
| `demote` | Same choice, lower confidence (a contradiction) |
| `delete` | The option was rejected; its rule leaves the conventions |

The checks, all of which refuse the whole list rather than apply part of it:

- **Cited.** `sourceAnswerId` must be the id of an answer (or review correction) in the same answers file, and `reason` must not be empty. An edit without a cause is rejected.
- **Capped.** At most answers + 2 edits per feature. One per answer is the norm; the two spare are for the case in the workflow where one own-version answer teaches something about a second habit.
- **Current.** `before` must match the profile. An edit planned against an older profile is refused.
- **Honest about its kind.** A `demote` must keep the choice and lower the confidence.

An answer that changes nothing produces no edit and no history entry.

With `--write`, the list is saved next to the profile as `.codeprint/changes/<date>-<feature-slug>.json`, together with the plain-language "What I learned this time" lines built from it:

```
What I learned this time
- Now sure: declare props with a TypeScript type: defineProps<Props>().
- Best guess for now: track requests with an isLoading ref and an error ref. Not confirmed.
- Less sure: hold object state in reactive(). Your last answer went the other way.
```

These files are the audit trail: for any rule in conventions.md you can find the feature and the answer that put it there.

The discipline of changing a learned file only through bounded, attributable edits is borrowed from Microsoft's [SkillOpt](https://github.com/microsoft/SkillOpt), which optimises a skill document that way from scored runs. The difference is the score: there it is a benchmark, here it is what the developer picked.

## conventions.md

`profile.mjs render` writes it from the profile and nothing else. It is deterministic: the three sections (Rules, Tentative, Avoid) are always present, and rules are ordered by habit id. Rendering the same profile twice gives the same bytes, and the diff between two features shows only the rules that were edited.

Each rule is one line: the option's `rule`, then where it comes from and how sure it is.

```markdown
- **Declare props with a TypeScript type: defineProps<Props>().** (confirmed by you; high confidence)
  See `src/components/orders/OrderRow.vue`.
```

Confidence is written as a word: high from 0.8, medium from 0.55, low below that. Under the rule comes the `example` if the habit has one, or the first example file otherwise.

Do not edit conventions.md by hand; the next render overwrites it. Change the profile through `/codeprint:codeprint review` instead.
