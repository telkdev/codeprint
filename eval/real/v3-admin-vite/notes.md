# v3-admin-vite: what the code really does

Repo: https://github.com/un-pany/v3-admin-vite, commit `c2c895d71d571e9c18c2453fa85469a479c79fc6`, MIT licence. 47 components, 13 composables, 5 Pinia stores, 3 test files. An admin template built on Element Plus, with Vue, Vue Router, Pinia and Element Plus APIs auto-imported. Checked by hand before `scan-vue.mjs` was run on it. Nothing from the repo is copied here; paths are given as evidence.

Before codeprint touched it: `pnpm install --frozen-lockfile` (with `--registry=https://registry.npmjs.org`, because the repo's `.npmrc` points at a mirror this sandbox cannot reach), `npx vue-tsc --noEmit`, `npx vitest run` (3 files, 14 tests) and `npx eslint .` all pass.

| Habit | Real convention | Evidence |
| --- | --- | --- |
| Components | `<script lang="ts" setup>` | every component with a script |
| Props | Typed: `defineProps<Props>()` | 11 components |
| Emits | Typed, but only one component emits | `layouts/components/Hamburger/index.vue` |
| v-model | `defineModel`, two examples | `common/components/SearchMenu/Modal.vue`, `Result.vue` |
| Object state | `reactive()` for forms, options and paging (8 files); one `ref({})` | `pages/login/index.vue`, `common/composables/usePagination.ts` |
| Shared state | Pinia setup stores, `defineStore` auto-imported (no `import ... from "pinia"` anywhere) | `src/pinia/stores/*.ts` (5) |
| Block order | Script first (44); 3 components have no script | |
| Styling | `<style lang="scss" scoped>` (36 of 37 style blocks); UnoCSS utility classes on some templates as well | |
| Handlers | Mixed: `handleX` in 9 files, no `onX`, and plain verbs in 8 (`toggleSidebar`, `closeSelectedTag` in the layouts; `resetSearch`, `getTableData` beside `handleSearch` in the demo table page). Until 0.5.2 this said consistent `handleX`, counting only the two prefixes | `pages/login/index.vue` |
| File names | Components are PascalCase, either `Name.vue` or `Name/index.vue`; route pages are kebab-case under `pages/` | `common/components/Notify/index.vue`, `layouts/components/Sidebar/Item.vue` |
| Folders | By feature: `pages/<feature>/` holds that page's `apis/`, `components/`, `composables/`; shared code in `common/` | `pages/login/{apis,components,composables}` |
| Imports | Aliases `@/` and `@@/` (= `src/common`) | `tsconfig.json`, `vite.config.ts` |
| Async | Both: `.then()` chains (5 files) and `await` (4 files). Split | `common/composables/useFetchSelect.ts`, `pages/login/index.vue` |
| Fetching | API modules (`apis/index.ts`) wrap `request()` from `@/http/axios`; pages and stores call `getXxxApi()` | `common/apis/tables/index.ts`, `pages/demo/element-plus/index.vue` |
| v-for keys | Both: `:key="index"` (6 files), a path (5 files). Split | |
| Tests | Vue Test Utils with `shallowMount`, one component test file; `it` in all three | `tests/components/Notify.test.ts` |
| Composable state (read) | Separate refs, returned as an object | `common/composables/useFetchSelect.ts` |
| Loading (read) | A `loading` boolean ref | `pages/demo/element-plus/index.vue` |
| Failure (read) | `ElMessage` toast | `src/http/axios.ts`, `pages/demo/element-plus/index.vue` |
| Vue imports (read) | Auto-imported (`unplugin-auto-import`) | `vite.config.ts`, `types/auto/auto-imports.d.ts` |

Judgement calls: "by feature" for folders describes where a new page's files go; shared components still sit in `common/components/` and `layouts/components/`, which a regex reading `components/` will take for "by type". Comments and UI text are in Chinese, which matters for how questions quote the repo.
