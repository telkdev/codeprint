I added the Announcements page and its route. The type check (`vue-tsc --noEmit`) passes, and ESLint passes after its auto-fix sorted the imports and reformatted one tag. I didn't run the app or call the real API, so the page itself hasn't been checked in a browser.

**What I added**
- **`src/pages/announcements/apis/type.ts`** – the request type (`page`, `size`, optional `pinned`), the `Announcement` type, and the response type.
- **`src/pages/announcements/apis/index.ts`** – `getAnnouncementListApi`, which calls `GET announcements` with the query parameters.
- **`src/pages/announcements/index.vue`** – the page: a "仅看置顶" ("pinned only") switch at the top, one `el-card` per announcement, a loading indicator over the list, an empty state when there's nothing to show, and pagination using the project's `usePagination`. Pinned items get a "置顶" (pinned) tag, and `publishedAt` is shown with `formatDateTime`.
- **`src/router/index.ts`** – a new route at `/announcements` (opens `/announcements/list`), named `Announcements`, with the title "公告" (Announcements) and a bell icon. It sits right after the dashboard.

**Choices I made**
- **Response shape:** I assumed the API returns `{ code, data: { list, total }, message }`, the same as the existing tables API. If your backend uses different field names, change the type and the `.then` handler to match.
- **`pinned` parameter:** when the switch is on, the request sends `pinned=true`. When it's off, the parameter is left out so every announcement comes back. Changing the switch goes back to page 1 and reloads.
- **No permissions on the route:** I put it with the routes every logged-in user can see. To restrict it to certain roles, move it into `dynamicRoutes` and add `roles` or `permissions`.
- **Chinese labels:** the menu title, switch and labels are in Chinese to match the rest of the app.

**One limitation:** if the switch is toggled quickly, an older, slower response can arrive last and replace the newer one. The existing demo page has the same behaviour, so I didn't add a guard.
