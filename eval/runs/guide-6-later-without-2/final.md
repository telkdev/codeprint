I added the `RefreshPresets` component next to the auto refresh interval input in Settings > General. The type check, lint and full unit test suite all pass (32 files, 611 passed, 1 skipped, including the 8 new tests). I haven't opened the settings page in a running app, so the layout and the input focus are only covered by the tests, not seen in a browser.

**The component** (`src/components/RefreshPresets.vue`)
- It shows small buttons for 5s, 10s, 30s and 60s, plus a Custom button. You can pass a different `presets` list if you need other values elsewhere.
- It supports `v-model` for the number of seconds and highlights the selected button. Clicking the button that's already selected does nothing.
- If the current value isn't one of the presets, the Custom button is highlighted. Clicking Custom emits a `custom` event and doesn't change the value.

**In Settings > General** (`src/views/settings/components/General.vue`)
- Picking a preset sets the interval and then calls `changeAutoTime`, the same function that runs when you type a value. So the refresh timer restarts the same way it does after typing.
- Clicking Custom focuses the number input and selects its text.
- The page's starting value is 6 seconds, which isn't a preset, so Custom is highlighted when the page first opens.

**Other changes**
- I added a "Custom" label in all three languages: en "Custom", es "Personalizado", zh "自定义".
- I added the component to the generated types file `src/types/components.d.ts`, so the repo's `check-components-types` script won't flag it as out of date.
- The test is `src/components/__tests__/RefreshPresets.spec.ts`. It covers the buttons shown, the highlight (including Custom), `v-model` updates, no event on re-clicking the selected button, the `custom` event, and a custom presets list.

The lint command auto-formats files, and it reformatted one line in the new test. Nothing is committed.
