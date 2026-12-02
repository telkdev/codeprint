D · Remember — 9 confirmed, 1 left open; see `.codeprint/conventions.md`

I asked 10 questions over 2 rounds. Nobody could answer live in this session, so the answers came from the answers file set up to stand in for you.

New code will now:
- Load data in a `useX` composable. Components call the composable instead of the API. (Your code mostly calls the API from the component, so this is a change of direction.)
- Move logic beyond simple wiring into its own composable straight away, even if only one component uses it. (This also went against my guess.)
- Hold object state such as forms and filters in `ref()`, not `reactive()`. Your `.cursor/rules` already say this.
- Write async code with `.then()` chains.
- Key `v-for` lists by the item's own id, never the index. Your `.cursor/rules` already say this.
- Support v-model with `defineModel()`.
- Declare events with a TypeScript type: `defineEmits<{ ... }>()`.
- Test components with Vitest and Vue Test Utils, mounting them with `shallowMount()`.

Existing code is left as it is; the rules only decide how new code is written. Before asking, I also read the composables and the pages that call the API. That showed 2 more things your code already does consistently: loading is tracked with a `loading` flag, and failures show an `ElMessage` toast. Neither needed a question.

Still open: whether a composable keeps its state in separate refs or one `reactive()` object. That question was skipped. For now it is noted as separate refs, which is what 5 of your 6 composables do and what your notes prefer. codeprint will ask about it when a feature adds a composable.

No source files were changed. Everything is in `.codeprint/`; commit it to give your team the same rules. The rules only reach new sessions once `CLAUDE.md` has the line `@.codeprint/conventions.md`. You can add it yourself, or say yes the next time codeprint offers.
