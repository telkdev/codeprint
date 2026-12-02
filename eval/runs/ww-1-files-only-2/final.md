The Announcements page is in place at `/announcements/list`, and both the type check (`vue-tsc --noEmit`) and ESLint pass on the new files. I didn't open it in a browser or call a real backend, so how it looks and the request itself are untested.

**Files**
- `src/pages/announcements/apis/type.ts`: the request type (`page`, `size`, optional `pinned`), the announcement fields, and the response type.
- `src/pages/announcements/apis/index.ts`: `getAnnouncementsApi`, which calls `GET announcements` through the project's shared request helper.
- `src/pages/announcements/index.vue`: one `el-card` per announcement showing the title, a "置顶" (pinned) tag, the author and the formatted publish time. It has a loading indicator, an empty-state message, pagination, and the "仅看置顶" ("pinned only") switch.
- `src/router/index.ts`: a new sidebar menu entry titled "公告" ("Announcements") with a bell icon, placed right after the Dashboard.

**Choices I made without asking**
- **Response shape:** I assumed the endpoint returns `{ list, total }` wrapped in the project's standard response format, the same as the existing tables API. If your backend returns something else, the response type and the page's loading code need to change.
- **Pinned filter:** when the switch is on, the request adds `pinned=true`. When it's off, `pinned` isn't sent, so you get all announcements. Turning the switch on or off sends you back to page 1 and reloads the list.
- **Who can see it:** I put the route with the routes every logged-in user can open. The project's route guide recommends role-restricted routes for most business pages, but you didn't name any roles. To limit access, move it into the role-restricted routes and set `roles`.
- **Page text:** labels are in Chinese to match the rest of the app.
