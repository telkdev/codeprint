I added a `RefreshPresets` component and put it next to the auto refresh interval input in Settings > General. The type check, lint and full test suite all pass (32 test files, 608 tests, 1 skipped). I didn't open the page in a browser, so the layout and the button styling haven't been checked by eye.

**What it does**
- It shows 5s, 10s, 30s and 60s buttons plus a Custom button. The preset matching the current interval is highlighted. If you type a value that isn't a preset, such as the default 6, nothing is highlighted.
- It supports `v-model` for the number of seconds. Clicking Custom only emits `custom` and doesn't change the value.
- The preset list defaults to `[5, 10, 30, 60]` and can be changed through a `presets` prop, so the component can be reused elsewhere.

**How it's wired into General**
- Picking a preset sets the same interval value the number input uses, then runs the same `changeAutoTime` handler typing does. So a running auto-refresh timer restarts at the new interval, exactly as when you type a value.
- When the component emits `custom`, General focuses the number input and selects its text so you can type over it.
- I added a translated "Custom" label to the English, Spanish and Chinese language files.

**Choices I made**
- The component lives in `src/views/settings/components/RefreshPresets.vue` rather than the shared `src/components/` folder. The project conventions say to keep a component in its feature folder until a second place needs it, so move it if another page starts using it.
- The highlighted button uses the theme's primary colour with white text. White is the one colour not taken from a theme variable.

**Test**
`src/views/settings/components/__tests__/RefreshPresets.spec.ts` has 5 cases: the buttons shown, the highlight, no highlight for a non-preset value, the value update on click, and the `custom` event.
