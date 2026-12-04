Settings > General now has a "Custom Request Headers" section where you can add, edit and remove name/value rows. The type check, lint and full unit test suite all pass: 609 tests pass and 1 is skipped. I didn't open the app to look at the new section in a browser.

**What changed:**
- **`src/components/HeaderRows.vue`** is the new reusable component. It takes the list of rows through `v-model`. Each row has a name input, a value input and a Remove button, with an Add button below the rows. When something changes it sends back a new list, so the list you passed in is never modified directly. The placeholder and button text can be overridden.
- **`src/types/app.ts`** has a new `HeaderRow` type with `name` and `value`.
- **`src/store/modules/app.ts`** now holds the rows as `customHeaders` (starting empty), and `setCustomHeaders(rows)` updates them.
- **`src/views/settings/components/General.vue`** adds the section and connects it to the store, so the rows live in the store rather than in the settings page.
- **Translations:** added the `customHeaders` label in English, Spanish and Chinese.
- **`src/components/__tests__/HeaderRows.spec.ts`** has 6 tests: rendering rows, the empty default, adding, editing name and value, removing, and checking that the list passed in isn't modified.

**Choices I made:**
- **Requests don't use the headers yet.** They are stored, but no request sends them; that would be the next step.
- **They don't survive a reload.** The store only keeps them in memory, like the other settings on the page.
- **Plain inputs and buttons.** I used ordinary HTML inputs and buttons rather than Element Plus ones, so the component can be tested without loading that library.

The lint step runs with `--fix`, so it may have reformatted the new files, but it didn't change anything else.
