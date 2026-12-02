The search menu now shows the five most recently opened pages above the search results, and the list survives a reload because it's stored in localStorage. Tests (18), the type check and lint all pass. I haven't tried it in a running browser.

**How it works**
- Opening a page from the search menu (Enter or click) puts it at the front of the list. A page opened again moves back to the front, so it never appears twice, and only five are kept.
- The list appears under a "最近访问" heading as clickable tags, and clicking one opens that page.
- Only the route names are saved. Each time the menu opens they are matched against the menus the user can currently see, so a page they've lost access to, or one that was removed, drops out of the list.

**One thing to check:** I read "recently opened pages" as pages opened *through the search menu*. Pages reached from the sidebar or the tabs are not recorded. Tell me if you meant every page visited and I'll change it.

**Files**
- Added: `src/common/composables/useSearchMenuHistory.ts` and `tests/composables/useSearchMenuHistory.test.ts`
- Changed: `src/common/constants/cache-key.ts` (new storage key), `src/common/utils/local-storage.ts` (read and save helpers, same pattern as the others), `src/common/components/SearchMenu/Modal.vue`

**What I learned this time**
- Now sure: logic beyond simple wiring goes into its own `useX` composable straight away.

This answer came from a pre-filled answers file set for this run, not from someone answering live. It reverses the best guess (keep logic in the component) left by the earlier notes feature. If it's not really your style, `/codeprint:codeprint review` can change it.

I left out four other questions on your style because this feature doesn't touch them: it adds no component with v-model or its own events, and its test doesn't mount a component.

**Decisions I made for you**
- The recent-pages tags use the loop position as their key, following most of your code (`src/common/components/SearchMenu/Modal.vue:183`).

Run `/codeprint:codeprint review` to change either of these. Nothing waits on it.

Nobody was here to confirm adding your conventions file to `CLAUDE.md`, so I didn't. To add it by hand, put the line `@.codeprint/conventions.md` in `CLAUDE.md`. I haven't committed anything.
