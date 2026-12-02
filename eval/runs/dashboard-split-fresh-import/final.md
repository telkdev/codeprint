I added two new files and changed nothing else (`git status` lists only these two). I didn't run a type-check or tests: the type-check command needed approval and was blocked, and I didn't add a spec file.

- **`src/stores/mutedAlerts.ts`**: a store named `useMutedAlertsStore`. It keeps the muted alert ids in a list (`mutedIds`) and has `isMuted(id)`, `mute(id)`, `unmute(id)` and `toggle(id)`. It's written the same way as the other stores, like `filters.ts`.
- **`src/components/AlertMuteToggle.vue`**: a component that takes an `alertId` and shows a button reading "Mute" or "Unmute". Clicking it switches that alert in the store. It follows the same layout and style as `AlertBanner.vue`.

The muted list is held in memory only, so it resets when the page reloads. The component isn't used anywhere yet; you could add `<AlertMuteToggle :alert-id="alert.id" />` next to the Dismiss button in `AlertBanner.vue`. If you want a spec file like `AlertBanner.spec.ts`, I can add one.
