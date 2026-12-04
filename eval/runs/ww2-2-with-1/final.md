I added the `FeedbackDialog` component in `src/common/components/FeedbackDialog/`. The type check (`vue-tsc --noEmit`) and ESLint both pass. Nothing in the app uses it yet, and I haven't opened it in a browser or written a test for it.

**Files**
- `index.vue`: the dialog. Open and close it with `v-model`. After feedback is sent it emits `sent` with the new feedback's id.
- `useFeedbackDialog.ts`: loads the categories, holds the form data and its rules, and handles submit and reset.
- `apis/index.ts` and `apis/type.ts`: `GET feedback/categories` and `POST feedback`. The URLs have no leading slash, matching the existing `tables` API.

Usage:
```vue
<FeedbackDialog v-model="feedbackVisible" @sent="id => ..." />
```

**Choices I made**
- **Ids are numbers.** Category ids and the new feedback id are typed as `number`. I'm assuming `POST /feedback` returns `{ id }` in its `data` field.
- **Categories reload on every open,** not once when the page loads. This means an unused dialog makes no request, and the list is always current.
- **Submit:** both fields are required. When the form passes validation it posts `{ categoryId, message }`, shows "反馈已提交", closes, then emits `sent`. A failed request shows only the error message from the shared request wrapper, so there's no second message. Clicking submit with an invalid form shows the errors under the fields only, with no pop-up message.
- **Reset:** the form clears once the dialog has finished closing.
- **Text** is in Chinese to match the rest of the app: title "意见反馈", width 30% like the demo dialog.

`eslint --fix` moved `defineEmits` above `defineModel` to satisfy the project's lint rule for the order of these declarations.
