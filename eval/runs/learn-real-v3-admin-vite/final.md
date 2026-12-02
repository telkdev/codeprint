D · Remember — 9 confirmed, 0 left open; see .codeprint/conventions.md

I asked 9 questions over 2 rounds, and all 9 got answers. Those answers came from the answers file set up for this run, since I had no way to ask you directly in this session. New code will now:
- Load data in a `useX` composable, and components call it instead of calling the API module directly.
- Move logic beyond simple wiring into its own composable straight away.
- Use `async`/`await` instead of `.then()` chains.
- Hold object state in `ref()`, not `reactive()`. This matches `.cursor/rules/vue.mdc`.
- Key `v-for` lists by the item's own id, never the index. This also matches `.cursor/rules/vue.mdc`.
- Support `v-model` with `defineModel()`.
- Declare emitted events with a TypeScript type.
- Test components with Vue Test Utils.
- Use `mount()` in component tests rather than `shallowMount()`.

Some of these go against what most of the existing code does:
- **Data loading:** 3 pages call the API modules directly.
- **Composables:** pages usually keep their logic inline.
- **Async code:** `.then()` appears in 5 files, `async`/`await` in 4.
- **Object state:** `reactive()` holds objects in 5 files, `ref()` in 1.
- **`v-for` keys:** 7 files key by the index.
- **Tests:** the one existing component test uses `shallowMount()`.

Existing code stays as it is; the rules only decide how new code is written.

Reading the code also settled 4 habits without a question:
- Composables return separate refs.
- Loading is tracked with a `loading` flag.
- Failures show an `ElMessage` toast.
- Logic stays in the component unless it needs a composable. This one was mixed (3 pages inline, 1 composable) and was then decided by your answer.

**Still open:** nothing.

I changed no source files. `.codeprint/conventions.md` now holds 24 rules, and `.codeprint/profile.json` records what each rule is based on.

`CLAUDE.md` doesn't import the rules yet. I didn't add the line because nobody was there to agree to it. The rules apply to new sessions once `CLAUDE.md` contains `@.codeprint/conventions.md`. You can add it yourself, or say yes the next time codeprint offers.
