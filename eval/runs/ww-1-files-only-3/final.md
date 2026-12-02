The Announcements page is in place at `/announcements` and has its own menu entry. The type check (`vue-tsc --noEmit`) and ESLint both pass on the changed files. I haven't run it in a browser or against a real backend.

**What I added**
- `src/pages/announcements/apis/type.ts`: the request type (`page`, `size`, optional `pinned`), the announcement item type (`id`, `title`, `author`, `publishedAt`, `pinned`) and the response type.
- `src/pages/announcements/apis/index.ts`: `getAnnouncementsApi`, which calls `GET announcements` the same way the existing API files do.
- `src/pages/announcements/index.vue`: one `el-card` per announcement showing the title, a "置顶" (pinned) tag when it applies, the author and the formatted publish time. The outer card shows a loading spinner, there's an empty state when nothing comes back, and `el-pagination` uses the project's `usePagination`.
- `src/router/index.ts`: a route named `Announcements` with a `Bell` icon, placed right after Dashboard.

**Choices I made**
- **Response shape:** I assumed the backend returns `{ code, data: { list, total }, message }`, the same shape as the existing tables API. If your endpoint returns a different shape, change the type and the two lines that read `data.list` and `data.total`.
- **"Pinned only" switch:** when it's on, the request adds `pinned=true`. When it's off, the parameter isn't sent at all, so all announcements come back. Changing the switch goes back to page 1 and reloads.
- **Menu text:** the title is "公告" and the switch label is "仅看置顶", in Chinese to match the rest of the app.
- **Access:** anyone logged in can open the page, because I didn't set any roles or permissions on the route.
