I added the Announcements page and a route for it. The type check (`vue-tsc --noEmit`) and ESLint on the new and changed files both pass with no errors. I haven't opened the page in a browser or called a real `/announcements` endpoint.

**Files**
- `src/pages/announcements/apis/type.ts`: the request type (`page`, `size`, optional `pinned`), the `Announcement` item, and the response type. The response follows the project's existing format: `ApiResponseData<{ list, total }>`.
- `src/pages/announcements/apis/index.ts`: `getAnnouncementListApi` calls `GET announcements` with the query parameters.
- `src/pages/announcements/index.vue`: one `el-card` per announcement showing the title, a "置顶" (pinned) tag, the author and the formatted `publishedAt`. It has a loading indicator, an empty state, pagination using the project's `usePagination`, and a "只看置顶" ("pinned only") switch that sends you back to page 1 and reloads the list.
- `src/router/index.ts`: a new `/announcements` → `/announcements/list` route with title "公告" and the `Bell` icon. The route name matches the component name, `Announcements`.

**Choices I made for you**
- **Pinned filter:** when the switch is on, the request sends `pinned=true`. When it's off, it sends no `pinned` parameter at all, so the server returns every announcement.
- **Response shape:** I assumed the data comes back as `{ list, total }`, like the project's tables API. If your backend uses different field names, only `type.ts` and the one `.then` block in the page need to change.
- **Who can see it:** the route is open to every logged-in user. The route skill suggests putting business pages under role-based routes, but you didn't name any roles. Moving it into `dynamicRoutes` with `meta.roles` would restrict it.
- **Language:** the page text is in Chinese to match the rest of the app.
