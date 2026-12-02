The "Save for later" bookmark is in. Each article preview has a toggle button, the saved slugs live in a new Pinia store that saves them to localStorage, and a logged-in user sees the count next to their name in the navigation bar. Lint and type-check pass, and all 69 unit tests pass, including the new ones. I didn't run the Playwright end-to-end tests.

**What changed**
- **New store** (`src/store/saved-articles.ts`): holds the saved slugs, the count, a check for whether a slug is saved, and an action that adds or removes one. It loads and saves through the existing `Storage` helper under the key `saved-articles`.
- **Article preview** (`ArticlesListArticlePreview.vue`): a bookmark button next to the heart. It reads "Save for later", then "Saved" once clicked, and clicking again removes it.
- **Navigation bar** (`AppNavigation.vue`): a bookmark icon with the count after the username link. It is hidden when nothing is saved.
- **Tests**: a spec for the new store, plus new cases in `AppNavigation.spec.ts` and `ArticlesListArticlePreview.spec.ts`.

**What I learned this time**
- Now sure: write Pinia stores as option stores with state, getters and actions.

That came from your answer to the one style question I had: how the new store should be written. Your existing `src/store/user.ts` is written the other way, as a setup store (a function). I left it alone. Say if you want it converted to match.

**Decisions I made for you**
- Saved slugs are shared across everyone who uses this browser, not kept per user (`src/store/saved-articles.ts:4`).
- The bookmark button shows to everyone, but the count only appears for a logged-in user, because it sits next to the username (`src/components/ArticlesListArticlePreview.vue:28`, `src/components/AppNavigation.vue:29`).

Run `/codeprint:codeprint review` to change any of these. Nothing waits on it.

Your style notes are in `.codeprint/conventions.md`. To have every session read them, add the line `@.codeprint/conventions.md` to `CLAUDE.md`. I didn't, because nobody was here to say yes.
