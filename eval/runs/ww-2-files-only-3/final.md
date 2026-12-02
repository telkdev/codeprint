I added the `FeedbackDialog` component. `vue-tsc --noEmit` and ESLint on the new folder both pass, but I haven't run it in the browser or against a real backend. It isn't used on any page.

**Files** (all new, in `src/common/components/FeedbackDialog/`):
- `index.vue`: the dialog.
- `apis/index.ts`: the two requests, `getFeedbackCategoriesApi` (GET `feedback/categories`) and `createFeedbackApi` (POST `feedback`).
- `apis/type.ts`: the request and response types.

**Usage**
```vue
<FeedbackDialog v-model="feedbackVisible" @sent="(id) => ..." />
```
- The parent controls visibility with `v-model`, which is required.
- When a submit succeeds, the dialog shows a success message, closes, and emits `sent` with the new feedback's id.

**Choices I made without asking:**
- **Where the API code lives:** I put it inside the component's folder rather than `src/common/apis/feedback/`, following the AGENTS.md rule to keep a feature's code together. If you'd rather it be shared, it moves over without changes.
- **Response shape:** I assumed POST `/feedback` returns `{ code, data: { id }, message }`, the project's standard `ApiResponseData` format. I typed both `id` and `categoryId` as `number`.
- **Loading categories:** they're fetched each time the dialog opens, not once when the page loads, so the list stays current and a hidden dialog makes no request. I didn't use the existing `useFetchSelect` composable because it expects `{ value, label }` options, not `{ id, name }`.
- **Validation:** both fields are required, and a message that is only spaces is rejected.
- **Reset:** the form clears after the dialog closes. While a submit is in progress the button shows a loading spinner.
- **Failed submit:** the dialog stays open and the project's axios interceptor shows the error.
- **Text:** the labels and messages are in Chinese to match the rest of the project.
