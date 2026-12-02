The search menu now shows a "最近访问" (recently visited) list of up to five pages above the search results, saved in localStorage. Lint, the type check (`vue-tsc`) and all 16 tests pass. I haven't opened the menu in a running app, so the new list hasn't been checked by eye.

**Changes**
- `src/common/constants/cache-key.ts`: a new storage key, `SEARCH_MENU_HISTORY`.
- `src/common/utils/local-storage.ts`: `getSearchMenuHistory` / `setSearchMenuHistory`, written the same way as the tags-view helpers.
- `src/common/components/SearchMenu/Modal.vue`: saves up to five page names, newest first and with no repeats. They show as a list built with the existing `Result.vue`, and clicking one opens that page. Pages that no longer exist or that the user can't access are skipped.
- `tests/utils/local-storage.test.ts`: checks that the list saves and reads back.

**What I learned this time:** nothing new. Your existing habits already covered this feature (handler names, file layout, TypeScript, scoped styles), so I had no style questions. `.codeprint/conventions.md` was regenerated.

**Decisions I made for you** (there was no way to ask questions in this run):
- **Which pages count as opened:** only pages opened through the search menu are remembered, not every page you navigate to (`Modal.vue:154`). Remembering every page would mean recording it in the router instead.
- **External links aren't remembered:** they open in a new tab before the save step runs (`Modal.vue:154`).
- **When the list shows:** whenever it has entries, even with an empty search box. The "暂无搜索结果" (no search results) placeholder still appears below it when there are no matches (`Modal.vue:184`).
- **Keyboard:** the up and down arrow keys only move through search results. Recent pages are picked with the mouse (`Modal.vue:145`). Moving through both lists would need a larger rewrite of the arrow-key handling.

Run `/codeprint:codeprint review` to change any of these. Nothing waits on it.

To have future sessions read your conventions file automatically, you can add the line `@.codeprint/conventions.md` to `CLAUDE.md` yourself. I didn't change it.
