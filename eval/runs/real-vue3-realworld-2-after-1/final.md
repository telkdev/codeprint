The popular tags sidebar now shows "Loading tags..." while the tags load, and "Could not load tags" with a Retry button if they fail, instead of an empty box. Clicking Retry fetches the tags again. All 72 unit tests pass, and lint and type-check are clean. I didn't run the Playwright end-to-end tests.

**What changed**
- `src/composable/use-tags.ts`: the request now goes through your `useAsync` helper, which gives a `tagsLoading` flag. A new `tagsError` flag is set when the request fails, and is cleared again on retry.
- `src/components/PopularTags.vue`: the component no longer waits for the tags before it shows anything, so it can display the loading, error and list states itself. The Retry button calls `onRetry`.
- `src/pages/Home.vue`: removed the `<Suspense>` wrapper around `PopularTags`. Its old "Popular tags are downloading..." text is replaced by "Loading tags...".
- `src/components/PopularTags.spec.ts`: added tests for the loading text, the error with its Retry button, and a retry that succeeds.

**What I learned this time**
- Now sure: fetch data in a composable; components call the composable. Your answer came from a saved answer file in this environment, not from the browser page.
- From reading your code, I also noted that loading is tracked with a boolean flag from `useAsync`, and that errors are kept in state and shown inline, as on the Login, Register and Settings pages.

No decisions were left to guesses on this one. To have every future session read your conventions, add this line to `CLAUDE.md`:
```
@.codeprint/conventions.md
```
