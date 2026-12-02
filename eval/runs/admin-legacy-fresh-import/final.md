I added the component, but I couldn't run its tests: both attempts to start Vitest needed your approval and weren't run. No existing files were changed.

**`src/modules/users/account-status.vue`** sits next to the other user components. It shows an "Active" or "Inactive" badge and a button labelled "Deactivate" or "Activate". When the button is clicked, it sends the flipped value to the parent as an `update:modelValue` event, so the parent can bind it with `v-model`:

```vue
<account-status v-model="user.active" />
```

The component never changes the status itself; the parent decides what happens. It follows the repo's existing patterns and matches how `toggle-switch.vue` already works. The click handler is named `handleToggle`, and the style block uses unscoped SCSS like `invoice-table.vue`.

I also added **`src/modules/users/account-status.test.js`**, a new file with three tests: the active label, the inactive label, and the event sent on click. To run them:

```
npm test -- src/modules/users
```
