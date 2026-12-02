I added `FeedbackDialog` in `src/common/components/FeedbackDialog/`. The type check (`vue-tsc --noEmit`) and ESLint on the new files both pass. I haven't run it in a browser or against a real backend, and it isn't used on any page.

**Files:**
- `index.vue`: the dialog.
- `apis/index.ts`: `getFeedbackCategoriesApi()` calls `GET feedback/categories` and `createFeedbackApi()` calls `POST feedback`, both through the project's `request` helper.
- `apis/type.ts`: the request and response types.

**How a parent uses it:**
```vue
<FeedbackDialog v-model="showFeedback" @success="(id) => ..." />
```

**Choices I made:**
- **API location:** the endpoints live inside the component's own `apis/` folder, the same way the login page keeps its own `apis/`. They're only used by this component. If you want them shared, they could move to `src/common/apis/feedback/`.
- **Response shape:** I assumed both endpoints return the project's usual `{ code, data, message }` wrapper. Categories come back as a list of `{ id: number, name: string }`, and the new feedback as `{ id: number }`.
- **Categories:** they're fetched again every time the dialog opens, so the list is never out of date. I didn't use the existing `useFetchSelect` composable because it expects options shaped as `{ value, label }`, not `{ id, name }`.
- **Validation:** both fields are required. Spaces are trimmed from the message, so a message of only spaces is rejected.
- **Submit:** on success it shows a "反馈提交成功" toast, closes the dialog and emits `success(id)`. If the request fails, the dialog stays open with the user's input kept. The project's request handler already shows the error message.
- **Reset:** the form is cleared once the dialog has finished closing.
- **Text:** labels and messages are in Chinese to match the rest of the app.
