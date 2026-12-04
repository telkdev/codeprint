Here's what I know about your style. Nothing was changed.

**What your code already shows** (I follow these and never ask about them)

- **Async code:** async/await (76 of 79 files).
- **Component files:** `<template>` comes first, then `<script>`, then `<style>` (all 178 files). Components use `<script setup>` (170 of 178) and TypeScript (all 178).
- **File names:** PascalCase, like `OrderRow.vue` (all 180).
- **Where components go:** in their feature folder (66 of 76).
- **Props:** declared with a runtime object, `defineProps({ ... })` (80 of 94).
- **Event handlers:** named `handleX` (28 of 30).
- **Template conditions:** written inline in `v-if` / `v-show` (8 of 8).
- **Styling:** `<style scoped>` (161 of 167).
- **Shared state:** Pinia (19 of 19), written as option stores with state, getters and actions (17 of 17).
- **Data fetching:** in a store action, and components read the store (17 of 17).
- **Loading:** a boolean loading flag in the store (6 of 6).
- **Errors:** shown as a message with `ElMessage.error` (6 of 6).
- **Composables:** each piece of state is its own ref, and they're returned in a plain object (4 of 4).
- **Tests:** Vitest with Vue Test Utils, full `mount()`, and cases declared with `it('...')` (every test file).

**What you told me** (also settled)

- Logic stays in the component until a second component needs it. Then it moves into a `useX` composable.
- Emits use a TypeScript type: `defineEmits<{ ... }>()`.
- Imports across folders use the `@/` alias, not `../` paths.
- Object state goes in `ref()`, not `reactive()`.
- `v-model` support uses `defineModel()`. You corrected my earlier guess on this one.
- `v-for` keys use the item's own id, never the index.

There are no guesses still waiting for you to confirm and nothing on the "avoid" list. Every habit I track is settled, so building a feature shouldn't need any style questions.
