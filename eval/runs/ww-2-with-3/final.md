I added `FeedbackDialog` in `src/common/components/FeedbackDialog/` and didn't wire it into any page. The type check (`vue-tsc --noEmit`) and ESLint both pass. I haven't run it against a real backend.

**Files**
- `index.vue`: the dialog. The parent shows and hides it with `v-model`, and it emits `sent` with the new feedback's id when the post succeeds.
- `composables/useFeedbackForm.ts`: loads the categories, holds the form state and validation rules, and submits. It tracks loading and errors with `isLoadingCategories`, `isSubmitting` and `error` refs.
- `apis/index.ts` and `apis/type.ts`: `GET feedback/categories` and `POST feedback`, written the same way as the existing API modules.

Usage: `<FeedbackDialog v-model="visible" @sent="id => ..." />`

**Choices I made**
- **Response shapes:** the categories endpoint returns `{ id: number, name: string }[]` and `POST /feedback` returns `{ id: number }`, both in the usual `ApiResponseData` envelope. Change `apis/type.ts` if the backend uses string ids or a different shape.
- **When categories load:** the first time the dialog opens, not when the component mounts. If loading fails, the next open tries again.
- **Validation:** both fields are required, and a message that is only spaces counts as empty. The message is trimmed before it's sent.
- **Errors:** a failed submit keeps the dialog open and doesn't emit `sent`. The existing axios interceptor already shows a toast for request errors, so I didn't add a second one. "Reporting" the error is just `console.error`, because the repo has no error-tracking service.
- **Resetting:** the form clears after the dialog finishes closing, so it opens empty next time.
- **Text:** the labels are in Chinese to match the rest of the app.

`eslint --fix` moved `defineEmits` above `defineModel` and reordered the imports to satisfy the repo's lint rules.
