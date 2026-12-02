I added `FeedbackDialog` in `src/common/components/FeedbackDialog/`. The type check (`vue-tsc --noEmit`) and ESLint both pass on it. It isn't used on any page, so I haven't seen it open in a browser or tried it against a real API.

**Usage:**
```vue
<FeedbackDialog v-model="feedbackVisible" @sent="(id) => ..." />
```

**What it does:**
- **Visibility:** the parent opens and closes it with `v-model`.
- **Categories:** the list is fetched from `GET /feedback/categories` each time the dialog opens, so it's always up to date.
- **Form:** both the category select and the message textarea are required. Validation runs before anything is sent.
- **Submit:** posts `{ categoryId, message }` to `POST /feedback` and shows a success message. Then it closes the dialog and emits `sent` with the new feedback's id.
- **Reset:** the form is cleared after the dialog closes, so the next open starts empty.

**Choices I made:**
- **Response shapes:** I assumed both calls use the project's usual `{ code, data, message }` wrapper. The category list is in `data`, and `POST /feedback` returns `data: { id: number }`. If the backend sends something different, change the types in `apis/type.ts`.
- **ID types:** category ids and the feedback id are numbers.
- **Where the API calls live:** they're in `FeedbackDialog/apis/`, not `src/common/apis`, following the project rule to keep a feature's code together.
- **Labels:** the title and text are in Chinese to match the rest of the app. The dialog is 30% wide, the same as the demo page's dialog.
- **Errors:** I added no extra error handling. Failed requests are reported by the project's existing request handler.

**Files added:**
- `src/common/components/FeedbackDialog/index.vue`
- `src/common/components/FeedbackDialog/apis/index.ts`
- `src/common/components/FeedbackDialog/apis/type.ts`
