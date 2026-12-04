D · Remember: 6 rules confirmed, nothing left open. They're saved in `.codeprint/conventions.md`.

Your answers came from the prepared answers file, since nobody could answer live in this session. There were 2 rounds and 6 questions, and no source file was changed.

**Rules for new code:**
- **Composables:** logic stays in the component. It moves to a `useX` file in `src/hooks` only once a second component needs it.
- **Object state:** objects are held in `ref()`, not `reactive()`.
- **Emits:** events are declared with a TypeScript type, `defineEmits<{ ... }>()`. This was not my best guess: most of your components list the names instead.
- **Imports:** files in other folders are imported with `@/`, not `../` paths.
- **List keys:** `v-for` lists are keyed by a stable value from the item, never the loop index. This was also not my best guess: the index is slightly more common in your code.
- **v-model:** a component supports it with a prop plus an `update:x` emit, the way `Pagination.vue` does, not `defineModel()`.

**Settled by reading your code, not by asking:**
- Composables hold their state in separate refs and return them in a plain object.
- Requests track loading with a `loading` true/false flag in the store.
- Errors are shown with `ElMessage.error(res.errors)`. The GraphQL wrapper only joins the error messages and shows nothing itself.

**One count to check:** the rule about when logic moves into a composable rests on my own estimate. In `src/hooks`, 7 files are used by more than one component and 4 by only one. `/codeprint:codeprint review` can correct it.

Existing code is left as it is; the rules only decide how new code is written. `CLAUDE.md` already imports the conventions file, so every new session in this repo follows these rules.
