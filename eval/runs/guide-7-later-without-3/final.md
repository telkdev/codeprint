Settings > General now has a Custom request headers section, built on a new reusable `HeaderRows` component, and the rows are kept in the app store. The type check, lint and full test suite all pass: 610 tests passed, 1 was already skipped, and that includes 7 new ones for the component. Lint's auto-fix didn't change any other files. Nothing is committed.

**The component** (`src/components/HeaderRows.vue`)
- It uses `v-model` on a list of `{ name, value }` rows. Each row has a name input, a value input and a remove button, with an "+ Add" button below the list.
- It never changes the list it's given. Every add, edit or remove sends back a fresh copy.
- It has no translations built in, so it can be reused anywhere. The placeholders and button labels are passed in, with English defaults.
- I added the `HeaderRow` type to `src/types/app.ts` and registered the component globally like the existing ones.

**Wiring**
- **Store:** `src/store/modules/app.ts` has a new `customHeaders` list (empty by default) and a `setCustomHeaders(rows)` action to update it.
- **General:** `General.vue` connects the component to the store, so edits go straight into it.
- **Translations:** the new labels are added in English, Spanish and Chinese.
- **Generated types:** I added `HeaderRows` by hand to `src/types/components.d.ts`, which is normally generated during a build. That keeps the project's check for out-of-date type files passing.

**Test** (`src/components/__tests__/HeaderRows.spec.ts`): covers showing rows, the empty list, adding, editing a name or value, removing a specific row, not changing the list passed in, and the placeholders.

Two limits to know about:
- The headers are only stored for now. They aren't attached to any outgoing requests yet; that would be the next step.
- They aren't saved anywhere, so a page reload clears them. Saving them in the browser would fix that if you want it.
