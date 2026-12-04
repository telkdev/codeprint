Settings > General now has a **Custom Request Headers** section. Users can add, edit and remove name and value rows, and the rows are kept in the app store. The type check, lint and all unit tests pass (609 passed, 1 skipped, including the 6 new ones). I didn't open the page in a running app, so the layout hasn't been checked by eye.

Note that the headers are only stored for now. Nothing sends them with requests yet, and they're lost on page reload.

**What changed**
- **`src/components/HeaderRows.vue`** (new): the reusable component. It works with `v-model` on the list of rows, and every change produces a new list rather than altering the one passed in. The placeholder and button labels can be set from outside, so the component itself doesn't depend on translations.
- **`src/types/settings.ts`**: a new `HeaderRow` type with `name` and `value`.
- **`src/store/modules/app.ts`**: the store now holds `customHeaders` (empty to start), with a `setCustomHeaders` action to update it.
- **`src/views/settings/components/General.vue`**: the new section, connected to the store through `v-model`. Its label sits at the top of the row so it lines up when there are several header rows; the other rows' layout is unchanged.
- **Translations**: five new labels in English, Spanish and Chinese.
- **`src/types/components.d.ts`**: I added the `HeaderRows` entry by hand. The build normally generates this file, and a CI check fails if it's out of date, so it needs to stay in.

**Unit test** (`src/components/__tests__/HeaderRows.spec.ts`): covers showing no rows by default, showing given rows, adding a row, editing a name and a value without changing the original list, removing the right row, and custom labels.

**Checks run:** `npm run type-check`, ESLint over the whole repo, plus stylelint and Prettier on the changed files, all with no issues, and `npm run test:unit -- --run` with 32 of 32 test files passing. I ran ESLint without `--fix` so it wouldn't rewrite files I hadn't touched.

**Not done:**
- **Sending the headers:** to do it, the GraphQL request code would read `appStore.customHeaders` and add every row that has a name.
- **Keeping them after a reload:** saving them to `localStorage`, as the language setting does, would keep them between sessions.

I haven't committed anything.
