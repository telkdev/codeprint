Settings > General now has a **Custom Request Headers** section: a reusable `HeaderRows` component where you can add, edit and remove name/value rows. It's bound with `v-model` to a list kept in the app store. The type check and lint pass, and all 32 test files pass (608 tests, 1 skipped), including the new component test.

**What changed**
- **`src/components/HeaderRows.vue`** (new): uses `defineModel<HeaderRow[]>()`. Each row has its own id, which is used as the list key. Adding, editing or removing a row produces a new list instead of changing the one passed in, so `v-model` always gets the update. The placeholders and the add-button text can be set from outside, with English defaults, so the component works on other pages too.
- **`src/types/app.ts`**: a new `HeaderRow` type (`{ id, name, value }`).
- **`src/store/modules/app.ts`**: a new `customHeaders: HeaderRow[]` list and a `setCustomHeaders(rows)` action to save it.
- **`General.vue`**: the new section binds `HeaderRows` straight to the store, reading `appStore.customHeaders` and saving through `setCustomHeaders`.
- **Translations**: added the four new labels in English, Spanish and Chinese.
- **`src/components/__tests__/HeaderRows.spec.ts`** (new): 5 tests, mounted with `mount()` as a parent would use it through `v-model`. They cover showing rows, adding rows with unique ids, editing a name or value, removing a row, and not changing the list that was passed in.

**Not included, since you didn't ask for them:**
- The headers are only stored; they aren't attached to any requests yet.
- They aren't saved across page reloads, because the app store isn't persisted.

Either can be added next.

I put `HeaderRows` in `src/components` with the other shared components rather than in the settings folder, because you asked for it to be reusable. Nothing has been committed.
