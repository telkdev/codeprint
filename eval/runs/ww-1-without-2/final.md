I added the Announcements page. The type check (`vue-tsc --noEmit`) and ESLint on the changed files both pass. I haven't run the app or called a real `/announcements` endpoint.

**What I added**
- **`src/pages/announcements/apis/type.ts`**: the request type (`page`, `size`, optional `pinned`), an `Announcement` type with the five fields you listed, and the response type in the project's usual `ApiResponseData<{ list, total }>` shape.
- **`src/pages/announcements/apis/index.ts`**: `getAnnouncementListApi`, which calls `GET announcements` with the values as query parameters.
- **`src/pages/announcements/index.vue`**: one `el-card` per announcement showing the title, a "置顶" (pinned) tag when pinned, the author and the formatted publish time. It has a loading spinner, an empty-state message and an `el-pagination`, using the project's `usePagination` helper.
- **`src/router/index.ts`**: a new menu item at `/announcements` (named `Announcements`, Bell icon, kept alive between visits), placed after the dashboard.

**Choices I made without asking**
- **Response shape:** I assumed the backend returns `{ list, total }`, like the existing tables API. If it uses different field names, change them in `type.ts` and the page.
- **The "pinned only" switch:** when it's on, the request sends `pinned=true`. When it's off, the parameter is left out so all announcements come back. Flipping the switch jumps back to page 1 and reloads.
- **No permissions:** the route is open to every logged-in user.
- **Labels in Chinese:** the menu title ("公告"), the switch label and the empty message are in Chinese to match the rest of the app.
