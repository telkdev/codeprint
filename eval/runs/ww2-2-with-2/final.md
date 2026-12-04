I've added `FeedbackDialog` in `src/common/components/FeedbackDialog/`, and it isn't wired into any page. The type check (`vue-tsc --noEmit`) and ESLint on the new folder both pass. Nothing has been run in the browser or against a real backend.

**How a parent uses it:**
```vue
<FeedbackDialog v-model="feedbackVisible" @sent="id => ..." />
```

**Files:**
- `index.vue`: the dialog with the category select and the message textarea, both required. It has Cancel and Submit buttons, and Submit shows a spinner while the request runs.
- `composables/useFeedbackForm.ts`: loads the categories, validates the form and submits it, following the project rule that fetching and handlers live in a `useX` composable.
- `apis/index.ts` and `apis/type.ts`: the calls to `GET feedback/categories` and `POST feedback`. They sit inside the component folder rather than `src/common/apis`, because the project rules say a feature's API calls should live with the feature.

**Choices I made where you left it open:**
- **The event is `sent` and carries the new id as a number.** This assumes `POST /feedback` returns the usual `{ code, data, message }` envelope with `data: { id: number }`. If the backend returns something else, `apis/type.ts` and the `res.data.id` line in the composable need changing.
- **Category ids are numbers.** If they are strings, change the types in `apis/type.ts`.
- **Categories reload every time the dialog opens,** rather than once, so a newly added category shows up without a page refresh.
- **On success** it shows an `ElMessage.success`, closes the dialog and then emits `sent`. Failed requests get no second error message, because `src/http` already shows one.
- **The form resets after the close animation finishes,** whether the dialog was submitted or cancelled.
- **The UI text is in Chinese,** matching the rest of the app (for example, the title is 意见反馈, "Feedback").
