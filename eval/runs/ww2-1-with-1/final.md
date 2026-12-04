I've added the Announcements page and its route. The type check (`vue-tsc --noEmit`) and ESLint both pass with no errors. I haven't opened the page in a browser or called the real API.

**New files in `src/pages/announcements/`:**
- `apis/type.ts`: the request type (`page`, `size`, optional `pinned`), the `Announcement` item type (id, title, author, publishedAt, pinned), and the response type, which is `ApiResponseData<{ list, total }>` like the other APIs.
- `apis/index.ts`: `getAnnouncementListApi`, which calls `GET /announcements` with those query parameters.
- `composables/useAnnouncements.ts`: handles fetching, the `loading` flag and the "pinned only" state, using the existing `usePagination`. Turning the switch on or off goes back to page 1 and reloads the list.
- `index.vue`: one `el-card` per announcement, showing the title, a red "置顶" tag on pinned items, the author and the formatted date. It has a loading overlay, an empty state, the "pinned only" switch and `el-pagination`.

**Route:** `src/router/index.ts` now has `/announcements`, which redirects to `/announcements/list` (route name `AnnouncementList`). Its menu title is "公告", it uses the Bell icon, and the page is kept alive when you navigate away.

**Choices I made where your request left room:**
- **Backend contract:** I assumed the response has the same `{ list, total }` shape as the existing tables API. When the switch is on the page sends `pinned=true`; when it's off it sends no `pinned` parameter rather than `pinned=false`.
- **Who can see it:** I put the route among the routes every logged-in user can see, because you didn't mention any roles. The project's route guide suggests putting business pages in the role-controlled routes, so it's easy to move it there if access should be limited.
- **Language:** labels are in Chinese to match the rest of the app.
