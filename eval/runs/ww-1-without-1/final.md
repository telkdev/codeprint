I added the Announcements page and its route. The type check (`vue-tsc --noEmit`) and ESLint on the changed files both pass with no errors. I haven't run the page in a browser or called the API.

**What I added**
- **Types** (`src/pages/announcements/apis/type.ts`): the request type has `page`, `size` and an optional `pinned`. Each announcement has `id`, `title`, `author`, `publishedAt` and `pinned`. The response is `ApiResponseData<{ list, total }>`, the same shape the project's existing tables API uses.
- **Request** (`src/pages/announcements/apis/index.ts`): `getAnnouncementListApi` calls `GET announcements` with `page` and `size` as query parameters.
- **Page** (`src/pages/announcements/index.vue`):
  - one `el-card` per announcement showing a "置顶" (pinned) tag, title, author and formatted publish time
  - a `v-loading` indicator while it loads, and an empty state when there are no results
  - `el-pagination`, using the project's `usePagination` composable
  - a "仅看置顶" (pinned only) switch that goes back to page 1 and reloads the list
- **Route** (`src/router/index.ts`): `/announcements` redirects to `/announcements/list`. The route is named `AnnouncementList` (the same as the component), has the menu title "公告" and a `Bell` icon.

**Choices I made without asking you**
- **How the switch filters:** when the switch is on, the page sends `pinned=true`. When it's off, it sends no `pinned` parameter at all. This assumes the backend filters on that parameter; if it expects a different name or format, only the line building the request in `index.vue` needs to change.
- **Response shape:** I assumed the server returns `data: { list, total }`, like the existing tables endpoint.
- **Who can see it:** the route goes in the always-available routes, so every logged-in user sees it. You didn't mention roles. If it should be restricted, move it to the permission-controlled routes and add `roles` or `permissions`.
- **Language:** the menu title and on-screen labels are in Chinese, to match the rest of the app.
