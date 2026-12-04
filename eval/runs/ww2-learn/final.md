D · Remember — 9 confirmed, 2 left open; see .codeprint/conventions.md

3 rounds, 11 questions. You answered through the answers file that stood in for you (`<plugin>/eval/answers/ww-v3-admin-vite.json`). Before the first round I also read the code to settle four habits: requests are tracked with a `loading` ref, `src/http/axios.ts` already shows `ElMessage.error` when a request fails, and so on.

New code will now:
- **Fetch data in a `useX` composable.** Components call the composable, not the API. Most of your current code does the opposite: 3 pages call the API directly.
- **Move logic into a composable straight away**, beyond simple wiring, without waiting for a second page to need it. This also goes against what most of your current code does.
- **Hold objects in `ref()`, not `reactive()`.** This follows your `.cursor/rules/vue.mdc`; 5 files in the code use `reactive()`.
- **Key `v-for` on the item's own id, never the index.** Again this follows `vue.mdc`; 7 files in the code key on the index.
- Write async code with `.then()` chains.
- Use `defineModel()` for v-model, and declare emits with a type: `defineEmits<{ ... }>()`.
- Write component tests with Vitest and Vue Test Utils, mounting with `shallowMount()`.

Existing code is left as it is; the rules only decide new code.

Still open (both skipped): how event handlers are named, and how a composable holds its state. Until a feature touches them, the best guesses stand: `handleX` names, and separate refs returned as an object. codeprint will ask again when a feature touches them.

`CLAUDE.md` is unchanged. New sessions only follow these rules once `CLAUDE.md` contains the line `@.codeprint/conventions.md`. You can add it yourself, or say yes next time codeprint offers.
