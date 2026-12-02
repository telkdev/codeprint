I added two new files and didn't touch any existing ones. They haven't been checked: running the type check (`vue-tsc`) needed your approval and didn't go through.

- **`src/stores/mutedAlerts.ts`**: the store, `useMutedAlertsStore`, written the same way as the other stores in `src/stores/`. It keeps a list of muted alert ids and has `isMuted(id)`, `mute(id)`, `unmute(id)` and `toggle(id)`.
- **`src/components/AlertMuteButton.vue`**: takes an `alertId` and shows a button that says "Mute" or "Unmute". Clicking it flips that alert's state in the store, and the button also reports its on/off state to screen readers.

The muted list only lasts until the page reloads. If you want it saved across sessions, the next step is to store it in `localStorage`.

Nothing uses the button yet, because that would mean changing other files. To show it, place `<AlertMuteButton :alert-id="alert.id" />` inside `AlertBanner.vue`. I also didn't write a test, since that would be another new file. To run the type check yourself: `npm run typecheck`.
