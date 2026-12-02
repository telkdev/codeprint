I added `FeedbackDialog` in `src/common/components/FeedbackDialog/`. It isn't used on any page. The type check (`vue-tsc --noEmit`) and ESLint on the new folder both pass. Nothing calls the component yet, so it hasn't been run against a real backend.

**Usage**
```vue
<FeedbackDialog v-model="feedbackVisible" @sent="id => ..." />
```

**What it does**
- **Categories:** fetched from `GET /feedback/categories` the first time the dialog opens, and kept for later opens.
- **Form:** both fields are required. The category is checked when it changes and the message when the textarea loses focus.
- **Submit:** posts `{ categoryId, message }` to `POST /feedback`. On success it shows a toast, closes the dialog and emits `sent` with the new `id`. The submit button shows a spinner while the request runs.
- **Errors:** if loading or submitting fails, it shows an error toast and logs to `console.error`. The dialog stays open so the user can try again.
- **Reset:** the form clears once the dialog has finished closing.

**Files**
- `index.vue`: the dialog and form.
- `composables/useFeedbackForm.ts`: the requests, loading and error state, and form data.
- `apis/index.ts` and `apis/type.ts`: the two API calls and their types.

**Choices I made**
- **API location:** the API code sits inside the component's folder, like `src/pages/login/apis`, rather than in `src/common/apis`.
- **Response shape:** I assumed the POST returns `ApiResponseData<{ id: number }>` and that ids are numbers. If the backend sends the id elsewhere or as a string, change the types in `apis/type.ts` and the return in `useFeedbackForm.ts`.
- **"Report" the error:** the repo has no error-reporting tool, so errors only go to `console.error`.
- **Error messages show twice:** the shared Axios setup in `src/http/axios.ts` already shows a toast for request errors. Following the "catch, toast, report" convention means a failed request shows two toasts: the general one and "反馈提交失败" ("feedback submission failed"). Delete the `ElMessage.error` lines in the composable if you only want one.
