# vue3-realworld: what the code really does

Repo: https://github.com/mutoe/vue3-realworld-example-app, commit `741c215ef0f674f90fcb03c5493a1b3a3a7f1b03`, MIT licence. 22 components, 5 composables, 1 Pinia store, 25 unit test files. Checked by hand before `scan-vue.mjs` was run on it. Nothing from the repo is copied here; paths are given as evidence.

Before codeprint touched it: `pnpm install --frozen-lockfile`, `pnpm type-check`, `npx vitest run` (25 files, 63 tests) and `npx eslint .` all pass.

| Habit | Real convention | Evidence |
| --- | --- | --- |
| Components | `<script setup lang="ts">` everywhere | every `.vue` file |
| Props | Typed: `defineProps<Props>()`, `withDefaults` for defaults | 7 components, e.g. `src/components/AppPagination.vue`, `src/components/ArticlesListNavigation.vue` |
| Emits | Typed call signatures: `defineEmits<{ (e: 'page-change', index: number): void }>()` | 5 components |
| v-model | No component supports v-model | none |
| Object state | `reactive()` for forms | `src/pages/Login.vue`, `Register.vue`, `EditArticle.vue`, `Settings.vue` |
| Shared state | Pinia, one setup store | `src/store/user.ts` |
| Block order | Template first, then script, then (rarely) style | all 22 components |
| Styling | Mostly no style block (the RealWorld theme is a global stylesheet). The 3 components that have styles use `<style scoped>` | `ArticleDetailMeta.vue`, `pages/Article.vue`, `pages/Profile.vue` |
| Handlers | Mixed: `onX` where a handler is named for its event (`onSubmit`, `onLogout`, `onPageChange`, `onDelete`) in 4 files; plain verbs (`submitComment`, `login`, `addTag`) in 6. Until 0.5.2 this said consistent `onX`, because the scanner counted only the two prefixes | `pages/Settings.vue`, `components/AppPagination.vue` |
| File names | PascalCase components; composables kebab-case (`use-profile.ts`) | |
| Folders | By type: `components/`, `pages/`, `composable/`, `store/`, `utils/` | |
| Imports | An alias rooted at `src/` (`import { api } from 'src/services'`): 128 imports, 1 relative `../` | `tsconfig.json` paths |
| Async | `async`/`await`, with `.then(res => res.data.x)` only to unwrap a response inside an `await` | `composable/use-profile.ts` |
| Fetching | Both: pages and components call the generated `api` client directly for actions (`Login.vue`, `Settings.vue`, `ArticleDetailCommentsForm.vue`); composables own loading (`use-articles.ts`, `use-profile.ts`, `use-tags.ts`). Split. | |
| v-for keys | A stable value from the item (`article.slug`, `comment.id`, `tag`, `link.name`); never the index | 12 lists |
| Tests | Testing Library `render`, `it(...)`, inside `describe` | 25 spec files |
| Mounting | Neither `mount` nor `shallowMount`: Testing Library's `render` | |
| Composable state (read) | Separate refs, returned as an object | `use-profile.ts`, `utils/use-async.ts` |
| Loading (read) | A boolean (`active`, exposed as `favoriteProcessGoing`) through `useAsync` | `utils/use-async.ts` |
| Failure (read) | Kept in state and listed next to the form (`errors` ref) | `pages/Settings.vue`, `pages/Login.vue` |
| Vue imports (read) | Imported by hand | every file |

"Consistent `scoped`" rests on the 3 files that have any style at all.
