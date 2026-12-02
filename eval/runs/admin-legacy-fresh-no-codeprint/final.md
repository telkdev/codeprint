I added `UserStatus` at `src/modules/users/user-status.vue`, next to the other user components. I couldn't run the tests: the command needed approval and the session didn't grant it.

**How it works:**
- It takes one true/false value, `modelValue`.
- The badge reads **Active** or **Inactive**.
- The button reads **Deactivate** or **Activate**.
- When the button is clicked, it sends the flipped value to the parent as `update:modelValue`. The parent can use it with `v-model`, e.g. `<UserStatus v-model="user.active" />`.
- It's built the same way as the existing `toggle-switch.vue` and `role-picker.vue`.

I also added a test file, `src/modules/users/user-status.test.js`, laid out like the repo's other tests. It checks both labels and that a click sends the flipped value.

No other files were changed; `git status` shows only these two new files. To run the tests, use `npm test`.
