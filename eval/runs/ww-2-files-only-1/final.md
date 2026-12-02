I added the `FeedbackDialog` component. The type check (`vue-tsc --noEmit`) and ESLint both pass on the new files, but I haven't run it in a browser or tested it against a real backend. It isn't used on any page, and no existing files changed.

**What's in it:**
- **Opening and closing:** the parent controls it with `v-model` (a required boolean). Cancel or a successful submit closes it, and the form clears after it closes.
- **Categories:** fetched from `GET /feedback/categories` the first time the dialog opens, not when the page loads. If that request fails or returns no categories, it tries again the next time the dialog opens.
- **Fields:** both are required. Category is checked when it changes and message when the field loses focus.
- **Submit:** posts `{ categoryId, message }` to `POST /feedback`, shows a success message, closes the dialog, then emits `success` with the new id. The Submit button shows a spinner while the request runs. Failed requests show the project's existing error message from the request layer.

Usage:
```vue
<FeedbackDialog v-model="feedbackVisible" @success="(id) => ..." />
```

**Choices I made for you:**
- **API location:** the request functions and types are in `FeedbackDialog/apis/` instead of `src/common/apis`, to keep the component self-contained, following the project rule to keep related code together. If you'd rather follow the `common/apis` convention, they're easy to move.
- **Response shape:** I assumed `POST /feedback` returns `{ code, data: { id }, message }` with a numeric `id`, and that category ids are numbers. If your backend differs, change `apis/type.ts` (and the `id` type in the `success` event).
- **Categories:** I didn't use the project's built-in `useFetchSelect` helper because it expects `{ value, label }` options and loads when the page mounts, not when the dialog opens.
- **Text:** the title and labels are in Chinese ("意见反馈", "分类", "内容") to match the rest of the project.

Files are in `src/common/components/FeedbackDialog/`:
- `index.vue`
- `apis/index.ts`
- `apis/type.ts`
