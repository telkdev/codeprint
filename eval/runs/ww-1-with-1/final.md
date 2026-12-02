I added the Announcements page and its route. The type check (`vue-tsc --noEmit`) and ESLint both pass on the new code. I haven't run it in a browser or against a real backend, and I didn't add tests.

**New and changed files**
- `src/pages/announcements/apis/type.ts`: the request type is `{ page, size, pinned? }`. Each announcement has `id, title, author, publishedAt, pinned`. The response type is `ApiResponseData<{ list, total }>`.
- `src/pages/announcements/apis/index.ts`: `getAnnouncementListApi` calls `GET announcements` with those values as query parameters.
- `src/pages/announcements/composables/useAnnouncements.ts`: holds the loading flag, any error, the list and the "pinned only" switch state. It uses the project's existing `usePagination`.
- `src/pages/announcements/index.vue`: shows the "只看置顶" (pinned only) switch, one `el-card` per announcement with a "置顶" (pinned) tag, a loading spinner over the list, an empty state, an error state with a retry button, and `el-pagination`.
- `src/router/index.ts`: adds the route `/announcements/list` (name `AnnouncementList`, title "公告", Bell icon).

**Choices I made**
- **Response shape:** I assumed `{ list, total }`, the same as the existing tables API. Change it in `type.ts` if your backend returns something else.
- **The pinned filter:** turning the switch on sends `pinned=true`; turning it off sends no `pinned` parameter, so the list shows all announcements. Toggling it goes back to page 1 and reloads.
- **Route access:** the route is open to every logged-in user, because you didn't name any roles. To restrict it, move it to `dynamicRoutes` and add `roles` or `permissions`.
- **Error toast:** when loading fails, the page saves the error and shows it with a retry button. It doesn't show its own toast because the axios interceptor already shows one. There's no error-reporting utility in the repo, so failures aren't reported anywhere.
- **Dates:** `publishedAt` is shown exactly as the backend sends it, without formatting.
