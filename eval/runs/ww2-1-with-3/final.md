I added the Announcements page. The type check (`vue-tsc --noEmit`) and ESLint on the new and changed files both pass. I haven't run it in the browser or against a real `/announcements` endpoint.

**What I added:**
- **Types** (`src/pages/announcements/apis/type.ts`): the request type has `page`, `size` and an optional `pinned`. The response is `ApiResponseData<{ list: AnnouncementData[], total: number }>`, the same shape as the existing tables API.
- **Request** (`src/pages/announcements/apis/index.ts`): `getAnnouncementListApi` sends `GET announcements` with those as query parameters.
- **Data logic** (`src/pages/announcements/composables/useAnnouncements.ts`): this holds the loading flag, the list and the pinned switch, and uses the project's `usePagination` to reload when the page or page size changes. It uses `.then()` chains, as your conventions ask.
- **Page** (`src/pages/announcements/index.vue`): one `el-card` per announcement, keyed by `id`. Each shows the title with a "置顶" (pinned) tag when pinned, the author, and `publishedAt` formatted with `formatDateTime`. The whole list has a loading spinner and pagination at the bottom.
- **Route** (`src/router/index.ts`): `/announcements/list`, named `Announcements`, titled 公告 with the `Bell` icon. It sits right after the dashboard.

**Choices I made without asking:**
- **Filter parameter:** turning on "仅看置顶" (pinned only) sends `pinned=true`. Turning it off leaves the parameter out entirely rather than sending `pinned=false`. Switching it in either direction goes back to page 1 and reloads.
- **Response shape:** I assumed `/announcements` returns `{ list, total }` like the tables API. If your backend uses different field names, `type.ts` and the `.then` in the composable need to change.
- **Who can see it:** I made it a route every logged-in user can open, with no role or permission check. Moving it into `dynamicRoutes` with `roles` would restrict it.
- **Language:** the text on the page is in Chinese to match the rest of the app.
- **Empty state:** I added an `el-empty` ("暂无公告", no announcements) when the list is empty, which you didn't ask for.
