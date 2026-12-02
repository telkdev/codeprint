I added the `FeedbackDialog` component and didn't wire it into any page. The type check (`vue-tsc --noEmit`) and ESLint both pass on the new files. I haven't run it in the browser or written tests for it.

**New files**
- `src/common/apis/feedback/index.ts` and `type.ts`: the two API calls, `GET feedback/categories` and `POST feedback`.
- `src/common/components/FeedbackDialog/useFeedbackDialog.ts`: loading the categories, the form state and rules, and the submit/cancel/close handlers.
- `src/common/components/FeedbackDialog/index.vue`: the dialog itself.

**Usage**
```vue
<FeedbackDialog v-model="feedbackVisible" @sent="id => ..." />
```

**Choices I made**
- **IDs are numbers.** I assumed the category ids and the new feedback id are numbers, and that the POST response looks like `{ data: { id } }`.
- **Categories load every time the dialog opens,** not when the page mounts. A page that never opens the dialog doesn't fetch them, and the list is fresh each time.
- **Message validation:** a message that is only spaces counts as empty. The message is trimmed before it's sent.
- **After a successful submit** it shows a success toast, closes the dialog, then emits `sent(id)`. The form resets once the closing animation finishes, including after Cancel.
- **On failure** it shows a toast and logs the error with `console.error`, following the "catch, toast, report" rule in the project conventions.

**Duplicate error toasts:** the axios setup in `src/http/axios.ts` already shows an error toast for every failed request. So when a request fails, the user sees two toasts: the specific one from axios and a general "submit failed" or "categories failed to load" one from the dialog. If that's too much, remove the `ElMessage.error` lines from the dialog's error handling.
