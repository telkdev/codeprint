Settings > General now has preset buttons for 5s, 10s, 30s and 60s, plus a Custom button, next to the auto refresh input. Picking a preset updates the interval the same way typing does. The type check and lint pass with no errors, and the full test suite passes: 611 tests, 1 skipped, including 8 new ones for the component. I didn't try it in the running app.

**The component** (`src/components/RefreshPresets.vue`)
- It supports `v-model` for the selected number of seconds. The preset list, the unit label and the Custom button's label can all be changed through props, and the defaults are 5/10/30/60, `"s"` and `"Custom"`.
- The selected preset is highlighted in the theme's primary color. If the current value isn't a preset, no button is highlighted.
- Clicking the preset that's already selected does nothing.
- Clicking Custom emits a `custom` event and leaves the value unchanged.

**In General** (`src/views/settings/components/General.vue`)
- Choosing a preset calls the same handler as typing. If auto refresh is on, the timer restarts with the new interval and the data reloads.
- Custom puts the cursor in the number input and selects its contents.
- The default interval is still 6 seconds, which isn't a preset, so no button is highlighted until you choose one.

**Other changes**
- I added a `custom` translation in `en.ts` ("Custom"), `es.ts` ("Personalizado") and `zh.ts` ("自定义").
- I added an entry for the new component to `src/types/components.d.ts`. Normally a build plugin generates that file, and the repo's `check-components-types` script would flag it if the two didn't match.
- The test is in `src/components/__tests__/RefreshPresets.spec.ts`.

I haven't committed anything.
