Here's what I know about your style so far.

**Settled by your code.** Your code does these consistently, so I just follow them and never ask:
- Async code uses async/await (76 of 79 files).
- Component files go template, then script, then style (178 of 178).
- Components use `<script setup>` (170 of 178).
- A composable keeps each piece of state in its own ref and returns them in a plain object (5 of 5).
- When an action fails, the user sees a toast or message (8 of 8).
- Data is fetched in a store (17 of 17).
- Component files are named in PascalCase, like `OrderRow.vue` (180 of 180).
- Components are grouped by feature (66 of 76).
- A request is tracked with a boolean loading flag (8 of 8).
- Props are declared as a runtime object (80 of 94).
- Components use TypeScript (178 of 178).
- Shared state lives in Pinia (19 of 19).
- Pinia stores are option stores with state, getters and actions (17 of 17).
- Components use scoped CSS (161 of 167).
- Template conditions are written inline in the template (7 of 7).
- Component tests use Vue Test Utils (8 of 8).
- Tests mount components fully with `mount()` (9 of 9).
- Test cases are declared with `it('...')` (30 of 30).

**Settled by you.** Your existing code was mixed on these, so you told me how to write new code:
- **Moving logic into a composable:** logic stays in the component until a second component needs it. You confirmed my best guess.
- **Declaring emitted events:** with a TypeScript type. You chose this over my best guess.
- **Naming event handlers:** plain verbs like `save` or `changeLayer`, with no `on` or `handle` prefix. You confirmed my best guess.
- **Imports from other folders:** use the `@/` alias, not `../` paths. You confirmed my best guess.
- **Object state:** held in `ref()`, not `reactive()`. You confirmed my best guess.
- **v-model:** use `defineModel()`. You changed this in review; before, you had chosen a `modelValue` prop with an update event.
- **v-for keys:** the item's own id, never the index. You chose this over my best guess.

Nothing is left as a guess, and I didn't change anything.
