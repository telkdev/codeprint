B · Ask — nothing left to ask: your code and your answers settle every habit codeprint can ask about here

D · Remember — 7 confirmed, 0 left open; see .codeprint/conventions.md

I asked 7 questions over 2 rounds, and all of your answers are now saved in `.codeprint/conventions.md` as 24 rules. No source files were changed. Nobody was here to answer live, so the answers came from the stand-in answers file set up for this session.

**From now on, new code will:**
- Keep logic inside the component, and only move it into a composable in `src/hooks` once a second component needs it.
- Hold object state in `ref()`, not `reactive()`.
- Declare emits with a TypeScript type, `defineEmits<{ ... }>()`. Your code mostly lists event names, so this differs from my guess.
- Name event handlers for what they do (`select`, `hidePopper`), with no `on` or `handle` in front.
- Import from other folders with `@/`, and use `./` only for files in the same folder.
- Key `v-for` lists by the item's own id or value, never by the loop index. This also differs from my guess.
- Support `v-model` with a prop and an `update:x` emit, as `Pagination.vue` does. Your Vue version (`^3.2.45`) is too old for `defineModel()`.

**Settled by reading your code, without asking:**
- Loading is tracked with a `loading` boolean ref.
- When something fails, the component shows the error with `ElMessage.error`. There is no request wrapper that does this for you.
- Composables keep their state in separate refs and return them in a plain object.

**Two things to know:**
- The saved `v-model` rule says "modelValue prop and update:modelValue emit". You chose the pattern `Pagination.vue` uses, which names the prop `currentPage`. If you want new components to keep using named models like that, run `/codeprint:codeprint review` to reword it.
- Your existing code is left as it is; these rules only apply to new code. `CLAUDE.md` already imports the rules file, so new sessions will follow them.

Nothing is still open.
