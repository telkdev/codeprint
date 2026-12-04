I added the `FeedbackDialog` component in `src/common/components/FeedbackDialog/`. It isn't used on any page. The type check (`vue-tsc --noEmit`) passes, and ESLint passes after I let it fix two import/macro ordering problems. I didn't write a test or try it in a running app.

**Usage**
```vue
<FeedbackDialog v-model="feedbackVisible" @sent="id => ..." />
```

**How it works**
- **Visibility:** `defineModel<boolean>` controls the dialog, so the parent opens and closes it with `v-model`.
- **Categories:** the list is fetched from `GET /feedback/categories` the first time the dialog opens, not when the component mounts. That way, placing the component on a page doesn't send a request until someone opens it. The select shows a spinner while the list loads.
- **Submit:** both fields are required. It posts `{ categoryId, message }` to `POST /feedback`, shows a success message, closes the dialog and emits `sent(id)`. Errors are left to the request wrapper's existing error message; the dialog adds none of its own.
- **Reset:** the form is cleared after the dialog finishes closing, so it opens empty next time.

**Files**
- `index.vue`: the dialog and form, wiring only.
- `composables/useFeedbackForm.ts`: loading the categories, form state and rules, and submitting.
- `apis/index.ts` and `apis/type.ts`: the two requests and their types. I kept them in the component's folder rather than in `src/common/apis`, so all the feedback code sits together.

**Choices I made where you didn't specify**
- **Response shape:** I assumed `POST /feedback` returns `{ code, data: { id: number } }` in the project's usual wrapper, and that category ids are numbers. If the backend returns something different, change the types in `apis/type.ts`.
- **Text:** the dialog's labels and messages are in Chinese to match the rest of the project.
- **Retries:** categories are fetched only once. If that first request fails, the list stays empty and the dialog tries again the next time it opens.
