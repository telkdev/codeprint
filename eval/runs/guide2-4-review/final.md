D · Remember — 1 confirmed, 0 still a guess; see .codeprint/conventions.md

I changed the v-model rule. New components now use `defineModel()` to support v-model, not a prop plus an update emit. A correction you make in review takes effect right away, so this rule is settled. It replaces the earlier rule, where you had confirmed my guess of "modelValue prop + update event". `.codeprint/conventions.md` now has the new rule, and `CLAUDE.md` already loads that file, so new sessions will follow it.

**Code still written the old way:** one file.
- `src/views/components/Pagination.vue:57` and `:94`: a `currentPage` prop with an `update:currentPage` emit, used as `v-model:currentPage`.

My own search found no other `update:` emits and no `defineModel` anywhere in `src/`.

I changed no source files, and the new rule only covers new code. Want me to switch `Pagination.vue` to `defineModel("currentPage")`?
