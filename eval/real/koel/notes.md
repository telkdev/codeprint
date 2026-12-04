# koel: what the code really does

Repo: https://github.com/koel/koel, commit `b5a0069bcc20c67ba6aff429e7c59b4db7f8c73e`, MIT licence. Scan only: a sparse clone of `resources/assets/js` (373 components, about 640 TypeScript files, 417 spec files) and the root files. Not installed, no features built.

This one is held out. Its `expected.json` was written after the scanner was changed for the other two projects, and the scanner was not changed again after scanning it. It is the fairest number here.

| Habit | Real convention | Evidence |
| --- | --- | --- |
| Components | `<script lang="ts" setup>` (371 of 373; 2 have a plain `<script lang="ts">` beside it) | |
| Props, emits | Typed: `defineProps<...>()` (209 files), `defineEmits<...>()` (102), never runtime | |
| v-model | `defineModel` (22 files); `update:modelValue` by hand in 4 | |
| Object state | `reactive()` (26 files) against `ref({` (2) | `stores/albumStore.ts` |
| Shared state | Neither Pinia nor Vuex: stores are plain objects with a `reactive()` state | `stores/*.ts` |
| Block order | Template first in all 371 | |
| Styling | Both: Tailwind classes in the template, and `<style lang="postcss" scoped>` in about 140 components | |
| Handlers | Mixed: `onX` (69 files) against `handleX` (5), and more files whose template binds plain verbs (`play`, `shuffle`, `createPlaylist`, `removeRule`). Until 0.5.2 this said consistent `onX`, counting only the two prefixes; the scan of 600 sampled files now reads on 36, handle 3, plain verbs 96 | |
| File names | PascalCase | |
| Folders | By type at the top (`components/`, `composables/`, `stores/`, `services/`), with domain subfolders inside `components/` | |
| Imports | `@/` alias (447 files) against `../` (2) | |
| Async | `async`/`await` (218 files) against `.then()` (4) | |
| Fetching | Stores call `http` from `@/services/http` (18 stores); 3 components call it directly | `stores/albumStore.ts` |
| v-for keys | Both: an id in 66 files, the index in 26 | |
| Tests | Testing Library through a harness (`h.render`), `it(...)`; no `mount` or `shallowMount` | `__tests__/TestHarness.ts` |

Judgement calls: v-model is 22 to 4, just under the scanner's 85% line; I call it settled. Styling I call split, because about 200 components have no style block and use Tailwind only, while about 140 add a scoped block.
