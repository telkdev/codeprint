I added the Announcements page at `/announcements/list`. The type check (`vue-tsc --noEmit`) and ESLint both pass on the new and changed files. I haven't run it against a real backend or opened it in the browser.

**What I added**
- **Types** (`src/pages/announcements/apis/type.ts`): the request takes `page`, `size` and an optional `pinned`. Each announcement has `id`, `title`, `author`, `publishedAt` and `pinned`.
- **Request** (`src/pages/announcements/apis/index.ts`): `getAnnouncementsApi` calls `GET /announcements` with those as query parameters.
- **Composable** (`src/pages/announcements/composables/useAnnouncements.ts`): it loads the list, tracks `loading` and handles pagination. Turning the "pinned only" switch on or off goes back to page 1 and reloads.
- **Page** (`src/pages/announcements/index.vue`): one `el-card` per announcement, showing the title, author and publish time. Pinned ones get a "置顶" tag. The list has a loading indicator, an empty state ("暂无公告") and pagination underneath.
- **Route** (`src/router/index.ts`): a sidebar item titled "公告" with a Bell icon.

**Choices I made without a spec**
- **Response shape:** I assumed `{ list, total }` inside the usual `ApiResponseData` wrapper, the same as the existing `tables` API.
- **Pinned filter:** the request sends `pinned=true` only when the switch is on. When it's off, the parameter is left out rather than sent as `false`.
- **Access:** the route is in `constantRoutes`, so every logged-in user can see it. No roles were given; if it should be restricted, move it to `dynamicRoutes` and add `roles`.
- **Text:** labels are in Chinese to match the rest of the app.
