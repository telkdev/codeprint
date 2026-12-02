I added two new files and didn't touch anything else.

- **`src/stores/mutedAlerts.ts`**: a Pinia store called `useMutedAlertsStore`, written in the same style as `filters.ts`, `reports.ts` and `session.ts`. It keeps a list of muted alert IDs (`mutedIds`), with `isMuted(id)` to check one alert and `toggle(id)` to mute or unmute it.
- **`src/components/AlertMuteButton.vue`**: takes an `alertId` and shows a button that says "Mute" or "Unmute" depending on the store. Clicking it calls `toggle`, and `aria-pressed` tells screen readers whether the alert is muted. It's set up like `AlertBanner.vue` and `TrendBadge.vue`.

The muted list is only kept until the page reloads, because none of the other stores save anything to the browser either. I haven't type-checked or tested either file: the type-check command needed approval it didn't get, and I didn't run the tests. Nothing uses the button yet, so it won't appear until you add it somewhere such as `AlertBanner.vue`. I left that file alone as you asked.
