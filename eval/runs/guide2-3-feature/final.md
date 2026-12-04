D · Remember — no questions this time; 25 rules in .codeprint/conventions.md

The Alarm page now has saved searches. Lint and the type check pass, and all unit tests pass (603, plus 1 that was already skipped).

**What it does**
- **Save:** a new **Save** button sits next to **Run Query** in the header. It asks for a name, then stores the current layer and keyword in the alarm store. The store copies the list to localStorage under `alarm-saved-searches`. Saving with a name that's already used replaces the old entry.
- **Chips:** saved searches show as chips on a row under the header controls. The row is hidden when there are none.
- **Click a chip:** it fills in the layer and keyword, goes back to page 1 and runs the query.
- **The x on a chip:** it deletes that saved search from the store and from localStorage, without running the query.

**Files**
- New: `src/views/alarm/components/SavedSearches.vue` (the chips) and `src/views/alarm/components/__tests__/SavedSearches.spec.ts` (4 tests: one chip per search, nothing shown when the list is empty, a click applies the search, and the x removes it without applying it).
- Changed: `src/store/modules/alarm.ts`, `src/views/alarm/Header.vue`, and two new text strings in each of `src/locales/lang/en.ts`, `es.ts` and `zh.ts`.

**What I learned this time**
- I hadn't checked one of your habits before: whether `v-if` / `v-show` conditions are written inline in the template or moved into a named value. All 7 files I read write them inline, so that is now a rule.
- Your code already settled everything else this feature touched, so I asked you nothing.

**Decisions I made for you**
- Vue functions are imported by hand (`import { ref, ... } from "vue"`), as the rest of the code does (`src/views/alarm/Header.vue:72`).
- Saved searches don't include the time range or the tag filters, because you asked for layer and keyword only (`src/store/modules/alarm.ts:58`).

Run `/codeprint:codeprint review` to change either of these. Nothing waits on it.
