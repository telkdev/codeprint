# Vue 3 habits

The habits codeprint knows for Vue 3 projects. Each entry gives the question in plain words, the options with the ids to use in the profile and in `batch.json`, how to find out what the repo does, and when the habit is worth one of the few questions.

Two kinds of entry:

- **Counted**: `scan-vue.mjs` counts files per option. The counts are regex matches, so for a habit the feature touches, open a couple of the example files before trusting a close call.
- **Read to find out**: no script can count it. Read up to eight relevant files and add the habit record to the profile yourself (see workflow, step 2). Only do this for habits the current feature touches.

The illustrations here are for recognising the options. In a question, never show these: show the real code for the feature being built.

| # | Id | Habit | How it is found |
| --- | --- | --- | --- |
| 1 | `vue.component-api` | How components are written | Counted |
| 2 | `vue.script-lang` | TypeScript or JavaScript in components | Counted |
| 3 | `vue.props-declaration` | How props are declared | Counted |
| 4 | `vue.emits-declaration` | How emitted events are declared | Counted |
| 5 | `vue.v-model` | How a component supports v-model | Counted |
| 6 | `vue.object-state` | How object state is held | Counted |
| 7 | `vue.composable-extraction` | When logic moves into a composable | Read |
| 8 | `vue.composable-state` | How a composable holds and returns its state | Read |
| 9 | `vue.state-library` | Which library holds shared state | Counted |
| 10 | `vue.store-style` | How Pinia stores are written | Counted |
| 11 | `vue.fetch-location` | Where data is fetched | Counted |
| 12 | `vue.loading-state` | How loading and failure are tracked | Read |
| 13 | `vue.error-reporting` | What the user sees when an action fails | Read |
| 14 | `vue.template-conditions` | Where template conditions live | Read |
| 15 | `vue.vfor-key` | What v-for uses as a key | Counted |
| 16 | `vue.file-naming` | How component files are named | Counted |
| 17 | `vue.folder-layout` | Where components live | Counted |
| 18 | `vue.block-order` | Order of blocks in a component file | Counted |
| 19 | `vue.styling` | How components are styled | Counted |
| 20 | `vue.handler-naming` | How event handlers are named | Counted |
| 21 | `vue.derived-state` | Computed values or watchers | Read (scan gives raw numbers) |
| 22 | `vue.early-return` | How conditions are laid out in script | Read |
| 23 | `vue.comments` | How much is commented | Read (scan gives raw numbers) |
| 24 | `vue.import-style` | How files import from other folders | Counted |
| 25 | `vue.auto-imports` | Whether Vue APIs are imported by hand | Read |
| 26 | `vue.async-style` | How async code is written | Counted |
| 27 | `vue.test-library` | Which library component tests use | Counted |
| 28 | `vue.test-mount` | How tests mount a component | Counted |
| 29 | `vue.test-naming` | How test cases are declared | Counted |

---

## Components

### 1. `vue.component-api`: How components are written

Ask: "How should the new components be written?"

- `script-setup`: `<script setup>` with `defineProps`, top-level bindings.
- `define-component`: `export default defineComponent({ setup() { ... } })`.
- `options-api`: `export default { data() { ... }, methods: { ... } }`.

Find out: counted, from the `<script>` tag and the default export.
Worth asking: almost never; repos are rarely split on this by choice. If it is split, it is usually a migration in progress: ask once which side new code goes on. Everything below about `defineProps` and friends assumes `script-setup`.

### 2. `vue.script-lang`: TypeScript or JavaScript in components

Ask: "Should the new components be TypeScript?"

- `ts`: `<script setup lang="ts">`.
- `js`: `<script setup>`.

Find out: counted, from `lang="ts"` on script tags.
Worth asking: only when split, and then it is also a migration question.

### 3. `vue.props-declaration`: How props are declared

Ask: "How should X declare its props?"

```ts
// type-based
interface Props { items: Item[]; dense?: boolean }
const props = withDefaults(defineProps<Props>(), { dense: false })
```

```ts
// runtime
const props = defineProps({
  items: { type: Array as PropType<Item[]>, required: true },
  dense: { type: Boolean, default: false },
})
```

Find out: counted, `defineProps<` against `defineProps({`.
Worth asking: when the feature adds a component with props and the repo is split or silent. Commonly split in repos that moved to TypeScript part-way.

### 4. `vue.emits-declaration`: How emitted events are declared

Ask: "How should X declare the events it emits?"

```ts
// typed
const emit = defineEmits<{ select: [id: string]; close: [] }>()
```

```ts
// runtime
const emit = defineEmits(['select', 'close'])
```

Find out: counted, `defineEmits<` against `defineEmits([` or `defineEmits({`.
Worth asking: when the feature adds a component that emits. It usually follows `vue.props-declaration`; if that one is being asked, guess this one to match instead of spending a second question.

### 5. `vue.v-model`: How a component supports v-model

Ask: "How should X support v-model?"

```ts
// define-model
const model = defineModel<string>({ required: true })
```

```ts
// prop-emit
const props = defineProps<{ modelValue: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
```

Find out: counted, `defineModel(` against `update:modelValue`. Check the Vue version: `defineModel` needs 3.4.
Worth asking: when the feature adds an input-like component. Often silent, because few components need it.

## State and logic

### 6. `vue.object-state`: How object state is held

Ask: "How should X hold its form state?"

```ts
// ref
const form = ref({ name: '', email: '' })
form.value.name = 'Ada'
```

```ts
// reactive
const form = reactive({ name: '', email: '' })
form.name = 'Ada'
```

Find out: counted, `ref({` against `reactive({`.
Worth asking: when the feature has an object of state (a form, filters, paging). It shapes every line that touches the state.

### 7. `vue.composable-extraction`: When logic moves into a composable

Ask: "Should this logic live in the component or in its own composable?"

- `inline`: logic stays in the component until a second component needs it.
- `extract`: anything beyond wiring (fetching, derived state, a few handlers) moves to a `useX` file straight away.

Find out: read. Compare the size of script blocks with the number of composables and how many places use each one. A repo full of single-use composables extracts early. The scan's `signals.composableFiles` is a starting number.
Worth asking: when the feature has a chunk of logic used by one component only. It decides whether a file exists at all, so rank it high.

### 8. `vue.composable-state`: How a composable holds and returns its state

Ask: "How should useX hold its state?"

```ts
// refs
const items = ref<Item[]>([])
const activeId = ref<string | null>(null)
return { items, activeId, select }
```

```ts
// reactive
const state = reactive({ items: [] as Item[], activeId: null as string | null })
return { state, select }
```

Find out: read every composable (there are rarely many) and look at the return statement.
Worth asking: when the feature adds a composable. It decides how every caller reads from it.

### 9. `vue.state-library`: Which library holds shared state

- `pinia`, `vuex`.

Find out: counted, from imports.
Worth asking: never by itself. If both are present, ask once where new shared state goes; that is a migration question.

### 10. `vue.store-style`: How Pinia stores are written

Ask: "How should the X store be written?"

```ts
// setup
export const useCartStore = defineStore('cart', () => {
  const lines = ref<Line[]>([])
  function add(line: Line) { lines.value.push(line) }
  return { lines, add }
})
```

```ts
// options
export const useCartStore = defineStore('cart', {
  state: () => ({ lines: [] as Line[] }),
  actions: { add(line: Line) { this.lines.push(line) } },
})
```

Find out: counted, from the second argument of `defineStore`.
Worth asking: when the feature adds a store. Repos have few stores, so this is often silent.

### 11. `vue.fetch-location`: Where data is fetched

Ask: "Where should X be loaded from the server?"

- `component`: the component that shows it calls the API in `onMounted` or a handler.
- `composable`: a `useX` composable owns the request; components call the composable.
- `store`: a store action owns the request; components read the store.
- `service`: a plain API module owns the request; components, composables or stores call it.

Find out: counted, by where `fetch(`, `axios.x(`, `useFetch(` and `api.x(` calls sit. Layered repos (a store calling an API module) show up under more than one option; read two files to see which layer the components actually talk to.
Worth asking: when the feature loads or saves data. It decides which files exist, so rank it first.

### 12. `vue.loading-state`: How loading and failure are tracked

Ask: "How should loading X be tracked?"

```ts
// flags
const loading = ref(false)
```

```ts
// status
const status = ref<'idle' | 'loading' | 'ready' | 'failed'>('idle')
```

Find out: read the places that fetch. Look for `isLoading`/`loading`/`pending` booleans against a single `status`/`state` value, and for a data-fetching library that settles it (`useAsyncState`, `useQuery`). Record it with `--rule` in the repo's own names: whether there is also an error ref is a separate fact, so name one only if the files keep one.
Worth asking: when the feature fetches and shows progress. It decides what the template checks.

### 13. `vue.error-reporting`: What the user sees when an action fails

Ask: "Is this how you would handle a save that fails?"

- `toast`: the user sees a toast or notification (from the handler, or from a request wrapper that already shows one).
- `error-state`: the error is kept in state and shown next to the control.

Find out: read handlers that save or delete. The scan's `signals.tryCatch` says roughly how much catching there is. Check where the message comes from: if a request wrapper or interceptor already shows it, say so in `--rule`, so new code does not add a second one.
Worth asking: when the feature has an action that can fail. Usually only one way fits the repo's UI kit, so this is the typical `rate` question.

### 14. `vue.template-conditions`: Where template conditions live

Ask: "Should the template check this directly, or through a named value?"

```vue
<!-- inline -->
<button v-if="items.length > 0 && !isLoading && user.canEdit">Edit</button>
```

```vue
<!-- computed -->
<button v-if="canEdit">Edit</button>
```

Find out: read templates. Count `v-if`/`v-show` expressions with `&&`, `||` or comparisons against plain identifiers.
Worth asking: when the feature has a condition with more than one part. Otherwise guess.

### 21. `vue.derived-state`: Computed values or watchers

Ask: "Should X be derived, or kept in sync by a watcher?"

```ts
// computed
const total = computed(() => lines.value.reduce((sum, l) => sum + l.price, 0))
```

```ts
// watch
const total = ref(0)
watch(lines, (value) => { total.value = value.reduce((sum, l) => sum + l.price, 0) }, { deep: true })
```

Find out: read. `signals.watch` and `signals.computed` give the raw ratio, but the question is what watchers are used for: side effects (fine either way) or copying state (the habit).
Worth asking: rarely. Most repos prefer `computed`; ask only if the repo visibly copies state with watchers and the feature has derived state.

### 22. `vue.early-return`: How conditions are laid out in script

Ask: "Which reads more like you?"

```ts
// early-return
if (!name) return
if (!canSave.value) return
await save(name)
```

```ts
// nested
if (name) {
  if (canSave.value) {
    await save(name)
  }
}
```

Find out: read ten or so functions with guards.
Worth asking: almost never as its own question. Guess from what you read.

## Files and layout

### 15. `vue.vfor-key`: What v-for uses as a key

- `id`: `:key="item.id"`. `index`: `:key="index"`.

Find out: counted, from `:key` in files with `v-for`.
Worth asking: no. Follow the repo; when silent, use a stable id.

### 16. `vue.file-naming`: How component files are named

- `pascal`: `OrderRow.vue`. `kebab`: `order-row.vue`.

Find out: counted, from file names outside `pages/` (file-based routing dictates names there).
Worth asking: only when split, and only if the feature adds a component file.

### 17. `vue.folder-layout`: Where components live

Ask: "Where should the new files go?"

- `by-type`: `src/components/`, `src/composables/`, `src/stores/`.
- `by-feature`: `src/features/orders/` (or `modules/`, `domains/`) holding that feature's components, composables and store together.

Find out: counted, from folder names. Look at the tree yourself too: this one is easy to see and easy for a regex to miss.
Worth asking: when the repo is split or the feature is the first of its kind. It decides every path, so rank it high. It is usually settled in the feature plan (step 3) rather than as a style question.

### 18. `vue.block-order`: Order of blocks in a component file

- `script-first`: script, template, style. `template-first`: template, script, style.

Find out: counted.
Worth asking: no. Follow the repo; when silent, script first.

### 19. `vue.styling`: How components are styled

Ask: "How should the new components be styled?"

- `scoped`: `<style scoped>` with plain class names.
- `modules`: `<style module>` and `:class="$style.card"`.
- `utility`: utility classes in the template (Tailwind, UnoCSS), no style block.
- `global`: a plain `<style>` block (often `lang="scss"`), neither scoped nor a module.

Find out: counted, from style tags and whether a utility CSS package is installed.
Worth asking: when the feature adds visible components and the repo is split, which happens in repos adopting a utility framework.

### 20. `vue.handler-naming`: How event handlers are named

- `on`: `onSubmit`, `onSelect`. `handle`: `handleSubmit`, `handleSelect`.
- `verb`: plain verb names with neither prefix: `save`, `changeLayer`, `setDates`.

Find out: counted, from onX and handleX function, const and method names, and from the names the template binds to events (`@click="changeLayer"`), each counted by its prefix or as `verb` when it has none. Without `verb`, a repo of `changeX` handlers with a few `handleX` files read as "handleX, 28 of 30 files".
Worth asking: only when split and nothing more important is open. A wrong guess is one rename.

### 23. `vue.comments`: How much is commented

- `doc-comments`: JSDoc on exported functions, composables and props.
- `sparse`: comments only where the code would surprise.

Find out: read. `signals.jsdocBlocks`, `signals.commentLines` and `signals.codeLines` give the density.
Worth asking: no. Match the density you see.

### 24. `vue.import-style`: How files import from other folders

- `alias`: `import { useCart } from '@/composables/useCart'`.
- `relative`: `import { useCart } from '../../composables/useCart'`.

Find out: counted, `@/` or `~/` against `../`. Same-folder `./` imports are normal in both and are not counted.
Worth asking: no. Follow the repo. If there is no alias configured, there is nothing to ask.

### 25. `vue.auto-imports`: Whether Vue APIs are imported by hand

- `explicit`: `import { ref, computed } from 'vue'` in every file.
- `auto`: no import; `unplugin-auto-import` or Nuxt provides them.

Find out: read. The scan reports `detected.autoImports` when the plugin is installed; then check whether files really omit the imports.
Worth asking: no. This is a fact about the build, not a preference. Get it right silently.

### 26. `vue.async-style`: How async code is written

- `async-await`, or `then` (`.then()` chains).

Find out: counted.
Worth asking: no. Follow the repo.

## Tests

### 27. `vue.test-library`: Which library component tests use

- `test-utils`: `mount` from `@vue/test-utils`, assertions on the wrapper.
- `testing-library`: `render` and `screen` from `@testing-library/vue`, assertions on what the user sees.

Find out: counted, from imports in test files.
Worth asking: only if both are present. If there are no tests at all, ask in the feature plan whether to write any; that is not a style question.

### 28. `vue.test-mount`: How tests mount a component

- `mount`: full mount, real children. `shallow`: `shallowMount`, children stubbed.

Find out: counted.
Worth asking: when the feature's tests cover a component with children and the repo is split.

### 29. `vue.test-naming`: How test cases are declared

- `it`: `it('emits select with the id')`. `test`: `test('emits select with the id')`.

Find out: counted. While reading, also note the sentence style ("should emit" against "emits") and whether tests sit next to the component or in a `tests/` folder, and follow both.
Worth asking: no.

---

## Adding a habit

1. Add an entry here: id, plain question, options with ids, how to find out, when it is worth asking.
2. If files can be counted for it, add a detector to `DETECTORS` in `scripts/scan-vue.mjs` with a `rule` sentence per option, and extend the fixture expectations in `test/` and `eval/fixtures/*/expected.json`.
3. Run `npm test` and `npm run eval`.
