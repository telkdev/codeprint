I added the Announcements page and its route. The type check (`vue-tsc --noEmit`) and ESLint on the new and changed files both pass with no errors. I haven't run it in the browser or against a real `/announcements` endpoint.

**What I added** (all under `src/pages/announcements/`):
- **`apis/type.ts`**: the request type takes `page`, `size` and an optional `pinned`. The response type uses the project's usual wrapper, with `list` and `total` inside it. Each announcement has `id`, `title`, `author`, `publishedAt` and `pinned`.
- **`apis/index.ts`**: `getAnnouncementListApi` calls `GET announcements` with those query parameters.
- **`composables/useAnnouncements.ts`**: does the loading, using the existing `usePagination` helper. Turning the switch on or off goes back to page 1 and reloads the list.
- **`index.vue`**: the "仅看置顶" (pinned only) switch, one `el-card` per announcement with a "置顶" tag on pinned ones, then the author and formatted date, a loading spinner over the list, and pagination.
- **Route** in `src/router/index.ts`: `/announcements` → `/announcements/list`, named `Announcements`, titled "公告", with the `Bell` icon.

**Choices I made without asking:**
- **The `pinned` filter is only sent when the switch is on** (`pinned=true`). When it's off, the parameter is left out, so the server returns every announcement rather than only unpinned ones.
- **The response is assumed to look like `{ list, total }`**, the same as the existing tables API. If your backend uses different field names, change them in `type.ts` and in the composable.
- **The route is open to every logged-in user.** I put it in `constantRoutes` because you didn't mention permissions. To restrict it, move it to `dynamicRoutes` and add `roles` or `permissions`.
- **Labels are in Chinese** to match the rest of the app.
- **On a failed request**, the project's existing request handler already shows the error toast, so I didn't add a second one. The page logs the error to the console and shows an empty state saying "加载失败" (failed to load).
