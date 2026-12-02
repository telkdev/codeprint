I've added the Announcements page and its route at `/announcements/index`. `vue-tsc --noEmit` and ESLint both pass with no errors. I haven't run it against a real backend or opened it in the browser.

**What's in it**
- **Page** (`src/pages/announcements/index.vue`): one `el-card` per announcement showing the title, author and published time, with a red "置顶" (pinned) tag on pinned ones. There's a loading spinner over the list, an empty state that reads "暂无公告" (no announcements) or "加载失败" (failed to load), and the same pagination bar as the Element Plus demo page.
- **"Pinned only" switch**: turning it on or off goes back to page 1 and reloads the list. It's greyed out while a request is in flight.
- **Request and types** (`apis/index.ts`, `apis/type.ts`): `GET announcements` with `page`, `size` and an optional `pinned` parameter.
- **Loading logic** lives in `composables/useAnnouncements.ts`, following the repo conventions.
- **Route**: a new top-level menu entry titled "公告" (Announcements) with a bell icon, placed right after the dashboard.

**Choices I made without asking**
- **Response shape**: I assumed the server returns `{ list, total }` inside the repo's usual `{ code, data, message }` wrapper, the same as the existing table API. If your endpoint differs, change `apis/type.ts` and the two lines in the composable that read `list` and `total`.
- **`pinned` parameter**: it's only sent as `pinned=true` when the switch is on. When it's off the parameter is left out entirely, rather than sent as `pinned=false`.
- **Errors**: the shared HTTP client (`src/http/axios.ts`) already shows an error toast on any failed request, so the page doesn't add a second one. It just records the error, clears the list and logs it with `console.error`. The repo has no error-reporting service, so the log is the only "report".
- **Access**: the route has no role restriction, so every logged-in user can see it.
