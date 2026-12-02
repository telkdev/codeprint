The sidebar now shows "Loading tags..." while the tags load. If the request fails, it shows "Could not load tags" with a Retry button instead of an empty box. Lint, type check and all 72 unit tests pass. I didn't run the Playwright end-to-end tests, and nothing there refers to the old loading text.

**What shipped (4 files changed)**
- `src/composable/use-tags.ts`: has a `tagsLoading` and a `tagsError` flag, and the request is wrapped in try/catch/finally.
- `src/components/PopularTags.vue`: shows the loading text, then either the error with Retry or the tag list. Retry calls `fetchTags` again. The component no longer waits for the tags before it renders. Before, a failed request left the box empty.
- `src/pages/Home.vue`: the `<Suspense>` wrapper and its "Popular tags are downloading..." text around `<PopularTags />` are gone, because the component now shows its own loading text.
- `src/components/PopularTags.spec.ts`: three new tests for the loading text, the failure message, and Retry loading the tags again.

**What I learned this time**
- Now sure: data is fetched in a composable, and components call the composable. That was the only question. Your answer came from a saved answers file this run used, not from a live prompt.
- I read the five composables to check how they hold state. All of them return separate refs, so that habit is now settled.

I skipped one other open question, whether to give template conditions a computed name. Every condition here is a single flag, so both styles would produce the same code.

**Decisions I made for you**
- The error is a true/false flag, not the error object, because the message is fixed text (`src/composable/use-tags.ts:7`).
- Vue functions are imported by hand, as in the rest of the repo (`src/composable/use-tags.ts:1`).
- `fetchTags()` starts without being awaited during setup, so the loading text can show (`src/components/PopularTags.vue:40`).
- Retry calls `fetchTags` directly rather than through a separate `onRetry` handler (`src/components/PopularTags.vue:13`).

You can change any of these with `/codeprint:codeprint review`. Nothing waits on it.

If you want every future session to read your conventions, you can add the line `@.codeprint/conventions.md` to `CLAUDE.md`. I didn't edit `CLAUDE.md`.
