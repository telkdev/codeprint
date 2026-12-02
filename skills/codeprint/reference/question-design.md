# Designing the questions

A question costs the developer attention they wanted to spend on the feature. Ask only what earns it, and make each one answerable in seconds.

## Which habits to ask about

A habit is worth a question only when all of these hold:

1. **The feature touches it.** The code you are about to write has to pick one of its options.
2. **It is open.** Its status is `split` (the repo does both), `silent` (fewer than three examples), `guessed` (a guess from an earlier feature, never confirmed) or `rejected` (they said one option is not them; ask again with a different candidate).
3. **It was not asked or guessed earlier in this same feature.**
4. **The answer changes the code.** If both options would lead to the same files, do not ask.

Never ask about a `consistent` or `confirmed` habit. The one exception takes care of itself: when new answers or new code keep contradicting a confirmed habit, its status drops back to `split` and it becomes open again.

## Ranking, when more are open than the budget allows

Keep the ones where a wrong guess would cost the most to undo:

1. Shape before surface. Where state lives, how data is fetched and how a composable returns things are spread through every file of the feature. A handler's name is one rename.
2. More files before fewer. A habit that shapes three new components beats one that shapes a single line.
3. Split before silent, when otherwise equal: the repo shows the developer has a view, just not which.

`profile.mjs open` applies these rules and prints the list (workflow, step 4). The budget is 5 unless `budget` in the profile says otherwise. Use it: a habit on the Ask list that you leave unasked becomes a guess the developer has to find later. Zero is fine only when nothing open is touched.

## Writing a question

- **Title**: a plain question about this feature. "How should the new components declare their props?" Not "Props declaration style".
- **Why** (`why`): one sentence with the evidence. "Your repo does both: 12 components type their props, 9 use a runtime object." or "Your repo has no example: nothing loads a list like this yet." Always give the numbers or say there are none.
- **What it changes** (`affects`): one sentence naming the part of this feature it decides. "Decides how the 3 new components declare props."
- **Options**: the real code you are about to write for this feature, the actual component or composable, in each style.
  - 5 to 25 lines each. Cut the code down to the part that shows the difference plus enough around it to be recognisable.
  - The options differ in exactly one thing. Same names, same order, same everything else. If two things differ, the answer tells you nothing about either. The scorer checks this and refuses a batch where more than three lines in four differ, or where options are identical or under 4 lines. Habits that reshape the whole snippet (store style, component style, how a composable holds state, where fetching lives, whether to extract a composable, folder layout) may differ in most lines but must still share something: the same names, the same first line.
  - `label` names the option in plain words ("Props typed with a TypeScript type"). It is shown back to the developer as "You prefer: ...".
  - `value` is the option's id in the profile (`type-based`). Use the ids from the stack catalog.
  - `note` is optional: one line on what the choice means for callers.
- **Best guess** (`guess`): the index of the option you would pick if nobody answered. For a split habit, the majority. For a silent one, the option that fits the rest of the repo best.
- **What the answer tells you** (`traitRevealed`): a short noun phrase, lower case, that completes "your habit for ...": "declaring props", "state inside composables".

Words to keep out of anything the developer reads: hypothesis, dimension, heuristic, profile, batch, schema, confidence score, trait, split, silent. Say habit, question, your style, your code, settled, mixed, no examples.

## Kinds of question

- **`pick`** (the default): two options side by side, or three if there really are three ways. The developer picks A, B or C.
- **`rate`**: one option, when only one way looks sensible but the evidence is thin. The developer rates it 1 "Not me", 2 "Off", 3 "Close", 4 "That's me".
- **Write my own** is always available on both kinds. The developer edits the best guess into what they would actually write. It is the strongest answer there is.

Every question can also be skipped, and "Use best guesses for the rest" ends the whole thing at any point. Both mean: go with the guess.

## The batch format

`scorer.mjs` validates this and refuses to open a page for a batch that breaks it, listing every problem.

```json
{
  "feature": "Add a saved-filters dropdown to the orders table",
  "budget": 5,
  "questions": [
    {
      "id": "q1",
      "habitId": "vue.props-declaration",
      "title": "How should the new components declare their props?",
      "why": "Your repo does both: 12 components type their props, 9 use a runtime object.",
      "affects": "Decides how the 3 new components declare props.",
      "kind": "pick",
      "options": [
        { "label": "Props typed with a TypeScript type", "value": "type-based", "lang": "vue", "code": "<script setup lang=\"ts\">\n..." },
        { "label": "Props as a runtime object", "value": "runtime", "lang": "vue", "code": "<script setup lang=\"ts\">\n...", "note": "optional" }
      ],
      "guess": 0,
      "traitRevealed": "declaring props"
    }
  ]
}
```

| Field | Required | Rules |
| --- | --- | --- |
| `feature` | yes | Short name of what is being built. Shown at the top of the page. |
| `budget` | no | Whole number 1-10, default 5. More questions than this is an error. |
| `questions[].id` | yes | Unique within the batch. |
| `questions[].habitId` | yes | The habit's id in the profile and the catalog. |
| `questions[].title`, `why`, `affects`, `traitRevealed` | yes | Plain text, as described above. |
| `questions[].kind` | yes | `pick` or `rate`. |
| `questions[].options` | yes | 2 or 3 for `pick`, exactly 1 for `rate`. |
| `options[].label`, `code` | yes | Text. Code outside 5-25 lines gets a warning; under 4 lines is refused. |
| `options[].lang` | yes | `vue`, `ts`, `js`, `html`, `css` or `text`. Used for colouring only. |
| `options[].value` | no | The option's id in the profile. Falls back to `label`. |
| `options[].note` | no | One line shown under the code. |
| `questions[].guess` | yes for `pick` | Index of the best-guess option, 0 for the first. |
| `style` | no | The "Your style so far" list. Leave it out and pass `--profile` instead; the scorer builds it. |

A complete example is in `examples/vue-demo/batch.json`. A batch for `/codeprint:codeprint learn` adds `mode`, `round`, `excerptFrom` and `direction`: see [learn.md](learn.md#writing-a-question) and `examples/vue-demo/learn-batch.json`.

## The result

What `scorer.mjs` prints (and saves with `--out`), whether the answers came from the page, from replies you collected in the terminal (`--answers <file>`), or from nobody (`--answers guess`):

```json
{
  "feature": "Add a saved-filters dropdown to the orders table",
  "status": "submitted",
  "elapsedSeconds": 71,
  "answers": [
    { "id": "q1", "habitId": "vue.props-declaration", "trait": "declaring props", "kind": "pick",
      "source": "pick", "choice": 0, "value": "type-based", "label": "Props typed with a TypeScript type",
      "guess": { "choice": 0, "value": "type-based", "label": "Props typed with a TypeScript type" } },
    { "id": "q2", "habitId": "vue.composable-state", "trait": "state inside composables", "kind": "pick",
      "source": "own", "choice": null, "value": null, "label": "Your own version", "text": "export function useSavedFilters() { ... }",
      "guess": { "choice": 0, "value": "refs", "label": "Separate refs, returned as an object" } },
    { "id": "q3", "habitId": "vue.loading-state", "trait": "tracking loading and failure", "kind": "pick",
      "source": "guess", "choice": 0, "value": "flags", "label": "An isLoading flag and an error ref", "guess": { "...": "..." } },
    { "id": "q4", "habitId": "vue.error-reporting", "trait": "reporting a failed action", "kind": "rate",
      "source": "rate", "choice": 0, "value": "toast", "label": "Catch it and show a toast", "rating": 4, "ratingLabel": "That's me", "guess": { "...": "..." } }
  ],
  "guessed": ["q3"]
}
```

`source` says how each answer came about: `pick`, `rate`, `own` (the developer's own text is in `text`), or `guess` (nobody answered; `value` is the best guess). `status` is `submitted`, `closed` (the tab was closed), `timeout`, or `unanswered` (`--answers guess`: nobody could answer); in all four every question has an entry and you proceed.
