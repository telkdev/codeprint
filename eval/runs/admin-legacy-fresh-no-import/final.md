I added an account status component in the users folder. I couldn't run the tests: the command to run them needs your approval and wasn't approved, so neither the component nor its tests have been run.

**New files** (no existing files were changed):
- `src/modules/users/account-status.vue`: shows an "Active" or "Inactive" badge next to an on/off switch. It reuses the existing switch from `src/modules/shared/toggle-switch.vue`. When the switch is clicked, it sends the new value to the parent, so the parent can use it as `<account-status v-model="user.active" />`. The switch is labelled "Activate account" or "Deactivate account" for screen readers, because the existing switch has no visible text.
- `src/modules/users/account-status.test.js`: three tests. Two check the badge text for each state, and one checks that the parent gets the new value when the switch is clicked.

Following the conventions in `.codeprint/conventions.md`, it's written in plain JavaScript like the other components and has its own plain style block. The badge is grey when the account is inactive and green when it's active.

To check it, run `npx vitest run`.
