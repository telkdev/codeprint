I scanned your code and saved what it shows in `.codeprint/profile.json`. Nothing else in the repo changed. Running the scan also created `.codeprint/.gitignore`, which keeps the scan's scratch files out of git.

**What your code already answers** (I'll follow these without asking):
- Components use `<script setup lang="ts">` with the script block first.
- Props are typed with a TypeScript type.
- Components use scoped styles.
- Event handlers are named `handleSomething`.
- Imports from other folders use the `@/` alias.
- Shared state lives in Pinia, and stores are written as setup functions.
- Component files outside `pages/` are named in PascalCase.
- Tests use `it('...')`.

**Where your code does both**, so I'll ask only if a feature needs it:
- **`async`/`await` or `.then()` chains**: the files are split about evenly (4 against 5).
- **What `v-for` uses as a key**: the loop index more often than an id (7 against 4).
- **`reactive()` or `ref()` for form or filter objects**: mostly `reactive()` (5 against 1).
- **Where data is fetched**: the count says "in the component", but that is misleading. Each page has its own `apis/` folder (`src/pages/login/apis/index.ts`, `src/pages/demo/composable-demo/apis/`), and components call those functions. In practice the server call sits in an API file and the component calls it from a handler.

**Too few examples to tell**: how emitted events are declared, how `v-model` is supported, and which test library and mounting style to use. Each has only one or two examples.

**One count I'd override**: the scan says components are grouped by type, but `AGENTS.md` and the folders say otherwise. Each page keeps its own `apis/`, `components/` and `composables/`, and only shared code goes in `src/common/` by type. I'll follow that layout. I left the saved result as it is for now and will correct it when a feature first needs it.

Habits that can only be found by reading the code were left for later: how loading and errors are shown, how composables return their state, and how much is commented. I'll look at those when a feature uses them.

When you ask me for a feature, I'll ask at most a few questions, and only about the open habits that feature uses. For anything you don't answer, I'll use my best guess.
