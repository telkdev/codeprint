In Settings > General, preset buttons for 5s, 10s, 30s and 60s now sit next to the auto refresh interval input, followed by a Custom button. The type check, lint and all unit tests pass.

**What I added:**
- **`RefreshPresets.vue`**, in `src/views/settings/components/`. It supports `v-model` for the selected seconds and highlights the matching button; if the value isn't a preset, nothing is highlighted. Clicking Custom emits `custom` and leaves the value alone. It also takes an optional `presets` list, so other screens can pass their own intervals. I put it in the settings folder rather than `src/components/` because your conventions say to keep a component with its feature until a second screen needs it.
- **Changes in `General.vue`**:
  - Picking a preset updates the interval and calls the same function that runs when you type a number, so an active timer restarts with the new interval.
  - Clicking Custom focuses the number input and selects its text.
- **A new label, `customInterval`**: "Custom" in English, "Personalizado" in Spanish and "自定义" in Chinese.
- **`RefreshPresets.spec.ts`**, with 6 tests covering the default buttons, highlighting, no highlight for a non-preset value, `v-model` updates, the `custom` event, and a custom `presets` list.

**Checks:**
- **Type check:** no errors. Its first run caught two typing mistakes in my new test, which I fixed.
- **Lint:** clean on the changed files. I ran ESLint on them directly instead of the repo's `lint` script, because that script auto-fixes files across the whole repo.
- **Tests:** all 32 test files passed (609 passed, 1 skipped), including the new one. I made a small typing fix to the test after that run and re-ran it; all 6 pass.

I haven't opened the page in a browser, so the buttons' layout and look haven't been checked visually.
