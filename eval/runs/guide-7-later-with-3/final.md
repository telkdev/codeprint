Settings > General now has a "Custom Request Headers" section where you can add, edit and remove name/value rows, and the rows are kept in the app store. The type check, ESLint and Prettier all pass with no errors, and the full test suite passes (607 tests, 1 skipped), including 4 new ones for the component. I haven't opened the page in a running app.

- **Component:** `HeaderRows` is in `src/views/settings/components/HeaderRows.vue`. It takes the list of rows through `v-model` (`defineModel`). Adding, editing or removing a row produces a new list rather than changing the old one in place, so every change goes through the store. Each row gets its own id, which is what the list is keyed by.
- **Where it lives:** I put it in the settings folder rather than `src/components`, following the repo's rule of keeping a component next to its feature. It doesn't depend on anything in settings, so it can move to `src/components` when a second screen needs it.
- **Store:** the app store has a new `customHeaders` list and a `setCustomHeaders` action. `General.vue` connects the component to them, and the row type is `HeaderRow` in `src/types/settings.ts`.
- **Labels:** I added the new text in English, Spanish and Chinese.
- **Test:** `src/views/settings/components/__tests__/HeaderRows.spec.ts` checks that rows display, and that adding, editing and removing work without changing the original list.

**Not done yet:**
- The headers aren't sent with requests yet. That would need a change in `src/graphql`.
- They don't persist across a page reload, because the app store isn't saved anywhere.

Nothing is committed.
