I added the `FeedbackDialog` component. The type check (`vue-tsc --noEmit`) and ESLint both pass on it. I haven't run it against a real backend, and it isn't used on any page.

**Files** (all new, in `src/common/components/FeedbackDialog/`)
- `index.vue`: the component.
- `apis/index.ts`: the two API calls, `getFeedbackCategoriesApi` (GET `/feedback/categories`) and `createFeedbackApi` (POST `/feedback`). Both use the project's `request` helper.
- `apis/type.ts`: the request and response types, using the existing `ApiResponseData<T>` wrapper.

**Usage**
```vue
<FeedbackDialog v-model="visible" @sent="id => ..." />
```

**Choices I made**
- **API location:** the API calls sit next to the component instead of in `src/common/apis`, following the AGENTS.md rule to keep a feature's code together. Nothing else uses these endpoints.
- **Response shape:** I assumed POST `/feedback` returns `{ code, data: { id }, message }` like the other endpoints, and that `id` and `categoryId` are numbers.
- **Success signal:** on success the dialog shows a "反馈已提交" ("feedback submitted") toast, closes itself, then emits `sent(id)` with the new feedback's id.
- **Loading categories:** they're fetched each time the dialog opens, so the list stays current and a failed load can be retried by reopening. I didn't reuse `useFetchSelect` because it expects `{ value, label }` options and loads on mount.
- **Validation:** a message of only spaces counts as empty. The submit button shows a spinner while the request runs.
- **Reset:** the form clears after the close animation, so the next open starts empty.
- **Text:** the labels are in Chinese, like the rest of the project.
