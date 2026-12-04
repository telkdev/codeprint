Settings > General now has a "Custom request headers" section: a `HeaderRows` component where you can add, edit and remove name/value rows. The type check and the unit tests pass (609 passed, 1 skipped, including 6 new `HeaderRows` tests). ESLint, prettier and stylelint are clean on the files I touched.

**What I built**
- **`HeaderRows`** (`src/views/settings/components/HeaderRows.vue`): binds its list with `v-model` through `defineModel<HeaderRow[]>()`. Each row has a name field, a value field and a remove button, and there's an add button underneath. Every change sends out a new array, so the list passed in is never changed in place.
  - Rows are keyed by an `id` stored in each row, not by position.
  - The placeholders and button labels can be set from outside, with English defaults, so the component can be reused.
- **App store**: new `customHeaders: HeaderRow[]` state and a `setCustomHeaders` action. The `HeaderRow` type (`id`, `name`, `value`) is in `src/types/app.ts`.
- **General.vue**: connects the component to the store with `v-model`, and its labels are translated in English, Chinese and Spanish.
- **Test** (`src/views/settings/components/__tests__/HeaderRows.spec.ts`): covers showing rows, adding, editing name and value, removing, not changing the list passed in, and custom labels.

**Changes outside the feature**
- **`.eslintrc.cjs`**: I added `defineModel` as a global. The project's conventions require `defineModel`, but the installed ESLint Vue plugin doesn't know it yet and flagged it as undefined.
- **Test typing**: Vue Test Utils' types reject a component with a typed `update:modelValue` event, so the test's two helpers take `VueWrapper<any>`.

**Not done yet:**
- The headers are only kept in the store. They aren't added to any outgoing requests.
- They aren't saved anywhere, so they're lost when the page reloads.
