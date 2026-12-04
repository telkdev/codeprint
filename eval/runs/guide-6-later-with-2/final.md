I've added the RefreshPresets buttons next to the auto refresh interval input in Settings > General. The type check, lint and full test suite all pass (608 tests, 1 skipped, including 5 new ones). I didn't open the app in a browser, so I haven't seen how it looks.

**The component** (`src/views/settings/components/RefreshPresets.vue`)
- It shows 5s, 10s, 30s and 60s as small buttons, plus a Custom button. The list is a `presets` prop, so you can pass different values.
- It supports `v-model` for the selected seconds and highlights the matching button. If the current value isn't one of the presets, nothing is highlighted.
- Clicking Custom only emits `custom`; it doesn't change the value.
- I put it in the settings folder because your conventions place a component next to the code that uses it. If a second screen needs it, it can move to `src/components`.

**In `General.vue`**
- Picking a preset updates `autoTime` and calls the same `changeAutoTime` that typing in the input triggers. If auto refresh is on, the timer restarts at the new interval.
- Custom focuses the number input and selects its text.

**Other changes**
- **Translations:** I added a `custom` key to the en, es and zh locale files for the button label.
- **ESLint config:** `.eslintrc.cjs` now lists `defineModel` as a global. Your ESLint Vue plugin (9.8) is older than `defineModel` and reported it as undefined, even though your conventions require it.
- **Lint run:** I ran ESLint and Prettier without `--fix` (Stylelint only on the two changed components), so nothing outside these files was reformatted.

**Test:** `src/views/settings/components/__tests__/RefreshPresets.spec.ts` checks the buttons that render, the highlight with a matching and a non-matching value, that clicking a preset updates the value, and that Custom emits `custom` without changing the value.

Nothing is committed.
