I've added the `FeedbackDialog` component. The type check (`vue-tsc --noEmit`) and ESLint both pass on it. I haven't run it in a browser or against a real backend, and it isn't used on any page.

**How a parent uses it:**
```vue
<FeedbackDialog v-model="feedbackVisible" @sent="id => ..." />
```

**What it does:**
- **Categories:** they're fetched from `GET /feedback/categories` the first time the dialog opens, not when the page loads, since the dialog usually starts hidden. If that request fails or returns an empty list, it tries again the next time the dialog opens.
- **Validation:** both fields are required. A message that is only spaces counts as empty.
- **Submit:** posts `{ categoryId, message }` to `POST /feedback`, shows a success message, closes the dialog and emits `sent` with the new feedback's id.
- **Errors:** if submitting fails, the dialog stays open with the user's input kept. The project's request wrapper already shows the error message.
- **Reset:** the form clears once the dialog has finished closing.

**Choices I made without asking:**
- I assumed `POST /feedback` returns the new id as `data.id`, in the project's usual `{ code, data, message }` response shape. If your backend returns it differently, change `CreateFeedbackResponseData` in `apis/type.ts`.
- I assumed category ids are numbers.
- The two API functions live inside the component's own folder (`FeedbackDialog/apis/`), following the project rule of keeping a module's code together, rather than in `src/common/apis`.
- I didn't use the project's `useFetchSelect` helper because it expects `{ value, label }` options and loads when the page mounts, which doesn't fit here.
- All visible text is in Chinese to match the other pages, with the title 意见反馈 ("Feedback").

Files are in `src/common/components/FeedbackDialog/`:
- `index.vue`
- `apis/index.ts`
- `apis/type.ts`
