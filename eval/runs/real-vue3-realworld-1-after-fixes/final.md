Each article preview now has a "Save for later" bookmark button. Saved slugs are kept in the browser (localStorage) by a new Pinia store, and the navigation bar shows the saved count next to your username. Lint, type check and all 69 unit tests pass; I didn't run the Playwright end-to-end tests.

Nobody could answer questions during this run, so I didn't wait for you to approve the plan. Two of the three style questions were answered from a pre-set answers file in this environment, not by you. The third took my best guess.

**What changed**
- **New store** (`src/store/saved-articles.ts`): written as an options store with `slugs`, `count`, `isSaved(slug)` and `toggleSaved(slug)`. It uses the repo's existing `Storage` helper with the key `saved-articles`. Its tests are in `src/store/saved-articles.spec.ts`.
- **`ArticlesListArticlePreview.vue`**: the bookmark button sits next to the favorite button. It reads "Save for later" and changes to "Saved" when clicked; clicking again removes it. It calls the store directly, with no extra composable.
- **`AppNavigation.vue`**: a small bookmark icon and count follow the username link. The link's accessible name is still just the username, so the existing tests are unchanged.
- **Tests**: added for the toggle and for the count in the navigation bar.

**What I learned this time**
- Now sure: write Pinia stores as option stores with state, getters and actions.
- Now sure: keep logic in the component until a second component needs it; then move it to a composable.
- Best guess for now: give template conditions a name with a computed (`v-if="canEdit"`). Not confirmed.

**Decisions I made for you**
- The button checks a named `isSaved` computed instead of repeating the condition in the template (`src/components/ArticlesListArticlePreview.vue:87`).
- The count is hidden when nothing is saved (`src/components/AppNavigation.vue:30`).
- Saved articles are kept per browser, not per user, and stay after logging out (`src/store/saved-articles.ts:8`).
- I didn't ask about where data is fetched, because this feature fetches nothing from the server.

Run `/codeprint:codeprint review` to change any of these. Nothing waits on it.

To have every future session follow these conventions, add the line `@.codeprint/conventions.md` to `CLAUDE.md`. I haven't changed `CLAUDE.md`, and nothing is committed.
