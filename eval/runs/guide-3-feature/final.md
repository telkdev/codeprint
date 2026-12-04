D · Remember — no questions this time; I recorded one new rule from reading your code, now 25 rules in `.codeprint/conventions.md`

Saved searches are now on the Alarm page. Type check, lint and the full test suite pass (603 tests, including 4 new ones). I haven't tried it in a running browser.

**How it works**
- **Save:** there's a new Save button next to Run Query. It asks for a name, then keeps the current layer and keyword under that name. Saving with a name that already exists replaces the old search.
- **Storage:** the searches live in the alarm store (`savedSearches`, `saveSearch`, `removeSearch` in `src/store/modules/alarm.ts:51`) and are written to localStorage under `alarm-saved-searches`. If that entry is corrupt, the list starts empty instead of breaking the page.
- **Chips:** the new `src/views/alarm/components/SavedSearches.vue` shows the saved searches under the header. Clicking a chip sets the layer and keyword, goes back to page 1 and runs the query. The x removes the chip without applying it. The row is hidden when nothing is saved.
- **Test:** `src/views/alarm/components/__tests__/SavedSearches.spec.ts` checks that the chips render, that clicking a chip sends `apply`, and that clicking the x sends `remove` but not `apply`.
- **Other changes:** a `SavedAlarmSearch` type in `src/types/alarm.ts`, and four new labels each in the en, es and zh locale files.

**One fix you might not expect:** the layer dropdown (`Selector`) only updates from its `value` prop, so `v-model` alone wouldn't show the layer when you click a chip. I added `:value="entity"` next to the existing `v-model` (`src/views/alarm/Header.vue:23`).

**What I learned this time**
- I checked your templates: conditions are written inline in `v-if`/`v-show` (alarm `Content.vue`, `ConditionTags.vue`, the log and event headers). That's now a settled rule.

**Decisions I made for you**
- New handlers are named `handleSaveSearch`, `handleApplySearch` and `handleRemoveSearch` (`src/views/alarm/Header.vue:138`), following your handleX rule. The older handlers in this file use `changeX`, so the file now has both.
- `SavedSearches.vue` declares emits with a TypeScript type (`SavedSearches.vue:44`), as you chose for new code. Nearby older components still use a runtime array.
- Vue APIs are imported by hand, like the rest of the repo.

Run `/codeprint:codeprint review` to change any of these. Nothing waits on it.
